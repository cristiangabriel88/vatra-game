// Painters for things that exist in the game. Each one is called only for an item the state says is there.
// (x, y) is where the thing touches the surface it stands on; `u` is one hundredth of the picture's height.
import { castShadow, cl, fill, glowStops, groove, hash, oval, poly, rect, shape, tint, type Ctx, type Surf } from './materials';

export interface Box { x: number; y: number; w: number; h: number }
export interface Drawn extends Box { flame?: [number, number] }
const rgb = (r: number, g: number, b: number): string => `rgb(${r | 0},${g | 0},${b | 0})`;
const vary = (c: [number, number, number], seed: number, amt = 14): string => { const d = (hash(seed) - 0.5) * 2 * amt; return rgb(c[0] + d, c[1] + d * 0.9, c[2] + d * 0.8); };

/** A stroke that stands proud of the surface: a stick, a wire, a handle. */
export function rod(s: Surf, pts: number[], width: number, col: string, lift = 0.8): void {
  for (const [g, st] of [[s.c, col], [s.r, `rgb(${lift * 255 | 0},${lift * 255 | 0},${lift * 255 | 0})`]] as [Ctx, string][]) {
    g.strokeStyle = st; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
  }
  // a thin dark underside so it reads as round
  s.c.strokeStyle = 'rgba(0,0,0,0.35)'; s.c.lineWidth = Math.max(1, width * 0.3);
  s.c.beginPath(); s.c.moveTo(pts[0] + width * 0.3, pts[1] + width * 0.3); for (let i = 2; i < pts.length; i += 2) s.c.lineTo(pts[i] + width * 0.3, pts[i + 1] + width * 0.3); s.c.stroke();
}
export const dome = (s: Surf, x: number, y: number, rx: number, ry: number, edge = 0.5): void =>
  shape(s, oval(x, y, rx, ry), (() => { s.r.save(); const g = glowStops(s.r, x, y, Math.max(rx, ry), [0, '#fff'], [1, `rgb(${edge * 255 | 0},${edge * 255 | 0},${edge * 255 | 0})`]); s.r.restore(); return g; })());

// ------------------------------------------------------------------ fuel
const COUNT = { logs: [0, 2, 4, 7, 11, 15], sticks: [0, 2, 4, 7, 10, 14], kindling: [0, 5, 9, 15, 22, 30], paper: [0, 1, 2, 4, 6, 9], coal: [0, 3, 6, 10, 15, 21] };

/** Split logs stacked end-on. (x, y) is the bottom right corner of the stack. */
export function logs(s: Surf, x: number, y: number, u: number, stage: number, damp: boolean, fireX: number): Drawn {
  const n = COUNT.logs[stage], r = u * 1.75, per = 4;
  let top = y, left = x;
  if (n) castShadow(s, x - r * per, y, r * per * 1.6, r * 2 * Math.ceil(n / per), fireX, 0.7);
  for (let i = 0; i < Math.min(n, 12); i++) {
    const row = Math.floor(i / per), cx = x - r - (i % per) * r * 2.03 - (row % 2) * r, cy = y - r * 0.96 - row * r * 1.76;
    const rr = r * (0.86 + 0.14 * hash(i + 3)), bark: [number, number, number] = damp ? [52, 50, 40] : [62, 46, 32], end: [number, number, number] = damp ? [92, 88, 70] : [128, 104, 76];
    fill(s, oval(cx, cy, rr, rr * 0.97), { col: vary(bark, i + 11), mat: 'wood', sx: u * 30, sy: u * 12, lift: 0.72 });
    fill(s, oval(cx, cy, rr * 0.82, rr * 0.8), { col: vary(end, i + 5, 18), mat: 'stone', sx: u * 18, sy: u * 18, lift: 0.86, grain: 0.6 });
    dome(s, cx, cy, rr, rr, 0.55);
    s.c.strokeStyle = 'rgba(60,40,24,0.28)'; s.c.lineWidth = Math.max(1, u * 0.14);
    for (const k of [0.34, 0.62]) { s.c.beginPath(); s.c.ellipse(cx + (hash(i + k) - 0.5) * rr * 0.1, cy, rr * k, rr * k * 0.96, 0, 0, 7); s.c.stroke(); }
    const a = hash(i * 7.7) * 6.3;
    groove(s, [cx, cy, cx + Math.cos(a) * rr * 0.75, cy + Math.sin(a) * rr * 0.75], Math.max(1, u * 0.2), 0.6, 0.5);
    top = Math.min(top, cy - rr); left = Math.min(left, cx - rr);
  }
  // more than the stack holds: the rest lie on the floor in front
  for (let i = 12; i < n; i++) {
    const lx = x - r * 2 - (i - 12) * r * 2.6, ly = y + u * (2.2 + (i % 2) * 1.6), len = r * 4.6;
    fill(s, rect(lx - len, ly - r * 1.5, len, r * 1.5, r * 0.6), { col: vary(damp ? [56, 52, 42] : [70, 52, 36], i), mat: 'wood', sx: u * 40, sy: u * 6, lift: 0.75 });
    shape(s, rect(lx - len, ly - r * 1.5, len, r * 1.5), s.r.createLinearGradient(0, ly - r * 1.5, 0, ly) as CanvasGradient);
    fill(s, oval(lx, ly - r * 0.75, r * 0.42, r * 0.72), { col: vary([146, 118, 86], i + 2), lift: 0.8 });
    left = Math.min(left, lx - len);
  }
  return { x: left, y: top, w: x - left, h: y - top + (n > 12 ? u * 4 : 0) };
}

