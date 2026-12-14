// The picture above the text. One state-driven scene: the game state is turned into a model, the model is
// painted (colour + relief) only when it changes, and every frame is lit from the light sources that really exist.
// Animation here never touches the game clock.
import { on } from '../engine/bus';
import { hourOf } from '../engine/state';
import type { GameState, Weather } from '../engine/types';
import { deriveCabin, signature, type CabinModel } from './derive';
import { addCue, C, cueLevel, cuePhase, tickCues } from './cues';
import { Compositor, type Dot, type Frame, type Light, type OutFrame } from './gl';
import { paintGlass } from './glass';
import { cl, hash, makeSurf, vn, type Surf } from './materials';
import { deriveOut, makeOSurf, outFrame, outSignature, paintFx, paintOut, skyLight, viewOf, type OSurf, type OutModel, type OutPainted } from './outdoor';
import { deriveRoom, roomOf, roomSignature, WINDOW_VIEW, type RoomModel } from './room';
import { cabinGeo, paintCabin, type Geo, type Hot, type Painted } from './scenes/cabin';
import { paintRoom, type RoomPainted } from './scenes/rooms';
import type { PaintJob } from './paint.worker';

let cv: HTMLCanvasElement;
let comp: Compositor | null = null;
let flat: CanvasRenderingContext2D | null = null;
let W = 0, H = 0, motion = true, last = 0, raf = 0, started = false;
let model: CabinModel | null = null, notches = 0, mind = 100, isCabin = false;
let surf: Surf | null = null, painted: Painted | null = null, geo: Geo | null = null, sig = '';
/** Out of doors, or the yard seen through the cabin window: its model, its painting, and the layers laid over it. */
let mode: 'cabin' | 'out' | 'room' = 'out';
let om: OutModel | null = null, osurf: OSurf | null = null, opaint: OutPainted | null = null, osig = '', osize = '';
let fxCv: HTMLCanvasElement | null = null, fxKey = '', glassCv: HTMLCanvasElement | null = null, glassOn = false, lit: HTMLCanvasElement | null = null;
let k = 0, hot = 0, snap = true, burst = 0, lastLogs = 0;
let hover: Hot | null = null;
/** Someone else's room, the tunnel, the mine, the train: its model and its painting. */
let rm: RoomModel | null = null, rsurf: Surf | null = null, rpaint: RoomPainted | null = null, rsig = '', rsize = '', rk = 0;
const sparks: { x: number; y: number; vx: number; vy: number; life: number; s: number }[] = [];
const drops: { y: number; v: number; splash: number }[] = [];
let dripClock = 0, glassClock = 0;
/** The hour and the weather, for the light that comes in at a window. False until the first state arrives. */
let ready = false, hour = 12, wx: Weather = 'clear';

/** How much the picture may cost. Level 2 is everything; each step down paints fewer pixels and fewer particles. */
const LEVELS = [
  { scale: 0.6, sparks: 30, glassHz: 12, smoke: 10, grain: false },
  { scale: 0.8, sparks: 55, glassHz: 20, smoke: 16, grain: false },
  { scale: 1, sparks: 90, glassHz: 31, smoke: 26, grain: true },
];
let level = 2;
/** Frames timed in the current window, and how many windows in a row came in slow or fast. */
const meter = { n: 0, sum: 0, slow: 0, good: 0, settle: 0 };
/** Each level that proved too slow is tried again once at most, so the picture does not keep switching back and forth. */
const failed = [0, 0, 0];

/** Hooks for the development inspector. Nothing in the game itself sets these. */
export const sceneDebug: { transform: ((s: GameState) => GameState) | null; view: number; effects: boolean; ms: number; fps: number; paintMs: number; uploadMs: number; instant: boolean; quality: number; level: number } =
  { transform: null, view: 0, effects: true, ms: 0, fps: 0, paintMs: 0, uploadMs: 0, instant: false, quality: -1, level: 2 };
const Q = (): typeof LEVELS[number] => LEVELS[level];

