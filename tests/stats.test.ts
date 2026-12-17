// The anonymous play statistics: what is sent, and what the server lets in.
import { beforeEach, describe, expect, it } from 'vitest';
import { receive } from '../netlify/functions/ping.mjs';
import { allowed } from '../netlify/functions/stats.mjs';
import { loadHistory } from '../src/engine/history';
import { newGame } from '../src/engine/state';
import * as game from '../src/game';
import { noteStats, playOf } from '../src/stats';
import { cleanPlay, keyOf, MAX_BYTES } from '../src/stats-shape';

beforeEach(() => {
  const m = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
});
const fresh = (seed = 7) => { const s = newGame(seed, 'forgiving'); game.begin(s); return s; };
const sent = (seed = 7) => { const s = fresh(seed); return playOf(s, noteStats(s, { sit: true, mins: 1.25 }), 'start', true, false); };
const post = (body: string, origin = 'https://playvatra.com') => new Request('https://playvatra.com/api/ping', { method: 'POST', body, headers: { origin } });

describe('the summary of a playthrough', () => {
  it('keeps one id, adds up time, and never sends the seed', () => {
    const s = fresh(123456789);
    const a = noteStats(s, { mins: 2, sit: true });
    const b = noteStats(s, { mins: 3, cause: 'cold' });
    expect(b.rid).toBe(a.rid);
    expect(b.mins).toBe(5);
    expect(b.causes).toEqual(['cold']);
    expect(JSON.stringify(playOf(s, b, 'dawn', false, true))).not.toContain('123456789');
    expect(loadHistory()).toHaveLength(1);
  });
  it('says when the browser has played before', () => {
    expect(sent(1).again).toBe(false);
    expect(sent(2).again).toBe(true);
  });
  it('a step once reached is not lost by waking at an earlier dawn', () => {
    const s = fresh();
    s.flags['know_ledger'] = true; s.visited['tower'] = 1;
    noteStats(s);
    delete s.flags['know_ledger']; s.visited = {};
    const r = noteStats(s);
    expect(r.steps).toEqual(['out', 'book']);
    expect(r.places).toEqual(['tower']);
  });
  it('passes the server check unchanged', () => {
    const p = sent();
    expect(cleanPlay(JSON.parse(JSON.stringify(p)), Date.now())).toEqual(p);
  });
});

describe('the server', () => {
  it('keeps a good summary under the month it began', async () => {
    const p = sent();
    const kept: Record<string, unknown> = {};
    const res = await receive(post(JSON.stringify(p)), async (k, v) => { kept[k] = v; });
    expect(res.status).toBe(204);
    expect(Object.keys(kept)).toEqual([keyOf(p)]);
  });
  it('turns away strangers, rubbish and anything too big', async () => {
    const save = async (): Promise<void> => { throw new Error('must not be saved'); };
    const good = JSON.stringify(sent());
    expect((await receive(post(good, 'https://example.com'), save)).status).toBe(403);
    expect((await receive(post('{'), save)).status).toBe(400);
    expect((await receive(post(JSON.stringify({ ...JSON.parse(good), id: '../x' })), save)).status).toBe(400);
    expect((await receive(post(JSON.stringify({ ...JSON.parse(good), pad: 'x'.repeat(MAX_BYTES) })), save)).status).toBe(413);
  });
  it('drops fields it does not know and bounds the rest', () => {
    const p = cleanPlay({ ...sent(), email: 'a@b.c', mins: 1e99, day: -4, places: ['tower', '<b>'], fates: { radu: 'met', x: 'eaten' } }, Date.now())!;
    expect(p).not.toHaveProperty('email');
    expect([p.mins, p.day, p.places, p.fates]).toEqual([1e5, 0, ['tower'], { radu: 'met' }]);
  });
  it('the passphrase must be set and must match', () => {
    expect(allowed('a', undefined)).toBe(false);
    expect(allowed('', '')).toBe(false);
    expect(allowed('wrong', 'right')).toBe(false);
    expect(allowed('right', 'right')).toBe(true);
  });
});
