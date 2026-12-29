import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { NODE_NAME, NODE_STRAP } from '../utils/poll';
import { buildRssXml } from '../utils/rss';

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = site?.toString().replace(/\/$/, '') ?? 'https://stubbornape.com';
  const topics = (await getCollection('topics')).sort((a, b) => b.data.msgId - a.data.msgId);
  const members = await getCollection('members');
  const areas = await getCollection('areas');

  const xml = buildRssXml({
    title: NODE_NAME,
    link: baseUrl,
    description: `${NODE_STRAP} — new edition every Wednesday, nothing in between.`,
    baseUrl,
    topics,
    memberMap: new Map(members.map((m) => [m.id, m])),
    boardMap: new Map(areas.map((a) => [a.id, a])),
  });

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
