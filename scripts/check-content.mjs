#!/usr/bin/env node
/**
 * Cross-file content integrity checker for stubborn ape.
 * Validates uniqueness, YYYY-MM-DD dates, foreign keys, curated tags,
 * verdict ratings, and at most one lead story per edition.
 *
 * Usage: node scripts/check-content.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

function readConstStringArray(filePath, exportName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const match = new RegExp(`export const ${exportName} = \\[([\\s\\S]*?)\\] as const;`).exec(src);
  if (!match) {
    throw new Error(`Could not parse ${exportName} from ${filePath}`);
  }
  return Array.from(match[1].matchAll(/['"]([^'"]+)['"]/g), (m) => m[1]);
}

function unquote(raw) {
  const s = raw.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function parseScalar(raw) {
  const s = raw.trim();
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '') return null;
  if (/^-?\d+$/.test(s)) return Number(s);
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => parseScalar(item));
  }
  return unquote(s);
}

/**
 * Minimal frontmatter parser covering the shapes used in src/content/*.md:
 * scalars, inline arrays, block lists (- item), nested objects, and | block scalars.
 */
function parseFrontmatter(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!match) {
    return { data: null, error: 'missing YAML frontmatter block' };
  }

  const lines = match[1].split(/\r?\n/);
  const data = {};
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || /^\s*#/.test(line)) {
      i++;
      continue;
    }

    const kv = /^([A-Za-z0-9_]+):(.*)$/.exec(line);
    if (!kv) {
      i++;
      continue;
    }

    const key = kv[1];
    // Strip trailing inline comment outside quotes
    let rest = kv[2];
    let inQuote = null;
    for (let c = 0; c < rest.length; c++) {
      const ch = rest[c];
      if ((ch === '"' || ch === "'") && rest[c - 1] !== '\\') {
        inQuote = inQuote === ch ? null : inQuote === null ? ch : inQuote;
      } else if (ch === '#' && !inQuote && (c === 0 || /\s/.test(rest[c - 1]))) {
        rest = rest.slice(0, c);
        break;
      }
    }
    const valRaw = rest.trim();

    if (valRaw === '|' || valRaw === '|-') {
      const block = [];
      i++;
      while (i < lines.length && (lines[i].startsWith('  ') || lines[i].trim() === '')) {
        block.push(lines[i].replace(/^  /, ''));
        i++;
      }
      data[key] = block.join('\n').trimEnd();
      continue;
    }

    if (valRaw === '') {
      const next = lines[i + 1];
      if (next && /^\s+-\s+/.test(next)) {
        // Block list (e.g. tags or replies)
        const arr = [];
        i++;
        while (i < lines.length && /^\s+/.test(lines[i])) {
          const itemMatch = /^\s+-\s+(.*)$/.exec(lines[i]);
          if (itemMatch) {
            arr.push(parseScalar(itemMatch[1]));
          }
          i++;
        }
        data[key] = arr;
        continue;
      }
      if (next && /^\s+[A-Za-z0-9_]+:/.test(next)) {
        // Nested object (e.g. verdict, reply)
        const obj = {};
        i++;
        while (i < lines.length && (lines[i].startsWith('  ') || lines[i].trim() === '')) {
          if (!lines[i].trim() || /^\s*#/.test(lines[i])) {
            i++;
            continue;
          }
          const nested = /^\s+([A-Za-z0-9_]+):(.*)$/.exec(lines[i]);
          if (!nested) {
            i++;
            continue;
          }
          const nKey = nested[1];
          let nVal = nested[2];
          let nQuote = null;
          for (let c = 0; c < nVal.length; c++) {
            const ch = nVal[c];
            if ((ch === '"' || ch === "'") && nVal[c - 1] !== '\\') {
              nQuote = nQuote === ch ? null : nQuote === null ? ch : nQuote;
            } else if (ch === '#' && !nQuote && (c === 0 || /\s/.test(nVal[c - 1]))) {
              nVal = nVal.slice(0, c);
              break;
            }
          }
          nVal = nVal.trim();
          if (nVal === '|' || nVal === '|-') {
            const block = [];
            i++;
            while (i < lines.length && (lines[i].startsWith('    ') || lines[i].trim() === '')) {
              block.push(lines[i].replace(/^    /, ''));
              i++;
            }
            obj[nKey] = block.join('\n').trimEnd();
            continue;
          }
          obj[nKey] = parseScalar(nVal);
          i++;
        }
        data[key] = obj;
        continue;
      }
      data[key] = null;
      i++;
      continue;
    }

    data[key] = parseScalar(valRaw);
    i++;
  }

  return { data, error: null };
}

function loadCollection(name) {
  const dir = path.join(CONTENT_DIR, name);
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort();
  return files.map((file) => {
    const fullPath = path.join(dir, file);
    const id = path.basename(file, '.md');
    const rel = path.relative(ROOT, fullPath);
    const { data, error } = parseFrontmatter(fullPath);
    return { id, file, rel, data, error };
  });
}

