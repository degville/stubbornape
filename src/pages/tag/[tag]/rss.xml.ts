import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { TAG_IDS, TAG_META, type TagId } from '../../../data/tags';
import { NODE_NAME } from '../../../utils/poll';
import { buildRssXml } from '../../../utils/rss';

export function getStaticPaths() {
  return TAG_IDS.map((tag) => ({
    params: { tag },
    props: { tag },
  }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const { tag } = props as { tag: TagId };
  const baseUrl = site?.toString().replace(/\/$/, '') ?? 'https://stubbornape.com';
  const allTopics = await getCollection('topics');
  const topics = allTopics
    .filter((t) => (t.data.tags ?? []).includes(tag))
    .sort((a, b) => b.data.msgId - a.data.msgId);
  const members = await getCollection('members');
  const areas = await getCollection('areas');

  const meta = TAG_META[tag];
  const xml = buildRssXml({
    title: `#${tag} — ${NODE_NAME}`,
    link: `${baseUrl}/tag/${tag}`,
    description: `${meta.description} Cross-board feed from ${NODE_NAME}.`,
    baseUrl,
    topics,
    allTopics,
    memberMap: new Map(members.map((m) => [m.id, m])),
    boardMap: new Map(areas.map((a) => [a.id, a])),
  });

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
