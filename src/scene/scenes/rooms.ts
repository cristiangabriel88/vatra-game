// Every interior that is not the player's cabin, painted from its room model (see ../room.ts). Rooms come in three
// builds: a room seen against its back wall, a bore running away into the dark (tunnel, mine, passage), and the
// stopped train. Structure is always there; anything that can be taken is painted only while the model says so.
// The light pass lights the result every frame from the sources each painting reports: a carried light, a stove,
// a candle, the day at a door. A tunnel without one is black.
import type { RoomModel } from '../room';
import { castShadow, cl, crack, fill, glowStops, groove, hash, oval, poly, ramp, rect, shape, tint, W as gray, type Mat, type PathFn, type Surf } from '../materials';
import { rod } from '../objects';
import { seated } from '../people';
import { lookOf, paint as paintThing } from '../things';
import type { Hot, Rect } from './cabin';

type RGB = [number, number, number];
export interface RoomPainted {
  /** Below this y the surface is floor and faces up. */
  floor: number;
  /** Where the world outside shows through (cut out of the colour). */
  win: Rect | null;
  /** The mouth of a stove or hearth that is burning: centre x, base y, half width, height. */
  fire: { x: number; y: number; hw: number; h: number } | null;
  /** Lights that stand in the room: a candle, a spirit burner, a glowing stone, a flame far off. */
  lamps: { x: number; y: number; z: number; c: RGB; power: number; reach: number; flicker: number }[];
  /** Openings the day comes in at: where, how far it reaches, how much of the sky's light. */
  sky: { x: number; y: number; z: number; reach: number; k: number }[];
  /** Where a carried light is held, how far it reaches, and how much the room runs away into the dark (0..1). */
  hand: [number, number]; deep: number;
  hots: Hot[];
}

