#!/usr/bin/env node
/**
 * Push a built stubborn ape edition digest (dist/e/NNN.txt) to Buttondown's API.
 * Defaults to creating a draft so nothing goes out live accidentally.
 *
 * Usage:
 *   npm run newsletter:draft -- [edition] [--dry-run] [--schedule] [--raw] [--force]
 */

import fs from 'node:fs';
import path from 'node:path';

const API_BASE = 'https://api.buttondown.com/v1/emails';
const EDITIONS_DIR = path.resolve('src/content/editions');
const DIST_EDITIONS_DIR = path.resolve('dist/e');
const ENV_FILE = path.resolve('.env');
const HTML_EDITOR_MODE_HEADER = '<!-- buttondown-editor-mode: fancy -->';
const PLAINTEXT_EDITOR_MODE_HEADER = '<!-- buttondown-editor-mode: plaintext -->';

const FONT =
  "font-family: ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;";
const MUTED = '#6b665c';
const ACCENT = '#b86b00';

function loadDotEnv() {
  if (!fs.existsSync(ENV_FILE)) return;
  const lines = fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function parseArgs(argv) {
  const flags = new Set();
  const positional = [];
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      flags.add(arg);
    } else {
      positional.push(arg);
    }
  }
  return {
    editionArg: positional[0] ?? null,
    dryRun: flags.has('--dry-run'),
    schedule: flags.has('--schedule'),
    raw: flags.has('--raw'),
    force: flags.has('--force'),
    help: flags.has('--help'),
  };
}

function printHelp() {
  console.log(`Usage: npm run newsletter:draft -- [edition] [flags]

Arguments:
  edition     Edition number (e.g. 42 or 042). Defaults to the highest edition in src/content/editions/.

Flags:
  --dry-run   Print subject, schedule date, and formatted body without calling Buttondown
  --schedule  Set status="scheduled" and publish_date="<deliveredAt>T02:00:00Z" (must be in the future)
  --raw       Send dist/e/NNN.txt verbatim instead of fixed-width inline-styled HTML
  --force     Skip the duplicate-subject check against existing Buttondown emails
  --help      Show this help text`);
}

function resolveEditionNumber(editionArg) {
  if (editionArg !== null) {
    const num = Number(editionArg);
    if (!Number.isInteger(num) || num <= 0) {
      throw new Error(`Invalid edition number: "${editionArg}"`);
    }
    return String(num).padStart(3, '0');
  }

  if (!fs.existsSync(EDITIONS_DIR)) {
    throw new Error(`Missing editions directory: ${EDITIONS_DIR}`);
  }
  const nums = fs
    .readdirSync(EDITIONS_DIR)
    .filter((f) => /^\d+\.md$/.test(f))
    .map((f) => Number(f.replace(/\.md$/, '')))
    .sort((a, b) => b - a);

  if (nums.length === 0) {
    throw new Error(`No edition markdown files found in ${EDITIONS_DIR}`);
  }
  return String(nums[0]).padStart(3, '0');
}

