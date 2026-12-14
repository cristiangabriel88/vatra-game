import type { Feature, GameState, Mode, Phase, Season } from './types';

export const SAVE_VERSION = 2;
export const DAY = 1440;

// ---- seeded randomness (mulberry32); the generator state lives in the save
export function rnd(s: GameState): number {
  let t = (s.rng += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rint = (s: GameState, a: number, b: number): number => a + Math.floor(rnd(s) * (b - a + 1));
export const chance = (s: GameState, p: number): boolean => rnd(s) < p;
export function pickW<T>(s: GameState, rows: T[], w: (r: T) => number): T | null {
  let total = 0;
  for (const r of rows) total += Math.max(0, w(r));
  if (total <= 0) return null;
  let x = rnd(s) * total;
  for (const r of rows) {
    x -= Math.max(0, w(r));
    if (x < 0) return r;
  }
  return rows[rows.length - 1] ?? null;
}

// ---- time helpers
export const dayOf = (s: GameState): number => Math.floor(s.t / DAY) + 1;
export const hourOf = (s: GameState): number => (s.t % DAY) / 60;
export function phaseOf(s: GameState): Phase {
  const h = hourOf(s);
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 19) return 'dusk';
  if (h >= 19 && h < 23) return 'evening';
  return 'night';
}
export function seasonOf(s: GameState): Season {
  if (s.flags['thaw']) return 'thaw';
  const d = dayOf(s);
  if (d <= 12) return 'autumn';
  if (d <= 24) return 'firstsnow';
  return 'winter';
}
/** The deep winter: days 30 to 40, before any thaw. The coldest nights, the worst snow, nothing to forage. */
export const DEEP_FROM = 30, DEEP_TO = 40;
export const deepWinter = (s: GameState): boolean => !s.flags['thaw'] && dayOf(s) >= DEEP_FROM && dayOf(s) <= DEEP_TO;
export const clockText = (s: GameState): string => {
  const h = Math.floor(hourOf(s));
  const m = Math.floor(s.t % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
export const isNight = (s: GameState): boolean => {
  const p = phaseOf(s);
  return p === 'night' || p === 'evening';
};

export const clamp = (x: number, a = 0, b = 100): number => Math.max(a, Math.min(b, x));
export const hasFeature = (s: GameState, k: Feature): boolean => s.features.includes(k);
export const atCabin = (s: GameState): boolean => s.where.at === 'cabin';

/** Add a line to the narrative feed. Kinds style the line: '' plain, 'h' heading, 'q' quiet/system, 'bad', 'good', 'you' the chosen action. */
/** Which day or night it is, counted from the start: a day runs 06:00–19:00, a night 19:00–06:00.
 *  Asleep, or woken with sleep still owed, it is the one you lay down in: a night's sleep that runs past six is still that night. */
export function stretchOf(s: GameState): number {
  if ((s.vars['rest_rate'] !== undefined || s.sleepDebt > 0) && s.vars['sleep_stretch'] !== undefined) return s.vars['sleep_stretch'];
  const m = s.t - 360, d = Math.floor(m / DAY);
  return d * 2 + (m - d * DAY >= 13 * 60 ? 1 : 0);
}
/** Whether the passing of time has already told this line in the current day or night. */
export const toldThisStretch = (s: GameState, text: string): boolean => s.told?.at === stretchOf(s) && s.told.lines.includes(text);

// While time passes on its own (the fire, the cold house, the weather, the body), a line already told this day or night
// is not told again: a long sleep must not read the same thing twice. What you do yourself is always answered.
let passing = 0;
export function whileTimePasses(fn: () => void): void {
  passing++;
  try { fn(); } finally { passing--; }
}

export function feed(s: GameState, text: string, k = ''): void {
  if (!text) return;
  if (passing && k !== 'h' && k !== 'you') {
    const at = stretchOf(s);
    if (s.told?.at !== at) s.told = { at, lines: [] };
    if (s.told.lines.includes(text)) return;
    s.told.lines.push(text);
  }
  // Repeating an action with the same outcome must not flood the board.
  const last = s.feed[s.feed.length - 1];
  if (last && last.s === text && last.k === k) return;
  s.feed.push({ s: text, k });
  if (s.feed.length > 80) s.feed.splice(0, s.feed.length - 80);
}

export function newGame(seed: number, mode: Mode): GameState {
  return {
    v: SAVE_VERSION,
    seed,
    rng: seed >>> 0,
    mode,
    t: 21 * 60 + 40,
    weather: 'rain',
    weatherUntil: 21 * 60 + 40 + 300,
    stats: { food: 52, water: 60, warmth: 34, rest: 42, mind: 58, health: 82 },
    ailments: [],
    fire: { heat: 5, fuel: [], coals: 25, banked: false, soot: 30, ash: 3, color: 'none', colorUntil: 0 },
    cabin: {
      parts: { roof: 34, walls: 70, door: 72, windows: 18, chimney: 62 },
      upgrades: [], placed: [], ashLine: false, windowLamp: false, barred: false, lights: {}, marks: [],
      // the roof has been patched with bark over the bed and is letting go; the glass is gone and rags fill the frame
      fix: { roof: 'patch', walls: 'proper', door: 'proper', windows: 'patch', chimney: 'proper' },
      window: 'rags', leaks: [], pests: 5,
    },
    stash: [{ id: 'twigs', n: 3 }, { id: 'branches', n: 3 }, { id: 'newspaper', n: 2 }],
    pack: [{ id: 'thin_coat', n: 1, c: 70 }, { id: 'old_boots', n: 1, c: 55 }],
    equip: { body: 'thin_coat', feet: 'old_boots' },
    flags: { pocketed: true }, // new games never need the old-save move of keys and knives into the pack
    vars: {},
    heard: {},
    features: [],
    npcs: {},
    companion: null,
    where: { at: 'cabin' },
    scene: null,
    node: null,
    talk: null,
    trade: null,
    queue: [],
    sleepDebt: 0,
    seen: {},
    sched: [],
    journal: [],
    links: [],
    recipes: [],
    discovered: [],
    visited: {},
    director: { tension: 20, lastDanger: -99, lastDiscovery: 0, lastEvent: 0, lastBeat: 'comfort', quietUntil: 0 },
    feed: [],
    deaths: 0,
    ended: null,
    endings: [],
    lastDay: 1,
  };
}
