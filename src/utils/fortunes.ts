import fortunesRaw from '../data/fortunes.txt?raw';

export function getFortunes(): string[] {
  return fortunesRaw
    .split(/\r?\n%\r?\n/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const allFortunes = getFortunes();
export const DEFAULT_FORTUNE = allFortunes[0] ?? '';
