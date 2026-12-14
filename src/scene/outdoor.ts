// Out of doors: every place in the open, the country between them, and the yard as the cabin window sees it.
// The painter lays down only what stands there: colour, relief, and for each pixel whether the wind moves it, whether
// it is water, how far off it stands, whether it faces the sky, glows, or gets wet. Sky, light, air and weather are made
// every frame by the outdoor light pass (FS_OUT in gl.ts), so one painting serves noon, dusk, rain and snow.
// Whatever can change (a hearth relit, a mended well, snow lying, leaves falling) is read from the game state.
import { LOCATION, SCENES } from '../content/index';
import { dayOf, hourOf, seasonOf } from '../engine/state';
import type { GameState, SceneKind, Weather } from '../engine/types';
import { carriedLight } from '../systems/inv';
import { ITEM } from '../content/items';
import { C, cueT, env } from './cues';
import type { Dot, Light, OutFrame } from './gl';
import { bounds, cl, makeCtx, fill, glowStops, groove, hash, oval, poly, ramp, rect, shape, tint, vn, W as gray, type Ctx, type Fill, type Mat, type PathFn, type Surf } from './materials';

type RGB = [number, number, number];
/** Kinds drawn as rooms or under the ground, not by this painter (see room.ts for which scenes those are). */
export const INDOOR: SceneKind[] = ['cabin', 'room', 'cellar', 'tunnel', 'mine', 'train'];
/** Scenes of the mine, the tunnel and the train that stand out of doors, and the view each is painted as. */
export const OUT_SCENES: Record<string, string> = {
  'mine.headframe': 'headframe', 'tunnel.mouth': 'portal', 'tunnel.farmouth': 'farportal', 'train.embankment': 'embankment', 'train.last': 'washout',
};
/** How a location of an indoor kind looks from outside, when no scene of it is open. */
const OUT_LOCS: Record<string, string> = { mine: 'headframe', tunnel: 'portal', train: 'embankment' };

export interface OutModel {
  /** What is painted: a place's id (weir, halt...), a stretch of country (forest, deepforest, clearing, stream, line, road, ridge), or the yard. */
  view: string;
  /** Varies the trees and the lie of the land from one stretch of road to another. */
  seed: number;
  /** Snow lying, 0..1; rime on the grass; leaves still on the broadleaf trees, 0..1. */
  snow: number; rime: boolean; leaves: number;
  /** A hearth relit here: smoke at the chimney, the window warm after dark. */
  hearth: boolean;
  /** Still water frozen over; a stream in spate. */
  ice: boolean; flood: boolean;
  /** Story facts some places show (the signal mended, the reel played). */
  flags: string[];
  /** The cabin's yard: what has been built out there, and what was left on the sill. */
  yard: { ups: string[]; marks: string[]; well: boolean } | null;
  // read every frame, never painted
  hour: number; wx: Weather;
  /** Strength of a light carried, 0 for none. */
  carried: number;
}

const GENERIC: Partial<Record<SceneKind, string>> = { forest: 'forest', deepforest: 'deepforest', clearing: 'clearing', water: 'stream', rail: 'line' };
const strHash = (s: string): number => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h / 9973; };

/** The scene that decides what is painted: the open one if it says where it is (it has a kind, or it is one of this
 *  place's own scenes), otherwise the place's scene it opened over. An encounter at the mine is drawn at the mine. */
export function sceneAt(s: GameState): string | null {
  const id = s.scene, loc = s.where.at === 'loc' ? s.where.loc : '';
  if (id && (SCENES[id]?.kind || OUT_SCENES[id] || (loc && id.startsWith(`${loc}.`)))) return id;
  return (loc && s.node) || id;
}

/** Which scene the state is in: its kind, and which painting shows it. */
export function viewOf(s: GameState): { kind: SceneKind; view: string; seed: number } {
  const id = sceneAt(s) ?? '', sc = SCENES[id] ?? null, w = s.where;
  // a kind only one place has is that place; a kind of country is drawn as country, wherever it happens
  const pick = (k: SceneKind, here: string): string => GENERIC[k] ?? (LOCATION[here]?.kind === k ? here : Object.values(LOCATION).find((l) => l.kind === k)?.id ?? 'forest');
  if (w.at === 'cabin') { const k = sc?.kind ?? 'cabin'; return { kind: k, view: k === 'cabin' ? 'cabin' : pick(k, ''), seed: 0.31 }; }
  if (w.at === 'travel') {
    const tags = LOCATION[w.to]?.routes.find((r) => r.id === w.route)?.tags ?? [];
    const seed = strHash(w.route) + w.leg * 0.137;
    if (sc?.kind) return { kind: sc.kind, view: pick(sc.kind, ''), seed };
    const view = tags.includes('rail') ? 'line' : tags.includes('water') ? 'stream' : tags.includes('road') ? 'road' : tags.includes('ridge') ? 'ridge' : tags.includes('deep') ? 'deepforest' : 'forest';
    return { kind: view === 'line' ? 'rail' : view === 'stream' ? 'water' : 'forest', view, seed };
  }
  const loc = LOCATION[w.loc], k = sc?.kind ?? loc?.kind ?? 'forest';
  const outside = OUT_SCENES[id] ?? (!sc && INDOOR.includes(k) ? OUT_LOCS[w.loc] : undefined);
  if (outside) return { kind: k, view: outside, seed: strHash(w.loc) };
  return { kind: k, view: k === loc?.kind ? w.loc : pick(k, w.loc), seed: strHash(w.loc) };
}

/** The outdoor model for the place the state is in, for the yard when `yard` is asked for, or for `view` as seen from a room's window. */
export function deriveOut(s: GameState, yard = false, view?: string): OutModel {
  const v = view ? { view, seed: 0.5 } : yard ? { view: 'yard', seed: 0.31 } : viewOf(s);
  const se = seasonOf(s), day = dayOf(s), wx = s.weather;
  let snow = se === 'winter' ? 1 : se === 'firstsnow' ? 0.5 : se === 'thaw' ? 0.25 : 0;
  if (wx === 'snow') snow = Math.max(snow, 0.5);
  if (wx === 'blizzard') snow = 1;
  const leaves = se === 'autumn' ? cl(1 - (day - 1) / 14, 0.2, 1) : se === 'firstsnow' ? 0.1 : se === 'winter' ? 0.05 : 0;
  const loc = s.where.at === 'loc' ? s.where.loc : '';
  const light = carriedLight(s);
  return {
    view: v.view, seed: v.seed,
    snow: Math.round(snow * 4) / 4, rime: wx === 'frost', leaves: Math.round(leaves * 5) / 5,
    hearth: !view && !!(loc && s.flags[`hearth_${loc}`]),
    ice: wx === 'frost' || (snow >= 0.75 && wx !== 'mild'), flood: wx === 'downpour' || wx === 'storm',
    flags: ['signal_fixed', 'played_reel'].filter((f) => s.flags[f]),
    yard: yard ? { ups: [...s.cabin.upgrades].sort(), marks: (s.cabin.marks ?? []).map((m) => m.id).sort(), well: !!s.flags['found_well'] } : null,
    hour: hourOf(s), wx,
    carried: light ? (ITEM[light.id]?.light?.power ?? 1) : 0,
  };
}

/** Changes whenever the painting has to be redone; time of day and weather in the air are not in it. */
export const outSignature = (m: OutModel): string =>
  [m.view, m.seed.toFixed(3), m.snow, m.rime ? 1 : 0, m.leaves, m.hearth ? 1 : 0, m.ice ? 1 : 0, m.flood ? 1 : 0, m.flags.join(','), m.yard ? `${m.yard.ups.join(',')}|${m.yard.marks.join(',')}|${m.yard.well ? 1 : 0}` : ''].join('|');

// ------------------------------------------------------------------ painting
/** The outdoor painting: colour and relief as indoors; `s` holds sway, water and depth; `x` facing the sky, glow and wet. */
export interface OSurf extends Surf { x: Ctx }
export function makeOSurf(w: number, h: number): OSurf {
  const mk = (): Ctx => makeCtx(w, h);
  return { c: mk(), r: mk(), s: mk(), x: mk(), w, h };
}
/** What a painting leaves for the light pass: where things glow, smoke, stand. */
export interface OutPainted {
  horizon: number; waterY: number;
  glows: { x: number; y: number; c: RGB; power: number; d: number; kind: 'hearth' | 'lamp' | 'blink' }[];
  smoke: { x: number; y: number; d: number; k: number }[];
  /** The foot of the far trees, where a figure would stand to be seen, and how tall it would look. */
  edge: number; figH: number; ridgeY: number;
  /** No wind ever moves here. */
  still: boolean;
}
interface Meta { d: number; d1?: number; sway?: number; sway1?: number; water?: number; up?: number; glow?: number; wet?: number }
interface P { o: OSurf; W: number; H: number; u: number; hz: number; m: OutModel; out: OutPainted; R: (i: number) => number }