function readEditionFrontmatter(editionStr) {
  const fp = path.join(EDITIONS_DIR, `${editionStr}.md`);
  if (!fs.existsSync(fp)) {
    throw new Error(`Edition metadata file not found: ${fp}`);
  }
  const content = fs.readFileSync(fp, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content);
  if (!match) {
    throw new Error(`Could not parse YAML frontmatter in ${fp}`);
  }
  const fm = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = /^(\w+):\s*(.+)$/.exec(line.trim());
    if (!m) continue;
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    fm[m[1]] = val;
  }
  if (!fm.title || !fm.deliveredAt) {
    throw new Error(`Edition ${editionStr} is missing title or deliveredAt in ${fp}`);
  }
  return fm;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineText(str) {
  const escaped = escapeHtml(str);
  return escaped.replace(
    /`([^`]+)`|(https?:\/\/[^\s<>"')]+)|([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
    (match, code, url, email) => {
      if (code !== undefined) {
        return `<code style="font-family: inherit;">${code}</code>`;
      }
      if (url !== undefined) {
        const clean = url.replace(/[.,;:!?]+$/, '');
        const trail = url.slice(clean.length);
        return `<a href="${clean}" style="color: ${ACCENT}; text-decoration: underline; overflow-wrap: anywhere;">${clean}</a>${trail}`;
      }
      if (email !== undefined) {
        return `<a href="mailto:${email}" style="color: ${ACCENT}; text-decoration: underline; overflow-wrap: anywhere;">${email}</a>`;
      }
      return match;
    }
  );
}

function formatBodyForFixedWidthHtml(txt) {
  const eqRule = '='.repeat(72);
  const dashRule = '-'.repeat(72);
  const verdictRule = '- '.repeat(36).trim();
  const pullRule = '- '.repeat(28).trim();

  const parts = txt.split(eqRule).map((s) => s.trim());
  if (parts.length < 4) {
    // Unexpected structure; return verbatim rather than mangling content.
    return `${PLAINTEXT_EDITOR_MODE_HEADER}\n\n${txt.trim()}\n`;
  }

  const headerLines = parts[1].split(/\r?\n/).filter(Boolean);
  const mainSection = parts[2];
  const footerLines = parts.slice(3).join('\n').split(/\r?\n/).filter(Boolean);

  const webLine = headerLines.find((l) => l.startsWith('WEB:'));
  const webUrl = webLine ? webLine.slice(4).trim() : '';
  const deliveredLine = headerLines.find((l) => l.startsWith('DELIVERED '));
  const mastheadLine = headerLines[0] ?? 'STUBBORN APE';
  const editionLine = headerLines.find((l) => l.startsWith('EDITION ')) ?? '';

  const out = [
    HTML_EDITOR_MODE_HEADER,
    `<div style="${FONT} font-size: 14px; line-height: 1.65; max-width: 68ch; overflow-wrap: break-word;">`,
  ];

  // Masthead block
  out.push(
    `<div style="${FONT} border-top: 1px dashed ${MUTED}; border-bottom: 1px dashed ${MUTED}; padding: 12px 0; margin: 0 0 20px;">`
  );
  const brandSplit = mastheadLine.split(' // ');
  if (brandSplit.length === 2) {
    out.push(
      `  <div style="${FONT} margin: 0 0 2px;"><strong>${escapeHtml(brandSplit[0])}</strong> <span style="color: ${MUTED};">// ${escapeHtml(brandSplit[1])}</span></div>`
    );
  } else {
    out.push(`  <div style="${FONT} margin: 0 0 2px;"><strong>${escapeHtml(mastheadLine)}</strong></div>`);
  }
  if (editionLine) {
    out.push(`  <div style="${FONT} margin: 0;">${escapeHtml(editionLine)}</div>`);
  }
  if (deliveredLine || webUrl) {
    const metaBits = [
      deliveredLine ? escapeHtml(deliveredLine) : '',
      webUrl
        ? `<a href="${escapeHtml(webUrl)}" style="color: ${ACCENT}; text-decoration: underline;">Read on the web</a>`
        : '',
    ].filter(Boolean);
    out.push(
      `  <div style="${FONT} font-size: 13px; color: ${MUTED}; margin-top: 4px;">${metaBits.join(' &middot; ')}</div>`
    );
  }
  out.push('</div>');

  // Split main section into preamble (intro + TOC) and story blocks separated by 72-dash rules.
  const segments = mainSection.split(dashRule).map((s) => s.trim());
  const preamble = segments[0] ?? '';

  const tocSplit = preamble.split(/\nIN THIS EDITION\n/);
  if (tocSplit[0]?.trim()) {
    out.push(`<p style="${FONT} margin: 0 0 18px;">${formatInlineText(tocSplit[0].trim())}</p>`);
  }
  if (tocSplit[1]?.trim()) {
    out.push(
      `<div style="${FONT} font-size: 12px; letter-spacing: 0.06em; color: ${MUTED}; margin: 0 0 8px;">IN THIS EDITION</div>`
    );
    out.push(`<div style="${FONT} margin: 0 0 12px;">`);
    for (const line of tocSplit[1].split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const m = /^(#\d+)\s+(.*)$/.exec(trimmed);
      if (m) {
        out.push(
          `  <div style="${FONT} margin: 0 0 4px; padding-left: 6ch; text-indent: -6ch;"><span style="color: ${ACCENT};">${escapeHtml(m[1])}</span>&nbsp;&nbsp;${escapeHtml(m[2])}</div>`
        );
      } else {
        out.push(`  <div style="${FONT} margin: 0 0 4px;">${escapeHtml(trimmed)}</div>`);
      }
    }
    out.push('</div>');
  }

  // Remaining segments come in pairs: [storyHeader, storyBody, storyHeader, storyBody, ...]
  for (let i = 1; i < segments.length; i += 2) {
    const metaRaw = segments[i] ?? '';
    const bodyRaw = segments[i + 1] ?? '';

    const rawMetaLines = metaRaw.split(/\r?\n/).filter((l) => l.trim().length > 0);
    let headingLabel = 'STORY';
    let heading = 'Untitled';
    const detailLines = [];

    for (const line of rawMetaLines) {
      const m = /^([A-Z]+)\s*:\s*(.+)$/.exec(line.trim());
      if (m && (m[1] === 'LEAD' || m[1] === 'STORY')) {
        headingLabel = m[1];
        heading = m[2].trim();
      } else {
        detailLines.push(line);
      }
    }

    // Story header block
    out.push(
      `<div style="${FONT} border-top: 1px dashed ${MUTED}; border-bottom: 1px dashed ${MUTED}; padding: 10px 0; margin: 28px 0 18px;">`
    );
    out.push(
      `  <div style="${FONT} font-weight: 700; margin: 0 0 6px;"><span style="color: ${ACCENT};">${escapeHtml(headingLabel)} :</span> ${escapeHtml(heading)}</div>`
    );
    if (detailLines.length > 0) {
      const renderedDetails = detailLines.map((line) => {
        const dm = /^([A-Z]+\s*:\s*)(.+)$/.exec(line);
        if (dm) {
          const key = dm[1].split(':')[0].trim();
          const val = dm[2].trim();
          if (key === 'LINK' || key === 'URL') {
            return `${escapeHtml(dm[1])}<a href="${escapeHtml(val)}" style="color: ${ACCENT}; text-decoration: underline; overflow-wrap: anywhere;">${escapeHtml(val)}</a>`;
          }
        }
        return escapeHtml(line);
      });
      out.push(
        `  <div style="${FONT} font-size: 13px; line-height: 1.5; color: ${MUTED}; white-space: pre-wrap;">${renderedDetails.join('<br>')}</div>`
      );
    }
    out.push('</div>');

    // Story body lines
    const bodyLines = bodyRaw.split(/\r?\n/);
    let j = 0;
    while (j < bodyLines.length) {
      const line = bodyLines[j];
      const trimmed = line.trim();

      if (!trimmed) {
        j++;
        continue;
      }

      if (trimmed === verdictRule && bodyLines[j + 2]?.trim() === verdictRule) {
        const verdictText = bodyLines[j + 1].trim();
        const vm = /^VERDICT\s*:\s*(\[[^\]]+\]\s+\S+)([\s\S]*)$/.exec(verdictText);
        if (vm) {
          out.push(
            `<p style="${FONT} margin: 18px 0; padding: 8px 0; border-top: 1px dashed ${MUTED}; border-bottom: 1px dashed ${MUTED}; white-space: pre-wrap;"><span style="color: ${MUTED};">VERDICT : </span><strong style="color: ${ACCENT};">${escapeHtml(vm[1])}</strong>${escapeHtml(vm[2])}</p>`
          );
        } else {
          out.push(
            `<p style="${FONT} margin: 18px 0; padding: 8px 0; border-top: 1px dashed ${MUTED}; border-bottom: 1px dashed ${MUTED}; white-space: pre-wrap;">${escapeHtml(verdictText)}</p>`
          );
        }
        j += 3;
        continue;
      }

      if (trimmed === pullRule) {
        j++;
        const quoteLines = [];
        while (j < bodyLines.length && bodyLines[j].trim() !== pullRule) {
          const qLine = bodyLines[j].trim();
          if (qLine) quoteLines.push(qLine);
          j++;
        }
        j++; // skip closing pullRule
        if (quoteLines.length > 0) {
          out.push(
            `<blockquote style="${FONT} margin: 18px 0; padding: 6px 0 6px 14px; border-left: 2px dashed ${ACCENT}; font-style: italic;">${formatInlineText(quoteLines.join(' '))}</blockquote>`
          );
        }
        continue;
      }

      if (trimmed === '--') {
        const sigLines = ['--'];
        j++;
        while (j < bodyLines.length && bodyLines[j].trim() !== '') {
          sigLines.push(bodyLines[j].trim());
          j++;
        }
        out.push(
          `<p style="${FONT} margin: 18px 0 0; color: ${MUTED}; font-size: 13px; line-height: 1.5; white-space: pre-wrap;">${sigLines.map((l) => escapeHtml(l)).join('<br>')}</p>`
        );
        continue;
      }

      if (/^\[FIG\.\s+[^\]]+\]$/.test(trimmed)) {
        out.push(
          `<p style="${FONT} margin: 0 0 16px; color: ${MUTED}; font-size: 13px;">${escapeHtml(trimmed)}</p>`
        );
        j++;
        continue;
      }

      out.push(`<p style="${FONT} margin: 0 0 16px;">${formatInlineText(line)}</p>`);
      j++;
    }
  }

  // Footer block
  out.push(
    `<div style="${FONT} border-top: 1px dashed ${MUTED}; padding-top: 14px; margin-top: 28px; color: ${MUTED}; font-size: 13px; line-height: 1.6;">`
  );
  for (const line of footerLines) {
    out.push(`  <div>${formatInlineText(line)}</div>`);
  }
  out.push('</div>');
  out.push('</div>');

  return out.join('\n') + '\n';
}

