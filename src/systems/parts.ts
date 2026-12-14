// The fabric of the house, part by part: what a leaking roof, a broken window, a loose door or gappy walls cost you,
// and what mending them properly gives back. Patches (rags, tarp, bark) hold a part together but cannot make it solid.
import { ITEM } from '../content/items';
import { UPGRADE } from '../content/upgrades';
import { atCabin, chance, clamp, dayOf, feed, phaseOf, rint } from '../engine/state';
import type { GameState, Leak, LeakSpot, Part, Weather, WindowState } from '../engine/types';
import { add, count } from './inv';

export type PartState = 'failing' | 'poor' | 'worn' | 'solid' | 'tight';
export const stateOf = (v: number): PartState => (v < 20 ? 'failing' : v < 40 ? 'poor' : v < 60 ? 'worn' : v < 80 ? 'solid' : 'tight');
export const partState = (s: GameState, p: Part): PartState => stateOf(s.cabin.parts[p]);

/** The most a patch can bring a part to: worn, never solid. */
export const PATCH_CAP = 59;

const hasUp = (s: GameState, id: string): boolean => s.cabin.upgrades.includes(id);
/** Gutters under the eaves, new or the old ones mended. */
export const hasGutter = (s: GameState): boolean => hasUp(s, 'gutter') || hasUp(s, 'old_gutter');

// ------------------------------------------------------------------ wear
/** What each part loses every day on its own: the roof and the bottom logs most; the door on its hinges, the putty in
 * the window and the chimney's mortar slowly but surely. Storms and hard frost wear them further (world.ts, hourly). */
const WEAR: Record<Part, number> = { roof: 0.4, walls: 0.15, door: 0.08, windows: 0.06, chimney: 0.1 };

/** What an improvement does to a part: the product of every built improvement's factor for it. */
function improved(s: GameState, p: Part, k: 'decay' | 'storm'): number {
  let m = 1;
  for (const id of s.cabin.upgrades) { const x = UPGRADE[id]?.part; if (x?.p === p && x[k] !== undefined) m *= x[k]!; }
  return m;
}
/** A part's wear in a day: patches work loose three times as fast, and wear even what does not wear on its own. */
export function dailyWear(s: GameState, p: Part): number {
  const patch = s.cabin.fix?.[p] === 'patch';
  return (WEAR[p] * (patch ? 3 : 1) + (patch ? 0.5 : 0)) * improved(s, p, 'decay');
}
/** How much of a storm's battering reaches a part. */
export const stormMul = (s: GameState, p: Part): number => improved(s, p, 'storm');
/** How fast a part wears with time and frost, after its improvements. */
export const decayMul = (s: GameState, p: Part): number => improved(s, p, 'decay');

// --------------------------------------------------------------- the cold
/** How much a window lets the cold in on top of its frame, by what fills it. */
const WINDOW_GAP: Record<WindowState, number> = { open: 26, rags: 12, boarded: 4, glazed: 0, pane: 0 };

/** How tight the house is against the cold, 0..100: the walls count most, then the window, the door and the roof. */
export function tightness(s: GameState): number {
  const p = s.cabin.parts;
  return clamp(p.walls * 0.4 + p.windows * 0.3 + p.door * 0.2 + p.roof * 0.1 - WINDOW_GAP[s.cabin.window ?? 'glazed']);
}

// ------------------------------------------------------------- the window
export const glass = (s: GameState): boolean => s.cabin.window === 'glazed' || s.cabin.window === 'pane';
export const boarded = (s: GameState): boolean => s.cabin.window === 'boarded';
/** The sky can be read from the window: not through boards. */
export const canSeeSky = (s: GameState): boolean => !boarded(s);
const daytime = (s: GameState): boolean => ['dawn', 'morning', 'afternoon'].includes(phaseOf(s));
/** A lamp or candle is burning in the room. */
export const roomLit = (s: GameState): boolean => Object.keys(s.cabin.lights ?? {}).length > 0;
/** With the window boarded the room is dark by day: close work goes slower unless a lamp or candle is burning. */
export const workSlow = (s: GameState): number => (boarded(s) && atCabin(s) && daytime(s) && !roomLit(s) ? 1.4 : 1);
/** Daylight in the room: boards shut it out, glass lets it in. Added to comfort. */
export const windowComfort = (s: GameState): number => (s.cabin.window === 'pane' ? 2 : s.cabin.window === 'glazed' ? 1 : 0);