const b8 = (v: number): number => Math.round(cl(v) * 255);
const css = (c: RGB | number[], k = 1): string => `rgb(${cl(c[0] * k, 0, 255) | 0},${cl(c[1] * k, 0, 255) | 0},${cl(c[2] * k, 0, 255) | 0})`;
const mix = (a: RGB | number[], b: RGB | number[], t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function meta(o: OSurf, path: PathFn, m: Meta, edge = 0): void {
  const wa = b8(m.water ?? 0), top = `rgb(${b8(m.sway ?? 0)},${wa},${b8(m.d)})`;
  let st: string | CanvasGradient = top;
  if (m.d1 !== undefined || m.sway1 !== undefined) { const bb = bounds(path); st = ramp(o.s, 0, bb[1], 0, bb[1] + bb[3], [0, top], [1, `rgb(${b8(m.sway1 ?? m.sway ?? 0)},${wa},${b8(m.d1 ?? m.d)})`]); }
  o.s.fillStyle = st; o.s.beginPath(); path(o.s); o.s.fill();
  // what the wind moves carries its sway a little past its own edge, so the edge itself can move
  if (edge > 0) { o.s.strokeStyle = st; o.s.lineWidth = edge; o.s.lineJoin = 'round'; o.s.stroke(); }
  o.x.fillStyle = `rgb(${b8(m.up ?? 0)},${b8(m.glow ?? 0)},${b8(m.wet ?? 0)})`; o.x.beginPath(); path(o.x); o.x.fill();
}
function put(p: P, path: PathFn, f: Fill, m: Meta): void { fill(p.o, path, f); meta(p.o, path, m, m.sway ? Math.max(2, p.u * 0.7) : 0); }
/** A stroke in every layer: a branch, a wire, a pole. */
function line(p: P, pts: number[], width: number, col: string, m: Meta, lift = 0.6): void {
  const o = p.o;
  for (const [g, st] of [[o.c, col], [o.r, gray(lift)], [o.s, `rgb(${b8(m.sway ?? 0)},${b8(m.water ?? 0)},${b8(m.d)})`], [o.x, `rgb(${b8(m.up ?? 0)},${b8(m.glow ?? 0)},${b8(m.wet ?? 0)})`]] as [Ctx, string][]) {
    g.strokeStyle = st; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
  }
}

// ------------------------------------------------------------------ colours
const SNOW: RGB = [226, 232, 240];
const FIR: RGB = [30, 46, 38];
const RIDGE: RGB = [44, 60, 62];
function grassCol(m: OutModel): RGB {
  const base: RGB = m.leaves > 0.5 ? [98, 94, 56] : m.leaves > 0.15 ? [92, 84, 54] : [80, 76, 54];
  return m.rime ? mix(base, [170, 178, 182], 0.45) : base;
}
const floorCol = (m: OutModel): RGB => (m.leaves > 0.15 ? [66, 50, 36] : [54, 46, 36]);
/** Beech in its autumn: gold, then copper, then brown and few. */
const leafCol = (m: OutModel): RGB => (m.leaves > 0.7 ? [138, 112, 46] : m.leaves > 0.4 ? [150, 84, 34] : [116, 70, 38]);
const snowy = (c: RGB, m: OutModel, k = 0.35): RGB => mix(c, [150, 162, 172], m.snow * k);

// ------------------------------------------------------------------ pieces
/** A far hill line; with `teeth` its edge is the tops of firs. */
function ridge(p: P, y: number, amp: number, d: number, col: RGB, teeth: boolean, seed = 0): void {
  const { W, H, u } = p, pts: number[] = [-8, H];
  const s = p.m.seed * 10 + seed;
  for (let x = -8; x <= W + 8; x += teeth ? u * 0.9 : u * 3) {
    const t = x / W;
    let yy = y - amp * (0.55 + 0.3 * Math.sin(t * 4.3 + s) + 0.15 * Math.sin(t * 11.7 + s * 2.3));
    if (teeth) yy -= u * (0.4 + 1.6 * hash(Math.round(x / u) * 1.7 + s)) * (Math.round(x / (u * 0.9)) % 2 ? 1 : 0.2);
    pts.push(x, yy);
  }
  pts.push(W + 8, H);
  put(p, poly(...pts), { col: css(snowy(col, p.m, 0.25)), mat: 'grime', sx: u * 30, sy: u * 9, lift: 0.5, grain: 0.5 }, { d, up: 0.2 });
}
/** A band of far forest: firs packed close, each a narrow spire with its branches drooping in tiers, the round crowns of broadleaf trees among them, darker toward the foot. */
function treeline(p: P, yb: number, hgt: number, d: number, o: { density?: number; broad?: number; seed?: number; col?: RGB; x0?: number; x1?: number } = {}): void {
  const { u } = p, s = (o.seed ?? 0) + p.m.seed * 17 + d * 31, x1 = o.x1 ?? p.W + 10, dens = o.density ?? 1;
  const pts: number[] = [o.x0 ?? -10, yb + u * 3];
  let x = o.x0 ?? -10, i = 0, top = yb;
  while (x < x1) {
    const r = (k: number): number => hash(i * 1.37 + k * 7.31 + s);
    const broad = r(3) < (o.broad ?? 0) * (p.m.leaves > 0.15 ? 1 : 0.6);
    const th = hgt * (0.55 + 0.45 * r(1)) * (r(2) > 0.92 ? 1.15 : 1) * (broad ? 0.62 : 1);
    const tw = th * (broad ? 0.7 + 0.4 * r(4) : 0.22 + 0.1 * r(4));
    if (broad) for (let k = 0; k <= 12; k++) { const a = (Math.PI * k) / 12; pts.push(x + (tw * (1 - Math.cos(a))) / 2, yb - th * 0.3 - th * 0.7 * Math.sin(a) * (0.72 + 0.28 * r(k + 5))); }
    else {
      const tiers = 5, cx = x + tw / 2, tierH = (th * 0.8) / tiers;
      const at = (k: number): [number, number] => { const f = k / tiers; return [yb - th * 0.2 - th * 0.8 * f, (tw / 2) * Math.pow(1 - f, 0.85) * (0.8 + 0.4 * r(k + 20))]; };
      for (let k = 0; k < tiers; k++) { const [y, half] = at(k); pts.push(cx - half, y, cx - half * 0.7, y - tierH * 0.45); }
      pts.push(cx, yb - th);
      for (let k = tiers - 1; k >= 0; k--) { const [y, half] = at(k); pts.push(cx + half * 0.7, y - tierH * 0.45, cx + half, y); }
    }
    top = Math.min(top, yb - th);
    x += (tw * (broad ? 0.6 : 0.38)) / dens; i++;
  }
  pts.push(x1, yb + u * 3);
  const path = poly(...pts);
  put(p, path, { col: css(snowy(o.col ?? FIR, p.m, 0.3)), mat: 'grime', sx: u * 8, sy: u * 4, lift: 0.5, grain: 0.75 }, { d, sway: 0.15, sway1: 0 });
  tint(p.o, path, ramp(p.o.c, 0, top, 0, yb + u * 3, [0, 'rgb(255,255,255)'], [0.65, 'rgb(175,175,175)'], [1, 'rgb(95,95,95)']));
}
/** One fir: many whorls of drooping branches, ragged and uneven, longer toward the foot; lit like a cone; snow along the branches when it lies. */
function fir(p: P, x: number, base: number, h: number, d: number, o: { w?: number; seed?: number; col?: RGB; same?: boolean } = {}): void {
  const { u, m } = p, seed = o.seed ?? x * 0.013 + base * 0.007;
  const r = (i: number): number => (o.same ? 0.5 : hash(seed * 7.1 + i * 1.31));
  const w = o.w ?? h * (0.26 + 0.14 * r(2)), col = o.col ?? mix(FIR, [42, 58, 44], r(1));
  const lean = o.same ? 0 : (r(3) - 0.5) * h * 0.05;
  const top = base - h, foot = base - h * 0.06, n = Math.max(7, Math.min(26, Math.round(h / (u * 1.8)))), gap = (foot - top) / n;
  const ax = (y: number): number => x + lean * Math.pow((base - y) / h, 2);
  const tips: { s: number; x0: number; y0: number; xt: number; yt: number }[] = [];
  const side = (s: number): number[] => {
    const pts: number[] = [];
    for (let i = 0; i < n; i++) {
      const f = (i + 1) / n, k = s > 0 ? 0 : 50;
      const yi = top + (foot - top) * Math.pow(Math.max(0.02, (i + 0.6 + (r(i * 3 + k + 7) - 0.5) * 0.5) / n), 1.05);
      const reach = (w / 2) * Math.pow(f, 0.75) * (0.62 + 0.76 * r(i * 2 + k)) * (r(i * 5 + k + 11) < 0.12 ? 0.45 : 1);
      const droop = gap * (0.5 + 0.9 * f), a = ax(yi);
      pts.push(a + s * reach * 0.15, yi - gap * 0.3, a + s * reach * 0.55, yi + droop * 0.35, a + s * reach * 0.86, yi + droop * 0.82, a + s * reach, yi + droop * 0.68,
        a + s * reach * 0.92, yi + droop, a + s * reach * 0.66, yi + droop * 0.86, a + s * reach * 0.5, yi + droop * 1.02, a + s * reach * 0.3, yi + gap * 0.5);
      tips.push({ s, x0: a + s * reach * 0.45, y0: yi + droop * 0.22, xt: a + s * reach * 0.95, yt: yi + droop * 0.7 });
    }
    pts.push(ax(base) + s * w * 0.04, base);
    return pts;
  };
  const R = side(1), L = side(-1), outline: number[] = [ax(top), top - u * 0.4, ...R];
  for (let i = L.length - 2; i >= 0; i -= 2) outline.push(L[i], L[i + 1]);
  const path = poly(...outline);
  fill(p.o, path, { col: css(col), mat: 'grime', sx: u * 2.4, sy: u * 1.6, lift: 0.55, grain: 0.95 });
  shape(p.o, path, ramp(p.o.r, x - w / 2, 0, x + w / 2, 0, [0, gray(0.3)], [0.4, gray(1)], [1, gray(0.28)]));
  tint(p.o, path, ramp(p.o.c, 0, top, 0, base, [0, 'rgb(255,255,255)'], [0.55, 'rgb(210,210,210)'], [1, 'rgb(110,110,110)']));
  tint(p.o, path, ramp(p.o.c, x - w / 2, 0, x + w / 2, 0, [0, 'rgb(240,240,240)'], [0.5, 'rgb(120,120,120)'], [1, 'rgb(230,230,230)']));
  // new growth at the ends of some branches catches the sky
  for (const [g, st] of [[p.o.c, `rgba(${col[0] + 46},${col[1] + 56},${col[2] + 36},0.26)`], [p.o.r, 'rgba(255,255,255,0.35)']] as [Ctx, string][]) {
    g.save(); g.beginPath(); path(g); g.clip(); g.strokeStyle = st; g.lineWidth = Math.max(1, u * 0.3); g.lineCap = 'round';
    g.beginPath(); for (const [i, t] of tips.entries()) if (r(i * 7 + 3) > 0.45) { g.moveTo(t.x0, t.y0); g.lineTo(t.xt, t.yt); } g.stroke(); g.restore();
  }
  meta(p.o, path, { d, sway: o.same ? 0 : 0.6, sway1: 0.04 }, Math.max(2, u * 0.6));
  if (m.snow > 0.2) {
    const t = gap * (0.18 + 0.3 * m.snow);
    put(p, (g) => { for (const s of tips) { g.moveTo(s.x0 - s.s * u * 0.8, s.y0 - t * 0.2); g.lineTo(s.xt, s.yt - t * 0.25); g.lineTo(s.xt - s.s * u * 0.4, s.yt + t * 0.3); g.lineTo(s.x0 - s.s * u * 0.8, s.y0 + t * 0.6); g.closePath(); } }, { col: css(SNOW, 0.95), mat: 'grime', sx: u * 4, sy: u * 2, lift: 0.75, grain: 0.25 }, { d, up: 0.9, sway: o.same ? 0 : 0.3, sway1: 0.04 });
  }
}
/** A broadleaf tree: a bole that divides into limbs, limbs that fork toward the edge of an oval crown, twigs, and leaf clumps while the season leaves any. */
function broadleaf(p: P, x: number, base: number, h: number, d: number, o: { bark?: RGB; leaf?: RGB; seed?: number; lean?: number; spread?: number; leaves?: number } = {}): void {
  const { u, m } = p, seed = o.seed ?? x * 0.017 + base * 0.003, bark = o.bark ?? [112, 110, 102];
  const leaves = o.leaves ?? m.leaves, wide = o.spread ?? 1;
  let k = 0;
  const rnd = (): number => hash(seed * 13.7 + k++ * 1.618);
  const lean = (o.lean ?? 0) + (rnd() - 0.5) * 0.12;
  const tx = x + lean * h * 0.3, ty = base - h * 0.4, cx = x + lean * h * 0.5, cy = base - h * 0.66, rx = h * 0.3 * wide, ry = h * 0.33;
  const bc = css(bark), fine = css(bark, 0.86);
  const bole: PathFn = (g) => { g.moveTo(x - h * 0.034, base + u * 0.3); g.quadraticCurveTo(x - h * 0.028 + lean * h * 0.08, base - h * 0.2, tx - h * 0.017, ty); g.lineTo(tx + h * 0.017, ty); g.quadraticCurveTo(x + h * 0.028 + lean * h * 0.08, base - h * 0.2, x + h * 0.034, base + u * 0.3); g.closePath(); };
  put(p, bole, { col: bc, mat: 'grime', sx: u * 1.6, sy: u * 12, lift: 0.62, grain: 0.8 }, { d });
  shape(p.o, bole, ramp(p.o.r, x - h * 0.04, 0, x + h * 0.04, 0, [0, gray(0.3)], [0.4, gray(1)], [1, gray(0.25)]));
  tint(p.o, bole, ramp(p.o.c, x - h * 0.04, 0, x + h * 0.04, 0, [0, 'rgb(150,150,150)'], [0.4, 'rgb(255,255,255)'], [1, 'rgb(110,110,110)']));
  put(p, poly(x - h * 0.07, base + u * 0.5, x - h * 0.03, base - h * 0.04, x + h * 0.03, base - h * 0.04, x + h * 0.07, base + u * 0.5), { col: css(bark, 0.85), mat: 'grime', sx: u * 2, sy: u * 6, lift: 0.6 }, { d });
  const ends: [number, number][] = [];
  const limb = (x1: number, y1: number, x2: number, y2: number, wd: number, lvl: number): void => {
    const bend = (rnd() - 0.5) * 0.3, mx = (x1 + x2) / 2 + (y2 - y1) * bend, my = (y1 + y2) / 2 - (x2 - x1) * bend, sw = [0.04, 0.2, 0.45, 0.7][lvl] ?? 0.7;
    line(p, [x1, y1, mx, my], Math.max(1, wd), lvl ? fine : bc, { d, sway: sw * 0.6 }, 0.62);
    line(p, [mx, my, x2, y2], Math.max(1, wd * 0.7), lvl ? fine : bc, { d, sway: sw }, 0.62);
    if (lvl >= 3) { ends.push([x2, y2]); return; }
    for (let i = 0; i < 3; i++) {
      const t = 0.4 + 0.55 * rnd(), fx = x1 + (x2 - x1) * t, fy = y1 + (y2 - y1) * t;
      const ang = Math.atan2(y2 - cy, x2 - cx) + (rnd() - 0.5) * 1.3, rr = 0.82 + 0.22 * rnd();
      const ex = cx + Math.cos(ang) * rx * rr, ey = cy + Math.sin(ang) * ry * rr, reach = lvl === 0 ? 0.75 : 0.6;
      limb(fx, fy, fx + (ex - fx) * reach, fy + (ey - fy) * reach, wd * 0.55, lvl + 1);
    }
  };
  const nl = 4 + Math.floor(rnd() * 2);
  for (let i = 0; i < nl; i++) { const ang = -Math.PI / 2 + (i / (nl - 1) - 0.5) * 2.3 + (rnd() - 0.5) * 0.35; limb(tx, ty, cx + Math.cos(ang) * rx * 0.72, cy + Math.sin(ang) * ry * 0.72, h * 0.026, 0); }
  for (const [ex, ey] of ends) for (let j = 0; j < 2; j++) { const a = Math.atan2(ey - cy, ex - cx) + (rnd() - 0.5) * 1.6, l2 = h * (0.025 + 0.03 * rnd()); line(p, [ex, ey, ex + Math.cos(a) * l2, ey + Math.sin(a) * l2], 1, fine, { d, sway: 0.8 }, 0.6); }
  if (leaves < 0.05) return;
  // the crown: ragged clumps filling the oval, with gaps the sky shows through; back ones dark, top ones catching the light
  const want = Math.round((24 + h / u) * (0.4 + 0.6 * leaves)), cell = h * 0.11, clumps: [number, number, number][] = [];
  for (let i = 0; i < want * 3 && clumps.length < want; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()), px = cx + Math.cos(a) * rx * rr, py = cy + Math.sin(a) * ry * rr * (Math.sin(a) > 0 ? 0.8 : 1);
    if (hash(Math.floor(px / cell) * 7.1 + Math.floor(py / cell) * 13.3 + seed) < 0.2 + (1 - leaves) * 0.4) continue;
    clumps.push([px, py, h * (0.05 + 0.04 * rnd()) * (0.6 + 0.4 * leaves) * (1.15 - rr * 0.35)]);
  }
  const cols = o.leaf ? [mix(o.leaf, [16, 12, 8], 0.5), o.leaf, mix(o.leaf, [255, 226, 150], 0.2)] : leafSet(m);
  const blob = (g: Ctx, bx: number, by: number, br: number, j: number): void => { for (let q = 0; q <= 9; q++) { const a = (q / 9) * Math.PI * 2, rr = br * (0.7 + 0.45 * hash(j * 7.3 + q * 1.9 + seed)), qx = bx + Math.cos(a) * rr, qy = by + Math.sin(a) * rr * 0.8; if (q) g.lineTo(qx, qy); else g.moveTo(qx, qy); } g.closePath(); };
  const leafF = (c: RGB, a = 1): Fill => ({ col: css(snowy(c, m, 0.15)).replace('rgb(', 'rgba(').replace(')', `,${a})`), mat: 'grime', sx: u * 5, sy: u * 4, lift: 0.6, grain: 0.7 });
  const mass: PathFn = (g) => { for (const [j, q] of clumps.entries()) blob(g, q[0], q[1], q[2], j); };
  put(p, mass, leafF(cols[1]), { d, sway: 0.62 });
  tint(p.o, mass, ramp(p.o.c, 0, cy - ry, 0, cy + ry, [0, 'rgb(255,255,255)'], [0.45, 'rgb(215,215,215)'], [1, 'rgb(105,105,105)']));
  const dabs = (n: number, lo: number, hi: number, c: RGB, rk: number, off: number): void => {
    const pick: [number, number, number][] = [];
    for (let i = 0; i < n; i++) { const q = clumps[Math.floor(rnd() * clumps.length)], a = rnd() * Math.PI * 2, rr = q[2] * 0.55 * rnd(), qx = q[0] + Math.cos(a) * rr, qy = q[1] + Math.sin(a) * rr, t = (qy - (cy - ry)) / (ry * 2); if (t >= lo && t <= hi) pick.push([qx, qy, q[2] * rk * (0.6 + 0.6 * rnd())]); }
    if (pick.length) put(p, (g) => { for (const [j, q] of pick.entries()) blob(g, q[0], q[1], q[2], j + off); }, leafF(c, 0.55), { d, sway: 0.66 });
  };
  dabs(Math.round(clumps.length * 0.9), 0.3, 1.2, cols[0], 0.42, 100);
  dabs(Math.round(clumps.length * 1.1), -0.2, 0.55, cols[2], 0.32, 300);
  if (h > u * 16) for (const q of clumps) shape(p.o, oval(q[0], q[1], q[2], q[2] * 0.8), glowStops(p.o.r, q[0], q[1], q[2], [0, gray(0.2)], [1, gray(0)]), 'lighter');
}
const leafSet = (m: OutModel): RGB[] => { const c = leafCol(m); return [mix(c, [20, 14, 10], 0.45), c, mix(c, [255, 220, 140], 0.22)]; };
/** A tree close enough that only its bole is in the picture: fissured bark, a root flare going into the ground, a little moss low on the shaded side. */
function bole(p: P, x: number, w: number, d: number, col: RGB, moss = true): void {
  const { H, u, m } = p, foot = H * (0.95 + 0.04 * hash(x)), lean = (hash(x * 0.3 + 3) - 0.5) * w * 0.8;
  const path: PathFn = (g) => { g.moveTo(x - w * 0.45 + lean, -4); g.lineTo(x + w * 0.45 + lean, -4); g.bezierCurveTo(x + w * 0.5 + lean * 0.3, foot - H * 0.35, x + w * 0.52, foot - u * 7, x + w * 1.25, foot + u * 1.5); g.lineTo(x - w * 1.25, foot + u * 1.5); g.bezierCurveTo(x - w * 0.52, foot - u * 7, x - w * 0.5 + lean * 0.3, foot - H * 0.35, x - w * 0.45 + lean, -4); g.closePath(); };
  put(p, path, { col: css(col), mat: 'grime', sx: u * 1.8, sy: u * 34, lift: 0.7, grain: 1 }, { d });
  shape(p.o, path, ramp(p.o.r, x - w * 0.6, 0, x + w * 0.6, 0, [0, gray(0.15)], [0.38, gray(1)], [1, gray(0.1)]));
  tint(p.o, path, ramp(p.o.c, x - w * 0.62, 0, x + w * 0.62, 0, [0, 'rgb(60,60,60)'], [0.38, 'rgb(255,255,255)'], [0.75, 'rgb(180,180,180)'], [1, 'rgb(50,50,50)']));
  for (let i = 0; i < 16; i++) { const fx = x + lean * 0.5 + (hash(x + i * 3.3) - 0.5) * w * 0.85, y0 = H * hash(x + i * 7.7) * 0.9, l = u * (6 + 26 * hash(i * 2 + x)), pts: number[] = []; for (let k = 0; k <= 4; k++) pts.push(fx + (hash(i * 5 + k + x) - 0.5) * u * 0.9, y0 + (l * k) / 4); groove(p.o, pts, Math.max(1, u * (0.18 + 0.2 * hash(i + x * 2))), 0.55, 0.6); }
  for (let i = 0; i < 6; i++) blot(p, x + (hash(x + i * 9.1) - 0.5) * w * 0.7, H * (0.1 + 0.7 * hash(x * 1.3 + i)), w * (0.12 + 0.16 * hash(i + x)), u * (2 + 4 * hash(i * 7 + x)), '142,148,132', 0.14);
  if (moss) for (let i = 0; i < 5; i++) blot(p, x + (hash(x + i * 5.1) - 0.6) * w * 0.7, foot - H * (0.03 + 0.14 * hash(x * 1.7 + i)), w * (0.16 + 0.2 * hash(i + x * 0.3)), u * (1.5 + 3 * hash(i * 3 + x)), '44,56,30', 0.4);
  tint(p.o, path, ramp(p.o.c, 0, foot - u * 12, 0, foot + u, [0, 'rgba(0,0,0,0)'], [1, 'rgba(20,16,12,0.55)']), 'source-atop');
  if (m.snow > 0.4) put(p, poly(x - w * 1.3, foot + u * 1.6, x - w * 0.6, foot - u * 1.6, x + w * 0.6, foot - u * 1.6, x + w * 1.3, foot + u * 1.6), { col: css(SNOW), lift: 0.6 }, { d, up: 1 });
}
/** The ground from the horizon down: coarser toward the viewer, patched with moss and bare earth, darker at the foot of the picture. */
function ground(p: P, y0: number, col: RGB, o: { d0?: number; patch?: boolean } = {}): void {
  const { W, H, u, m } = p, d0 = o.d0 ?? 0.72, full = m.snow >= 0.85, c = full ? SNOW : col, span = H - y0;
  const bands: [number, number, number, number][] = [[y0, y0 + span * 0.22, u * 24, u * 2.2], [y0 + span * 0.22, y0 + span * 0.55, u * 50, u * 5], [y0 + span * 0.55, H + 4, u * 110, u * 12]];
  for (const [i, [a, b, sx, sy]] of bands.entries()) put(p, rect(-4, a, W + 8, b - a + 1), { col: css(c, 1 - i * 0.03), mat: 'grime', sx, sy, lift: 0.5, grain: full ? 0.25 : 0.75 }, { d: d0 * (1 - (a - y0) / span), d1: d0 * Math.max(0, 1 - (b - y0) / span), up: 1, wet: full ? 0.3 : 1 });
  const tones = full ? ['150,165,190', '200,210,224'] : ['70,86,44', '60,46,32', '30,26,20', '120,110,80'];
  for (let i = 0; i < (full ? 14 : 28); i++) { const t = Math.pow(p.R(i + 1200), 0.8), y = y0 + span * t, rx = u * (8 + 22 * p.R(i + 1210)) * (0.3 + t); blot(p, p.R(i + 1220) * W, y, rx, rx * (0.12 + 0.1 * t), tones[i % tones.length], 0.2 + 0.2 * p.R(i + 1230)); }
  strokes(p, y0, H, 520, full);
  tint(p.o, rect(-4, y0, W + 8, span + 4), ramp(p.o.c, 0, y0, 0, H, [0, 'rgb(255,255,255)'], [0.55, 'rgb(238,238,238)'], [1, 'rgb(150,150,150)']));
  if (!full && m.snow > 0 && o.patch !== false) snowPatches(p, y0, H, m.snow, d0);
}
/** Short thin strokes of other earth colours over the ground, finer toward the horizon, so it is never one flat colour. */
function strokes(p: P, y0: number, y1: number, n: number, full: boolean): void {
  const { W, u } = p, g = p.o.c, span = y1 - y0;
  const tones = full ? ['255,255,255', '170,186,206'] : ['24,20,16', '120,104,78', '86,96,58', '150,132,100', '52,40,28'];
  g.save(); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    const t = Math.pow(p.R(i + 1500), 0.9), y = y0 + span * t, s = 0.25 + t, x = p.R(i + 1510) * W, l = u * (1.5 + 5 * p.R(i + 1520)) * s;
    g.strokeStyle = `rgba(${tones[i % tones.length]},${0.1 + 0.14 * p.R(i + 1530)})`;
    g.lineWidth = Math.max(1, u * (0.15 + 0.3 * p.R(i + 1540)) * s);
    g.beginPath(); g.moveTo(x - l / 2, y); g.lineTo(x + l / 2, y + (p.R(i + 1550) - 0.5) * u * 0.8 * s); g.stroke();
  }
  g.restore();
}
/** A soft patch of colour laid only over what is already painted. */
function blot(p: P, x: number, y: number, rx: number, ry: number, c: string, a: number): void {
  const g = p.o.c; g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(x, y); g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
}
/** Undergrowth along the foot of the trees, so a forest does not stand on the ground like a cut-out. */
function brush(p: P, y: number, d: number, hgt: number, o: { density?: number; x0?: number; x1?: number } = {}): void {
  const { u, m } = p, x0 = o.x0 ?? -10, x1 = o.x1 ?? p.W + 10, n = Math.round(((x1 - x0) / (u * 2.2)) * (o.density ?? 1));
  const cols: RGB[] = m.leaves > 0.15 ? [[44, 52, 34], [74, 54, 32], [34, 42, 30]] : [[40, 44, 34], [54, 46, 38], [32, 36, 30]];
  for (let k = 0; k < 3; k++) put(p, (g) => { for (let i = k; i < n; i += 3) { if (p.R(i + 1320) < 0.18) continue; const bx = x0 + ((x1 - x0) * (i + p.R(i + 1300))) / n, r = hgt * (0.25 + 0.75 * Math.pow(p.R(i + 1310), 1.6)) * (p.R(i + 1330) > 0.9 ? 1.8 : 1); for (let q = 0; q <= 8; q++) { const a = Math.PI + (q / 8) * Math.PI, rr = r * (0.75 + 0.4 * hash(i * 3.7 + q + d * 10)), px = bx + Math.cos(a) * rr * 1.3, py = y + Math.sin(a) * rr; if (q) g.lineTo(px, py); else g.moveTo(px, py); } g.lineTo(bx + r * 1.3, y + u); g.lineTo(bx - r * 1.3, y + u); g.closePath(); } }, { col: css(snowy(cols[k], m, 0.4)), mat: 'grime', sx: u * 2.5, sy: u * 2, lift: 0.55, grain: 0.85 }, { d, sway: 0.3, sway1: 0.05 });
}
function snowPatches(p: P, y0: number, y1: number, amount: number, d0: number): void {
  const { W, u } = p, n = Math.round(30 + 60 * amount), blobs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const t = Math.pow(p.R(i + 300), 1.4), y = y0 + (y1 - y0) * t, s = 0.2 + t * 1.6; blobs.push([p.R(i + 400) * W, y, u * (3 + 7 * p.R(i + 500)) * s * (0.5 + amount)]); }
  put(p, (g) => { for (const [x, y, r] of blobs) { g.moveTo(x + r, y); g.ellipse(x, y, r, r * 0.22, 0, 0, Math.PI * 2); } }, { col: css(SNOW, 0.95), mat: 'grime', sx: u * 12, sy: u * 3, lift: 0.56, grain: 0.3 }, { d: d0 * 0.4, up: 1, wet: 0.3 });
}
/** Small things on the ground, scattered thicker and bigger toward the viewer. */
function scatter(p: P, n: number, y0: number, y1: number, seed: number, draw: (x: number, y: number, s: number, i: number) => void): void {
  for (let i = 0; i < n; i++) { const t = Math.pow(p.R(i * 3.1 + seed), 0.7); draw(p.R(i * 7.3 + seed + 1) * p.W, y0 + (y1 - y0) * t, 0.25 + 0.75 * t, i); }
}
function grass(p: P, y0: number, n: number, col: RGB, avoid?: PathFn): void {
  if (p.m.snow >= 0.85) return;
  let skip: Path2D | null = null;
  if (avoid) { skip = new Path2D(); avoid(skip as unknown as Ctx); }
  scatter(p, n, y0, p.H + p.u * 2, 71, (x, y, s, i) => {
    if (skip && p.o.c.isPointInPath(skip, x, y)) return;
    const hh = p.u * (1.2 + 2.2 * p.R(i + 9)) * s * 1.5, blades = 3 + (i % 3);
    for (let k = 0; k < blades; k++) { const dx = (k - (blades - 1) / 2) * p.u * s * 0.5; line(p, [x + dx, y, x + dx * 1.8 + (p.R(i + k) - 0.5) * p.u * s, y - hh * (0.7 + 0.5 * p.R(i + k + 5))], Math.max(1, p.u * 0.18 * s), css(col, 0.7 + 0.35 * p.R(i + k + 3)), { d: 0.7 * (1 - (y - y0) / (p.H - y0 + 1)), sway: 0.5, up: 0.4, wet: 1 }, 0.62); }
  });
}
/** Fallen leaves in drifts, and the odd fallen twig. */
function litter(p: P, y0: number, n: number): void {
  const { u, m } = p;
  if (m.snow >= 0.85) return;
  const c = leafCol(m), dark = mix(c, [30, 20, 14], 0.5), d = (y: number): number => 0.6 * (1 - (y - y0) / (p.H - y0 + 1));
  if (m.leaves >= 0.1) for (let g = 0; g < n / 8; g++) {
    const t = Math.pow(p.R(g + 140), 0.7), cx = p.R(g + 150) * p.W, cy = y0 + (p.H - y0) * t, s = 0.25 + 0.75 * t;
    put(p, (q) => { for (let i = 0; i < 8; i++) { const lx = cx + (p.R(g * 9 + i) - 0.5) * u * 12 * s, ly = cy + (p.R(g * 9 + i + 4) - 0.5) * u * 2.4 * s, rx = u * 0.75 * s, ry = u * 0.3 * s; q.moveTo(lx + rx, ly); q.ellipse(lx, ly, rx, ry, p.R(i + g) * 3, 0, Math.PI * 2); } }, { col: css(g % 3 ? c : dark, 0.8 + 0.3 * p.R(g + 160)), lift: 0.56 }, { d: d(cy), up: 1, wet: 1 });
  }
  for (let i = 0; i < n / 20; i++) { const t = Math.pow(p.R(i + 170), 0.7), x = p.R(i + 180) * p.W, y = y0 + (p.H - y0) * t, s = 0.25 + 0.75 * t, a = (p.R(i + 190) - 0.5) * 0.6; line(p, [x, y, x + Math.cos(a) * u * 6 * s, y + Math.sin(a) * u * 6 * s * 0.3], Math.max(1, u * 0.3 * s), 'rgb(52,40,30)', { d: d(y), up: 0.6, wet: 1 }, 0.62); }
}
function stone(p: P, x: number, y: number, r: number, d: number, col: RGB = [110, 108, 102]): void {
  put(p, (g) => { g.moveTo(x - r, y); g.quadraticCurveTo(x - r * 0.9, y - r * 0.8, x - r * 0.1, y - r * 0.85); g.quadraticCurveTo(x + r * 0.9, y - r * 0.7, x + r, y); g.closePath(); }, { col: css(col), mat: 'stone', sx: r * 3, sy: r * 3, lift: 0.7 }, { d, up: 0.4, wet: 1 });
  shape(p.o, oval(x, y - r * 0.4, r, r * 0.5), glowStops(p.o.r, x - r * 0.3, y - r * 0.7, r * 1.2, [0, gray(1)], [1, gray(0.45)]));
  if (p.m.snow > 0.3) put(p, oval(x - r * 0.05, y - r * 0.68, r * 0.7, r * 0.18), { col: css(SNOW), lift: 0.8 }, { d, up: 1 });
}
/** A trodden way, narrowing into the distance, its edges worn ragged, a darker line down the middle where feet go. */
function trail(p: P, xNear: number, wNear: number, xFar: number, yFar: number, col: RGB, bend = 0): PathFn {
  const { H, u, m } = p, c = m.snow >= 0.85 ? mix(SNOW, [170, 176, 186], 0.45) : col, wf = wNear * 0.08;
  const path: PathFn = (g) => { g.moveTo(xNear - wNear / 2, H + 2); g.quadraticCurveTo(xNear + bend - wNear * 0.2, (H + yFar) / 2, xFar - wf, yFar); g.lineTo(xFar + wf, yFar); g.quadraticCurveTo(xNear + bend + wNear * 0.2, (H + yFar) / 2, xNear + wNear / 2, H + 2); g.closePath(); };
  put(p, path, { col: css(c), mat: 'grime', sx: u * 20, sy: u * 4, lift: 0.46, grain: 0.75 }, { d: 0.6, d1: 0, up: 1, wet: 1 });
  tint(p.o, path, ramp(p.o.c, 0, yFar, 0, H, [0, 'rgb(255,255,255)'], [1, 'rgb(205,205,205)']));
  // ragged edges: tufts of the ground on either side creep over it
  const at = (t: number, s: number): [number, number] => { const y = yFar + (H - yFar) * t, mid = (1 - t) * (1 - t) * xFar + 2 * t * (1 - t) * (xNear + bend) + t * t * xNear, half = wf + (wNear / 2 - wf) * t; return [mid + s * half, y]; };
  for (let i = 0; i < 40; i++) { const t = Math.pow(p.R(i + 1400), 0.8), s = i % 2 ? 1 : -1, [ex, ey] = at(t, s), rx = u * (1 + 4 * t); blot(p, ex, ey, rx, rx * 0.3, '40,34,26', 0.35); }
  return path;
}

