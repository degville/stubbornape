import type { CollectionEntry } from 'astro:content';
import { getPrimaryTag } from '../data/tags';
import { formatRawMarkdownImages, getTopicFigureOffset } from './figures';
import { formatRawMarkdownPullQuotes } from './pullQuotes';
import { formatEdition, formatMsgId } from './poll';
import { formatRawVerdict } from './verdict';

export interface BuildRssOptions {
  title: string;
  link: string;
  description: string;
  baseUrl: string;
  topics: CollectionEntry<'topics'>[];
  allTopics?: CollectionEntry<'topics'>[];
  memberMap: Map<string, CollectionEntry<'members'>>;
  boardMap: Map<string, CollectionEntry<'areas'>>;
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildRssXml({
  title,
  link,
  description,
  baseUrl,
  topics,
  allTopics,
  memberMap,
  boardMap,
}: BuildRssOptions): string {
  const editionPool = allTopics ?? topics;
  const items = topics
    .map((topic) => {
      const id = formatMsgId(topic.data.msgId);
      const url = `${baseUrl}/t/${id}`;
      const author = memberMap.get(topic.data.author.id);
      const board = boardMap.get(topic.data.area.id);
      const handle = author?.data.handle ?? topic.data.author.id;
      const authorLabel = author ? `~${handle} (${author.data.name})` : `~${handle}`;
      const boardTitle = board?.data.title ?? topic.data.area.id;
      const edPart = topic.data.edition ? ` · Edition #${formatEdition(topic.data.edition)}` : '';
      const tags = topic.data.tags ?? [];
      const primaryTag = getPrimaryTag(tags);
      const tagPart = tags.map((t) => `#${t}`).join(' ');
      const formattedBody = formatRawMarkdownPullQuotes(
        formatRawMarkdownImages(
          topic.body?.trim() ?? '',
          topic.data.edition,
          getTopicFigureOffset(topic, editionPool)
        )
      );
      const rawVerdict = formatRawVerdict(topic.data.verdict);
      const fullDescription = [
        `${authorLabel} · ${boardTitle}${edPart}${tagPart ? ` · ${tagPart}` : ''}`,
        ...(topic.data.excerpt ? ['', topic.data.excerpt.trim()] : []),
        '',
        formattedBody,
        ...(rawVerdict ? ['', rawVerdict] : []),
        '',
        `Plain text: ${baseUrl}/raw/${id}.txt`,
      ].join('\n');

      const tagCategories = tags
        .map((t) => `      <category>${escapeXml(t)}</category>`)
        .join('\n');

      return `    <item>
      <title>#${id}: ${escapeXml(topic.data.title)} [${escapeXml(primaryTag)}]</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(`${topic.data.publishedAt}T02:00:00Z`).toUTCString()}</pubDate>
      <category>${escapeXml(boardTitle)}</category>
${tagCategories}
      <description>${escapeXml(fullDescription)}</description>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(link)}</link>
    <description>${escapeXml(description)}</description>
${items}
  </channel>
</rss>`;
}