/** Glass that the frame can no longer hold falls out; rags and boards blow loose from a frame that is gone. */
export function settleWindow(s: GameState): void {
  const w = s.cabin.window, v = s.cabin.parts.windows;
  if (w === 'open') return;
  const wasGlass = glass(s);
  if ((wasGlass && v < 15) || v < 8) {
    s.cabin.window = 'open';
    s.cabin.fix.windows = 'patch';
    if (atCabin(s)) feed(s, wasGlass ? 'The glass gives way and falls in pieces on the floor. The window is an open hole.' : 'What was in the window frame has torn loose. The window is an open hole.', 'bad');
  }
}

// ------------------------------------------------------------------ leaks
export const LEAK_SPOTS: LeakSpot[] = ['bed', 'shelves', 'hearth', 'door'];
export const LEAK_WHERE: Record<LeakSpot, string> = { bed: 'over the bed', shelves: 'over the shelves', hearth: 'onto the hearth', door: 'by the door' };

/** How much each vessel holds, on a trip to the water or under a drip. */
export const VESSEL: Record<string, number> = { tin_can: 1, cup: 1, glass_jar: 1, bottle: 1, canteen: 2, pot: 2, clay_pot: 2, kettle: 3, bucket: 4 };

/** Vessels of this kind standing under drips. */
export const vesselsInUse = (s: GameState, id: string): number => (s.cabin.leaks ?? []).filter((l) => l.under === id).length;
/** The best free vessel within reach to set under a drip: the biggest. */
export function dripVessel(s: GameState): string | null {
  let best: string | null = null;
  for (const [id, cap] of Object.entries(VESSEL)) if (count(s, id) - vesselsInUse(s, id) > 0 && (!best || cap > VESSEL[best])) best = id;
  return best;
}
/** Put something in the window frame: rags and boards are patches, glass is a proper repair. */
export function setWindowState(s: GameState, to: WindowState): void {
  s.cabin.window = to;
  s.cabin.fix.windows = to === 'glazed' || to === 'pane' ? 'proper' : 'patch';
  if (to === 'boarded') s.cabin.parts.windows = Math.max(s.cabin.parts.windows, 45);
  if (to === 'rags') s.cabin.parts.windows = Math.max(s.cabin.parts.windows, 15);
}
/** Someone with the skill and the materials mends the worst part of the house properly. */
export function mendWorstPart(s: GameState, gain: number): Part {
  const p = s.cabin.parts;
  const worst = (Object.keys(p) as Part[]).sort((a, b) => p[a] - p[b])[0];
  p[worst] = clamp(p[worst] + gain);
  s.cabin.fix[worst] = 'proper';
  if (worst === 'windows' && !glass(s)) s.cabin.window = 'glazed';
  return worst;
}

/** The first days of the thaw: snow melting on the roof comes through every weak place, as rain does. */
export const thawing = (s: GameState): boolean => !!s.flags['thaw'] && dayOf(s) - (s.vars['thaw_day'] ?? -99) < 3 && s.weather !== 'frost';

const WET: Weather[] = ['drizzle', 'rain', 'downpour', 'storm'];

/** How many places the roof lets the rain through in this weather. Shingles keep it out until the roof is poor. */
export function leakWant(s: GameState): number {
  const w = s.weather, melt = thawing(s);
  if (!WET.includes(w) && !melt) return 0;
  const r = s.cabin.parts.roof;
  if (hasUp(s, 'shingle_roof') && r >= 30) return 0;
  const heavy = w === 'downpour' || w === 'storm', light = w === 'drizzle' && !melt;
  if (r < 20) return light ? 2 : 3;
  if (r < 40) return heavy ? 2 : light ? 0 : 1;
  if (r < 60) return heavy ? 1 : 0;
  return 0;
}
/** Hours of rain before the water finds its way through: a failing roof lets it in at once. */
const soak = (s: GameState): number => (s.cabin.parts.roof < 20 ? 1 : 2);

/** Open a drip at a spot (an event can do this as well as the weather). */
export function openLeak(s: GameState, spot: LeakSpot, under?: string): Leak {
  const L = (s.cabin.leaks ??= []);
  let l = L.find((x) => x.spot === spot);
  if (!l) { l = { spot, since: s.t }; L.push(l); }
  if (under && !l.under) { l.under = under; l.got = 0; }
  return l;
}

/** What uncaught rain spoils on the shelves: tinder, paper and dry stores. */
const SPOILS = ['newspaper', 'cardboard', 'dry_grass', 'twigs', 'flour', 'cornmeal', 'oats', 'rice', 'seeds'];

