// The cabin: a forgotten room, painted from the game state. The structure is always there; everything that can be
// carried in, built, broken or left behind is painted only when the state says so, and where it would really be.
import { NPC } from '../../content/index';
import { ITEM } from '../../content/items';
import { MARKS } from '../../content/marks';
import type { CabinModel } from '../derive';
import { castShadow, cl, crack, fill, glowStops, groove, hash, oval, poly, ramp, rect, shape, tint, vn, W as gray, type PathFn, type Surf } from '../materials';
import * as obj from '../objects';
import { lying, seated } from '../people';
import { lookOf, paint as paintThing } from '../things';
import { allocate, prefOf, slot, type Slot, type Thing } from './slots';

export interface Rect { x: number; y: number; w: number; h: number }
/** A place in the picture the player can point at. `target` ties it to the actions listed in the panel. */
export interface Hot extends Rect { target: string; label: string }
export interface Geo {
  W: number; H: number; u: number; ux: number; floor: number; top: number;
  win: Rect; door: Rect; table: Rect; cup: Rect; bed: Rect;
  /** Hearth: centre x, body width and height, opening width, height and base y. */
  hx: number; hw: number; hh: number; ow: number; oh: number; ob: number;
}
export interface Painted {
  hots: Hot[];
  /** Where each lamp's flame sits, for the light pass. */
  flames: { id: string; x: number; y: number; lit: boolean; power: number; blue: boolean }[];
  /** The flame of the lamp in the window. */
  winLamp: [number, number];
  /** Small steady glows that give a little light: coals carried in a pot, a pipe. */
  glows: { x: number; y: number; power: number }[];
  /** Where rain comes through the roof: x, the y it falls from, the y it lands. */
  drip: [number, number, number] | null;
}

export function cabinGeo(W: number, H: number): Geo {
  const u = H * 0.01, ux = W / 150, floor = H * 0.78, hw = ux * 38, hh = u * 45;
  return {
    W, H, u, ux, floor, top: u * 5,
    win: { x: ux * 10, y: u * 19, w: ux * 20, h: u * 31 },
    door: { x: ux * 41, y: floor - u * 50, w: ux * 15.5, h: u * 50 },
    table: { x: ux * 58.5, y: floor - u * 13, w: ux * 13, h: u * 13 },
    cup: { x: ux * 59.5, y: u * 19, w: ux * 10.5, h: u * 19 },
    bed: { x: ux * 3, y: floor - u * 7.5, w: ux * 29, h: u * 7.5 },
    hx: ux * 116, hw, hh, ow: hw * 0.62, oh: hh * 0.62, ob: floor - u * 1.5,
  };
}
/** The mouth of the fireplace. */
const mouth = (g: Geo, grow = 0) => (c: CanvasRenderingContext2D): void => {
  const w = g.ow / 2 + grow, oh = g.oh + grow, { hx, ob } = g;
  c.moveTo(hx - w, ob); c.lineTo(hx - w, ob - oh * 0.66); c.quadraticCurveTo(hx, ob - oh * 1.3, hx + w, ob - oh * 0.66); c.lineTo(hx + w, ob); c.closePath();
};
const rgb = (c: number[], k = 1): string => `rgb(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0})`;
const mixc = (a: number[], b: number[], t: number): number[] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const nameOf = (id: string): string => ITEM[id]?.name.toLowerCase() ?? id.replace(/_/g, ' ');
const isCandle = (id: string): boolean => id.includes('candle');