interface House {
  x: number; base: number; w: number; h: number; d: number;
  roof: number; roofCol: RGB; roofMat?: Mat; wall: RGB; wallMat?: Mat;
  /** How much of the side wall shows, to the right (+) or left (-). */
  side?: number; gable?: boolean;
  wins?: number; door?: number; chimney?: number; lit?: boolean; frame?: RGB; open?: boolean;
}
/** A building: walls, a roof that holds snow, dark windows, or warm ones where a fire has been lit again. */
function house(p: P, b: House): void {
  const { u, m } = p, { x, base, w, h, d } = b, top = base - h, ov = u * 1.2, sd = b.side ?? 0, sk = Math.abs(sd) * 0.3;
  const wallF: Fill = { col: css(b.wall), mat: b.wallMat ?? 'grime', sx: u * 12, sy: u * 12, lift: 0.55, grain: 0.5 };
  if (sd) {
    const sx0 = sd > 0 ? x + w : x, sx1 = sx0 + sd;
    const sp = poly(sx0, top, sx1, top - sk, sx1, base - sk, sx0, base);
    put(p, sp, { ...wallF, col: css(b.wall, 0.62) }, { d: d + 0.02, wet: 0.2 });
    shape(p.o, sp, ramp(p.o.r, sx0, 0, sx1, 0, [0, gray(0.9)], [1, gray(0.4)]));
    if (b.gable) put(p, poly(sx0, top, sx0 + (sd > 0 ? -w / 2 : w / 2), top - b.roof, sx0 + (sd > 0 ? -w / 2 : w / 2) + sd, top - b.roof - sk, sx1 + (sd > 0 ? ov : -ov), top - sk + u * 0.3, sx0 + (sd > 0 ? ov : -ov), top + u * 0.3), { col: css(b.roofCol, 0.85), mat: b.roofMat ?? 'wood', sx: u * 4, sy: u * 30, rot: 1.57, lift: 0.6 }, { d: d + 0.02, up: 0.65, wet: 1 });
  }
  put(p, rect(x, top, w, h), wallF, { d, wet: 0.2 });
  tint(p.o, rect(x, top, w, h), ramp(p.o.c, 0, top, 0, base, [0, 'rgb(150,150,150)'], [0.15, 'rgb(255,255,255)'], [0.85, 'rgb(235,235,235)'], [1, 'rgb(150,150,150)']));
  const roof = b.gable ? poly(x - ov, top + u * 0.4, x + w / 2, top - b.roof, x + w + ov, top + u * 0.4) : poly(x - ov, top + u * 0.4, x + w * 0.16, top - b.roof, x + w * 0.84, top - b.roof, x + w + ov, top + u * 0.4);
  put(p, roof, { col: css(b.roofCol), mat: b.roofMat ?? 'wood', sx: b.roofMat === 'iron' ? u * 1.5 : u * 5, sy: b.roofMat === 'iron' ? u * 20 : u * 1.6, lift: 0.62 }, { d, up: 0.55, wet: 1 });
  tint(p.o, roof, ramp(p.o.c, 0, top - b.roof, 0, top, [0, 'rgb(255,255,255)'], [1, 'rgb(150,150,150)']));
  if (m.snow > 0.2) put(p, b.gable ? poly(x + w * 0.05, top - b.roof * 0.12, x + w / 2, top - b.roof - u * 0.3, x + w * 0.95, top - b.roof * 0.12) : poly(x + w * 0.02, top - b.roof * 0.2, x + w * 0.17, top - b.roof - u * 0.3, x + w * 0.83, top - b.roof - u * 0.3, x + w * 0.98, top - b.roof * 0.2), { col: css(SNOW), mat: 'grime', sx: u * 8, sy: u * 3, lift: 0.7, grain: 0.25 }, { d, up: 0.9 });
  // eaves throw a band of shade on the wall
  tint(p.o, rect(x, top, w, u * 1.6), ramp(p.o.c, 0, top, 0, top + u * 1.6, [0, 'rgb(90,90,90)'], [1, 'rgb(255,255,255)']));
  const nw = b.wins ?? 0, ww = Math.min(w * 0.12, u * 3.2), wh = Math.min(h * 0.32, u * 3.8), fr = css(b.frame ?? [70, 56, 44]);
  for (let i = 0; i < nw; i++) {
    const cx = x + (w * (i + 0.5)) / nw, cy = top + h * 0.38;
    if (b.door !== undefined && Math.abs(cx - (x + w * b.door)) < ww * 1.4) continue;
    put(p, rect(cx - ww / 2 - u * 0.35, cy - u * 0.35, ww + u * 0.7, wh + u * 0.7), { col: fr, lift: 0.7 }, { d });
    const pane = rect(cx - ww / 2, cy, ww, wh);
    if (b.lit) { put(p, pane, { col: 'rgb(255,178,96)', lift: 0.5 }, { d, glow: 1 }); p.out.glows.push({ x: cx, y: cy + wh * 0.5, c: [1, 0.6, 0.28], power: 1, d, kind: 'hearth' }); }
    else put(p, pane, { col: 'rgb(14,16,18)', lift: 0.4 }, { d, wet: 1 });
    line(p, [cx, cy, cx, cy + wh], Math.max(1, u * 0.3), fr, { d });
    line(p, [cx - ww / 2, cy + wh * 0.45, cx + ww / 2, cy + wh * 0.45], Math.max(1, u * 0.3), fr, { d });
  }
  if (b.door !== undefined) {
    const dx = x + w * b.door, dw = Math.min(w * 0.16, u * 4), dh = h * 0.72;
    put(p, rect(dx - dw / 2, base - dh, dw, dh), { col: b.open ? 'rgb(8,7,6)' : 'rgb(58,44,32)', mat: 'wood', sx: u * 2, sy: u * 14, rot: 1.57, lift: 0.5 }, { d });
    if (b.open && b.lit) { put(p, rect(dx - dw / 2 + u * 0.5, base - dh + u * 0.5, dw * 0.3, dh - u), { col: 'rgb(240,160,80)', lift: 0.5 }, { d, glow: 0.8 }); }
  }
  if (b.chimney !== undefined) {
    const cx = x + w * b.chimney, cy = top - b.roof * 0.6;
    put(p, rect(cx - u * 1.1, cy - b.roof * 0.6, u * 2.2, b.roof * 0.75), { col: css(b.wallMat === 'stone' ? [110, 106, 100] : [96, 74, 58]), mat: 'stone', sx: u * 4, sy: u * 4, lift: 0.7 }, { d });
    if (m.snow > 0.2) put(p, rect(cx - u * 1.2, cy - b.roof * 0.6 - u * 0.5, u * 2.4, u * 0.6), { col: css(SNOW), lift: 0.8 }, { d, up: 1 });
    if (b.lit) p.out.smoke.push({ x: cx, y: cy - b.roof * 0.6, d, k: 1 });
  }
}
/** A wooden cross under its own little roof, as they stand at crossroads and in churchyards here. */
function cross(p: P, x: number, base: number, h: number, d: number, o: { col?: RGB; tilt?: number; roof?: boolean; carved?: boolean } = {}): void {
  const { u } = p, col = css(o.col ?? [70, 58, 46]), t = o.tilt ?? 0, w = h * 0.07;
  const at = (dx: number, dy: number): [number, number] => [x + dx * Math.cos(t) - dy * Math.sin(t), base + dx * Math.sin(t) + dy * Math.cos(t)];
  const q = (...pts: number[]): PathFn => { const out: number[] = []; for (let i = 0; i < pts.length; i += 2) out.push(...at(pts[i], pts[i + 1])); return poly(...out); };
  put(p, q(-w / 2, 0, w / 2, 0, w / 2, -h, -w / 2, -h), { col, mat: 'wood', sx: u * 2, sy: u * 10, rot: 1.57, lift: 0.7 }, { d, wet: 0.5 });
  put(p, q(-h * 0.3, -h * 0.72, h * 0.3, -h * 0.72, h * 0.3, -h * 0.72 + w * 0.9, -h * 0.3, -h * 0.72 + w * 0.9), { col, mat: 'wood', sx: u * 10, sy: u * 2, lift: 0.7 }, { d, wet: 0.5 });
  if (o.roof !== false) put(p, q(-h * 0.36, -h * 0.84, 0, -h * 1.06, h * 0.36, -h * 0.84, h * 0.3, -h * 0.8, 0, -h * 0.98, -h * 0.3, -h * 0.8), { col: css([60, 48, 38]), mat: 'wood', sx: u * 3, sy: u * 1.2, lift: 0.75 }, { d, up: 0.6, wet: 1 });
  if (o.carved) for (let i = 0; i < 4; i++) line(p, [...at(-w * 0.3, -h * (0.15 + i * 0.12)), ...at(w * 0.3, -h * (0.2 + i * 0.12))], Math.max(1, u * 0.15), 'rgb(30,24,18)', { d }, 0.4);
  if (p.m.snow > 0.3 && o.roof !== false) put(p, q(-h * 0.3, -h * 0.86, 0, -h * 1.07, h * 0.3, -h * 0.86), { col: css(SNOW), lift: 0.8 }, { d, up: 1 });
}
function pole(p: P, x: number, base: number, h: number, d: number, col: RGB = [52, 42, 34]): void {
  line(p, [x, base, x, base - h], Math.max(1.5, p.u * 0.55 * (1 - d * 0.6)), css(col), { d }, 0.65);
  line(p, [x - h * 0.12, base - h * 0.92, x + h * 0.12, base - h * 0.92], Math.max(1, p.u * 0.4 * (1 - d * 0.6)), css(col), { d }, 0.65);
}
/** A wire hung between points, sagging. */
function wire(p: P, pts: number[], d: number, sag: number): void {
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const [x0, y0, x1, y1] = pts.slice(i, i + 4), out: number[] = [];
    for (let k = 0; k <= 8; k++) { const t = k / 8; out.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag); }
    line(p, out, Math.max(1, p.u * 0.12), 'rgb(30,30,32)', { d, sway: 0.15 }, 0.5);
  }
}
function fence(p: P, x0: number, x1: number, base: number, h: number, d: number, broken = 0.2): void {
  const { u } = p, n = Math.max(2, Math.round((x1 - x0) / (u * 2.4)));
  for (let i = 0; i <= n; i++) { if (p.R(i + 900) < broken) continue; const x = x0 + ((x1 - x0) * i) / n, lean = (p.R(i + 910) - 0.5) * u * 0.8; line(p, [x, base, x + lean, base - h * (0.8 + 0.3 * p.R(i + 920))], Math.max(1, u * 0.45), 'rgb(84,70,54)', { d }, 0.66); }
  line(p, [x0, base - h * 0.7, x1, base - h * 0.72], Math.max(1, u * 0.35), 'rgb(76,62,48)', { d }, 0.62);
  line(p, [x0, base - h * 0.35, x1, base - h * 0.33], Math.max(1, u * 0.35), 'rgb(76,62,48)', { d }, 0.62);
}
function logs(p: P, x: number, base: number, r: number, rows: number, d: number): void {
  for (let row = 0; row < rows; row++) for (let i = 0; i < rows - row + 2; i++) {
    const cx = x + (i + row * 0.5) * r * 2.05, cy = base - r - row * r * 1.75;
    put(p, oval(cx, cy, r, r), { col: 'rgb(150,118,80)', mat: 'wood', sx: r * 2, sy: r * 2, lift: 0.7 }, { d, up: 0.2, wet: 0.6 });
    for (let k = 1; k <= 2; k++) { p.o.c.strokeStyle = 'rgba(80,58,36,0.6)'; p.o.c.lineWidth = Math.max(1, r * 0.08); p.o.c.beginPath(); p.o.c.arc(cx, cy, r * k * 0.32, 0, 7); p.o.c.stroke(); }
    p.o.c.strokeStyle = 'rgba(40,28,18,0.9)'; p.o.c.lineWidth = Math.max(1, r * 0.16); p.o.c.beginPath(); p.o.c.arc(cx, cy, r * 0.95, 0, 7); p.o.c.stroke();
    if (p.m.snow > 0.3 && row === rows - 1) put(p, oval(cx, cy - r * 0.85, r * 0.8, r * 0.25), { col: css(SNOW), lift: 0.8 }, { d, up: 1 });
  }
}