/** Long branches leaned in the angle of wall and floor. (x, y) is the foot of the rightmost one. */
export function sticks(s: Surf, x: number, y: number, u: number, stage: number, damp: boolean, fireX: number): Drawn {
  const n = COUNT.sticks[stage];
  let top = y, left = x;
  if (n) castShadow(s, x - u * 5, y, u * (5 + n * 0.4), u * 22, fireX, 0.55);
  for (let i = 0; i < n; i++) {
    const fx = x - i * u * 0.6 - hash(i + 20) * u, lean = u * (1 + 3 * hash(i + 4)) * (i % 3 ? 1 : -0.6), len = u * (20 + 9 * hash(i * 3.3 + 1));
    const tx = fx - lean, ty = y - len, col = vary(damp ? [48, 46, 38] : [78, 60, 42], i + 30, 12), w = u * (0.55 + 0.5 * hash(i + 8));
    const mx = (fx + tx) / 2 + (hash(i + 13) - 0.5) * u * 1.2, my = (y + ty) / 2;
    rod(s, [fx, y, mx, my, tx, ty], w, col, 0.82);
    if (hash(i + 40) > 0.45) rod(s, [mx, my, mx - u * (1 + 2 * hash(i + 41)), my - u * (2 + 2 * hash(i + 42))], w * 0.55, col, 0.78);
    top = Math.min(top, ty); left = Math.min(left, tx);
  }
  return { x: left - u, y: top, w: x - left + u * 2, h: y - top };
}

/** Twigs, bark and cones in a loose heap. (x, y) is the middle of its base. */
export function kindling(s: Surf, x: number, y: number, u: number, stage: number, fireX: number): Drawn {
  const n = COUNT.kindling[stage], w = u * (3 + stage * 1.5), h = u * (0.8 + stage * 0.75);
  if (n) castShadow(s, x, y, w * 1.4, h, fireX, 0.5);
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), lvl = Math.pow(hash(i + 60), 1.6), cx = x + (hash(i + 61) - 0.5) * 2 * w * (1 - lvl * 0.7), cy = y - lvl * h - u * 0.2;
    const a = (hash(i + 62) - 0.5) * 1.3, len = u * (1.8 + 2.2 * hash(i + 63));
    rod(s, [cx - Math.cos(a) * len, cy - Math.sin(a) * len * 0.5, cx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.5], u * (0.22 + 0.2 * hash(i + 64)), vary([92, 72, 50], i + 65, 16), 0.6 + 0.3 * t);
  }
  return { x: x - w - u * 2, y: y - h - u * 1.5, w: w * 2 + u * 4, h: h + u * 2 };
}

/** Old newspapers and card, stacked flat. (x, y) is the middle of the base. */
export function paper(s: Surf, x: number, y: number, u: number, stage: number, fireX: number): Drawn {
  const n = COUNT.paper[stage], w = u * 4.4, th = u * 0.55;
  if (n) castShadow(s, x, y, w * 1.2, th * n, fireX, 0.45);
  for (let i = 0; i < n; i++) {
    const off = (hash(i + 80) - 0.5) * u * 0.9, yy = y - (i + 1) * th;
    fill(s, rect(x - w + off, yy, w * 2, th, th * 0.35), { col: vary([116, 108, 88], i + 81, 12), mat: 'grime', sx: u * 6, sy: u * 6, lift: 0.55 + 0.03 * i, grain: 0.5 });
    groove(s, [x - w + off + u * 0.2, yy + th, x + w + off - u * 0.2, yy + th], Math.max(1, u * 0.12), 0.45, 0.4);
  }
  if (n) {
    const yy = y - n * th;
    s.c.strokeStyle = 'rgba(40,36,30,0.4)'; s.c.lineWidth = Math.max(1, u * 0.1);
    for (let j = 0; j < 3; j++) { s.c.beginPath(); s.c.moveTo(x - w * 0.8, yy + th * (0.25 + j * 0.25)); s.c.lineTo(x + w * (0.2 + 0.5 * hash(j + 90)), yy + th * (0.25 + j * 0.25)); s.c.stroke(); }
  }
  return { x: x - w - u, y: y - n * th - u, w: w * 2 + u * 2, h: n * th + u * 1.5 };
}

