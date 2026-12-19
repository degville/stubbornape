export const PULLQUOTE_GLYPH = [' ▄▀ ▄▀', '██ ██', '▀▀ ▀▀'].join('\n');
export const PULLQUOTE_CLOSE_GLYPH = [' ▄▄ ▄▄', ' ██ ██', '▄▀ ▄▀ '].join('\n');

const PULL_MARKER_RE = /^(?:<p>\s*)?\[!pull\]\s*(?:<br\s*\/?>|\n)?\s*/i;
const CITE_PARA_RE = /<p>\s*(?:—|&mdash;|--)\s*([\s\S]*?)<\/p>\s*$/i;
const CITE_TAIL_RE = /(?:<br\s*\/?>|\n)\s*(?:—|&mdash;|--)\s*([\s\S]*?)\s*<\/p>\s*$/i;

/**
 * Replaces Markdown blockquotes prefixed with `[!pull]` with unboxed
 * BBS left-gutter pull quote `<figure class="pullquote">` blocks.
 */
export function enhanceHtmlPullQuotes(html: string): string {
  return html.replace(/<blockquote>\s*([\s\S]*?)\s*<\/blockquote>/gi, (full, inner: string) => {
    const trimmed = inner.trim();
    if (!/^(?:<p>\s*)?\[!pull\](?=\s|<|&|$)/i.test(trimmed)) {
      return full;
    }

    let body = trimmed.replace(PULL_MARKER_RE, (m) => (m.startsWith('<p>') ? '<p>' : ''));
    body = body.replace(/^<p>\s*<\/p>\s*/i, '').trim();

    let citeHtml = '';
    const citeParaMatch = CITE_PARA_RE.exec(body);
    if (citeParaMatch) {
      citeHtml = citeParaMatch[1].trim();
      body = body.slice(0, citeParaMatch.index).trim();
    } else {
      const citeTailMatch = CITE_TAIL_RE.exec(body);
      if (citeTailMatch) {
        citeHtml = citeTailMatch[1].trim();
        body = `${body.slice(0, citeTailMatch.index).trimEnd()}</p>`;
      }
    }

    const closeHtml = `<span class="pullquote-close" aria-hidden="true">${PULLQUOTE_CLOSE_GLYPH}</span>`;
    if (body && !/^<p[\s>]/i.test(body)) {
      body = `<p>${body}${closeHtml}</p>`;
    } else if (/<\/p>\s*$/i.test(body)) {
      body = body.replace(/<\/p>\s*$/i, `${closeHtml}</p>`);
    } else {
      body = `${body}${closeHtml}`;
    }

    return [
      `<figure class="pullquote">`,
      `<div class="pullquote-gutter" aria-hidden="true">${PULLQUOTE_GLYPH}</div>`,
      `<blockquote class="pullquote-body">${body}</blockquote>`,
      citeHtml ? `<figcaption class="pullquote-cite">&mdash; ${citeHtml}</figcaption>` : '',
      `</figure>`,
    ].join('');
  });
}

function splitMarkdownBlocks(body: string): string[] {
  return body.replace(/\r\n/g, '\n').split(/\n{2,}/);
}

/**
 * Formats `> [!pull]` blockquote blocks in `/raw/<id>.txt` and `/rss.xml`
 * as clean ASCII-ruled pull quotes without leaking `[!pull]`.
 */
export function formatRawMarkdownPullQuotes(body: string): string {
  const rule = '- '.repeat(28).trimEnd();
  return body.replace(/(?:^>.*(?:\n|$))+/gm, (block) => {
    const lines = block
      .replace(/\n$/, '')
      .split('\n')
      .map((l) => l.replace(/^>\s?/, ''));

    if (!/^\[!pull\](?:\s|$)/i.test(lines[0].trim())) {
      return block;
    }

    const firstRest = lines[0].trim().replace(/^\[!pull\]\s*/i, '');
    const cleaned = [firstRest, ...lines.slice(1)]
      .join('\n')
      .replace(/^\s+/, '')
      .trimEnd();

    const quoteLines = cleaned.split('\n').map((l) => l.trimEnd());
    const formatted = quoteLines.map((l) => {
      if (/^(?:—|--)\s*/.test(l.trim())) {
        return `  -- ${l.trim().replace(/^(?:—|--)\s*/, '')}`;
      }
      return l ? `  ${l}` : '';
    });

    const trailingNewline = block.endsWith('\n') ? '\n' : '';
    return [`${rule}`, ...formatted, `${rule}`].join('\n') + trailingNewline;
  });
}

/**
 * Strips `> [!pull]` blockquote blocks from raw Markdown before reading-time
 * calculation, excerpts, and front-page broadsheet previews.
 */
export function stripMarkdownPullQuotes(body: string): string {
  const kept = splitMarkdownBlocks(body).filter((block) => {
    const firstLine = block.trimStart().split('\n')[0] ?? '';
    if (!firstLine.startsWith('>')) return true;
    const content = firstLine.replace(/^>\s?/, '').trim();
    return !/^\[!pull\](?:\s|$)/i.test(content);
  });
  return kept.join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
}