export function initScene(canvas: HTMLCanvasElement): void {
  cv = canvas;
  comp = Compositor.create(cv);
  if (!comp) flat = cv.getContext('2d');
  else initPainter();
  // match the screen pixel for pixel where the browser tells us the exact size: a canvas stretched by a fraction of a pixel turns film grain into a visible lattice
  // at a lower quality the canvas holds fewer pixels and the browser stretches it; the grain is off then, so nothing shows a lattice
  fit = (exact?: ResizeObserverSize): void => {
    if (exact) lastExact = exact;
    const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, q = Q().scale;
    const ex = q === 1 && exact && dpr <= 2 ? exact : null;
    const d = Math.min(2, dpr) * q, k = ex ? 1 : d;
    const w = Math.max(240, Math.round((ex ? ex.inlineSize : r.width) * k)), h = Math.max(90, Math.round((ex ? ex.blockSize : r.height) * k));
    if (w === W && h === H) return;
    W = w; H = h; cv.width = W; cv.height = H; sig = '';
    meter.settle = 1.5;
  };
  fit();
  const ro = new ResizeObserver((es) => fit(es[0]?.devicePixelContentBoxSize?.[0]));
  try { ro.observe(cv, { box: 'device-pixel-content-box' }); } catch { ro.observe(cv); }
  window.addEventListener('resize', () => fit(lastExact));
  on((e) => { if (e.type === 'cue') sceneCue(e.id); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  started = true;
  start();
}
let fit: (exact?: ResizeObserverSize) => void = () => {};
let lastExact: ResizeObserverSize | undefined;
function start(): void { if (started && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
function stop(): void { if (raf) cancelAnimationFrame(raf); raf = 0; }

export const sceneMotion = (m: boolean): void => { motion = m; };
export function sceneCue(id: string): void { addCue(id); }

export function sceneUpdate(s0: GameState): void {
  const s = sceneDebug.transform ? sceneDebug.transform(s0) : s0;
  ready = true; hour = hourOf(s); wx = s.weather;
  const v = viewOf(s), room = roomOf(s);
  const was = mode;
  mode = room ? 'room' : v.kind === 'cabin' ? 'cabin' : 'out';
  isCabin = mode === 'cabin';
  model = isCabin ? deriveCabin(s) : null;
  rm = room ? deriveRoom(s, room) : null;
  // from the cabin the window shows the yard; from someone else's room, what lies outside it
  const wv = room ? WINDOW_VIEW[room] : undefined;
  om = mode === 'out' ? deriveOut(s) : model ? deriveOut(s, model.home) : wv ? deriveOut(s, false, wv) : null;
  // the room and the cabin share the card's colour, relief and shadow layers: a change of place paints them again
  if (mode !== was) { osig = ''; sig = ''; rsig = ''; for (const j of Object.values(jobs)) { j.want = ''; j.have = ''; } }
  notches = s.vars['notches'] ?? 0;
  mind = s.stats.mind;
  if (mode !== was) { snap = true; sparks.length = 0; hover = null; }
  if (model) {
    if (model.fire.logs > lastLogs && !snap) burst = 1;
    lastLogs = model.fire.logs;
    // the room's glow on the page around the picture follows every light that is really burning
    const lamps = model.lamps.filter((l) => l.lit).length + (model.windowLamp ? 1 : 0);
    document.documentElement.style.setProperty('--glow', cl(model.fire.heat / 70 + lamps * 0.12).toFixed(2));
  }
  // out of doors: the day, and whatever light you carry
  if (mode === 'out' && om) document.documentElement.style.setProperty('--glow', cl(skyLight(hour, wx).day * 0.35 + (om.carried ? 0.25 : 0)).toFixed(2));
  if (rm) document.documentElement.style.setProperty('--glow', cl(rm.carried * 0.15 + (['stove', 'fire', 'glow', 'saint'].some((k) => rm!.has.includes(k)) ? 0.35 : 0)).toFixed(2));
}

/** The thing under a point of the canvas (CSS pixels from its top left), if there is one to point at. */
export function sceneHit(x: number, y: number): Hot | null {
  if (!isCabin || !painted || !model?.home) return null;
  const r = cv.getBoundingClientRect(), px = x / r.width * W, py = y / r.height * H;
  let best: Hot | null = null;
  for (const h of painted.hots) if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h && (!best || h.w * h.h < best.w * best.h)) best = h;
  return best;
}
export const sceneHover = (h: Hot | null): void => { hover = h; };
/** Every hotspot, as fractions of the picture. For the inspector. */
export const sceneHots = (): (Hot & { fx: number; fy: number; fw: number; fh: number })[] =>
  (isCabin && painted ? painted.hots : []).map((h) => ({ ...h, fx: h.x / W, fy: h.y / H, fw: h.w / W, fh: h.h / H }));

const PAL: Record<string, [number, number, number][]> = {
  none: [[1.0, 0.27, 0.05], [1.0, 0.6, 0.14], [1.0, 0.9, 0.62]],
  blue: [[0.12, 0.3, 1.0], [0.3, 0.6, 1.0], [0.8, 0.9, 1.0]],
  green: [[0.1, 0.7, 0.25], [0.4, 0.9, 0.4], [0.85, 1.0, 0.8]],
  white: [[0.7, 0.7, 0.78], [0.88, 0.88, 0.95], [1, 1, 1]],
};
const GLOW: Record<string, [number, number, number]> = { none: [1.0, 0.6, 0.31], blue: [0.35, 0.5, 1.0], green: [0.4, 1.0, 0.5], white: [0.9, 0.9, 1.0] };

// ---- the painter: a worker paints, the page keeps drawing the last picture until the new one is ready
type Kind = PaintJob['kind'];
interface Done { kind: Kind; key: string; ms: number; bm: ImageBitmap[]; geo?: Geo; painted?: Painted | OutPainted | RoomPainted; error?: string }
let painter: Worker | null = null;
const jobs: Record<Kind, { busy: boolean; want: string; have: string; job: PaintJob | null }> = {
  cabin: { busy: false, want: '', have: '', job: null }, out: { busy: false, want: '', have: '', job: null }, room: { busy: false, want: '', have: '', job: null },
};
function initPainter(): void {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return;
  try {
    painter = new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' });
    painter.onmessage = (e: MessageEvent<Done>) => paintDone(e.data);
    painter.onerror = (e) => dropPainter(e.message);
  } catch (err) { dropPainter(String(err)); }
}
/** Painting in the worker failed: paint on the page from now on, as before. */
function dropPainter(why: string): void {
  console.warn('scene: painting on the page instead of in a worker:', why);
  painter?.terminate(); painter = null;
  for (const j of Object.values(jobs)) { j.busy = false; j.want = ''; j.have = ''; j.job = null; }
  sig = ''; osig = ''; rsig = '';
}
/** Ask for a painting. Only the newest wish is kept: while one is being painted the next waits, and any in between are skipped. */
function ask(job: PaintJob): void {
  const j = jobs[job.kind];
  if (j.want === job.key && (j.busy || j.have === job.key)) return;
  j.want = job.key; j.job = job;
  if (!j.busy) { j.busy = true; painter!.postMessage(job); }
}
function paintDone(r: Done): void {
  const j = jobs[r.kind];
  j.busy = false;
  if (r.error) { dropPainter(r.error); return; }
  j.have = r.key;
  sceneDebug.paintMs = r.ms;
  const u0 = performance.now();
  if (r.kind === 'cabin' || r.kind === 'room') {
    // a painting of the place just left is of no use any more
    if (r.kind !== (mode === 'room' ? 'room' : 'cabin')) { for (const b of r.bm) b.close(); return; }
    if (r.kind === 'cabin') { geo = r.geo!; painted = r.painted as Painted; sig = r.key; }
    else { rpaint = r.painted as RoomPainted; rsig = r.key; rsize = r.key.slice(0, r.key.indexOf('|')); }
    comp?.upload('col', r.bm[0]); comp?.upload('rel', r.bm[1]); comp?.upload('shd', r.bm[2]);
  } else {
    opaint = r.painted as OutPainted; osig = r.key; osize = r.key.slice(0, r.key.indexOf('|')); fxKey = '';
    comp?.upload('ocol', r.bm[0]); comp?.upload('orel', r.bm[1]); comp?.upload('oshd', r.bm[2]); comp?.upload('oext', r.bm[3]);
  }
  for (const b of r.bm) b.close();
  sceneDebug.uploadMs = performance.now() - u0;
  // the world moved on while this was being painted: paint the newest state next
  if (j.want !== r.key && j.job) { j.busy = true; painter?.postMessage(j.job); }
}

function loop(ts: number): void {
  raf = requestAnimationFrame(loop);
  if (!ready) return;
  if (!motion && ts - last < 400) return;
  const gap = last ? (ts - last) / 1000 : 0;
  const dt = last ? Math.min(0.05, Math.max(0.001, gap)) : 0.016;
  last = ts;
  if (motion && gap > 0) judge(gap);
  const t0 = performance.now();
  try { frame(ts / 1000, dt); } catch (err) { console.error(err); }
  const ms = performance.now() - t0;
  sceneDebug.ms += (ms - sceneDebug.ms) * 0.05; sceneDebug.fps += (1 / dt - sceneDebug.fps) * 0.05;
}

/** Time the frames in windows of two seconds. Two slow windows in a row (under 40 a second) step the quality down;
 *  ten good seconds at a lower level try the next level up again, once for each level that failed before. */
function judge(gap: number): void {
  if (sceneDebug.quality >= 0) { if (sceneDebug.quality !== level) setLevel(sceneDebug.quality); return; }
  // a repaint, a resize or a tab coming back costs a frame or two: that is not the machine being slow
  if (meter.settle > 0 || gap > 0.25) { meter.settle -= Math.min(gap, 0.25); meter.n = 0; meter.sum = 0; return; }
  meter.n++; meter.sum += gap;
  if (meter.sum < 2) return;
  const fps = meter.n / meter.sum;
  meter.n = 0; meter.sum = 0;
  if (fps < 40) { meter.good = 0; if (++meter.slow >= 2 && level > 0) { failed[level]++; setLevel(level - 1); } return; }
  meter.slow = 0;
  if (fps >= 55 && level < 2 && failed[level + 1] < 2 && ++meter.good >= 5) setLevel(level + 1);
}
function setLevel(n: number): void {
  level = Math.max(0, Math.min(2, n)); sceneDebug.level = level;
  meter.slow = 0; meter.good = 0; meter.n = 0; meter.sum = 0;
  sparks.length = Math.min(sparks.length, Q().sparks);
  fit(lastExact);
}

/** The strongest lights, when there are more than the lighting pass can take. */
function strongest(ls: Light[], n = 12): Light[] {
  return ls.length <= n ? ls : [...ls].sort((a, b) => (b.r + b.g + b.b) * b.radius - (a.r + a.g + a.b) * a.radius).slice(0, n);
}

/** Paint the outdoor scene at this size when it has changed, and send it to the card. Null while no painting of this size is ready yet. */
function outPaint(m: OutModel, w: number, h: number): OutPainted | null {
  const want = `${w}x${h}|${outSignature(m)}`;
  if (painter) {
    if (want !== osig || !opaint) ask({ kind: 'out', key: want, w, h, model: m });
  } else {
    if (!osurf || osurf.w !== w || osurf.h !== h) { osurf = makeOSurf(w, h); osig = ''; }
    if (want !== osig || !opaint) {
      const p0 = performance.now();
      opaint = paintOut(osurf, m); osig = want; osize = `${w}x${h}`; fxKey = '';
      if (comp) { comp.upload('ocol', osurf.c.canvas); comp.upload('orel', osurf.r.canvas); comp.upload('oshd', osurf.s.canvas); comp.upload('oext', osurf.x.canvas); }
      sceneDebug.paintMs = performance.now() - p0;
    }
  }
  if (!opaint || osize !== `${w}x${h}`) return null;
  // the cue layer: painted when a figure or the stag appears, cleared when they go
  const list = C.list.filter((c) => c.id === 'figure' || c.id === 'stag');
  const key = `${list.map((c) => c.id + c.t0).join(',')}|${osig}`;
  if (key !== fxKey) {
    fxKey = key;
    fxCv ??= document.createElement('canvas');
    if (fxCv.width !== w || fxCv.height !== h) { fxCv.width = w; fxCv.height = h; }
    paintFx(fxCv, opaint, list);
    comp?.upload('ofx', fxCv);
  }
  return opaint;
}

function frame(now: number, dt: number): void {
  tickCues(now, dt);
  const t = motion ? now : 3;
  if (mode === 'out' && om) { drawOut(om, now, t); return; }
  if (mode === 'room' && rm) { drawRoom(rm, now, t, dt); return; }
  if (!isCabin || !model) return;
  const m = model;
  const want = `${W}x${H}|${notches}|${signature(m)}`;
  if (painter) {
    if (want !== sig || !geo || !painted) ask({ kind: 'cabin', key: want, w: W, h: H, model: m, notches });
    // until the room at this size is painted, the picture already on screen stays
    if (!geo || !painted || geo.W !== W || geo.H !== H) return;
  } else if (!surf || surf.w !== W || surf.h !== H) { surf = makeSurf(W, H); sig = ''; }
  if (!painter && surf && (want !== sig || !geo || !painted)) {
    const p0 = performance.now();
    geo = cabinGeo(W, H);
    painted = paintCabin(surf, geo, m, notches);
    sig = want;
    if (comp) { comp.upload('col', surf.c.canvas); comp.upload('rel', surf.r.canvas); comp.upload('shd', surf.s.canvas); }
    sceneDebug.paintMs = performance.now() - p0;
  }
  if (!geo || !painted) return;
  const g = geo, f = m.fire;

  // the flame follows the fire's real heat, but never jumps: it grows and sinks over seconds
  const tint = cueLevel('bluefire') > 0 ? 'blue' : f.tint;
  const wantK = f.heat < 13 ? 0 : cl((f.heat - 8) / 50, 0.08, 1) * (f.banked ? 0.35 : 1);
  const wantHot = f.heat <= 0 ? 0 : cl(0.4 + f.heat / 10) * (f.banked ? 0.6 : 1);
  if (snap || sceneDebug.instant) { k = wantK; hot = wantHot; snap = false; burst = 0; }
  k += (wantK - k) * (1 - Math.exp(-dt / (wantK > k ? 0.7 : 3.6)));
  hot += (wantHot - hot) * (1 - Math.exp(-dt / 0.8));
  burst = Math.max(0, burst - dt * 0.7);
  const fx = sceneDebug.effects;
  // firelight wavers on several slow rhythms at once, with the odd deeper dip; it never strobes
  const flick = motion ? 0.84 + 0.16 * (0.5 * vn(now * 2.9) + 0.32 * vn(now * 7.3) + 0.18 * vn(now * 16.1)) : 1;
  const slow = motion ? 0.9 + 0.1 * vn(now * 0.21) - 0.12 * Math.max(0, vn(now * 0.09) - 0.82) / 0.18 : 1;

  const sky = skyLight(hour, wx);
  const u = g.u, fy = g.ob - g.oh * (0.28 + 0.22 * k);
  const lights: Light[] = [];
  const dots: Dot[] = [];
  if (hot > 0.003) {
    const gc = GLOW[tint] ?? GLOW.none, I = (0.2 * hot + 4.2 * k + 0.6 * burst * k) * flick * slow;
    const ember = k < 0.02 ? 0.5 : 1;
    lights.push({ x: g.hx + (vn(now * 1.7) - 0.5) * u * 1.2 * (motion ? 1 : 0), y: fy, z: 0.26, r: gc[0] * I, g: gc[1] * I * ember, b: gc[2] * I * ember, radius: 0.2 + 0.42 * k, shadowed: true });
  }
  // lamps and candles: each lit one is its own small light
  let lampGlow = 0;
  for (const [i, fl] of (painted.flames).entries()) {
    if (!fl.lit) continue;
    const w = motion ? 0.92 + 0.08 * vn(now * 8.3 + i * 31) : 1, c: [number, number, number] = fl.blue ? [0.4, 0.55, 1.0] : [1.0, 0.7, 0.36];
    const I = (0.9 + 0.35 * fl.power) * w;
    lights.push({ x: fl.x, y: fl.y, z: 0.1, r: c[0] * I, g: c[1] * I, b: c[2] * I, radius: 0.14 + 0.04 * fl.power });
    dots.push({ x: fl.x, y: fl.y, size: u * 7, r: c[0], g: c[1], b: c[2], a: 0.16 * w }, { x: fl.x, y: fl.y + u * 0.1 * (w - 1) * 8, size: u * 1.5, r: 1, g: 0.9, b: 0.62, a: 1 });
    lampGlow += I;
  }
  if (m.windowLamp) {
    const w = motion ? 0.92 + 0.08 * vn(now * 7.1 + 5) : 1, [sx, sy] = painted.winLamp;
    lights.push({ x: sx, y: sy, z: 0.1, r: 1.3 * w, g: 0.9 * w, b: 0.46 * w, radius: 0.18 });
    dots.push({ x: sx, y: sy, size: u * 8, r: 1, g: 0.7, b: 0.36, a: 0.18 * w }, { x: sx, y: sy, size: u * 1.5, r: 1, g: 0.9, b: 0.62, a: 1 });
    lampGlow += 0.5;
  }
  // coals carried in a pot, a lit pipe: a little steady red
  for (const [i, gl0] of painted.glows.entries()) {
    const w = motion ? 0.85 + 0.15 * vn(now * 1.3 + i * 17) : 1;
    lights.push({ x: gl0.x, y: gl0.y, z: 0.06, r: 0.9 * gl0.power * w, g: 0.32 * gl0.power * w, b: 0.1 * gl0.power * w, radius: 0.05 + 0.08 * gl0.power });
    dots.push({ x: gl0.x, y: gl0.y, size: u * (1 + gl0.power * 3), r: 1, g: 0.42, b: 0.16, a: 0.5 * w });
  }
  // the day, or the moon, comes in at the window and nowhere else
  const day = sky.day, moon = sky.moon;
  const wx0 = g.win.x + g.win.w / 2, wy0 = g.win.y + g.win.h / 2;
  const shut = m.ups.includes('heavy_curtain') ? 0.6 : 1;
  const dI = (day * 2.2 + moon) * shut;
  if (dI > 0.002) lights.push({ x: wx0, y: wy0, z: 0.3, r: 0.6 * dI, g: 0.7 * dI, b: 0.84 * dI, radius: 0.75 });
  const flash = C.flash;
  if (flash > 0.01) lights.push({ x: wx0, y: wy0, z: 0.3, r: 1.5 * flash, g: 1.7 * flash, b: 2.1 * flash, radius: 1.1 });
  const bounce = (GLOW[tint] ?? GLOW.none).map((c) => c * 0.02 * k * flick);
  const ambient: [number, number, number] = [bounce[0] + 0.003 + 0.15 * day + 0.03 * flash, bounce[1] + 0.004 + 0.165 * day + 0.034 * flash, bounce[2] + 0.007 + 0.19 * day + 0.04 * flash];

  // the world beyond the glass, lit by the same outdoor pass as everywhere else; the room's own light falls out onto the sill
  const ww = Math.max(8, Math.round(g.win.w)), wh = Math.max(8, Math.round(g.win.h));
  const roomLit = cl(k * 0.9 + hot * 0.1 + lampGlow * 0.4);
  let winOut: OutFrame | undefined;
  const wpt = om ? outPaint(om, ww, wh) : null;
  if (om && wpt) {
    const r = outFrame(om, wpt, ww, wh, now, motion, { room: roomLit * 0.7, smoke: Q().smoke });
    winOut = r.frame;
    for (const d of r.dots) dots.push({ ...d, x: d.x + g.win.x, y: d.y + g.win.y });
  }
  // rain on the glass, frost in its corners
  glassCv ??= document.createElement('canvas');
  if (glassCv.width !== ww || glassCv.height !== wh) { glassCv.width = ww; glassCv.height = wh; glassOn = true; }
  const rainK = wx === 'drizzle' ? 0.3 : wx === 'rain' ? 0.65 : wx === 'downpour' || wx === 'storm' ? 1 : 0;
  const frost = wx === 'frost', snowing = wx === 'snow' || wx === 'blizzard';
  // water on glass moves slowly: thirty paintings a second are plenty, and fewer on a slow machine
  glassClock += dt;
  if (rainK || frost || snowing) { if (glassClock >= 1 / Q().glassHz || !glassOn) { paintGlass(glassCv, u, { rain: rainK, frost, snow: snowing, day: sky.day, lit: roomLit }, now, Math.min(0.1, glassClock), motion && fx); comp?.upload('glass', glassCv); glassOn = true; glassClock = 0; } }
  else if (glassOn) { glassCv.getContext('2d')!.clearRect(0, 0, ww, wh); comp?.upload('glass', glassCv); glassOn = false; }

  // sparks: a few always when there is flame, a rush of them when the fire is fed
  if (motion && fx) {
    const rate = k > 0 ? (0.6 + 14 * k + f.spark * 9 * k) : hot > 0.2 ? 0.12 : 0;
    let n = Math.random() < rate * dt ? 1 : 0;
    if (burst > 0.95) n += 14;
    for (let i = 0; i < n && sparks.length < Q().sparks; i++) sparks.push({ x: g.hx + (Math.random() - 0.5) * g.ow * 0.6, y: g.ob - u * (3 + Math.random() * 3), vx: (Math.random() - 0.5) * g.ow * 0.35, vy: -g.oh * (0.25 + Math.random() * 0.6), life: 1, s: Math.random() * 100 });
    const pc = PAL[tint] ?? PAL.none, top = g.ob - g.oh * 1.02;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const e = sparks[i];
      e.x += (e.vx + Math.sin(now * 5 + e.s) * g.ow * 0.12) * dt; e.y += e.vy * dt; e.vy *= 1 - dt * 0.4; e.life -= dt * (0.7 + hash(e.s) * 0.6);
      if (e.life <= 0 || e.y < top || Math.abs(e.x - g.hx) > g.ow * 0.47) { sparks.splice(i, 1); continue; }
      const c = e.life > 0.6 ? pc[2] : pc[1];
      dots.push({ x: e.x, y: e.y, size: Math.max(2, u * 0.8), r: c[0], g: c[1], b: c[2], a: e.life });
    }
  } else sparks.length = 0;
  // rain coming through the roof, a drop at a time
  if (painted.drip && motion && fx) {
    const [dx, y0, y1] = painted.drip;
    dripClock -= dt; if (dripClock <= 0) { drops.push({ y: y0, v: 0, splash: 0 }); dripClock = 0.5 + Math.random() * 0.9; }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (d.splash > 0) { d.splash -= dt * 3; if (d.splash <= 0) { drops.splice(i, 1); continue; } for (const sd of [-1, 1]) dots.push({ x: dx + sd * u * (1 - d.splash) * 1.6, y: y1 - u * 0.4 * Math.sin(d.splash * 3), size: Math.max(2, u * 0.5), r: 0.6, g: 0.66, b: 0.72, a: d.splash * 0.5 }); continue; }
      d.v += H * 1.6 * dt; d.y += d.v * dt;
      if (d.y >= y1) { d.y = y1; d.splash = 1; }
      dots.push({ x: dx, y: d.y, size: Math.max(2, u * 0.55), r: 0.62, g: 0.68, b: 0.74, a: 0.55 });
    }
  } else drops.length = 0;
  const moths = cueLevel('moths');
  if (moths > 0) for (let i = 0; i < 12; i++) { const a = now * (0.8 + hash(i) * 1.4) + i, rr = H * (0.06 + 0.1 * hash(i + 3)); dots.push({ x: g.hx + Math.cos(a) * rr * 1.5, y: g.floor - g.oh * 0.8 + Math.sin(a * 1.3) * rr, size: u * 1.1, r: 0.9, g: 0.75, b: 0.5, a: 0.5 * moths * (0.1 + 0.9 * roomLit) }); }

  const sh = Math.max(cuePhase('shake'), cuePhase('knock'));
  let shake: [number, number] = [0, 0];
  if (sh >= 0 && motion) { const amp = cuePhase('shake') >= 0 ? 6 * (1 - sh) : (Math.sin(sh * Math.PI * 6) > 0.6 ? 3 : 0); shake = [(Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp]; }
  const low = cl((45 - mind) / 45), sw = cuePhase('shadow');
  const fr: Frame = {
    mode: 'lit', time: t, ambient, lights: strongest(lights), floorY: g.floor, window: [g.win.x, g.win.y, g.win.w, g.win.h],
    fire: { x: g.hx, y: g.ob, hw: g.ow / 2, h: g.oh, k: Math.min(1, k * (1 + 0.25 * burst)), hot, smoke: cl(f.smoke / 3), pal: PAL[tint] ?? PAL.none, seed: 0.37 },
    dots, vignette: 0.5 + low * 0.4 + (motion ? Math.sin(now * 0.7) * 0.03 * low : 0), grain: fx && Q().grain ? 0.03 : 0, sweep: sw >= 0 ? sw * 1.6 - 0.3 : -1,
    hover: hover ? [hover.x, hover.y, hover.w, hover.h] : null, shake, view: sceneDebug.view, shimmer: fx && motion ? k : 0,
    sky: skyColour(sky.day, wx, flash), haze: m.parts.chimney < 40 && k > 0.05 ? cl((40 - m.parts.chimney) / 40) * (0.4 + 0.6 * k) : 0,
    winOut, winSize: [ww, wh],
  };
  if (comp) comp.draw(fr, W, H);
  else if (flat && surf) fallback(flat, fr, surf.c.canvas);
}

/** Someone else's room, or the ground underneath: painted once, lit every frame by what is really burning there. */
function drawRoom(m: RoomModel, now: number, t: number, dt: number): void {
  const size = `${W}x${H}`, want = `${size}|${roomSignature(m)}`;
  if (painter) {
    if (want !== rsig || !rpaint) ask({ kind: 'room', key: want, w: W, h: H, model: m });
  } else {
    if (!rsurf || rsurf.w !== W || rsurf.h !== H) { rsurf = makeSurf(W, H); rsig = ''; }
    if (want !== rsig || !rpaint) {
      const p0 = performance.now();
      rpaint = paintRoom(rsurf, m); rsig = want; rsize = size;
      if (comp) { comp.upload('col', rsurf.c.canvas); comp.upload('rel', rsurf.r.canvas); comp.upload('shd', rsurf.s.canvas); }
      sceneDebug.paintMs = performance.now() - p0;
    }
  }
  // until this room is painted at this size, the picture already on screen stays
  if (!rpaint || rsize !== size) return;
  const pt = rpaint, u = H / 100, fx = sceneDebug.effects;
  const lights: Light[] = [], dots: Dot[] = [];
  const sky = skyLight(m.hour, m.wx), flash = C.flash, open = sky.day * 1.7 + sky.moon;
  // the day, the moon, the lightning: only where there is a way in for them
  for (const o of pt.sky) { const I = (open + flash * 1.8) * o.k; if (I > 0.003) lights.push({ x: o.x, y: o.y, z: o.z, r: 0.62 * I, g: 0.7 * I, b: 0.84 * I, radius: o.reach }); }
  // lights that stand in the room: a candle, a spirit burner, coals, a stone, a flame far off
  for (const [i, l] of pt.lamps.entries()) {
    const w = motion && l.flicker ? 1 - 0.1 * l.flicker + 0.1 * l.flicker * vn(now * 8.3 + i * 31) : 1, I = l.power * w;
    lights.push({ x: l.x, y: l.y, z: l.z, r: l.c[0] * I, g: l.c[1] * I, b: l.c[2] * I, radius: l.reach });
    dots.push({ x: l.x, y: l.y, size: u * (3 + 5 * l.power), r: l.c[0], g: l.c[1], b: l.c[2], a: 0.14 * w }, { x: l.x, y: l.y, size: Math.max(2, u * (0.6 + 0.6 * l.power)), r: Math.min(1, l.c[0] + 0.2), g: Math.min(1, l.c[1] + 0.25), b: Math.min(1, l.c[2] + 0.3), a: 0.9 });
  }
  // a stove or hearth lit here: the flame in its mouth, and its light thrown into the room
  let fire: Frame['fire'] = null;
  if (pt.fire) {
    // a fire just lit grows into its light over a second or so
    if (snap || sceneDebug.instant) { rk = 1; snap = false; }
    rk += (1 - rk) * (1 - Math.exp(-dt / 0.8));
    const flick = motion ? 0.84 + 0.16 * (0.5 * vn(now * 2.9) + 0.32 * vn(now * 7.3) + 0.18 * vn(now * 16.1)) : 1, I = 2.4 * flick * rk, f = pt.fire;
    lights.push({ x: f.x, y: f.y - f.h * 0.5, z: 0.22, r: GLOW.none[0] * I, g: GLOW.none[1] * I, b: GLOW.none[2] * I, radius: 0.55 });
    fire = { x: f.x, y: f.y, hw: f.hw, h: f.h, k: 0.5 * rk, hot: rk, smoke: 0.1, pal: PAL.none, seed: 0.61 };
  } else rk = 0;
  // what you carry: held low and a little to the right, the only light most of these places will ever have
  if (m.carried > 0) {
    const f = motion ? 0.92 + 0.08 * vn(now * 6.7) * vn(now * 2.9 + 3) : 1, c = m.blue ? [0.42, 0.58, 1] : [1, 0.64, 0.32], I = (1.9 + 0.7 * m.carried) * f;
    lights.push({ x: pt.hand[0] + (motion ? (vn(now * 0.6) - 0.5) * u * 3 : 0), y: pt.hand[1], z: 0.32 + 0.2 * pt.deep, r: c[0] * I, g: c[1] * I, b: c[2] * I, radius: 0.7 + 0.22 * m.carried + 0.35 * pt.deep });
  }
  const ambient: [number, number, number] = [0.002 + 0.02 * open * Math.min(1, pt.sky.length), 0.0025 + 0.022 * open * Math.min(1, pt.sky.length), 0.004 + 0.026 * open * Math.min(1, pt.sky.length)];
  // the world through the window, lit by the same outdoor pass as everywhere else
  let winOut: OutFrame | undefined, win: [number, number, number, number] | null = null, ws: [number, number] | undefined;
  if (pt.win && om) {
    const ww = Math.max(8, Math.round(pt.win.w)), wh = Math.max(8, Math.round(pt.win.h)), wp = outPaint(om, ww, wh);
    if (wp) {
      const r = outFrame(om, wp, ww, wh, now, motion, { room: pt.fire ? 0.5 : 0.1 * m.carried, smoke: Q().smoke });
      winOut = r.frame; win = [pt.win.x, pt.win.y, pt.win.w, pt.win.h]; ws = [ww, wh];
      if (glassOn && glassCv) { glassCv.getContext('2d')!.clearRect(0, 0, glassCv.width, glassCv.height); comp?.upload('glass', glassCv); glassOn = false; }
    }
  }
  const sh = Math.max(cuePhase('shake'), cuePhase('knock'));
  let shake: [number, number] = [0, 0];
  if (sh >= 0 && motion) { const amp = cuePhase('shake') >= 0 ? 6 * (1 - sh) : (Math.sin(sh * Math.PI * 6) > 0.6 ? 3 : 0); shake = [(Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp]; }
  const low = cl((45 - mind) / 45), sw = cuePhase('shadow');
  const fr: Frame = {
    mode: 'lit', time: t, ambient, lights: strongest(lights), floorY: pt.floor, window: win, fire, dots,
    vignette: 0.55 + low * 0.4 + (motion ? Math.sin(now * 0.7) * 0.03 * low : 0), grain: fx && Q().grain ? 0.03 : 0, sweep: sw >= 0 ? sw * 1.6 - 0.3 : -1,
    hover: null, shake, view: sceneDebug.view, shimmer: 0, sky: skyColour(sky.day, m.wx, flash), haze: 0, winOut, winSize: ws,
  };
  if (comp) comp.draw(fr, W, H);
  else if (flat && rsurf) fallback(flat, fr, rsurf.c.canvas);
}

/** A place out of doors: the painting, lit by the sky of this hour and this weather. */
function drawOut(m: OutModel, now: number, t: number): void {
  const pt = outPaint(m, W, H);
  // until this place is painted at this size, the picture already on screen stays
  if (!pt) return;
  const r = outFrame(m, pt, W, H, now, motion, { smoke: Q().smoke });
  const sh = Math.max(cuePhase('shake'), cuePhase('knock'));
  let shake: [number, number] = [0, 0];
  if (sh >= 0 && motion) { const amp = cuePhase('shake') >= 0 ? 6 * (1 - sh) : (Math.sin(sh * Math.PI * 6) > 0.6 ? 3 : 0); shake = [(Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp]; }
  const low = cl((45 - mind) / 45), sw = cuePhase('shadow'), fx = sceneDebug.effects;
  const fr: Frame = {
    ...blank(t), mode: 'lit', dots: r.dots, out: r.frame, shake, view: sceneDebug.view,
    vignette: 0.3 + low * 0.45 + (motion ? Math.sin(now * 0.7) * 0.03 * low : 0), grain: fx && Q().grain ? 0.03 : 0, sweep: sw >= 0 ? sw * 1.6 - 0.3 : -1,
  };
  if (comp) comp.draw(fr, W, H);
  else if (flat) outFallback(flat, r.frame);
}
/** Without WebGL2: the sky as a gradient, the land lit flatly by it. */
function outFallback(c: CanvasRenderingContext2D, o: OutFrame): void {
  if (!osurf) return;
  const to = (x: number): number => Math.min(255, (1 - Math.exp(-x * 1.55)) * 255) | 0, rgb = (v: number[]): string => `rgb(${to(v[0])},${to(v[1])},${to(v[2])})`;
  const g = c.createLinearGradient(0, 0, 0, o.horizon); g.addColorStop(0, rgb(o.skyTop)); g.addColorStop(1, rgb(o.skyHor));
  c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.fillRect(0, 0, W, H);
  lit ??= document.createElement('canvas');
  if (lit.width !== W || lit.height !== H) { lit.width = W; lit.height = H; }
  const l = lit.getContext('2d')!, L = o.ambient.map((a, i) => (a + o.key[i] * 0.6) * 1.4);
  l.globalCompositeOperation = 'copy'; l.drawImage(osurf.c.canvas, 0, 0);
  l.globalCompositeOperation = 'multiply'; l.fillStyle = `rgb(${Math.min(255, L[0] * 255) | 0},${Math.min(255, L[1] * 255) | 0},${Math.min(255, L[2] * 255) | 0})`; l.fillRect(0, 0, W, H);
  l.globalCompositeOperation = 'destination-in'; l.drawImage(osurf.c.canvas, 0, 0);
  c.drawImage(lit, 0, 0);
}

const blank = (t: number): Frame => ({ mode: 'flat', time: t, ambient: [1, 1, 1], lights: [], floorY: 0, window: null, fire: null, dots: [], vignette: 0, grain: 0, sweep: -1, hover: null, shake: [0, 0], view: 0, shimmer: 0, sky: [0, 0, 0], haze: 0 });
/** What shows through a gap in the walls: the sky's own light, bright by day, all but black at night. */
function skyColour(day: number, wx: string, flash: number): [number, number, number] {
  const dull = ['rain', 'downpour', 'storm', 'fog', 'mist', 'snow', 'blizzard', 'drizzle'].includes(wx) ? 0.6 : 1;
  const d = Math.max(0, day) * dull, f = flash * 0.8;
  return [0.02 + 0.62 * d + f, 0.025 + 0.68 * d + f, 0.04 + 0.74 * d + f * 1.1];
}

/** Without WebGL2: the same painted room and the same lights, as plain pools of light. Flatter, but honest. */
function fallback(c: CanvasRenderingContext2D, f: Frame, col: CanvasImageSource): void {
  const [wx, wy, ww, wh] = f.window ?? [0, 0, 0, 0];
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  c.fillStyle = `rgb(${f.sky.map((x) => Math.min(255, (1 - Math.exp(-x * 1.55)) * 255) | 0).join(',')})`; c.fillRect(wx, wy, ww, wh);
  c.drawImage(col, 0, 0);
  // a light map, multiplied over the room
  const lm = document.createElement('canvas'); lm.width = W >> 2; lm.height = H >> 2;
  const l = lm.getContext('2d')!;
  const to8 = (x: number): number => Math.min(255, (1 - Math.exp(-x * 1.5)) * 255) | 0;
  l.fillStyle = `rgb(${to8(f.ambient[0])},${to8(f.ambient[1])},${to8(f.ambient[2])})`; l.fillRect(0, 0, lm.width, lm.height);
  l.globalCompositeOperation = 'lighter';
  for (const p of f.lights) {
    const x = p.x / 4, y = p.y / 4, r = p.radius * H / 4 * 2.6;
    const gr = l.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgb(${to8(p.r)},${to8(p.g)},${to8(p.b)})`); gr.addColorStop(0.3, `rgb(${to8(p.r * 0.4)},${to8(p.g * 0.4)},${to8(p.b * 0.4)})`); gr.addColorStop(1, 'rgb(0,0,0)');
    l.fillStyle = gr; l.fillRect(0, 0, lm.width, lm.height);
  }
  c.save();
  c.beginPath(); c.rect(0, 0, W, H); c.rect(wx, wy, ww, wh); c.clip('evenodd');
  c.globalCompositeOperation = 'multiply'; c.drawImage(lm, 0, 0, W, H);
  c.restore();
  if (f.fire && f.fire.hot > 0) {
    const b = f.fire, y = b.y - b.h * 0.25, r = b.h * (0.3 + 0.6 * b.k);
    const gr = c.createRadialGradient(b.x, y, 0, b.x, y, r), p = b.pal[1];
    gr.addColorStop(0, `rgba(${p[0] * 255 | 0},${p[1] * 255 | 0},${p[2] * 255 | 0},${0.25 + 0.6 * b.k})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'lighter'; c.fillStyle = gr; c.fillRect(b.x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'lighter';
  for (const d of f.dots) { c.fillStyle = `rgba(${d.r * 255 | 0},${d.g * 255 | 0},${d.b * 255 | 0},${d.a * 0.6})`; c.beginPath(); c.arc(d.x, d.y, d.size / 3, 0, 7); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}
