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
 * 3-line editorial ASCII spot illustrations keyed to the Lead story's subject
 * (or board fallback), replacing retro gag clip art.
 */
export function getLeadStoryArt(
  topicId: string,
  boardId: string,
  artKey?: string
): LeadArt {
  const key = resolveArtKey(topicId, boardId, artKey);

  const vectorSvg = getVectorArt(key);
  if (vectorSvg) {
    return {
      lines: 6,
      kind: 'vector',
      html: vectorSvg,
    };
  }

  switch (key) {
    case 'owl':
    case 'editorial':
      return {
        lines: 3,
        html: [
          ` ${OWL_INLINE}  ${sp('ansi-muted', 'editorial')}`,
          ` ${sp('ansi-amber', '/)')}${sp('ansi-green', '_')}${sp('ansi-amber', ')')}   ${sp('ansi-muted', 'every wed')}`,
          `  ${sp('ansi-coral', '" "')}`,
        ].join('\n'),
      };
    case 'graph':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '[note]')}${sp('ansi-muted', '---')}${sp('ansi-cyan', '[idea]')}`,
          `    ${sp('ansi-muted', '\\    /')}`,
          `    ${sp('ansi-green', '[link]')}${sp('ansi-muted', '--')}${sp('ansi-magenta', '[graph]')}`,
        ].join('\n'),
      };
    case 'modular':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '[vco]')}${sp('ansi-muted', '-&gt;')}${sp('ansi-cyan', '(o)')} ${sp('ansi-amber', '[vcf]')}${sp('ansi-muted', '-&gt;')}${sp('ansi-cyan', '(o)')}`,
          `${sp('ansi-muted', '  |          |')}`,
          `${sp('ansi-green', '[lfo]')}${sp('ansi-muted', '-----&gt;')}${sp('ansi-magenta', '[out]')}`,
        ].join('\n'),
      };
    case 'manuscript':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '# ch.01')} ${sp('ansi-muted', '-&gt;')} ${sp('ansi-cyan', '## scene 1')}`,
          `${sp('ansi-green', '@cast')}   ${sp('ansi-muted', '-&gt;')} ${sp('ansi-muted', '% synopsis')}`,
          `${sp('ansi-magenta', '@place')}  ${sp('ansi-muted', '-&gt;')} ${sp('ansi-cyan', '## scene 2')}`,
        ].join('\n'),
      };
    case 'sysex':
      return {
        lines: 3,
        html: [
          `${sp('ansi-cyan', 'F0 43')} ${sp('ansi-amber', '[patch bank]')} ${sp('ansi-cyan', 'F7')}`,
          `${sp('ansi-muted', '[pad][bass][lead][arp]')}`,
          `${sp('ansi-green', 'python')} ${sp('ansi-muted', '-&gt; hardware')}`,
        ].join('\n'),
      };
    case 'engine':
      return {
        lines: 3,
        html: [
          `${sp('ansi-cyan', '+----+')}  ${sp('ansi-amber', 'node')} ${sp('ansi-muted', '-&gt;')} ${sp('ansi-green', 'mesh')}`,
          `${sp('ansi-cyan', '/|  /|')}  ${sp('ansi-amber', 'tile')} ${sp('ansi-muted', '-&gt;')} ${sp('ansi-magenta', 'light')}`,
          `${sp('ansi-cyan', '+----+')}  ${sp('ansi-muted', 'open 2d / 3d')}`,
        ].join('\n'),
      };
    case 'granular':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '..:.:*:.')} ${sp('ansi-cyan', '/\\')} ${sp('ansi-amber', '..:*:..')}`,
          `${sp('ansi-coral', '::..:..')} ${sp('ansi-cyan', '/  \\/')} ${sp('ansi-coral', '..:.:')}`,
          `${sp('ansi-muted', 'grain cloud · 6x lfo')}`,
        ].join('\n'),
      };
    case 'chess':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '[r][ ][b][q]')}  ${sp('ansi-green', 'e2-&gt;e4')}`,
          `${sp('ansi-cyan', '[p][p][ ][p]')}  ${sp('ansi-muted', '1...c5')}`,
          `${sp('ansi-muted', '[ ][N][ ][ ]  ssh')}`,
        ].join('\n'),
      };
    case 'diskgraph':
      return {
        lines: 3,
        html: [
          `${sp('ansi-green', '▁▂▄▇█▆▃▂▁')}  ${sp('ansi-amber', '/dev/nvme0')}`,
          `${sp('ansi-muted', '─────────  read/write')}`,
          `${sp('ansi-cyan', '500ms tick')} ${sp('ansi-muted', '· 500 loc')}`,
        ].join('\n'),
      };
    case 'gopher':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '[0]')} ${sp('ansi-muted', 'text')}  ${sp('ansi-cyan', '──')} ${sp('ansi-amber', '[1]')} ${sp('ansi-muted', 'menu')}`,
          `${sp('ansi-amber', '[7]')} ${sp('ansi-muted', 'find')}  ${sp('ansi-cyan', '──')} ${sp('ansi-amber', '[h]')} ${sp('ansi-muted', 'html')}`,
          `${sp('ansi-green', 'gopher:// · gemini://')}`,
        ].join('\n'),
      };
    case 'rss':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '((o))')} ${sp('ansi-cyan', 'feed.xml')} ${sp('ansi-muted', '-&gt;')} ${sp('ansi-green', 'txt')}`,
          `      ${sp('ansi-muted', '[unread] -&gt; log')}`,
          `${sp('ansi-muted', 'read in order · local')}`,
        ].join('\n'),
      };
    case 'bookmarks':
      return {
        lines: 3,
        html: [
          `${sp('ansi-green', '[+]')} ${sp('ansi-amber', 'url')}  ${sp('ansi-muted', '──')} ${sp('ansi-cyan', '#tag #log')}`,
          `    ${sp('ansi-muted', '│    ── full-text')}`,
          `${sp('ansi-magenta', '[vault]')}  ${sp('ansi-muted', 'self-hosted')}`,
        ].join('\n'),
      };
    case 'arcade':
      return {
        lines: 3,
        html: [
          `  ${sp('ansi-amber', '__o__')}  ${sp('ansi-coral', '*')}   ${sp('ansi-cyan', 'o')}  ${sp('ansi-muted', '.')}`,
          `${sp('ansi-green', '_/_\\_/_\\_/\\__/\\_/\\_')}`,
          `${sp('ansi-muted', 'moon rover · ascii')}`,
        ].join('\n'),
      };
    case 'ansi-draw':
      return {
        lines: 3,
        html: [
          `${sp('ansi-coral', '░')}${sp('ansi-amber', '▒')}${sp('ansi-green', '▓')}${sp('ansi-cyan', '█')}  ${sp('ansi-muted', 'palette 0..255')}`,
          `${sp('ansi-amber', 'cp437')} ${sp('ansi-muted', '· frame 01/12')}`,
          `${sp('ansi-muted', 'terminal ansi canvas')}`,
        ].join('\n'),
      };
    case 'bbs':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '[board]')}${sp('ansi-muted', '─')}${sp('ansi-cyan', '[msg]')}${sp('ansi-muted', '─')}${sp('ansi-green', '[file]')}`,
          `   ${sp('ansi-muted', '│      │      │')}`,
          `${sp('ansi-muted', 'telnet · one room')}`,
        ].join('\n'),
      };
    case 'tools':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '&gt;_ [tool]')} ${sp('ansi-muted', '──')} ${sp('ansi-cyan', '[bench]')}`,
          `   ${sp('ansi-muted', '│            │')}`,
          `${sp('ansi-green', '[man]')}    ${sp('ansi-muted', '──')} ${sp('ansi-magenta', '[src]')}`,
        ].join('\n'),
      };
    case 'culture':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '+---+---+---+')} ${sp('ansi-muted', 'notes')}`,
          `${sp('ansi-amber', '|')} ${sp('ansi-cyan', 'o')} ${sp('ansi-amber', '|')} ${sp('ansi-green', '*')} ${sp('ansi-amber', '|')} ${sp('ansi-magenta', '+')} ${sp('ansi-amber', '|')} ${sp('ansi-muted', 'music')}`,
          `${sp('ansi-amber', '+---+---+---+')} ${sp('ansi-muted', 'print')}`,
        ].join('\n'),
      };
    case 'craft':
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '[draft]')} ${sp('ansi-muted', '──')} ${sp('ansi-cyan', '[cut]')}`,
          `   ${sp('ansi-muted', '│          │')}`,
          `${sp('ansi-green', '[join]')}  ${sp('ansi-muted', '──')} ${sp('ansi-magenta', '[work]')}`,
        ].join('\n'),
      };
    default:
      return {
        lines: 3,
        html: [
          `${sp('ansi-amber', '--- [section] ---')}`,
          `${sp('ansi-cyan', '&gt; plain text')} ${sp('ansi-muted', '·')} ${sp('ansi-green', 'tools')}`,
          `${sp('ansi-muted', '-----------------')}`,
        ].join('\n'),
      };
  }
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
  minWordsBefore = 38
): string {
  const firstParaMatch = /(<p[^>]*>)([\s\S]*?)(<\/p>)/.exec(html);
  if (!firstParaMatch) return html;

  const [fullPara, openTag, innerHtml, closeTag] = firstParaMatch;
  const startIdx = firstParaMatch.index;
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
        const cls = artHtml.trimStart().startsWith('<svg') ? 'ascii-inset vector-inset' : 'ascii-inset';
        pieceOut += `<span class="${cls}" aria-hidden="true">${artHtml}</span>`;
        injected = true;
      }
    }
    rebuilt.push(pieceOut);
  }

  const isVector = artHtml.trimStart().startsWith('<svg');
  const insetClass = isVector ? 'ascii-inset vector-inset' : 'ascii-inset';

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