/** Coal, charcoal, pressed bricks: a black heap. */
export function coal(s: Surf, x: number, y: number, u: number, stage: number, fireX: number): Drawn {
  const n = COUNT.coal[stage], w = u * (2 + stage * 1.1), h = u * (0.8 + stage * 0.7);
  if (n) castShadow(s, x, y, w * 1.4, h, fireX, 0.5);
  for (let i = 0; i < n; i++) {
    const lvl = Math.pow(hash(i + 100), 1.5), cx = x + (hash(i + 101) - 0.5) * 2 * w * (1 - lvl * 0.7), cy = y - lvl * h - u * 0.6, r = u * (0.7 + 0.6 * hash(i + 102));
    fill(s, poly(cx - r, cy + r * 0.5, cx - r * 0.5, cy - r * 0.7, cx + r * 0.6, cy - r * 0.6, cx + r, cy + r * 0.3, cx + r * 0.2, cy + r * 0.7), { col: vary([34, 33, 34], i + 103, 6), mat: 'stone', sx: u * 8, sy: u * 8, lift: 0.6 + 0.3 * lvl });
    s.c.fillStyle = 'rgba(150,150,160,0.12)'; s.c.fillRect(cx - r * 0.3, cy - r * 0.5, r * 0.5, r * 0.2);
  }
  return { x: x - w - u, y: y - h - u * 2, w: w * 2 + u * 2, h: h + u * 2.5 };
}

