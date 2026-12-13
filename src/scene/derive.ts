// What the cabin looks like, worked out from the game state and nothing else.
// The picture keeps no inventory of its own: if it is not in here, it is not drawn.
import { NPC } from '../content/index';
import { ITEM } from '../content/items';
import type { GameState, Job, Part, WindowState } from '../engine/types';

/** Fuel kept for the fire is shown as piles, by sort. */
export type ObjClass = 'logs' | 'sticks' | 'kindling' | 'paper' | 'coal';
export interface Pile { cls: ObjClass; n: number; stage: number; damp: boolean; items: { id: string; n: number }[] }
export interface Lamp { id: string; lit: boolean; fuel: number; power: number; blue: boolean }
/** Anything else left in the cabin: one entry per kind of thing, with how many and the worst condition among them. */
export interface Stored { id: string; n: number; c: number }
/** Someone who is in the room: living here and not out at their day's work, or come to visit today. */
export interface Person { id: string; job: Job | null; guest: boolean }
export interface CabinModel {
  /** False when this is some other building drawn with the same room: nothing of the player's is shown. */
  home: boolean;
  fire: { heat: number; banked: boolean; tint: 'none' | 'blue' | 'green' | 'white'; logs: number; ash: number; soot: number; smoke: number; spark: number };
  piles: Pile[];
  /** Damp wood laid on the drying rack over the hearth, when there is one. */
  rack: { id: string; n: number }[];
  lamps: Lamp[];
  stored: Stored[];
  /** Item ids on display, in the order they were set down. */
  placed: string[];
  people: Person[];
  /** Everyone who lives here, in or out. */
  household: string[];
  /** Keepsakes of people who have died or gone, kept on display. */
  mourned: string[];
  windowLamp: boolean; barred: boolean; ashLine: boolean;
  ups: string[];
  parts: Record<Part, number>;
  marks: string[];
  /** Rain is getting in through the roof. */
  wet: boolean;
  /** What fills the window frame. */
  window: WindowState;
}

/** 0 none · 1 one or two · 2 a few · 3 a modest pile · 4 a stack · 5 more than the place holds. */
export const stageOf = (n: number): number => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 10 ? 3 : n <= 20 ? 4 : 5);

const PAPER = new Set(['newspaper', 'cardboard']);
const COAL = new Set(['charcoal', 'coal', 'fuel_brick']);
const LOGS = new Set(['rotten_wood', 'damp_log', 'damp_pine_log']);
export function classOf(id: string): ObjClass | null {
  const d = ITEM[id];
  if (!d?.fuel) return null;
  if (PAPER.has(id)) return 'paper';
  if (COAL.has(id)) return 'coal';
  if (d.tags?.includes('log') || LOGS.has(id)) return 'logs';
  if (d.fuel.tinder || id === 'bark') return 'kindling';
  return 'sticks';
}

const ORDER: ObjClass[] = ['logs', 'sticks', 'kindling', 'paper', 'coal'];
/** Work done out of doors: by day, whoever has it is out at it. */
const OUTDOOR: Job[] = ['wood', 'forage', 'water', 'garden', 'fish', 'trap'];
const RAIN = new Set(['drizzle', 'rain', 'downpour', 'storm']);