// ------------------------------------------------------------------ country
function farHills(p: P, layers: number): void {
  const { hz, u } = p;
  for (let i = 0; i < layers; i++) ridge(p, hz - u * (10 - i * 3.5), u * (10 - i * 2), 0.98 - i * 0.07, mix(RIDGE, [36, 50, 46], i / Math.max(1, layers)), i > 0, i * 3.7);
}
function paintForest(p: P, deep: boolean, mid?: () => void): void {
  const { W, H, u, hz, m } = p;
  if (!deep) ridge(p, hz - u * 6, u * 8, 0.94, RIDGE, true);
  treeline(p, hz + u * 0.5, u * (deep ? 34 : 21), 0.86, { density: 1.2, broad: deep ? 0.05 : 0.3, col: [42, 58, 56] });
  treeline(p, hz + u * 2, u * (deep ? 24 : 13), 0.76, { density: 1.1, broad: deep ? 0.1 : 0.5 });
  ground(p, hz, deep ? [52, 46, 36] : floorCol(m));
  brush(p, hz + u * 2.6, 0.72, u * (deep ? 4 : 3));
  const way = trail(p, W * (0.52 + (p.R(5) - 0.5) * 0.2), W * 0.2, W * (0.46 + p.R(6) * 0.1), hz + u * 3, deep ? [64, 54, 42] : [96, 80, 60], (p.R(7) - 0.5) * W * 0.2);
  const n = deep ? 13 : 9;
  for (let i = 0; i < n; i++) {
    const x = (W * (i + 0.5 + (p.R(i) - 0.5) * 0.7)) / n, base = hz + u * (2.5 + 5 * p.R(i + 20)), h = u * (deep ? 52 : 38) * (0.75 + 0.5 * p.R(i + 40));
    if (Math.abs(x - W * 0.5) < W * 0.06 && !deep) continue;
    if (deep || p.R(i + 60) < 0.42) fir(p, x, base, h, 0.5 - 0.1 * p.R(i + 80));
    else broadleaf(p, x, base, h, 0.5 - 0.1 * p.R(i + 80));
  }
  litter(p, hz + u * 4, 160);
  mid?.();
  grass(p, hz + u * 10, deep ? 30 : 70, deep ? [70, 84, 50] : grassCol(m), way);
  for (let i = 0; i < (deep ? 4 : 2); i++) stone(p, p.R(i + 700) * W, hz + u * (14 + 20 * p.R(i + 710)), u * (1.2 + 2 * p.R(i + 720)), 0.3);
  const nb = deep ? 5 : 3;
  for (let i = 0; i < nb; i++) { const side = i % 2 ? 1 : -1, x = W / 2 + side * W * (0.22 + 0.27 * p.R(i + 800)); bole(p, x, u * (deep ? 12 : 8) * (0.7 + 0.6 * p.R(i + 810)), 0.06, deep ? [58, 50, 42] : [112, 110, 102], true); }
  p.out.edge = hz + u * 3; p.out.figH = H * 0.26;
}
function paintClearing(p: P): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 7, u * 6, 0.95, RIDGE, true);
  treeline(p, hz + u * 0.5, u * 20, 0.78, { density: 1.1, broad: 0.35 });
  ground(p, hz, grassCol(m));
  for (let i = 0; i < 4; i++) broadleaf(p, W * (0.12 + 0.24 * i + (p.R(i) - 0.5) * 0.08), hz + u * (5 + 4 * p.R(i + 3)), u * (24 + 10 * p.R(i + 7)), 0.42, { bark: [200, 198, 190], leaf: m.leaves > 0.4 ? [170, 140, 50] : [140, 110, 50], spread: 0.45 });
  grass(p, hz + u * 6, 160, grassCol(m));
  p.out.edge = hz + u * 1.5; p.out.figH = H * 0.24;
}
function paintStream(p: P): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 6, u * 7, 0.94, RIDGE, true);
  treeline(p, hz + u, u * 16, 0.8, { broad: 0.5 });
  ground(p, hz, grassCol(m));
  brush(p, hz + u * 3.2, 0.74, u * 2.6);
  // the stream comes winding out of the trees, wider as it nears, between low dark banks
  const wy = hz + u * 2.6, frozen = m.ice && m.snow > 0.4, N = 28, ph = m.seed * 9, Lb: number[] = [], Rb: number[] = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N, y = wy + (H + 4 - wy) * Math.pow(t, 1.7), a = 0.012 + 0.2 * Math.pow(t, 1.3);
    const cx = W * (0.5 + a * Math.sin(ph + 3.4 * Math.log(1 + 12 * (1 - t)))), hw = u * 0.6 + W * 0.17 * Math.pow(t, 1.6);
    Lb.push(cx - hw * (0.85 + 0.3 * hash(k * 1.7 + ph)), y); Rb.push(cx + hw * (0.85 + 0.3 * hash(k * 2.9 + ph)), y);
  }
  const edge: number[] = [...Lb];
  for (let k = N; k >= 0; k--) edge.push(Rb[k * 2], Rb[k * 2 + 1]);
  const water = poly(...edge);
  put(p, water, { col: frozen ? 'rgb(176,188,196)' : m.flood ? 'rgb(74,60,44)' : 'rgb(34,46,44)', mat: 'grime', sx: u * 20, sy: u * 3, lift: 0.45, grain: 0.4 }, { d: 0.7, d1: 0, water: frozen ? 0.25 : 0.95, up: 1 });
  // the wet dark margin along both banks
  for (const side of [Lb, Rb]) for (let k = 0; k < N; k++) { const t = k / N; line(p, [side[k * 2], side[k * 2 + 1], side[k * 2 + 2], side[k * 2 + 3]], Math.max(1, u * (0.3 + 1.6 * t)), 'rgb(44,38,30)', { d: 0.7 * (1 - t), up: 0.8, wet: 1 }, 0.5); }
  // stones in the water and along it, more and bigger toward the viewer
  for (let i = 0; i < 16; i++) {
    const k = Math.min(N - 1, Math.floor(Math.pow(p.R(i + 30), 0.7) * N)), t = k / N, left = p.R(i + 35) < 0.5, side = left ? Lb : Rb;
    const x = side[k * 2] + (left ? 1 : -1) * (p.R(i + 37) - 0.3) * u * 3 * (0.3 + t), y = side[k * 2 + 1] + u * 0.3 * t;
    stone(p, x, y, u * (0.5 + 2.4 * t) * (0.6 + 0.6 * p.R(i + 40)), 0.6 * (1 - t), [96, 96, 92]);
  }
  // rushes at the margins
  if (m.snow < 0.85) for (let i = 0; i < 22; i++) {
    const k = Math.min(N - 1, Math.floor(Math.pow(p.R(i + 60), 0.6) * N)), t = k / N, left = i % 2 === 1, side = left ? Lb : Rb, s = 0.3 + t;
    const x = side[k * 2] + (left ? -1 : 1) * u * (0.5 + p.R(i + 61) * 2) * s, y = side[k * 2 + 1], hh = u * (2.5 + 4 * p.R(i + 62)) * s;
    for (let q = 0; q < 5; q++) line(p, [x + (q - 2) * u * 0.3 * s, y, x + (q - 2) * u * 0.6 * s + (p.R(i * 5 + q) - 0.5) * u, y - hh * (0.7 + 0.4 * p.R(i * 7 + q))], Math.max(1, u * 0.18 * s), m.leaves > 0.15 ? 'rgb(120,104,62)' : 'rgb(88,90,58)', { d: 0.7 * (1 - t), sway: 0.6, wet: 1 }, 0.6);
  }
  // alders leaning over the water
  broadleaf(p, W * 0.14, hz + u * 9, u * 34, 0.4, { bark: [70, 66, 60], leaf: [90, 96, 52], leaves: Math.min(m.leaves, 0.7), lean: 0.12 });
  broadleaf(p, W * 0.87, hz + u * 7, u * 30, 0.42, { bark: [70, 66, 60], leaf: [90, 96, 52], leaves: Math.min(m.leaves, 0.7), lean: -0.14 });
  grass(p, hz + u * 6, 110, grassCol(m), water);
  p.out.waterY = wy; p.out.edge = hz + u * 2; p.out.figH = H * 0.22;
}
function paintLine(p: P, halt: boolean, back?: () => void): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 5, u * 6, 0.95, RIDGE, true);
  treeline(p, hz + u * 0.5, u * 18, 0.8, { broad: 0.3, density: 1.2 });
  ground(p, hz, grassCol(m));
  back?.();
  const vx = halt ? W * 0.62 : W * 0.5, vy = hz + u * 1.5;
  // ballast, then the sleepers, then the two rails running to their meeting point
  const bal: PathFn = (g) => { g.moveTo(vx - u * 1.2, vy); g.lineTo(vx + u * 1.2, vy); g.lineTo(vx + W * 0.3, H + 2); g.lineTo(vx - W * (halt ? 0.62 : 0.3), H + 2); g.closePath(); };
  put(p, bal, { col: m.snow >= 0.85 ? css(SNOW, 0.92) : 'rgb(88,84,80)', mat: 'stone', sx: u * 4, sy: u * 2, lift: 0.5 }, { d: 0.7, d1: 0, up: 1, wet: 1 });
  const L = (t: number): number => vx + (vx - W * (halt ? 0.5 : 0.2) - vx) * t, Rr = (t: number): number => vx + (W * (halt ? 0.82 : 0.8) - vx) * t;
  for (let i = 0; i < 22; i++) { const t = Math.pow(i / 22, 1.9), y = vy + (H - vy) * t; line(p, [L(t) - u * 2 * t, y, Rr(t) + u * 2 * t, y], Math.max(1, u * (0.25 + 1.6 * t)), 'rgb(58,46,36)', { d: 0.7 * (1 - t), up: 0.6, wet: 1 }, 0.62); }
  const shine = m.flags.includes('signal_fixed');
  for (const f of [L, Rr]) { const pts: number[] = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(f(t), vy + (H - vy) * t); } line(p, pts, Math.max(1, u * 0.5), shine ? 'rgb(150,150,150)' : 'rgb(70,58,50)', { d: 0.5, wet: 1, up: 0.5 }, 0.8); }
  // telegraph poles stepping away along the line, the wires drooping between them
  const tops: number[] = [];
  for (let i = 0; i < 6; i++) { const t = Math.pow((6 - i) / 6, 1.7), x = L(t) - W * 0.05 * t - u * 4, base = vy + (H - vy) * t * 0.92, h = u * (6 + 44 * t); pole(p, x, base, h, 0.7 * (1 - t) + 0.05); tops.push(x, base - h * 0.92); }
  wire(p, tops, 0.3, u * 1.2);
  if (!halt) { for (let i = 0; i < 3; i++) broadleaf(p, W * (0.82 + i * 0.07), hz + u * (6 + 6 * i), u * (22 + 8 * i), 0.4 - i * 0.1, { bark: [200, 198, 190], leaf: [170, 140, 50], spread: 0.45 }); grass(p, hz + u * 8, 80, grassCol(m), bal); }
  p.out.edge = hz + u * 1; p.out.figH = H * 0.24;
}
function paintRoad(p: P): void {
  const { W, H, u, hz, m } = p;
  farHills(p, 2);
  treeline(p, hz + u * 0.5, u * 10, 0.82, { broad: 0.55, density: 0.8 });
  ground(p, hz, grassCol(m));
  trail(p, W * 0.5, W * 0.5, W * 0.53, hz + u * 1.5, [98, 84, 64], -W * 0.05);
  if (m.snow < 0.85) trail(p, W * 0.5, W * 0.12, W * 0.53, hz + u * 1.6, grassCol(m), -W * 0.05);
  fence(p, W * 0.02, W * 0.3, hz + u * 9, u * 4, 0.4, 0.3);
  fence(p, W * 0.72, W * 0.99, hz + u * 11, u * 4.5, 0.35, 0.4);
  if (p.R(1) > 0.4) cross(p, W * 0.78, hz + u * 13, u * 16, 0.3, { col: [96, 110, 132], carved: true });
  for (let i = 0; i < 3; i++) broadleaf(p, W * (0.08 + i * 0.3 + p.R(i + 3) * 0.08), hz + u * (4 + 3 * p.R(i)), u * (18 + 8 * p.R(i + 9)), 0.5, { bark: [60, 50, 44], leaf: [120, 70, 40], spread: 0.7 });
  grass(p, hz + u * 6, 120, grassCol(m));
  p.out.edge = hz + u * 1; p.out.figH = H * 0.2;
}
function paintRidge(p: P): void {
  const { W, H, u, m } = p, full = m.snow >= 0.85;
  p.hz = H * 0.5; const hz = p.hz;
  farHills(p, 3);
  // the valley below, full of forest and haze
  treeline(p, hz + u * 2, u * 6, 0.84, { density: 1.4, broad: 0.3, col: [40, 56, 54] });
  const slope: PathFn = (g) => { g.moveTo(-4, hz + u * 8); g.quadraticCurveTo(W * 0.4, hz - u * 2, W + 4, hz + u * 6); g.lineTo(W + 4, H + 4); g.lineTo(-4, H + 4); g.closePath(); };
  put(p, slope, { col: css(full ? SNOW : grassCol(m)), mat: 'grime', sx: u * 40, sy: u * 6, lift: 0.5, grain: 0.7 }, { d: 0.55, d1: 0, up: 1, wet: 1 });
  tint(p.o, slope, ramp(p.o.c, 0, hz, 0, H, [0, 'rgb(255,255,255)'], [0.6, 'rgb(236,236,236)'], [1, 'rgb(160,160,160)']));
  strokes(p, hz - u, H, 420, full);
  if (m.snow > 0 && !full) snowPatches(p, hz + u * 4, H, m.snow, 0.5);
  // juniper in low dark mats, rock breaking through the thin turf
  for (let i = 0; i < 9; i++) {
    const t = Math.pow(p.R(i + 40), 0.8), y = hz + u * (6 + 40 * t), x = W * p.R(i + 50), r = u * (1.5 + 3.5 * p.R(i + 55)) * (0.4 + t);
    put(p, (g) => { for (let q = 0; q <= 10; q++) { const a = Math.PI + (q / 10) * Math.PI, rr = r * (0.7 + 0.5 * hash(i * 3.1 + q)), px = x + Math.cos(a) * rr * 1.6, py = y + Math.sin(a) * rr * 0.8; if (q) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); }, { col: css(snowy([38, 52, 40], m, 0.5)), mat: 'grime', sx: u * 2, sy: u * 2, lift: 0.58, grain: 0.9 }, { d: 0.5 * (1 - t), sway: 0.15, up: 0.5 });
  }
  for (let i = 0; i < 9; i++) stone(p, W * p.R(i + 60), hz + u * (8 + 36 * Math.pow(p.R(i + 70), 0.8)), u * (1 + 3.4 * p.R(i + 80)), 0.3, [120, 118, 112]);
  for (let i = 0; i < 3; i++) fir(p, W * (0.1 + 0.36 * i + p.R(i) * 0.1), hz + u * (8 + 10 * p.R(i + 5)), u * (16 + 10 * p.R(i + 9)), 0.4, { w: u * 9 });
  const way = trail(p, W * 0.38, W * 0.16, W * 0.62, hz + u * 2, [104, 92, 72], W * 0.1);
  grass(p, hz + u * 10, 140, grassCol(m), way);
  p.out.edge = hz + u * 3; p.out.figH = H * 0.2; p.out.ridgeY = hz - u * 12;
}

