export const BLOCK_GLYPHS: Record<string, [string, string, string]> = {
  A: ['▄▀▀▄', '█▀▀█', '▀  ▀'],
  B: ['█▀▀▄', '█▀▀▄', '▀▀▀ '],
  C: ['▄▀▀▀', '█   ', ' ▀▀▀'],
  D: ['█▀▀▄', '█  █', '▀▀▀ '],
  E: ['█▀▀▀', '█▀▀ ', '▀▀▀▀'],
  F: ['█▀▀▀', '█▀▀ ', '▀   '],
  G: ['▄▀▀▀', '█ ▀█', ' ▀▀▀'],
  H: ['█  █', '█▀▀█', '▀  ▀'],
  I: ['▀█▀', ' █ ', '▀▀▀'],
  J: ['  ▀█', '   █', '▀▀▀ '],
  K: ['█ ▄▀', '█▀▄ ', '▀  ▀'],
  L: ['█   ', '█   ', '▀▀▀▀'],
  M: ['█▄ ▄█', '█ ▀ █', '▀   ▀'],
  N: ['█▄ █', '█ ▀█', '▀  ▀'],
  O: ['▄▀▀▄', '█  █', ' ▀▀ '],
  P: ['█▀▀▄', '█▀▀ ', '▀   '],
  Q: ['▄▀▀▄', '█  █', ' ▀▀▄'],
  R: ['█▀▀▄', '█▀▄ ', '▀  ▀'],
  S: ['▄▀▀▀', ' ▀▀▄', '▀▀▀ '],
  T: ['▀▀█▀▀', '  █  ', '  ▀  '],
  U: ['█  █', '█  █', ' ▀▀ '],
  V: ['█   █', '▀▄ ▄▀', '  ▀  '],
  W: ['█   █', '█ ▄ █', '▀▄▀▄▀'],
  X: ['▀▄ ▄▀', '  █  ', '▄▀ ▀▄'],
  Y: ['█   █', ' ▀▄▀ ', '  ▀  '],
  Z: ['▀▀▀▀█', ' ▄▀▀ ', '▀▀▀▀▀'],
  '0': ['▄▀▀▄', '█▄▀█', ' ▀▀ '],
  '1': ['▄█ ', ' █ ', '▀▀▀'],
  '2': ['▀▀█▄', ' ▄▀ ', '▀▀▀▀'],
  '3': ['▀▀█▄', ' ▀█▄', '▀▀▀ '],
  '4': ['█  █', '▀▀▀▀', '   ▀'],
  '5': ['█▀▀▀', '▀▀▀▄', '▀▀▀ '],
  '6': ['▄▀▀▀', '█▀▀▄', ' ▀▀ '],
  '7': ['▀▀▀█', '  █ ', '  ▀ '],
  '8': ['▄▀▀▄', '█▀▀█', ' ▀▀ '],
  '9': ['▄▀▀▄', ' ▀▀█', '▀▀▀ '],
};

export function getBlockDropCap(char: string): string | null {
  const key = char.toUpperCase();
  const rows = BLOCK_GLYPHS[key];
  return rows ? rows.join('\n') : null;
}

export interface SplitDropCap {
  letter: string;
  art: string;
  rest: string;
}

export function splitDropCap(text: string): SplitDropCap | null {
  const trimmed = text.trimStart();
  const match = /^([A-Za-z0-9])([\s\S]*)$/.exec(trimmed);
  if (!match) return null;
  const letter = match[1];
  const art = getBlockDropCap(letter);
  if (!art) return null;
  return { letter, art, rest: match[2] };
}

/**
 * Replaces the opening alphanumeric character of the first `<p>` in rendered
 * Markdown HTML with a 3-line half-block drop cap + `.sr-only` letter.
 */
export function injectHtmlDropCap(html: string): string {
  return html.replace(/(<p[^>]*>)([A-Za-z0-9])/, (full, openTag: string, letter: string) => {
    const art = getBlockDropCap(letter);
    if (!art) return full;
    return `${openTag}<span class="ascii-dropcap" aria-hidden="true">${art}</span><span class="sr-only">${letter}</span>`;
  });
}