// ---------------------------------------------------------------- lights
/** A lamp or candle standing on a surface. `fuel` 0..100 shows as candle length or how sooty the glass is. */
export function lamp(s: Surf, x: number, y: number, u: number, id: string, fuel: number, fireX: number): Drawn {
  const iron = 'rgb(34,32,30)', f = cl(fuel / 100);
  castShadow(s, x, y, u * 2.4, u * 5, fireX, 0.4);
  if (id === 'candle') {
    const h = u * (0.9 + 3.6 * f);
    fill(s, oval(x, y - u * 0.2, u * 1.3, u * 0.4), { col: 'rgb(150,142,120)', lift: 0.6 });
    fill(s, rect(x - u * 0.5, y - h, u, h, u * 0.2), { col: 'rgb(196,186,156)', lift: 0.85 });
    rod(s, [x, y - h, x, y - h - u * 0.45], Math.max(1, u * 0.14), 'rgb(20,16,12)', 0.9);
    return { x: x - u * 1.6, y: y - h - u * 1.5, w: u * 3.2, h: h + u * 1.7, flame: [x, y - h - u * 0.9] };
  }
  if (id === 'tallow_lamp') {
    fill(s, rect(x - u * 1.3, y - u * 1.5, u * 2.6, u * 1.5, u * 0.2), { col: 'rgb(96,92,84)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.8 });
    fill(s, oval(x, y - u * 1.5, u * 1.3, u * 0.35), { col: f > 0 ? 'rgb(170,160,128)' : 'rgb(40,36,30)', lift: 0.75 });
    rod(s, [x, y - u * 1.5, x + u * 0.1, y - u * 2.1], Math.max(1, u * 0.16), 'rgb(20,16,12)', 0.9);
    return { x: x - u * 1.7, y: y - u * 3.2, w: u * 3.4, h: u * 3.4, flame: [x + u * 0.1, y - u * 2.6] };
  }
  if (id === 'torch') {
    rod(s, [x - u * 3.5, y - u * 0.4, x + u * 2.4, y - u * 0.9], u * 0.6, 'rgb(84,64,44)', 0.8);
    fill(s, oval(x + u * 3, y - u * 1, u * 1.1, u * 0.8), { col: 'rgb(26,22,20)', mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.85 });
    return { x: x - u * 4, y: y - u * 2.4, w: u * 8.4, h: u * 2.6, flame: [x + u * 3.2, y - u * 2] };
  }
  if (id === 'oil_lamp') {
    fill(s, oval(x, y - u * 0.9, u * 1.7, u * 0.95), { col: 'rgb(120,96,52)', mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.85 });
    fill(s, rect(x - u * 0.6, y - u * 2.2, u * 1.2, u * 0.7), { col: 'rgb(96,78,44)', lift: 0.9 });
    s.c.fillStyle = `rgba(${150 - 60 * (1 - f)},${150 - 62 * (1 - f)},${140 - 60 * (1 - f)},0.3)`;
    s.c.beginPath(); s.c.moveTo(x - u * 0.7, y - u * 2.2); s.c.quadraticCurveTo(x - u * 1.5, y - u * 4, x - u * 0.55, y - u * 6.4); s.c.lineTo(x + u * 0.55, y - u * 6.4); s.c.quadraticCurveTo(x + u * 1.5, y - u * 4, x + u * 0.7, y - u * 2.2); s.c.fill();
    s.c.strokeStyle = 'rgba(200,205,200,0.22)'; s.c.lineWidth = Math.max(1, u * 0.12); s.c.stroke();
    return { x: x - u * 2, y: y - u * 6.8, w: u * 4, h: u * 6.8, flame: [x, y - u * 3.2] };
  }
  // lanterns: storm, carbide, blue
  const blue = id === 'blue_lantern', small = id === 'carbide_lamp', k = small ? 0.8 : 1;
  fill(s, rect(x - u * 1.5 * k, y - u * 1.2 * k, u * 3 * k, u * 1.2 * k, u * 0.2), { col: iron, mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.85 });
  s.c.fillStyle = blue ? 'rgba(60,90,170,0.42)' : `rgba(${150 - 50 * (1 - f)},${148 - 50 * (1 - f)},${132 - 50 * (1 - f)},0.3)`;
  s.c.beginPath(); s.c.ellipse(x, y - u * 2.9 * k, u * 1.25 * k, u * 1.7 * k, 0, 0, 7); s.c.fill();
  s.c.strokeStyle = 'rgba(200,205,200,0.2)'; s.c.lineWidth = Math.max(1, u * 0.12); s.c.stroke();
  fill(s, rect(x - u * 1.1 * k, y - u * 5.2 * k, u * 2.2 * k, u * 0.8 * k, u * 0.2), { col: iron, mat: 'iron', sx: u * 6, sy: u * 6, lift: 0.9 });
  rod(s, [x - u * 1.5 * k, y - u * 1.2 * k, x - u * 1.5 * k, y - u * 4.6 * k], Math.max(1, u * 0.22), iron, 0.9);
  rod(s, [x + u * 1.5 * k, y - u * 1.2 * k, x + u * 1.5 * k, y - u * 4.6 * k], Math.max(1, u * 0.22), iron, 0.9);
  s.c.strokeStyle = iron; s.c.lineWidth = Math.max(1, u * 0.24); s.c.beginPath(); s.c.arc(x, y - u * 5.2 * k, u * 1.7 * k, Math.PI * 1.08, Math.PI * 1.92); s.c.stroke();
  return { x: x - u * 2, y: y - u * 7.2 * k, w: u * 4, h: u * 7.2 * k, flame: [x, y - u * 2.7 * k] };
}

// --------------------------------------------------------- things on display
export type ShowClass = 'framed' | 'book' | 'clock' | 'figure' | 'jar' | 'box' | 'small' | 'cloth' | 'rug' | 'plant' | 'stool' | 'mattress' | 'radio';
const SHOW: Record<string, ShowClass> = {
  mirror: 'framed', icon: 'framed', painting: 'framed', photo_frame: 'framed', embroidery: 'framed', child_drawing: 'framed', stuck_thermometer: 'framed',
  book_poems: 'book', book_almanac: 'book', book_tales: 'book', clock: 'clock', toy_horse: 'figure', wooden_bird: 'figure', moth_jar: 'jar',
  playing_cards: 'box', chess_set: 'box', music_box: 'box', gramophone_record: 'small', backward_watch: 'small', warm_stone: 'small', spindle: 'small', shepherd_flute: 'small',
  blanket: 'cloth', quilt: 'cloth', priest_stole: 'cloth', rug: 'rug', geranium: 'plant', stool: 'stool', mattress: 'mattress', windup_radio: 'radio',
};
export const showClass = (id: string): ShowClass => SHOW[id] ?? 'small';
const seedOf = (id: string): number => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973; return h; };

/** Something hung flat on the wall. (x, y) is its centre. */
export function framed(s: Surf, x: number, y: number, u: number, id: string, hung = true): Drawn {
  const sd = seedOf(id), w = u * (id === 'stuck_thermometer' ? 1.2 : id === 'mirror' ? 4.2 : 3.6 + (sd % 3) * 0.5), h = u * (id === 'stuck_thermometer' ? 5 : id === 'painting' ? 4 : 5 + (sd % 2));
  const tilt = (hash(sd) - 0.5) * 0.08;
  for (const g of [s.c, s.r]) { g.save(); g.translate(x, y); g.rotate(tilt); g.translate(-x, -y); }
  if (hung) groove(s, [x, y - h / 2, x, y - h / 2 - u * 1.2], Math.max(1, u * 0.12), 0.5, 0.2);
  fill(s, rect(x - w / 2 - u * 0.5, y - h / 2 - u * 0.5, w + u, h + u), { col: id === 'icon' ? 'rgb(112,88,40)' : 'rgb(58,42,28)', mat: 'wood', sx: u * 20, sy: u * 6, lift: 0.85 });
  const inner: Record<string, string> = { mirror: 'rgb(96,104,108)', icon: 'rgb(120,74,40)', painting: 'rgb(70,84,70)', photo_frame: 'rgb(132,124,108)', embroidery: 'rgb(160,146,120)', child_drawing: 'rgb(170,164,140)', stuck_thermometer: 'rgb(150,146,130)' };
  fill(s, rect(x - w / 2, y - h / 2, w, h), { col: inner[id] ?? 'rgb(120,112,96)', mat: id === 'embroidery' ? 'cloth' : 'grime', sx: u * 9, sy: u * 9, lift: 0.78, grain: 0.7 });
  const g = s.c;
  if (id === 'icon') { g.fillStyle = 'rgba(60,30,20,0.7)'; g.beginPath(); g.ellipse(x, y - h * 0.12, w * 0.2, h * 0.16, 0, 0, 7); g.fill(); g.fillRect(x - w * 0.26, y + h * 0.04, w * 0.52, h * 0.4); g.strokeStyle = 'rgba(190,150,60,0.6)'; g.lineWidth = Math.max(1, u * 0.14); g.beginPath(); g.arc(x, y - h * 0.12, w * 0.3, 0, 7); g.stroke(); }
  else if (id === 'photo_frame') { g.fillStyle = 'rgba(40,36,30,0.6)'; g.beginPath(); g.ellipse(x - w * 0.15, y - h * 0.05, w * 0.13, h * 0.1, 0, 0, 7); g.ellipse(x + w * 0.17, y - h * 0.02, w * 0.12, h * 0.09, 0, 0, 7); g.fill(); g.fillRect(x - w * 0.32, y + h * 0.06, w * 0.66, h * 0.36); }
  else if (id === 'embroidery') { g.strokeStyle = 'rgba(120,34,30,0.7)'; g.lineWidth = Math.max(1, u * 0.18); g.strokeRect(x - w * 0.36, y - h * 0.38, w * 0.72, h * 0.76); g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(x - w * 0.2 + i * w * 0.13, y - h * 0.1); g.lineTo(x - w * 0.14 + i * w * 0.13, y + h * 0.1); } g.stroke(); }
  else if (id === 'child_drawing') { g.strokeStyle = 'rgba(40,40,60,0.6)'; g.lineWidth = Math.max(1, u * 0.14); g.beginPath(); g.moveTo(x - w * 0.25, y + h * 0.25); g.lineTo(x - w * 0.25, y); g.lineTo(x, y - h * 0.2); g.lineTo(x + w * 0.25, y); g.lineTo(x + w * 0.25, y + h * 0.25); g.closePath(); g.stroke(); }
  else if (id === 'painting') { g.fillStyle = 'rgba(30,40,34,0.6)'; g.beginPath(); g.moveTo(x - w / 2, y + h * 0.1); g.lineTo(x - w * 0.1, y - h * 0.2); g.lineTo(x + w * 0.2, y); g.lineTo(x + w / 2, y - h * 0.12); g.lineTo(x + w / 2, y + h / 2); g.lineTo(x - w / 2, y + h / 2); g.fill(); }
  else if (id === 'stuck_thermometer') { g.strokeStyle = 'rgba(150,40,30,0.8)'; g.lineWidth = Math.max(1, u * 0.2); g.beginPath(); g.moveTo(x, y + h * 0.35); g.lineTo(x, y - h * 0.05); g.stroke(); }
  else { g.fillStyle = 'rgba(190,200,205,0.14)'; g.beginPath(); g.moveTo(x - w * 0.4, y + h * 0.3); g.lineTo(x - w * 0.1, y - h * 0.4); g.lineTo(x + w * 0.1, y - h * 0.4); g.lineTo(x - w * 0.2, y + h * 0.3); g.fill(); }
  for (const c of [s.c, s.r]) c.restore();
  if (hung) { s.s.fillStyle = 'rgba(255,255,255,0.25)'; s.s.fillRect(x - w / 2 - u * 1.2, y - h / 2, u * 1, h); }
  return { x: x - w / 2 - u, y: y - h / 2 - u, w: w + u * 2, h: h + u * 2 };
}

