// Procedural surfaces. Everything is painted twice: colour into `c`, relief (a grey height map) into `r`.
// The light pass turns the relief into surface normals, so grain, cracks and stone catch the fire.

export const hash = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Smooth 1-D noise. */
export const vn = (x: number): number => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return hash(i) * (1 - s) + hash(i + 1) * s; };
export const cl = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));

export type Ctx = CanvasRenderingContext2D;
/** A colour canvas and its relief twin, plus the fire-shadow mask. */
export interface Surf { c: Ctx; r: Ctx; s: Ctx; w: number; h: number }

/** A blank canvas: a page canvas on the main thread, an OffscreenCanvas in the painting worker. Both draw the same. */
export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h) as unknown as HTMLCanvasElement;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv;
}
/** In the worker the canvas is kept in ordinary memory: a GPU canvas there would queue thousands of small
 *  drawing commands on the same graphics process that draws the page, and the page would stall behind them. */
export const makeCtx = (w: number, h: number): Ctx => makeCanvas(w, h).getContext('2d', { willReadFrequently: typeof document === 'undefined' })!;

export function makeSurf(w: number, h: number): Surf {
  return { c: makeCtx(w, h), r: makeCtx(w, h), s: makeCtx(w, h), w, h };
}

// ------------------------------------------------------------------ tiles
const N = 256;
const lattice = (ix: number, iy: number, seed: number, per: number): number => hash(((ix % per) + per) % per * 57.3 + ((iy % per) + per) % per * 131.7 + seed * 17.1);
/** Tileable 2-D value noise; `fx`,`fy` are whole numbers of cells across the tile. */
function tnoise(x: number, y: number, fx: number, fy: number, seed: number): number {
  const px = (x / N) * fx, py = (y / N) * fy;
  const ix = Math.floor(px), iy = Math.floor(py), ax = px - ix, ay = py - iy;
  const sx = ax * ax * (3 - 2 * ax), sy = ay * ay * (3 - 2 * ay);
  const l = (dx: number, dy: number): number => hash((((ix + dx) % fx) + fx) % fx * 57.3 + (((iy + dy) % fy) + fy) % fy * 131.7 + seed * 17.1);
  return (l(0, 0) * (1 - sx) + l(1, 0) * sx) * (1 - sy) + (l(0, 1) * (1 - sx) + l(1, 1) * sx) * sy;
}
void lattice;
function tile(fn: (x: number, y: number) => number): HTMLCanvasElement {
  const cv = makeCanvas(N, N);
  const g = cv.getContext('2d', { willReadFrequently: typeof document === 'undefined' })!, im = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = cl(fn(x, y)) * 255, i = (y * N + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return cv;
}

export type Mat = 'wood' | 'stone' | 'grime' | 'cloth' | 'iron';
const tiles: Partial<Record<Mat, { c: HTMLCanvasElement; r: HTMLCanvasElement }>> = {};
function mat(m: Mat): { c: HTMLCanvasElement; r: HTMLCanvasElement } {
  const have = tiles[m];
  if (have) return have;
  let made: { c: HTMLCanvasElement; r: HTMLCanvasElement };
  if (m === 'wood') {
    // long fibres: fine noise stretched along x, with slow bands of weathering across it
    const fibre = (x: number, y: number): number => 0.5 * tnoise(x, y, 2, 14, 1) + 0.32 * tnoise(x, y, 4, 30, 2) + 0.18 * tnoise(x, y, 8, 60, 3);
    const band = (x: number, y: number): number => tnoise(x, y, 2, 5, 4);
    made = {
      c: tile((x, y) => { const f = fibre(x, y), streak = tnoise(x, y, 2, 22, 7); return 0.3 + 0.62 * f + 0.22 * band(x, y) - 0.16 * tnoise(x, y, 5, 5, 9) - (streak > 0.68 ? (streak - 0.68) * 1.1 : 0) + 0.1 * (tnoise(x, y, 90, 90, 8) - 0.5); }),
      r: tile((x, y) => { const f = fibre(x, y), streak = tnoise(x, y, 2, 22, 7); return 0.5 + 0.5 * f - (f < 0.34 ? (0.34 - f) * 1.6 : 0) - (streak > 0.68 ? (streak - 0.68) * 1.2 : 0); }),
    };
  } else if (m === 'stone') {
    const body = (x: number, y: number): number => 0.5 * tnoise(x, y, 6, 6, 11) + 0.3 * tnoise(x, y, 14, 14, 12) + 0.2 * tnoise(x, y, 40, 40, 13);
    made = {
      c: tile((x, y) => { const sp = tnoise(x, y, 80, 80, 16); return 0.36 + 0.62 * body(x, y) - 0.2 * tnoise(x, y, 3, 3, 14) + (sp > 0.82 ? 0.12 : sp < 0.16 ? -0.14 : 0); }),
      r: tile((x, y) => { const b = body(x, y), pit = tnoise(x, y, 50, 50, 15); return 0.42 + 0.58 * b - (pit > 0.74 ? (pit - 0.74) * 2.2 : 0); }),
    };
  } else if (m === 'grime') {
    const g = (x: number, y: number): number => 0.55 * tnoise(x, y, 3, 3, 21) + 0.3 * tnoise(x, y, 8, 8, 22) + 0.15 * tnoise(x, y, 24, 24, 23);
    made = { c: tile((x, y) => 0.35 + 0.75 * g(x, y)), r: tile(() => 1) };
  } else if (m === 'cloth') {
    const weave = (x: number, y: number): number => 0.5 + 0.25 * Math.sin(x * Math.PI / 2) * Math.sin(y * Math.PI / 2) + 0.25 * (tnoise(x, y, 32, 32, 31) - 0.5);
    made = { c: tile((x, y) => 0.6 + 0.4 * weave(x, y)), r: tile((x, y) => 0.7 + 0.3 * weave(x, y)) };
  } else {
    const p = (x: number, y: number): number => 0.6 * tnoise(x, y, 10, 10, 41) + 0.4 * tnoise(x, y, 48, 48, 42);
    made = { c: tile((x, y) => 0.6 + 0.4 * p(x, y)), r: tile((x, y) => 0.75 + 0.25 * p(x, y)) };
  }
  tiles[m] = made;
  return made;
}

// ---------------------------------------------------------------- painters
export type PathFn = (g: Ctx) => void;
export interface Fill {
  /** Surface colour as it would look in plain white light. */
  col: string;
  mat?: Mat;
  /** Texture scale: pixels per tile along and across. */
  sx?: number; sy?: number; rot?: number; ox?: number; oy?: number;
  /** Height of this surface, 0..1 (how far it stands out from the wall). */
  lift?: number;
  /** How strongly the texture is cut into the colour and the relief. */
  grain?: number;
}

/** Smaller copies of a tile, halved along either axis, so a texture drawn much smaller than it was made averages out instead of shimmering into a grid. */
const mips = new WeakMap<HTMLCanvasElement, Map<number, HTMLCanvasElement>>();
function mip(img: HTMLCanvasElement, lx: number, ly: number): HTMLCanvasElement {
  if (!lx && !ly) return img;
  let set = mips.get(img);
  if (!set) { set = new Map(); mips.set(img, set); }
  const key = lx * 8 + ly, have = set.get(key);
  if (have) return have;
  const from = lx >= ly ? mip(img, lx - 1, ly) : mip(img, lx, ly - 1);
  const cv = makeCanvas(N >> lx, N >> ly);
  const c = cv.getContext('2d', { willReadFrequently: typeof document === 'undefined' })!; c.imageSmoothingQuality = 'high'; c.drawImage(from, 0, 0, cv.width, cv.height);
  set.set(key, cv);
  return cv;
}
const level = (scale: number): number => Math.max(0, Math.min(4, Math.round(Math.log2(1 / Math.max(scale, 0.01)) - 0.2)));

function stamp(g: Ctx, tileImg: HTMLCanvasElement, f: Fill, bb: Box4, alpha: number): void {
  const lx = level((f.sx ?? N) / N), ly = level((f.sy ?? N) / N), img = mip(tileImg, lx, ly);
  const p = g.createPattern(img, 'repeat')!;
  const m = new DOMMatrix().translateSelf(f.ox ?? 0, f.oy ?? 0).rotateSelf(((f.rot ?? 0) * 180) / Math.PI).scaleSelf((f.sx ?? N) / img.width, (f.sy ?? N) / img.height);
  p.setTransform(m);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha; g.fillStyle = p; g.fillRect(bb[0], bb[1], bb[2], bb[3]);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
type Box4 = [number, number, number, number];
/** Where a path reaches, found by tracing it once on a stand-in context. Fills then touch only that box, not the whole canvas. */
const BB = { x0: 0, y0: 0, x1: 0, y1: 0 };
const ext = (x: number, y: number): void => { if (x < BB.x0) BB.x0 = x; if (x > BB.x1) BB.x1 = x; if (y < BB.y0) BB.y0 = y; if (y > BB.y1) BB.y1 = y; };
const tracer = new Proxy({
  moveTo: ext, lineTo: ext,
  quadraticCurveTo: (a: number, b: number, x: number, y: number) => { ext(a, b); ext(x, y); },
  bezierCurveTo: (a: number, b: number, c: number, d: number, x: number, y: number) => { ext(a, b); ext(c, d); ext(x, y); },
  rect: (x: number, y: number, w: number, h: number) => { ext(x, y); ext(x + w, y + h); },
  roundRect: (x: number, y: number, w: number, h: number) => { ext(x, y); ext(x + w, y + h); },
  ellipse: (x: number, y: number, rx: number, ry: number) => { const r = Math.max(Math.abs(rx), Math.abs(ry)); ext(x - r, y - r); ext(x + r, y + r); },
  arc: (x: number, y: number, r: number) => { ext(x - r, y - r); ext(x + r, y + r); },
} as Record<string, unknown>, { get: (o, k: string) => o[k] ?? (() => undefined) }) as unknown as Ctx;
export function bounds(path: PathFn): Box4 {
  BB.x0 = BB.y0 = Infinity; BB.x1 = BB.y1 = -Infinity;
  path(tracer);
  if (!(BB.x0 <= BB.x1)) return [0, 0, 0, 0];
  return [Math.floor(BB.x0) - 2, Math.floor(BB.y0) - 2, Math.ceil(BB.x1 - BB.x0) + 4, Math.ceil(BB.y1 - BB.y0) + 4];
}
const grey = (v: number): string => { const k = Math.round(cl(v) * 255); return `rgb(${k},${k},${k})`; };

/** Fill a shape with a textured material, in colour and in relief. */
export function fill(s: Surf, path: PathFn, f: Fill): void {
  const g = f.grain ?? 1, bb = bounds(path);
  if (!bb[2]) return;
  s.c.save(); s.c.beginPath(); path(s.c); s.c.clip();
  s.c.fillStyle = f.col; s.c.fillRect(bb[0], bb[1], bb[2], bb[3]);
  if (f.mat) stamp(s.c, mat(f.mat).c, f, bb, g);
  s.c.restore();
  s.r.save(); s.r.beginPath(); path(s.r); s.r.clip();
  s.r.fillStyle = grey(f.lift ?? 0.5); s.r.fillRect(bb[0], bb[1], bb[2], bb[3]);
  if (f.mat) stamp(s.r, mat(f.mat).r, f, bb, g);
  s.r.restore();
}
export const rect = (x: number, y: number, w: number, h: number, rad = 0): PathFn => (g) => { if (rad) g.roundRect(x, y, w, h, rad); else g.rect(x, y, w, h); };
export const poly = (...p: number[]): PathFn => (g) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
export const oval = (x: number, y: number, rx: number, ry: number, rot = 0): PathFn => (g) => { g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };

/** Darken (or lighten) colour only: soot, damp, dust, baked-in corner shade. */
export function tint(s: Surf, path: PathFn, style: string | CanvasGradient, mode: GlobalCompositeOperation = 'multiply'): void {
  const bb = bounds(path);
  s.c.save(); s.c.beginPath(); path(s.c); s.c.clip();
  s.c.globalCompositeOperation = mode; s.c.fillStyle = style; s.c.fillRect(bb[0], bb[1], bb[2], bb[3]);
  s.c.restore();
}
/** Shape the relief only: a multiply gradient rounds a log, bevels a stone, sinks a gap. */
export function shape(s: Surf, path: PathFn, style: string | CanvasGradient, mode: GlobalCompositeOperation = 'multiply'): void {
  const bb = bounds(path);
  s.r.save(); s.r.beginPath(); path(s.r); s.r.clip();
  s.r.globalCompositeOperation = mode; s.r.fillStyle = style; s.r.fillRect(bb[0], bb[1], bb[2], bb[3]);
  s.r.restore();
}
/** A stroke in both layers: a crack or a seam is dark and deep at once. */
export function groove(s: Surf, pts: number[], width: number, dark = 0.6, depth = 0.7): void {
  for (const [g, st] of [[s.c, `rgba(8,5,3,${dark})`], [s.r, `rgba(0,0,0,${depth})`]] as [Ctx, string][]) {
    g.strokeStyle = st; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke();
  }
}
/** A jagged crack that wanders from a point. */
export function crack(s: Surf, x: number, y: number, len: number, dir: number, seed: number, width: number): void {
  const pts = [x, y];
  let a = dir, px = x, py = y;
  const n = Math.max(3, Math.round(len / (width * 5)));
  for (let i = 0; i < n; i++) { a += (hash(seed + i * 3.1) - 0.5) * 0.9; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; pts.push(px, py); }
  groove(s, pts, width, 0.5, 0.6);
}
/** A linear gradient between two greys/colours, for `tint` and `shape`. */
export function ramp(g: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: [number, string][]): CanvasGradient {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) gr.addColorStop(p, c);
  return gr;
}
export function glowStops(g: Ctx, x: number, y: number, rad: number, ...stops: [number, string][]): CanvasGradient {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  for (const [p, c] of stops) gr.addColorStop(p, c);
  return gr;
}
export const W = (v: number, a = 1): string => { const k = Math.round(cl(v) * 255); return `rgba(${k},${k},${k},${a})`; };

/** The shadow a thing throws when the fire is the light: a soft pool on the far side from the hearth. */
export function castShadow(s: Surf, x: number, y: number, w: number, h: number, fireX: number, strength = 0.8): void {
  const away = Math.sign(x - fireX) || -1, d = cl(Math.abs(x - fireX) / s.w * 2.2, 0.15, 1);
  const g = s.s;
  // on the floor, stretched away from the fire
  const fx = x + away * w * (0.5 + d * 1.4), rx = w * (0.7 + d * 1.6), ry = Math.max(2, h * 0.16);
  g.save(); g.translate(fx, y); g.scale(1, ry / rx);
  g.fillStyle = glowStops(g, 0, 0, rx, [0, `rgba(255,255,255,${strength})`], [0.6, `rgba(255,255,255,${strength * 0.45})`], [1, 'rgba(255,255,255,0)']);
  g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
  // on the wall behind, thrown sideways and grown
  const wx = x + away * w * (0.35 + d * 0.9), wy = y - h * 0.5, rr = Math.max(w, h) * (0.6 + d * 0.5);
  g.save(); g.translate(wx, wy); g.scale(w / Math.max(w, h) * 0.9 + 0.3, h / Math.max(w, h) * 0.9 + 0.2);
  g.fillStyle = glowStops(g, 0, 0, rr, [0, `rgba(255,255,255,${strength * 0.55})`], [0.7, `rgba(255,255,255,${strength * 0.2})`], [1, 'rgba(255,255,255,0)']);
  g.fillRect(-rr, -rr, rr * 2, rr * 2); g.restore();
}
