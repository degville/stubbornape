import { stripMarkdownImages } from './figures';
import { stripMarkdownPullQuotes } from './pullQuotes';

export const NODE_NAME = 'stubborn ape';
export const NODE_STRAP = 'craft, tools & culture';
export const NEWSLETTER_ACTION = 'https://buttondown.com/api/emails/embed-subscribe/degville';
export const NEWSLETTER_EMAIL_FIELD = 'email';
export const NEWSLETTER_MAILTO = 'subscribe@stubbornape.com';

/**
 * Computes the next scheduled mail run (Wednesday=3 at 02:00 UTC)
 * relative to the given build timestamp.
 */
export function getNextMailRunLabel(now = new Date()): string {
  const mailDays = [3]; // Wed
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + offset,
        2,
        0,
        0
      )
    );
    if (mailDays.includes(candidate.getUTCDay()) && candidate.getTime() > now.getTime()) {
      const day = dayNames[candidate.getUTCDay()];
      const isoDate = candidate.toISOString().slice(0, 10);
      return `${day} ${isoDate} 02:00 UTC`;
    }
  }
  return 'WED 02:00 UTC';
}

export function formatMsgId(id: number): string {
  return String(id).padStart(3, '0');
}

export function formatEdition(edition: number): string {
  return String(edition).padStart(3, '0');
}

export function getReadingTime(body: string | undefined): string {
  const clean = body ? stripMarkdownPullQuotes(stripMarkdownImages(body)) : '';
  if (!clean) return '1 min read';
  const words = clean.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 220));
  return `${minutes} min read`;
}

export function getExcerpt(explicit: string | undefined, body: string | undefined): string {
  if (explicit && explicit.trim().length > 0) return explicit.trim();
  const clean = body ? stripMarkdownPullQuotes(stripMarkdownImages(body)) : '';
  if (!clean) return '';
  const firstPara = clean
    .split(/\n\s*\n/)[0]
    ?.replace(/\s+/g, ' ')
    .replace(/[#*_`>]/g, '')
    .trim();
  if (!firstPara) return '';
  return firstPara.length > 160 ? `${firstPara.slice(0, 157).trimEnd()}...` : firstPara;
}

export interface StoryPreview {
  paragraphs: string[];
  isTruncated: boolean;
  readTime: string;
  totalWords: number;
}

/**
 * Truncates Markdown body prose cleanly at sentence boundaries up to `maxWords`
 * (with a small cushion to avoid mid-sentence cuts) for broadsheet front-page previews.
 */
export function getStoryPreview(body: string | undefined, maxWords: number): StoryPreview {
  const clean = body ? stripMarkdownPullQuotes(stripMarkdownImages(body)) : '';
  const readTime = getReadingTime(clean);
  if (!clean) {
    return { paragraphs: [], isTruncated: false, readTime, totalWords: 0 };
  }

  const rawParas = clean
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const totalWords = rawParas.reduce((sum, p) => sum + p.split(/\s+/).length, 0);
  const outParas: string[] = [];
  let shownWords = 0;
  let sentenceCount = 0;
  let stopped = false;

  for (const para of rawParas) {
    if (stopped) break;
    const sentences = para.split(/(?<=[.!?])\s+/).filter(Boolean);
    const kept: string[] = [];

    for (const sentence of sentences) {
      const w = sentence.split(/\s+/).length;
      if (sentenceCount === 0 && w > maxWords + 25) {
        const clipped = sentence.split(/\s+/).slice(0, maxWords).join(' ').replace(/[,;:\-]+$/, '');
        kept.push(`${clipped}…`);
        shownWords += maxWords;
        sentenceCount++;
        stopped = true;
        break;
      }

      const withinLimit = shownWords + w <= maxWords + 10;
      const needMinimum = sentenceCount < 2 && shownWords < 22 && shownWords + w <= maxWords + 16;

      if (sentenceCount === 0 || withinLimit || needMinimum) {
        kept.push(sentence);
        shownWords += w;
        sentenceCount++;
        if (shownWords >= maxWords) {
          stopped = true;
          break;
        }
      } else {
        stopped = true;
        break;
      }
    }

    if (kept.length > 0) {
      outParas.push(kept.join(' '));
    }
  }

  return {
    paragraphs: outParas,
    isTruncated: shownWords < totalWords,
    readTime,
    totalWords,
  };
}

export function formatPreviewHtml(paragraph: string): string {
  const escaped = paragraph
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
}