async function findExistingBySubject(apiKey, subject) {
  let url = API_BASE;
  while (url) {
    const res = await fetch(url, {
      headers: { Authorization: `Token ${apiKey}` },
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Buttondown list failed (${res.status}): ${errText}`);
    }
    const data = await res.json();
    const match = (data.results ?? []).find((e) => e.subject === subject);
    if (match) return match;
    url = data.next || null;
  }
  return null;
}

async function main() {
  loadDotEnv();
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const editionStr = resolveEditionNumber(opts.editionArg);
  const fm = readEditionFrontmatter(editionStr);
  const txtPath = path.join(DIST_EDITIONS_DIR, `${editionStr}.txt`);

  if (!fs.existsSync(txtPath)) {
    throw new Error(
      `Missing built digest ${txtPath}. Run "npm run build" first to generate dist/e/${editionStr}.txt.`
    );
  }

  const txt = fs.readFileSync(txtPath, 'utf8');
  const subject = `stubborn ape #${editionStr} — ${fm.title}`;
  const body = opts.raw
    ? `${PLAINTEXT_EDITOR_MODE_HEADER}\n\n${txt.trim()}\n`
    : formatBodyForFixedWidthHtml(txt);
  const status = opts.schedule ? 'scheduled' : 'draft';
  const publishDate = opts.schedule ? `${fm.deliveredAt}T02:00:00Z` : undefined;

  if (opts.schedule) {
    const ts = Date.parse(publishDate);
    if (Number.isNaN(ts)) {
      throw new Error(`Invalid deliveredAt date for scheduling: "${fm.deliveredAt}"`);
    }
    if (ts <= Date.now()) {
      throw new Error(
        `Cannot schedule edition #${editionStr} in the past (${publishDate}). Update deliveredAt or omit --schedule to push as a draft.`
      );
    }
  }

  if (opts.dryRun) {
    console.log('=== DRY RUN (no API call) ===');
    console.log(`SUBJECT      : ${subject}`);
    console.log(`STATUS       : ${status}`);
    if (publishDate) console.log(`PUBLISH_DATE : ${publishDate}`);
    console.log(`SOURCE       : ${txtPath}`);
    console.log(`MODE         : ${opts.raw ? 'raw .txt' : 'fixed-width html'}`);
    console.log('='.repeat(60));
    console.log(body);
    return;
  }

  const apiKey = process.env.BUTTONDOWN_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'Missing BUTTONDOWN_API_KEY. Set it in your environment or a gitignored .env file, or pass --dry-run to preview.'
    );
  }

  if (!opts.force) {
    const existing = await findExistingBySubject(apiKey, subject);
    if (existing) {
      console.error(
        `Refusing to create duplicate: "${subject}" already exists in Buttondown (id=${existing.id}, status=${existing.status}). Pass --force to create another copy.`
      );
      process.exitCode = 1;
      return;
    }
  }

  const payload = {
    subject,
    body,
    status,
    ...(publishDate ? { publish_date: publishDate } : {}),
  };

  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Token ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Buttondown API error (${res.status}): ${errText}`);
  }

  const created = await res.json();
  console.log(`Created Buttondown email:`);
  console.log(`  ID      : ${created.id}`);
  console.log(`  SUBJECT : ${created.subject}`);
  console.log(`  STATUS  : ${created.status}`);
  if (created.publish_date) console.log(`  SEND AT : ${created.publish_date}`);
  console.log(`  REVIEW  : https://buttondown.com/emails/${created.id}`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
