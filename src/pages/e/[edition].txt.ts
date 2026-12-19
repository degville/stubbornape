import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import {
  formatRawMarkdownImages,
  getTopicFigureOffset,
  orderEditionTopics,
} from '../../utils/figures';
import { NODE_NAME, NODE_STRAP, formatEdition, formatMsgId } from '../../utils/poll';
import { formatRawMarkdownPullQuotes } from '../../utils/pullQuotes';
import { formatRawVerdict } from '../../utils/verdict';

export async function getStaticPaths() {
  const editions = await getCollection('editions');
  return editions.map((editionEntry) => ({
    params: { edition: formatEdition(editionEntry.data.edition) },
    props: { editionEntry },
  }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const { editionEntry } = props;
  const baseUrl = site?.toString().replace(/\/$/, '') ?? 'https://stubbornape.com';
  const editionStr = formatEdition(editionEntry.data.edition);

  const members = await getCollection('members');
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const rawTopics = (await getCollection('topics')).filter(
    (t) => t.data.edition === editionEntry.data.edition
  );

  const ordered = orderEditionTopics(rawTopics);

  const hr = '='.repeat(72);
  const dash = '-'.repeat(72);
  const intro = (editionEntry.body ?? '').trim();

  const tocLines = ordered.map((t) => {
    const msgStr = formatMsgId(t.data.msgId);
    const handle = memberMap.get(t.data.author.id)?.data.handle ?? t.data.author.id;
    return `  #${msgStr}  ${t.data.title} (~${handle}, ${t.data.area.id})`;
  });

  const storySections = ordered.map((topic, idx) => {
    const author = memberMap.get(topic.data.author.id);
    const handle = author?.data.handle ?? topic.data.author.id;
    const msgStr = formatMsgId(topic.data.msgId);
    const tags = (topic.data.tags ?? []).map((t) => `#${t}`).join(' ');
    const body = formatRawMarkdownPullQuotes(
      formatRawMarkdownImages(
        topic.body?.trim() ?? '',
        editionEntry.data.edition,
        getTopicFigureOffset(topic, rawTopics)
      )
    );
    const rawVerdict = formatRawVerdict(topic.data.verdict);

    return [
      dash,
      `${idx === 0 ? 'LEAD   ' : 'STORY  '}: #${msgStr} — ${topic.data.title}`,
      `FROM   : ~${handle}${author ? ` (${author.data.name})` : ''}`,
      `BOARD  : ${topic.data.area.id}`,
      `TAGS   : ${tags}`,
      ...(topic.data.projectUrl ? [`LINK   : ${topic.data.projectUrl}`] : []),
      `URL    : ${baseUrl}/t/${msgStr}`,
      dash,
      '',
      body,
      ...(rawVerdict ? ['', rawVerdict] : []),
      '',
      '--',
      author?.data.sig.trim() ?? `~${handle}`,
    ].join('\n');
  });

  const output = [
    hr,
    `${NODE_NAME.toUpperCase()} // ${NODE_STRAP}`,
    `EDITION #${editionStr} — ${editionEntry.data.title}`,
    `DELIVERED ${editionEntry.data.deliveredAt} · ${ordered.length} ${ordered.length === 1 ? 'STORY' : 'STORIES'}`,
    `WEB: ${baseUrl}/e/${editionStr}`,
    hr,
    ...(intro ? ['', intro] : []),
    '',
    'IN THIS EDITION',
    ...tocLines,
    '',
    ...storySections.flatMap((section) => [section, '']),
    hr,
    `Reply with a letter: letters@stubbornape.com`,
    `Back issues: ${baseUrl}/archive · RSS: ${baseUrl}/rss.xml`,
    `[EOF · ${NODE_NAME} · edition #${editionStr}]`,
    '',
  ].join('\n');

  return new Response(output, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