const css = (c: number[], k = 1): string => `rgb(${cl(c[0] * k, 0, 255) | 0},${cl(c[1] * k, 0, 255) | 0},${cl(c[2] * k, 0, 255) | 0})`;
const mixc = (a: number[], b: number[], t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

interface P { s: Surf; W: number; H: number; u: number; m: RoomModel; out: RoomPainted; has: (k: string) => boolean; fx: number; seed: number }
const R = (p: P, i: number): number => hash(i * 1.37 + p.seed * 91.7);

// ================================================================== surfaces
/** Boards side by side: upright or lying, each its own shade, with dark seams between. */
function boards(p: P, x0: number, y0: number, x1: number, y1: number, col: RGB, o: { upright?: boolean; n?: number; tar?: boolean; lift?: number } = {}): void {
  const { s, u } = p, up = o.upright ?? true, len = up ? x1 - x0 : y1 - y0, n = o.n ?? Math.max(3, Math.round(len / (u * 6)));
  for (let i = 0; i < n; i++) {
    const a = (len * i) / n, b = (len * (i + 1)) / n, t = R(p, i * 3.3 + x0 * 0.01 + y0 * 0.02);
    const c = mixc(col, mixc(col, [20, 16, 12], 0.4), t * 0.7);
    const r: PathFn = up ? rect(x0 + a, y0, b - a + 0.5, y1 - y0) : rect(x0, y0 + a, x1 - x0, b - a + 0.5);
    fill(s, r, { col: css(c), mat: 'wood', sx: up ? u * 8 : u * 70, sy: up ? u * 70 : u * 8, rot: up ? 1.5708 : 0, ox: i * 41, lift: (o.lift ?? 0.6) + 0.05 * (t - 0.5) });
    if (i) groove(s, up ? [x0 + a, y0, x0 + a, y1] : [x0, y0 + a, x1, y0 + a], Math.max(1, u * 0.35), o.tar ? 0.9 : 0.75, 0.85);
    if (t > 0.6) crack(s, up ? x0 + a + (b - a) * 0.5 : x0 + (x1 - x0) * R(p, i + 7), up ? y0 + (y1 - y0) * R(p, i + 9) : y0 + a + (b - a) * 0.5, u * (4 + 8 * t), up ? 1.57 : 0, i * 13 + x0, Math.max(1, u * 0.14));
  }
  if (o.tar) tint(s, rect(x0, y0, x1 - x0, y1 - y0), 'rgba(70,62,56,1)');
}
/** Brick in courses, each brick a little different, the mortar sunk between. */
function bricks(p: P, x0: number, y0: number, x1: number, y1: number, col: RGB, o: { course?: number; lime?: number } = {}): void {
  const { s, u } = p, ch = o.course ?? u * 3.2, bw = ch * 2.6;
  fill(s, rect(x0, y0, x1 - x0, y1 - y0), { col: css(mixc(col, [96, 92, 86], 0.4)), mat: 'grime', sx: u * 20, sy: u * 20, lift: 0.3 });
  for (let row = 0, y = y0; y < y1; row++, y += ch) {
    const off = row % 2 ? bw / 2 : 0;
    for (let x = x0 - off, i = 0; x < x1; x += bw, i++) {
      // fired unevenly: some burnt dark, some pale, all of them dimmed by years of smoke
      const t = R(p, row * 31 + i * 7.7), c0 = mixc(col, t > 0.5 ? [52, 30, 24] : [150, 96, 70], Math.abs(t - 0.5) * 1.1), c = mixc(c0, [30, 26, 24], 0.22);
      const bx = Math.max(x0, x + u * 0.25), by = y + u * 0.25, w = Math.min(x1, x + bw - u * 0.25) - bx;
      if (w > 1) fill(s, rect(bx, by, w, ch - u * 0.5, u * 0.2), { col: css(c), mat: 'stone', sx: u * 10, sy: u * 10, ox: i * 37, lift: 0.62 + 0.08 * (t - 0.5) });
    }
  }
  if (o.lime) tint(s, rect(x0, y0, x1 - x0, y1 - y0), `rgba(230,228,218,${o.lime})`, 'source-atop');
  // smoke gathers under the ceiling and thins toward the floor
  tint(s, rect(x0, y0, x1 - x0, y1 - y0), ramp(s.c, 0, y0, 0, y1, [0, 'rgb(150,146,142)'], [0.5, 'rgb(225,222,218)'], [1, 'rgb(205,200,196)']));
}
/** Whitewash or clay over a wall: one surface, stained where water ran and hands rubbed. */
function plaster(p: P, path: PathFn, col: RGB, o: { lift?: number; stain?: number } = {}): void {
  const { s, u } = p;
  fill(s, path, { col: css(col), mat: 'grime', sx: u * 26, sy: u * 26, lift: o.lift ?? 0.5, grain: 0.9 });
  fill(s, path, { col: css(col), mat: 'stone', sx: u * 60, sy: u * 60, lift: o.lift ?? 0.5, grain: 0.35 });
  const n = Math.round(6 * (o.stain ?? 1));
  for (let i = 0; i < n; i++) { const x = p.W * R(p, i + 50), y = p.H * (0.15 + 0.5 * R(p, i + 51)), r = u * (6 + 14 * R(p, i + 52)); tint(s, path, glowStops(s.c, x, y + r * 0.6, r * 1.6, [0, 'rgba(120,110,96,0.55)'], [1, 'rgba(255,255,255,0)'])); }
}
/** Rough rock, cut or broken. */
function rock(p: P, path: PathFn, col: RGB, lift = 0.55): void {
  const { s, u } = p;
  fill(s, path, { col: css(col), mat: 'stone', sx: u * 14, sy: u * 11, lift, grain: 1.2 });
  fill(s, path, { col: css(col), mat: 'grime', sx: u * 40, sy: u * 30, lift, grain: 0.6 });
}
/** A floor of boards running away from the viewer. */
function boardFloor(p: P, y0: number, x0: number, x1: number, col: RGB): void {
  const { s, W, H, u } = p, cx = (x0 + x1) / 2, at = (i: number, y: number): number => cx + i * ((x1 - x0) / 16) * (1 + 1.7 * (y - y0) / (H - y0));
  for (let i = -9; i < 9; i++) {
    const t = R(p, i * 2.9 + 40);
    fill(s, poly(at(i, y0), y0, at(i + 1, y0), y0, at(i + 1, H), H, at(i, H), H), { col: css(mixc(col, [30, 24, 20], t * 0.45)), mat: 'wood', sx: u * 14, sy: u * 90, rot: 1.5708 + i * 0.03, ox: i * 37, lift: 0.5 + 0.06 * (t - 0.5) });
    groove(s, [at(i, y0), y0, at(i, H), H], Math.max(1, u * 0.3), 0.85, 0.9);
  }
  tint(s, rect(0, y0, W, u * 4), ramp(s.c, 0, y0, 0, y0 + u * 4, [0, 'rgb(70,70,70)'], [1, '#fff']));
}
function earthFloor(p: P, y0: number, col: RGB, path?: PathFn): void {
  const { s, W, H, u } = p, f = path ?? rect(0, y0, W, H - y0);
  fill(s, f, { col: css(col), mat: 'grime', sx: u * 30, sy: u * 8, lift: 0.5, grain: 1 });
  fill(s, f, { col: css(col), mat: 'stone', sx: u * 10, sy: u * 4, lift: 0.5, grain: 0.5 });
  for (let i = 0; i < 18; i++) { const t = R(p, i + 300), y = y0 + (H - y0) * Math.pow(t, 0.8), x = W * R(p, i + 310), r = u * (0.4 + 1.6 * t); fill(s, oval(x, y, r, r * 0.5), { col: css(mixc(col, [40, 36, 30], 0.4)), mat: 'stone', sx: r * 3, sy: r * 3, lift: 0.7 }); }
}

// ================================================================== a room seen against its back wall
interface Box { bx0: number; bx1: number; top: number; floor: number }
/** The shell: back wall, two side walls running toward the viewer, ceiling and floor. */
function shell(p: P, o: { wall: (x0: number, y0: number, x1: number, y1: number) => void; side?: RGB; sideMat?: Mat; ceil: RGB; floor: (y0: number, x0: number, x1: number) => void; top?: number; fl?: number; inset?: number }): Box {
  const { s, W, H, u } = p, ins = o.inset ?? 0.09;
  const bx0 = W * ins, bx1 = W * (1 - ins), top = o.top ?? u * 12, floor = o.fl ?? u * 76;
  o.wall(bx0, top, bx1, floor);
  // side walls: the same stuff, foreshortened and in shade
  for (const [a, b] of [[0, bx0], [W, bx1]]) {
    const sp = poly(a, -2, b, top, b, floor, a, H + 2);
    fill(s, sp, { col: css(o.side ?? o.ceil, 0.9), mat: o.sideMat ?? 'wood', sx: u * 10, sy: u * 60, rot: 1.5708, lift: 0.45 });
    tint(s, sp, ramp(s.c, a, 0, b, 0, [0, 'rgb(110,110,110)'], [1, 'rgb(170,170,170)']));
    for (let i = 1; i < 4; i++) { const t = i / 4, x = a + (b - a) * t; groove(s, [x, top * t - 2 * (1 - t), x, floor + (H + 2 - floor) * (1 - t)], Math.max(1, u * 0.25), 0.6, 0.6); }
  }
  const cp = poly(-2, -2, W + 2, -2, bx1, top, bx0, top);
  fill(s, cp, { col: css(o.ceil), mat: 'wood', sx: u * 60, sy: u * 6, lift: 0.4 });
  tint(s, cp, 'rgb(130,130,130)');
  for (let i = 1; i < 5; i++) { const t = i / 5; groove(s, [W * t, -2, bx0 + (bx1 - bx0) * t, top], Math.max(1, u * 0.6), 0.8, 0.7); }
  o.floor(floor, bx0, bx1);
  // the corners and the foot of the wall gather shade; the room is old and nothing has been swept
  tint(s, rect(bx0, floor - u * 10, bx1 - bx0, u * 10), ramp(s.c, 0, floor - u * 10, 0, floor, [0, '#fff'], [1, 'rgb(120,120,120)']));
  tint(s, rect(bx0, top, bx1 - bx0, u * 8), ramp(s.c, 0, top, 0, top + u * 8, [0, 'rgb(90,90,90)'], [1, '#fff']));
  for (const x of [bx0, bx1]) tint(s, rect(x - u * 8, top, u * 16, floor - top), glowStops(s.c, x, (top + floor) / 2, u * 30, [0, 'rgba(80,80,80,1)'], [1, 'rgba(255,255,255,1)']));
  p.out.floor = floor;
  return { bx0, bx1, top, floor };
}
/** A window in the back wall: frame and sash, and the glass cut away so the world shows. */
function window_(p: P, r: Rect, o: { bars?: number; col?: RGB; dirty?: number } = {}): void {
  const { s, u } = p, c = u * 1.6;
  fill(s, rect(r.x - c, r.y - c, r.w + c * 2, r.h + c * 2), { col: css(o.col ?? [62, 48, 36]), mat: 'wood', sx: u * 8, sy: u * 40, rot: 1.57, lift: 0.85 });
  fill(s, rect(r.x - c * 1.6, r.y + r.h + c * 0.4, r.w + c * 3.2, u * 1.5), { col: css(o.col ?? [70, 54, 40]), mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.95 });
  s.c.clearRect(r.x, r.y, r.w, r.h);
  s.r.fillStyle = gray(0.3); s.r.fillRect(r.x, r.y, r.w, r.h);
  const bars = o.bars ?? 1;
  for (let i = 1; i <= bars; i++) fill(s, rect(r.x + (r.w * i) / (bars + 1) - u * 0.4, r.y, u * 0.8, r.h), { col: css(o.col ?? [52, 40, 30]), lift: 0.8 });
  fill(s, rect(r.x, r.y + r.h * 0.5 - u * 0.4, r.w, u * 0.8), { col: css(o.col ?? [52, 40, 30]), lift: 0.8 });
  p.out.win = r;
  p.out.sky.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, z: 0.3, reach: 0.4 + (r.w * r.h) / (p.W * p.H) * 3, k: 1 });
}
function shelf(p: P, x0: number, x1: number, y: number, col: RGB = [74, 56, 40]): void {
  const { s, u } = p;
  castShadow(s, (x0 + x1) / 2, y + u, (x1 - x0) * 0.5, u, p.fx, 0.3);
  fill(s, rect(x0, y, x1 - x0, u * 1.1), { col: css(col), mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.95 });
  tint(s, rect(x0, y + u * 1.1, x1 - x0, u * 2.4), ramp(s.c, 0, y + u * 1.1, 0, y + u * 3.5, [0, 'rgb(90,90,90)'], [1, '#fff']));
}
/** A table or desk: top, apron, legs. (x, y) is the left end of the top. */
function table(p: P, x: number, y: number, w: number, h: number, col: RGB, o: { drawers?: number; open?: boolean; cloth?: RGB } = {}): void {
  const { s, u } = p;
  castShadow(s, x + w / 2, y + h, w * 0.5, h, p.fx, 0.5);
  for (const lx of [x + u * 0.6, x + w - u * 1.8]) fill(s, rect(lx, y + u * 1.4, u * 1.2, h - u * 1.4), { col: css(col, 0.8), mat: 'wood', sx: u * 4, sy: u * 30, rot: 1.57, lift: 0.82 });
  fill(s, rect(x - u * 0.4, y, w + u * 0.8, u * 1.4), { col: css(col), mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.95 });
  fill(s, rect(x + u * 0.4, y + u * 1.4, w - u * 0.8, u * 2.6), { col: css(col, 0.85), mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.88 });
  const d = o.drawers ?? 0;
  for (let i = 0; i < d; i++) {
    const dw = (w - u * 1.6) / d, dx = x + u * 0.8 + i * dw;
    if (o.open) { fill(s, rect(dx + u * 0.3, y + u * 1.8, dw - u * 0.6, u * 3.2), { col: css(col, 0.7), mat: 'wood', sx: u * 10, sy: u * 3, lift: 1 }); fill(s, rect(dx + u * 0.7, y + u * 1.9, dw - u * 1.4, u * 0.8), { col: 'rgb(12,10,8)', lift: 0.5 }); }
    else groove(s, [dx + u * 0.3, y + u * 1.6, dx + dw - u * 0.3, y + u * 1.6, dx + dw - u * 0.3, y + u * 3.8, dx + u * 0.3, y + u * 3.8, dx + u * 0.3, y + u * 1.6], Math.max(1, u * 0.18), 0.7, 0.6);
    fill(s, oval(dx + dw / 2, y + (o.open ? u * 4.2 : u * 2.7), u * 0.3, u * 0.3), { col: 'rgb(40,34,28)', lift: 1 });
  }
  if (o.cloth) {
    fill(s, poly(x - u * 1, y - u * 0.2, x + w + u * 1, y - u * 0.2, x + w + u * 1.4, y + u * 4.5, x - u * 1.4, y + u * 4.5), { col: css(o.cloth), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.96 });
    for (let i = 0; i < 6; i++) groove(s, [x + (w * i) / 5, y + u * 1.4, x + (w * i) / 5 + u * 0.2, y + u * 4.4], Math.max(1, u * 0.2), 0.15, 0.3);
  }
}
function stool(p: P, x: number, y: number, k = 1, col: RGB = [80, 62, 44]): void {
  // a milking stool's height against a seated figure's 8u seat
  const { s } = p, u = p.u * 1.8;
  castShadow(s, x, y, u * 3 * k, u * 4 * k, p.fx, 0.4);
  for (const dx of [-1.6, 1.2]) rod(s, [x + u * dx * k, y - u * 3.6 * k, x + u * (dx * 1.25) * k, y], Math.max(1, u * 0.55 * k), css(col, 0.8), 0.85);
  fill(s, oval(x, y - u * 3.8 * k, u * 2.6 * k, u * 0.7 * k), { col: css(col), mat: 'wood', sx: u * 8, sy: u * 3, lift: 0.95 });
}
function chair(p: P, x: number, y: number, col: RGB, dir = 1): void {
  // sized so a seated figure's seat (8u) sits on it
  const { s } = p, u = p.u * 1.7;
  castShadow(s, x, y, u * 4, u * 9, p.fx, 0.4);
  for (const dx of [-1.8, 1.8]) rod(s, [x + u * dx, y - u * 4.6, x + u * dx * 1.1, y], Math.max(1, u * 0.5), css(col, 0.8), 0.85);
  rod(s, [x - dir * u * 1.8, y - u * 4.8, x - dir * u * 2.1, y - u * 12], Math.max(1, u * 0.55), css(col), 0.9);
  for (const yy of [8, 10.5]) rod(s, [x - dir * u * 2, y - u * yy, x - dir * u * 0.2, y - u * (yy + 0.2)], Math.max(1, u * 0.4), css(col), 0.88);
  fill(s, rect(x - u * 2.4, y - u * 5.2, u * 4.8, u * 0.8), { col: css(col), mat: 'wood', sx: u * 10, sy: u * 3, lift: 0.95 });
}
/** A door in the back wall: shut, ajar, or open on the day. */
function door(p: P, r: Rect, o: { col?: RGB; open?: number; out?: boolean; frame?: RGB } = {}): void {
  const { s, u } = p, fr = o.frame ?? [52, 40, 30];
  fill(s, rect(r.x - u * 1.4, r.y - u * 1.4, r.w + u * 2.8, r.h + u * 1.4), { col: css(fr), mat: 'wood', sx: u * 7, sy: u * 50, rot: 1.57, lift: 0.85 });
  const open = o.open ?? 0, gap = r.w * open;
  if (gap > 0) {
    if (o.out) { s.c.clearRect(r.x, r.y, gap, r.h); s.r.fillStyle = gray(0.3); s.r.fillRect(r.x, r.y, gap, r.h); }
    else fill(s, rect(r.x, r.y, gap, r.h), { col: 'rgb(6,5,4)', lift: 0.2 });
  }
  if (open < 1) {
    const x0 = r.x + gap;
    fill(s, rect(x0, r.y, r.w - gap, r.h), { col: css(o.col ?? [70, 54, 40]), mat: 'wood', sx: u * 8, sy: u * 70, rot: 1.5708, lift: 0.7 });
    for (let i = 1; i < 4; i++) { const x = x0 + ((r.w - gap) * i) / 4; groove(s, [x, r.y, x, r.y + r.h], Math.max(1, u * 0.25), 0.7, 0.8); }
    for (const f of [0.18, 0.78]) fill(s, rect(x0, r.y + r.h * f - u, r.w - gap, u * 2), { col: css(o.col ?? [70, 54, 40], 0.9), mat: 'wood', sx: u * 30, sy: u * 4, lift: 0.82 });
    fill(s, rect(x0 + u * 0.8, r.y + r.h * 0.52, u * 1, u * 2.4), { col: 'rgb(32,30,28)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.95 });
  } else if (!o.out) {
    // swung right back against the wall
    fill(s, poly(r.x + r.w, r.y, r.x + r.w + r.w * 0.35, r.y - u, r.x + r.w + r.w * 0.35, r.y + r.h + u * 1.4, r.x + r.w, r.y + r.h), { col: css(o.col ?? [70, 54, 40], 0.75), mat: 'wood', sx: u * 8, sy: u * 70, rot: 1.5708, lift: 0.9 });
  }
}
/** A stove of cast iron, round in the belly; when lit, its door stands open on the fire. */
function potStove(p: P, x: number, floor: number, k: number, lit: boolean, top: number): void {
  const { s, u } = p, w = u * 7 * k, h = u * 17 * k, y0 = floor - h;
  castShadow(s, x, floor, w, h, p.fx, 0.5);
  for (const dx of [-0.42, 0.42]) rod(s, [x + w * dx, floor - u * 2.2 * k, x + w * dx * 1.2, floor], Math.max(1, u * 0.7 * k), 'rgb(28,26,24)', 0.85);
  fill(s, rect(x - w * 0.5, floor - u * 3 * k, w, u * 1.2 * k, u * 0.3), { col: 'rgb(36,34,32)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.9 });
  const belly = (g: CanvasRenderingContext2D): void => { g.moveTo(x - w * 0.36, floor - u * 3 * k); g.bezierCurveTo(x - w * 0.72, y0 + h * 0.6, x - w * 0.6, y0 + h * 0.15, x - w * 0.3, y0 + h * 0.08); g.lineTo(x + w * 0.3, y0 + h * 0.08); g.bezierCurveTo(x + w * 0.6, y0 + h * 0.15, x + w * 0.72, y0 + h * 0.6, x + w * 0.36, floor - u * 3 * k); g.closePath(); };
  fill(s, belly, { col: 'rgb(40,38,36)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.85 });
  shape(s, belly, ramp(s.r, x - w * 0.6, 0, x + w * 0.6, 0, [0, gray(0.3)], [0.4, gray(1)], [1, gray(0.3)]));
  tint(s, belly, ramp(s.c, x - w * 0.6, 0, x + w * 0.6, 0, [0, 'rgb(150,150,150)'], [0.45, 'rgb(255,255,255)'], [1, 'rgb(110,110,110)']));
  for (const f of [0.3, 0.55]) groove(s, [x - w * 0.6, y0 + h * f, x + w * 0.6, y0 + h * f], Math.max(1, u * 0.3), 0.6, 0.5);
  fill(s, rect(x - w * 0.36, y0, w * 0.72, h * 0.1, u * 0.3), { col: 'rgb(34,32,30)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.95 });
  // the pipe, up and into the wall
  rod(s, [x, y0, x, top + u * 6, x + u * 4, top + u * 3], u * 1.8 * k, 'rgb(30,28,26)', 0.8);
  // the fire door
  const dw = w * 0.36, dh = h * 0.2, dy = y0 + h * 0.5;
  fill(s, rect(x - dw / 2, dy, dw, dh, u * 0.3), { col: lit ? 'rgb(10,6,4)' : 'rgb(20,18,16)', lift: 0.4 });
  if (lit) { fill(s, poly(x + dw / 2, dy, x + dw / 2 + dw * 0.6, dy - u * 0.4, x + dw / 2 + dw * 0.6, dy + dh + u * 0.4, x + dw / 2, dy + dh), { col: 'rgb(36,34,32)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 1 }); p.out.fire = { x, y: dy + dh, hw: dw / 2, h: dh }; }
  else { fill(s, rect(x - dw / 2 + u * 0.3, dy + u * 0.3, dw - u * 0.6, dh - u * 0.6), { col: 'rgb(42,40,38)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.95 }); }
}
/** A bed or bunk: frame, mattress, blanket folded or turned back. */
function bunk(p: P, x: number, y: number, w: number, o: { blanket?: RGB | null; legs?: number; col?: RGB; tossed?: boolean; dent?: boolean } = {}): void {
  const { s, u } = p, col = o.col ?? [72, 56, 40], legs = o.legs ?? u * 6;
  castShadow(s, x + w / 2, y + legs, w * 0.5, legs + u * 3, p.fx, 0.4);
  for (const lx of [x, x + w - u * 1.3]) fill(s, rect(lx, y - u * 2, u * 1.3, legs + u * 2), { col: css(col, 0.85), mat: 'wood', sx: u * 4, sy: u * 20, rot: 1.57, lift: 0.85 });
  fill(s, rect(x, y, w, u * 1.5), { col: css(col), mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.9 });
  const tick = poly(x + u * 0.6, y, x + u * 1.2, y - u * 2, x + w - u * 1.2, y - u * 2.1, x + w - u * 0.6, y);
  fill(s, tick, { col: 'rgb(120,110,92)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.9 });
  fill(s, oval(x + u * 4, y - u * 2.4, u * 3, u * 1.1), { col: 'rgb(150,144,130)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.95 });
  if (o.dent) shape(s, oval(x + u * 4, y - u * 2.5, u * 1.4, u * 0.5), gray(0.5));
  if (o.blanket) {
    const b = o.blanket, x0 = x + w * (o.tossed ? 0.45 : 0.32);
    fill(s, poly(x0, y - u * 2.3, x + w - u * 0.8, y - u * 2.4, x + w - u * 0.4, y + u * 1.2, x0 - u * 0.4, y + u * 1.2), { col: css(b), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.96 });
    fill(s, poly(x0, y - u * 2.3, x0 + u * 3, y - u * 2.6, x0 + u * 2.4, y - u * 1.2, x0 - u * 0.2, y - u * 1), { col: css(b, 1.15), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 1 });
  }
}
function nail(p: P, x: number, y: number): void { fill(p.s, oval(x, y, p.u * 0.28, p.u * 0.28), { col: 'rgb(36,32,30)', mat: 'iron', sx: p.u * 3, sy: p.u * 3, lift: 1 }); }
/** A coat or cap hung on a nail. */
function hung(p: P, x: number, y: number, col: RGB, kind: 'coat' | 'cap' | 'jacket'): void {
  const { s, u } = p;
  nail(p, x, y);
  if (kind === 'cap') {
    fill(s, oval(x, y + u * 1.6, u * 2.2, u * 1.2), { col: css(col), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.9 });
    fill(s, poly(x - u * 2.2, y + u * 2.2, x + u * 2.6, y + u * 2.2, x + u * 3.2, y + u * 3), { col: 'rgb(20,18,18)', lift: 0.95 });
    fill(s, rect(x - u * 0.7, y + u * 1, u * 1.4, u * 0.6), { col: 'rgb(150,124,60)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 1 });
    return;
  }
  const L = kind === 'coat' ? u * 16 : u * 10;
  castShadow(s, x, y + L, u * 4, L, p.fx, 0.35);
  const path: PathFn = (g) => { g.moveTo(x - u * 0.8, y + u * 0.4); g.quadraticCurveTo(x - u * 3.6, y + u * 1.6, x - u * 3.4, y + L); g.lineTo(x + u * 3, y + L + u * 0.4); g.quadraticCurveTo(x + u * 3.4, y + u * 1.6, x + u * 0.8, y + u * 0.4); g.closePath(); };
  fill(s, path, { col: css(col), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.88 });
  for (const dx of [-1.4, 0.2, 1.6]) groove(s, [x + u * dx, y + u * 3, x + u * dx * 1.4, y + L - u], Math.max(1, u * 0.2), 0.25, 0.4);
  shape(s, path, ramp(s.r, x - u * 3.5, 0, x + u * 3.5, 0, [0, gray(0.5)], [0.5, gray(1)], [1, gray(0.5)]));
}
/** A small flame standing on a wick: a light of the room's own. */
function candle(p: P, x: number, y: number, h: number, lit: boolean, c: RGB = [1, 0.72, 0.38]): void {
  const { s, u } = p;
  fill(s, rect(x - u * 0.45, y - h, u * 0.9, h, u * 0.2), { col: 'rgb(196,186,156)', lift: 0.85 });
  rod(s, [x, y - h, x, y - h - u * 0.4], Math.max(1, u * 0.12), 'rgb(20,16,12)', 0.9);
  if (lit) p.out.lamps.push({ x, y: y - h - u * 0.9, z: 0.08, c, power: 0.9, reach: 0.16, flicker: 1 });
}
/** Painted letters, made of short strokes: enough to read as writing without saying anything. */
function scrawl(p: P, x: number, y: number, w: number, lines: number, col = 'rgba(30,26,22,0.6)', lh?: number): void {
  const { s, u } = p, step = lh ?? u * 1.3;
  s.c.strokeStyle = col; s.c.lineWidth = Math.max(1, u * 0.16);
  for (let i = 0; i < lines; i++) { s.c.beginPath(); let xx = x; const yy = y + i * step; while (xx < x + w * (0.6 + 0.4 * R(p, i + 900))) { const l = u * (0.3 + 0.9 * R(p, xx + i)); s.c.moveTo(xx, yy + (R(p, xx * 3) - 0.5) * u * 0.3); s.c.lineTo(xx + l, yy); xx += l + u * (R(p, xx + 1) > 0.8 ? 0.8 : 0.25); } s.c.stroke(); }
}

// ================================================================== a bore into the dark
interface Bore { vx: number; vy: number; A: number; F: number; C: number; arch: (k: number) => PathFn; at: (k: number) => (fx: number, fy: number) => [number, number] }
/** A tunnel, a gallery, a cut passage: cross-sections stepping toward a vanishing point, darker the deeper they go.
 *  `shape` is the section; `depth` below darkens it with distance. */
function bore(p: P, o: { shape: 'arch' | 'gallery' | 'rock' | 'low'; col: RGB; mat: Mat; vx?: number; vy?: number; rings?: boolean; floor: RGB; floorMat?: Mat }): Bore {
  const { s, W, H, u } = p, vx = o.vx ?? W * 0.5, vy = o.vy ?? H * 0.52, A = W * 0.62, F = H * 1.04;
  const C = o.shape === 'low' ? H * 0.3 : o.shape === 'gallery' ? -H * 0.02 : -H * 0.25;
  const at = (k: number) => (fx: number, fy: number): [number, number] => [vx + (fx - vx) * k, vy + (fy - vy) * k];
  const arch = (k: number): PathFn => (g) => {
    const q = at(k);
    if (o.shape === 'arch') { const s0 = q(vx - A, F), s1 = q(vx - A, F - (F - C) * 0.5), c = q(vx, C - (F - C) * 0.35), e1 = q(vx + A, F - (F - C) * 0.5), e0 = q(vx + A, F); g.moveTo(...s0); g.lineTo(...s1); g.quadraticCurveTo(c[0], c[1], ...e1); g.lineTo(...e0); g.closePath(); }
    else if (o.shape === 'gallery') { const a = q(vx - A, F), b = q(vx - A * 0.82, C), c = q(vx + A * 0.82, C), d = q(vx + A, F); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.closePath(); }
    else { const n = 14; for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n), jit = 1 + (hash(i * 3.7) - 0.5) * 0.12, [x, y] = q(vx - Math.cos(a) * A * jit, F - Math.sin(a) * (F - C) * jit * (o.shape === 'low' ? 0.9 : 1)); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); }
  };
  // the lining everywhere, then the floor wedge running to the vanishing point
  rock(p, rect(0, 0, W, H), o.col);
  const flo = poly(vx - A, F, vx + A, F, vx + u * 0.4, vy + u * 0.2, vx - u * 0.4, vy + u * 0.2);
  fill(s, flo, { col: css(o.floor), mat: o.floorMat ?? 'stone', sx: u * 6, sy: u * 3, lift: 0.5 });
  // where wall meets floor
  for (const sd of [-1, 1]) groove(s, [vx + sd * A, F, vx, vy], Math.max(1, u * 0.5), 0.8, 0.8);
  if (o.rings) {
    // brick courses running away along the vault, and the joints across them, smaller and closer as they go
    // the section's outline, as arch() draws it: up one wall, over the crown, down the other
    const mid = F - (F - C) * 0.5, cy = C - (F - C) * 0.35, outline: [number, number][] = [];
    for (let i = 0; i <= 4; i++) outline.push([vx - A, F - (F - mid) * (i / 4)]);
    for (let i = 1; i <= 22; i++) { const q = i / 22; outline.push([(1 - q) ** 2 * (vx - A) + 2 * q * (1 - q) * vx + q * q * (vx + A), (1 - q) ** 2 * mid + 2 * q * (1 - q) * cy + q * q * mid]); }
    for (let i = 1; i <= 4; i++) outline.push([vx + A, mid + (F - mid) * (i / 4)]);
    for (const [x, y] of outline) groove(s, [x, y, vx, vy], Math.max(1, u * 0.22), 0.55, 0.6);
    for (let j = 0; j < 46; j++) {
      const k = Math.pow(0.93, j), k2 = k * 0.965, o2 = j % 2;
      for (let i = o2; i < outline.length - 1; i += 2) { const [x, y] = outline[i], [x1, y1] = outline[i + 1], mx = (x + x1) / 2, my = (y + y1) / 2, ax = vx + (mx - vx) * k, ay = vy + (my - vy) * k, bx = vx + (mx - vx) * k2, by = vy + (my - vy) * k2; groove(s, [ax, ay, bx, by], Math.max(1, u * 0.2 * k), 0.45, 0.5); }
      s.c.save(); s.c.globalAlpha = 0.35; s.c.strokeStyle = 'rgb(20,14,12)'; s.c.lineWidth = Math.max(1, u * 0.18 * k); s.c.beginPath(); for (const [i, [x, y]] of outline.entries()) { const px = vx + (x - vx) * k, py = vy + (y - vy) * k; if (i) s.c.lineTo(px, py); else s.c.moveTo(px, py); } s.c.stroke(); s.c.restore();
    }
    // the bricks themselves: each one a little warmer or more sooted than the next
    for (let j = 0; j < 40; j++) { const k = Math.pow(0.93, j); for (let i = 0; i < outline.length - 1; i++) { if (hash(i * 7.1 + j * 3.3) > 0.4) continue; const [x, y] = outline[i], [x1, y1] = outline[i + 1], q = (f: number, kk: number): [number, number] => [vx + ((x + (x1 - x) * f) - vx) * kk, vy + ((y + (y1 - y) * f) - vy) * kk]; const c = hash(i + j * 13) > 0.5 ? 'rgba(150,80,50,0.12)' : 'rgba(10,8,8,0.16)'; s.c.fillStyle = c; s.c.beginPath(); s.c.moveTo(...q(0, k)); s.c.lineTo(...q(1, k)); s.c.lineTo(...q(1, k * 0.93)); s.c.lineTo(...q(0, k * 0.93)); s.c.fill(); } }
  }
  p.out.floor = H * 0.9;
  p.out.deep = 1; p.out.hand = [W * 0.6, H * 1.02];
  return { vx, vy, A, F, C, arch, at };
}
/** Darken by distance: each step deeper takes away some of what a light held at the viewer could give. */
function depth(p: P, b: Bore, fall: number, end: 'black' | 'sky' | 'none' = 'black', min = 0): void {
  // half steps, so the fall reads as a gradient and not as bands
  const { s } = p, keep = Math.sqrt(1 - fall);
  let left = 1;
  for (let i = 1; i <= 28; i++) {
    const k = 1 / (1 + i * 0.16);
    if (left * keep >= min) { tint(s, b.arch(k), `rgb(${keep * 255 | 0},${keep * 255 | 0},${keep * 255 | 0})`); left *= keep; }
    // a ring joint where one length of lining meets the next
    if (i % 4 === 0) { s.c.save(); s.c.globalAlpha = 0.25 * Math.pow(0.8, i / 2); s.c.strokeStyle = '#000'; s.c.lineWidth = Math.max(1, p.u * 0.4 * k); s.c.beginPath(); b.arch(k)(s.c); s.c.stroke(); s.c.restore(); }
  }
  const kEnd = 1 / (1 + 15 * 0.32);
  if (end === 'black') fill(s, b.arch(kEnd * 0.9), { col: 'rgb(0,0,0)', lift: 0.1 });
  if (end === 'sky') { s.c.save(); s.c.globalCompositeOperation = 'destination-out'; s.c.beginPath(); b.arch(kEnd * 0.6)(s.c); s.c.fill(); s.c.restore(); }
}
/** Rails and sleepers along the floor of a bore. */
function rails(p: P, b: Bore, gauge: number, col = 'rgb(66,54,46)', sleepers = true): void {
  const { s, u } = p;
  if (sleepers) for (let i = 0; i < 18; i++) { const k = 1 / (1 + i * 0.45), [x0, y] = b.at(k)(b.vx - gauge * 1.5, b.F), [x1] = b.at(k)(b.vx + gauge * 1.5, b.F); fill(s, rect(x0, y - u * 1.2 * k, x1 - x0, u * 1.6 * k), { col: 'rgb(54,44,34)', mat: 'wood', sx: u * 10 * k + 1, sy: u * 2, lift: 0.6 }); }
  for (const sd of [-1, 1]) rod(s, [b.vx + sd * gauge, b.F, b.vx + sd * u * 0.1, b.vy], Math.max(1, u * 0.7), col, 0.75);
}
/** Timber sets holding up the roof of a gallery: two legs and a cap, every few paces. */
function props(p: P, b: Bore, n: number, o: { broken?: number } = {}): void {
  const { s, u } = p;
  for (let i = n - 1; i >= 0; i--) {
    const k = 1 / (1 + i * 0.55 + 0.15), q = b.at(k), w = u * 2.6 * k;
    const [lx0, ly0] = q(b.vx - b.A * 0.88, b.F), [lx1, ly1] = q(b.vx - b.A * 0.76, b.C + (b.F - b.C) * 0.02), [rx0, ry0] = q(b.vx + b.A * 0.88, b.F), [rx1, ry1] = q(b.vx + b.A * 0.76, b.C + (b.F - b.C) * 0.02);
    const col = css([96, 78, 58], 0.9 + 0.2 * R(p, i));
    rod(s, [lx0, ly0, lx1, ly1], w, col, 0.9);
    if (!(o.broken && i === 0)) rod(s, [rx0, ry0, rx1, ry1], w, col, 0.9);
    else rod(s, [rx0, ry0, rx0 - u * 4 * k, ry0 - (ry0 - ry1) * 0.45], w, col, 0.9);
    rod(s, [lx1 - w, ly1 + w * 0.5, rx1 + w, ry1 + w * 0.5], w * 1.1, css([90, 72, 52]), 0.95);
  }
}
/** Still black water over the floor of a bore, up to `level` (0 the floor, 1 the crown). */
function water(p: P, b: Bore, level: number): void {
  const { s, W, H, u } = p, y = b.F - (b.F - b.C) * level;
  const surf: PathFn = (g) => { g.moveTo(-4, H + 4); g.lineTo(-4, y); g.lineTo(b.vx, b.vy + u * 1.2); g.lineTo(W + 4, y); g.lineTo(W + 4, H + 4); g.closePath(); };
  fill(s, surf, { col: 'rgb(10,12,12)', lift: 0.5 });
  s.r.save(); s.r.beginPath(); surf(s.r); s.r.clip(); s.r.fillStyle = gray(0.5); s.r.fillRect(0, 0, W, H); s.r.restore();
  // rings spreading slowly from where you stand, and the glint of the light along them
  for (let i = 1; i < 7; i++) { const rr = u * (6 + i * i * 2.4); s.c.strokeStyle = `rgba(150,160,160,${0.1 / i})`; s.c.lineWidth = Math.max(1, u * 0.2); s.c.beginPath(); s.c.ellipse(W * 0.58, H * 1.02, rr * 1.8, rr * 0.3, 0, Math.PI, Math.PI * 2); s.c.stroke(); }
  tint(s, surf, ramp(s.c, 0, b.vy, 0, H, [0, 'rgb(40,40,40)'], [1, 'rgb(255,255,255)']));
}

// ================================================================== the rooms
type Painter = (p: P) => void;
const ROOM: Record<string, Painter> = {
  hut(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => boards(p, x0, y0, x1, y1, [70, 54, 42], { upright: false, tar: true }), side: [60, 46, 36], ceil: [48, 38, 30], floor: (y, a, c) => boardFloor(p, y, a, c, [78, 62, 48]) });
    window_(p, { x: W * 0.38, y: u * 22, w: W * 0.16, h: u * 22 }, { bars: 1 });
    // the stove to the right, the cot to the left, the desk under the window, squared to the wall
    potStove(p, W * 0.76, b.floor + u * 3, 1.5, has('stove'), b.top);
    p.fx = has('stove') ? W * 0.78 : W * 0.5;
    bunk(p, W * 0.1, b.floor - u * 6, W * 0.2, { blanket: [74, 70, 60] });
    hung(p, W * 0.66, u * 26, [32, 42, 62], 'cap');
    table(p, W * 0.34, b.floor - u * 15, W * 0.24, u * 15, [76, 60, 44], { drawers: 2 });
    // the log book, open; the spirit burner on the corner of the desk
    fill(p.s, poly(W * 0.42, b.floor - u * 15.4, W * 0.5, b.floor - u * 15.6, W * 0.505, b.floor - u * 14.8, W * 0.415, b.floor - u * 14.6), { col: 'rgb(196,188,166)', mat: 'grime', sx: u * 6, sy: u * 6, lift: 1 });
    groove(p.s, [W * 0.46, b.floor - u * 15.5, W * 0.46, b.floor - u * 14.7], Math.max(1, u * 0.2), 0.5, 0.3);
    scrawl(p, W * 0.425, b.floor - u * 15.3, W * 0.03, 2, 'rgba(40,40,60,0.6)', u * 0.25);
    if (has('burner')) {
      const bx = W * 0.545, by = b.floor - u * 15.2;
      fill(p.s, rect(bx - u * 1.2, by - u * 1.8, u * 2.4, u * 1.8, u * 0.3), { col: 'rgb(140,126,90)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 });
      p.out.lamps.push({ x: bx, y: by - u * 2.4, z: 0.08, c: [0.35, 0.5, 1], power: 0.7, reach: 0.14, flicker: 0.4 });
    }
    if (has('radu')) seated(p.s, 'radu', W * 0.31, b.floor, u * 8, has('away') ? -1 : 1, u, p.fx);
  },
  store(p) {
    const { W, u, has, m } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => bricks(p, x0, y0, x1, y1, [120, 74, 54], { lime: 0.0 }), side: [110, 72, 54], sideMat: 'stone', ceil: [44, 36, 30], floor: (y, a, c) => earthFloor(p, y, [70, 62, 52]) });
    // the split door on the left: its top half open on the yard
    const d = { x: W * 0.12, y: b.floor - u * 50, w: W * 0.12, h: u * 50 };
    door(p, { ...d, h: d.h * 0.5 }, { open: 1, out: true, frame: [60, 46, 34] });
    door(p, { ...d, y: d.y + d.h * 0.5, h: d.h * 0.5 }, { col: [72, 58, 44] });
    p.out.win = { x: d.x, y: d.y, w: d.w, h: d.h * 0.5 }; p.out.sky.push({ x: d.x + d.w / 2, y: d.y + d.h * 0.25, z: 0.3, reach: 0.7, k: 1 });
    // the board of painted outlines: each tool's white shape, the tool in it where it still hangs
    const bx = W * 0.32, by = u * 20, bw = W * 0.4, bh = u * 30;
    fill(p.s, rect(bx, by, bw, bh), { col: 'rgb(56,62,52)', mat: 'wood', sx: u * 60, sy: u * 8, lift: 0.7 });
    const out = (path: PathFn): void => { p.s.c.save(); p.s.c.strokeStyle = 'rgba(214,212,200,0.75)'; p.s.c.lineWidth = Math.max(1, u * 0.35); p.s.c.beginPath(); path(p.s.c); p.s.c.stroke(); p.s.c.restore(); };
    const saw: PathFn = (g) => { g.moveTo(bx + u * 3, by + u * 12); g.quadraticCurveTo(bx + bw * 0.2, by + u * 1, bx + bw * 0.38, by + u * 12); g.lineTo(bx + u * 3, by + u * 12); };
    out(saw);
    if (has('saw')) { rod(p.s, [bx + u * 3, by + u * 12, bx + bw * 0.38, by + u * 12], Math.max(1, u * 0.45), 'rgb(120,120,116)', 0.9); p.s.c.save(); p.s.c.strokeStyle = 'rgb(140,70,40)'; p.s.c.lineWidth = u * 0.9; p.s.c.beginPath(); p.s.c.moveTo(bx + u * 3, by + u * 12); p.s.c.quadraticCurveTo(bx + bw * 0.2, by + u * 1, bx + bw * 0.38, by + u * 12); p.s.c.stroke(); p.s.c.restore(); }
    const ax = bx + bw * 0.52, ay = by + u * 2;
    const axe: PathFn = (g) => { g.moveTo(ax, ay); g.lineTo(ax + u * 1.2, ay); g.lineTo(ax + u * 1.2, ay + u * 24); g.lineTo(ax, ay + u * 24); g.closePath(); g.moveTo(ax - u * 3, ay + u * 0.5); g.lineTo(ax + u * 1.2, ay + u * 0.5); g.lineTo(ax + u * 1.2, ay + u * 4.5); g.lineTo(ax - u * 3, ay + u * 5.5); g.closePath(); };
    out(axe);
    if (has('axe')) { fill(p.s, rect(ax, ay, u * 1.2, u * 24), { col: 'rgb(150,120,84)', mat: 'wood', sx: u * 2, sy: u * 20, rot: 1.57, lift: 0.95 }); fill(p.s, poly(ax - u * 3, ay + u * 0.5, ax + u * 1.2, ay + u * 0.5, ax + u * 1.2, ay + u * 4.5, ax - u * 3, ay + u * 5.5), { col: 'rgb(70,70,72)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 1 }); }
    // cant hooks still in their shapes, and the empty ones
    for (let i = 0; i < 4; i++) { const x = bx + bw * (0.66 + i * 0.085), full = i % 3 === 1; const ch: PathFn = (g) => { g.moveTo(x, by + u * 2); g.lineTo(x, by + u * 27); g.moveTo(x, by + u * 8); g.quadraticCurveTo(x + u * 4, by + u * 6, x + u * 3, by + u * 12); }; out(ch); if (full) { rod(p.s, [x, by + u * 2, x, by + u * 27], u * 0.9, 'rgb(120,96,70)', 0.95); rod(p.s, [x, by + u * 8, x + u * 3.4, by + u * 9, x + u * 3, by + u * 12], u * 0.5, 'rgb(60,58,56)', 1); } }
    // the bench and its drawers, the board rack along the right wall, offcuts by the door
    table(p, W * 0.3, b.floor - u * 14, W * 0.44, u * 14, [84, 66, 48], { drawers: 4, open: has('drawers') });
    const rx = W * 0.79;
    for (const y of [u * 24, u * 40, u * 56]) rod(p.s, [rx, y, W * 0.9, y - u * 2], u * 1.2, 'rgb(70,56,42)', 0.9);
    const nb = m.n.boards ?? 3;
    for (let i = 0; i < nb * 3; i++) { const y = u * (54 - i * 1.6 - Math.floor(i / 3) * 2.5); fill(p.s, poly(rx - u, y, W * 0.905, y - u * 2.2, W * 0.905, y - u * 0.9, rx - u, y + u * 1.3), { col: css(mixc([168, 136, 96], [130, 104, 72], R(p, i))), mat: 'wood', sx: u * 60, sy: u * 3, lift: 0.9 }); }
    if (has('offcuts')) for (let i = 0; i < 6; i++) { const x = W * (0.24 + i * 0.012), h = u * (5 + 6 * R(p, i + 70)); fill(p.s, poly(x, b.floor + u * 3, x + u * 1.4, b.floor + u * 3, x + u * 2 + h * 0.2, b.floor + u * 3 - h, x + u * 0.6 + h * 0.2, b.floor + u * 3 - h), { col: 'rgb(150,120,86)', mat: 'wood', sx: u * 3, sy: u * 20, rot: 1.57, lift: 0.9 }); }
  },
  foreman(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => plaster(p, rect(x0, y0, x1 - x0, y1 - y0), [176, 170, 152]), side: [150, 144, 128], sideMat: 'grime', ceil: [64, 52, 40], floor: (y, a, c) => boardFloor(p, y, a, c, [86, 68, 50]) });
    // the tiled stove in the corner: green and brown tiles, each pressed with a small fir tree
    const sx = W * 0.7, sw = W * 0.17, sTop = u * 20;
    castShadow(p.s, sx + sw / 2, b.floor, sw * 0.6, b.floor - sTop, sx, 0.5);
    for (let row = 0, y = sTop; y < b.floor - u * 2; row++, y += u * 5.2) for (let i = 0; i < 4; i++) {
      const tx = sx + (sw * i) / 4, c: RGB = (row + i) % 3 === 0 ? [70, 96, 60] : [96, 72, 48];
      fill(p.s, rect(tx + u * 0.2, y + u * 0.2, sw / 4 - u * 0.4, u * 4.8, u * 0.4), { col: css(c), mat: 'stone', sx: u * 6, sy: u * 6, lift: 0.8 });
      shape(p.s, rect(tx + u * 0.2, y + u * 0.2, sw / 4 - u * 0.4, u * 4.8), glowStops(p.s.r, tx + sw / 8, y + u * 2.6, u * 3, [0, gray(1)], [1, gray(0.6)]));
      const fx = tx + sw / 8, fy = y + u * 3.8; groove(p.s, [fx, fy, fx, fy - u * 2.6, fx - u * 1.1, fy - u * 0.8, fx, fy - u * 2.6, fx + u * 1.1, fy - u * 0.8], Math.max(1, u * 0.15), 0.4, 0.5);
    }
    fill(p.s, rect(sx - u * 0.8, sTop - u * 1.6, sw + u * 1.6, u * 1.8), { col: 'rgb(84,66,48)', mat: 'stone', sx: u * 6, sy: u * 6, lift: 0.95 });
    const dx = sx + sw * 0.35, dy = b.floor - u * 13, dw = sw * 0.3, dh = u * 5;
    fill(p.s, rect(dx, dy, dw, dh, u * 0.3), { col: has('stove') ? 'rgb(8,5,3)' : 'rgb(32,30,28)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.5 });
    if (has('stove')) p.out.fire = { x: dx + dw / 2, y: dy + dh, hw: dw / 2, h: dh };
    p.fx = has('stove') ? dx + dw / 2 : W * 0.5;
    window_(p, { x: W * 0.3, y: u * 22, w: W * 0.15, h: u * 22 }, { bars: 1, col: [60, 76, 60] });
    table(p, W * 0.26, b.floor - u * 14, W * 0.24, u * 14, [80, 60, 42], { drawers: 2 });
    if (has('ledger')) { fill(p.s, rect(W * 0.32, b.floor - u * 15.6, W * 0.1, u * 1.2, u * 0.2), { col: 'rgb(40,70,50)', mat: 'cloth', sx: u * 4, sy: u * 4, lift: 1 }); fill(p.s, rect(W * 0.33, b.floor - u * 16.2, W * 0.08, u * 0.7), { col: 'rgb(200,192,168)', lift: 1 }); }
    // the door to the yard, the ring of nails above it, the ash line broken where you stepped
    const d = { x: W * 0.13, y: b.floor - u * 46, w: W * 0.09, h: u * 46 };
    door(p, d, { col: [70, 56, 42] });
    nail(p, d.x + d.w / 2, d.y - u * 4);
    if (has('ring')) { p.s.c.save(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, x = d.x + d.w / 2 + Math.cos(a) * u * 1.8, y = d.y - u * 1.6 + Math.sin(a) * u * 1.8; fill(p.s, rect(x - u * 0.25, y - u * 0.6, u * 0.5, u * 1.2), { col: i === 4 ? 'rgb(176,176,170)' : 'rgb(90,54,32)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 1 }); } p.s.c.restore(); }
    for (let i = 0; i <= 14; i++) { if (i === 6 || i === 7) continue; const x = d.x - u + (i / 14) * (d.w + u * 2); fill(p.s, oval(x, b.floor + u * 1.2, u * 0.8, u * 0.3), { col: 'rgb(140,136,128)', lift: 0.55 }); }
  },
  bunkhouse(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => boards(p, x0, y0, x1, y1, [84, 66, 50]), side: [76, 60, 46], ceil: [50, 40, 32], floor: (y, a, c) => boardFloor(p, y, a, c, [80, 64, 48]), inset: 0.06 });
    window_(p, { x: W * 0.46, y: u * 20, w: W * 0.08, h: u * 12 });
    // bunks two high along the back wall, a pair of boots under each
    for (let i = 0; i < 4; i++) {
      const x = W * (0.08 + i * 0.235) + (i >= 2 ? W * 0.02 : 0), w = W * 0.18;
      if (i === 2) continue;
      for (const y of [b.floor - u * 6, b.floor - u * 26]) bunk(p, x, y, w, { blanket: [80, 74, 64], tossed: has('bunks') });
      for (const dx of [0.4, 0.55]) fill(p.s, poly(x + w * dx, b.floor + u * 1, x + w * dx + u * 2.6, b.floor + u * 1, x + w * dx + u * 2.4, b.floor - u * 2, x + w * dx + u * 0.8, b.floor - u * 3.6, x + w * dx, b.floor - u * 3.6), { col: 'rgb(36,30,26)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.9 });
    }
    // the lockers in the gap, doors hanging open once they have been gone through
    for (let i = 0; i < 3; i++) { const x = W * (0.555 + i * 0.045), y = b.floor - u * 36; fill(p.s, rect(x, y, W * 0.04, u * 36), { col: 'rgb(70,76,70)', mat: 'iron', sx: u * 4, sy: u * 30, lift: 0.8 }); if (has('lockers')) { fill(p.s, rect(x + u * 0.4, y + u * 0.4, W * 0.04 - u * 0.8, u * 35), { col: 'rgb(10,10,9)', lift: 0.4 }); fill(p.s, poly(x, y, x - W * 0.018, y + u * 1, x - W * 0.018, y + u * 35, x, y + u * 36), { col: 'rgb(60,66,60)', mat: 'iron', sx: u * 4, sy: u * 30, lift: 0.95 }); } else for (let k = 0; k < 5; k++) groove(p.s, [x + u, y + u * (3 + k * 1.2), x + W * 0.04 - u, y + u * (3 + k * 1.2)], Math.max(1, u * 0.2), 0.6, 0.6); }
    // the table between the rows, cards dealt for four
    const tx = W * 0.3, ty = b.floor + u * 6, tw = W * 0.4;
    table(p, tx, ty - u * 13, tw, u * 13, [96, 76, 54]);
    for (let i = 0; i < 4; i++) { const cx = tx + tw * (0.15 + i * 0.23), cy = ty - u * 13.6; for (let k = 0; k < 5; k++) fill(p.s, rect(cx + k * u * 0.35, cy - u * 0.2, u * 2, u * 0.5), { col: has('turned') && k > 1 ? 'rgb(214,208,196)' : 'rgb(120,40,36)', lift: 1 }); }
    if (has('deck')) fill(p.s, rect(tx + tw * 0.46, ty - u * 14.4, u * 2, u * 1.2), { col: 'rgb(120,40,36)', lift: 1 });
    stool(p, tx - u * 2, ty + u * 2); stool(p, tx + tw + u * 2, ty + u * 2);
    p.fx = W * 0.5;
  },
  shop(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => plaster(p, rect(x0, y0, x1 - x0, y1 - y0), [150, 138, 116]), side: [130, 120, 100], sideMat: 'grime', ceil: [70, 58, 46], floor: (y, a, c) => boardFloor(p, y, a, c, [90, 72, 54]) });
    // the shop window on the left, the gold letters backwards from in here
    const w = { x: W * 0.12, y: u * 18, w: W * 0.2, h: u * 32 };
    window_(p, w, { bars: 2, col: [30, 28, 26] });
    fill(p.s, rect(w.x, w.y + u, w.w, u * 3), { col: 'rgb(16,14,12)', lift: 0.6 });
    for (let i = 0; i < 9; i++) fill(p.s, rect(w.x + u + i * w.w / 9.6, w.y + u * 1.6, w.w / 14, u * 1.8), { col: 'rgb(170,140,70)', lift: 0.7 });
    // the painted backdrop: a lake, hills, a sky gone brown with smoke and years
    const bdx = W * 0.4, bdy = u * 16, bdw = W * 0.3, bdh = u * 44;
    fill(p.s, rect(bdx, bdy, bdw, bdh), { col: 'rgb(150,156,150)', mat: 'cloth', sx: u * 6, sy: u * 6, lift: 0.6 });
    fill(p.s, poly(bdx, bdy + bdh * 0.55, bdx + bdw * 0.3, bdy + bdh * 0.35, bdx + bdw * 0.6, bdy + bdh * 0.5, bdx + bdw, bdy + bdh * 0.4, bdx + bdw, bdy + bdh * 0.62, bdx, bdy + bdh * 0.62), { col: 'rgb(80,98,82)', mat: 'cloth', sx: u * 6, sy: u * 6, lift: 0.6 });
    fill(p.s, rect(bdx, bdy + bdh * 0.62, bdw, bdh * 0.2), { col: 'rgb(110,130,140)', mat: 'cloth', sx: u * 6, sy: u * 6, lift: 0.6 });
    tint(p.s, rect(bdx, bdy, bdw, bdh), ramp(p.s.c, 0, bdy, 0, bdy + bdh, [0, 'rgb(170,150,120)'], [1, 'rgb(220,210,190)']));
    for (let i = 0; i < 7; i++) groove(p.s, [bdx + bdw * (i / 6), bdy + bdh, bdx + bdw * (i / 6) + u * 0.5, bdy + bdh + u * 2], Math.max(1, u * 0.25), 0.4, 0.5);
    chair(p, bdx + bdw * 0.5, b.floor + u * 2, [70, 40, 34]);
    // she sat here for her father once; she sits here now while you look
    if (has('anca')) seated(p.s, 'anca', bdx + bdw * 0.5, b.floor + u * 2, u * 8, 1, u, W * 0.5);
    // the drawers with their labels, the back room door ajar, the crate under its dust sheet
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = W * (0.74 + c * 0.05), y = u * (26 + r * 7); fill(p.s, rect(x, y, W * 0.048, u * 6.6), { col: 'rgb(84,64,46)', mat: 'wood', sx: u * 6, sy: u * 6, lift: 0.85 }); fill(p.s, rect(x + u * 1.2, y + u * 1.2, W * 0.03, u * 1.4), { col: 'rgb(200,194,176)', lift: 0.9 }); }
    if (has('crate')) { const x = W * 0.62, y = b.floor + u * 8; fill(p.s, poly(x - u * 8, y, x - u * 7, y - u * 9, x + u * 6, y - u * 9.6, x + u * 8, y), { col: 'rgb(168,162,148)', mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.9 }); for (let i = 0; i < 4; i++) groove(p.s, [x - u * (5 - i * 3), y - u * 9, x - u * (6 - i * 3.4), y], Math.max(1, u * 0.2), 0.2, 0.4); }
    p.fx = W * 0.5;
  },
  dispensary(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => plaster(p, rect(x0, y0, x1 - x0, y1 - y0), [196, 196, 186], { stain: 0.6 }), side: [176, 176, 166], sideMat: 'grime', ceil: [150, 150, 140], floor: (y, a, c) => { boardFloor(p, y, a, c, [92, 84, 72]); } });
    window_(p, { x: W * 0.42, y: u * 20, w: W * 0.13, h: u * 24 }, { bars: 1, col: [180, 180, 172] });
    // glass-fronted cabinet of bottles; the iron bed by the stove, blanket turned back, a cup on the chair
    const cx = W * 0.13, cy = u * 18, cw = W * 0.17, ch = u * 52;
    fill(p.s, rect(cx, cy, cw, ch), { col: 'rgb(200,200,192)', mat: 'grime', sx: u * 10, sy: u * 10, lift: 0.8 });
    for (let r = 0; r < 4; r++) { shelf(p, cx + u, cx + cw - u, cy + u * (11 + r * 11), [190, 190, 182]); for (let i = 0; i < 6; i++) { if (R(p, r * 9 + i) < 0.3) continue; const bx = cx + u * 2 + i * cw / 6.5, bh = u * (3 + 3 * R(p, r * 7 + i)); fill(p.s, rect(bx, cy + u * (11 + r * 11) - bh, u * 1.8, bh, u * 0.4), { col: R(p, i + r) > 0.5 ? 'rgb(70,50,30)' : 'rgb(56,80,90)', lift: 0.9 }); } }
    potStove(p, W * 0.76, b.floor + u * 1, 0.8, false, b.top);
    const bx = W * 0.56;
    rod(p.s, [bx, b.floor, bx, b.floor - u * 14], u * 0.6, 'rgb(40,40,40)', 0.9); rod(p.s, [bx + W * 0.16, b.floor, bx + W * 0.16, b.floor - u * 10], u * 0.6, 'rgb(40,40,40)', 0.9);
    bunk(p, bx, b.floor - u * 6, W * 0.16, { blanket: [150, 140, 120], legs: u * 6, col: [44, 44, 44], dent: true });
    chair(p, W * 0.73 - u * 2, b.floor + u * 4, [86, 70, 52]);
    paintThing(p.s, 'cup', lookOf('cup'), W * 0.73 - u * 2, b.floor - u * 1.2, u, 1, 100, p.fx);
    table(p, W * 0.33, b.floor - u * 14 + u * 6, W * 0.16, u * 14, [80, 64, 48], { drawers: 1 });
    if (has('bag')) { const x = W * 0.38, y = b.floor + u * 6; fill(p.s, rect(x, y - u * 5, u * 8, u * 5, u * 1), { col: 'rgb(54,36,26)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.85 }); rod(p.s, [x + u * 2, y - u * 5, x + u * 4, y - u * 7.5, x + u * 6, y - u * 5], u * 0.5, 'rgb(40,28,20)', 0.9); }
    if (!has('inside')) { // seen from the doorstep: the frame close on either side
      for (const [x0, x1] of [[0, W * 0.07], [W * 0.93, W]]) fill(p.s, rect(x0, 0, x1 - x0, p.H), { col: 'rgb(60,90,70)', mat: 'wood', sx: u * 8, sy: u * 60, rot: 1.57, lift: 0.9 });
    }
    p.fx = W * 0.5;
  },
  kitchen(p) {
    const { W, u } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => plaster(p, rect(x0, y0, x1 - x0, y1 - y0), [200, 196, 184], { stain: 0.5 }), side: [180, 176, 166], sideMat: 'grime', ceil: [80, 66, 52], floor: (y, a, c) => boardFloor(p, y, a, c, [96, 78, 58]) });
    window_(p, { x: W * 0.2, y: u * 20, w: W * 0.13, h: u * 22 }, { bars: 1, col: [60, 90, 70] });
    fill(p.s, rect(W * 0.19, u * 18, W * 0.15, u * 2.4), { col: 'rgb(170,60,56)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.9 });
    potStove(p, W * 0.72, b.floor + u * 2, 0.9, true, b.top);
    p.fx = W * 0.72;
    table(p, W * 0.36, b.floor - u * 14, W * 0.18, u * 14, [92, 72, 52], { cloth: [180, 176, 160] });
    paintThing(p.s, 'cup', lookOf('cup'), W * 0.42, b.floor - u * 14.4, u, 1, 100, p.fx);
    fill(p.s, oval(W * 0.48, b.floor - u * 14.6, u * 2.2, u * 0.5), { col: 'rgb(200,196,186)', lift: 1 });
    hung(p, W * 0.88, u * 30, [104, 104, 102], 'coat');
    seated(p.s, 'ilinca', W * 0.62, b.floor + u * 2, u * 8, 1, u, p.fx);
  },
  winding(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => bricks(p, x0, y0, x1, y1, [110, 70, 52], { lime: 0.15 }), side: [100, 66, 50], sideMat: 'stone', ceil: [40, 36, 34], floor: (y, a, c) => earthFloor(p, y, [56, 50, 44]) });
    window_(p, { x: W * 0.14, y: u * 20, w: W * 0.12, h: u * 26 }, { bars: 2, col: [44, 44, 42] });
    // the drum, tall as a door, wound with rope; the engine frame in its grease
    const dx = W * 0.5, dy = b.floor - u * 26, r = u * 24;
    castShadow(p.s, dx, b.floor, r, r * 2, W * 0.2, 0.5);
    fill(p.s, rect(dx - W * 0.16, b.floor - u * 8, W * 0.32, u * 8), { col: 'rgb(40,40,38)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.8 });
    fill(p.s, rect(dx - r * 1.2, dy - r, r * 2.4, r * 2), { col: 'rgb(54,50,46)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.8 });
    for (let i = 0; i < 16; i++) groove(p.s, [dx - r * 1.2, dy - r + (i + 0.5) * r * 2 / 16, dx + r * 1.2, dy - r + (i + 0.5) * r * 2 / 16], Math.max(1, u * 0.5), 0.6, 0.6);
    shape(p.s, rect(dx - r * 1.2, dy - r, r * 2.4, r * 2), ramp(p.s.r, 0, dy - r, 0, dy + r, [0, gray(0.3)], [0.45, gray(1)], [1, gray(0.3)]));
    for (const sd of [-1, 1]) { fill(p.s, oval(dx + sd * r * 1.25, dy, u * 3, r * 1.1), { col: 'rgb(46,44,42)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.9 }); }
    tint(p.s, rect(dx - W * 0.2, b.floor - u * 3, W * 0.4, u * 4), 'rgba(30,28,24,1)');
    // the depth dial: pointer at the very bottom; the winder's slate; the brake lever
    const gx = W * 0.79, gy = u * 30;
    fill(p.s, oval(gx, gy, u * 5.5, u * 5.5), { col: 'rgb(190,184,164)', lift: 0.8 }); fill(p.s, oval(gx, gy, u * 6.2, u * 6.2), { col: 'rgb(130,100,50)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.85 }); fill(p.s, oval(gx, gy, u * 5.4, u * 5.4), { col: 'rgb(196,190,170)', lift: 0.8 });
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 1.5 * (i / 10)); groove(p.s, [gx + Math.cos(a) * u * 4.4, gy + Math.sin(a) * u * 4.4, gx + Math.cos(a) * u * 5, gy + Math.sin(a) * u * 5], Math.max(1, u * 0.15), 0.8, 0.3); }
    rod(p.s, [gx, gy, gx + Math.cos(Math.PI * 2.25) * u * 4.2, gy + Math.sin(Math.PI * 2.25) * u * 4.2], Math.max(1, u * 0.35), 'rgb(150,110,40)', 1);
    if (has('slate')) { fill(p.s, rect(W * 0.72, u * 42, W * 0.1, u * 12, u * 0.3), { col: 'rgb(40,44,46)', mat: 'stone', sx: u * 6, sy: u * 6, lift: 0.85 }); scrawl(p, W * 0.73, u * 44.5, W * 0.08, 6, 'rgba(210,210,200,0.55)', u * 1.4); }
    rod(p.s, [W * 0.3, b.floor, W * 0.33, b.floor - u * 20], u * 1.4, 'rgb(50,48,46)', 0.9);
    fill(p.s, oval(W * 0.33, b.floor - u * 20.5, u * 1.5, u * 1.5), { col: 'rgb(40,38,36)', lift: 1 });
    p.fx = W * 0.2;
  },
  lamproom(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => bricks(p, x0, y0, x1, y1, [116, 76, 56], { lime: 0.25 }), side: [104, 70, 54], sideMat: 'stone', ceil: [40, 36, 34], floor: (y, a, c) => earthFloor(p, y, [60, 56, 50]) });
    const w = { x: W * 0.12, y: u * 22, w: W * 0.11, h: u * 22 };
    window_(p, w, { bars: 2, col: [44, 44, 42] });
    // the signal lamp on the sill, its blue glass still in it
    const lx = w.x + w.w * 0.5, ly = w.y + w.h + u * 1.2;
    fill(p.s, rect(lx - u * 1.6, ly - u * 6, u * 3.2, u * 6, u * 0.4), { col: 'rgb(40,40,40)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 });
    fill(p.s, oval(lx, ly - u * 3.4, u * 1.1, u * 1.4), { col: has('signal') ? 'rgb(50,80,170)' : 'rgb(14,14,14)', lift: 0.85 });
    // racks of lamps, one missing from the end once you have taken it
    for (let r = 0; r < 3; r++) { const y = u * (30 + r * 13); shelf(p, W * 0.28, W * 0.58, y, [70, 60, 50]); for (let i = 0; i < 10; i++) { if (r === 0 && i === 9 && !has('lamp')) continue; const x = W * 0.29 + i * W * 0.029; fill(p.s, rect(x, y - u * 5, u * 2.2, u * 5, u * 0.4), { col: 'rgb(150,120,60)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); fill(p.s, rect(x + u * 0.3, y - u * 3.4, u * 1.6, u * 1.6), { col: 'rgb(60,60,58)', lift: 0.85 }); rod(p.s, [x + u * 1.1, y - u * 5, x + u * 1.1, y - u * 6.2], Math.max(1, u * 0.2), 'rgb(80,70,50)', 0.9); } }
    // the board of numbered hooks, a brass tag on every one; seventeen dark and beaded
    const hx = W * 0.62, hy = u * 22;
    fill(p.s, rect(hx, hy, W * 0.26, u * 30), { col: 'rgb(70,56,42)', mat: 'wood', sx: u * 40, sy: u * 8, lift: 0.75 });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const n = r * 8 + i + 1, x = hx + u * 2 + i * W * 0.031, y = hy + u * (3 + r * 7); nail(p, x, y); fill(p.s, oval(x, y + u * 1.8, u * 0.9, u * 0.9), { col: n === 17 && has('drip') ? 'rgb(50,40,30)' : 'rgb(170,140,70)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 1 }); if (n === 17 && has('drip')) fill(p.s, oval(x, y + u * 3.2, u * 0.25, u * 0.4), { col: 'rgb(30,30,32)', lift: 1 }); }
    table(p, W * 0.3, b.floor - u * 13 + u * 5, W * 0.34, u * 13, [80, 66, 50]);
    if (has('tins')) for (let i = 0; i < 3; i++) paintThing(p.s, 'carbide', lookOf('carbide'), W * (0.36 + i * 0.05), b.floor - u * 8.4, u, 1, 100, p.fx);
    p.fx = W * 0.17;
  },
  minecabin(p) {
    const { W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => boards(p, x0, y0, x1, y1, [78, 62, 46]), side: [70, 56, 42], ceil: [40, 32, 26], floor: (y) => earthFloor(p, y, [44, 40, 36]), inset: 0.14 });
    // the door in the middle, the saint in her niche over it
    const d = { x: W * 0.43, y: b.floor - u * 44, w: W * 0.12, h: u * 44 };
    door(p, d, { col: [70, 56, 42] });
    const nx = d.x + d.w / 2, ny = d.y - u * 9;
    fill(p.s, rect(nx - u * 4, ny - u * 6, u * 8, u * 9), { col: 'rgb(10,9,8)', lift: 0.3 });
    fill(p.s, rect(nx - u * 2.4, ny - u * 5, u * 4.8, u * 6.4, u * 0.3), { col: 'rgb(150,146,136)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.85 });
    fill(p.s, rect(nx - u * 1.8, ny - u * 4.4, u * 3.6, u * 5.2), { col: 'rgb(120,70,50)', lift: 0.8 });
    fill(p.s, oval(nx, ny - u * 2.8, u * 0.8, u * 0.9), { col: 'rgb(190,160,120)', lift: 0.85 });
    candle(p, nx + u * 3, ny + u * 2.8, has('saint') ? u * 1.4 : u * 0.3, has('saint'));
    table(p, W * 0.17, b.floor - u * 14, W * 0.2, u * 14, [80, 64, 48], { drawers: 1 });
    fill(p.s, rect(W * 0.22, b.floor - u * 15.2, W * 0.07, u * 1), { col: 'rgb(60,50,40)', mat: 'cloth', sx: u * 4, sy: u * 4, lift: 1 });
    fill(p.s, rect(W * 0.6, b.floor - u * 7, W * 0.24, u * 1.6), { col: 'rgb(84,66,48)', mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.9 });
    for (const x of [0.61, 0.82]) rod(p.s, [W * x, b.floor - u * 5.4, W * x, b.floor], u * 1, 'rgb(70,54,40)', 0.85);
    nail(p, W * 0.72, u * 26);
    p.out.hand = [W * 0.55, p.H * 1.02];
    p.fx = W * 0.5;
  },
  cell(p) {
    const { W, H, u, has } = p;
    const clay: RGB = [120, 84, 60];
    const b = shell(p, { wall: (x0, y0, x1, y1) => plaster(p, rect(x0, y0, x1 - x0, y1 - y0), clay, { stain: 1.4, lift: 0.55 }), side: [104, 74, 54], sideMat: 'grime', ceil: [46, 40, 30], floor: (y) => earthFloor(p, y, [70, 54, 40]), top: u * 16 });
    // the turf roof: roots hanging through between the poles
    for (let i = 0; i < 26; i++) { const x = W * R(p, i + 600), l = u * (2 + 7 * R(p, i + 610)); rod(p.s, [x, 0, x + (R(p, i + 620) - 0.5) * u * 2, l], Math.max(1, u * 0.18), 'rgb(60,48,36)', 0.6); }
    // the oak door, open on the day, on the left wall
    const d = { x: W * 0.02, y: H * 0.18, w: W * 0.06, h: H * 0.7 };
    p.s.c.clearRect(d.x, d.y, d.w, d.h); p.s.r.fillStyle = gray(0.3); p.s.r.fillRect(d.x, d.y, d.w, d.h);
    fill(p.s, poly(d.x + d.w, d.y, d.x + d.w + W * 0.03, d.y + u * 2, d.x + d.w + W * 0.03, d.y + d.h + u * 3, d.x + d.w, d.y + d.h), { col: 'rgb(74,58,40)', mat: 'wood', sx: u * 8, sy: u * 70, rot: 1.57, lift: 0.95 });
    p.out.win = d; p.out.sky.push({ x: d.x + d.w, y: d.y + d.h * 0.5, z: 0.25, reach: 0.65, k: 1.2 });
    // the hide across the back, and the fireplace with its black stone
    fill(p.s, poly(W * 0.58, b.top + u * 2, W * 0.9, b.top + u * 1, W * 0.9, b.floor - u * 1, W * 0.6, b.floor), { col: 'rgb(92,70,50)', mat: 'cloth', sx: u * 5, sy: u * 5, lift: 0.75 });
    for (let i = 0; i < 5; i++) groove(p.s, [W * (0.62 + i * 0.06), b.top + u * 2, W * (0.62 + i * 0.06) + u, b.floor - u], Math.max(1, u * 0.3), 0.3, 0.4);
    const fx = W * 0.42, fy = b.floor;
    fill(p.s, poly(fx - u * 12, fy, fx - u * 10, fy - u * 22, fx + u * 10, fy - u * 22, fx + u * 12, fy), { col: 'rgb(90,70,54)', mat: 'stone', sx: u * 8, sy: u * 8, lift: 0.7 });
    fill(p.s, poly(fx - u * 7, fy, fx - u * 6, fy - u * 12, fx + u * 6, fy - u * 12, fx + u * 7, fy), { col: 'rgb(8,6,5)', lift: 0.35 });
    fill(p.s, oval(fx, fy - u * 1.2, u * 5, u * 1.4), { col: 'rgb(16,16,18)', mat: 'stone', sx: u * 4, sy: u * 4, lift: 0.6 });
    if (has('fire')) { p.out.fire = { x: fx, y: fy - u * 1.6, hw: u * 5, h: u * 9 }; p.fx = fx; } else p.fx = W * 0.05;
    // herbs gone to dust, hung from the poles while they last
    if (has('herbs')) for (let i = 0; i < 5; i++) { const x = W * (0.2 + i * 0.05); rod(p.s, [x, 0, x, u * 8], Math.max(1, u * 0.15), 'rgb(60,50,40)', 0.6); fill(p.s, poly(x - u * 1.2, u * 8, x + u * 1.2, u * 8, x + u * 0.4, u * 15, x - u * 0.4, u * 15), { col: 'rgb(98,92,64)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.7 }); }
    // the bed-shelf cut into the clay, the blanket on it while it lasts; the stool
    fill(p.s, rect(W * 0.12, b.floor - u * 12, W * 0.18, u * 4), { col: css(clay, 0.85), mat: 'grime', sx: u * 10, sy: u * 4, lift: 0.85 });
    fill(p.s, rect(W * 0.12, b.floor - u * 8, W * 0.18, u * 8), { col: css(clay, 0.6), mat: 'grime', sx: u * 10, sy: u * 4, lift: 0.7 });
    if (has('blanket')) fill(p.s, poly(W * 0.15, b.floor - u * 12, W * 0.28, b.floor - u * 12.4, W * 0.29, b.floor - u * 9, W * 0.16, b.floor - u * 9), { col: 'rgb(110,90,70)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.95 });
    stool(p, W * 0.33, b.floor + u * 8, 1.1);
  },
  niche(p) {
    const { W, H, u, has } = p;
    plaster(p, rect(0, 0, W, H), [112, 80, 58], { stain: 1.2, lift: 0.6 });
    // a niche the size of a bread oven, its clay hardened and blackened by old fire
    const nx = W * 0.5, ny = H * 0.82, nw = W * 0.36, nh = H * 0.62;
    const mouth: PathFn = (g) => { g.moveTo(nx - nw / 2, ny); g.lineTo(nx - nw / 2, ny - nh * 0.55); g.quadraticCurveTo(nx, ny - nh * 1.3, nx + nw / 2, ny - nh * 0.55); g.lineTo(nx + nw / 2, ny); g.closePath(); };
    fill(p.s, mouth, { col: 'rgb(40,30,24)', mat: 'grime', sx: u * 14, sy: u * 14, lift: 0.3 });
    tint(p.s, mouth, glowStops(p.s.c, nx, ny - nh * 0.4, nw * 0.7, [0, 'rgb(150,140,130)'], [1, 'rgb(60,50,44)']));
    fill(p.s, rect(nx - nw / 2 - u * 2, ny, nw + u * 4, u * 4), { col: 'rgb(96,70,52)', mat: 'grime', sx: u * 10, sy: u * 4, lift: 0.8 });
    nail(p, nx, ny - nh * 0.78);
    rod(p.s, [nx, ny - nh * 0.78, nx + u * 0.5, ny - nh * 0.72], u * 0.8, 'rgb(70,54,40)', 0.9);
    if (has('horn')) { const hx = nx, hy = ny - nh * 0.66; const horn: PathFn = (g) => { g.moveTo(hx - u * 2, hy - u * 1); g.quadraticCurveTo(hx + u * 8, hy - u * 2, hx + u * 12, hy + u * 8); g.lineTo(hx + u * 10, hy + u * 9); g.quadraticCurveTo(hx + u * 6, hy + u * 2, hx - u * 2, hy + u * 2); g.closePath(); }; fill(p.s, horn, { col: 'rgb(170,150,116)', mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.9 }); shape(p.s, horn, ramp(p.s.r, 0, hy - u * 2, 0, hy + u * 3, [0, gray(1)], [1, gray(0.5)])); fill(p.s, oval(hx - u * 2, hy + u * 0.5, u * 1.2, u * 1.6), { col: 'rgb(150,120,60)', lift: 1 }); }
    // the folded cloth, and on it something small
    const cx = nx - u * 2, cy = ny - u * 0.4;
    fill(p.s, poly(cx - u * 9, cy, cx + u * 9, cy, cx + u * 8, cy - u * 2.6, cx - u * 8, cy - u * 2.6), { col: 'rgb(150,136,110)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.85 });
    if (has('glove')) fill(p.s, oval(cx + u * 1, cy - u * 3.2, u * 3.4, u * 1), { col: 'rgb(200,196,186)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.95 });
    p.out.floor = H * 2; p.out.hand = [W * 0.6, H * 1.06];
    p.fx = W * 0.6;
  },
  cellar(p) {
    const { W, H, u, has } = p;
    // a brick vault over an earth floor; the steps up on the left, shelves of jars, barrels at the back
    const top = u * 8, fl = u * 74;
    bricks(p, 0, 0, W, fl, [104, 66, 50], { course: u * 2.8 });
    const vault = poly(-2, -2, W + 2, -2, W + 2, top + u * 10, W * 0.8, top, W * 0.2, top, -2, top + u * 10);
    tint(p.s, vault, ramp(p.s.c, 0, 0, 0, top + u * 10, [0, 'rgb(60,60,60)'], [1, 'rgb(200,200,200)']));
    tint(p.s, rect(0, 0, W, fl), glowStops(p.s.c, W * 0.5, H * 0.4, W * 0.7, [0, '#fff'], [1, 'rgb(120,120,120)']));
    for (let i = 0; i < 14; i++) { const x = W * R(p, i + 700), y = fl * R(p, i + 710); tint(p.s, oval(x, y, u * 6, u * 9), glowStops(p.s.c, x, y, u * 8, [0, 'rgba(50,60,50,0.6)'], [1, 'rgba(255,255,255,0)'])); }
    earthFloor(p, fl, [58, 48, 38]);
    p.out.floor = fl;
    // the steps up to the shut door
    for (let i = 0; i < 7; i++) { const x = W * (0.02 + i * 0.018), y = fl - i * u * 6; fill(p.s, rect(x, y - u * 1.6, W * 0.1, u * 1.6), { col: 'rgb(84,66,48)', mat: 'wood', sx: u * 10, sy: u * 2, lift: 0.85 }); }
    // shelves of jars: jam on the top shelf, pickles below, each going as it is taken
    const sx0 = W * 0.22, sx1 = W * 0.58;
    for (const [i, y] of [u * 24, u * 40, u * 56].entries()) {
      shelf(p, sx0, sx1, y, [80, 62, 44]);
      const id = i === 0 ? 'jam' : i === 1 ? 'pickles' : 'jar';
      const full = i === 0 ? has('jam') : i === 1 ? has('pickles') : true;
      const n = full ? 9 : 4;
      for (let k = 0; k < n; k++) paintThing(p.s, id, lookOf(id), sx0 + u * 2 + (k * (sx1 - sx0 - u * 4)) / 8.5, y, u, 1, 100, p.fx);
    }
    // the barrels: cabbage, its lid off once opened; the demijohn in its wicker
    for (const [i, x] of [W * 0.66, W * 0.79].entries()) {
      const bw = W * 0.1, by = fl + u * 4, bh = u * 18;
      castShadow(p.s, x + bw / 2, by, bw * 0.6, bh, p.fx, 0.4);
      const barrel: PathFn = (g) => { g.moveTo(x, by); g.quadraticCurveTo(x - u * 1.4, by - bh / 2, x, by - bh); g.lineTo(x + bw, by - bh); g.quadraticCurveTo(x + bw + u * 1.4, by - bh / 2, x + bw, by); g.closePath(); };
      fill(p.s, barrel, { col: 'rgb(96,72,50)', mat: 'wood', sx: u * 4, sy: u * 30, rot: 1.57, lift: 0.85 });
      shape(p.s, barrel, ramp(p.s.r, x, 0, x + bw, 0, [0, gray(0.4)], [0.5, gray(1)], [1, gray(0.4)]));
      for (const f of [0.15, 0.85]) fill(p.s, rect(x - u * 0.4, by - bh * f - u * 0.6, bw + u * 0.8, u * 1.2), { col: 'rgb(40,38,36)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.95 });
      fill(p.s, oval(x + bw / 2, by - bh, bw / 2, u * 1.4), { col: i === 0 && !has('kraut') ? 'rgb(150,144,96)' : 'rgb(84,64,44)', mat: i === 0 && !has('kraut') ? 'grime' : 'wood', sx: u * 6, sy: u * 3, lift: 0.9 });
    }
    if (has('tuica')) paintThing(p.s, 'tuica', lookOf('tuica'), W * 0.9, fl + u * 8, u, 1, 100, p.fx);
    if (has('nest')) fill(p.s, poly(W * 0.76, fl + u * 4, W * 0.78, fl - u * 1, W * 0.8, fl + u * 4), { col: 'rgb(110,96,80)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.8 });
    p.fx = W * 0.6; p.out.hand = [W * 0.5, H * 1.05];
  },
  basement(p) {
    const { s, W, H, u, has, m } = p;
    // a round room of river stone; the hatch above with the cabin's own light coming down
    const fl = u * 70;
    fill(s, rect(0, 0, W, fl), { col: 'rgb(110,106,98)', mat: 'stone', sx: u * 10, sy: u * 8, lift: 0.5 });
    for (let i = 0; i < 160; i++) { const x = W * R(p, i * 1.3 + 800), y = fl * R(p, i * 1.7 + 810), rx = u * (2 + 3 * R(p, i + 820)), ry = rx * (0.55 + 0.3 * R(p, i + 830)); fill(s, oval(x, y, rx, ry, R(p, i + 840) - 0.5), { col: css(mixc([120, 116, 108], [80, 78, 74], R(p, i + 850))), mat: 'stone', sx: rx * 3, sy: rx * 3, lift: 0.6 + 0.2 * R(p, i + 860) }); shape(s, oval(x, y, rx, ry), glowStops(s.r, x - rx * 0.3, y - ry * 0.4, rx * 1.3, [0, gray(1)], [1, gray(0.55)])); }
    tint(s, rect(0, 0, W, fl), ramp(s.c, 0, 0, W, 0, [0, 'rgb(90,90,90)'], [0.5, '#fff'], [1, 'rgb(90,90,90)']));
    earthFloor(p, fl, [74, 68, 60]);
    p.out.floor = fl;
    // the hatch and its ladder
    const hx = W * 0.2, hw = W * 0.1;
    fill(s, rect(hx, 0, hw, u * 6), { col: 'rgb(6,4,3)', lift: 0.2 });
    for (const x of [hx + u * 2, hx + hw - u * 2]) rod(s, [x, 0, x + u * 3, fl + u * 8], u * 1.1, 'rgb(84,66,48)', 0.9);
    for (let i = 0; i < 8; i++) { const t = i / 8; rod(s, [hx + u * 2 + u * 3 * t, fl * t + u * 4, hx + hw - u * 2 + u * 3 * t, fl * t + u * 4], u * 0.8, 'rgb(84,66,48)', 0.9); }
    if (m.above > 0) p.out.lamps.push({ x: hx + hw / 2, y: u * 2, z: 0.15, c: [1, 0.6, 0.28], power: cl(m.above / 50, 0.1, 1.2), reach: 0.5, flicker: 1 });
    // the passage mouth, black
    if (has('passage')) { const px = W * 0.83; fill(s, (g) => { g.moveTo(px - u * 7, fl); g.lineTo(px - u * 7, fl - u * 20); g.quadraticCurveTo(px, fl - u * 30, px + u * 7, fl - u * 20); g.lineTo(px + u * 7, fl); g.closePath(); }, { col: 'rgb(0,0,0)', lift: 0.2 }); }
    // the slab, right under your fireplace, with its eight cups
    const sx = W * 0.52, sy = fl + u * 12, rx = W * 0.17, ry = u * 6;
    fill(s, poly(sx - rx, sy, sx - rx, sy + u * 4, sx + rx, sy + u * 4, sx + rx, sy), { col: 'rgb(28,26,26)', mat: 'stone', sx: u * 6, sy: u * 6, lift: 0.6 });
    fill(s, oval(sx, sy, rx, ry), { col: 'rgb(36,32,32)', mat: 'stone', sx: u * 8, sy: u * 4, lift: 0.75 });
    shape(s, oval(sx, sy, rx, ry), glowStops(s.r, sx, sy, rx, [0, gray(1)], [1, gray(0.65)]));
    const cups = m.n.cups ?? 0;
    for (let i = 0; i < 8; i++) { const a = Math.PI * (0.06 + 0.88 * (i / 7)) + Math.PI, x = sx + Math.cos(a) * rx * 0.82, y = sy - Math.sin(a) * ry * 0.7 * -1; fill(s, oval(x, y, u * 1.3, u * 0.5), { col: i < cups ? 'rgb(255,120,40)' : 'rgb(12,10,10)', lift: 0.35 }); if (i < cups) p.out.lamps.push({ x, y, z: 0.05, c: [1, 0.36, 0.1], power: 0.35, reach: 0.08, flicker: 0.5 }); }
    if (has('glow')) { fill(s, oval(sx, sy, rx * 0.6, ry * 0.6), { col: 'rgb(255,140,70)', lift: 0.8 }); p.out.lamps.push({ x: sx, y: sy - u, z: 0.1, c: [1, 0.48, 0.2], power: 1.6, reach: 0.6, flicker: 0.25 }); }
    // the reading stand, the book on it while it is there; the silver box when the last match is out
    const rx0 = W * 0.28, ry0 = fl + u * 18;
    rod(s, [rx0, ry0, rx0, ry0 - u * 24], u * 1.2, 'rgb(70,54,40)', 0.9);
    for (const dx of [-3, 3]) rod(s, [rx0, ry0 - u * 2, rx0 + u * dx, ry0], u * 0.9, 'rgb(70,54,40)', 0.9);
    fill(s, poly(rx0 - u * 6, ry0 - u * 24, rx0 + u * 6, ry0 - u * 26, rx0 + u * 6.5, ry0 - u * 23, rx0 - u * 5.5, ry0 - u * 21), { col: 'rgb(80,62,44)', mat: 'wood', sx: u * 10, sy: u * 4, lift: 0.9 });
    if (has('book')) fill(s, poly(rx0 - u * 5, ry0 - u * 24.4, rx0 + u * 5, ry0 - u * 26.2, rx0 + u * 5.2, ry0 - u * 25.2, rx0 - u * 4.8, ry0 - u * 23.4), { col: 'rgb(150,136,110)', mat: 'grime', sx: u * 4, sy: u * 4, lift: 1 });
    if (has('box')) fill(s, rect(sx + rx * 0.2, sy - u * 2.2, u * 3.4, u * 1.4, u * 0.2), { col: 'rgb(170,172,176)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 1 });
    p.fx = sx; p.out.hand = [W * 0.6, H * 1.04];
  },
  passage(p) {
    const { s, u, W, has } = p;
    const b = bore(p, { shape: 'rock', col: [96, 88, 78], mat: 'stone', floor: [70, 64, 56] });
    // niches on either side: a clay lamp, a stool, a jar of coal; the keepers' tallies on the rock
    const niche = (k: number, sd: number): [number, number] => { const [x, y] = b.at(k)(b.vx + sd * b.A * 0.9, b.F - (b.F - b.C) * 0.38); fill(s, rect(x - u * 5 * k, y - u * 6 * k, u * 10 * k, u * 7 * k, u * k), { col: 'rgb(12,10,9)', lift: 0.3 }); return [x, y]; };
    const [lx, ly] = niche(0.7, -1), [rx, ry] = niche(0.5, 1);
    if (has('kit')) { fill(s, oval(lx, ly - u * 0.6, u * 2, u * 0.8), { col: 'rgb(140,96,64)', lift: 0.85 }); paintThing(s, 'coal', lookOf('coal'), rx, ry, u * 0.6, 3, 100, p.fx); }
    stool(p, W * 0.28, p.H * 0.98, 1.2);
    for (let i = 0; i < 31; i++) { const k = 0.9 - i * 0.012, [x, y] = b.at(k)(b.vx + b.A * 0.55, b.F - (b.F - b.C) * 0.62); for (let j = 0; j < 5; j++) groove(s, [x + j * u * 0.5 * k, y, x + j * u * 0.5 * k, y + u * 2 * k], Math.max(1, u * 0.12), 0.5, 0.5); }
    if (has('stroke')) { const [x, y] = b.at(0.5)(b.vx + b.A * 0.55, b.F - (b.F - b.C) * 0.7); groove(s, [x, y, x, y + u * 2], Math.max(1, u * 0.2), 0.9, 0.7); }
    depth(p, b, 0.28);
  },
  // ---------------------------------------------------------------- the tunnel
  tunnel(p) {
    const b = bore(p, { shape: 'arch', col: [62, 54, 50], mat: 'stone', rings: true, floor: [70, 66, 60] });
    rails(p, b, p.W * 0.2);
    for (let i = 0; i < 3; i++) { const k = 1 / (1 + (i * 2 + 1) * 0.55), [x, y] = b.at(k)(b.vx - b.A, b.F - (b.F - b.C) * 0.5); fill(p.s, rect(x - p.u * 2 * k, y - p.u * 20 * k * 0.5, p.u * 5 * k, p.u * 20 * k, p.u * 2 * k), { col: 'rgb(4,4,4)', lift: 0.2 }); }
    tint(p.s, rect(0, 0, p.W, p.H), 'rgb(170,166,166)');
    if (p.has('behind')) p.out.sky.push({ x: p.W * 0.5, y: p.H * 1.2, z: 0.6, reach: 1.4, k: 0.18 });
    depth(p, b, 0.3);
  },
  tunnelend(p) {
    const b = bore(p, { shape: 'arch', col: [70, 64, 58], mat: 'stone', rings: true, floor: [74, 70, 64] });
    rails(p, b, p.W * 0.2);
    depth(p, b, 0.18, 'sky', 0.4);
    const [x, y] = [b.vx, b.vy - p.u * 4];
    p.out.sky.push({ x, y, z: 0.1, reach: 0.9, k: 0.5 });
  },
  refuge(p) {
    const { s, u, W, has } = p;
    const b = bore(p, { shape: 'arch', col: [62, 54, 50], mat: 'stone', rings: true, floor: [70, 66, 60], vx: W * 0.62 });
    rails(p, b, W * 0.2);
    // the alcove on the left, close: an iron hook, a slate shelf, initials in candle smoke on its roof
    const ax = W * 0.04, aw = W * 0.24, ay = p.H * 0.18, ah = p.H * 0.82;
    fill(s, (g) => { g.moveTo(ax, ay + ah); g.lineTo(ax, ay + ah * 0.25); g.quadraticCurveTo(ax + aw / 2, ay - ah * 0.1, ax + aw, ay + ah * 0.25); g.lineTo(ax + aw, ay + ah); g.closePath(); }, { col: 'rgb(30,26,24)', mat: 'stone', sx: u * 8, sy: u * 8, lift: 0.3 });
    fill(s, rect(ax + u * 2, ay + ah * 0.45, aw - u * 4, u * 1.4), { col: 'rgb(56,60,64)', mat: 'stone', sx: u * 6, sy: u * 3, lift: 0.8 });
    rod(s, [ax + aw * 0.7, ay + ah * 0.22, ax + aw * 0.7, ay + ah * 0.28, ax + aw * 0.74, ay + ah * 0.27], u * 0.6, 'rgb(40,36,34)', 0.95);
    if (has('kit')) { fill(s, poly(ax + aw * 0.64, ay + ah * 0.28, ax + aw * 0.8, ay + ah * 0.28, ax + aw * 0.84, ay + ah * 0.42, ax + aw * 0.6, ay + ah * 0.42), { col: 'rgb(70,66,56)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.9 }); }
    scrawl(p, ax + aw * 0.3, ay + ah * 0.08, aw * 0.4, 1, 'rgba(10,8,8,0.5)', u);
    tint(s, rect(0, 0, W, p.H), 'rgb(170,166,166)');
    depth(p, b, 0.3);
  },
  lived(p) {
    const { s, u, W, H, has } = p;
    const b = bore(p, { shape: 'arch', col: [62, 54, 50], mat: 'stone', rings: true, floor: [70, 66, 60], vx: W * 0.7 });
    rails(p, b, W * 0.2);
    tint(s, rect(0, 0, W, H), 'rgb(170,166,166)');
    // behind the sacking curtain, pulled aside: ferns for a bed, a tin for a stove, a shelf with one spoon
    const ax = W * 0.03, aw = W * 0.36, ay = H * 0.14, ah = H * 0.86;
    fill(s, (g) => { g.moveTo(ax, ay + ah); g.lineTo(ax, ay + ah * 0.22); g.quadraticCurveTo(ax + aw / 2, ay - ah * 0.1, ax + aw, ay + ah * 0.22); g.lineTo(ax + aw, ay + ah); g.closePath(); }, { col: 'rgb(36,32,30)', mat: 'stone', sx: u * 8, sy: u * 8, lift: 0.35 });
    // the chalk window with its curtains and its sun
    const cx = ax + aw * 0.5, cy = ay + ah * 0.3;
    p.s.c.save(); p.s.c.lineWidth = Math.max(1, u * 0.3); p.s.c.strokeStyle = 'rgba(220,220,210,0.7)'; p.s.c.strokeRect(cx - u * 6, cy - u * 5, u * 12, u * 10); p.s.c.beginPath(); p.s.c.moveTo(cx, cy - u * 5); p.s.c.lineTo(cx, cy + u * 5); p.s.c.moveTo(cx - u * 6, cy); p.s.c.lineTo(cx + u * 6, cy); p.s.c.stroke();
    p.s.c.strokeStyle = 'rgba(220,200,80,0.8)'; p.s.c.beginPath(); p.s.c.arc(cx + u * 2.5, cy - u * 2.2, u * 1.4, 0, 7); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.s.c.moveTo(cx + u * 2.5 + Math.cos(a) * u * 1.9, cy - u * 2.2 + Math.sin(a) * u * 1.9); p.s.c.lineTo(cx + u * 2.5 + Math.cos(a) * u * 2.8, cy - u * 2.2 + Math.sin(a) * u * 2.8); } p.s.c.stroke(); p.s.c.restore();
    fill(s, poly(cx - u * 8, cy - u * 6, cx - u * 5, cy - u * 6, cx - u * 6.4, cy + u * 6, cx - u * 8.4, cy + u * 6), { col: 'rgba(200,190,170,0.5)', lift: 0.5 });
    fill(s, poly(ax + aw - u * 2, ay + ah * 0.18, ax + aw + u * 2, ay + ah * 0.2, ax + aw + u * 1, ay + ah, ax + aw - u * 4, ay + ah), { col: 'rgb(110,92,66)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.85 });
    const shY = ay + ah * 0.52;
    fill(s, rect(ax + u * 3, shY, aw * 0.5, u * 1.4), { col: 'rgb(56,60,64)', mat: 'stone', sx: u * 6, sy: u * 3, lift: 0.8 });
    rod(s, [ax + u * 6, shY - u * 0.4, ax + u * 10, shY - u * 0.8], Math.max(1, u * 0.35), 'rgb(150,150,146)', 1);
    if (has('salt')) fill(s, oval(ax + u * 16, shY - u * 0.4, u * 2, u * 0.6), { col: 'rgb(220,220,214)', lift: 0.9 });
    if (has('candle')) candle(p, ax + u * 16, shY, u * 2.2, false);
    for (let i = 0; i < 30; i++) { const x = ax + u * 4 + R(p, i + 500) * aw * 0.8, y = ay + ah - u * (1 + 4 * R(p, i + 510)); rod(s, [x, y, x + (R(p, i + 520) - 0.5) * u * 6, y - u * (2 + 3 * R(p, i + 530))], Math.max(1, u * 0.3), 'rgb(70,96,52)', 0.6); }
    fill(s, rect(ax + aw * 0.66, ay + ah - u * 6, u * 5, u * 5, u * 0.3), { col: 'rgb(90,86,80)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.85 });
    depth(p, b, 0.3);
  },
  tally(p) {
    const { s, u, W, H } = p;
    const b = bore(p, { shape: 'arch', col: [62, 54, 50], mat: 'stone', rings: true, floor: [70, 66, 60], vx: W * 0.68 });
    rails(p, b, W * 0.2);
    tint(s, rect(0, 0, W, H), 'rgb(170,166,166)');
    // a refuge scratched from floor to crown with bundles of eight and a bar
    const ax = W * 0.02, aw = W * 0.4, ay = H * 0.1, ah = H * 0.9;
    fill(s, (g) => { g.moveTo(ax, ay + ah); g.lineTo(ax, ay + ah * 0.25); g.quadraticCurveTo(ax + aw / 2, ay - ah * 0.1, ax + aw, ay + ah * 0.25); g.lineTo(ax + aw, ay + ah); g.closePath(); }, { col: 'rgb(48,42,40)', mat: 'stone', sx: u * 8, sy: u * 8, lift: 0.4 });
    for (let r = 0; r < 16; r++) for (let c = 0; c < 9; c++) {
      const x = ax + u * 3 + c * aw / 9.5, y = ay + ah * 0.24 + r * u * 4.1;
      if (y > ay + ah - u * 2) continue;
      for (let k = 0; k < 8; k++) groove(s, [x + k * u * 0.42, y, x + k * u * 0.42 + u * 0.1, y + u * 2.8], Math.max(1, u * 0.12), 0.25, 0.5);
      groove(s, [x - u * 0.3, y + u * 2.2, x + u * 3.4, y + u * 0.6], Math.max(1, u * 0.14), 0.3, 0.5);
      s.c.fillStyle = 'rgba(190,180,160,0.12)'; s.c.fillRect(x, y, u * 3.4, u * 2.8);
    }
    depth(p, b, 0.3);
  },
  mosswall(p) {
    const { s, u, W, H } = p;
    const b = bore(p, { shape: 'arch', col: [62, 54, 50], mat: 'stone', rings: true, floor: [70, 66, 60], vx: W * 0.62 });
    rails(p, b, W * 0.2);
    tint(s, rect(0, 0, W, H), 'rgb(170,166,166)');
    // for ten paces the left wall is not brick: deep dry moss over something that fills the flank, its edge across the rail beams
    const k0 = 1, k1 = 1 / (1 + 5 * 0.32);
    const [a0x, a0y] = b.at(k0)(b.vx - b.A, b.F), [a1x, a1y] = b.at(k1)(b.vx - b.A, b.F), [c0x, c0y] = b.at(k0)(b.vx - b.A * 0.4, b.C), [c1x, c1y] = b.at(k1)(b.vx - b.A * 0.4, b.C);
    const [e0x, e0y] = b.at(k0)(b.vx - b.A * 0.45, b.F), [e1x, e1y] = b.at(k1)(b.vx - b.A * 0.6, b.F);
    const mass: PathFn = (g) => { g.moveTo(a0x - u * 4, a0y); g.lineTo(e0x, e0y); g.bezierCurveTo(e0x - u * 2, e0y - u * 20, e1x + u * 3, e1y - u * 5, e1x, e1y); g.lineTo(a1x, a1y); g.lineTo(c1x, c1y); g.lineTo(c0x, c0y - u * 10); g.closePath(); };
    fill(s, mass, { col: 'rgb(70,84,50)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.8, grain: 1.4 });
    fill(s, mass, { col: 'rgb(70,84,50)', mat: 'grime', sx: u * 16, sy: u * 16, lift: 0.8, grain: 0.8 });
    shape(s, mass, glowStops(s.r, (a0x + e0x) / 2, (a0y + c0y) / 2, W * 0.4, [0, gray(1)], [1, gray(0.6)]));
    for (let i = 0; i < 20; i++) { const x = W * 0.05 + R(p, i + 30) * W * 0.3, y = H * 0.2 + R(p, i + 31) * H * 0.6; tint(s, oval(x, y, u * 4, u * 2), glowStops(s.c, x, y, u * 4, [0, 'rgba(40,50,30,0.8)'], [1, 'rgba(255,255,255,0)'])); }
    depth(p, b, 0.3);
  },
  // ---------------------------------------------------------------- the mine
  adit(p) {
    const b = bore(p, { shape: 'gallery', col: [84, 78, 70], mat: 'stone', floor: [66, 60, 54] });
    rails(p, b, p.W * 0.15, 'rgb(80,50,36)');
    props(p, b, 8);
    // the day at your back reaches ten steps in and no further
    p.out.sky.push({ x: p.W * 0.5, y: p.H * 1.3, z: 0.5, reach: 1.5, k: 0.9 });
    depth(p, b, 0.34);
  },
  level(p) {
    const { s, W, u } = p;
    const b = bore(p, { shape: 'gallery', col: [70, 64, 58], mat: 'stone', floor: [54, 50, 46] });
    rails(p, b, W * 0.15, 'rgb(80,50,36)');
    // the fork: a second pair of rails curving off to the left, to the incline
    for (const sd of [-1, 1]) { const pts: number[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10, x = b.vx + sd * W * 0.15 * (1 - t) - W * 0.28 * t * t, y = b.F - (b.F - b.vy) * t * 0.85; pts.push(x, y); } rod(s, pts, Math.max(1, u * 0.6), 'rgb(80,50,36)', 0.75); }
    props(p, b, 9);
    depth(p, b, 0.32);
  },
  shaft(p) {
    const { s, W, H, u } = p;
    rock(p, rect(0, 0, W, H), [70, 64, 58]);
    const fl = H * 0.58;
    earthFloor(p, fl, [54, 50, 46]);
    p.out.floor = fl;
    // the shaft: rings of brickwork going down into nothing, fenced with two rails
    const cx = W * 0.5, cy = H * 0.8, rx = W * 0.26, ry = H * 0.14;
    for (let i = 0; i < 14; i++) { const t = i / 14, y = cy + t * H * 0.25, r = 1 - t * 0.35; fill(s, oval(cx, y, rx * r, ry * r), { col: css([96, 66, 50], 1 - t * 0.9), mat: 'stone', sx: u * 6, sy: u * 3, lift: 0.5 - t * 0.3 }); fill(s, oval(cx, y + u * 0.6, rx * r - u * 1.2, ry * r - u * 0.5), { col: 'rgb(0,0,0)', lift: 0.1 }); }
    fill(s, oval(cx, cy + H * 0.25, rx * 0.65, ry * 0.65), { col: 'rgb(0,0,0)', lift: 0.05 });
    for (const y of [cy - ry * 1.4, cy - ry * 0.9]) rod(s, [cx - rx * 1.3, y + u * 6, cx + rx * 1.3, y], u * 1.2, 'rgb(84,60,44)', 0.9);
    for (const x of [cx - rx * 1.2, cx + rx * 1.2]) rod(s, [x, cy + u * 2, x, cy - ry * 1.6], u * 1.2, 'rgb(84,60,44)', 0.9);
    tint(s, rect(0, 0, W, fl), ramp(s.c, 0, 0, 0, fl, [0, 'rgb(40,40,40)'], [1, 'rgb(200,200,200)']));
    p.out.hand = [W * 0.55, H * 1.04];
    p.fx = W * 0.5;
  },
  flooded(p) {
    const b = bore(p, { shape: 'gallery', col: [62, 58, 54], mat: 'stone', floor: [40, 38, 36] });
    props(p, b, 7);
    water(p, b, p.has('waist') ? 0.3 : 0.12);
    if (p.has('brass')) { const [x, y] = b.at(0.6)(b.vx - p.W * 0.12, b.F); fill(p.s, oval(x, y - p.u * 2, p.u * 1.2, p.u * 0.6), { col: 'rgb(120,100,50)', lift: 0.6 }); }
    depth(p, b, 0.34);
  },
  badair(p) {
    const b = bore(p, { shape: 'low', col: [70, 62, 54], mat: 'stone', floor: [44, 40, 36] });
    water(p, b, 0.04);
    depth(p, b, 0.45);
  },
  fall(p) {
    const { s, W, H, u, has } = p;
    const b = bore(p, { shape: 'gallery', col: [66, 60, 54], mat: 'stone', floor: [50, 46, 42] });
    props(p, b, 4, { broken: 1 });
    // the fall: slabs and snapped props to within a forearm of the roof; a tub crushed flat at its foot
    const k = 0.5, q = b.at(k), [l0, f0] = q(b.vx - b.A, b.F), [r0] = q(b.vx + b.A, b.F), [, top] = q(b.vx, b.C);
    const gap = u * 4;
    const heap: number[] = [l0 - u * 10, f0 + u * 14];
    for (let i = 0; i <= 12; i++) { const t = i / 12, x = l0 + (r0 - l0) * t; heap.push(x, top + gap + u * (1 + 4 * R(p, i + 40)) + Math.sin(t * Math.PI) * -u * 1); }
    heap.push(r0 + u * 10, f0 + u * 14);
    rock(p, poly(...heap), [84, 76, 68], 0.7);
    for (let i = 0; i < 14; i++) { const x = l0 + (r0 - l0) * R(p, i + 60), y = top + gap + (f0 - top) * R(p, i + 61); fill(s, poly(x - u * 4, y, x + u * 3, y - u * 2, x + u * 5, y + u * 2, x - u * 2, y + u * 3), { col: css([90, 84, 76], 0.8 + 0.4 * R(p, i)), mat: 'stone', sx: u * 4, sy: u * 4, lift: 0.75 }); }
    rod(s, [l0 + u * 6, top + gap + u * 6, r0 - u * 10, f0 - u * 2], u * 2, 'rgb(96,78,58)', 0.9);
    fill(s, poly(W * 0.2, H, W * 0.24, H * 0.9, W * 0.42, H * 0.92, W * 0.44, H), { col: 'rgb(60,50,44)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.7 });
    if (has('line')) rod(s, [W * 0.1, H * 0.4, W * 0.3, H * 0.8, l0 + u * 4, f0 - u * 4], Math.max(1, u * 0.3), 'rgb(150,136,100)', 0.8);
    depth(p, b, 0.34);
  },
  heading(p) {
    const { s, W, H, u, has } = p;
    const b = bore(p, { shape: 'gallery', col: [56, 52, 48], mat: 'stone', floor: [40, 38, 34], vy: H * 0.48 });
    props(p, b, 3);
    // the coal face across the end, the pick standing in its cut, the deputy's jacket on its nail
    const k = 0.42, q = b.at(k), [l0, f0] = q(b.vx - b.A, b.F), [r0] = q(b.vx + b.A * 1, b.F), [, top] = q(b.vx, b.C);
    fill(s, rect(l0, top, r0 - l0, f0 - top), { col: 'rgb(18,18,20)', mat: 'stone', sx: u * 5, sy: u * 4, lift: 0.65 });
    for (let i = 0; i < 20; i++) groove(s, [l0, top + (f0 - top) * (i / 20), r0, top + (f0 - top) * (i / 20) + u * (R(p, i) - 0.5)], Math.max(1, u * 0.15), 0.3, 0.4);
    const px = W * 0.46, py = top + (f0 - top) * 0.45;
    groove(s, [px - u * 4, py, px + u * 3, py + u * 0.6], u * 0.8, 0.9, 0.9);
    rod(s, [px, py, px - u * 3, py + u * 14], u * 0.9, 'rgb(110,88,62)', 0.95);
    rod(s, [px - u * 2, py - u * 1, px + u * 3, py + u * 1], u * 0.7, 'rgb(60,60,62)', 1);
    nail(p, r0 - u * 8, top + u * 8);
    hung(p, r0 - u * 8, top + u * 8, [60, 56, 48], 'jacket');
    if (has('emptied')) for (const dx of [-2, 2]) fill(s, rect(r0 - u * 8 + u * dx - u * 0.8, top + u * 14, u * 1.6, u * 1.6), { col: 'rgb(170,160,140)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 1 });
    if (has('coal')) paintThing(s, 'coal', lookOf('coal'), W * 0.6, f0 + u * 6, u, 15, 100, p.fx);
    // the sump of black water at the far wall
    fill(s, oval(W * 0.5, f0 + u * 1, (r0 - l0) * 0.35, u * 2), { col: 'rgb(6,8,8)', lift: 0.5 });
    depth(p, b, 0.34);
  },
  beyond(p) {
    const { s, W, H, has } = p;
    // nothing to be seen but the rock at hand, and the one flame far off at the height of a man's cap
    rock(p, rect(0, 0, W, H), [40, 38, 36]);
    tint(s, rect(0, 0, W, H), glowStops(s.c, W * 0.5, H * 0.5, W * 0.4, [0, 'rgb(10,10,10)'], [1, 'rgb(90,90,90)']));
    fill(s, oval(W * 0.5, H * 0.5, W * 0.34, H * 0.4), { col: 'rgb(0,0,0)', lift: 0.1 });
    const fy = H * (has('dipped') ? 0.47 : 0.44);
    p.out.lamps.push({ x: W * 0.52, y: fy, z: 0.02, c: [0.92, 0.95, 1], power: 0.5, reach: 0.06, flicker: 0 });
    p.out.floor = H * 0.7; p.out.deep = 1; p.out.hand = [W * 0.6, H * 1.04];
  },
  // ---------------------------------------------------------------- the stopped train
  cab(p) {
    const { s, W, H, u, has, m } = p;
    // the backhead of the boiler fills the middle; two round spectacle glasses look along the line
    plaster(p, rect(0, 0, W, H), [40, 38, 36], { stain: 0.4 });
    fill(s, rect(0, 0, W, H), { col: 'rgb(42,44,40)', mat: 'iron', sx: u * 8, sy: u * 8, lift: 0.5 });
    for (const x of [0.2, 0.8]) { fill(s, oval(W * x, u * 14, u * 7.4, u * 7.4), { col: 'rgb(130,110,60)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); s.c.save(); s.c.globalCompositeOperation = 'destination-out'; s.c.beginPath(); s.c.ellipse(W * x, u * 14, u * 6, u * 6, 0, 0, 7); s.c.fill(); s.c.restore(); s.r.fillStyle = gray(0.3); s.r.beginPath(); s.r.ellipse(W * x, u * 14, u * 6, u * 6, 0, 0, 7); s.r.fill(); }
    p.out.win = { x: W * 0.2 - u * 6, y: u * 8, w: W * 0.6 + u * 12, h: u * 12 };
    p.out.sky.push({ x: W * 0.2, y: u * 14, z: 0.3, reach: 0.3, k: 0.6 }, { x: W * 0.8, y: u * 14, z: 0.3, reach: 0.3, k: 0.6 });
    const bh: PathFn = (g) => { g.moveTo(W * 0.3, H); g.lineTo(W * 0.3, u * 30); g.quadraticCurveTo(W * 0.5, u * 4, W * 0.7, u * 30); g.lineTo(W * 0.7, H); g.closePath(); };
    fill(s, bh, { col: 'rgb(38,38,36)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.7 });
    shape(s, bh, ramp(s.r, W * 0.3, 0, W * 0.7, 0, [0, gray(0.4)], [0.5, gray(1)], [1, gray(0.4)]));
    // the firehole door, open a hand once you have been here before
    const fx = W * 0.5, fy = H * 0.74;
    fill(s, oval(fx, fy, u * 7, u * 5), { col: 'rgb(30,30,28)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.9 });
    fill(s, oval(fx, fy, u * 5.6, u * 4), { col: 'rgb(48,46,44)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.95 });
    if (has('ajar')) fill(s, poly(fx - u * 0.8, fy - u * 4, fx + u * 0.8, fy - u * 4, fx + u * 0.8, fy + u * 4, fx - u * 0.8, fy + u * 4), { col: 'rgb(4,3,3)', lift: 0.3 });
    // gauges, the regulator handle, the tea can on its shelf over the firehole
    for (const [dx, dy] of [[-0.08, 0.3], [0.08, 0.3]]) { fill(s, oval(fx + W * dx, H * dy, u * 3.4, u * 3.4), { col: 'rgb(140,110,60)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); fill(s, oval(fx + W * dx, H * dy, u * 2.8, u * 2.8), { col: 'rgb(200,196,180)', lift: 0.8 }); rod(s, [fx + W * dx, H * dy, fx + W * dx - u * 1.6, H * dy + u * 1.2], Math.max(1, u * 0.25), 'rgb(30,30,30)', 1); }
    rod(s, [fx, H * 0.42, fx + W * 0.14, H * 0.36], u * 1.2, 'rgb(150,150,146)', 1);
    shelf(p, fx - u * 8, fx + u * 8, H * 0.6, [50, 50, 48]);
    paintThing(s, 'tin_can', lookOf('tin_can'), fx + u * 4, H * 0.6, u, 1, 100, p.fx);
    // the brake wheel on the right, the driver's locker and the tender's coal on the left
    const wx = W * 0.84, wy = H * 0.6;
    s.c.save(); s.c.strokeStyle = 'rgb(40,40,38)'; s.c.lineWidth = u * 1.2; s.c.beginPath(); s.c.arc(wx, wy, u * 6, 0, 7); s.c.stroke(); s.c.restore(); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; rod(s, [wx - Math.cos(a) * u * 6, wy - Math.sin(a) * u * 6, wx + Math.cos(a) * u * 6, wy + Math.sin(a) * u * 6], u * 0.6, 'rgb(40,40,38)', 0.9); }
    fill(s, rect(W * 0.02, H * 0.5, W * 0.12, H * 0.5), { col: 'rgb(54,56,50)', mat: 'iron', sx: u * 4, sy: u * 30, lift: 0.8 });
    if (!has('locker')) fill(s, rect(W * 0.03, H * 0.52, W * 0.1, H * 0.2), { col: 'rgb(8,8,8)', lift: 0.4 });
    const nc = m.n.coal ?? 2;
    if (nc > 0) paintThing(s, 'coal', lookOf('coal'), W * 0.22, H * 1.0, u * 1.4, nc * 12, 100, p.fx);
    p.out.floor = H * 0.9; p.out.hand = [W * 0.5, H * 1.05]; p.fx = W * 0.5;
  },
  corridor(p) {
    const { s, W, H, u, has } = p;
    // the corridor's compartment side: sliding doors with glass, and through them each compartment's far window
    const wall: RGB = [76, 54, 38], top = u * 10, fl = u * 82;
    fill(s, rect(0, 0, W, H), { col: css(wall), mat: 'wood', sx: u * 60, sy: u * 6, lift: 0.55 });
    fill(s, rect(0, 0, W, top), { col: 'rgb(150,140,116)', mat: 'grime', sx: u * 20, sy: u * 4, lift: 0.4 });
    p.out.win = { x: 0, y: u * 20, w: W, h: u * 30 };
    p.out.floor = fl;
    for (let i = 0; i < 4; i++) {
      const x = W * (0.04 + i * 0.25), dw = W * 0.18, gy = u * 20, gh = u * 30;
      fill(s, rect(x, u * 16, dw, fl - u * 16), { col: css(wall, 1.1), mat: 'wood', sx: u * 8, sy: u * 60, rot: 1.57, lift: 0.7 });
      const glass = { x: x + u * 2, y: gy, w: dw - u * 4, h: gh };
      const blind = i === 2 && !has('opened');
      if (blind) fill(s, rect(glass.x, glass.y, glass.w, glass.h), { col: 'rgb(110,70,44)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.7 });
      else { s.c.clearRect(glass.x, glass.y, glass.w, glass.h); s.r.fillStyle = gray(0.3); s.r.fillRect(glass.x, glass.y, glass.w, glass.h); p.out.sky.push({ x: glass.x + glass.w / 2, y: glass.y + glass.h / 2, z: 0.3, reach: 0.3, k: 0.5 }); }
      rod(s, [x + dw * 0.86, u * 52, x + dw * 0.86, u * 58], u * 0.8, blind ? 'rgb(200,180,110)' : 'rgb(130,110,60)', 1);
      fill(s, rect(x + u * 2, u * 54, dw - u * 4, u * 20), { col: css(wall, 0.9), mat: 'wood', sx: u * 30, sy: u * 6, lift: 0.75 });
    }
    rod(s, [0, u * 50, W, u * 50], u * 0.8, 'rgb(150,120,60)', 1);
    fill(s, rect(0, fl, W, H - fl), { col: 'rgb(60,48,40)', mat: 'cloth', sx: u * 6, sy: u * 3, lift: 0.5 });
    if (has('tickets')) for (let i = 0; i < 5; i++) fill(s, rect(W * (0.3 + R(p, i + 90) * 0.3), fl + u * (4 + 8 * R(p, i + 91)), u * 2.4, u * 1, u * 0.1), { col: 'rgb(190,180,140)', lift: 0.6 });
    p.fx = W * 0.5; p.out.hand = [W * 0.5, H * 1.05];
  },
  blind(p) {
    const { s, W, H, u, has } = p;
    // the sixth compartment's door, close: its blind drawn to the sill, its handle clean where the others are dull
    fill(s, rect(0, 0, W, H), { col: 'rgb(76,54,38)', mat: 'wood', sx: u * 60, sy: u * 6, lift: 0.55 });
    const dx = W * 0.3, dw = W * 0.4;
    fill(s, rect(dx, 0, dw, H), { col: 'rgb(84,60,42)', mat: 'wood', sx: u * 8, sy: u * 60, rot: 1.57, lift: 0.7 });
    const g = { x: dx + u * 4, y: u * 6, w: dw - u * 8, h: u * 52 };
    if (has('opened')) { s.c.clearRect(g.x, g.y, g.w, g.h); s.r.fillStyle = gray(0.3); s.r.fillRect(g.x, g.y, g.w, g.h); p.out.win = g; p.out.sky.push({ x: g.x + g.w / 2, y: g.y + g.h / 2, z: 0.3, reach: 0.5, k: 0.6 }); }
    else { fill(s, rect(g.x, g.y, g.w, g.h), { col: 'rgb(110,70,44)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.7 }); for (let i = 1; i < 8; i++) groove(s, [g.x, g.y + (g.h * i) / 8, g.x + g.w, g.y + (g.h * i) / 8], Math.max(1, u * 0.2), 0.2, 0.3); rod(s, [g.x + g.w / 2, g.y + g.h, g.x + g.w / 2, g.y + g.h + u * 6], Math.max(1, u * 0.2), 'rgb(150,140,110)', 1); }
    const hx = dx + dw - u * 4, hy = H * 0.68;
    rod(s, has('down') ? [hx, hy - u * 2, hx, hy + u * 6] : [hx - u * 4, hy, hx + u * 1, hy], u * 1.4, 'rgb(200,180,110)', 1);
    p.out.floor = H * 0.92; p.out.hand = [W * 0.5, H * 1.05]; p.fx = W * 0.5;
  },
  compartment(p) {
    const { s, W, H, u, has } = p;
    // inside: the window across the end, plush seats facing, six coats folded the same way, the rack above
    const b = shell(p, { wall: (x0, y0, x1, y1) => { fill(s, rect(x0, y0, x1 - x0, y1 - y0), { col: 'rgb(84,60,42)', mat: 'wood', sx: u * 50, sy: u * 6, lift: 0.55 }); }, side: [60, 82, 64], sideMat: 'cloth', ceil: [150, 140, 116], floor: (y) => fill(s, rect(0, y, W, H - y), { col: 'rgb(60,48,40)', mat: 'cloth', sx: u * 6, sy: u * 3, lift: 0.5 }), inset: 0.2, fl: u * 70 });
    const w = { x: W * 0.26, y: u * 18, w: W * 0.48, h: u * 30 };
    window_(p, w, { bars: 0, col: [70, 52, 36] });
    if (!has('raised')) { fill(s, rect(w.x, w.y, w.w, w.h * 0.92), { col: 'rgb(110,70,44)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.7 }); p.out.sky.length = 0; }
    else { s.c.fillStyle = 'rgba(200,210,214,0.08)'; s.c.beginPath(); s.c.ellipse(w.x + w.w * 0.4, w.y + w.h * 0.6, u * 6, u * 4, 0, 0, 7); s.c.fill(); }
    for (const [sx0, sx1] of [[0, W * 0.2], [W * 0.8, W]]) { fill(s, rect(sx0, u * 30, sx1 - sx0, u * 42), { col: 'rgb(60,82,64)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.8 }); fill(s, rect(sx0, u * 58, sx1 - sx0, u * 8), { col: 'rgb(70,94,74)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.9 }); }
    for (let i = 0; i < 6; i++) { const x = i < 3 ? W * (0.01 + i * 0.062) : W * (0.81 + (i - 3) * 0.062), y = u * 57; fill(s, rect(x, y - u * 4, W * 0.055, u * 4, u * 0.6), { col: css(mixc([60, 56, 50], [40, 40, 46], R(p, i))), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.95 }); fill(s, oval(x + W * 0.027, b.floor + u * 6, u * 2.4, u * 0.9), { col: 'rgb(30,26,22)', lift: 0.8 }); }
    rod(s, [0, u * 24, W * 0.22, u * 24], u * 0.8, 'rgb(150,120,60)', 1); rod(s, [W * 0.78, u * 24, W, u * 24], u * 0.8, 'rgb(150,120,60)', 1);
    if (has('rack')) fill(s, rect(W * 0.84, u * 18, W * 0.12, u * 6, u * 0.4), { col: 'rgb(80,60,44)', mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.9 });
    p.fx = W * 0.5;
  },
  dining(p) {
    const { s, W, H, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => fill(s, rect(x0, y0, x1 - x0, y1 - y0), { col: 'rgb(84,60,42)', mat: 'wood', sx: u * 50, sy: u * 6, lift: 0.55 }), side: [80, 58, 40], ceil: [150, 140, 116], floor: (y) => fill(s, rect(0, y, W, H - y), { col: 'rgb(70,40,36)', mat: 'cloth', sx: u * 6, sy: u * 3, lift: 0.5 }), inset: 0.04, fl: u * 74 });
    p.out.win = { x: b.bx0, y: u * 20, w: b.bx1 - b.bx0, h: u * 26 };
    for (let i = 0; i < 3; i++) {
      const x = W * (0.08 + i * 0.3), ww = W * 0.24, wy = u * 20;
      s.c.clearRect(x, wy, ww, u * 26); s.r.fillStyle = gray(0.3); s.r.fillRect(x, wy, ww, u * 26);
      p.out.sky.push({ x: x + ww / 2, y: wy + u * 13, z: 0.3, reach: 0.35, k: 0.6 });
      table(p, x + u * 2, b.floor - u * 13 + u * 4, ww - u * 4, u * 13, [80, 60, 44], { cloth: [210, 206, 196] });
      const ty = b.floor - u * 13 + u * 3.6;
      for (const dx of [0.25, 0.75]) { fill(s, oval(x + ww * dx, ty, u * 2.4, u * 0.6), { col: 'rgb(220,216,206)', lift: 1 }); fill(s, oval(x + ww * dx, ty - u * 0.2, u * 1.4, u * 0.36), { col: 'rgb(110,80,50)', lift: 1 }); s.c.fillStyle = 'rgba(200,210,214,0.4)'; s.c.fillRect(x + ww * dx + u * 2.6, ty - u * 2.6, u * 0.8, u * 2.4); }
      if (i === 2) paintThing(s, 'cup', lookOf('cup'), x + ww * 0.5, ty, u, 1, has('drunk') ? 10 : 100, p.fx);
    }
    p.fx = W * 0.5;
  },
  sleeper(p) {
    const { s, W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => fill(s, rect(x0, y0, x1 - x0, y1 - y0), { col: 'rgb(96,66,44)', mat: 'wood', sx: u * 50, sy: u * 6, lift: 0.6 }), side: [90, 62, 42], ceil: [140, 130, 110], floor: (y) => fill(s, rect(0, y, W, p.H - y), { col: 'rgb(60,48,40)', mat: 'cloth', sx: u * 6, sy: u * 3, lift: 0.5 }), inset: 0.22, fl: u * 72 });
    window_(p, { x: W * 0.4, y: u * 18, w: W * 0.2, h: u * 20 }, { bars: 0, col: [96, 66, 44] });
    // two berths, one above the other, blankets turned down at a corner, the pillow dented
    bunk(p, b.bx0 + u * 2, b.floor - u * 6, b.bx1 - b.bx0 - u * 4, { blanket: has('blanket') ? [120, 40, 40] : null, legs: u * 6, col: [96, 66, 44], dent: true });
    bunk(p, b.bx0 + u * 2, u * 40, b.bx1 - b.bx0 - u * 4, { blanket: [120, 40, 40], legs: 0, col: [96, 66, 44], dent: true });
    if (has('case')) { const x = W * 0.46, y = b.floor - u * 8.2; fill(s, rect(x, y - u * 6, u * 12, u * 6, u * 0.5), { col: 'rgb(110,110,106)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.9 }); for (const dx of [3, 9]) rod(s, [x + u * dx, y - u * 6, x + u * dx, y], u * 0.5, 'rgb(60,50,40)', 1); if (has('badge')) fill(s, rect(x + u * 4.5, y - u * 4.6, u * 3, u * 1.4), { col: 'rgb(200,196,180)', lift: 1 }); }
    else { fill(s, rect(W * 0.62, u * 37, u * 4, u * 1.2), { col: 'rgb(60,50,40)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 1 }); rod(s, [W * 0.625, u * 36.8, W * 0.65, u * 36.6], Math.max(1, u * 0.2), 'rgb(160,150,120)', 1); }
    p.fx = W * 0.5;
  },
  van(p) {
    const { s, W, u, has } = p;
    const b = shell(p, { wall: (x0, y0, x1, y1) => boards(p, x0, y0, x1, y1, [86, 70, 52], { upright: false }), side: [76, 62, 46], ceil: [60, 50, 40], floor: (y, a, c) => boardFloor(p, y, a, c, [74, 60, 46]) });
    window_(p, { x: W * 0.44, y: u * 20, w: W * 0.1, h: u * 16 }, { bars: 1 });
    potStove(p, W * 0.17, b.floor + u * 2, 0.8, false, b.top);
    // the hinged desk, down; the tray of watches set out on it; the flag rack; the brake wheel
    table(p, W * 0.32, b.floor - u * 14, W * 0.18, u * 14, [80, 64, 48]);
    if (has('tray')) {
      fill(s, rect(W * 0.34, b.floor - u * 15, W * 0.12, u * 1.2, u * 0.2), { col: 'rgb(90,70,50)', mat: 'wood', sx: u * 4, sy: u * 4, lift: 1 });
      for (let i = 0; i < 8; i++) { const x = W * 0.35 + i * W * 0.013; if (i === 5 && !has('watch')) continue; fill(s, oval(x, b.floor - u * 15.4, u * 0.9, u * 0.5), { col: i === 5 ? 'rgb(170,170,170)' : 'rgb(150,130,80)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 1 }); }
      for (let i = 0; i < (has('umbrella') ? 4 : 3); i++) rod(s, [W * (0.57 + i * 0.02), b.floor + u * 1, W * (0.58 + i * 0.02), b.floor - u * 20], u * 1.2, 'rgb(30,30,32)', 0.9);
    }
    for (let i = 0; i < 4; i++) rod(s, [W * (0.62 + i * 0.015), u * 40, W * (0.62 + i * 0.015), u * 54], u * 1, i % 2 ? 'rgb(150,40,36)' : 'rgb(50,110,60)', 0.95);
    fill(s, rect(W * 0.61, u * 52, W * 0.07, u * 2), { col: 'rgb(60,50,40)', mat: 'wood', sx: u * 10, sy: u * 2, lift: 0.95 });
    const wx = W * 0.8, wy = u * 44;
    s.c.save(); s.c.strokeStyle = 'rgb(40,40,38)'; s.c.lineWidth = u * 1; s.c.beginPath(); s.c.arc(wx, wy, u * 5, 0, 7); s.c.stroke(); s.c.restore();
    rod(s, [wx, wy, wx, b.floor], u * 1.2, 'rgb(40,40,38)', 0.9);
    // mail sacks slumped against the wall like people sitting; the lost property box
    for (let i = 0; i < (has('sack') ? 3 : 2); i++) { const x = W * (0.7 + i * 0.06), y = b.floor + u * 4; fill(s, (g) => { g.moveTo(x - u * 4, y); g.quadraticCurveTo(x - u * 5, y - u * 9, x - u * 1, y - u * 13); g.quadraticCurveTo(x + u * 2, y - u * 15, x + u * 3, y - u * 11); g.quadraticCurveTo(x + u * 5, y - u * 5, x + u * 4, y); g.closePath(); }, { col: 'rgb(120,110,86)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.85 }); }
    fill(s, rect(W * 0.52, b.floor + u * 2 - u * 8, W * 0.12, u * 8), { col: 'rgb(110,90,64)', mat: 'wood', sx: u * 20, sy: u * 4, lift: 0.85 });
    for (let i = 0; i < 8; i++) fill(s, rect(W * 0.53 + i * u * 1.6, b.floor - u * 3.6, u * 1, u * 1.4), { col: 'rgb(30,26,22)', lift: 0.9 });
    p.fx = W * 0.5;
  },
};

export function paintRoom(s: Surf, m: RoomModel): RoomPainted {
  const W = s.w, H = s.h, u = H / 100;
  s.c.clearRect(0, 0, W, H); s.r.fillStyle = gray(0.5); s.r.fillRect(0, 0, W, H); s.s.fillStyle = '#000'; s.s.fillRect(0, 0, W, H);
  const out: RoomPainted = { floor: H * 0.78, win: null, fire: null, lamps: [], sky: [], hand: [W * 0.56, H * 1.04], deep: 0, hots: [] };
  const set = new Set(m.has);
  const p: P = { s, W, H, u, m, out, has: (k) => set.has(k), fx: W * 0.5, seed: m.room.length * 0.137 };
  (ROOM[m.room] ?? ROOM.hut)(p);
  return out;
}
export const ROOM_IDS = Object.keys(ROOM);
