// What the valley remembers: one record per game, kept across games in local storage. Each record is brought up to
// date at every dawn, at a death and at an ending, so the history screen can show what every run came to.
import { RING } from '../content/hearths';
import { keptBy } from '../systems/hearths';
import { nameOf } from '../systems/npc';
import { dayOf } from './state';
import type { GameState, Mode } from './types';

const KEY = 'vatra:history';
/** The most runs kept; the oldest go first. */
const KEEP = 40;

/** What became of a person in one run, best first. */
export type Fate = 'kept' | 'lived' | 'met' | 'left' | 'died';
export const FATE_RANK: Fate[] = ['kept', 'lived', 'met', 'left', 'died'];

export interface RunRecord {
  seed: number;
  mode: Mode;
  /** When it was begun and last brought up to date (ms since 1970). */
  began: number;
  updated: number;
  /** The day reached, the deaths woken from, the notches cut by the door. */
  day: number;
  deaths: number;
  notches: number;
  /** The most fires of the ring burning at once. */
  hearths: number;
  /** Every ending this run reached, in order. */
  endings: string[];
  /** What became of each person met, and the name you knew them by. */
  fates: Record<string, Fate>;
  names?: Record<string, string>;
  /** The run is over: a death in one-life mode, or left after an ending without going on. */
  over: boolean;
  /** For a one-life death: what killed you. */
  cause?: string;
  // ---- for the anonymous play statistics (src/stats.ts), only filled in on the real site
  /** A random number for this playthrough, and whether this browser had played before it. */
  rid?: string;
  again?: boolean;
  mins?: number;
  sits?: number;
  causes?: string[];
  steps?: string[];
  places?: string[];
  /** The developer panel was opened in it: never counted. */
  dev?: boolean;
}

const store = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function loadHistory(): RunRecord[] {
  try { const x = JSON.parse(store()?.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x : []; } catch { return []; }
}
function saveHistory(rs: RunRecord[]): void {
  try { store()?.setItem(KEY, JSON.stringify(rs.slice(-KEEP))); } catch { /* full or blocked: the history is a nicety */ }
}

/** What became of each person this run. */
export function fatesOf(s: GameState): Record<string, Fate> {
  const out: Record<string, Fate> = {};
  for (const [id, n] of Object.entries(s.npcs)) {
    if (n.status === 'unknown') continue;
    out[id] = n.status === 'dead' ? 'died' : n.status === 'gone' ? 'left' : keptBy(s, id) ? 'kept' : n.status === 'home' ? 'lived' : 'met';
  }
  return out;
}

/** Bring this run's record up to date (and start one if there is none). */
export function noteRun(s: GameState, extra: { over?: boolean; cause?: string } = {}): RunRecord {
  const rs = loadHistory();
  let r = rs.find((x) => x.seed === s.seed && x.mode === s.mode);
  if (!r) {
    r = { seed: s.seed, mode: s.mode, began: Date.now(), updated: Date.now(), day: 1, deaths: 0, notches: 0, hearths: 0, endings: [], fates: {}, over: false };
    rs.push(r);
  }
  r.updated = Date.now();
  // waking at an earlier dawn after a death goes back in time; the record keeps the furthest the run has come
  r.day = Math.max(r.day, dayOf(s));
  r.deaths = Math.max(r.deaths, s.deaths);
  r.notches = Math.max(r.notches, s.vars['notches'] ?? 0);
  r.hearths = Math.max(r.hearths, s.vars['hearths_peak'] ?? 0, RING.filter((h) => s.flags[h.flag]).length);
  // (s.endings carries every ending ever found, from all games: only the one reached now belongs to this run)
  if (s.ended && !r.endings.includes(s.ended)) r.endings.push(s.ended);
  // a fate seen is not unseen by waking at an earlier dawn: keep the furthest (left or died over met, kept over lived)
  for (const [id, f] of Object.entries(fatesOf(s))) {
    const was = r.fates[id];
    if (!was || f === 'died' || f === 'left' || (f === 'kept' && was !== 'died') || (f === 'lived' && was === 'met')) r.fates[id] = f;
    (r.names ??= {})[id] = nameOf(s, id);
  }
  if (extra.over) r.over = true;
  if (extra.cause) r.cause = extra.cause;
  saveHistory(rs);
  return r;
}

/** Bring this run's record up to date, then change it: `fn` gets the record and all the records kept. */
export function editRun(s: GameState, fn: (r: RunRecord, all: RunRecord[]) => void): RunRecord {
  const fresh = noteRun(s);
  const rs = loadHistory();
  const r = rs.find((x) => x.seed === s.seed && x.mode === s.mode) ?? fresh;
  fn(r, rs);
  saveHistory(rs);
  return r;
}

/** Everything a person has come to across every run: the set of fates seen for each. */
export function fatesSeen(rs: RunRecord[]): Record<string, Set<Fate>> {
  const out: Record<string, Set<Fate>> = {};
  for (const r of rs) for (const [id, f] of Object.entries(r.fates)) (out[id] ??= new Set()).add(f);
  return out;
}