export function paintCabin(s: Surf, g: Geo, m: CabinModel, notches: number): Painted {
  const { W, H, u, ux, floor, top, win, door, hx, hw, hh, ow, oh, ob } = g;
  const X = (v: number): number => v * ux;
  const thin = Math.max(1, u * 0.2);
  const ups = new Set(m.ups), has = (id: string): boolean => ups.has(id);
  const mk = new Set(m.marks), home = m.home;
  const hots: Hot[] = [], flames: Painted['flames'] = [], glows: Painted['glows'] = [];
  const jobs: { z: number; i: number; run: () => void }[] = [];
  const later = (z: number, run: () => void): void => { jobs.push({ z, i: jobs.length, run }); };
  const hot = (target: string, label: string, d: Rect): void => { hots.push({ target, label, x: d.x, y: d.y, w: d.w, h: d.h }); };
  const cut = (path: PathFn): void => { const c = s.c; c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); path(c); c.fillStyle = '#000'; c.fill(); c.restore(); };
  const hl = hx - hw / 2, hr = hx + hw / 2, mt = floor - hh, cl2 = hx - hw * 0.36, soot = cl(m.fire.soot / 100);
  const T = has('table') ? { x: X(58), y: floor - u * 16.5, w: X(14), h: u * 16.5 } : g.table;
  const bed = g.bed, bench = has('hearth_bench');
  s.c.clearRect(0, 0, W, H); s.r.fillStyle = gray(0.5); s.r.fillRect(0, 0, W, H); s.s.fillStyle = '#000'; s.s.fillRect(0, 0, W, H);

  // ------------------------------------------------------------ log walls
  const rows = 11, lh = (floor - top) / rows;
  const wallWear = 1 - m.parts.walls / 100, chinked = has('chinking');
  for (let i = 0; i < rows; i++) {
    const y = top + i * lh, t = hash(i * 3.7 + 1);
    const col = mixc([104, 80, 58], [74, 60, 48], t);
    fill(s, rect(0, y, W, lh), { col: rgb(col), mat: 'wood', sx: u * 70, sy: lh * 1.15, ox: hash(i + 9) * 400, oy: y, lift: 0.66 });
    // each log is round: high along its middle, falling away to the seams
    shape(s, rect(0, y, W, lh), ramp(s.r, 0, y, 0, y + lh, [0, gray(0.38)], [0.3, gray(0.95)], [0.55, '#fff'], [0.85, gray(0.7)], [1, gray(0.3)]));
    tint(s, rect(0, y, W, lh), ramp(s.c, 0, y, 0, y + lh, [0, 'rgb(190,190,190)'], [0.35, '#fff'], [0.75, 'rgb(205,205,205)'], [1, 'rgb(110,110,110)']));
    for (let j = 0; j < 3; j++) {
      const x0 = hash(i * 13 + j * 1.7) * W, yy = y + lh * (0.25 + 0.5 * hash(i * 7 + j * 3));
      crack(s, x0, yy, W * (0.03 + 0.07 * hash(i + j * 5)), (hash(i * j + 2) - 0.5) * 0.1, i * 31 + j, Math.max(1, u * 0.14));
    }
    if (hash(i * 5.3 + 1) > 0.3) {
      const kx = hash(i * 9.1 + 4) * W, ky = y + lh * 0.52;
      fill(s, oval(kx, ky, u * 1.3, u * 0.8), { col: 'rgb(34,24,16)', lift: 0.5 });
      s.c.strokeStyle = 'rgba(30,20,12,0.35)'; s.c.lineWidth = thin; s.c.beginPath(); s.c.ellipse(kx, ky, u * 2.3, u * 1.4, 0, 0, 7); s.c.stroke();
    }
    // the seam: old clay and moss chinking, fallen out in places, or packed tight again with fresh moss
    groove(s, [0, y + lh, W, y + lh], u * 0.7, 0.85, 0.95);
    for (let x = 0; x < W;) {
      const len = ux * (3 + 9 * hash(i * 17 + x)), gap = !chinked && hash(i * 23 + x * 0.7) < 0.3 + wallWear * 0.4;
      if (!gap) {
        s.c.fillStyle = chinked ? `rgba(${92 + 16 * hash(x)},${106 + 14 * hash(x + 1)},70,0.34)` : `rgba(${112 + 20 * hash(x)},${106 + 16 * hash(x + 1)},86,0.26)`;
        s.c.fillRect(x, y + lh - u * 0.42, len, u * (chinked ? 0.5 : 0.4));
        s.r.fillStyle = 'rgba(150,150,150,0.8)'; s.r.fillRect(x, y + lh - u * 0.42, len, u * 0.4);
      }
      x += len + (chinked ? 0 : ux * hash(x + i));
    }
  }
  const damp = (x: number, y: number, r: number, a: number): void => tint(s, rect(x - r, y - r, r * 2, r * 2), glowStops(s.c, x, y, r, [0, `rgba(44,58,48,${a})`], [0.6, `rgba(52,60,50,${a * 0.5})`], [1, 'rgba(60,64,54,0)']), 'multiply');
  damp(X(4), floor - u * 6, u * 26, 0.75); damp(win.x + win.w * 0.5, win.y + win.h + u * 12, u * 15, 0.6); damp(X(84), floor - u * 2, u * 13, 0.45 + wallWear * 0.4); damp(X(147), u * 30, u * 22, 0.55);
  if (m.parts.roof < 45) { damp(X(50), top + u * 4, u * 14, 0.8); for (let i = 0; i < 4; i++) groove(s, [X(47 + i * 2.2), top, X(47 + i * 2.2) + (hash(i) - 0.5) * u, top + u * (8 + 14 * hash(i + 3))], thin, 0.5, 0.1); }
  tint(s, rect(0, top, W, floor - top), ramp(s.c, 0, 0, W, 0, [0, 'rgb(120,120,124)'], [0.14, 'rgb(220,220,220)'], [0.7, '#fff'], [1, 'rgb(150,150,150)']));
  // where the walls are bad and nobody has packed the gaps, the day shows between the logs
  if (!chinked && m.parts.walls < 45) {
    const n = Math.round((45 - m.parts.walls) / 6) + 1, busy: Rect[] = [{ x: win.x - u * 4, y: win.y - u * 4, w: win.w + u * 8, h: win.h + u * 10 }, { x: door.x - u * 3, y: door.y - u * 3, w: door.w + u * 6, h: door.h + u * 3 }, { x: hl - u, y: 0, w: hw + u * 2, h: floor }, { x: g.cup.x - u, y: g.cup.y - u, w: g.cup.w + u * 2, h: g.cup.h + u * 2 }];
    for (let i = 0, k = 0; i < n && k < 40; k++) {
      const row = 1 + Math.floor(hash(k * 7.7 + 3) * 9), y = top + (row + 1) * lh - u * 0.34, x = W * (0.02 + 0.94 * hash(k * 3.3 + 1)), len = u * (2 + 5 * hash(k + 11));
      if (busy.some((b) => x + len > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)) continue;
      const t = Math.max(1, u * 0.2);
      cut(poly(x, y + t / 2, x + len * 0.3, y, x + len * 0.75, y + t * 0.2, x + len, y + t / 2, x + len * 0.6, y + t, x + len * 0.2, y + t * 0.85)); i++;
    }
  }

  // ------------------------------------------------------------- ceiling
  fill(s, rect(0, 0, W, top), { col: 'rgb(34,26,20)', mat: 'wood', sx: u * 60, sy: u * 8, lift: 0.3 });
  for (let x = X(7); x < W; x += X(23)) fill(s, rect(x, 0, X(3.4), top - u * 1.2), { col: 'rgb(58,42,30)', mat: 'wood', sx: u * 8, sy: u * 40, rot: 1.57, lift: 0.75 });
  fill(s, rect(0, top - u * 1.8, W, u * 1.8), { col: 'rgb(70,52,36)', mat: 'wood', sx: u * 70, sy: u * 4, lift: 0.85 });
  tint(s, rect(0, top, W, u * 12), ramp(s.c, 0, top, 0, top + u * 12, [0, 'rgb(70,70,74)'], [1, '#fff']));
  if (m.parts.roof < 30) for (let i = 0; i < 3 + Math.round((30 - m.parts.roof) / 8); i++) { const x = X(12 + 130 * hash(i * 5.1 + 2)), y = u * (0.6 + 2 * hash(i + 7)), r = u * (0.18 + 0.2 * hash(i + 3)); cut(oval(x, y, r * 1.6, r)); }
  const web = (cx: number, cy: number, dx: number, dy: number, r: number): void => {
    s.c.strokeStyle = 'rgba(170,170,166,0.1)'; s.c.lineWidth = Math.max(1, u * 0.12); s.c.beginPath();
    for (let i = 0; i < 6; i++) { const a = 0.08 + i * 0.29; s.c.moveTo(cx, cy); s.c.lineTo(cx + dx * Math.cos(a) * r, cy + dy * Math.sin(a) * r); }
    for (const k of [0.35, 0.58, 0.8, 1]) { s.c.moveTo(cx + dx * k * r, cy + dy * u * 0.2); s.c.quadraticCurveTo(cx + dx * k * r * 0.6, cy + dy * k * r * 0.6, cx + dx * u * 0.2, cy + dy * k * r); }
    s.c.stroke();
  };
  web(0, top, 1, 1, u * 12); web(W, top, -1, 1, u * 8); web(hx - hw * 0.36, top, -1, 1, u * 7);

  // --------------------------------------------------------------- floor
  const bx = (i: number, y: number): number => W / 2 + i * ux * (12 + 9 * (y - floor) / (H - floor));
  for (let i = -10; i < 10; i++) {
    const t = hash(i * 2.9 + 40), col = mixc([92, 72, 54], [66, 54, 44], t);
    fill(s, poly(bx(i, floor), floor, bx(i + 1, floor), floor, bx(i + 1, H), H, bx(i, H), H), { col: rgb(col), mat: 'wood', sx: u * 14, sy: u * 90, rot: 1.5708 + i * 0.03, ox: i * 37, lift: 0.5 + 0.06 * (t - 0.5) });
    groove(s, [bx(i, floor), floor, bx(i, H), H], thin * 1.5, 0.85, 0.9);
    const jy = floor + (H - floor) * (0.15 + 0.7 * hash(i + 50));
    groove(s, [bx(i, jy), jy, bx(i + 1, jy), jy], thin, 0.7, 0.7);
    for (const k of [0.2, 0.8]) { const nx = bx(i, jy) + (bx(i + 1, jy) - bx(i, jy)) * k; fill(s, oval(nx, jy + u * 0.8, thin * 0.9, thin * 0.7), { col: 'rgb(26,22,20)', lift: 0.35 }); }
    if (hash(i + 60) < 0.25) crack(s, bx(i + 0.5, floor + u * 4), floor + u * (3 + 8 * hash(i + 61)), u * (5 + 8 * hash(i + 62)), 1.5, i + 63, thin);
  }
  // a board broken through near the bed
  fill(s, poly(bx(-9, H - u * 9), H - u * 9, bx(-8, H - u * 10), H - u * 10, bx(-8, H - u * 3), H - u * 3, bx(-8.6, H - u * 4.5), H - u * 4.5, bx(-9, H - u * 2), H - u * 2), { col: 'rgb(6,5,4)', lift: 0.05 });
  tint(s, rect(0, floor, W, u * 5), ramp(s.c, 0, floor, 0, floor + u * 5, [0, 'rgb(60,60,62)'], [1, '#fff']));
  tint(s, rect(0, floor - u * 4, W, u * 4), ramp(s.c, 0, floor - u * 4, 0, floor, [0, '#fff'], [1, 'rgb(96,96,96)']));
  // the door in the floor: iron-bound, flush with the boards, easy to walk over
  const trap = { x0: bx(4.1, floor + u * 9), x1: bx(6.9, floor + u * 9), y0: floor + u * 7.5, y1: floor + u * 14.5 };
  {
    const { x0, x1, y0, y1 } = trap, x0b = bx(4.1, y1), x1b = bx(6.9, y1);
    groove(s, [x0, y0, x1, y0, x1b, y1, x0b, y1, x0, y0], thin * 1.4, 0.8, 0.85);
    for (const k of [0.25, 0.75]) fill(s, poly(x0 + (x1 - x0) * k - u * 0.5, y0, x0 + (x1 - x0) * k + u * 0.5, y0, x0b + (x1b - x0b) * k + u * 0.6, y1, x0b + (x1b - x0b) * k - u * 0.6, y1), { col: 'rgb(30,27,25)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.58 });
  }
  // what lies flat on the boards: water, scorch marks, prints, the dust
  const markHot = (id: string, d: Rect): void => { if (MARKS[id]) hot(`mark:${id}`, MARKS[id].name, d); };
  const drip: Painted['drip'] = m.wet ? [X(50), top + u * 0.5, floor + u * 8] : null;
  if (drip) {
    fill(s, oval(drip[0], drip[2], u * 6, u * 1.4), { col: 'rgb(20,22,24)', lift: 0.4 });
    s.c.fillStyle = 'rgba(170,186,196,0.18)'; s.c.beginPath(); s.c.ellipse(drip[0] - u * 1.5, drip[2] - u * 0.3, u * 2.4, u * 0.3, 0, 0, 7); s.c.fill();
  }
  if (mk.has('puddle')) { const px = hx - ow * 0.95, py = floor + u * 9.4; fill(s, oval(px, py, u * 4.2, u * 1), { col: 'rgb(22,22,24)', lift: 0.42 }); s.c.fillStyle = 'rgba(170,186,196,0.16)'; s.c.fillRect(px - u * 2, py - u * 0.25, u * 2.2, thin); markHot('puddle', { x: px - u * 4.5, y: py - u * 1.5, w: u * 9, h: u * 3 }); }
  if (mk.has('burn')) { const px = hx - ow * 0.78, py = floor + u * 8.4; fill(s, oval(px, py, u * 1.3, u * 0.55), { col: 'rgb(10,8,7)', lift: 0.3 }); tint(s, oval(px, py, u * 2.4, u * 1), glowStops(s.c, px, py, u * 2.4, [0, 'rgba(40,30,24,0.8)'], [1, 'rgba(80,70,60,0)'])); markHot('burn', { x: px - u * 2, y: py - u, w: u * 4, h: u * 2 }); }
  if (mk.has('mud')) { for (let i = 0; i < 7; i++) fill(s, oval(door.x + door.w * 0.5 + i * X(3.4), floor + u * (3 + i * 1.5) + (i % 2) * u, u * 1.1, u * 0.5, 0.3), { col: 'rgb(34,28,22)', lift: 0.54 }); markHot('mud', { x: door.x + door.w * 0.3, y: floor + u * 2, w: X(26), h: u * 13 }); }
  if (mk.has('ash_prints')) {
    for (let i = 0; i < 8; i++) { const t = i / 7, px = X(72) + (hx - u * 8 - X(72)) * t, py = floor + u * (13 - 10 * t) + (i % 2 ? u * 0.8 : 0); fill(s, oval(px, py, u * 0.62, u * 0.3, 0.2), { col: 'rgb(150,146,138)', lift: 0.55 }); for (let j = 0; j < 4; j++) fill(s, oval(px + u * (0.5 + j * 0.1), py - u * (0.32 - j * 0.12), u * 0.12, u * 0.1), { col: 'rgb(150,146,138)', lift: 0.55 }); }
    markHot('ash_prints', { x: X(70), y: floor + u * 2, w: hx - X(70), h: u * 13 });
  }
  if (mk.has('groove')) {
    const x0 = bx(-3, floor + u * 12), y0 = floor + u * 10;
    fill(s, poly(x0, y0, x0 + X(8), y0, x0 + X(8.4), y0 + u * 3, x0 + X(0.3), y0 + u * 3), { col: 'rgb(8,7,6)', lift: 0.08 });
    groove(s, [x0 + X(1), y0 + u * 1.6, x0 + X(7.4), y0 + u * 1.4], u * 0.5, 0.2, 0.9);
    fill(s, poly(x0 + X(9), y0 + u * 3.6, x0 + X(17), y0 + u * 2.2, x0 + X(17.3), y0 + u * 3.6, x0 + X(9.2), y0 + u * 5), { col: 'rgb(84,66,48)', mat: 'wood', sx: u * 30, sy: u * 4, lift: 0.7 });
    markHot('groove', { x: x0, y: y0 - u, w: X(18), h: u * 7 });
  }
  if (mk.has('moss')) { for (let i = 0; i < 14; i++) fill(s, oval(X(74 + 22 * hash(i * 2.1)), floor + u * (0.6 + 2.4 * hash(i + 5)), u * (0.5 + 0.7 * hash(i)), u * 0.35), { col: rgb(mixc([60, 82, 44], [86, 96, 60], hash(i + 1))), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.62 }); markHot('moss', { x: X(73), y: floor - u, w: X(24), h: u * 5 }); }
  if (mk.has('sat_in')) { const px = X(145), py = floor + u * 3.5; tint(s, oval(px, py, u * 4, u * 1.4), glowStops(s.c, px, py, u * 4, [0, 'rgba(255,255,255,0.0)'], [0.75, 'rgba(70,64,58,0.45)'], [1, 'rgba(255,255,255,0)']), 'multiply'); shape(s, oval(px, py, u * 3.2, u * 1.1), gray(0.42)); markHot('sat_in', { x: px - u * 4, y: py - u * 1.5, w: u * 8, h: u * 3 }); }

  // -------------------------------------------------------------- window
  const sillY = win.y + win.h + u * 1.7;
  {
    const c = u * 2.2;
    fill(s, rect(win.x - c, win.y - c, win.w + c * 2, win.h + c * 2), { col: 'rgb(64,48,34)', mat: 'wood', sx: u * 8, sy: u * 60, rot: 1.57, lift: 0.86 });
    fill(s, rect(win.x - c, win.y - c, win.w + c * 2, c), { col: 'rgb(70,52,36)', mat: 'wood', sx: u * 50, sy: u * 5, lift: 0.9 });
    fill(s, rect(win.x - u * 0.6, win.y - u * 0.6, win.w + u * 1.2, win.h + u * 1.2), { col: 'rgb(22,16,12)', lift: 0.35 });
    fill(s, rect(win.x - u * 4, win.y + win.h + c - u * 0.5, win.w + u * 8, u * 1.9, u * 0.3), { col: 'rgb(78,58,40)', mat: 'wood', sx: u * 50, sy: u * 5, lift: 0.95 });
    tint(s, rect(win.x - u * 4, win.y + win.h + c + u * 1.4, win.w + u * 8, u * 5), ramp(s.c, 0, win.y + win.h + c + u * 1.4, 0, win.y + win.h + c + u * 6.4, [0, 'rgb(90,90,90)'], [1, '#fff']));
    // the glass: cut clean out of the wall so the world shows through
    s.c.clearRect(win.x, win.y, win.w, win.h);
    s.r.fillStyle = gray(0.3); s.r.fillRect(win.x, win.y, win.w, win.h);
    const pw = win.w / 2, ph = win.h / 2;
    // a cracked pane, and how it was dealt with: amber resin down the line, or newspaper pasted over
    if (mk.has('pane_crack') || mk.has('pane_resin')) {
      const pts = [win.x + u, win.y + ph + u, win.x + pw * 0.4, win.y + ph + ph * 0.42, win.x + pw * 0.62, win.y + ph + ph * 0.55, win.x + pw - u, win.y + win.h - u];
      if (mk.has('pane_resin')) { for (const [g2, st] of [[s.c, 'rgba(196,128,36,0.9)'], [s.r, gray(0.75)]] as [CanvasRenderingContext2D, string][]) { g2.strokeStyle = st; g2.lineWidth = u * 0.4; g2.beginPath(); g2.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g2.lineTo(pts[i], pts[i + 1]); g2.stroke(); } }
      else { s.c.strokeStyle = 'rgba(200,208,212,0.55)'; s.c.lineWidth = Math.max(1, u * 0.12); s.c.beginPath(); s.c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) s.c.lineTo(pts[i], pts[i + 1]); s.c.stroke(); }
      markHot(mk.has('pane_resin') ? 'pane_resin' : 'pane_crack', { x: win.x, y: win.y + ph, w: pw, h: ph });
    } else if (m.parts.windows < 50 && (m.window === 'glazed' || m.window === 'pane')) {
      s.c.strokeStyle = 'rgba(196,204,208,0.32)'; s.c.lineWidth = Math.max(1, u * 0.1); s.c.beginPath();
      let px = win.x + win.w - u * 0.6, py = win.y + u * 1.4; s.c.moveTo(px, py);
      for (let i = 0; i < 7; i++) { px -= pw * (0.09 + 0.06 * hash(i + 70)); py += ph * (0.1 + 0.07 * hash(i + 71)) * (i % 2 ? 0.5 : 1.2); s.c.lineTo(px, py); }
      s.c.moveTo(win.x + win.w - pw * 0.3, win.y + ph * 0.3); s.c.lineTo(win.x + win.w - pw * 0.12, win.y + ph * 0.55);
      s.c.stroke();
    }
    if (mk.has('pane_paper')) {
      const x0 = win.x + pw + u * 0.45, y0 = win.y, w0 = pw - u * 0.45, h0 = ph - u * 0.45;
      fill(s, rect(x0, y0, w0, h0), { col: 'rgb(168,158,128)', mat: 'grime', sx: u * 8, sy: u * 8, lift: 0.62, grain: 0.8 });
      for (let i = 0; i < 9; i++) { s.c.fillStyle = 'rgba(40,36,30,0.35)'; s.c.fillRect(x0 + u, y0 + u * (1.4 + i * 1.5), w0 * (0.4 + 0.5 * hash(i + 3)), Math.max(1, u * 0.3)); }
      s.c.fillStyle = 'rgba(30,26,22,0.55)'; s.c.fillRect(x0 + u, y0 + u * 0.6, w0 - u * 2, u * 0.7);
      markHot('pane_paper', { x: x0, y: y0, w: w0, h: h0 });
    }
    // what fills the frame: rags stuffed into it, or boards nailed across it
    if (m.window === 'rags') {
      // cloth bunched into the empty frame, filling all but a ragged gap at the top: dark, sodden, folded
      const RAG: [number, number, number][] = [[74, 64, 54], [60, 54, 50], [82, 66, 50], [66, 62, 58]];
      const bands = 4;
      for (let i = 0; i < bands; i++) {
        const y0 = win.y + win.h * (0.2 + 0.2 * i) - u * 0.4 * hash(i + 2), y1 = Math.min(win.y + win.h, y0 + win.h * 0.26);
        const pts: number[] = [win.x, y1];
        for (let k = 0; k <= 6; k++) pts.push(win.x + (win.w * k) / 6, y0 + u * 0.9 * (hash(i * 7 + k) - 0.5) + (k % 2 ? u * 0.5 : 0));
        pts.push(win.x + win.w, y1);
        fill(s, poly(...pts), { col: rgb(RAG[i % 4]), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.4 + 0.05 * i });
        groove(s, [win.x + win.w * 0.1, y0 + win.h * 0.12, win.x + win.w * 0.55, y0 + win.h * 0.1 + u * 0.4, win.x + win.w * 0.9, y0 + win.h * 0.14], Math.max(1, u * 0.18), 0.3, 0.25);
      }
    } else if (m.window === 'boarded') {
      for (let i = 0; i < 4; i++) {
        const y = win.y - u * 0.6 + i * (win.h + u * 1.2) / 4;
        fill(s, poly(win.x - u * 1.2, y + u * 0.3 * (i % 2), win.x + win.w + u * 1.2, y, win.x + win.w + u * 1.2, y + (win.h + u * 1.2) / 4 - u * 0.4, win.x - u * 1.2, y + (win.h + u * 1.2) / 4 - u * 0.4 + u * 0.3 * (i % 2)), { col: 'rgb(84,64,44)', mat: 'wood', sx: u * 40, sy: u * 6, lift: 0.88 });
      }
    } else if (m.parts.windows < 30) fill(s, poly(win.x, win.y + win.h * 0.56, win.x + win.w * 0.5, win.y + win.h * 0.5, win.x + win.w * 0.5, win.y + win.h * 0.78, win.x, win.y + win.h * 0.84), { col: 'rgb(80,62,44)', mat: 'wood', sx: u * 40, sy: u * 6, lift: 0.9 });
    // sash bars, and a bead of pine glue round every pane once they are sealed
    fill(s, rect(win.x + pw - u * 0.45, win.y, u * 0.9, win.h), { col: 'rgb(52,40,30)', lift: 0.8 });
    fill(s, rect(win.x, win.y + ph - u * 0.45, win.w, u * 0.9), { col: 'rgb(52,40,30)', lift: 0.8 });
    if (has('window_seal')) for (const [px, py] of [[win.x, win.y], [win.x + pw, win.y], [win.x, win.y + ph], [win.x + pw, win.y + ph]]) { s.c.strokeStyle = 'rgba(16,12,10,0.95)'; s.c.lineWidth = u * 0.5; s.c.strokeRect(px + u * 0.3, py + u * 0.3, pw - u * 0.6, ph - u * 0.6); s.r.strokeStyle = gray(0.7); s.r.lineWidth = u * 0.5; s.r.strokeRect(px + u * 0.3, py + u * 0.3, pw - u * 0.6, ph - u * 0.6); }
    if (has('window_bars')) for (let i = 1; i <= 4; i++) { const x = win.x + (win.w * i) / 5; fill(s, rect(x - u * 0.35, win.y - u * 0.8, u * 0.7, win.h + u * 1.6), { col: 'rgb(30,28,27)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.95 }); }
    if (mk.has('handprint')) {
      s.c.fillStyle = 'rgba(206,212,214,0.5)'; const px = win.x + win.w * 0.3, py = win.y + win.h * 0.66;
      s.c.beginPath(); s.c.ellipse(px, py, u * 1.3, u * 1.5, 0, 0, 7); s.c.fill();
      for (let i = 0; i < 5; i++) { s.c.beginPath(); s.c.ellipse(px - u * 1.4 + i * u * 0.7, py - u * (2.2 + (i === 2 ? 0.5 : i === 0 || i === 4 ? -0.5 : 0.2)), u * 0.28, u * 0.9, (i - 2) * 0.12, 0, 7); s.c.fill(); }
      markHot('handprint', { x: px - u * 2.5, y: py - u * 4, w: u * 5, h: u * 6 });
    }
    web(win.x, win.y, 1, 1, u * 6);
    hot('window', 'the window', { x: win.x - c, y: win.y - c, w: win.w + c * 2, h: win.h + c * 2 });
  }

  // ---------------------------------------------------------------- door
  {
    const d = door, wear = 1 - m.parts.door / 100;
    fill(s, rect(d.x - u * 1.8, d.y - u * 1.8, d.w + u * 3.6, d.h + u * 1.8), { col: 'rgb(46,34,24)', mat: 'wood', sx: u * 7, sy: u * 60, rot: 1.57, lift: 0.88 });
    for (let i = 0; i < 4; i++) {
      const px = d.x + (i / 4) * d.w, t = hash(i + 80);
      fill(s, rect(px, d.y, d.w / 4, d.h), { col: rgb(mixc([78, 58, 42], [58, 46, 36], t)), mat: 'wood', sx: u * 9, sy: u * 80, rot: 1.5708, ox: i * 53, lift: 0.7 + 0.04 * t });
      if (i) groove(s, [px, d.y, px, d.y + d.h], thin * 1.6, 0.85, 0.9);
      crack(s, px + d.w / 8, d.y + d.h * (0.2 + 0.5 * hash(i + 82)), d.h * (0.1 + 0.2 * wear), 1.57, i + 83, thin);
    }
    tint(s, rect(d.x, d.y + d.h * 0.7, d.w, d.h * 0.3), ramp(s.c, 0, d.y + d.h * 0.7, 0, d.y + d.h, [0, '#fff'], [1, 'rgb(96,104,98)']));
    for (const f of [0.16, 0.8]) {
      const y = d.y + d.h * f;
      fill(s, rect(d.x, y - u * 1.3, d.w, u * 2.6), { col: 'rgb(66,50,36)', mat: 'wood', sx: u * 40, sy: u * 6, lift: 0.85 });
      fill(s, poly(d.x, y - u * 0.6, d.x + d.w * 0.6, y - u * 0.42, d.x + d.w * 0.66, y, d.x + d.w * 0.6, y + u * 0.42, d.x, y + u * 0.6), { col: 'rgb(40,32,28)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.95 });
      for (const nx of [0.08, 0.3, 0.5]) fill(s, oval(d.x + d.w * nx, y, u * 0.26, u * 0.26), { col: 'rgb(58,44,36)', lift: 1 });
    }
    fill(s, rect(d.x + d.w * 0.8, d.y + d.h * 0.5, d.w * 0.12, u * 3.6, u * 0.3), { col: 'rgb(34,30,28)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.95 });
    s.c.strokeStyle = 'rgb(30,27,25)'; s.c.lineWidth = u * 0.5; s.c.beginPath(); s.c.arc(d.x + d.w * 0.86, d.y + d.h * 0.5 + u * 4.5, u * 1.1, 0, 7); s.c.stroke();
    fill(s, rect(d.x - u * 1.8, floor - u * 0.7, d.w + u * 3.6, u * 1.4), { col: 'rgb(40,30,20)', mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.7 });
    tint(s, rect(d.x, d.y, d.w, u * 3.5), ramp(s.c, 0, d.y, 0, d.y + u * 3.5, [0, 'rgb(90,90,90)'], [1, '#fff']));
    // a bad door lets the day in round its foot; the panel the axe split lets it in at the top
    if (wear > 0.6) cut(poly(d.x + u * 1.5, floor - u * 0.85, d.x + d.w * 0.5, floor - u * (0.9 + wear * 0.5), d.x + d.w - u * 1.5, floor - u * 0.85, d.x + d.w - u * 1.5, floor - u * 0.7, d.x + u * 1.5, floor - u * 0.7));
    if (mk.has('axe_panel')) {
      const ax = d.x + d.w * 0.42, ay = d.y + d.h * 0.06;
      cut(poly(ax, ay, ax + u * 0.9, ay + u * 3, ax + u * 0.5, ay + u * 6, ax + u * 1, ay + u * 10, ax + u * 0.3, ay + u * 13, ax + u * 0.1, ay + u * 9.6, ax + u * 0.2, ay + u * 5.8, ax - u * 0.3, ay + u * 2.6));
      for (let i = 0; i < 6; i++) groove(s, [ax + u * (i % 2 ? 1.6 : -0.6), ay + u * (1 + i * 2), ax + u * (i % 2 ? 3 : -2), ay + u * (1.6 + i * 2)], thin, 0.3, 0.8);
      markHot('axe_panel', { x: ax - u * 3, y: ay, w: u * 7, h: u * 14 });
    }
    if (has('peephole')) { const px = d.x + d.w * 0.5, py = d.y + u * 15; fill(s, oval(px, py, u * 0.7, u * 0.7), { col: 'rgb(10,9,8)', lift: 0.2 }); fill(s, rect(px - u * 1.1, py - u * 2.6, u * 2.2, u * 1.9, u * 0.2), { col: 'rgb(92,70,48)', mat: 'wood', sx: u * 6, sy: u * 6, lift: 1 }); }
    if (has('door_carving')) { const y0 = d.y - u * 1.75; for (let i = 0; i < 26; i++) { const x = d.x - u * 1.4 + (i / 26) * (d.w + u * 2.8); groove(s, [x, y0 + u * 1.5, x + u * 0.9, y0 + u * 0.2], Math.max(1, u * 0.16), 0.6, 0.8); } }
    // a notch in the frame for every day counted, and one cut deeper than the rest
    const nx = d.x + d.w + u * 0.5;
    for (let i = 0; i < Math.min(60, notches); i++) { const ny = d.y + u * 6 + i * u * 0.7; groove(s, [nx, ny, nx + u * (i % 5 === 4 ? 1.1 : 0.7), ny], Math.max(1, u * 0.14), 0.5, 0.6); s.c.strokeStyle = 'rgba(170,140,100,0.35)'; s.c.lineWidth = Math.max(1, u * 0.1); s.c.beginPath(); s.c.moveTo(nx, ny + u * 0.14); s.c.lineTo(nx + u * 0.7, ny + u * 0.14); s.c.stroke(); }
    if (mk.has('deathmark')) { const ny = d.y + u * 6 + Math.min(60, notches) * u * 0.7 + u * 0.4; groove(s, [nx - u * 0.2, ny, nx + u * 1.5, ny + u * 0.1], Math.max(1, u * 0.34), 0.95, 1); markHot('deathmark', { x: nx - u, y: ny - u, w: u * 3.4, h: u * 2 }); }
    if (has('door_bar')) for (const x of [d.x - u * 2.8, d.x + d.w + u * 0.9]) fill(s, rect(x, d.y + d.h * 0.46 - u * 0.9, u * 1.9, u * 4.9), { col: 'rgb(30,27,25)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 1 });
    if (m.barred) {
      if (has('door_bar')) {
        const y = d.y + d.h * 0.46;
        castShadow(s, d.x + d.w / 2, y + u * 3, d.w * 0.5, u * 2, hx, 0.4);
        fill(s, rect(d.x - u * 3.6, y, d.w + u * 7.2, u * 3, u * 0.3), { col: 'rgb(86,64,44)', mat: 'wood', sx: u * 50, sy: u * 6, lift: 1 });
        tint(s, rect(d.x - u * 3.6, y + u * 3, d.w + u * 7.2, u * 1.2), 'rgba(0,0,0,0.5)', 'source-over');
        for (const x of [d.x - u * 2.8, d.x + d.w + u * 0.9]) fill(s, rect(x, y - u * 0.9, u * 1.9, u * 1.6), { col: 'rgb(30,27,25)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 1 });
      } else {
        // no bar: a plank wedged under the latch and against the floor
        const lx = d.x + d.w * 0.84, ly = d.y + d.h * 0.52, fx2 = d.x + d.w * 0.18, fy = floor + u * 4;
        castShadow(s, (lx + fx2) / 2, fy, d.w * 0.4, ly - fy, hx, 0.4);
        fill(s, poly(lx - u * 1.2, ly - u * 0.4, lx + u * 0.9, ly + u * 0.6, fx2 + u * 1.4, fy, fx2 - u * 1.2, fy - u * 0.6), { col: 'rgb(90,68,46)', mat: 'wood', sx: u * 50, sy: u * 5, rot: -0.9, lift: 1 });
      }
    }
    if (m.ashLine) for (let i = 0; i <= 16; i++) { const x = d.x - u * 1.5 + (i / 16) * (d.w + u * 3); fill(s, oval(x, floor + u * 1.6 + (hash(i + 50) - 0.5) * u * 0.3, u * 0.9, u * 0.36), { col: 'rgb(150,146,138)', lift: 0.56 }); }
    if (has('heavy_curtain')) {
      const ry = d.y - u * 3.4, x0 = d.x + d.w - u * 3.6, x1 = d.x + d.w + u * 2.2;
      groove(s, [d.x - u * 2.5, ry, d.x + d.w + u * 2.6, ry], u * 0.6, 0.9, 0.2);
      fill(s, (c) => { c.moveTo(x0, ry); c.lineTo(x1, ry); c.lineTo(x1 + u * 0.4, floor - u * 0.4); for (let i = 5; i >= 0; i--) c.lineTo(x0 + (i / 5) * (x1 - x0) - u * 0.6, floor - u * 0.4 + (i % 2 ? u * 0.6 : 0)); c.closePath(); }, { col: 'rgb(78,40,34)', mat: 'cloth', sx: u * 5, sy: u * 5, lift: 0.9 });
      for (let i = 1; i < 5; i++) groove(s, [x0 + (i / 5) * (x1 - x0), ry + u * 0.4, x0 + (i / 5) * (x1 - x0) + (hash(i) - 0.5) * u, floor - u], thin * 1.4, 0.4, 0.5);
    }
    if (home && has('ash_box')) { const x = X(39), y = floor + u * 1.6; castShadow(s, x, y, u * 3, u * 2, hx, 0.5); fill(s, rect(x - u * 1.6, y - u * 2, u * 3.2, u * 2, u * 0.2), { col: 'rgb(84,64,44)', mat: 'wood', sx: u * 10, sy: u * 3, lift: 0.9 }); fill(s, oval(x, y - u * 2, u * 1.3, u * 0.35), { col: 'rgb(150,146,138)', lift: 0.6 }); }
    hot('door', m.barred ? 'the door, barred' : 'the door', { x: d.x - u * 2, y: d.y - u * 2, w: d.w + u * 4, h: d.h + u * 3 });
  }

  // ------------------------------------------------- shelves, pegs, wall fixtures
  const shelf = (x0: number, x1: number, y: number, col = 'rgb(78,58,40)'): void => {
    castShadow(s, (x0 + x1) / 2, y + u * 1.2, (x1 - x0) * 0.5, u * 1.2, hx, 0.35);
    fill(s, rect(x0, y, x1 - x0, u * 1.2), { col, mat: 'wood', sx: u * 40, sy: u * 4, lift: 1 });
    tint(s, rect(x0, y + u * 1.2, x1 - x0, u * 2.4), ramp(s.c, 0, y + u * 1.2, 0, y + u * 3.6, [0, 'rgb(90,90,90)'], [1, '#fff']));
    for (const b of [x0 + u * 1, x1 - u * 1.8]) fill(s, poly(b, y + u * 1.2, b + u * 0.8, y + u * 1.2, b, y + u * 3.4), { col: 'rgb(54,40,28)', lift: 0.95 });
  };
  const nail = (x: number, y: number): void => fill(s, oval(x, y, u * 0.28, u * 0.28), { col: 'rgb(36,32,30)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 1 });
  const slots = new Map<string, Slot>();
  const add = (sl: Slot): void => { slots.set(sl.id, sl); };
  if (home) {
    // the old shelf by the door, grey with dust, and a nail for a coat
    shelf(X(32.8), X(38.8), u * 24, 'rgb(66,52,40)');
    add(slot('door_shelf', X(33.2), X(38.4), u * 24, u * 6, 0));
    if (mk.has('dust_ring')) { s.c.strokeStyle = 'rgba(150,140,124,0.5)'; s.c.lineWidth = Math.max(1, u * 0.16); s.c.beginPath(); s.c.ellipse(X(35.8), u * 24.3, u * 0.9, u * 0.22, 0, 0, 7); s.c.stroke(); markHot('dust_ring', { x: X(34), y: u * 22.5, w: X(4), h: u * 3 }); }
    if (has('radio_shelf')) { shelf(X(32.8), X(38.8), u * 32.5); add(slot('radio_shelf', X(33), X(38.8), u * 32.5, u * 6, 0)); }
    const pegs = has('coat_pegs') ? [33.2, 34.5, 35.8, 37.1, 38.4].map(X) : [X(36)];
    if (has('coat_pegs')) fill(s, rect(X(32.6), u * 39.3, X(6.6), u * 1.4), { col: 'rgb(70,52,36)', mat: 'wood', sx: u * 20, sy: u * 3, lift: 0.95 });
    for (const px of pegs) { if (has('coat_pegs')) fill(s, rect(px - u * 0.35, u * 39.6, u * 0.7, u * 1.6, u * 0.2), { col: 'rgb(58,42,30)', lift: 1 }); else nail(px, u * 40.4); }
    add(slot('pegs', pegs[0], pegs[pegs.length - 1], u * 40.4, u * 20, 0, { how: 'hang', at: pegs }));
    if (!has('washstand')) add(slot('door_floor', X(32.8), X(has('ash_box') ? 37 : 38.8), floor, u * 15, 1));
    add(slot('lean_bed', X(1), X(3), floor, u * 30, 1, { how: 'lean', at: [X(1.4), X(2.6)] }));
    add(slot('lean_table', X(72.4), X(74), floor, u * 30, 1, { how: 'lean', at: [X(72.8), X(73.8)] }));
    add(slot('lean_corner', X(143), X(150), floor, u * 30, 1, { how: 'lean', at: [X(148.6), X(147.2), X(149.6), X(145.8), X(144.4)] }));
    // the porch photograph that came with the house: four people, and the shadow of a fifth
    {
      const px = X(74), py = u * 49;
      if (mk.has('photo_down')) {
        nail(px, py - u * 3.6);
        const fy = floor + u * 6.4;
        fill(s, poly(px - u * 3.2, fy + u * 5.4, px + u * 2.8, fy + u * 5, px + u * 3.6, fy + u * 7.2, px - u * 2.6, fy + u * 7.6), { col: 'rgb(74,56,38)', mat: 'wood', sx: u * 8, sy: u * 8, lift: 0.7 });
        fill(s, poly(px - u * 2.6, fy + u * 5.7, px + u * 2.3, fy + u * 5.4, px + u * 2.9, fy + u * 7, px - u * 2.1, fy + u * 7.3), { col: 'rgb(120,96,66)', mat: 'grime', sx: u * 6, sy: u * 6, lift: 0.62 });
        markHot('photo_down', { x: px - u * 4, y: fy + u * 4, w: u * 8, h: u * 4.5 });
      } else {
        groove(s, [px, py - u * 3.2, px, py - u * 4.2], Math.max(1, u * 0.12), 0.5, 0.2);
        castShadow(s, px, py + u * 3, u * 4, u * 6, hx, 0.3);
        fill(s, rect(px - u * 3.3, py - u * 2.8, u * 6.6, u * 5.6), { col: 'rgb(54,40,28)', mat: 'wood', sx: u * 12, sy: u * 6, lift: 0.86 });
        fill(s, rect(px - u * 2.6, py - u * 2.1, u * 5.2, u * 4.2), { col: 'rgb(132,116,90)', mat: 'grime', sx: u * 7, sy: u * 7, lift: 0.76, grain: 0.8 });
        for (let i = 0; i < 4; i++) { const fx2 = px - u * 1.7 + i * u * 1.1; fill(s, oval(fx2, py - u * 0.7, u * 0.3, u * 0.32), { col: 'rgb(58,48,38)', lift: 0.78 }); fill(s, rect(fx2 - u * 0.35, py - u * 0.4, u * 0.7, u * 1.8), { col: 'rgb(62,52,42)', lift: 0.78 }); }
        tint(s, rect(px + u * 1.6, py - u * 2.1, u * 1, u * 4.2), 'rgba(40,34,28,0.5)', 'source-over');
        hot('photo', 'the porch photograph', { x: px - u * 3.6, y: py - u * 3.6, w: u * 7.2, h: u * 7 });
      }
    }
    if (mk.has('pencil')) { s.c.strokeStyle = 'rgba(60,60,64,0.55)'; s.c.lineWidth = Math.max(1, u * 0.1); for (let i = 0; i < 4; i++) { s.c.beginPath(); let x = X(33.2); const y = u * (16 + i * 1.5); s.c.moveTo(x, y); while (x < X(33.2) + u * (3 + 2.4 * hash(i + 4))) { x += u * 0.35; s.c.lineTo(x, y + (hash(x) - 0.5) * u * 0.5); } s.c.stroke(); } markHot('pencil', { x: X(33), y: u * 15, w: u * 6, h: u * 7 }); }
  }
  // the cupboard: one door hanging open; the other shut on whatever does not fit elsewhere
  const cupOpen = mk.has('jars_turned');
  {
    const c = g.cup;
    castShadow(s, c.x + c.w / 2, c.y + c.h, c.w * 0.5, c.h, hx, 0.5);
    fill(s, rect(c.x, c.y, c.w, c.h), { col: 'rgb(60,46,34)', mat: 'wood', sx: u * 7, sy: u * 50, rot: 1.57, lift: 0.92 });
    for (const x0 of cupOpen ? [c.x + u * 0.6, c.x + c.w * 0.52] : [c.x + c.w * 0.52]) {
      fill(s, rect(x0, c.y + u, c.w * 0.44, c.h - u * 2), { col: 'rgb(8,7,6)', lift: 0.4 });
      fill(s, rect(x0, c.y + c.h * 0.5, c.w * 0.44, u * 0.6), { col: 'rgb(40,32,24)', lift: 0.6 });
    }
    if (!cupOpen) {
      fill(s, rect(c.x + u * 0.6, c.y + u, c.w * 0.46, c.h - u * 2), { col: 'rgb(72,54,38)', mat: 'wood', sx: u * 6, sy: u * 50, rot: 1.57, lift: 0.97 });
      fill(s, oval(c.x + c.w * 0.44, c.y + c.h * 0.52, u * 0.4, u * 0.4), { col: 'rgb(30,26,24)', lift: 1 });
    } else fill(s, poly(c.x + u * 0.6, c.y + u, c.x - c.w * 0.14, c.y + u * 2.2, c.x - c.w * 0.14, c.y + c.h - u * 0.2, c.x + u * 0.6, c.y + c.h - u), { col: 'rgb(54,42,30)', mat: 'wood', sx: u * 6, sy: u * 50, rot: 1.57, lift: 1 });
    fill(s, poly(c.x + c.w * 0.96, c.y + u, c.x + c.w * 1.1, c.y + u * 2.2, c.x + c.w * 1.1, c.y + c.h - u * 0.2, c.x + c.w * 0.96, c.y + c.h - u), { col: 'rgb(54,42,30)', mat: 'wood', sx: u * 6, sy: u * 50, rot: 1.57, lift: 1 });
    fill(s, rect(c.x - u * 0.5, c.y - u * 0.8, c.w + u, u * 0.9), { col: 'rgb(66,50,36)', mat: 'wood', sx: u * 40, sy: u * 4, lift: 1 });
    if (home) {
      const ox = c.x + c.w * 0.52 + u * 0.3, ow2 = c.w * 0.44 - u * 0.6;
      add(slot('cup_hi', ox, ox + ow2, c.y + c.h * 0.5, c.h * 0.5 - u * 1.4, 0));
      add(slot('cup_lo', ox, ox + ow2, c.y + c.h - u, c.h * 0.5 - u * 1.6, 0));
      if (cupOpen) { const lx = c.x + u * 0.9; add(slot('hidden_hi', lx, lx + ow2, c.y + c.h * 0.5, c.h * 0.5 - u * 1.4, 0)); add(slot('hidden', lx, lx + ow2, c.y + c.h - u, c.h * 0.5 - u * 1.6, 0, { wrap: 0 })); markHot('jars_turned', { x: c.x - c.w * 0.14, y: c.y, w: c.w * 0.6, h: c.h }); }
      else add(slot('hidden', c.x, c.x + c.w * 0.5, c.y, u * 8, 0, { hidden: true }));
    }
  }
  if (home) {
    if (has('meat_safe')) {
      const x0 = X(61), x1 = X(69), y0 = u * 6.5, y1 = u * 16.5;
      for (const x of [x0 + u, x1 - u]) groove(s, [x, top - u * 0.6, x, y0], Math.max(1, u * 0.18), 0.6, 0.2);
      castShadow(s, (x0 + x1) / 2, y1, (x1 - x0) * 0.5, y1 - y0, hx, 0.5);
      fill(s, rect(x0, y0, x1 - x0, y1 - y0, u * 0.3), { col: 'rgb(70,54,38)', mat: 'wood', sx: u * 8, sy: u * 8, lift: 0.92 });
      fill(s, rect(x0 + u * 0.8, y0 + u * 0.8, x1 - x0 - u * 1.6, y1 - y0 - u * 1.6), { col: 'rgb(12,10,9)', lift: 0.45 });
      add(slot('meat_safe', x0 + u * 1.1, x1 - u * 1.1, y1 - u * 1, y1 - y0 - u * 2.2, 0));
      later(0.2, () => { s.c.strokeStyle = 'rgba(120,120,116,0.35)'; s.c.lineWidth = Math.max(1, u * 0.08); s.c.beginPath(); for (let x = x0 + u * 0.8; x < x1 - u * 0.8; x += u * 0.55) { s.c.moveTo(x, y0 + u * 0.8); s.c.lineTo(x, y1 - u * 0.8); } for (let y = y0 + u * 0.8; y < y1 - u * 0.8; y += u * 0.55) { s.c.moveTo(x0 + u * 0.8, y); s.c.lineTo(x1 - u * 0.8, y); } s.c.stroke(); });
    }
    if (has('herb_beam')) {
      const y = u * 6.8;
      s.c.strokeStyle = 'rgba(150,130,96,0.8)'; s.c.lineWidth = Math.max(1, u * 0.2); s.c.beginPath(); s.c.moveTo(X(73), y); s.c.quadraticCurveTo(X(84.5), y + u * 1.2, X(96), y); s.c.stroke();
      for (const x of [X(73), X(96)]) nail(x, y);
      add(slot('herb_beam', X(74.5), X(95), y + u * 0.5, u * 14, 0, { how: 'hang', at: [74.8, 77.7, 80.6, 83.5, 86.4, 89.3, 92.2, 95].map(X) }));
    }
    if (has('shelves')) for (const [i, y] of [u * 26, u * 34.5, u * 43].entries()) { shelf(X(74.5), X(94.5), y); add(slot(i ? `shelves${i}` : 'shelves', X(75), X(94), y, u * 7.6, 0)); }
    if (has('pantry_shelves')) {
      fill(s, rect(X(0.4), u * 13, X(0.8), u * 34), { col: 'rgb(60,44,30)', mat: 'wood', sx: u * 4, sy: u * 30, rot: 1.57, lift: 0.9 });
      for (const [i, y] of [u * 15, u * 25, u * 35, u * 45].entries()) {
        for (let k = 0; k < 4; k++) fill(s, rect(X(0.6), y + k * u * 0.36, X(6.8), u * 0.26), { col: 'rgb(84,64,44)', mat: 'wood', sx: u * 20, sy: u * 3, lift: 0.95 });
        add(slot(i ? `pantry${i}` : 'pantry', X(0.9), X(7.2), y, u * 9, 0));
      }
    }
    if (has('bookshelf')) { shelf(X(40), X(57.6), u * 21); add(slot('bookshelf', X(40.6), X(57), u * 21, u * 5.5, 0)); }
    if (has('memorial_shelf')) {
      shelf(X(139.5), X(149), u * 26, 'rgb(70,52,38)');
      const cx = X(147.6); fill(s, rect(cx - u * 0.4, u * 24.4, u * 0.8, u * 1.6, u * 0.2), { col: 'rgb(196,186,156)', lift: 0.86 });
      add(slot('memorial', X(140), X(146.6), u * 26, u * 7, 0));
    }
    if (has('guest_peg')) {
      const n = Math.max(1, Math.min(5, m.household.length));
      for (let i = 0; i < n; i++) {
        const x = X(60.6 + i * 2.4), y = u * 43;
        nail(x, y - u * 0.4);
        paintThing(s, 'cup', lookOf('cup'), x, y, u, 1, 100, hx, 'hang');
        s.c.strokeStyle = 'rgba(30,26,24,0.6)'; s.c.lineWidth = Math.max(1, u * 0.1); s.c.beginPath(); s.c.moveTo(x - u * 0.3, y + u * 1.6); s.c.lineTo(x + u * 0.3, y + u * 2.2); if (i % 2) { s.c.moveTo(x + u * 0.3, y + u * 1.6); s.c.lineTo(x - u * 0.3, y + u * 2.2); } s.c.stroke();
      }
    }
    if (has('candle_sconces')) for (const x of [X(91.6), X(139.6)]) { fill(s, (c) => { c.moveTo(x - u * 1.4, u * 40); c.lineTo(x - u * 1.1, u * 35); c.quadraticCurveTo(x, u * 33.6, x + u * 1.1, u * 35); c.lineTo(x + u * 1.4, u * 40); c.closePath(); }, { col: 'rgb(150,150,146)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.92 }); fill(s, rect(x - u * 1.2, u * 40, u * 2.4, u * 0.6), { col: 'rgb(110,110,106)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.95 }); }
  }

  // --------------------------------------------------------------- table
  later(0.5, () => {
    const t = T;
    castShadow(s, t.x + t.w / 2, floor, t.w * 0.55, t.h, hx, 0.75);
    if (has('table')) {
      // the one the player built: four square legs, a stretcher, a thick top with no wobble in it
      for (const lx of [t.x + u * 0.8, t.x + u * 3.2, t.x + t.w - u * 4.2, t.x + t.w - u * 2]) fill(s, rect(lx, t.y + u * 1.8, u * 1.3, t.h - u * 1.8), { col: 'rgb(98,72,48)', mat: 'wood', sx: u * 5, sy: u * 40, rot: 1.57, lift: 0.88 });
      fill(s, rect(t.x + u * 1.5, floor - u * 4.5, t.w - u * 3, u * 1.1), { col: 'rgb(88,66,44)', mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.86 });
      fill(s, rect(t.x - u * 0.4, t.y, t.w + u * 0.8, u * 2, u * 0.25), { col: 'rgb(124,94,64)', mat: 'wood', sx: u * 50, sy: u * 5, lift: 1 });
      tint(s, rect(t.x, t.y + u * 2, t.w, u * 2.5), ramp(s.c, 0, t.y + u * 2, 0, t.y + u * 4.5, [0, 'rgb(80,80,80)'], [1, '#fff']));
    } else {
      // the table that was here: the top split and stained
      for (const lx of [t.x + u * 1.4, t.x + t.w - u * 3]) fill(s, rect(lx, t.y + u * 1.5, u * 1.6, t.h - u * 1.5), { col: 'rgb(60,46,34)', mat: 'wood', sx: u * 5, sy: u * 40, rot: 1.57, lift: 0.85 });
      fill(s, rect(t.x + u, t.y + u * 1.5, t.w - u * 2, u * 1.7), { col: 'rgb(54,42,30)', mat: 'wood', sx: u * 40, sy: u * 5, lift: 0.86 });
      tint(s, rect(t.x + u, t.y + u * 1.5, t.w - u * 2, u * 3), ramp(s.c, 0, t.y + u * 1.5, 0, t.y + u * 4.5, [0, 'rgb(70,70,70)'], [1, '#fff']));
      fill(s, rect(t.x, t.y, t.w, u * 1.6, u * 0.2), { col: 'rgb(84,64,46)', mat: 'wood', sx: u * 50, sy: u * 5, lift: 0.98 });
      groove(s, [t.x + t.w * 0.3, t.y + u * 0.2, t.x + t.w * 0.72, t.y + u * 0.9], thin, 0.6, 0.6);
    }
  });
  // ----------------------------------------------------------------- bed
  const tick = has('bed_frame') && has('straw_tick');
  const bedTop = bed.y - (tick ? u * 1.6 : 0);
  const bunkY = u * 57.5;
  later(0.5, () => {
    const b = bed, x1 = b.x + b.w;
    castShadow(s, b.x + b.w / 2, floor + u, b.w * 0.5, u * 6, hx, 0.7);
    const post = has('bunk') ? floor - bunkY + u * 3 : u * 17;
    fill(s, rect(b.x, floor - post, u * 2, post, u * 0.3), { col: 'rgb(62,46,34)', mat: 'wood', sx: u * 5, sy: u * 40, rot: 1.57, lift: 0.92 });
    fill(s, rect(x1 - u * 2, floor - (has('bunk') ? post : u * 11), u * 2, has('bunk') ? post : u * 11, u * 0.3), { col: 'rgb(62,46,34)', mat: 'wood', sx: u * 5, sy: u * 40, rot: 1.57, lift: 0.92 });
    if (has('bed_frame')) {
      // a new frame laced with cord
      fill(s, rect(b.x + u * 1.6, b.y, b.w - u * 3.2, u * 2.6), { col: 'rgb(104,80,54)', mat: 'wood', sx: u * 60, sy: u * 5, lift: 0.96 });
      fill(s, rect(b.x + u * 2, b.y + u * 2.6, b.w - u * 4, u * 3.6), { col: 'rgb(10,8,7)', lift: 0.2 });
      s.c.strokeStyle = 'rgba(160,140,100,0.7)'; s.c.lineWidth = Math.max(1, u * 0.16); s.c.beginPath(); for (let x = b.x + u * 3; x < x1 - u * 3; x += u * 1.6) { s.c.moveTo(x, b.y + u * 2.8); s.c.lineTo(x + u * 1.6, b.y + u * 6); s.c.moveTo(x + u * 1.6, b.y + u * 2.8); s.c.lineTo(x, b.y + u * 6); } s.c.stroke();
      if (tick) { fill(s, rect(b.x + u * 2.2, bedTop, b.w - u * 4.4, u * 2, u * 0.8), { col: 'rgb(150,140,112)', mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.86 }); for (let x = b.x + u * 3; x < x1 - u * 3; x += u * 1.2) { s.c.fillStyle = 'rgba(70,80,96,0.3)'; s.c.fillRect(x, bedTop + u * 0.2, Math.max(1, u * 0.3), u * 1.7); } }
    } else {
      // the bedstead that was here: rails and slats, one gone through
      fill(s, rect(b.x + u * 2, floor - u * 15, u * 0.9, u * 8), { col: 'rgb(70,52,38)', mat: 'wood', sx: u * 5, sy: u * 30, rot: 1.57, lift: 0.86 });
      fill(s, rect(b.x + u * 1.6, b.y, b.w - u * 3.2, u * 2.4), { col: 'rgb(72,54,38)', mat: 'wood', sx: u * 60, sy: u * 5, lift: 0.95 });
      fill(s, rect(b.x + u * 2, b.y + u * 2.4, b.w - u * 4, u * 3.6), { col: 'rgb(10,8,7)', lift: 0.2 });
      for (let i = 0; i < 9; i++) { if (i === 5) continue; const sx0 = b.x + u * 3 + (i / 9) * (b.w - u * 6); fill(s, rect(sx0, b.y - u * 0.5, u * 1.6, u * 0.8), { col: rgb(mixc([92, 72, 52], [70, 56, 42], hash(i + 90))), lift: 0.9 }); }
      fill(s, poly(b.x + u * 3 + (5 / 9) * (b.w - u * 6), b.y - u * 0.4, b.x + u * 4.8 + (5 / 9) * (b.w - u * 6), b.y - u * 0.4, b.x + u * 4.2 + (5 / 9) * (b.w - u * 6), b.y + u * 3), { col: 'rgb(80,62,46)', lift: 0.5 });
    }
    if (has('bunk')) {
      // a narrow second bed above, on the same posts
      fill(s, rect(b.x + u * 1.4, bunkY, b.w - u * 2.8, u * 2.2), { col: 'rgb(100,76,52)', mat: 'wood', sx: u * 60, sy: u * 5, lift: 0.96 });
      fill(s, rect(b.x + u * 2, bunkY - u * 1.6, b.w - u * 4, u * 1.7, u * 0.7), { col: 'rgb(120,110,90)', mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.84 });
      tint(s, rect(b.x, bunkY + u * 2.2, b.w, u * 3), ramp(s.c, 0, bunkY + u * 2.2, 0, bunkY + u * 5.2, [0, 'rgb(70,70,70)'], [1, '#fff']));
    }
    const beds = home ? m.placed.filter((id) => ['blanket', 'quilt', 'mattress'].includes(id)) : [];
    const bd = obj.bedding(s, b.x + u * 2, x1 - u * 2, bedTop, u, beds, hx);
    if (bd) hot(`placed:${m.placed.lastIndexOf(beds[beds.length - 1])}`, beds.map(nameOf).join(', '), bd);
    if (mk.has('snow_bed')) { const sx0 = x1 - u * 11; fill(s, (c) => { c.moveTo(sx0, bedTop - u * 0.2); c.quadraticCurveTo(sx0 + u * 4, bedTop - u * 1.8, x1 - u * 2.4, bedTop - u * 0.6); c.lineTo(x1 - u * 2.4, bedTop + u * 0.4); c.lineTo(sx0, bedTop + u * 0.4); c.closePath(); }, { col: 'rgb(214,218,222)', mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.8, grain: 0.3 }); markHot('snow_bed', { x: sx0, y: bedTop - u * 2.5, w: u * 9, h: u * 3.5 }); }
  });
  if (home) {
    add(slot('bed_top', bed.x + u * 5, bed.x + bed.w - u * 4, bedTop - u * 0.4, u * 5, 2));
    add(slot('under_bed', bed.x + u * 3, bed.x + bed.w - u * 3, floor, u * 5.2, 1));
    const onTable = Math.min(2, m.lamps.filter((l) => !(isCandle(l.id) && has('candle_sconces'))).length);
    add(slot('table', T.x + u * 1.4, T.x + T.w - u * (1.4 + onTable * 5.5), T.y, u * 12, 2));
    add(slot('under_table', T.x + u * 2.8, T.x + T.w - u * 3.4, floor, T.h - u * 3.2, 2));
    add(slot('sill', win.x - u * 3.4, win.x + win.w + u * (m.windowLamp && !has('window_lamp') ? -2 : 3.4), sillY, u * 9, 0));
    add(slot('floor', X(5), X(36), floor + u * 9.5, u * 16, 3, { wrap: u * 6 }));
  }
  if (home && has('washstand')) later(0.5, () => {
    const x0 = X(33), x1 = X(39), y = floor - u * 11;
    castShadow(s, (x0 + x1) / 2, floor, (x1 - x0) * 0.5, u * 11, hx, 0.6);
    for (const lx of [x0 + u * 0.4, x1 - u * 1.4]) fill(s, rect(lx, y + u, u * 1, u * 10), { col: 'rgb(72,54,38)', mat: 'wood', sx: u * 4, sy: u * 30, rot: 1.57, lift: 0.88 });
    fill(s, rect(x0, y, x1 - x0, u * 1.2), { col: 'rgb(86,64,44)', mat: 'wood', sx: u * 20, sy: u * 4, lift: 0.95 });
    fill(s, (c) => { c.moveTo(x0 + u * 0.4, y); c.quadraticCurveTo((x0 + x1) / 2, y + u * 2.4, x1 - u * 0.4, y); c.closePath(); }, { col: 'rgb(186,186,180)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.9 });
    paintThing(s, 'clean_water', lookOf('clean_water'), x1 - u * 1.6, y, u, 1, 100, hx);
    fill(s, rect(x0 + u * 0.8, y - u * 0.6, u * 1.4, u * 0.6, u * 0.2), { col: 'rgb(206,196,170)', lift: 0.86 });
    hot('washstand', 'the washstand', { x: x0, y: y - u * 4, w: x1 - x0, h: u * 15 });
  });

  // -------------------------------------------------------------- hearth
  const stones = (x0: number, x1: number, y0: number, y1: number, seed: number, lift: number): void => {
    for (const cx of [s.c, s.r, s.s]) { cx.save(); cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.clip(); }
    const tight = has('hearth_stones');
    fill(s, rect(x0, y0, x1 - x0, y1 - y0), { col: tight ? 'rgb(70,64,56)' : 'rgb(26,24,22)', mat: 'stone', sx: u * 20, sy: u * 20, lift: lift - (tight ? 0.24 : 0.42) });
    // field stone, not cut block: every course a different height, every stone its own rough outline
    const rock = (x: number, y: number, w: number, h: number, sd: number) => (cx: CanvasRenderingContext2D): void => {
      const j = (k: number): number => (hash(sd + k * 1.7) - 0.5) * Math.min(w, h) * 0.2;
      const p = [x + j(1), y + j(2), x + w * 0.5 + j(3) * 2, y + j(4) * 0.6, x + w + j(5), y + j(6), x + w + j(7) * 0.6, y + h * 0.5 + j(8), x + w + j(9), y + h + j(10), x + w * 0.5 + j(11) * 2, y + h + j(12) * 0.6, x + j(13), y + h + j(14), x + j(15) * 0.6, y + h * 0.5 + j(16)];
      const n = p.length / 2, mid = (a: number, b: number): [number, number] => [(p[a * 2] + p[b * 2]) / 2, (p[a * 2 + 1] + p[b * 2 + 1]) / 2];
      cx.moveTo(...mid(n - 1, 0));
      for (let k = 0; k < n; k++) { const [mx, my] = mid(k, (k + 1) % n); cx.quadraticCurveTo(p[k * 2], p[k * 2 + 1], mx, my); }
      cx.closePath();
    };
    for (let r = 0, rh = u * 4.6, y = y1 - rh; y > y0 - u * 7; r++, rh = u * (3.4 + 2.6 * hash(r * 2.3 + seed)), y -= rh) {
      let x = x0 - u * 5 * hash(r * 3.1 + seed);
      for (let i = 0; x < x1; i++) {
        const w = u * (3.6 + 7.5 * hash(r * 17 + i * 5.3 + seed)), t = hash(r * 7 + i * 11 + seed), hgt = rh - u * (tight ? 0.3 : 0.45 + 0.5 * hash(r + i * 3));
        // loose stones have fallen out here and there, until somebody resets them
        if (!tight && hash(r * 13.1 + i * 7.7 + seed) < 0.035) { fill(s, rock(x + u * 0.3, y + u * 0.3, w - u * 0.6, hgt, r * 31 + i * 7 + seed), { col: 'rgb(8,7,6)', lift: 0.1 }); x += w; continue; }
        const col = mixc(mixc([84, 80, 74], [128, 118, 104], t), [104, 86, 70], hash(r * 3 + i * 7 + seed) * 0.5);
        fill(s, rock(x + u * 0.3, y + u * 0.3, w - u * 0.6, hgt, r * 31 + i * 7 + seed), { col: rgb(col), mat: 'stone', sx: u * (14 + 10 * t), sy: u * (14 + 10 * t), rot: t * 3, ox: i * 71 + r * 13, oy: r * 29, lift: lift + 0.2 * (t - 0.5) });
        shape(s, rect(x + u * 0.3, y + u * 0.3, w - u * 0.6, hgt), ramp(s.r, 0, y, 0, y + rh, [0, gray(0.62)], [0.3, '#fff'], [0.75, '#fff'], [1, gray(0.55)]));
        shape(s, rect(x + u * 0.3, y + u * 0.3, w - u * 0.6, hgt), ramp(s.r, x, 0, x + w, 0, [0, gray(0.62)], [0.18, '#fff'], [0.82, '#fff'], [1, gray(0.58)]));
        if (t > 0.62) crack(s, x + w * 0.3, y + rh * 0.3, w * 0.4, 0.6 + t, r * 9 + i, thin);
        x += w;
      }
    }
    for (const cx of [s.c, s.r, s.s]) cx.restore();
  };
  castShadow(s, hl, floor, hw * 0.12, hh, hx - hw, 0.5);
  stones(cl2, hx + hw * 0.36, 0, mt + u, 5, 0.82);
  stones(hl, hr, mt, floor, 21, 0.9);
  tint(s, rect(cl2, 0, hw * 0.72, u * 12), ramp(s.c, 0, 0, 0, u * 12, [0, 'rgb(60,60,62)'], [1, '#fff']));
  tint(s, rect(hl, mt, hw, u * 3), ramp(s.c, 0, mt, 0, mt + u * 3, [0, 'rgb(110,110,110)'], [1, '#fff']));
  fill(s, mouth(g, u * 3), { col: 'rgb(100,93,82)', mat: 'stone', sx: u * 13, sy: u * 13, lift: 1 });
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, q = (w: number, o: number): [number, number] => [(1 - t) * (1 - t) * (hx - w) + 2 * t * (1 - t) * hx + t * t * (hx + w), (1 - t) * (1 - t) * (ob - o * 0.66) + 2 * t * (1 - t) * (ob - o * 1.3) + t * t * (ob - o * 0.66)];
    const [ax, ay] = q(ow / 2, oh), [bx2, by2] = q(ow / 2 + u * 3, oh + u * 3);
    groove(s, [ax, ay, bx2, by2], thin * 1.5, 0.8, 0.8);
  }
  for (const sd of [-1, 1]) for (let y = ob - u * 4; y > ob - oh * 0.62; y -= u * 4.4) groove(s, [hx + sd * ow / 2, y, hx + sd * (ow / 2 + u * 3), y], thin * 1.5, 0.8, 0.8);
  {
    const sx0 = hx, sy0 = ob - oh * 1.05, r = hh * (0.7 + 0.6 * soot);
    s.c.save(); s.c.translate(sx0, sy0); s.c.scale(0.62, 1); s.c.globalCompositeOperation = 'multiply'; s.c.fillStyle = glowStops(s.c, 0, 0, r, [0, `rgba(6,5,5,${0.8 + 0.2 * soot})`], [0.45, `rgba(14,12,11,${0.6 + 0.35 * soot})`], [1, 'rgba(40,36,34,0)']); s.c.beginPath(); s.c.rect(-hw, -r, hw * 2, r + oh * 0.4); s.c.fill(); s.c.restore();
    for (let i = 0; i < 9; i++) { const x = hx + (hash(i + 110) - 0.5) * ow * 1.1, len = u * (6 + 16 * hash(i + 111) * (0.5 + soot)); tint(s, rect(x - u * 0.8, sy0 - len, u * 1.6, len), ramp(s.c, 0, sy0 - len, 0, sy0, [0, 'rgba(12,11,10,0)'], [1, `rgba(12,11,10,${0.3 + 0.3 * soot})`]), 'source-over'); }
  }
  // the firebox: scorched brick, black to the back
  for (const cx of [s.c, s.r]) { cx.save(); cx.beginPath(); mouth(g)(cx); cx.clip(); }
  fill(s, rect(hx - ow, ob - oh * 1.4, ow * 2, oh * 1.5), { col: 'rgb(26,20,17)', mat: 'stone', sx: u * 14, sy: u * 14, lift: 0.2 });
  for (let r = 0, y = ob - u * 2.3; y > ob - oh * 1.1; y -= u * 2.3, r++) for (let x = hx - ow / 2 - (r % 2) * u * 2.4, i = 0; x < hx + ow / 2; x += u * 4.8, i++) {
    fill(s, rect(x + u * 0.15, y + u * 0.15, u * 4.5, u * 2), { col: rgb(mixc([30, 25, 22], [46, 35, 29], hash(r * 5 + i * 3))), mat: 'stone', sx: u * 9, sy: u * 9, ox: i * 40, oy: r * 23, lift: 0.3 });
  }
  tint(s, rect(hx - ow, ob - oh * 1.4, ow * 2, oh * 1.5), ramp(s.c, 0, ob - oh * 1.1, 0, ob, [0, 'rgb(20,20,20)'], [0.6, 'rgb(120,120,120)'], [1, 'rgb(150,150,150)']));
  if (has('bake_stone')) fill(s, rect(hx - ow * 0.47, ob - u * 1.6, ow * 0.26, u * 1.4, u * 0.3), { col: 'rgb(96,90,82)', mat: 'stone', sx: u * 8, sy: u * 8, lift: 0.5 });
  {
    const a = cl(m.fire.ash / 40), ah = u * (0.6 + 3.2 * a), aw = ow * (0.3 + 0.16 * a);
    if (m.fire.ash > 0.5 || !home) fill(s, (cx) => { cx.moveTo(hx - aw, ob); for (let i = 0; i <= 12; i++) { const t = i / 12; cx.lineTo(hx - aw + t * aw * 2, ob - ah * Math.sin(t * Math.PI) * (0.7 + 0.5 * vn(i * 1.7 + 4))); } cx.lineTo(hx + aw, ob); cx.closePath(); }, { col: 'rgb(118,114,108)', mat: 'grime', sx: u * 7, sy: u * 7, lift: 0.34 });
    // what is in the grate: one charred length for each piece of fuel still burning, or the black ends of the last fire
    const n = m.fire.logs > 0 ? Math.min(4, m.fire.logs) : (m.fire.heat > 0 || m.fire.ash > 2 ? 1 : 0), th = u * 2.6, by = ob - u * 3.3 - ah * 0.3;
    const lay: [number, number, number, number][] = [[-0.03, -0.5, 0.72, -0.03], [0.07, -1.25, 0.58, 0.08], [-0.1, -1.95, 0.48, -0.12], [0.04, -2.6, 0.36, 0.05]];
    for (let i = 0; i < n; i++) {
      const [ox, oy, ln, rot] = lay[i], len = ow * ln * (m.fire.logs > 0 ? 1 : 0.5), cx0 = hx + ow * ox, cy0 = by + th * oy + th * 0.6;
      for (const cx of [s.c, s.r]) { cx.save(); cx.translate(cx0, cy0); cx.rotate(rot); cx.translate(-cx0, -cy0); }
      fill(s, rect(cx0 - len / 2, cy0 - th / 2, len, th, th * 0.45), { col: 'rgb(30,24,20)', mat: 'wood', sx: u * 20, sy: u * 5, lift: 0.5 });
      fill(s, oval(cx0 + len / 2 - th * 0.2, cy0, th * 0.26, th * 0.44), { col: 'rgb(54,42,32)', lift: 0.5 });
      for (let j = 0; j < 5; j++) groove(s, [cx0 - len * 0.4 + j * len * 0.18, cy0 - th * 0.4, cx0 - len * 0.36 + j * len * 0.18, cy0 + th * 0.4], thin, 0.7, 0.5);
      for (const cx of [s.c, s.r]) cx.restore();
    }
  }
  for (const cx of [s.c, s.r]) cx.restore();
  for (const sd of [-1, 1]) {
    const x = hx + sd * ow * 0.31;
    fill(s, rect(x - u * 0.45, ob - u * 7.5, u * 0.9, u * 7.5), { col: 'rgb(22,20,19)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.7 });
    fill(s, oval(x, ob - u * 8, u * 0.85, u * 0.85), { col: 'rgb(24,22,20)', lift: 0.75 });
    fill(s, rect(x - u * 1.5, ob - u * 0.7, u * 3, u * 0.7), { col: 'rgb(22,20,19)', lift: 0.6 });
  }
  if (has('pot_hook')) {
    const hy = ob - oh * 0.52;
    groove(s, [hx - ow * 0.5, ob - oh * 0.86, hx, ob - oh * 0.86], u * 0.7, 1, 0.2);
    for (let y = ob - oh * 0.86; y < hy - u; y += u * 0.9) { s.c.strokeStyle = 'rgb(26,24,22)'; s.c.lineWidth = Math.max(1, u * 0.22); s.c.beginPath(); s.c.ellipse(hx, y + u * 0.45, u * 0.25, u * 0.45, 0, 0, 7); s.c.stroke(); }
    s.c.beginPath(); s.c.arc(hx, hy, u * 0.8, 0, Math.PI); s.c.stroke();
    if (home) add(slot('hook', hx, hx, hy + u * 0.6, u * 10, 0.9, { how: 'hang', at: [hx] }));
  }
  // hearthstone, and what has happened on it
  fill(s, rect(hx - hw * 0.6, ob, hw * 1.2, u * 3.4, u * 0.3), { col: 'rgb(104,98,88)', mat: 'stone', sx: u * 24, sy: u * 24, lift: 0.62 });
  for (let i = 1; i < 5; i++) groove(s, [hx - hw * 0.6 + (i / 5) * hw * 1.2, ob, hx - hw * 0.6 + (i / 5) * hw * 1.2 + (hash(i) - 0.5) * u, ob + u * 3.4], thin, 0.7, 0.7);
  tint(s, rect(hx - ow * 0.7, ob, ow * 1.4, u * 3.4), `rgba(14,12,11,${0.35 + 0.3 * soot})`, 'source-over');
  if (mk.has('soot')) { fill(s, (c) => { c.moveTo(hx - u * 6, ob + u * 3); c.quadraticCurveTo(hx - u * 2, ob - u * 0.6, hx + u * 5, ob + u * 3); c.closePath(); }, { col: 'rgb(14,12,11)', mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.6 }); markHot('soot', { x: hx - u * 6, y: ob - u, w: u * 11, h: u * 4.4 }); }
  if (mk.has('ash_circle')) { const cx = hx - ow * 0.7, cy = ob + u * 1.7; s.c.strokeStyle = 'rgba(30,28,26,0.75)'; s.c.lineWidth = Math.max(1, u * 0.22); s.c.beginPath(); s.c.ellipse(cx, cy, u * 2.6, u * 0.9, 0, 0, 7); s.c.stroke(); s.c.fillStyle = 'rgba(150,146,138,0.5)'; s.c.beginPath(); s.c.ellipse(cx, cy, u * 2.9, u * 1.15, 0, 0, 7); s.c.ellipse(cx, cy, u * 2.4, u * 0.7, 0, 0, 7); s.c.fill('evenodd'); markHot('ash_circle', { x: cx - u * 3.4, y: cy - u * 1.6, w: u * 6.8, h: u * 3.2 }); }
  hot('fire', 'the fireplace', { x: hx - ow / 2 - u * 3, y: ob - oh * 1.1, w: ow + u * 6, h: oh * 1.1 + u * 4 });
  if (home) { add(slot('hearth_l', hx - hw * 0.57, hx - ow / 2 - u * 1.4, ob + u * 1.7, u * 10, 1)); add(slot('hearth_r', hx + ow / 2 + u * 1.2, hx + hw * 0.57, ob + u * 1.7, u * 10, 1)); }
  if (has('fire_irons')) { const x = hr - u * 1.6; for (const [dx, top2] of [[-0.6, 19], [0.5, 17]]) { groove(s, [x + u * dx, ob + u * 1.4, x + u * dx * 1.6, ob - u * top2], Math.max(1, u * 0.36), 0.95, 0.2); } fill(s, rect(x - u * 1.6, ob - u * 17.6, u * 2.4, u * 0.6), { col: 'rgb(26,24,22)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); }
  if (has('salt_box')) { const x = hx + hw * 0.36 + u * 1.2, y = u * 24; fill(s, rect(x, y, u * 4, u * 4.4, u * 0.3), { col: 'rgb(90,68,46)', mat: 'wood', sx: u * 10, sy: u * 10, lift: 0.94 }); fill(s, rect(x - u * 0.2, y - u * 0.5, u * 4.4, u * 0.8), { col: 'rgb(100,76,52)', mat: 'wood', sx: u * 10, sy: u * 3, lift: 1 }); hot('salt_box', 'the salt box', { x, y: y - u, w: u * 4.4, h: u * 5.6 }); }
  if (has('mantel')) {
    fill(s, rect(hx - hw * 0.63, mt - u * 3, hw * 1.26, u * 3, u * 0.3), { col: 'rgb(84,62,42)', mat: 'wood', sx: u * 60, sy: u * 5, lift: 1 });
    tint(s, rect(hl, mt, hw, u * 5), ramp(s.c, 0, mt, 0, mt + u * 5, [0, 'rgb(70,70,70)'], [1, '#fff']));
    if (home) add(slot('mantel', hx - hw * 0.56, hx + hw * 0.56, mt - u * 3, u * 9, 0));
  }
  if (mk.has('chalk')) { const y = mt - u * (has('mantel') ? 6.5 : 4); s.c.strokeStyle = 'rgba(214,210,200,0.62)'; s.c.lineWidth = Math.max(1, u * 0.18); s.c.beginPath(); for (let i = 0; i < 26; i++) { const x = cl2 + u * 0.8 + i * (hw * 0.72 - u * 1.6) / 26, sd = hash(i * 3.3); s.c.moveTo(x, y); s.c.lineTo(x + u * 0.3 * (sd - 0.5), y - u * 1.3); if (sd > 0.4) { s.c.moveTo(x, y - u * 0.65); s.c.lineTo(x + u * 0.6, y - u * (sd > 0.7 ? 1.2 : 0.4)); } } s.c.stroke(); markHot('chalk', { x: cl2, y: y - u * 2.2, w: hw * 0.72, h: u * 3 }); }
  // the drying rack: two boards across the chimney breast, the damp wood laid along them
  if (has('hearth_rack')) {
    for (const y of [u * 17, u * 23]) { fill(s, rect(cl2 - u * 0.8, y, hw * 0.72 + u * 1.6, u * 1.1), { col: 'rgb(76,58,40)', mat: 'wood', sx: u * 40, sy: u * 4, lift: 1 }); castShadow(s, hx, y + u * 1.1, hw * 0.36, u * 1.2, hx, 0.3); }
    if (home && m.rack.length) {
      let k = 0;
      for (const r of m.rack) for (let j = 0; j < Math.min(r.n, 6) && k < 10; j++, k++) { const y = (k % 2 ? u * 23 : u * 17) - u * 0.6, x0 = cl2 + u * (1 + (k >> 1) * 0.3), x1 = cl2 + hw * 0.72 - u * (1 + ((k * 7) % 3) * 0.6); fill(s, rect(x0, y - u * (k >> 1) * 0.9, x1 - x0, u * 0.95, u * 0.4), { col: r.id.includes('log') ? 'rgb(66,52,40)' : 'rgb(76,62,46)', mat: 'wood', sx: u * 30, sy: u * 3, lift: 0.9 }); }
      hot(`item:${m.rack[0].id}`, `drying: ${m.rack.map((r) => `${nameOf(r.id)} ×${r.n}`).join(', ')}`, { x: cl2 - u, y: u * 12, w: hw * 0.72 + u * 2, h: u * 13 });
    }
  }

  // -------------------------------------------- fuel, stacked where a hand can reach it
  later(1.5, () => {
    const right = hl - u * 1.2, box = has('wood_box') ? { x0: right - u * 15.5, x1: right + u * 0.4, h: u * 5.5 } : null;
    if (box) fill(s, rect(box.x0, floor - box.h - u * 1.2, box.x1 - box.x0, u * 1.2), { col: 'rgb(70,52,36)', mat: 'wood', sx: u * 30, sy: u * 4, lift: 0.8 });
    for (const p of m.piles) {
      const names = p.items.map((x) => `${nameOf(x.id)} ×${x.n}`).join(', ');
      let d: obj.Drawn;
      if (p.cls === 'logs') d = obj.logs(s, right, floor, u, p.stage, p.damp, hx);
      else if (p.cls === 'sticks') d = obj.sticks(s, hl - u * 17.5, floor, u, p.stage, p.damp, hx);
      else if (p.cls === 'kindling') d = obj.kindling(s, hl - u * 9, floor + u * 5.5, u, p.stage, hx);
      else if (p.cls === 'paper') d = obj.paper(s, hl - u * 22, floor + u * 4.6, u, p.stage, hx);
      else d = obj.coal(s, hl - u * 33, floor + u * 5, u, p.stage, hx);
      if (box && p.cls === 'logs') { castShadow(s, (box.x0 + box.x1) / 2, floor, (box.x1 - box.x0) * 0.5, box.h, hx, 0.4); fill(s, rect(box.x0, floor - box.h, box.x1 - box.x0, box.h, u * 0.2), { col: 'rgb(92,70,48)', mat: 'wood', sx: u * 30, sy: u * 5, lift: 0.95 }); groove(s, [box.x0, floor - box.h * 0.5, box.x1, floor - box.h * 0.5], thin, 0.6, 0.6); }
      hot(`pile:${p.cls}`, names, d);
    }
  });

  // ------------------------------------------------------ chairs and the bench
  const chair = (cx: number, by: number, dir: number, col: number[]): Rect => {
    const sw = u * 7, sh = u * 11, bk = u * 23, leg = u * 0.95, back = cx - (dir * sw) / 2, front = cx + (dir * sw) / 2;
    castShadow(s, cx, by, sw * 0.6, bk, hx, 0.7);
    fill(s, rect(back - leg / 2, by - bk, leg, bk, u * 0.2), { col: rgb(col), mat: 'wood', sx: u * 4, sy: u * 30, rot: 1.57, lift: 0.88 });
    for (const f of [0.14, 0.34]) fill(s, rect(back - leg * 0.9, by - bk + bk * f, leg * 1.8, u * 1.2, u * 0.2), { col: rgb(col, 0.9), mat: 'wood', sx: u * 4, sy: u * 4, lift: 0.9 });
    fill(s, rect(front - leg / 2, by - sh, leg, sh), { col: rgb(col, 0.95), mat: 'wood', sx: u * 4, sy: u * 30, rot: 1.57, lift: 0.86 });
    fill(s, rect(Math.min(back, front) - u * 0.5, by - sh - u * 1.1, sw + u, u * 1.3, u * 0.2), { col: rgb(col, 1.12), mat: 'wood', sx: u * 30, sy: u * 4, lift: 0.95 });
    groove(s, [back, by - sh * 0.4, front, by - sh * 0.4], u * 0.5, 0.9, 0.3);
    return { x: Math.min(back, front) - u, y: by - bk, w: sw + u * 2, h: bk };
  };
  const pulled = mk.has('chair_pulled'), turned = mk.has('chair_turned');
  const oldChair = { x: bench ? X(135.6) : X(141.6), y: floor + (bench ? u * 8.5 : u * 3) + (pulled && !has('second_chair') ? u * 6 : 0), dir: turned ? 1 : -1 };
  const chair2 = has('second_chair') ? { x: pulled ? X(80) : X(99.5), y: floor + (pulled ? u * 13 : u * 7), dir: pulled ? -1 : 1 } : null;
  if (home && bench) add(slot('under_bench', X(139), X(146.6), floor + u * 0.6, u * 5.4, 2.45));
  if (home && bench) later(2.4, () => {
    const x0 = X(136.5), x1 = X(149.6), y = floor + u * 0.6;
    castShadow(s, (x0 + x1) / 2, y, (x1 - x0) * 0.5, u * 8, hx, 0.6);
    for (const lx of [x0 + u * 1, x1 - u * 2]) fill(s, rect(lx, y - u * 7, u * 1.1, u * 7), { col: 'rgb(84,62,42)', mat: 'wood', sx: u * 4, sy: u * 20, rot: 1.57, lift: 0.86 });
    fill(s, rect(x0, y - u * 8, x1 - x0, u * 1.4, u * 0.2), { col: 'rgb(110,84,56)', mat: 'wood', sx: u * 40, sy: u * 4, lift: 0.96 });
  });
  if (home) {
    later(2.5, () => {
      const d = chair(oldChair.x, oldChair.y, oldChair.dir, [76, 58, 42]);
      if (mk.has('coins_chair') && !chair2) coins(oldChair.x, oldChair.y - u * 12.2);
      hot('chair', turned ? 'the chair, turned to face the bed' : 'the chair by the fire', d);
      if (turned) markHot('chair_turned', d);
    });
    if (chair2) later(2.5, () => {
      const d = chair(chair2.x, chair2.y, chair2.dir, [104, 80, 56]);
      if (mk.has('coins_chair')) coins(chair2.x, chair2.y - u * 12.2);
      if (pulled) markHot('chair_pulled', d); else hot('chair2', 'the second chair', d);
    });
    if (!bench) add(slot('corner', X(139), X(149.6), floor, u * 12, 1));
  }
  function coins(x: number, y: number): void {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3; if (i === 4) continue; fill(s, oval(x + Math.cos(a) * u * 1.7, y + Math.sin(a) * u * 0.45, u * 0.42, u * 0.18), { col: 'rgb(160,132,70)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.95 }); }
    markHot('coins_chair', { x: x - u * 2.6, y: y - u * 1.4, w: u * 5.2, h: u * 2.6 });
  }

  // ------------------------------------------------- what is kept in the room
  if (home) {
    // things on display come first: they have been given a place
    const mourned = new Set(m.mourned), wallSpots: [number, number][] = [[X(78), u * 12], [X(89), u * 13.5], [X(64.5), u * 53], [X(144.5), u * 13], [X(4), u * 8]];
    const placed: Thing[] = [];
    let wi = 0;
    m.placed.forEach((id, idx) => {
      const cls = obj.showClass(id), target = `placed:${idx}`, name = nameOf(id);
      if ((cls === 'cloth' && id !== 'priest_stole') || cls === 'mattress') return;
      if (cls === 'rug') { later(0.1, () => hot(target, name, obj.rug(s, hx - hw * 0.3, floor + u * 13, u, ux))); return; }
      if (cls === 'stool') { later(2.4, () => hot(target, name, obj.standing(s, hx + ow / 2 + u * 6, floor + u * 11, u, id, hx))); return; }
      if (cls === 'framed' && !mourned.has(id) && wi < wallSpots.length) { const [x, y] = wallSpots[wi++]; later(0, () => hot(target, name, obj.framed(s, x, y, u, id))); return; }
      placed.push({ id, n: 1, c: 100, target, label: name, pref: mourned.has(id) ? ['memorial', 'mantel', 'shelves', 'table', 'door_shelf', 'sill'] : cls === 'plant' ? ['sill', 'table', 'mantel'] : ['mantel', 'shelves', 'shelves1', 'table', 'door_shelf', 'sill', 'cup_hi'] });
    });
    // water stands in the bucket, when there is a bucket to stand it in
    const store = new Map(m.stored.map((x) => [x.id, x]));
    const things: Thing[] = [];
    const bucket = store.get('bucket'), water = store.get('dirty_water') ?? store.get('clean_water');
    if (bucket && water) {
      store.delete('bucket'); store.delete(water.id);
      things.push({ id: water.id, n: water.n, c: water.c, L: { ...lookOf('bucket'), alt: lookOf(water.id).col }, label: `a bucket of ${nameOf(water.id)} ×${water.n}${bucket.n > 1 ? `, and ${bucket.n - 1} more bucket${bucket.n > 2 ? 's' : ''}` : ''}` });
    }
    for (const x of [...store.values()].sort((a, b) => (a.id < b.id ? -1 : 1))) things.push({ id: x.id, n: x.n, c: x.c });
    // a shelf with three boards counts as three places; the same for the pantry
    const expand = (ids: string[]): string[] => ids.flatMap((id) => (id === 'shelves' ? ['shelves', 'shelves1', 'shelves2'] : id === 'pantry' ? ['pantry', 'pantry1', 'pantry2', 'pantry3'] : id === 'hidden' ? ['hidden_hi', 'hidden'] : [id]));
    for (const t of [...placed, ...things]) t.pref = expand(t.pref ?? prefOfThing(t));
    const { puts, hidden } = allocate([...placed, ...things], slots, u);
    for (const p of puts) {
      const z = p.slot.z + (p.slot.id === 'under_bed' ? 0.6 : 0);
      later(z, () => {
        const d = paintThing(s, p.id, p.L, p.x, p.y, u, p.n, p.c, hx, p.how, p.dir);
        if (p.slot.id === 'hook') { const g2 = s.s; g2.save(); g2.globalCompositeOperation = 'lighter'; g2.fillStyle = 'rgb(0,255,0)'; g2.beginPath(); g2.ellipse(d.x + d.w / 2, d.y + d.h * 0.62, d.w * 0.5, d.h * 0.42, 0, 0, 7); g2.fill(); g2.restore(); }
        if (d.glow) glows.push({ x: d.glow[0], y: d.glow[1], power: 0.5 });
        hot(p.target ?? `item:${p.id}`, p.label ?? `${nameOf(p.id)}${p.n > 1 ? ` ×${p.n}` : ''}${p.c < 30 ? ', worn' : ''}`, d);
      });
    }
    if (hidden.length) { const c = g.cup; hot(hidden[0].target ?? `item:${hidden[0].id}`, `behind the cupboard door: ${hidden.map((t) => `${nameOf(t.id)}${t.n > 1 ? ` ×${t.n}` : ''}`).join(', ')}`, { x: c.x, y: c.y, w: c.w * 0.5, h: c.h }); }

    // lamps and candles left in the cabin: candles in the wall holders when there are any, the rest on the table
    const tableLamps: number[] = [T.x + T.w - u * 3.5, T.x + T.w - u * 9], sconces = has('candle_sconces') ? [[X(91.6), u * 40], [X(139.6), u * 40]] : [];
    later(2.1, () => {
      for (const l of m.lamps.slice(0, 5)) {
        let at: [number, number] | null = null;
        if (isCandle(l.id) && sconces.length) at = sconces.shift() as [number, number];
        else if (tableLamps.length) at = [tableLamps.shift() as number, T.y];
        else if (has('mantel')) at = [hx + hw * 0.5 - flames.length * u * 4, mt - u * 3];
        else at = [X(35.8) - flames.length * u * 2, u * 24];
        const d = obj.lamp(s, at[0], at[1], u, l.id, l.fuel, hx);
        if (d.flame) flames.push({ id: l.id, x: d.flame[0], y: d.flame[1], lit: l.lit, power: l.power, blue: l.blue });
        hot(`lamp:${l.id}`, `${nameOf(l.id)}${l.lit ? ', lit' : l.fuel <= 0 ? ', spent' : ''}`, d);
      }
    });
  }
  // the lamp in the window: on its bracket once there is one, on the sill before that
  let winLamp: [number, number] = [win.x + win.w * 0.76, sillY - u * 2.6];
  if (has('window_lamp')) {
    const bx0 = win.x + win.w + u * 2.2, by0 = win.y + win.h * 0.66;
    groove(s, [bx0, by0 - u * 2.5, bx0 - u * 3.4, by0, bx0, by0], Math.max(1, u * 0.3), 0.95, 0.3);
    fill(s, rect(bx0 - u * 4.6, by0, u * 3.2, u * 0.5), { col: 'rgb(28,26,24)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.95 });
    winLamp = [bx0 - u * 3, by0 - u * 2.6];
  }
  if (m.windowLamp) later(2.2, () => {
    const at: [number, number] = has('window_lamp') ? [winLamp[0], winLamp[1] + u * 2.6] : [win.x + win.w * 0.76, sillY];
    const d = obj.lamp(s, at[0], at[1], u, 'tallow_lamp', 100, hx);
    if (d.flame) winLamp = d.flame;
    hot('window', 'the window lamp', d);
  });

  // ------------------------------------------------------------------ people
  if (home && m.people.length) later(2.7, () => {
    const seats: Record<string, (id: string) => Rect & { glow?: [number, number] }> = {};
    const sit = (x: number, y: number, seat: number, dir: number) => (id: string) => seated(s, id, x, y, seat, dir, u, hx);
    seats.chair_old = sit(oldChair.x - oldChair.dir * u * 1.4, oldChair.y, u * 12.2, oldChair.dir);
    if (chair2 && !pulled) seats.chair2 = sit(chair2.x - chair2.dir * u * 1.4, chair2.y, u * 12.2, chair2.dir);
    if (bench) { seats.bench1 = sit(X(140.5), floor + u * 0.6, u * 8.2, -1); seats.bench2 = sit(X(146.4), floor + u * 0.6, u * 8.2, -1); }
    seats.edge1 = sit(bed.x + X(9), floor + u * 3, floor + u * 3 - bedTop, 1);
    seats.edge2 = sit(bed.x + bed.w - X(4), floor + u * 3, floor + u * 3 - bedTop, -1);
    seats.crouch = sit(hx + ow / 2 + u * 5, floor + u * 6, u * 4.6, -1);
    seats.floor = sit(X(86), floor + u * 14, u * 0.4, 1);
    seats.bed = (id) => lying(s, id, bed.x + u * 2, bed.x + bed.w - u * 2, bedTop - u * 0.4, u);
    if (has('bunk')) seats.bunk = (id) => lying(s, id, bed.x + u * 2, bed.x + bed.w - u * 2, bunkY - u * 1.4, u);
    const free = new Set(Object.keys(seats)), general = ['chair2', 'bench1', 'bench2', 'chair_old', 'edge1', 'edge2', 'floor'];
    for (const p of m.people) {
      const want = p.job === 'rest' ? ['bunk', 'bed', 'edge1', ...general] : p.job === 'watch' ? ['edge2', ...general] : p.job === 'cook' ? ['crouch', ...general] : p.job === 'mend' ? ['chair_old', ...general] : general;
      const seat = want.find((k) => free.has(k));
      if (!seat) continue;
      free.delete(seat);
      if (seat === 'bed') { free.delete('edge1'); free.delete('edge2'); }
      const d = seats[seat](p.id);
      if (d.glow) glows.push({ x: d.glow[0], y: d.glow[1], power: 0.12 });
      hot(`npc:${p.id}`, `${NPC[p.id]?.short ?? p.id}${p.guest ? ', visiting' : ''}`, d);
    }
  });

  jobs.sort((a, b) => a.z - b.z || a.i - b.i);
  for (const j of jobs) j.run();
  return { hots, flames, winLamp, glows, drip };
}

const prefOfThing = (t: Thing): string[] => prefOf(t.id, t.L ?? lookOf(t.id));
