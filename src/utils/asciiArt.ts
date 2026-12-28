import { getVectorArt } from './vectorArt';

const sp = (cls: string, text: string) => `<span class="${cls}">${text}</span>`;

export const OWL_INLINE = `${sp('ansi-amber', '(')}${sp('ansi-cyan', 'o')}${sp('ansi-coral', ',')}${sp('ansi-cyan', 'o')}${sp('ansi-amber', ')')}`;

export const OWL_MARK = [
  ` ${OWL_INLINE}`,
  ` ${sp('ansi-amber', '/)')}${sp('ansi-green', '_')}${sp('ansi-amber', ')')}`,
  `  ${sp('ansi-coral', '" "')}`,
].join('\n');

export interface LeadArt {
  html: string;
  lines: number;
  kind?: 'ascii' | 'vector';
}

function resolveArtKey(topicId: string, boardId: string, artKey?: string): string {
  if (artKey) return artKey.toLowerCase();
  const id = topicId.toLowerCase();
  if (id.includes('obsidian')) return 'graph';
  if (id.includes('vcv-rack')) return 'modular';
  if (id.includes('novelwriter')) return 'manuscript';
  if (id.includes('knobkraft')) return 'sysex';
  if (id.includes('godot')) return 'engine';
  if (id.includes('emissioncontrol')) return 'granular';
  if (id.includes('chess')) return 'chess';
  if (id.includes('eureka')) return 'wad';
  if (id.includes('music-radar')) return 'radar';
  if (id.includes('diskgraph')) return 'diskgraph';
  if (id.includes('bombadillo')) return 'gopher';
  if (id.includes('newsboat')) return 'rss';
  if (id.includes('shaarli')) return 'bookmarks';
  if (id.includes('ascii-patrol')) return 'arcade';
  if (id.includes('durdraw')) return 'ansi-draw';
  if (id.includes('mbse')) return 'bbs';
  if (id.includes('editorial')) return 'editorial';
  return boardId;
}

/**
 * Resolves the right-floated spot illustration for a post:
 * keeps the ASCII night owl for `owl` / `editorial`, and renders stark
 * 80s 3D wireframe vector SVGs for all other posts and board fallbacks.
 */
export function getLeadStoryArt(
  topicId: string,
  boardId: string,
  artKey?: string
): LeadArt {
  const key = resolveArtKey(topicId, boardId, artKey);

  if (key === 'owl' || key === 'editorial') {
    return {
      lines: 3,
      kind: 'ascii',
      html: [
        ` ${OWL_INLINE}  ${sp('ansi-muted', 'editorial')}`,
        ` ${sp('ansi-amber', '/)')}${sp('ansi-green', '_')}${sp('ansi-amber', ')')}   ${sp('ansi-muted', 'every wed')}`,
        `  ${sp('ansi-coral', '" "')}`,
      ].join('\n'),
    };
  }

  return {
    lines: 6,
    kind: 'vector',
    html: getVectorArt(key),
  };
}

export const getArticleArt = getLeadStoryArt;

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'wbr']);

/**
 * Injects a right-floated ASCII woodcut inside the opening paragraph cleanly at a
 * top-level sentence boundary once `minWordsBefore` words have cleared the left drop cap,
 * with fallbacks before a second `<p>` or after a short single-paragraph block.
 */