/** A displayed thing that stands on a flat surface. (x, y) is the middle of its base. */
export function standing(s: Surf, x: number, y: number, u: number, id: string, fireX: number): Drawn {
  const cls = showClass(id), sd = seedOf(id);
  const out = (w: number, h: number): Drawn => ({ x: x - w / 2 - u * 0.5, y: y - h - u * 0.5, w: w + u, h: h + u });
  if (cls === 'book') {
    const cols: [number, number, number][] = [[92, 40, 34], [44, 66, 52], [50, 54, 84]], c = cols[sd % 3], w = u * 3.6, h = u * 0.95;
    castShadow(s, x, y, w, h, fireX, 0.35);
    fill(s, rect(x - w / 2, y - h, w, h, u * 0.15), { col: rgb(...c), mat: 'cloth', sx: u * 5, sy: u * 5, lift: 0.8 });
    fill(s, rect(x - w / 2 + u * 0.2, y - h + u * 0.2, w - u * 0.25, h - u * 0.4), { col: 'rgb(170,160,132)', lift: 0.74 });
    fill(s, rect(x - w / 2, y - h, u * 0.5, h), { col: rgb(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8), lift: 0.84 });
    return out(w, h);
  }
  if (cls === 'clock') {
    const w = u * 3.4, h = u * 4.4;
    castShadow(s, x, y, w, h, fireX, 0.45);
    fill(s, rect(x - w / 2, y - h, w, h, u * 0.5), { col: 'rgb(74,52,34)', mat: 'wood', sx: u * 16, sy: u * 6, lift: 0.85 });
    fill(s, oval(x, y - h * 0.56, w * 0.36, w * 0.36), { col: 'rgb(176,168,146)', lift: 0.8 });
    s.c.strokeStyle = 'rgb(24,20,18)'; s.c.lineWidth = Math.max(1, u * 0.16); s.c.beginPath(); s.c.moveTo(x, y - h * 0.56); s.c.lineTo(x, y - h * 0.56 - w * 0.26); s.c.moveTo(x, y - h * 0.56); s.c.lineTo(x + w * 0.16, y - h * 0.5); s.c.stroke();
    return out(w, h);
  }
  if (cls === 'figure') {
    const w = u * 2.6, h = u * 2.6, col = id === 'toy_horse' ? 'rgb(120,58,40)' : 'rgb(128,104,70)';
    castShadow(s, x, y, w, h, fireX, 0.35);
    if (id === 'toy_horse') {
      fill(s, rect(x - w * 0.42, y - h * 0.68, w * 0.72, h * 0.34, u * 0.3), { col, lift: 0.85 });
      for (const lx of [-0.36, -0.2, 0.12, 0.26]) fill(s, rect(x + w * lx, y - h * 0.4, u * 0.3, h * 0.4), { col, lift: 0.8 });
      fill(s, poly(x + w * 0.2, y - h * 0.62, x + w * 0.36, y - h, x + w * 0.56, y - h * 0.86, x + w * 0.32, y - h * 0.48), { col, lift: 0.88 });
    } else {
      fill(s, oval(x - u * 0.1, y - h * 0.4, w * 0.36, h * 0.28), { col, mat: 'wood', sx: u * 8, sy: u * 3, lift: 0.85 });
      fill(s, oval(x + w * 0.3, y - h * 0.64, w * 0.15, w * 0.14), { col, lift: 0.88 });
      fill(s, poly(x + w * 0.42, y - h * 0.66, x + w * 0.62, y - h * 0.6, x + w * 0.42, y - h * 0.56), { col: 'rgb(60,48,34)', lift: 0.85 });
      fill(s, poly(x - w * 0.4, y - h * 0.46, x - w * 0.66, y - h * 0.3, x - w * 0.36, y - h * 0.3), { col, lift: 0.82 });
      rod(s, [x, y - h * 0.14, x, y], Math.max(1, u * 0.14), 'rgb(50,40,30)', 0.7);
    }
    return out(w, h);
  }
  if (cls === 'jar') {
    const w = u * 2.2, h = u * 3.4;
    castShadow(s, x, y, w, h, fireX, 0.3);
    s.c.fillStyle = 'rgba(140,150,140,0.3)'; s.c.beginPath(); s.c.roundRect(x - w / 2, y - h, w, h, u * 0.5); s.c.fill();
    s.c.strokeStyle = 'rgba(200,205,200,0.25)'; s.c.lineWidth = Math.max(1, u * 0.12); s.c.stroke();
    fill(s, rect(x - w * 0.42, y - h - u * 0.4, w * 0.84, u * 0.6), { col: 'rgb(70,64,56)', lift: 0.85 });
    s.c.fillStyle = 'rgba(190,180,150,0.5)'; for (let i = 0; i < 3; i++) s.c.fillRect(x - w * 0.25 + i * w * 0.2, y - h * (0.3 + 0.2 * hash(i + sd)), u * 0.5, u * 0.25);
    return out(w, h + u * 0.4);
  }
  if (cls === 'box') {
    const w = u * (id === 'chess_set' ? 4.4 : 3), h = u * (id === 'music_box' ? 2 : 1.1);
    castShadow(s, x, y, w, h, fireX, 0.35);
    fill(s, rect(x - w / 2, y - h, w, h, u * 0.15), { col: id === 'playing_cards' ? 'rgb(120,50,44)' : 'rgb(80,58,38)', mat: 'wood', sx: u * 14, sy: u * 5, lift: 0.82 });
    groove(s, [x - w / 2, y - h * 0.6, x + w / 2, y - h * 0.6], Math.max(1, u * 0.1), 0.5, 0.4);
    if (id === 'music_box') rod(s, [x + w / 2, y - h * 0.5, x + w / 2 + u * 0.7, y - h * 0.5, x + w / 2 + u * 0.7, y - h * 0.9], Math.max(1, u * 0.16), 'rgb(120,104,64)', 0.9);
    return out(w, h);
  }
  if (cls === 'radio') {
    const w = u * 5, h = u * 3.4;
    castShadow(s, x, y, w, h, fireX, 0.45);
    fill(s, rect(x - w / 2, y - h, w, h, u * 0.4), { col: 'rgb(72,54,38)', mat: 'wood', sx: u * 20, sy: u * 7, lift: 0.85 });
    fill(s, rect(x - w * 0.4, y - h * 0.82, w * 0.46, h * 0.62, u * 0.2), { col: 'rgb(96,86,64)', mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.78 });
    fill(s, rect(x + w * 0.12, y - h * 0.8, w * 0.3, h * 0.26), { col: 'rgb(150,140,108)', lift: 0.8 });
    fill(s, oval(x + w * 0.2, y - h * 0.26, u * 0.4, u * 0.4), { col: 'rgb(30,28,26)', lift: 0.92 });
    fill(s, oval(x + w * 0.36, y - h * 0.26, u * 0.4, u * 0.4), { col: 'rgb(30,28,26)', lift: 0.92 });
    rod(s, [x + w / 2, y - h * 0.5, x + w / 2 + u * 0.8, y - h * 0.5, x + w / 2 + u * 0.8, y - h * 0.8], Math.max(1, u * 0.2), 'rgb(40,38,34)', 0.9);
    return out(w + u, h);
  }
  if (cls === 'plant') {
    const w = u * 2.6, h = u * 5;
    castShadow(s, x, y, w, h, fireX, 0.4);
    fill(s, poly(x - w * 0.5, y - u * 2, x + w * 0.5, y - u * 2, x + w * 0.38, y, x - w * 0.38, y), { col: 'rgb(124,74,52)', mat: 'stone', sx: u * 6, sy: u * 6, lift: 0.85 });
    for (let i = 0; i < 7; i++) { const a = -1.57 + (hash(i + sd) - 0.5) * 1.7, len = u * (1.4 + 1.8 * hash(i + 3)); const ex = x + Math.cos(a) * len, ey = y - u * 2 + Math.sin(a) * len; rod(s, [x, y - u * 2, ex, ey], Math.max(1, u * 0.14), 'rgb(52,68,44)', 0.8); fill(s, oval(ex, ey, u * 0.7, u * 0.5, a), { col: i % 3 ? 'rgb(58,78,50)' : 'rgb(140,44,40)', lift: 0.86 }); }
    return out(w, h);
  }
  if (cls === 'stool') {
    const w = u * 5, h = u * 5.4;
    castShadow(s, x, y, w, h, fireX, 0.6);
    for (const lx of [-0.4, 0.34]) fill(s, poly(x + w * lx, y - h + u, x + w * lx + u * 0.9, y - h + u, x + w * (lx * 1.25) + u * 0.9, y, x + w * (lx * 1.25), y), { col: 'rgb(74,54,36)', mat: 'wood', sx: u * 5, sy: u * 20, rot: 1.57, lift: 0.8 });
    fill(s, rect(x - w / 2, y - h, w, u * 1.1, u * 0.3), { col: 'rgb(92,68,46)', mat: 'wood', sx: u * 20, sy: u * 6, lift: 0.88 });
    return out(w, h);
  }
  // 'small' and anything not yet given a shape of its own
  const w = u * (id === 'shepherd_flute' ? 4 : 1.7), h = u * (id === 'shepherd_flute' ? 0.4 : id === 'warm_stone' ? 0.9 : 0.5);
  castShadow(s, x, y, w, h, fireX, 0.25);
  const col = id === 'backward_watch' ? 'rgb(150,140,110)' : id === 'warm_stone' ? 'rgb(98,94,88)' : id === 'gramophone_record' ? 'rgb(22,22,24)' : 'rgb(120,96,66)';
  fill(s, id === 'shepherd_flute' || id === 'spindle' ? rect(x - w / 2, y - h, w, h, h / 2) : oval(x, y - h * 0.6, w / 2, h * 0.7), { col, lift: 0.82 });
  return out(w, h + u * 0.4);
}