function leakHarm(s: GameState, l: Leak): void {
  const home = atCabin(s);
  if (l.spot === 'bed') {
    const dry = (s.vars['bed_wet_until'] ?? 0) <= s.t;
    s.vars['bed_wet_until'] = s.t + 18 * 60;
    if (dry && home) feed(s, 'The drip over the bed has soaked the bedding through. Until you dry it by the fire, you will sleep cold.', 'bad');
  } else if (l.spot === 'shelves') {
    if (!chance(s, 0.4)) return;
    const st = s.stash.filter((x) => SPOILS.includes(x.id));
    if (!st.length) return;
    const x = st[rint(s, 0, st.length - 1)];
    x.n -= 1;
    if (x.n <= 0) s.stash.splice(s.stash.indexOf(x), 1);
    if (home) feed(s, `Water from the roof has run along the shelf. Some of the ${ITEM[x.id].name.toLowerCase()} is soaked and spoiled.`, 'bad');
  } else if (l.spot === 'hearth') {
    s.fire.coals = Math.max(0, s.fire.coals - 4);
    if (s.fire.heat > 0) s.fire.soot = Math.min(100, s.fire.soot + 1);
    if (home) feed(s, 'The drip falls hissing into the fire. Each drop puts out a little of the coal bed.', 'bad');
  } else {
    if (home) s.stats.mind = clamp(s.stats.mind - 0.3);
    const ms = (s.cabin.marks ??= []), m = ms.find((x) => x.id === 'puddle');
    if (m) m.day = dayOf(s); else ms.push({ id: 'puddle', day: dayOf(s) });
  }
}

/** Each hour: drips open in the rain as the roof allows, fill what stands under them, and spoil what does not. */
export function leakHour(s: GameState): void {
  const L = (s.cabin.leaks ??= []);
  const wet = WET.includes(s.weather) || thawing(s);
  const v = s.vars;
  if (wet) { v['wet_run'] = (v['wet_run'] ?? 0) + 1; v['dry_run'] = 0; }
  else { v['dry_run'] = (v['dry_run'] ?? 0) + 1; v['wet_run'] = 0; }
  const home = atCabin(s);

  // some hours after the rain stops the drips stop too: what stands under them is carried back to the stores
  if (!wet) {
    if (L.length && v['dry_run'] >= 6) {
      const water = L.reduce((n, l) => n + Math.floor(l.got ?? 0), 0);
      if (water > 0) add(s, 'dirty_water', water, { quiet: true, to: 'stash' });
      s.cabin.leaks = [];
      if (home) feed(s, water > 0 ? 'The drips through the roof have stopped. You pour off what the vessels caught: roof water, grey with soot.' : 'The drips through the roof have stopped.', 'q');
    }
    return;
  }

  const want = dayOf(s) >= 2 && v['wet_run'] >= soak(s) ? leakWant(s) : 0;
  while (L.length < want) {
    const spot = LEAK_SPOTS.find((x) => !L.some((l) => l.spot === x));
    if (!spot) break;
    L.push({ spot, since: s.t });
    if (home) feed(s, `Water is coming through the roof ${LEAK_WHERE[spot]}.`, 'bad');
  }

  const heavy = s.weather === 'downpour' || s.weather === 'storm';
  const used: Record<string, number> = {};
  for (const l of L) {
    // the bed dragged aside: the drip lands on the boards
    if (l.under === 'floor') { const ms = (s.cabin.marks ??= []), m = ms.find((x) => x.id === 'puddle'); if (m) m.day = dayOf(s); else ms.push({ id: 'puddle', day: dayOf(s) }); continue; }
    if (l.under) {
      // a vessel taken away from under the drip, or out of the house, catches nothing
      used[l.under] = (used[l.under] ?? 0) + 1;
      const have = s.stash.filter((x) => x.id === l.under).reduce((n, x) => n + x.n, 0);
      if (have < used[l.under]) { used[l.under]--; delete l.under; delete l.got; }
      else {
        const cap = VESSEL[l.under] ?? 1;
        if ((l.got ?? 0) < cap) { l.got = Math.min(cap, (l.got ?? 0) + (heavy ? 1 : 0.5)); continue; }
        if (home) feed(s, `The ${ITEM[l.under].name.toLowerCase()} under the drip ${LEAK_WHERE[l.spot]} is running over.`, 'bad');
      }
    }
    // a new drip only darkens the boards at first: there is time to set something under it
    if (s.t - (l.since ?? -999) >= 60) leakHarm(s, l);
  }
}

/** The drips stop for now: what was caught goes to the stores. */
export function stopLeaks(s: GameState): void {
  const water = (s.cabin.leaks ?? []).reduce((n, l) => n + (l.under && l.under !== 'floor' ? Math.floor(l.got ?? 0) : 0), 0);
  if (water > 0) add(s, 'dirty_water', water, { quiet: true, to: 'stash' });
  s.cabin.leaks = [];
}

/** The bedding is wet from the roof. */
export const bedWet = (s: GameState): boolean => (s.vars['bed_wet_until'] ?? 0) > s.t;
