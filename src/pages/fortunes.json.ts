import type { APIRoute } from 'astro';
import { getFortunes } from '../utils/fortunes';

export const GET: APIRoute = async () => {
  return new Response(JSON.stringify(getFortunes()), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
