import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getPrimaryTag } from '../data/tags';
import {
  formatEdition,
  formatMsgId,
  getExcerpt,
  getReadingTime,
} from '../utils/poll';

export const GET: APIRoute = async () => {
  const boards = await getCollection('areas');
  const members = await getCollection('members');
  const topics = (await getCollection('topics')).sort((a, b) => b.data.msgId - a.data.msgId);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const boardMap = new Map(boards.map((b) => [b.id, b]));

  const index = topics.map((topic) => {
    const author = memberMap.get(topic.data.author.id);
    const board = boardMap.get(topic.data.area.id);
    const msgStr = formatMsgId(topic.data.msgId);
    const excerpt = getExcerpt(topic.data.excerpt, topic.body);
    const readTime = getReadingTime(topic.body);
    const handle = author?.data.handle ?? topic.data.author.id;
    const boardTitle = board?.data.title ?? topic.data.area.id;
    const editionStr = topic.data.edition ? formatEdition(topic.data.edition) : null;
    const tags = topic.data.tags ?? [];
    const primaryTag = getPrimaryTag(tags);
    const tagTokens = tags.map((t) => `#${t}`).join(' ');
    const searchBlob = `${topic.data.title} ${excerpt} ${topic.data.category ?? ''} ${tags.join(' ')} ${tagTokens} ~${handle} ${boardTitle} ${topic.data.area.id} #${msgStr}`.toLowerCase();

    return {
      msgId: topic.data.msgId,
      msgStr,
      title: topic.data.title,
      excerpt,
      boardId: topic.data.area.id,
      boardTitle,
      tags,
      primaryTag,
      handle,
      publishedAt: topic.data.publishedAt,
      readTime,
      editionStr,
      searchBlob,
    };
  });

  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
