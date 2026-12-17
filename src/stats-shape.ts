// What one playthrough tells the author's statistics, shared by the game (src/stats.ts) and the server functions
// (netlify/functions). No names, no address, no seed, nothing about the browser: a random number for the playthrough
// and what happened in it.
export const STEPS = ['fire', 'day2', 'out', 'met', 'home', 'book', 'hearth1', 'hearth4', 'hearth8', 'ending'] as const;
export type Step = (typeof STEPS)[number];
export const WHYS = ['start', 'dawn', 'death', 'ending', 'hide', 'leave'] as const;
export type Why = (typeof WHYS)[number];

export interface Play {
  id: string;
  began: number;
  why: Why;
  mode: string;
  /** This browser had a playthrough before this one. */
  again: boolean;
  touch: boolean;
  sound: boolean;
  /** Minutes really played, and how many times it was sat down to. */
  mins: number;
  sits: number;
  day: number;
  deaths: number;
  causes: string[];
  notches: number;
  hearths: number;
  endings: string[];
  steps: string[];
  places: string[];
  fates: Record<string, string>;
  journal: number;
  built: number;
  /** A one-life game that is over. */
  over: boolean;
  /** Where the game stood when this was sent. */
  stop: { day: number; hour: number; at: string; scene: string; food: number; water: number; warmth: number; rest: number; mind: number; health: number };
}

export const MAX_BYTES = 4096;

const num = (x: unknown, hi: number, dp = 0): number => {
  const n = typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(0, x)) : 0;
  return Number(n.toFixed(dp));
};
const str = (x: unknown, len: number): string => (typeof x === 'string' ? x.slice(0, len) : '');
const ident = (x: unknown): string => { const s = str(x, 48); return /^[\w:.\-]*$/.test(s) ? s : ''; };
const list = (x: unknown, n: number, f: (y: unknown) => string): string[] => (Array.isArray(x) ? x.slice(0, n).map(f).filter(Boolean) : []);

/** Keep only the known fields, each in its proper type and range. Null when it is not a playthrough at all. */
export function cleanPlay(x: unknown, now: number): Play | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const id = str(o.id, 33);
  if (!/^[0-9a-f]{16,32}$/.test(id)) return null;
  if (!WHYS.includes(o.why as Why) || !['forgiving', 'hard', 'permadeath'].includes(o.mode as string)) return null;
  const began = num(o.began, 1e14);
  if (began > now + 864e5 || began < now - 3 * 365 * 864e5) return null;
  const p = (o.stop && typeof o.stop === 'object' ? o.stop : {}) as Record<string, unknown>;
  const fates: Record<string, string> = {};
  if (o.fates && typeof o.fates === 'object') for (const [k, v] of Object.entries(o.fates).slice(0, 40)) {
    if (/^[a-z][\w-]{0,30}$/.test(k) && ['kept', 'lived', 'met', 'left', 'died'].includes(v as string)) fates[k] = v as string;
  }
  return {
    id, began, why: o.why as Why, mode: o.mode as string,
    again: o.again === true, touch: o.touch === true, sound: o.sound === true, over: o.over === true,
    mins: num(o.mins, 1e5, 1), sits: num(o.sits, 1e4), day: num(o.day, 9999), deaths: num(o.deaths, 9999),
    causes: list(o.causes, 12, (c) => str(c, 80)), notches: num(o.notches, 9999), hearths: num(o.hearths, 8),
    endings: list(o.endings, 10, ident), steps: list(o.steps, STEPS.length, (s) => (STEPS.includes(s as Step) ? (s as string) : '')),
    places: list(o.places, 40, ident), fates, journal: num(o.journal, 999), built: num(o.built, 999),
    stop: {
      day: num(p.day, 9999), hour: num(p.hour, 23), at: ident(p.at), scene: ident(p.scene), food: num(p.food, 100), water: num(p.water, 100),
      warmth: num(p.warmth, 100), rest: num(p.rest, 100), mind: num(p.mind, 100), health: num(p.health, 100),
    },
  };
}

/** Where a playthrough is kept: by the month it began, so it always has the one record. */
export const keyOf = (p: Play): string => `runs/${new Date(p.began).toISOString().slice(0, 7)}/${p.id}`;
