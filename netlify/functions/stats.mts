// Gives the kept playthroughs to the statistics page (public/stats.html), to whoever knows the passphrase in STATS_KEY.
import { createHash, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';

/** The most playthroughs sent at once, newest months first: keeps the answer under the size limit. */
const MOST = 4000;
const hash = (s: string): Buffer => createHash('sha256').update(s).digest();
export const allowed = (given: string | null, key: string | undefined): boolean => !!key && !!given && timingSafeEqual(hash(given), hash(key));

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default async (req: Request): Promise<Response> => {
  const key = process.env.STATS_KEY;
  if (!key) return json({ error: 'STATS_KEY is not set in Netlify yet.' }, 503);
  // the page sends it percent-encoded, since a header cannot carry every letter
  let given: string | null = null;
  try { given = decodeURIComponent(req.headers.get('x-stats-key') ?? ''); } catch { /* malformed */ }
  if (!allowed(given, key)) return json({ error: 'That is not the passphrase.' }, 401);
  const from = new URL(req.url).searchParams.get('from') ?? '';
  const store = getStore('plays');
  const { blobs } = await store.list({ prefix: 'runs/' });
  const keys = blobs.map((b) => b.key).filter((k) => k.slice(5, 12) >= from).sort().reverse();
  const take = keys.slice(0, MOST);
  const runs: unknown[] = [];
  for (let i = 0; i < take.length; i += 60) runs.push(...await Promise.all(take.slice(i, i + 60).map((k) => store.get(k, { type: 'json' }).catch(() => null))));
  return json({ runs: runs.filter(Boolean), total: blobs.length, left: keys.length - take.length });
};
export const config: Config = { path: '/api/stats', method: 'GET', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
