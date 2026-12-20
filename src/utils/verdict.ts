export const VERDICT_RATINGS = ['skip', 'mixed', 'recommended', 'essential'] as const;

export type VerdictRating = (typeof VERDICT_RATINGS)[number];

export interface VerdictData {
  rating: VerdictRating;
  note?: string;
}

export interface VerdictMeta {
  label: string;
  meaning: string;
  tone: 'coral' | 'cyan' | 'green' | 'amber';
}

export const VERDICT_META: Record<VerdictRating, VerdictMeta> = {
  skip: {
    label: 'SKIP',
    meaning: 'Skip — not worth your time',
    tone: 'coral',
  },
  mixed: {
    label: 'MIXED',
    meaning: 'Mixed — interesting with caveats',
    tone: 'cyan',
  },
  recommended: {
    label: 'RECOMMENDED',
    meaning: 'Recommended',
    tone: 'green',
  },
  essential: {
    label: 'ESSENTIAL',
    meaning: 'Essential',
    tone: 'amber',
  },
};

export function formatRawVerdict(verdict?: VerdictData): string {
  if (!verdict) return '';
  const meta = VERDICT_META[verdict.rating];
  const note = verdict.note?.trim();
  const rule = '- '.repeat(36).trim();
  const line = `VERDICT : ${meta.label}${note ? ` · ${note}` : ''}`;
  return [rule, line, rule].join('\n');
}