/** Bedding laid over the bed. (x0..x1) is the bed's length, y its top. */
export function bedding(s: Surf, x0: number, x1: number, y: number, u: number, ids: string[], fireX: number): Drawn | null {
  if (!ids.length) return null;
  let top = y;
  if (ids.includes('mattress')) { fill(s, rect(x0, y - u * 2.2, x1 - x0, u * 2.4, u * 0.8), { col: 'rgb(132,124,104)', mat: 'cloth', sx: u * 7, sy: u * 7, lift: 0.8 }); for (let i = 1; i < 6; i++) groove(s, [x0 + (i / 6) * (x1 - x0), y - u * 2.1, x0 + (i / 6) * (x1 - x0), y], Math.max(1, u * 0.14), 0.3, 0.3); top = y - u * 2.2; }
  const covers = ids.filter((i) => i === 'blanket' || i === 'quilt');
  covers.forEach((id, k) => {
    const bx = x0 + (x1 - x0) * (0.34 + k * 0.06), col = id === 'quilt' ? 'rgb(110,60,52)' : 'rgb(84,80,66)';
    fill(s, (g) => { g.moveTo(bx, top - u * 0.6); g.quadraticCurveTo((bx + x1) / 2, top - u * 1.6, x1 - u, top - u * 0.4); g.lineTo(x1 - u, top + u * 3.4); for (let i = 6; i >= 0; i--) g.lineTo(bx + (i / 6) * (x1 - u - bx), top + u * (3.6 + (i % 2) * 0.6)); g.closePath(); }, { col, mat: 'cloth', sx: u * 6, sy: u * 6, lift: 0.84 - k * 0.02 });
    for (let i = 1; i < 4; i++) groove(s, [bx + (i / 4) * (x1 - bx), top - u * 0.6, bx + (i / 4) * (x1 - bx) - u * 0.6, top + u * 3.4], Math.max(1, u * 0.16), 0.3, 0.25);
    if (id === 'quilt') { s.c.strokeStyle = 'rgba(170,150,100,0.35)'; s.c.lineWidth = Math.max(1, u * 0.14); for (let i = 0; i < 5; i++) { s.c.beginPath(); s.c.moveTo(bx + u * 2 + i * u * 3, top); s.c.lineTo(bx + u * 3.4 + i * u * 3, top + u * 3); s.c.stroke(); } }
  });
  castShadow(s, (x0 + x1) / 2, y + u * 6, (x1 - x0) * 0.5, u * 3, fireX, 0.3);
  return { x: x0, y: top - u * 1.6, w: x1 - x0, h: u * 6 };
}

/** A rug on the boards. (x, y) is its centre. */
export function rug(s: Surf, x: number, y: number, u: number, ux: number): Drawn {
  const rx = ux * 20, ry = u * 4.6;
  fill(s, oval(x, y, rx, ry), { col: 'rgb(96,44,38)', mat: 'cloth', sx: u * 5, sy: u * 5, lift: 0.56 });
  s.c.strokeStyle = 'rgba(150,126,84,0.55)'; s.c.lineWidth = u * 0.5; s.c.beginPath(); s.c.ellipse(x, y, rx * 0.84, ry * 0.78, 0, 0, 7); s.c.stroke();
  s.c.strokeStyle = 'rgba(40,52,48,0.6)'; s.c.lineWidth = u * 0.4; s.c.beginPath(); s.c.ellipse(x, y, rx * 0.64, ry * 0.56, 0, 0, 7); s.c.stroke();
  tint(s, oval(x, y, rx, ry), 'rgba(60,50,40,0.25)');
  return { x: x - rx, y: y - ry, w: rx * 2, h: ry * 2 };
}
