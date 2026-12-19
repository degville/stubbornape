import type { CollectionEntry } from 'astro:content';
import { getPrimaryTag } from '../data/tags';
import { stripMarkdownPullQuotes } from './pullQuotes';

const STANDALONE_MD_IMAGE_RE = /^!\[([^\]]*)\]\([^)\s]+(?:\s+(?:"([^"]*)"|'([^']*)'))?\)\s*$/gm;

export function formatFigureCode(figIndex: number, edition?: number): string {
  const fig = String(figIndex).padStart(2, '0');
  return edition !== undefined ? `FIG. ${String(edition).padStart(3, '0')}.${fig}` : `FIG. ${fig}`;
}

export function countMarkdownImages(body: string | undefined): number {
  if (!body) return 0;
  return body.match(new RegExp(STANDALONE_MD_IMAGE_RE.source, 'gm'))?.length ?? 0;
}

function cleanWordCount(body: string | undefined): number {
  const clean = body ? stripMarkdownPullQuotes(stripMarkdownImages(body)) : '';
  return clean ? clean.split(/\s+/).filter(Boolean).length : 0;
}

export function orderEditionTopics(
  topics: CollectionEntry<'topics'>[]
): CollectionEntry<'topics'>[] {
  const sorted = [...topics].sort((a, b) => a.data.msgId - b.data.msgId);
  const leadTopic =
    sorted.find((t) => t.data.lead === true) ??
    sorted.find((t) => getPrimaryTag(t.data.tags) === 'essay') ??
    [...sorted].sort((a, b) => cleanWordCount(b.body) - cleanWordCount(a.body))[0];

  return leadTopic ? [leadTopic, ...sorted.filter((t) => t.id !== leadTopic.id)] : sorted;
}

export function getTopicFigureOffset(
  topic: CollectionEntry<'topics'>,
  allTopics: CollectionEntry<'topics'>[]
): number {
  const edition = topic.data.edition;
  if (edition === undefined) return 0;

  const ordered = orderEditionTopics(allTopics.filter((t) => t.data.edition === edition));
  let offset = 0;
  for (const item of ordered) {
    if (item.id === topic.id) break;
    offset += countMarkdownImages(item.body);
  }
  return offset;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function escapeHtmlText(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getAttr(attrs: string, name: string): string {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const match = re.exec(attrs);
  return decodeHtmlEntities((match?.[1] ?? match?.[2] ?? '').trim());
}

/**
 * Replaces standalone `<p><img ...></p>` blocks in rendered Markdown HTML with
 * unboxed archival figure plates numbered consistently as `FIG. 042.01`.
 */
export function enhanceHtmlFigures(html: string, edition?: number, startIndex = 0): string {
  let figIndex = startIndex;

  return html.replace(/<p>\s*(<img\s+([^>]*?)\/?\s*>)\s*<\/p>/gi, (_full, imgTag: string, attrs: string) => {
    figIndex++;
    const figCode = formatFigureCode(figIndex, edition);
    const figPad = String(figIndex).padStart(2, '0');
    const figId = edition !== undefined
      ? `fig-${String(edition).padStart(3, '0')}-${figPad}`
      : `fig-${figPad}`;

    const src = getAttr(attrs, 'src');
    const alt = getAttr(attrs, 'alt');
    const title = getAttr(attrs, 'title');
    const caption = title || alt;
    const safeImgTag = imgTag.replace(/\s+title\s*=\s*(?:"[^"]*"|'[^']*')/i, '');

    const frameContent = src
      ? `<a class="plate-frame" href="${src}" target="_blank" rel="noopener noreferrer" aria-label="Open ${figCode} full size">${safeImgTag}</a>`
      : `<div class="plate-frame">${safeImgTag}</div>`;

    const codeEl = src
      ? `<a class="plate-code" href="${src}" target="_blank" rel="noopener noreferrer" title="Open ${figCode} full size" aria-label="Open ${figCode} full size">${figCode}</a>`
      : `<span class="plate-code">${figCode}</span>`;

    return [
      `<figure class="plate" id="${figId}">`,
      `<div class="plate-meta">`,
      codeEl,
      `</div>`,
      frameContent,
      caption ? `<figcaption class="plate-caption">${escapeHtmlText(caption)}</figcaption>` : '',
      `</figure>`,
    ].join('');
  });
}

/**
 * Formats standalone Markdown images in `/raw/<id>.txt`, `/e/<edition>.txt`,
 * and RSS endpoints as clean numbered BBS figure references instead of leaking
 * relative asset paths.
 */
export function formatRawMarkdownImages(body: string, edition?: number, startIndex = 0): string {
  let figIndex = startIndex;
  const re = new RegExp(STANDALONE_MD_IMAGE_RE.source, 'gm');
  return body.replace(re, (_full, alt: string, doubleQuoted?: string, singleQuoted?: string) => {
    figIndex++;
    const code = formatFigureCode(figIndex, edition);
    const caption = (doubleQuoted ?? singleQuoted ?? '').trim() || alt.trim();
    return caption ? `[${code}: ${caption}]` : `[${code}]`;
  });
}

/**
 * Strips standalone Markdown image lines from prose excerpts, previews, RSS snippets,
 * and reading-time word counts.
 */
export function stripMarkdownImages(body: string): string {
  return body.replace(/^!\[[^\]]*\]\([^)]+\)\s*$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}