function isValidIsoDate(val) {
  if (typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const errors = [];
const err = (rel, msg) => errors.push(`${rel}: ${msg}`);

const tagIds = new Set(readConstStringArray(path.join(ROOT, 'src', 'data', 'tags.ts'), 'TAG_IDS'));
const verdictRatings = new Set(
  readConstStringArray(path.join(ROOT, 'src', 'utils', 'verdict.ts'), 'VERDICT_RATINGS')
);

const members = loadCollection('members');
const areas = loadCollection('areas');
const editions = loadCollection('editions');
const topics = loadCollection('topics');
const letters = loadCollection('letters');

for (const group of [members, areas, editions, topics, letters]) {
  for (const item of group) {
    if (item.error) err(item.rel, item.error);
  }
}

function checkUnique(items, field, label) {
  const seen = new Map();
  for (const item of items) {
    if (!item.data) continue;
    const val = item.data[field];
    if (val === undefined || val === null || val === '') {
      err(item.rel, `missing required ${label}`);
      continue;
    }
    if (seen.has(val)) {
      err(item.rel, `duplicate ${label} "${val}" (already used in ${seen.get(val)})`);
    } else {
      seen.set(val, item.rel);
    }
  }
  return seen;
}

const memberHandles = checkUnique(members, 'handle', 'handle');
checkUnique(areas, 'code', 'board code');
const editionNums = checkUnique(editions, 'edition', 'edition');
const topicMsgIds = checkUnique(topics, 'msgId', 'msgId');
checkUnique(letters, 'letterId', 'letterId');

const memberIds = new Set(members.map((m) => m.id));
const areaIds = new Set(areas.map((a) => a.id));

// Date format checks
for (const m of members) {
  if (m.data && !isValidIsoDate(m.data.joined)) {
    err(m.rel, `invalid joined date "${m.data.joined}" (expected YYYY-MM-DD)`);
  }
}

for (const ed of editions) {
  if (ed.data && !isValidIsoDate(ed.data.deliveredAt)) {
    err(ed.rel, `invalid deliveredAt date "${ed.data.deliveredAt}" (expected YYYY-MM-DD)`);
  }
}

// Topic checks + lead uniqueness per edition
const leadByEdition = new Map();
for (const t of topics) {
  const d = t.data;
  if (!d) continue;

  if (!isValidIsoDate(d.publishedAt)) {
    err(t.rel, `invalid publishedAt date "${d.publishedAt}" (expected YYYY-MM-DD)`);
  }
  if (d.updatedAt !== undefined && d.updatedAt !== null && !isValidIsoDate(d.updatedAt)) {
    err(t.rel, `invalid updatedAt date "${d.updatedAt}" (expected YYYY-MM-DD)`);
  }

  if (!memberIds.has(String(d.author))) {
    err(t.rel, `unknown author "${d.author}" (expected one of: ${[...memberIds].join(', ')})`);
  }
  if (!areaIds.has(String(d.area))) {
    err(t.rel, `unknown area "${d.area}" (expected one of: ${[...areaIds].join(', ')})`);
  }

  if (d.edition !== undefined && d.edition !== null) {
    if (!editionNums.has(d.edition)) {
      err(t.rel, `references missing edition ${d.edition}`);
    }
    if (d.lead === true) {
      if (leadByEdition.has(d.edition)) {
        err(
          t.rel,
          `multiple lead: true stories in edition #${d.edition} (also set in ${leadByEdition.get(d.edition)})`
        );
      } else {
        leadByEdition.set(d.edition, t.rel);
      }
    }
  }

  if (d.inResponseTo !== undefined && d.inResponseTo !== null) {
    if (!topicMsgIds.has(d.inResponseTo)) {
      err(t.rel, `inResponseTo references missing msgId ${d.inResponseTo}`);
    }
  }

  if (!Array.isArray(d.tags) || d.tags.length < 1 || d.tags.length > 4) {
    err(t.rel, `tags must be an array of 1 to 4 entries (got ${JSON.stringify(d.tags)})`);
  } else {
    for (const tag of d.tags) {
      if (!tagIds.has(String(tag))) {
        err(t.rel, `unknown tag "${tag}" (not in src/data/tags.ts)`);
      }
    }
  }

  if (d.verdict && typeof d.verdict === 'object') {
    if (!verdictRatings.has(String(d.verdict.rating))) {
      err(
        t.rel,
        `unknown verdict.rating "${d.verdict.rating}" (expected one of: ${[...verdictRatings].join(', ')})`
      );
    }
  }
}

// Letter checks
for (const l of letters) {
  const d = l.data;
  if (!d) continue;

  if (!isValidIsoDate(d.receivedAt)) {
    err(l.rel, `invalid receivedAt date "${d.receivedAt}" (expected YYYY-MM-DD)`);
  }
  if (d.publishedAt !== undefined && d.publishedAt !== null && !isValidIsoDate(d.publishedAt)) {
    err(l.rel, `invalid publishedAt date "${d.publishedAt}" (expected YYYY-MM-DD)`);
  }
  if (d.inResponseTo !== undefined && d.inResponseTo !== null) {
    if (!topicMsgIds.has(d.inResponseTo)) {
      err(l.rel, `inResponseTo references missing msgId ${d.inResponseTo}`);
    }
  }
  if (d.reply && typeof d.reply === 'object' && d.reply.by !== undefined && d.reply.by !== null) {
    const by = String(d.reply.by);
    if (by !== 'eds' && !memberHandles.has(by) && !memberIds.has(by)) {
      err(l.rel, `reply.by references unknown handle "${by}" (expected "eds" or member handle)`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Content check failed (${errors.length} error${errors.length === 1 ? '' : 's'}):`);
  for (const line of errors) console.error(`  - ${line}`);
  process.exit(1);
}

console.log(
  `Content check OK: ${members.length} members, ${areas.length} boards, ${editions.length} editions, ${topics.length} topics, ${letters.length} letters.`
);
