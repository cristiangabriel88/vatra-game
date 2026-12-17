// Receives the summary of one playthrough (src/stats.ts) and keeps the latest one. The sender's address is never stored.
import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';
import { cleanPlay, keyOf, MAX_BYTES, type Play } from '../../src/stats-shape';

type Put = (key: string, value: Play & { seen: number }) => Promise<unknown>;
const put: Put = (key, value) => getStore('plays').setJSON(key, value);

export async function receive(req: Request, save: Put, now = Date.now()): Promise<Response> {
  const no = (status: number): Response => new Response(null, { status });
  if (req.method !== 'POST') return no(405);
  // only the game's own page may send
  const from = req.headers.get('origin');
  try { if (!from || new URL(from).host !== new URL(req.url).host) return no(403); } catch { return no(403); }
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return no(413);
  const body = await req.text();
  if (new TextEncoder().encode(body).length > MAX_BYTES) return no(413);
  let play: Play | null = null;
  try { play = cleanPlay(JSON.parse(body), now); } catch { /* not JSON */ }
  if (!play) return no(400);
  await save(keyOf(play), { ...play, seen: now });
  return no(204);
}

export default (req: Request): Promise<Response> => receive(req, put);
export const config: Config = { path: '/api/ping', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