export function deriveCabin(s: GameState): CabinModel {
  const home = s.where.at === 'cabin';
  const f = s.fire;
  const empty: CabinModel = {
    home: false, fire: { heat: 0, banked: false, tint: 'none', logs: 0, ash: 0, soot: 60, smoke: 0, spark: 0 },
    piles: [], rack: [], lamps: [], stored: [], placed: [], people: [], household: [], mourned: [], windowLamp: false, barred: false, ashLine: false, ups: [],
    parts: { roof: 40, walls: 50, door: 50, windows: 40, chimney: 50 }, marks: [], wet: false, window: 'glazed',
  };
  if (!home) return empty;
  const ups = [...s.cabin.upgrades].sort();
  const drying = ups.includes('hearth_rack');

  // only what has been left in the cabin is in the room; the pack is on your back
  const piles = new Map<ObjClass, Pile>();
  const rack: CabinModel['rack'] = [];
  const stored = new Map<string, Stored>();
  const lit = s.cabin.lights ?? {};
  const lamps: Lamp[] = [];
  for (const st of s.stash) {
    if (st.n <= 0) continue;
    const d = ITEM[st.id];
    if (!d) continue;
    if (d.light) {
      const fuel = st.c ?? 100;
      lamps.push({ id: st.id, lit: !!lit[st.id] && fuel > 0 && !lamps.some((l) => l.id === st.id && l.lit), fuel, power: d.light.power, blue: !!d.tags?.includes('bluelight') });
      continue;
    }
    const cls = classOf(st.id);
    if (cls) {
      if (drying && d.tags?.includes('damp')) { const r = rack.find((x) => x.id === st.id); if (r) r.n += st.n; else rack.push({ id: st.id, n: st.n }); continue; }
      const p = piles.get(cls) ?? { cls, n: 0, stage: 0, damp: false, items: [] };
      p.n += st.n;
      const it = p.items.find((x) => x.id === st.id);
      if (it) it.n += st.n; else p.items.push({ id: st.id, n: st.n });
      piles.set(cls, p);
      continue;
    }
    const have = stored.get(st.id);
    if (have) { have.n += st.n; have.c = Math.min(have.c, st.c ?? 100); } else stored.set(st.id, { id: st.id, n: st.n, c: st.c ?? 100 });
  }
  for (const p of piles.values()) {
    p.stage = stageOf(p.n);
    const damp = p.items.reduce((n, x) => n + (ITEM[x.id]?.tags?.includes('damp') ? x.n : 0), 0);
    p.damp = damp * 2 > p.n;
  }

  // who is in the room
  const day = Math.floor(s.t / 1440) + 1, hour = (s.t % 1440) / 60, byDay = hour >= 8 && hour < 17;
  const people: Person[] = [], household: string[] = [], mourned: string[] = [];
  for (const id of Object.keys(s.npcs ?? {}).sort()) {
    const n = s.npcs[id];
    const keep = NPC[id]?.keepsake;
    if (n.status === 'dead' || n.status === 'gone') { if (keep && s.cabin.placed.includes(keep)) mourned.push(keep); continue; }
    if (n.status === 'unknown') continue;
    if (n.status === 'home') household.push(id);
    // a visitor today, someone staying the night (`stay:<id>` is the day the stay ends), or whoever you are talking to
    const guest = n.status === 'met' && (s.vars[`guest:${id}`] === day || (s.vars[`stay:${id}`] ?? 0) >= day || s.talk === id);
    const living = n.status === 'home' && !(byDay && OUTDOOR.includes(n.job) && s.talk !== id);
    if (living || guest) people.push({ id, job: n.status === 'home' ? n.job : null, guest });
  }

  // the smokiest and sparkiest of what is in the grate sets the look of it: damp wood steams even before it catches
  const inGrate = f.fuel.map((p) => ITEM[p.id]?.fuel).filter((x) => !!x);
  return {
    home: true,
    fire: {
      heat: f.heat, banked: f.banked,
      tint: f.color !== 'none' && s.t < f.colorUntil ? f.color : 'none',
      logs: f.fuel.length, ash: f.ash, soot: f.soot,
      smoke: Math.max(0.3, ...inGrate.map((x) => x.smoke ?? 0.3)), spark: Math.max(0, ...inGrate.map((x) => x.spark ?? 0)),
    },
    piles: ORDER.map((c) => piles.get(c)).filter((p): p is Pile => !!p),
    rack, lamps,
    stored: [...stored.values()],
    placed: [...s.cabin.placed],
    people, household, mourned,
    windowLamp: s.cabin.windowLamp, barred: s.cabin.barred, ashLine: s.cabin.ashLine,
    ups,
    parts: { ...s.cabin.parts },
    marks: (s.cabin.marks ?? []).map((m) => m.id),
    // a drip is drawn only where the roof is actually letting the rain through
    wet: (s.cabin.leaks ?? []).length > 0,
    window: s.cabin.window ?? 'glazed',
  };
}

/** Changes whenever the painted (static) part of the room has to be redone. Light and flame are not in it. */
export function signature(m: CabinModel): string {
  const band = (v: number): number => Math.round(v / 20);
  const many = (n: number): number => (n <= 6 ? n : n <= 10 ? 8 : n <= 20 ? 12 : 20);
  return [
    m.home ? 1 : 0, m.fire.logs, Math.min(4, Math.floor(m.fire.ash / 8)), band(m.fire.soot), m.fire.heat > 0 ? 1 : 0,
    m.piles.map((p) => `${p.cls}${p.stage}${p.damp ? 'd' : ''}`).join(','),
    m.rack.map((r) => `${r.id}${Math.min(r.n, 6)}`).join(','),
    m.lamps.map((l) => `${l.id}${l.fuel > 0 ? 1 : 0}`).join(','),
    m.stored.map((x) => `${x.id}${many(x.n)}${x.c < 30 ? 'w' : ''}`).join(','),
    m.placed.join(','), m.people.map((p) => `${p.id}${p.job ?? ''}`).join(','), m.household.length, m.mourned.join(','),
    m.windowLamp ? 1 : 0, m.barred ? 1 : 0, m.ashLine ? 1 : 0, m.ups.join(','),
    Object.values(m.parts).map(band).join(''), m.marks.join(','), m.wet ? 1 : 0, m.window,
  ].join('|');
}
