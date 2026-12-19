import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { formatRawMarkdownImages, getTopicFigureOffset } from '../../utils/figures';
import { formatRawMarkdownPullQuotes } from '../../utils/pullQuotes';
import { formatMsgId } from '../../utils/poll';
import { formatRawVerdict } from '../../utils/verdict';

export async function getStaticPaths() {
  const topics = await getCollection('topics');
  return topics.map((topic) => ({
    params: { id: formatMsgId(topic.data.msgId) },
    props: { topic },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { topic } = props;
  const members = await getCollection('members');
  const allTopics = await getCollection('topics');
  const author = members.find((m) => m.id === topic.data.author.id);
  const msgStr = formatMsgId(topic.data.msgId);
  const rawVerdict = formatRawVerdict(topic.data.verdict);

  const lines = [
    '------------------------------------------------------------------------',
    `BOARD  : ${topic.data.area.id}`,
    `MSG-ID : #${msgStr} (posted ${topic.data.publishedAt})`,
    `FROM   : ~${author?.data.handle ?? topic.data.author.id}${author ? ` (${author.data.name})` : ''}`,
    `SUBJ   : ${topic.data.title}`,
    `TAGS   : ${(topic.data.tags ?? []).map((t) => `#${t}`).join(' ')}`,
    ...(topic.data.category ? [`KIND   : ${topic.data.category}`] : []),
    ...(topic.data.projectUrl ? [`LINK   : ${topic.data.projectUrl}`] : []),
    '------------------------------------------------------------------------',
    '',
    formatRawMarkdownPullQuotes(
      formatRawMarkdownImages(
        topic.body?.trim() ?? '',
        topic.data.edition,
        getTopicFigureOffset(topic, allTopics)
      )
    ),
    ...(rawVerdict ? ['', rawVerdict] : []),
    '',
    '--',
    author?.data.sig.trim() ?? `~${topic.data.author.id}`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