// ------------------------------------------------------------------ places
function paintBlind(p: P): void {
  paintForest(p, false, () => blindHide(p));
}
function blindHide(p: P): void {
  const { W, u, hz, m } = p;
  // the old beech with the hide in its fork: rungs nailed up the bole, a floor of planks, a rail
  const x = W * 0.7, base = hz + u * 16;
  broadleaf(p, x, base, u * 70, 0.28, { seed: 4.4, spread: 1.15 });
  for (let i = 0; i < 6; i++) line(p, [x - u * 1.6, base - u * (4 + i * 2.6), x + u * 1.6, base - u * (4 + i * 2.6)], Math.max(1, u * 0.45), 'rgb(92,74,56)', { d: 0.27 }, 0.7);
  put(p, rect(x - u * 9, base - u * 22, u * 18, u * 1.6), { col: 'rgb(86,70,54)', mat: 'wood', sx: u * 14, sy: u * 2, lift: 0.75 }, { d: 0.27, up: 0.6, wet: 1 });
  for (const dx of [-8.5, 8.5]) line(p, [x + u * dx, base - u * 20.5, x + u * dx, base - u * 26], Math.max(1, u * 0.5), 'rgb(80,64,50)', { d: 0.27 }, 0.7);
  line(p, [x - u * 8.5, base - u * 25.5, x + u * 8.5, base - u * 25.5], Math.max(1, u * 0.45), 'rgb(80,64,50)', { d: 0.27 }, 0.7);
  if (m.snow > 0.2) put(p, rect(x - u * 9, base - u * 22.6, u * 18, u * 0.7), { col: css(SNOW), lift: 0.8 }, { d: 0.27, up: 1 });
  // the fire ring, swept: a dark round of old ash inside a ring of stones
  const fx = W * 0.38, fy = hz + u * 24;
  put(p, oval(fx, fy, u * 7, u * 1.8), { col: m.snow >= 0.85 ? 'rgb(120,120,124)' : 'rgb(40,36,32)', mat: 'grime', sx: u * 6, sy: u * 2, lift: 0.4 }, { d: 0.2, up: 1, wet: 1 });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; stone(p, fx + Math.cos(a) * u * 7.5, fy + Math.sin(a) * u * 2 + u * 0.4, u * (1 + 0.4 * p.R(i + 40)), 0.2, [104, 100, 94]); }
  for (let i = 0; i < 3; i++) line(p, [W * (0.12 + i * 0.05), hz + u * 20, W * (0.12 + i * 0.05), hz + u * 17.5], Math.max(1, u * 0.35), 'rgb(80,66,50)', { d: 0.25 }, 0.6);
}
function paintCemetery(p: P): void {
  const { W, H, u, hz, m } = p, full = m.snow >= 0.85;
  ridge(p, hz - u * 8, u * 6, 0.95, RIDGE, true);
  treeline(p, hz - u * 2, u * 15, 0.74, { density: 1.1, broad: 0.4 });
  const slope: PathFn = (g) => { g.moveTo(-4, hz + u * 2); g.quadraticCurveTo(W * 0.5, hz - u * 6, W + 4, hz - u * 3); g.lineTo(W + 4, H + 4); g.lineTo(-4, H + 4); g.closePath(); };
  put(p, slope, { col: css(full ? SNOW : grassCol(m)), mat: 'grime', sx: u * 30, sy: u * 4, lift: 0.5, grain: 0.7 }, { d: 0.66, d1: 0, up: 1, wet: 1 });
  tint(p.o, slope, ramp(p.o.c, 0, hz - u * 4, 0, H, [0, 'rgb(255,255,255)'], [0.6, 'rgb(236,236,236)'], [1, 'rgb(160,160,160)']));
  strokes(p, hz - u * 3, H, 420, full);
  if (m.snow > 0 && !full) snowPatches(p, hz, H, m.snow, 0.6);
  // the keeper's lodge, stone, its fireplace older than its walls
  house(p, { x: W * 0.8, base: hz + u * 4, w: u * 26, h: u * 11, d: 0.55, roof: u * 8, roofCol: [74, 60, 50], wall: [128, 124, 116], wallMat: 'stone', side: -u * 5, gable: true, wins: 2, door: 0.5, chimney: 0.78, lit: m.hearth });
  // an old linden and a birch among the graves
  broadleaf(p, W * 0.1, hz + u * 3, u * 30, 0.6, { bark: [70, 62, 54], spread: 1.1 });
  broadleaf(p, W * 0.66, hz + u * 7, u * 32, 0.52, { bark: [200, 198, 190], leaf: [170, 140, 50], spread: 0.5 });
  // a grave: a low mound, a cross of weathered wood under its little roof; some were painted blue once, most lean
  const grave = (x: number, y: number, sc: number, d: number, i: number, fresh: boolean): void => {
    put(p, oval(x, y + u * 0.8 * sc, u * 3.2 * sc, u * 1.1 * sc), { col: full ? css(SNOW, 0.96) : fresh ? 'rgb(92,70,50)' : css(mix(grassCol(m), [40, 46, 30], 0.35)), mat: 'grime', sx: u * 3 * sc, sy: u * sc, lift: 0.6, grain: 0.8 }, { d: d + 0.005, up: 1, wet: 1 });
    const paint = p.R(i + 3000), col: RGB = fresh ? [168, 146, 112] : paint < 0.3 ? mix([70, 96, 132], [96, 100, 104], p.R(i + 3010)) : mix([84, 72, 58], [112, 108, 100], p.R(i + 3020));
    cross(p, x, y + u * 0.4 * sc, u * 11 * sc * (0.85 + 0.3 * p.R(i + 3030)), d, { col, tilt: fresh ? 0 : (p.R(i + 3040) - 0.5) * 0.5, roof: fresh || p.R(i + 3050) > 0.25 });
  };
  for (let row = 0; row < 4; row++) {
    const y0 = hz + u * (1 + row * 6), sc = 0.45 + row * 0.2, d = 0.62 - row * 0.1, n = 10 - row;
    for (let i = 0; i < n; i++) {
      const k = row * 20 + i, x = W * (0.04 + ((i + 0.5 + (p.R(k + 3110) - 0.5) * 0.6) * 0.86) / n), y = y0 + (p.R(k + 3120) - 0.5) * u * 2 * sc;
      if (p.R(k + 3100) < 0.2 || (x > W * 0.74 && row < 2)) continue;
      // thorns grown up round the oldest
      if (p.R(k + 3130) < 0.35) for (let q = 0; q < 7; q++) { const a = Math.PI * (0.08 + 0.84 * p.R(k * 7 + q + 3140)), l = u * (2 + 2.5 * p.R(k + q + 3150)) * sc, by = y + u * 0.6 * sc; line(p, [x, by, x + Math.cos(a) * l * 0.6, by - Math.sin(a) * l, x + Math.cos(a) * l * 1.1, by - Math.sin(a) * l * 0.55], Math.max(1, u * 0.2 * sc), 'rgb(52,44,34)', { d: d - 0.01, sway: 0.3 }, 0.6); }
      grave(x, y, sc, d, k, false);
    }
  }
  // near the front, one row too straight and too new
  const ny = hz + u * 24;
  for (let i = 0; i < 6; i++) grave(W * (0.2 + i * 0.1), ny, 1.15, 0.14, 900 + i, true);
  // the wall along the front, a gap where the gate stands open
  const wy = H - u * 7;
  for (const [a, b] of [[-4, W * 0.42], [W * 0.56, W + 4]]) {
    const top: number[] = [a, H + 4];
    for (let x = a; x < b; x += u * 3) top.push(x, wy + (p.R(Math.round(x / u) + 3200) - 0.5) * u * 0.9);
    top.push(b, wy, b, H + 4);
    const wall = poly(...top);
    put(p, wall, { col: 'rgb(108,104,96)', mat: 'stone', sx: u * 8, sy: u * 5, lift: 0.7 }, { d: 0.03, wet: 0.6 });
    tint(p.o, wall, ramp(p.o.c, 0, wy - u, 0, H, [0, 'rgb(255,255,255)'], [1, 'rgb(120,120,120)']));
    if (m.snow > 0.3) put(p, rect(a, wy - u * 0.8, b - a, u * 1), { col: css(SNOW), lift: 0.8 }, { d: 0.03, up: 1 });
  }
  for (const gx of [W * 0.42, W * 0.56]) put(p, rect(gx - u * 1.4, wy - u * 3, u * 2.8, u * 10 + 4), { col: 'rgb(118,112,104)', mat: 'stone', sx: u * 4, sy: u * 4, lift: 0.75 }, { d: 0.03, wet: 0.6 });
  p.out.edge = hz - u * 1; p.out.figH = H * 0.24;
}
function paintFarm(p: P): void {
  const { W, H, u, hz, m } = p;
  farHills(p, 2);
  treeline(p, hz, u * 9, 0.82, { broad: 0.7, density: 0.7 });
  ground(p, hz, grassCol(m));
  for (let i = 0; i < 3; i++) broadleaf(p, W * (0.04 + i * 0.07), hz + u * (3 + i), u * 20, 0.6, { bark: [56, 46, 40], leaf: [126, 74, 44], spread: 0.75 });
  // the long white house under its deep roof, a porch of posts along the front
  const hx = W * 0.24, hb = hz + u * 8, hw = W * 0.38;
  house(p, { x: hx, base: hb, w: hw, h: u * 11, d: 0.5, roof: u * 10, roofCol: [82, 66, 52], wall: [214, 210, 200], side: u * 7, wins: 5, door: 0.42, chimney: 0.72, lit: m.hearth, frame: [70, 100, 130] });
  for (let i = 0; i <= 8; i++) line(p, [hx + (hw * i) / 8, hb, hx + (hw * i) / 8, hb - u * 9.5], Math.max(1, u * 0.6), 'rgb(92,74,56)', { d: 0.49 }, 0.7);
  put(p, rect(hx - u, hb - u * 0.8, hw + u * 2, u * 1.2), { col: 'rgb(96,80,62)', mat: 'wood', sx: u * 20, sy: u * 2, lift: 0.7 }, { d: 0.49, up: 0.8 });
  // plum trees, the hives, the well sweep
  for (let i = 0; i < 4; i++) broadleaf(p, W * (0.7 + i * 0.075), hz + u * (12 + 5 * (i % 2)), u * (17 + 4 * p.R(i)), 0.36 - i * 0.02, { bark: [52, 42, 38], leaf: [120, 72, 46], spread: 0.8 });
  for (let i = 0; i < 5; i++) { const bx = W * (0.68 + i * 0.05), by = hz + u * 26; put(p, rect(bx, by - u * 4, u * 4.5, u * 3.4), { col: 'rgb(150,136,104)', mat: 'wood', sx: u * 6, sy: u * 1.5, lift: 0.65 }, { d: 0.25, wet: 0.6 }); put(p, rect(bx - u * 0.5, by - u * 4.8, u * 5.5, u * 1), { col: 'rgb(70,60,50)', lift: 0.75 }, { d: 0.25, up: 0.7, wet: 1 }); line(p, [bx + u, by - u * 0.6, bx + u, by + u * 0.8], Math.max(1, u * 0.4), 'rgb(70,60,50)', { d: 0.25 }); line(p, [bx + u * 3.5, by - u * 0.6, bx + u * 3.5, by + u * 0.8], Math.max(1, u * 0.4), 'rgb(70,60,50)', { d: 0.25 }); if (m.snow > 0.3) put(p, rect(bx - u * 0.5, by - u * 5.3, u * 5.5, u * 0.6), { col: css(SNOW), lift: 0.8 }, { d: 0.25, up: 1 }); }
  const wx = W * 0.6, wb = hz + u * 20;
  line(p, [wx, wb, wx, wb - u * 13], Math.max(1, u * 0.9), 'rgb(84,68,52)', { d: 0.3 }, 0.7);
  line(p, [wx - u * 11, wb - u * 19, wx + u * 15, wb - u * 9], Math.max(1, u * 0.6), 'rgb(84,68,52)', { d: 0.3 }, 0.7);
  line(p, [wx - u * 10.5, wb - u * 18.6, wx - u * 10.5, wb - u * 6], Math.max(1, u * 0.3), 'rgb(60,50,40)', { d: 0.3 }, 0.6);
  put(p, rect(wx - u * 13, wb - u * 3, u * 5, u * 3), { col: 'rgb(110,106,98)', mat: 'stone', sx: u * 4, sy: u * 4, lift: 0.7 }, { d: 0.3, wet: 0.6 });
  fence(p, -4, W * 0.55, hz + u * 30, u * 5, 0.15, 0.15);
  grass(p, hz + u * 8, 120, grassCol(m));
  p.out.edge = hz + u * 1; p.out.figH = H * 0.2;
}
function paintHalt(p: P): void {
  const { W, H, u, hz, m } = p;
  // the signalman's hut back along the line
  paintLine(p, true, () => house(p, { x: W * 0.3, base: hz + u * 3, w: u * 16, h: u * 9, d: 0.62, roof: u * 6, roofCol: [64, 50, 42], wall: [120, 86, 64], wallMat: 'grime', side: u * 4, gable: true, wins: 1, door: 0.25, chimney: 0.7, lit: m.hearth }));
  // the platform of cinders and old beams beside the rails, a bench, the enamel sign
  const pf: PathFn = (g) => { g.moveTo(W * 0.64, hz + u * 2); g.lineTo(W * 0.68, hz + u * 2); g.lineTo(W + 4, hz + u * 16); g.lineTo(W + 4, H * 0.86); g.closePath(); };
  put(p, pf, { col: m.snow >= 0.85 ? css(SNOW) : 'rgb(70,64,60)', mat: 'stone', sx: u * 3, sy: u * 2, lift: 0.55 }, { d: 0.5, d1: 0.1, up: 1, wet: 1 });
  line(p, [W * 0.645, hz + u * 2.2, W + 4, H * 0.87], Math.max(1, u * 0.8), 'rgb(84,66,48)', { d: 0.3, up: 0.6 }, 0.75);
  put(p, rect(W * 0.86, hz + u * 13, u * 10, u * 1.2), { col: 'rgb(90,72,54)', mat: 'wood', sx: u * 8, sy: u * 1.2, lift: 0.7 }, { d: 0.22, up: 0.6 });
  for (const dx of [0.5, 9]) line(p, [W * 0.86 + u * dx, hz + u * 14.2, W * 0.86 + u * dx, hz + u * 17], Math.max(1, u * 0.5), 'rgb(60,50,40)', { d: 0.22 });
  for (const dx of [0, 7]) line(p, [W * 0.76 + u * dx, hz + u * 10, W * 0.76 + u * dx, hz + u * 1], Math.max(1, u * 0.45), 'rgb(50,46,42)', { d: 0.3 });
  put(p, rect(W * 0.76 - u * 1.2, hz - u * 2.2, u * 9.4, u * 3.6), { col: 'rgb(214,214,206)', lift: 0.65 }, { d: 0.3 });
  put(p, rect(W * 0.76 - u * 0.4, hz - u * 1.5, u * 7.8, u * 2.2), { col: 'rgb(40,60,110)', lift: 0.6 }, { d: 0.3 });
  // the signal: a lattice post with a lamp behind green glass, burning for nobody
  const sx = W * 0.56, sb = hz + u * 3, sh = u * 40;
  for (let i = 0; i < 14; i++) { const y = sb - (sh * i) / 14; line(p, [sx - u * 0.9, y, sx + u * 0.9, y - sh / 14], Math.max(1, u * 0.18), 'rgb(40,40,42)', { d: 0.48 }, 0.6); }
  line(p, [sx - u * 0.9, sb, sx - u * 0.9, sb - sh], Math.max(1, u * 0.3), 'rgb(40,40,42)', { d: 0.48 }, 0.65);
  line(p, [sx + u * 0.9, sb, sx + u * 0.9, sb - sh], Math.max(1, u * 0.3), 'rgb(40,40,42)', { d: 0.48 }, 0.65);
  put(p, rect(sx - u * 2, sb - sh - u * 5, u * 4, u * 5), { col: 'rgb(30,30,30)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.7 }, { d: 0.48 });
  put(p, oval(sx, sb - sh - u * 2.6, u * 1.1, u * 1.1), { col: 'rgb(90,255,140)', lift: 0.6 }, { d: 0.48, glow: 1 });
  line(p, [sx + u * 2, sb - sh - u * 1, sx + u * 9, sb - sh - u * 6], Math.max(1, u * 0.7), 'rgb(40,38,36)', { d: 0.48 }, 0.7);
  p.out.glows.push({ x: sx, y: sb - sh - u * 2.6, c: [0.25, 1, 0.5], power: m.flags.includes('signal_fixed') ? 1.1 : 0.8, d: 0.48, kind: 'lamp' });
}
/** A hillside rising across the back of the picture, firs along its brow: what a tunnel or an adit is cut into. */
function hillside(p: P, y: number, x0: number, x1: number, col: RGB, d: number): PathFn {
  const { W, H, u, m } = p;
  const pts: number[] = [-4, H + 4];
  for (let x = -4; x <= W + 4; x += u * 3) { const t = x / W, rise = x > x0 && x < x1 ? 1 : x <= x0 ? cl(1 - (x0 - x) / (W * 0.3)) : cl(1 - (x - x1) / (W * 0.3)); pts.push(x, y - u * 22 * Math.pow(rise, 0.7) - u * 3 * Math.sin(t * 9 + m.seed * 10)); }
  pts.push(W + 4, H + 4);
  const path = poly(...pts);
  put(p, path, { col: css(snowy(col, m, 0.5)), mat: 'grime', sx: u * 20, sy: u * 10, lift: 0.5, grain: 0.8 }, { d, up: 0.5, wet: 1 });
  tint(p.o, path, ramp(p.o.c, 0, y - u * 26, 0, H, [0, 'rgb(255,255,255)'], [1, 'rgb(120,120,120)']));
  return path;
}
/** A brick portal in a hillside: horseshoe arch, black inside, ferns in the mortar, the rails running in. */
function portal(p: P, cx: number, base: number, w: number, h: number, d: number, o: { stone?: boolean; icicles?: boolean } = {}): void {
  const { u, m } = p, hw = w / 2;
  const outer: PathFn = (g) => { g.moveTo(cx - hw - u * 5, base); g.lineTo(cx - hw - u * 5, base - h * 0.55); g.quadraticCurveTo(cx, base - h * 1.45, cx + hw + u * 5, base - h * 0.55); g.lineTo(cx + hw + u * 5, base); g.closePath(); };
  const inner: PathFn = (g) => { g.moveTo(cx - hw, base); g.lineTo(cx - hw, base - h * 0.55); g.quadraticCurveTo(cx, base - h * 1.25, cx + hw, base - h * 0.55); g.lineTo(cx + hw, base); g.closePath(); };
  put(p, outer, { col: o.stone ? 'rgb(104,96,88)' : 'rgb(96,60,46)', mat: 'stone', sx: u * 5, sy: u * 3, lift: 0.68 }, { d, wet: 0.6 });
  for (let i = 0; i < 18; i++) { const a = Math.PI * (i / 17); line(p, [cx - Math.cos(a) * hw, base - h * 0.55 - Math.sin(a) * h * 0.35, cx - Math.cos(a) * (hw + u * 5), base - h * 0.55 - Math.sin(a) * h * 0.45], Math.max(1, u * 0.2), 'rgb(40,30,26)', { d }, 0.4); }
  tint(p.o, outer, 'rgb(150,140,134)');
  put(p, inner, { col: 'rgb(2,2,2)', lift: 0.1 }, { d: d + 0.02 });
  put(p, rect(cx - u * 2.2, base - h * 1.02 - u * 2.6, u * 4.4, u * 3), { col: 'rgb(140,132,120)', mat: 'stone', sx: u * 3, sy: u * 3, lift: 0.8 }, { d });
  for (let i = 0; i < 6; i++) { const a = Math.PI * (0.15 + 0.7 * p.R(i + 700)), x = cx - Math.cos(a) * (hw + u * 2.5), y = base - h * 0.55 - Math.sin(a) * h * 0.42; for (let k = 0; k < 4; k++) line(p, [x, y, x + (k - 1.5) * u * 1.4, y - u * (1.5 + p.R(i + k) * 1.5)], Math.max(1, u * 0.3), css(snowy([60, 90, 50], m)), { d, sway: 0.4 }, 0.6); }
  if (o.icicles) for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, x = cx - hw + w * t, y = base - h * 0.55 - Math.sin(Math.PI * t) * h * 0.66; line(p, [x, y, x, y + u * (2 + 5 * p.R(i + 720))], Math.max(1, u * 0.45), 'rgb(200,214,224)', { d, wet: 1 }, 0.9); }
}
/** A stopped train side on: the engine at the head, carriages behind with every door open, snow on the roofs when it lies. */
function train(p: P, x0: number, base: number, sc: number, n: number, d: number, o: { lean?: number } = {}): void {
  const { u, m } = p, ch = u * 11 * sc, cw = u * 30 * sc, gap = u * 1.4 * sc;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (cw + gap), last = i === n - 1, lean = last ? (o.lean ?? 0) : 0;
    const at = (dx: number, dy: number): [number, number] => [x + dx * Math.cos(lean) - dy * Math.sin(lean), base + dx * Math.sin(lean) + dy * Math.cos(lean)];
    const q = (...pts: number[]): PathFn => { const out: number[] = []; for (let k = 0; k < pts.length; k += 2) out.push(...at(pts[k], pts[k + 1])); return poly(...out); };
    put(p, q(0, -u * 2.4 * sc, cw, -u * 2.4 * sc, cw, -ch, 0, -ch), { col: 'rgb(44,58,48)', mat: 'wood', sx: u * 30, sy: u * 6, lift: 0.6 }, { d, wet: 0.5 });
    put(p, q(-u * 0.4 * sc, -ch, cw + u * 0.4 * sc, -ch, cw - u * 1.2 * sc, -ch - u * 2 * sc, u * 1.2 * sc, -ch - u * 2 * sc), { col: 'rgb(54,52,50)', mat: 'iron', sx: u * 10, sy: u * 2, lift: 0.7 }, { d, up: 0.7, wet: 1 });
    if (m.snow > 0.2) put(p, q(u * 1.2 * sc, -ch - u * 2 * sc, cw - u * 1.2 * sc, -ch - u * 2 * sc, cw - u * 1.6 * sc, -ch - u * 2.8 * sc, u * 1.6 * sc, -ch - u * 2.8 * sc), { col: css(SNOW), lift: 0.8 }, { d, up: 1 });
    for (let k = 0; k < 8; k++) { const wx = u * (2.5 + k * 3.4) * sc; put(p, q(wx, -ch + u * 2 * sc, wx + u * 2.2 * sc, -ch + u * 2 * sc, wx + u * 2.2 * sc, -ch + u * 5 * sc, wx, -ch + u * 5 * sc), { col: 'rgb(8,10,10)', lift: 0.4 }, { d, wet: 1 }); }
    for (const dx of [u * 0.6 * sc, cw - u * 2.2 * sc]) put(p, q(dx, -u * 2.4 * sc, dx + u * 1.6 * sc, -u * 2.4 * sc, dx + u * 1.6 * sc, -ch + u * 1 * sc, dx, -ch + u * 1 * sc), { col: 'rgb(4,4,4)', lift: 0.3 }, { d });
    for (const bx of [u * 5 * sc, cw - u * 5 * sc]) for (const wx of [-1.6, 1.6]) { const [cxw, cyw] = at(bx + wx * u * sc, -u * 1 * sc); put(p, oval(cxw, cyw, u * 1.2 * sc, u * 1.2 * sc), { col: 'rgb(30,28,26)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.7 }, { d }); }
  }
  // the engine at the head, facing away up the line
  const ex = x0 - u * 26 * sc;
  put(p, rect(ex, base - u * 9 * sc, u * 18 * sc, u * 6.5 * sc, u * 3 * sc), { col: 'rgb(26,26,26)', mat: 'iron', sx: u * 8, sy: u * 4, lift: 0.75 }, { d, wet: 0.5 });
  put(p, rect(ex + u * 16 * sc, base - u * 13 * sc, u * 8 * sc, u * 11 * sc), { col: 'rgb(30,30,30)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.7 }, { d, wet: 0.5 });
  put(p, rect(ex + u * 17 * sc, base - u * 11.5 * sc, u * 2.6 * sc, u * 3 * sc), { col: 'rgb(4,4,4)', lift: 0.3 }, { d });
  put(p, rect(ex + u * 2 * sc, base - u * 13 * sc, u * 2.2 * sc, u * 4.4 * sc), { col: 'rgb(24,24,24)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.75 }, { d });
  for (let k = 0; k < 4; k++) put(p, oval(ex + u * (3 + k * 4.4) * sc, base - u * 1.8 * sc, u * 2 * sc, u * 2 * sc), { col: 'rgb(36,30,28)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.7 }, { d });
  if (m.snow > 0.2) put(p, rect(ex + u * 0.5 * sc, base - u * 9.6 * sc, u * 15 * sc, u * 0.8 * sc), { col: css(SNOW), lift: 0.8 }, { d, up: 1 });
}
/** An embankment carrying the line across the picture, a hay meadow below it. */
function embankment(p: P, top: number, d: number): void {
  const { W, u, m } = p;
  ground(p, p.hz, grassCol(m));
  const bank = poly(-4, top, W + 4, top - u * 2, W + 4, top + u * 14, -4, top + u * 16);
  put(p, bank, { col: css(m.snow >= 0.85 ? SNOW : [84, 78, 58]), mat: 'grime', sx: u * 30, sy: u * 6, lift: 0.55, grain: 0.8 }, { d: d - 0.05, up: 0.6, wet: 1 });
  tint(p.o, bank, ramp(p.o.c, 0, top, 0, top + u * 16, [0, 'rgb(255,255,255)'], [1, 'rgb(150,150,150)']));
  put(p, poly(-4, top + u * 0.4, W + 4, top - u * 1.6, W + 4, top - u * 0.2, -4, top + u * 1.8), { col: 'rgb(86,82,78)', mat: 'stone', sx: u * 4, sy: u * 1, lift: 0.55 }, { d, up: 1, wet: 1 });
  for (const dy of [-0.2, 0.6]) line(p, [-4, top + u * dy, W + 4, top + u * (dy - 2)], Math.max(1, u * 0.35), 'rgb(70,60,52)', { d, up: 0.4, wet: 1 }, 0.75);
  grass(p, top + u * 12, 160, grassCol(m));
}
function paintHeadframe(p: P): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 8, u * 8, 0.95, RIDGE, true);
  treeline(p, hz - u * 1, u * 22, 0.82, { density: 1.3, broad: 0.1 });
  hillside(p, hz + u * 2, W * 0.55, W * 1.1, [70, 74, 56], 0.7);
  ground(p, hz + u * 2, [86, 78, 62]);
  // the adit's black mouth in the hill, timbered, the rails running in
  const ax = W * 0.78, ab = hz + u * 6;
  put(p, rect(ax - u * 6, ab - u * 11, u * 12, u * 11), { col: 'rgb(3,3,3)', lift: 0.1 }, { d: 0.6 });
  for (const dx of [-6.5, 5.5]) line(p, [ax + u * dx, ab, ax + u * dx, ab - u * 11.5], Math.max(1, u * 1), 'rgb(80,66,50)', { d: 0.58 }, 0.8);
  line(p, [ax - u * 7.5, ab - u * 11.5, ax + u * 7.5, ab - u * 11.5], Math.max(1, u * 1.2), 'rgb(80,66,50)', { d: 0.58 }, 0.8);
  for (const sd of [-1, 1]) line(p, [ax + sd * u * 2.4, ab, ax + sd * u * 9, H + 4], Math.max(1, u * 0.5), 'rgb(90,58,40)', { d: 0.4, up: 0.5, wet: 1 }, 0.75);
  // the spoil heap, blueberry starting up its south side
  const sp = poly(W * 0.52, hz + u * 8, W * 0.6, hz - u * 6, W * 0.66, hz + u * 8);
  put(p, sp, { col: 'rgb(48,46,46)', mat: 'stone', sx: u * 4, sy: u * 3, lift: 0.5 }, { d: 0.62, up: 0.6, wet: 1 });
  // the winding house and the brick lamp room
  house(p, { x: W * 0.06, base: hz + u * 12, w: W * 0.2, h: u * 15, d: 0.5, roof: u * 6, roofCol: [60, 56, 54], roofMat: 'iron', wall: [116, 74, 54], wallMat: 'stone', side: u * 5, wins: 3, door: 0.78 });
  house(p, { x: W * 0.32, base: hz + u * 14, w: W * 0.12, h: u * 10, d: 0.45, roof: u * 4, roofCol: [60, 56, 54], roofMat: 'iron', wall: [124, 80, 58], wallMat: 'stone', wins: 2, door: 0.5 });
  // the tower: four legs of riveted steel, braced, and the great wheel at the top that does not turn
  const tx = W * 0.43, tb = hz + u * 4, th = u * 52, tw = u * 14;
  const col = 'rgb(46,42,40)';
  for (const sd of [-1, 1]) line(p, [tx + sd * tw / 2, tb, tx + sd * tw * 0.18, tb - th], Math.max(1, u * 0.9), col, { d: 0.5 }, 0.7);
  for (let i = 0; i < 7; i++) { const t0 = i / 7, t1 = (i + 1) / 7, w0 = tw / 2 - (tw / 2 - tw * 0.18) * t0, w1 = tw / 2 - (tw / 2 - tw * 0.18) * t1; line(p, [tx - w0, tb - th * t0, tx + w1, tb - th * t1], Math.max(1, u * 0.3), col, { d: 0.5 }, 0.6); line(p, [tx + w0, tb - th * t0, tx - w1, tb - th * t1], Math.max(1, u * 0.3), col, { d: 0.5 }, 0.6); line(p, [tx - w1, tb - th * t1, tx + w1, tb - th * t1], Math.max(1, u * 0.35), col, { d: 0.5 }, 0.6); }
  line(p, [tx + tw / 2, tb, tx + tw * 1.4, tb - th * 0.55], Math.max(1, u * 0.8), col, { d: 0.5 }, 0.7);
  const wy = tb - th - u * 4, wr = u * 6;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; line(p, [tx - Math.cos(a) * wr, wy - Math.sin(a) * wr, tx + Math.cos(a) * wr, wy + Math.sin(a) * wr], Math.max(1, u * 0.25), col, { d: 0.5 }, 0.6); }
  const ring: number[] = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push(tx + Math.cos(a) * wr, wy + Math.sin(a) * wr); }
  line(p, ring, Math.max(1, u * 0.6), col, { d: 0.5 }, 0.7);
  line(p, [tx + wr, wy, W * 0.2, hz + u * 2], Math.max(1, u * 0.2), 'rgb(30,30,30)', { d: 0.5, sway: 0.05 }, 0.5);
  for (let i = 0; i < 4; i++) fir(p, W * (0.02 + i * 0.27 + p.R(i) * 0.05), H + u * 4, u * (30 + 8 * p.R(i + 3)), 0.15);
  grass(p, hz + u * 10, 110, grassCol(m));
  p.out.edge = hz + u * 2; p.out.figH = H * 0.2;
}
function paintPortal(p: P): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 10, u * 6, 0.95, RIDGE, true);
  // the wood on top of the hill first, so the crest hides where the trunks stand
  treeline(p, hz - u * 16, u * 14, 0.7, { density: 1.2, broad: 0.15, x0: W * 0.18, x1: W * 0.82 });
  hillside(p, hz + u * 2, W * 0.2, W * 0.8, [66, 72, 52], 0.66);
  // the cutting walls either side, then the portal itself, the line going into it
  paintLineInto(p, W * 0.5, hz + u * 12);
  portal(p, W * 0.5, hz + u * 12, u * 22, u * 26, 0.5, { icicles: m.snow >= 0.75 && m.ice });
  for (const sd of [-1, 1]) { const wall = poly(W * 0.5 + sd * u * 16, hz + u * 12, W * 0.5 + sd * W * 0.6, H + 4, W * 0.5 + sd * W * 0.6, hz - u * 6, W * 0.5 + sd * u * 16, hz - u * 6); put(p, wall, { col: 'rgb(96,92,84)', mat: 'stone', sx: u * 8, sy: u * 6, lift: 0.6 }, { d: 0.4, wet: 1 }); tint(p.o, wall, ramp(p.o.c, W * 0.5 + sd * u * 16, 0, W * 0.5 + sd * W * 0.6, 0, [0, 'rgb(120,120,120)'], [1, 'rgb(220,220,220)'])); }
  p.out.edge = hz + u * 10; p.out.figH = H * 0.2;
}
/** The line on its ballast, running from the foot of the picture into a portal at (x, y). */
function paintLineInto(p: P, x: number, y: number): void {
  const { W, H, u, m } = p;
  const bal = poly(x - u * 10, y, x + u * 10, y, x + W * 0.32, H + 2, x - W * 0.32, H + 2);
  put(p, bal, { col: m.snow >= 0.85 ? css(SNOW, 0.92) : 'rgb(88,84,80)', mat: 'stone', sx: u * 4, sy: u * 2, lift: 0.5 }, { d: 0.5, d1: 0, up: 1, wet: 1 });
  for (let i = 0; i < 16; i++) { const t = Math.pow(i / 16, 1.6), yy = y + (H - y) * t, hw = u * 8 + (W * 0.24 - u * 8) * t; line(p, [x - hw, yy, x + hw, yy], Math.max(1, u * (0.3 + 1.6 * t)), 'rgb(58,46,36)', { d: 0.5 * (1 - t), up: 0.6, wet: 1 }, 0.62); }
  for (const sd of [-1, 1]) line(p, [x + sd * u * 5, y, x + sd * W * 0.16, H + 2], Math.max(1, u * 0.5), 'rgb(70,58,50)', { d: 0.45, wet: 1, up: 0.5 }, 0.8);
}
function paintFarportal(p: P): void {
  const { W, H, u, hz } = p;
  farHills(p, 2);
  treeline(p, hz + u * 0.5, u * 9, 0.85, { broad: 0.5, density: 0.8 });
  embankment(p, hz + u * 6, 0.6);
  train(p, W * 0.42, hz + u * 5.6, 0.55, 5, 0.62);
  // the tunnel you came out of, close behind you on either side: sooted brick at the edges of the picture
  for (const [x0, x1] of [[-4, W * 0.08], [W * 0.92, W + 4]]) { const wall = rect(x0, -4, x1 - x0, H + 8); put(p, wall, { col: 'rgb(50,40,36)', mat: 'stone', sx: u * 6, sy: u * 3, lift: 0.6 }, { d: 0.02 }); }
  put(p, poly(-4, -4, W + 4, -4, W + 4, u * 6, W * 0.5, u * 2, -4, u * 6), { col: 'rgb(46,38,34)', mat: 'stone', sx: u * 6, sy: u * 3, lift: 0.6 }, { d: 0.02 });
  p.out.edge = hz + u * 2; p.out.figH = H * 0.18;
}
function paintEmbankment(p: P): void {
  const { W, H, u, hz } = p;
  farHills(p, 2);
  treeline(p, hz, u * 10, 0.85, { broad: 0.5, density: 0.8 });
  const top = hz + u * 14;
  embankment(p, top, 0.45);
  train(p, W * 0.2, top - u * 0.2, 0.9, 3, 0.44);
  // the leaning telegraph pole, a carriage-length behind the last carriage now
  line(p, [W * 0.94, top + u * 1, W * 0.9, top - u * 34], Math.max(1, u * 0.8), 'rgb(56,46,36)', { d: 0.42 }, 0.7);
  line(p, [W * 0.87, top - u * 31, W * 0.94, top - u * 32], Math.max(1, u * 0.5), 'rgb(56,46,36)', { d: 0.42 }, 0.7);
  p.out.edge = top - u * 2; p.out.figH = H * 0.22;
}
function paintWashout(p: P): void {
  const { W, H, u, hz } = p;
  farHills(p, 2);
  treeline(p, hz, u * 10, 0.85, { broad: 0.5, density: 0.8 });
  const top = hz + u * 14;
  embankment(p, top, 0.45);
  // the bank washed out from under the last carriage: raw clay, and the carriage leaning out over it
  const gx = W * 0.62, gw = W * 0.26;
  const scar = poly(gx - gw * 0.5, top - u * 1, gx + gw * 0.5, top - u * 1.6, gx + gw * 0.3, H + 4, gx - gw * 0.3, H + 4);
  put(p, scar, { col: 'rgb(132,96,64)', mat: 'grime', sx: u * 10, sy: u * 20, lift: 0.45, grain: 0.9 }, { d: 0.4, up: 0.5, wet: 1 });
  for (let i = 0; i < 9; i++) line(p, [gx - gw * 0.4 + i * gw * 0.1, top, gx - gw * 0.3 + i * gw * 0.07, H], Math.max(1, u * 0.3), 'rgb(96,66,44)', { d: 0.4, wet: 1 }, 0.4);
  train(p, W * 0.04, top - u * 0.2, 0.9, 2, 0.44, { lean: 0.1 });
  p.out.edge = top - u * 2; p.out.figH = H * 0.22;
}
function paintHollow(p: P): void {
  const { W, H, u, hz } = p;
  p.out.still = true;
  // nothing grows wrong here, which is what is wrong: the grass is even, the ring of trees exact
  ground(p, hz, [70, 74, 56], { patch: false });
  const cx = W * 0.5, cy = hz + u * 16, rx = W * 0.42, ry = u * 13;
  put(p, oval(cx, cy, rx, ry), { col: 'rgb(92,98,74)', mat: 'grime', sx: u * 50, sy: u * 6, lift: 0.5, grain: 0.3 }, { d: 0.45, d1: 0.15, up: 1 });
  for (let i = 1; i <= 7; i++) { p.o.c.strokeStyle = 'rgba(40,46,36,0.22)'; p.o.c.lineWidth = Math.max(1, u * 0.25); p.o.c.beginPath(); p.o.c.ellipse(cx, cy, rx * i / 8, ry * i / 8, 0, 0, 7); p.o.c.stroke(); }
  for (let i = 0; i < 17; i++) { const a = Math.PI * (1 + i / 16), x = cx + Math.cos(a) * rx * 1.05, base = cy + Math.sin(a) * ry * 1.05; fir(p, x, base, u * 34, 0.55, { w: u * 11, same: true, col: [30, 40, 36] }); }
  p.out.edge = cy - ry; p.out.figH = H * 0.22;
}
function paintSawmill(p: P): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 6, u * 6, 0.94, RIDGE, true);
  treeline(p, hz, u * 14, 0.8, { broad: 0.2 });
  ground(p, hz, [96, 86, 64]);
  // the open shed: posts, a tin roof gone to rust, dark inside, and the great blade stopped in its log
  const sx = W * 0.14, sb = hz + u * 12, sw = W * 0.44, shh = u * 15;
  put(p, rect(sx, sb - shh, sw, shh), { col: 'rgb(16,14,12)', lift: 0.3 }, { d: 0.5 });
  const bx = sx + sw * 0.55, by = sb - u * 7;
  put(p, oval(bx, by, u * 6, u * 6), { col: 'rgb(120,118,114)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.75 }, { d: 0.49, wet: 0.5 });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; line(p, [bx + Math.cos(a) * u * 6, by + Math.sin(a) * u * 6, bx + Math.cos(a + 0.1) * u * 6.6, by + Math.sin(a + 0.1) * u * 6.6], Math.max(1, u * 0.3), 'rgb(100,98,94)', { d: 0.49 }); }
  put(p, oval(bx, by, u * 0.8, u * 0.8), { col: 'rgb(50,48,46)', lift: 0.8 }, { d: 0.49 });
  put(p, rect(sx + sw * 0.18, by + u * 0.5, sw * 0.4, u * 4), { col: 'rgb(130,100,70)', mat: 'wood', sx: u * 30, sy: u * 3, lift: 0.7 }, { d: 0.48 });
  put(p, oval(sx + sw * 0.18, by + u * 2.5, u * 1.4, u * 2), { col: 'rgb(170,134,90)', mat: 'wood', sx: u * 3, sy: u * 3, lift: 0.7 }, { d: 0.48 });
  for (let i = 0; i <= 6; i++) line(p, [sx + (sw * i) / 6, sb, sx + (sw * i) / 6, sb - shh], Math.max(1.5, u * 0.9), 'rgb(80,72,64)', { d: 0.47 }, 0.7);
  const roof = poly(sx - u * 2, sb - shh, sx + sw * 0.1, sb - shh - u * 7, sx + sw * 0.9, sb - shh - u * 7, sx + sw + u * 2, sb - shh);
  put(p, roof, { col: 'rgb(118,74,46)', mat: 'iron', sx: u * 1.4, sy: u * 20, lift: 0.6 }, { d: 0.47, up: 0.6, wet: 1 });
  if (m.snow > 0.2) put(p, poly(sx + sw * 0.05, sb - shh - u * 2, sx + sw * 0.1, sb - shh - u * 7.2, sx + sw * 0.9, sb - shh - u * 7.2, sx + sw * 0.95, sb - shh - u * 2), { col: css(SNOW), lift: 0.75 }, { d: 0.47, up: 0.9 });
  put(p, rect(sx + sw * 0.8, sb - shh - u * 26, u * 2.2, u * 22), { col: 'rgb(70,58,50)', mat: 'iron', sx: u * 2, sy: u * 10, lift: 0.7 }, { d: 0.46 });
  logs(p, W * 0.64, hz + u * 18, u * 2.2, 4, 0.32);
  house(p, { x: W * 0.84, base: hz + u * 6, w: u * 18, h: u * 9, d: 0.58, roof: u * 7, roofCol: [70, 58, 48], wall: [118, 98, 74], wallMat: 'wood', side: -u * 4, gable: true, wins: 2, door: 0.5, chimney: 0.3, lit: m.hearth });
  for (let i = 0; i < 6; i++) { const t = Math.pow(p.R(i + 50), 0.6), x = W * p.R(i + 60), y = hz + u * 20 + (H - hz - u * 20) * t, r = u * (1.2 + 2.6 * t); put(p, rect(x - r, y - r * 0.9, r * 2, r * 0.9), { col: 'rgb(84,66,50)', mat: 'wood', sx: r, sy: r * 4, rot: 1.57, lift: 0.6 }, { d: 0.3 * (1 - t) }); put(p, oval(x, y - r * 0.9, r, r * 0.32), { col: m.snow > 0.3 ? css(SNOW) : 'rgb(168,138,98)', mat: 'wood', sx: r, sy: r, lift: 0.75 }, { d: 0.3 * (1 - t), up: 1 }); }
  grass(p, hz + u * 14, 70, grassCol(m));
  p.out.edge = hz + u * 1; p.out.figH = H * 0.22;
}
function paintShrine(p: P): void {
  const { W, H, u, hz, m } = p;
  treeline(p, hz + u, u * 30, 0.75, { density: 1.3, broad: 0.35 });
  ground(p, hz, floorCol(m));
  for (let i = 0; i < 5; i++) { const x = W * (0.05 + i * 0.22 + (p.R(i) - 0.5) * 0.05); if (i === 2) continue; (i % 2 ? fir : broadleaf)(p, x, hz + u * (3 + 2 * p.R(i + 5)), u * (50 + 10 * p.R(i + 9)), 0.55); }
  // the keeper's cell, dug into the clay bank: an oak door, a turf roof, a pipe that smokes when its fire is lit
  const bank: PathFn = (g) => { g.moveTo(-4, hz + u * 3); g.quadraticCurveTo(W * 0.14, hz - u * 10, W * 0.3, hz + u * 8); g.lineTo(-4, hz + u * 14); g.closePath(); };
  put(p, bank, { col: m.snow >= 0.85 ? css(SNOW) : 'rgb(96,74,52)', mat: 'grime', sx: u * 10, sy: u * 6, lift: 0.6 }, { d: 0.45, up: 0.5, wet: 1 });
  put(p, rect(W * 0.1, hz - u * 1, u * 6, u * 8.5, u), { col: 'rgb(62,46,32)', mat: 'wood', sx: u * 2, sy: u * 12, rot: 1.57, lift: 0.55 }, { d: 0.44 });
  if (m.hearth) put(p, rect(W * 0.1 + u * 0.6, hz - u * 0.2, u * 1.2, u * 7), { col: 'rgb(240,150,70)', lift: 0.5 }, { d: 0.44, glow: 0.9 });
  line(p, [W * 0.17, hz - u * 5, W * 0.17, hz - u * 10], Math.max(1, u * 0.8), 'rgb(50,46,42)', { d: 0.44 }, 0.7);
  if (m.hearth) { p.out.smoke.push({ x: W * 0.17, y: hz - u * 10, d: 0.44, k: 0.7 }); p.out.glows.push({ x: W * 0.1 + u * 1.2, y: hz + u * 3, c: [1, 0.55, 0.25], power: 0.7, d: 0.44, kind: 'hearth' }); }
  // the nine posts in their ring, and the roofed cross, carved, older than the church
  const cx = W * 0.55, cy = hz + u * 14, rx = W * 0.2, ry = u * 6;
  const posts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3; return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }; }).sort((a, b) => a.y - b.y);
  const post = (q: { x: number; y: number }): void => { const t = (q.y - (cy - ry)) / (ry * 2), h = u * (7 + 3 * t); put(p, rect(q.x - u * 0.8, q.y - h, u * 1.6, h), { col: 'rgb(78,64,50)', mat: 'wood', sx: u * 2, sy: u * 8, rot: 1.57, lift: 0.7 }, { d: 0.42 - t * 0.12 }); if (m.snow > 0.3) put(p, rect(q.x - u * 0.8, q.y - h - u * 0.5, u * 1.6, u * 0.6), { col: css(SNOW), lift: 0.8 }, { d: 0.4, up: 1 }); };
  posts.filter((q) => q.y < cy).forEach(post);
  cross(p, cx, cy, u * 34, 0.38, { col: [84, 66, 50], carved: true });
  posts.filter((q) => q.y >= cy).forEach(post);
  litter(p, hz + u * 6, 120);
  grass(p, hz + u * 10, 50, [70, 84, 50]);
  p.out.edge = hz + u * 2; p.out.figH = H * 0.26;
}
function paintStation(p: P): void {
  const { W, H, u, hz, m } = p;
  treeline(p, hz, u * 24, 0.8, { density: 1.3, broad: 0.15 });
  ground(p, hz, [90, 90, 84]);
  // flat grey concrete, flat roofs: the main block and the generator hall
  house(p, { x: W * 0.12, base: hz + u * 6, w: W * 0.24, h: u * 10, d: 0.6, roof: u * 0.6, roofCol: [100, 100, 98], roofMat: 'stone', wall: [128, 128, 124], wallMat: 'stone', side: u * 6, wins: 6, door: 0.7, open: true });
  house(p, { x: W * 0.62, base: hz + u * 5, w: W * 0.16, h: u * 8, d: 0.62, roof: u * 0.6, roofCol: [96, 96, 94], roofMat: 'stone', wall: [120, 120, 116], wallMat: 'stone', side: -u * 5, wins: 0, door: 0.3 });
  // the mast field, every head the same way
  const turned = m.flags.includes('played_reel');
  for (let i = 0; i < 9; i++) {
    const x = W * (0.42 + (i % 3) * 0.055 + (i > 2 ? 0.02 : 0) + (i > 5 ? 0.04 : 0)), base = hz + u * (3 + Math.floor(i / 3) * 3), h = u * (34 - Math.floor(i / 3) * 3);
    line(p, [x, base, x, base - h], Math.max(1, u * 0.35), 'rgb(60,62,64)', { d: 0.55 }, 0.65);
    put(p, oval(x + (turned ? -u * 0.8 : u * 0.8), base - h, u * 1.6, u * 1), { col: 'rgb(130,132,132)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.75 }, { d: 0.55 });
    wire(p, [x, base - h * 0.8, x - u * 6, base + u * 0.5], 0.56, u * 0.3); wire(p, [x, base - h * 0.8, x + u * 6, base + u * 0.5], 0.56, u * 0.3);
  }
  // the hole at the centre, fenced
  const hx = W * 0.5, hy = hz + u * 18;
  put(p, oval(hx, hy, u * 14, u * 3), { col: 'rgb(4,4,5)', lift: 0.1 }, { d: 0.35, up: 1 });
  for (let i = 0; i < 14; i++) { const a = Math.PI * (i / 13), x = hx - Math.cos(a) * u * 16, y = hy - Math.sin(a) * u * 3.4; line(p, [x, y + u * 0.5, x, y - u * 4], Math.max(1, u * 0.3), 'rgb(70,70,72)', { d: 0.34 }, 0.6); }
  line(p, [hx - u * 16, hy - u * 3.5, hx, hy - u * 7, hx + u * 16, hy - u * 3.5], Math.max(1, u * 0.18), 'rgb(80,80,82)', { d: 0.34 }, 0.5);
  // the mesh fence along the front, wire on top, and the one red lamp by the gate's card slot
  const fy = H * 0.8;
  for (let i = 0; i <= 24; i++) { const x = (W * i) / 24; line(p, [x, fy, x, fy - u * 16], Math.max(1, u * 0.45), 'rgb(66,66,68)', { d: 0.08 }, 0.65); }
  p.o.c.strokeStyle = 'rgba(70,70,72,0.5)'; p.o.c.lineWidth = Math.max(1, u * 0.12);
  for (let k = -24; k < 48; k++) { p.o.c.beginPath(); p.o.c.moveTo(k * u * 2.2, fy); p.o.c.lineTo(k * u * 2.2 + u * 16, fy - u * 16); p.o.c.moveTo(k * u * 2.2, fy - u * 16); p.o.c.lineTo(k * u * 2.2 + u * 16, fy); p.o.c.stroke(); }
  for (let k = 0; k < 3; k++) line(p, [0, fy - u * (16.5 + k), W, fy - u * (16.5 + k)], Math.max(1, u * 0.12), 'rgb(56,56,58)', { d: 0.08 }, 0.5);
  put(p, rect(W * 0.71, fy - u * 9, u * 2.4, u * 3.2), { col: 'rgb(60,60,60)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.7 }, { d: 0.07 });
  put(p, oval(W * 0.71 + u * 1.2, fy - u * 8.1, u * 0.45, u * 0.45), { col: 'rgb(255,60,40)', lift: 0.6 }, { d: 0.07, glow: 1 });
  p.out.glows.push({ x: W * 0.71 + u * 1.2, y: fy - u * 8.1, c: [1, 0.16, 0.1], power: 0.35, d: 0.07, kind: 'lamp' });
  p.out.still = turned;
  p.out.edge = hz + u * 1; p.out.figH = H * 0.22;
}
function paintTower(p: P): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 5, u * 6, 0.95, RIDGE, true);
  // the tower stands among firs and rises clear of them: four tarred legs, braced, a cabin of windows on top
  const tx = W * 0.6, tb = hz + u * 4, th = u * 70, top = tb - th, lw = u * 10;
  const leg = (s: number): number[] => [tx + s * lw, tb, tx + s * lw * 0.42, top];
  for (const s of [-1, 1]) line(p, leg(s), Math.max(1.5, u * 0.9), 'rgb(26,22,20)', { d: 0.62 }, 0.7);
  for (let i = 0; i < 7; i++) { const a = i / 7, b2 = (i + 1) / 7, wa = lw * (1 - a * 0.58), wb = lw * (1 - b2 * 0.58), ya = tb - th * a, yb = tb - th * b2; line(p, [tx - wa, ya, tx + wb, yb], Math.max(1, u * 0.35), 'rgb(30,26,22)', { d: 0.62 }, 0.6); line(p, [tx + wa, ya, tx - wb, yb], Math.max(1, u * 0.35), 'rgb(30,26,22)', { d: 0.62 }, 0.6); line(p, [tx - wb, yb, tx + wb, yb], Math.max(1, u * 0.3), 'rgb(30,26,22)', { d: 0.62 }, 0.6); }
  house(p, { x: tx - u * 6.5, base: top + u * 1, w: u * 13, h: u * 8, d: 0.61, roof: u * 5, roofCol: [60, 50, 44], wall: [98, 80, 62], wallMat: 'wood', gable: true, wins: 3, frame: [50, 40, 32] });
  put(p, rect(tx - u * 8, top + u * 0.4, u * 16, u * 0.8), { col: 'rgb(60,50,42)', lift: 0.7 }, { d: 0.61, up: 0.6 });
  treeline(p, hz + u * 1, u * 22, 0.58, { density: 1.3, broad: 0.15 });
  ground(p, hz, floorCol(m));
  house(p, { x: tx - u * 22, base: hz + u * 9, w: u * 17, h: u * 9, d: 0.5, roof: u * 7, roofCol: [64, 52, 44], wall: [104, 84, 62], wallMat: 'wood', side: u * 4, gable: true, wins: 1, door: 0.3, chimney: 0.75, lit: m.hearth });
  for (let i = 0; i < 6; i++) { const x = W * (0.06 + i * 0.17 + (p.R(i) - 0.5) * 0.05); if (Math.abs(x - tx) < W * 0.1) continue; fir(p, x, hz + u * (6 + 4 * p.R(i + 3)), u * (44 + 12 * p.R(i + 7)), 0.42); }
  grass(p, hz + u * 12, 60, grassCol(m));
  litter(p, hz + u * 10, 80);
  p.out.edge = hz + u * 2; p.out.figH = H * 0.24; p.out.ridgeY = hz - u * 10;
}
function paintVillage(p: P): void {
  const { W, H, u, hz, m } = p;
  farHills(p, 2);
  treeline(p, hz - u * 1, u * 10, 0.8, { broad: 0.6, density: 0.8 });
  ground(p, hz, grassCol(m));
  // the church on its rise, white, with the tin-capped steeple; the priest's house beside it
  const cx = W * 0.56, cb = hz + u * 2;
  house(p, { x: cx, base: cb, w: u * 22, h: u * 14, d: 0.6, roof: u * 9, roofCol: [86, 90, 96], roofMat: 'iron', wall: [212, 208, 198], side: u * 9, gable: true, wins: 2, frame: [80, 70, 60] });
  put(p, rect(cx + u * 6, cb - u * 36, u * 10, u * 22), { col: 'rgb(208,204,194)', mat: 'grime', sx: u * 10, sy: u * 10, lift: 0.55 }, { d: 0.59 });
  put(p, poly(cx + u * 5, cb - u * 36, cx + u * 11, cb - u * 48, cx + u * 17, cb - u * 36), { col: 'rgb(110,116,122)', mat: 'iron', sx: u * 1.2, sy: u * 12, lift: 0.7 }, { d: 0.59, up: 0.5, wet: 1 });
  line(p, [cx + u * 11, cb - u * 48, cx + u * 11, cb - u * 53], Math.max(1, u * 0.4), 'rgb(60,60,60)', { d: 0.59 }); line(p, [cx + u * 9.5, cb - u * 51.5, cx + u * 12.5, cb - u * 51.5], Math.max(1, u * 0.35), 'rgb(60,60,60)', { d: 0.59 });
  put(p, rect(cx + u * 9.4, cb - u * 31, u * 3.2, u * 5, u * 1.6), { col: 'rgb(20,20,22)', lift: 0.4 }, { d: 0.59 });
  house(p, { x: cx + u * 34, base: cb + u * 3, w: u * 16, h: u * 8, d: 0.56, roof: u * 7, roofCol: [80, 66, 52], wall: [206, 202, 192], side: u * 4, gable: true, wins: 2, chimney: 0.7, lit: m.hearth });
  // the street: houses with high roofs, tables laid inside for nobody
  for (let i = 0; i < 5; i++) {
    const x = W * (0.02 + i * 0.1), base = hz + u * (9 + (i % 2) * 2), w = u * (14 + 4 * p.R(i)), h = u * (8 + 2 * p.R(i + 3));
    house(p, { x, base, w, h, d: 0.45 - i * 0.01, roof: u * (8 + 4 * p.R(i + 6)), roofCol: p.R(i + 9) > 0.5 ? [86, 70, 54] : [96, 100, 104], roofMat: p.R(i + 9) > 0.5 ? 'wood' : 'iron', wall: [210 - 14 * p.R(i + 1), 206 - 10 * p.R(i + 2), 194], side: u * 4, gable: true, wins: 2, door: 0.8, frame: [80, 104, 130] });
    fence(p, x - u * 2, x + w + u * 4, base + u * 4, u * 3.5, 0.42, 0.25);
  }
  cross(p, W * 0.84, hz + u * 22, u * 22, 0.25, { col: [96, 110, 132], carved: true });
  for (let i = 0; i < 3; i++) broadleaf(p, W * (0.9 + i * 0.04), hz + u * (10 + i * 3), u * (20 + 4 * i), 0.4, { bark: [52, 42, 38], leaf: [120, 72, 46], spread: 0.8 });
  trail(p, W * 0.62, W * 0.5, W * 0.48, hz + u * 8, [104, 90, 70], -W * 0.1);
  grass(p, hz + u * 14, 80, grassCol(m));
  p.out.edge = hz + u * 2; p.out.figH = H * 0.2;
}
function paintWeir(p: P): void {
  const { W, H, u, hz, m } = p;
  ridge(p, hz - u * 7, u * 7, 0.94, RIDGE, true);
  treeline(p, hz - u * 1, u * 14, 0.82, { broad: 0.5 });
  ground(p, hz, grassCol(m));
  // the mill with its wheel stopped mid-turn, and the whitewashed mill house
  house(p, { x: W * 0.1, base: hz + u * 6, w: u * 30, h: u * 13, d: 0.6, roof: u * 9, roofCol: [70, 58, 48], wall: [108, 88, 66], wallMat: 'wood', side: u * 6, gable: true, wins: 2, door: 0.3 });
  const wx = W * 0.1 + u * 38, wy = hz + u * 1, wr = u * 9;
  put(p, oval(wx, wy, wr, wr), { col: 'rgb(16,14,12)', lift: 0.3 }, { d: 0.58 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.2; line(p, [wx, wy, wx + Math.cos(a) * wr, wy + Math.sin(a) * wr], Math.max(1, u * 0.5), 'rgb(80,64,48)', { d: 0.57 }, 0.7); line(p, [wx + Math.cos(a) * wr * 0.8, wy + Math.sin(a) * wr * 0.8, wx + Math.cos(a + 0.12) * wr, wy + Math.sin(a + 0.12) * wr], Math.max(1, u * 1.3), 'rgb(70,56,42)', { d: 0.57 }, 0.7); }
  p.o.c.strokeStyle = 'rgb(76,60,46)'; p.o.c.lineWidth = Math.max(1, u * 0.8); p.o.c.beginPath(); p.o.c.arc(wx, wy, wr, 0, 7); p.o.c.stroke();
  house(p, { x: W * 0.68, base: hz + u * 5, w: u * 24, h: u * 10, d: 0.6, roof: u * 8, roofCol: [82, 66, 52], wall: [212, 208, 198], side: -u * 5, gable: true, wins: 2, door: 0.5, chimney: 0.7, lit: m.hearth, open: !m.hearth });
  // the dam across the stream, the water coming over it in one smooth fold, the pool below
  const dy = hz + u * 10;
  put(p, rect(-4, dy - u * 4, W + 8, u * 4), { col: 'rgb(104,100,92)', mat: 'stone', sx: u * 8, sy: u * 4, lift: 0.7 }, { d: 0.5, up: 0.4, wet: 1 });
  const frozen = m.ice;
  const sheet = rect(W * 0.3, dy - u * 4.4, W * 0.42, u * 5);
  put(p, sheet, { col: frozen ? 'rgb(200,214,222)' : m.flood ? 'rgb(150,124,90)' : 'rgb(70,104,92)', mat: 'grime', sx: u * 1.5, sy: u * 12, lift: 0.5, grain: 0.6 }, { d: 0.49, wet: 1 });
  if (!frozen) {
    tint(p.o, sheet, ramp(p.o.c, 0, dy - u * 4.4, 0, dy + u * 0.6, [0, 'rgba(40,70,60,0.5)'], [0.5, 'rgba(120,150,140,0.2)'], [1, 'rgba(235,240,236,0.95)']), 'source-over');
    put(p, (g) => { for (let i = 0; i < 26; i++) { const fx = W * (0.29 + i * 0.017), r = u * (0.8 + 1.4 * p.R(i + 600)); g.moveTo(fx + r, dy + u * 0.4); g.ellipse(fx, dy + u * 0.4, r, r * 0.55, 0, 0, Math.PI * 2); } }, { col: m.flood ? 'rgb(190,170,140)' : 'rgb(226,232,230)', mat: 'grime', sx: u * 2, sy: u * 2, lift: 0.7, grain: 0.4 }, { d: 0.48, sway: 0.25, up: 0.6 });
  }
  const pool: PathFn = (g) => { g.moveTo(-4, dy); g.lineTo(W + 4, dy); g.lineTo(W + 4, H * 0.82); g.quadraticCurveTo(W * 0.5, H * 0.92, -4, H * 0.86); g.closePath(); };
  put(p, pool, { col: frozen ? 'rgb(170,184,194)' : m.flood ? 'rgb(84,66,46)' : 'rgb(30,52,44)', mat: 'grime', sx: u * 30, sy: u * 3, lift: 0.45, grain: frozen ? 0.6 : 0.3 }, { d: 0.48, d1: 0.08, water: frozen ? 0.3 : 1, up: 1 });
  if (!frozen && !m.flood) put(p, rect(W * 0.28, dy, W * 0.46, u * 2), { col: 'rgb(170,190,184)', mat: 'grime', sx: u * 4, sy: u, lift: 0.5 }, { d: 0.48, water: 0.4 });
  const bank: PathFn = (g) => { g.moveTo(-4, H * 0.86); g.quadraticCurveTo(W * 0.5, H * 0.92, W + 4, H * 0.82); g.lineTo(W + 4, H + 4); g.lineTo(-4, H + 4); g.closePath(); };
  put(p, bank, { col: css(m.snow >= 0.85 ? SNOW : [70, 64, 50]), mat: 'grime', sx: u * 30, sy: u * 6, lift: 0.5 }, { d: 0.06, d1: 0, up: 1, wet: 1 });
  broadleaf(p, W * 0.04, H * 0.9, u * 42, 0.08, { bark: [60, 56, 52], leaf: [90, 96, 52], leaves: Math.min(m.leaves, 0.7), lean: 0.15 });
  broadleaf(p, W * 0.95, H * 0.88, u * 38, 0.08, { bark: [60, 56, 52], leaf: [90, 96, 52], leaves: Math.min(m.leaves, 0.7), lean: -0.2 });
  for (let i = 0; i < 4; i++) stone(p, W * (0.3 + i * 0.12), H * (0.88 + 0.03 * p.R(i)), u * (1.6 + p.R(i + 4)), 0.05);
  p.out.waterY = dy; p.out.edge = hz; p.out.figH = H * 0.2;
}

/** The yard, from inside, through the window: the forest across the clearing and whatever has been built out here. */
function paintYard(p: P): void {
  const { W, H, u, m } = p, y = m.yard!, has = (id: string): boolean => y.ups.includes(id), mk = new Set(y.marks);
  p.hz = H * 0.5; const hz = p.hz;
  ridge(p, hz - u * 8, u * 6, 0.95, RIDGE, true);
  treeline(p, hz + u * 1, u * 26, 0.8, { density: 1.2, broad: 0.25 });
  ground(p, hz, grassCol(m));
  if (has('thorn_fence')) {
    put(p, (g) => { for (let i = 0; i < 22; i++) { const x = (W * i) / 21, r = u * (2.4 + 1.6 * p.R(i + 20)); g.moveTo(x + r, hz + u * 3); g.ellipse(x, hz + u * 3, r, r * 0.7, 0, 0, 7); } }, { col: 'rgb(40,34,30)', mat: 'grime', sx: u * 2, sy: u * 2, lift: 0.6, grain: 0.9 }, { d: 0.66, sway: 0.2 });
    for (let i = 0; i < 40; i++) { const x = p.R(i + 60) * W, yy = hz + u * (1 + 3 * p.R(i + 70)); line(p, [x, yy, x + (p.R(i + 80) - 0.5) * u * 5, yy - u * (1 + 2 * p.R(i + 90))], 1, 'rgb(30,26,22)', { d: 0.66, sway: 0.3 }, 0.5); }
  }
  if (has('bell_wire')) {
    const yy = hz + u * 5;
    wire(p, [-2, yy, W * 0.35, yy + u * 0.6, W * 0.7, yy, W + 2, yy + u * 0.5], 0.6, u * 0.8);
    for (let i = 0; i < 6; i++) { const x = W * (0.1 + i * 0.16); put(p, rect(x - u * 0.6, yy + u * 0.8, u * 1.2, u * 1.5), { col: 'rgb(150,150,146)', mat: 'iron', sx: u, sy: u, lift: 0.8 }, { d: 0.6, sway: 0.4, wet: 1 }); }
  }
  // the woodshed, its roof holed until it is mended with bark
  const sx = W * 0.02, sb = hz + u * 14, sw = W * 0.34, sh = u * 13;
  put(p, rect(sx, sb - sh, sw, sh), { col: 'rgb(16,13,11)', lift: 0.3 }, { d: 0.45 });
  for (let i = 0; i <= 3; i++) line(p, [sx + (sw * i) / 3, sb, sx + (sw * i) / 3, sb - sh], Math.max(1.5, u * 1.1), 'rgb(82,66,50)', { d: 0.44 }, 0.7);
  const sr = poly(sx - u * 2, sb - sh + u, sx + sw + u * 2, sb - sh - u * 3, sx + sw + u * 2, sb - sh - u * 1, sx - u * 2, sb - sh + u * 3);
  put(p, sr, { col: has('woodshed_roof') ? 'rgb(92,70,50)' : 'rgb(70,60,50)', mat: 'wood', sx: u * 3, sy: u * 1.4, lift: 0.65 }, { d: 0.44, up: 0.6, wet: 1 });
  if (!has('woodshed_roof')) for (let i = 0; i < 3; i++) { const hx = sx + sw * (0.25 + i * 0.25); put(p, poly(hx - u * 2, sb - sh + u * 0.5 - i * u, hx + u * 2.5, sb - sh - u * 0.6 - i * u, hx + u * 1.5, sb - sh + u * 1.6 - i * u, hx - u * 1.6, sb - sh + u * 2 - i * u), { col: 'rgb(10,9,8)', lift: 0.3 }, { d: 0.44 }); }
  if (m.snow > 0.2) put(p, poly(sx - u * 2, sb - sh + u * 0.6, sx + sw + u * 2, sb - sh - u * 3.4, sx + sw + u * 2, sb - sh - u * 2.6, sx - u * 2, sb - sh + u * 1.4), { col: css(SNOW), lift: 0.75 }, { d: 0.44, up: 1 });
  if (y.well) {
    const wx = W * 0.72, wb = hz + u * 12;
    put(p, rect(wx - u * 5, wb - u * 5, u * 10, u * 5), { col: 'rgb(108,104,96)', mat: 'stone', sx: u * 4, sy: u * 3, lift: 0.7 }, { d: 0.4, wet: 0.6 });
    put(p, oval(wx, wb - u * 5, u * 5, u * 1), { col: 'rgb(12,12,12)', lift: 0.2 }, { d: 0.4 });
    if (has('well_windlass')) {
      for (const dx of [-4.2, 4.2]) line(p, [wx + u * dx, wb - u * 5, wx + u * dx, wb - u * 13], Math.max(1, u * 0.7), 'rgb(84,66,50)', { d: 0.39 }, 0.7);
      line(p, [wx - u * 4.2, wb - u * 10, wx + u * 5.5, wb - u * 10], Math.max(1, u * 0.9), 'rgb(92,74,56)', { d: 0.39 }, 0.75);
      line(p, [wx, wb - u * 10, wx, wb - u * 7], Math.max(1, u * 0.2), 'rgb(150,130,100)', { d: 0.39 }, 0.5);
      put(p, rect(wx - u * 1, wb - u * 7.4, u * 2, u * 2), { col: 'rgb(90,80,70)', mat: 'wood', sx: u, sy: u * 2, lift: 0.7 }, { d: 0.39 });
      put(p, poly(wx - u * 6, wb - u * 13, wx, wb - u * 17, wx + u * 6, wb - u * 13), { col: 'rgb(78,62,48)', mat: 'wood', sx: u * 3, sy: u, lift: 0.7 }, { d: 0.39, up: 0.6, wet: 1 });
    } else line(p, [wx + u * 4, wb - u * 5, wx + u * 4.6, wb - u * 9], Math.max(1, u * 0.6), 'rgb(70,58,46)', { d: 0.39 }, 0.6);
    if (m.snow > 0.2) put(p, rect(wx - u * 5, wb - u * 5.6, u * 10, u * 0.7), { col: css(SNOW), lift: 0.8 }, { d: 0.4, up: 1 });
  }
  if (has('smokehouse')) house(p, { x: W * 0.84, base: hz + u * 9, w: u * 9, h: u * 13, d: 0.5, roof: u * 4, roofCol: [96, 92, 90], roofMat: 'iron', wall: [92, 74, 56], wallMat: 'wood', gable: true, wins: 0, door: 0.5 });
  if (has('garden_beds')) for (let i = 0; i < 3; i++) {
    const gy = hz + u * (20 + i * 5), gx = W * (0.08 + i * 0.03), gw = W * (0.36 - i * 0.02);
    put(p, rect(gx, gy, gw, u * 3), { col: m.snow >= 0.85 ? css(SNOW) : 'rgb(40,32,26)', mat: 'grime', sx: u * 8, sy: u * 2, lift: 0.55 }, { d: 0.3 - i * 0.04, up: 1, wet: 1 });
    line(p, [gx, gy + u * 3, gx + gw, gy + u * 3], Math.max(1, u * 0.6), 'rgb(92,74,56)', { d: 0.3 - i * 0.04 }, 0.7);
    if (has('cold_frame') && i === 1) { put(p, rect(gx + gw * 0.55, gy - u * 2.4, gw * 0.4, u * 3), { col: 'rgb(150,170,170)', lift: 0.6 }, { d: 0.26, water: 0.35, wet: 1 }); line(p, [gx + gw * 0.55, gy - u * 2.4, gx + gw * 0.95, gy - u * 2.4], Math.max(1, u * 0.4), 'rgb(90,74,58)', { d: 0.26 }); }
  }
  if (has('chopping_block')) { const bx = W * 0.5, by = hz + u * 26; put(p, rect(bx - u * 3.4, by - u * 4.5, u * 6.8, u * 4.5), { col: 'rgb(100,80,58)', mat: 'wood', sx: u * 3, sy: u * 8, rot: 1.57, lift: 0.7 }, { d: 0.22 }); put(p, oval(bx, by - u * 4.5, u * 3.4, u * 1), { col: m.snow > 0.3 ? css(SNOW) : 'rgb(170,140,100)', mat: 'wood', sx: u * 3, sy: u * 3, lift: 0.8 }, { d: 0.22, up: 1, wet: 1 }); }
  grass(p, hz + u * 8, 60, grassCol(m));
  // close by: the open shutters at the edges, a line under the eaves, the outer sill with whatever is on it
  if (has('shutters') || has('storm_shutters')) for (const [x0, x1] of [[0, W * 0.07], [W * 0.93, W]]) {
    put(p, rect(x0, -2, x1 - x0, H + 4), { col: 'rgb(70,54,40)', mat: 'wood', sx: u * 3, sy: u * 30, rot: 1.57, lift: 0.6 }, { d: 0.01 });
    if (has('storm_shutters')) line(p, [x0 + u * 0.5, H * 0.2, x1 - u * 0.5, H * 0.75], Math.max(1, u * 1.2), 'rgb(84,66,50)', { d: 0.01 }, 0.8);
  }
  if (has('drying_line')) line(p, [-2, H * 0.08, W * 0.5, H * 0.14, W + 2, H * 0.07], Math.max(1, u * 0.3), 'rgb(120,104,80)', { d: 0.02, sway: 0.5 }, 0.5);
  const sill = H * 0.9;
  put(p, rect(-2, sill, W + 4, H - sill + 2), { col: 'rgb(88,68,48)', mat: 'wood', sx: u * 30, sy: u * 3, lift: 0.7 }, { d: 0, up: 0.8, wet: 1 });
  if (m.snow > 0.2) put(p, rect(-2, sill - u * 0.8, W + 4, u * 1.6), { col: css(SNOW), mat: 'grime', sx: u * 6, sy: u * 2, lift: 0.75, grain: 0.3 }, { d: 0, up: 1 });
  if (mk.has('sill_smudges')) for (let i = 0; i < 4; i++) put(p, oval(W * (0.36 + i * 0.05), sill + u * 1.6 + (i === 0 || i === 3 ? u * 0.5 : 0), u * 0.6, u * 1.6, 0.15), { col: 'rgb(36,30,26)', lift: 0.6 }, { d: 0, up: 0.8 });
  if (has('salt_dish')) { const dx = W * 0.72; put(p, rect(dx - u * 2.4, sill - u * 2.6, u * 4.8, u * 2.8, u * 0.8), { col: 'rgb(170,166,156)', lift: 0.7 }, { d: 0, wet: 0.4 }); put(p, oval(dx, sill - u * 2.6, u * 2.3, u * 0.9), { col: 'rgb(236,234,228)', mat: 'grime', sx: u * 2, sy: u * 2, lift: 0.8, grain: 0.3 }, { d: 0, up: 1 }); }
  p.out.edge = hz + u * 2; p.out.figH = H * 0.16; p.out.ridgeY = hz - u * 10;
}

const PAINT: Record<string, (p: P) => void> = {
  forest: (p) => paintForest(p, false), deepforest: (p) => paintForest(p, true), clearing: paintClearing, stream: paintStream,
  line: (p) => paintLine(p, false), road: paintRoad, ridge: paintRidge,
  blind: paintBlind, cemetery: paintCemetery, farm: paintFarm, halt: paintHalt, hollow: paintHollow, sawmill: paintSawmill,
  shrine: paintShrine, station: paintStation, tower: paintTower, village: paintVillage, weir: paintWeir, yard: paintYard,
  headframe: paintHeadframe, portal: paintPortal, farportal: paintFarportal, embankment: paintEmbankment, washout: paintWashout,
};

/** Paint the scene for this model onto `o`. Done only when its signature changes. */
export function paintOut(o: OSurf, m: OutModel): OutPainted {
  const W = o.w, H = o.h, u = H / 100;
  for (const g of [o.c, o.s, o.x]) g.clearRect(0, 0, W, H);
  o.r.fillStyle = gray(0.5); o.r.fillRect(0, 0, W, H);
  const out: OutPainted = { horizon: H * 0.6, waterY: 0, glows: [], smoke: [], edge: H * 0.62, figH: H * 0.24, ridgeY: H * 0.48, still: false };
  const p: P = { o, W, H, u, hz: H * 0.6, m, out, R: (i) => hash(i * 1.37 + m.seed * 91.7 + 0.5) };
  (PAINT[m.view] ?? PAINT.forest)(p);
  out.horizon = p.hz;
  return out;
}

// ------------------------------------------------------------------ the cue layer
/** A figure at the treeline, the pale stag: painted when the cue begins, faded in and out by the light pass. */
export function paintFx(cv: HTMLCanvasElement, pt: OutPainted, list: { id: string; seed: number }[]): void {
  const g = cv.getContext('2d')!, w = cv.width, h = cv.height;
  g.clearRect(0, 0, w, h);
  for (const c of list) {
    const fh = pt.figH, y = pt.edge;
    if (c.id === 'figure') {
      // too tall, too still, and the shoulders too narrow for the height
      const x = w * (0.25 + c.seed * 0.5);
      g.fillStyle = 'rgb(6,7,7)';
      g.beginPath(); g.ellipse(x, y - fh * 0.94, fh * 0.045, fh * 0.06, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x - fh * 0.07, y - fh * 0.86); g.quadraticCurveTo(x, y - fh * 0.9, x + fh * 0.07, y - fh * 0.86); g.lineTo(x + fh * 0.05, y); g.lineTo(x - fh * 0.05, y); g.closePath(); g.fill();
    } else if (c.id === 'stag') {
      const x = w * (0.3 + c.seed * 0.4), u = fh * 0.04, yy = y + u * 2;
      g.fillStyle = 'rgb(206,208,196)'; g.strokeStyle = 'rgb(206,208,196)'; g.lineWidth = Math.max(1, u * 0.5); g.lineCap = 'round';
      g.beginPath(); g.ellipse(x, yy - u * 9, u * 5, u * 2.4, 0, 0, 7); g.fill();
      for (const lx of [-4, -2.6, 2.8, 4]) g.fillRect(x + lx * u, yy - u * 8, u * 0.7, u * 8);
      g.beginPath(); g.moveTo(x + u * 3.5, yy - u * 10); g.lineTo(x + u * 6, yy - u * 15); g.lineTo(x + u * 7.4, yy - u * 14); g.lineTo(x + u * 5, yy - u * 8.6); g.fill();
      g.beginPath(); g.ellipse(x + u * 7.2, yy - u * 15, u * 1.5, u * 0.9, 0.3, 0, 7); g.fill();
      g.beginPath();
      for (const dx of [-1, 1]) { g.moveTo(x + u * 6.6, yy - u * 15.6); g.lineTo(x + u * (6.6 + dx * 2.2), yy - u * 20); g.moveTo(x + u * (6.6 + dx * 1.1), yy - u * 17.8); g.lineTo(x + u * (6.6 + dx * 2.8), yy - u * 18.4); g.moveTo(x + u * (6.6 + dx * 1.7), yy - u * 19); g.lineTo(x + u * (6.6 + dx * 1.2), yy - u * 21.5); }
      g.stroke();
    }
  }
}

// ------------------------------------------------------------------ the sky and the light, every frame
const DIM: Partial<Record<Weather, number>> = { overcast: 0.82, drizzle: 0.72, rain: 0.6, downpour: 0.48, storm: 0.4, mist: 0.82, fog: 0.72, snow: 0.8, blizzard: 0.55, gale: 0.85, still: 0.78 };
const CLOUD: Record<Weather, number> = { clear: 0.28, mild: 0.38, frost: 0.1, still: 0.55, overcast: 0.95, drizzle: 0.97, rain: 1, downpour: 1, storm: 1, mist: 0.75, fog: 1, wind: 0.42, gale: 0.72, snow: 0.97, blizzard: 1 };
const WIND: Partial<Record<Weather, number>> = { gale: 2, blizzard: 2, wind: 1.3, storm: 1.4, still: 0, mild: 0.35, frost: 0.2, fog: 0.15, mist: 0.2 };
const RISE = 6.9, SET = 17.1;
/** The sun's height (radians, about) and how far it is across the day, 0 at rising to 1 at setting. */
export function sunAt(hour: number): { e: number; t: number } {
  if (hour >= RISE && hour <= SET) return { e: Math.sin((Math.PI * (hour - RISE)) / (SET - RISE)) * 0.5, t: (hour - RISE) / (SET - RISE) };
  const off = hour < RISE ? RISE - hour : hour - SET;
  return { e: -Math.min(1, off / 3) * 0.5, t: hour < RISE ? -off / 10 : 1 + off / 10 };
}
const ss = (a: number, b: number, x: number): number => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (a: RGB, b: RGB, k = 1): RGB => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];

/** The light of the sky at this hour in this weather, as it comes in at a door or a window: day 0..~1.3, moon 0..~0.3. */
export function skyLight(hour: number, wx: Weather): { day: number; moon: number } {
  const { e } = sunAt(hour), cloud = CLOUD[wx] ?? 0.5, dim = DIM[wx] ?? 1;
  const dl = ss(-0.12, 0.18, e), night = 1 - ss(-0.22, 0, e), mt = ((hour + 24 - 18) % 24) / 12;
  const moonUp = night * (mt > 0 && mt < 1 ? Math.sin(Math.PI * mt) : 0);
  return { day: dl * dim * (1 - cloud * 0.45), moon: moonUp * (1 - cloud * 0.9) * 0.3 };
}

export interface OutFrameResult { frame: OutFrame; dots: Dot[]; daylight: number }
/** Everything that changes from frame to frame: sun, moon, sky colours, the air, lights that flicker, smoke that rises. */
export function outFrame(m: OutModel, pt: OutPainted, w: number, h: number, now: number, motion: boolean, extra: { room?: number; smoke?: number } = {}): OutFrameResult {
  const wx = m.wx, hollow = m.view === 'hollow';
  const { e, t } = sunAt(m.hour);
  const cloud = hollow ? 0.3 : CLOUD[wx] ?? 0.5, dim = DIM[wx] ?? 1, clear = 1 - cloud;
  const dl = ss(-0.12, 0.18, e), night = 1 - ss(-0.22, 0, e);
  const gold = Math.exp(-(((e - 0.02) / 0.09) ** 2)) * (0.25 + 0.75 * clear);
  const u = h / 100, hz = pt.horizon;
  // the sun crosses from left to right; the moon rides the other half of the night
  const sx = w * (0.08 + 0.84 * cl(t)), sy = hz - hz * 0.8 * (e / 0.5);
  const mt = ((m.hour + 24 - 18) % 24) / 12, moonUp = night * (mt > 0 && mt < 1 ? Math.sin(Math.PI * mt) : 0);
  const mx = w * (0.15 + 0.7 * cl(mt)), my = hz * (0.75 - 0.6 * Math.sin(Math.PI * cl(mt)));
  const grey = cl((cloud - 0.25) / 0.7), dayTop = mix([0.12, 0.32, 0.95], [0.55, 0.56, 0.6], grey), dayHor = mix([0.62, 0.8, 1.12], [0.66, 0.68, 0.72], grey);
  const nTop: RGB = add([0.004, 0.006, 0.014], [0.014, 0.02, 0.036], moonUp * clear), nHor: RGB = add([0.01, 0.014, 0.024], [0.018, 0.024, 0.04], moonUp * clear);
  let skyTop = add(mix(nTop, mul(dayTop, dim), dl), [0.05, 0.035, 0.09], gold), skyHor = add(mix(nHor, mul(dayHor, dim), dl), [0.8, 0.34, 0.1], gold * (1 - cloud * 0.6));
  let cloudCol = add(mix([0.012, 0.014, 0.02], mul(mix([1.25, 1.26, 1.3], [0.5, 0.52, 0.56], cloud), dim), dl), [0.9, 0.4, 0.18], gold * (1 - cloud * 0.5));
  if (hollow) { const g = (c: RGB): RGB => { const l = (c[0] + c[1] + c[2]) / 3; return mul(mix(c, [l, l, l], 0.7), 0.7); }; skyTop = g(skyTop); skyHor = g(skyHor); cloudCol = g(cloudCol); }
  const keyDay = mul(mix([1, 0.52, 0.26], [1, 0.93, 0.82], ss(0.02, 0.22, e)), 1.6 * ss(-0.02, 0.12, e) * (1 - cloud * 0.85) * dim);
  const keyMoon = mul([0.56, 0.68, 0.95], moonUp * (1 - cloud * 0.9));
  const ex = 1 + 0.35 * dl, key = add(mul(keyDay, ex), keyMoon);
  const keyDir: RGB = dl > 0.02 ? [(sx - w / 2) / w * 1.4, -(0.3 + e * 1.6), 0.6] : [(mx - w / 2) / w, -0.7, 0.55];
  let ambient = add(mul(mix([0.46, 0.5, 0.56], [0.56, 0.58, 0.62], cloud), dl * dim), [0.014, 0.018, 0.03]);
  ambient = add(add(ambient, [0.08, 0.1, 0.16], moonUp * clear), [0.07, 0.035, 0.04], gold * 0.6);
  ambient = mul(ambient, ex);
  if (hollow) ambient = mul(ambient, 0.75);
  const fogBase = wx === 'fog' ? 1 : wx === 'mist' ? 0.3 : wx === 'blizzard' ? 0.85 : wx === 'downpour' || wx === 'storm' ? 0.45 : wx === 'snow' ? 0.35 : wx === 'rain' ? 0.28 : wx === 'drizzle' ? 0.2 : wx === 'still' ? 0.22 : wx === 'overcast' ? 0.1 : 0.03;
  const fogCol = mul(mix(skyHor, cloudCol, 0.4), 0.92);
  const wind = pt.still || hollow ? 0 : WIND[wx] ?? 0.55;
  const rain = wx === 'drizzle' ? 0.3 : wx === 'rain' ? 0.65 : wx === 'downpour' || wx === 'storm' ? 1 : 0;
  const snow = wx === 'snow' ? 0.6 : wx === 'blizzard' ? 1 : 0;
  // lightning comes and goes on its own in a storm, wherever you are
  if (wx === 'storm' && motion && Math.random() < 0.18 / 60) C.flash = 1;
  const flash = C.flash;
  const lights: Light[] = [], dots: Dot[] = [];
  const glowK = 0.2 + 0.8 * (1 - dl);
  for (const [i, g] of pt.glows.entries()) {
    let k = g.power;
    if (g.kind === 'hearth') k *= motion ? 0.84 + 0.16 * (0.6 * vn(now * 2.3 + i * 7) + 0.4 * vn(now * 6.1 + i * 3)) : 1;
    if (g.kind === 'blink') k *= Math.sin(now * 1.6 + i) > 0.2 ? 1 : 0.08;
    if (lights.length < 10) lights.push({ x: g.x, y: g.y, z: 0.08, r: g.c[0] * k * 1.4 * glowK, g: g.c[1] * k * 1.4 * glowK, b: g.c[2] * k * 1.4 * glowK, radius: 0.12 + 0.05 * g.power, depth: g.d });
    dots.push({ x: g.x, y: g.y, size: u * (5 + 4 * (1 - g.d)) * g.power, r: g.c[0], g: g.c[1], b: g.c[2], a: 0.14 * k * glowK }, { x: g.x, y: g.y, size: Math.max(2, u * 0.9), r: Math.min(1, g.c[0] + 0.3), g: Math.min(1, g.c[1] + 0.3), b: Math.min(1, g.c[2] + 0.3), a: 0.6 * k });
  }
  if (m.carried > 0) {
    const f = motion ? 0.9 + 0.1 * vn(now * 6.7) * vn(now * 2.9 + 3) : 1, k = (0.9 + 0.3 * m.carried) * f;
    lights.push({ x: w * 0.5 + (motion ? (vn(now * 0.7) - 0.5) * u * 3 : 0), y: h * 1.04, z: 0.22, r: 1.0 * k, g: 0.62 * k, b: 0.3 * k, radius: 0.42, depth: 0.04 });
  }
  if (extra.room) lights.push({ x: w * 0.5, y: h * 1.08, z: 0.2, r: 1.0 * extra.room, g: 0.62 * extra.room, b: 0.32 * extra.room, radius: 0.5, depth: 0.02 });
  // smoke from a chimney that has a fire under it: soft and grey, easy to see against the trees by day, gone at night
  const puffs = extra.smoke ?? 26;
  if (pt.smoke.length) for (const [si, sm] of pt.smoke.entries()) for (let i = 0; i < puffs; i++) {
    const ph = ((motion ? now * 0.09 : 0) + i / puffs + si * 0.37) % 1, rise = ph * u * 34 * sm.k * (1 - sm.d * 0.4);
    const drift = rise * (0.35 + wind * 0.5) + Math.sin(now * 0.6 + i) * u * 0.8 * ph;
    dots.push({ x: sm.x + drift, y: sm.y - rise, size: u * (2.5 + 9 * ph) * (1 - sm.d * 0.4), r: 0.6, g: 0.6, b: 0.62, a: (1 - ph) * Math.min(1, ph * 5) * 0.09 * (0.15 + 0.85 * dl) * dim });
  }
  // cues: eyes catch the light at the treeline, a light answers far off on the ridge
  const eyes = cueT('eyes');
  if (eyes) { const a = env(eyes) * (Math.sin(now * 1.3 + eyes.seed * 9) > -0.85 ? 1 : 0), x = w * (0.15 + eyes.seed * 0.7), y = pt.edge - pt.figH * 0.25; for (const dx of [0, pt.figH * 0.06]) dots.push({ x: x + dx, y, size: Math.max(2, u * 0.9), r: 0.84, g: 0.88, b: 0.72, a: a * 0.9 }); }
  const lf = cueT('lightfar');
  if (lf) { const a = env(lf) * (Math.sin(now * 2.2) > -0.3 ? 1 : 0.15), x = w * (0.2 + lf.seed * 0.6), y = pt.ridgeY; dots.push({ x, y, size: u * 8, r: 1, g: 0.7, b: 0.35, a: 0.35 * a }, { x, y, size: Math.max(2, u * 1.2), r: 1, g: 0.85, b: 0.6, a }); lights.push({ x, y, z: 0.1, r: 1.2 * a, g: 0.8 * a, b: 0.4 * a, radius: 0.15, depth: 0.9 }); }
  const fx = Math.max(cueT('figure') ? env(cueT('figure')!) : 0, cueT('stag') ? env(cueT('stag')!) * 0.7 : 0);
  return {
    frame: {
      skyTop, skyHor, cloudCol, fogCol, sunCol: mix([1, 0.5, 0.22], [1, 0.92, 0.8], ss(0, 0.2, e)), sun: [sx, sy, h * 0.016, ss(-0.03, 0.04, e) * (hollow ? 0.3 : 1)],
      moon: [mx, my, h * 0.026, moonUp * 0.9], key, keyDir, ambient,
      horizon: hz, stars: night * clear * clear * (fogBase < 0.5 ? 1 : 0) * (hollow ? 0 : 1), cloud, wind, rain, snow,
      fog: fogBase, fogDepth: 0.22 + fogBase * 0.7, mist: wx === 'mist' ? 0.9 : wx === 'still' ? 0.35 : m.view === 'deepforest' || m.view === 'stream' || m.view === 'weir' ? 0.18 : 0.06, waterY: pt.waterY,
      flash, fx, glow: glowK, lights,
    },
    dots, daylight: dl,
  };
}