export function injectProseArtHtml(
  html: string,
  artHtml: string,
  minWordsBefore = 38,
  placement: 'first-para-right' | 'second-para-left' = 'first-para-right'
): string {
  const firstParaMatch = /(<p[^>]*>)([\s\S]*?)(<\/p>)/.exec(html);
  if (!firstParaMatch) return html;

  const [fullPara, openTag, innerHtml, closeTag] = firstParaMatch;
  const startIdx = firstParaMatch.index;
  const isVector = artHtml.trimStart().startsWith('<svg');
  const insetClass = isVector ? 'ascii-inset vector-inset' : 'ascii-inset';

  if (placement === 'second-para-left') {
    const rest = html.slice(startIdx + fullPara.length);
    const nextPara = /<p[\s>]/.exec(rest);
    if (nextPara) {
      return (
        html.slice(0, startIdx + fullPara.length) +
        rest.slice(0, nextPara.index) +
        `<div class="${insetClass} ascii-inset--left" aria-hidden="true">${artHtml}</div>` +
        rest.slice(nextPara.index)
      );
    }
    return (
      html.slice(0, startIdx + fullPara.length) +
      `<div class="${insetClass} ascii-inset--block" aria-hidden="true">${artHtml}</div>` +
      rest
    );
  }

  const tokens = innerHtml.split(/(<[^>]+>)/g);

  const countWords = (text: string) =>
    text.trim().split(/\s+/).filter(Boolean).length;

  const totalWords = tokens.reduce(
    (sum, tok) => sum + (tok.startsWith('<') ? 0 : countWords(tok)),
    0
  );

  let tagDepth = 0;
  let wordsSeen = 0;
  const rebuilt: string[] = [];
  let injected = false;

  for (const tok of tokens) {
    if (!tok) continue;
    if (tok.startsWith('<')) {
      rebuilt.push(tok);
      const tagMatch = /^<\/?([a-zA-Z0-9-]+)/.exec(tok);
      if (tagMatch) {
        const tagName = tagMatch[1].toLowerCase();
        if (!VOID_TAGS.has(tagName) && !tok.endsWith('/>')) {
          if (tok.startsWith('</')) {
            tagDepth = Math.max(0, tagDepth - 1);
          } else {
            tagDepth++;
          }
        }
      }
      continue;
    }

    if (injected || tagDepth > 0) {
      rebuilt.push(tok);
      wordsSeen += countWords(tok);
      continue;
    }

    const parts = tok.split(/([.!?]["’”)]?\s+)/);
    let pieceOut = '';
    for (let i = 0; i < parts.length; i += 2) {
      const segment = parts[i] ?? '';
      const delim = parts[i + 1] ?? '';
      pieceOut += segment + delim;
      wordsSeen += countWords(segment);
      if (!injected && delim && wordsSeen >= minWordsBefore && totalWords - wordsSeen >= 18) {
        pieceOut += `<span class="${insetClass}" aria-hidden="true">${artHtml}</span>`;
        injected = true;
      }
    }
    rebuilt.push(pieceOut);
  }

  if (injected) {
    return (
      html.slice(0, startIdx) +
      openTag +
      rebuilt.join('') +
      closeTag +
      html.slice(startIdx + fullPara.length)
    );
  }

  const rest = html.slice(startIdx + fullPara.length);
  if (/<p[\s>]/.test(rest)) {
    return (
      html.slice(0, startIdx + fullPara.length) +
      `<div class="${insetClass}" aria-hidden="true">${artHtml}</div>` +
      rest
    );
  }

  return (
    html.slice(0, startIdx + fullPara.length) +
    `<div class="${insetClass} ascii-inset--block" aria-hidden="true">${artHtml}</div>` +
    rest
  );
}

export interface Web1Badge {
  id: string;
  label: string;
  href?: string;
  html: string;
}

export const WEB1_BADGES: Web1Badge[] = [
  {
    id: 'stubborn-ape',
    label: 'stubborn ape home',
    href: '/',
    html: [
      `${sp('ansi-amber', '+------------+')}`,
      `${sp('ansi-amber', '|')}${sp('ansi-amber', 'STUBBORN')} ${sp('ansi-cyan', 'APE')}${sp('ansi-amber', '|')}`,
      `${sp('ansi-amber', '+------------+')}`,
    ].join('\n'),
  },
  {
    id: 'static-html',
    label: 'Static HTML validated',
    html: [
      `${sp('ansi-cyan', '+------------+')}`,
      `${sp('ansi-cyan', '|')} ${sp('ansi-amber', '&lt;HTML&gt;')}  ${sp('ansi-green', 'OK')} ${sp('ansi-cyan', '|')}`,
      `${sp('ansi-cyan', '+------------+')}`,
    ].join('\n'),
  },
  {
    id: 'plain-txt',
    label: 'Read raw plain text',
    href: '/raw/012.txt',
    html: [
      `${sp('ansi-green', '+------------+')}`,
      `${sp('ansi-green', '|')} ${sp('ansi-amber', '/raw/*.txt')} ${sp('ansi-green', '|')}`,
      `${sp('ansi-green', '+------------+')}`,
    ].join('\n'),
  },
  {
    id: 'mail-run',
    label: 'Weekly edition schedule: Wednesdays',
    href: '/latest',
    html: [
      `${sp('ansi-magenta', '+------------+')}`,
      `${sp('ansi-magenta', '|')} ${sp('ansi-amber', 'WEDNESDAYS')} ${sp('ansi-magenta', '|')}`,
      `${sp('ansi-magenta', '+------------+')}`,
    ].join('\n'),
  },
  {
    id: 'rss-feed',
    label: 'Subscribe via RSS 2.0',
    href: '/rss.xml',
    html: [
      `${sp('ansi-coral', '+------------+')}`,
      `${sp('ansi-coral', '|')} ${sp('ansi-amber', '[o]')} ${sp('ansi-cyan', 'RSS2.0')} ${sp('ansi-coral', '|')}`,
      `${sp('ansi-coral', '+------------+')}`,
    ].join('\n'),
  },
  {
    id: 'zero-track',
    label: 'Zero tracking or ads',
    html: [
      `${sp('ansi-muted', '+------------+')}`,
      `${sp('ansi-muted', '|')} ${sp('ansi-green', '0% TRACKING')}${sp('ansi-muted', '|')}`,
      `${sp('ansi-muted', '+------------+')}`,
    ].join('\n'),
  },
];
