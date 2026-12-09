// The picture above the text: a layered Canvas 2D scene that follows the game state.
import { LOCATION, SCENES } from '../content/index';
import { on } from '../engine/bus';
import { hourOf, seasonOf } from '../engine/state';
import type { GameState, SceneKind, Weather } from '../engine/types';
import { ITEM } from '../content/items';
import { carriedLight, reach } from '../systems/inv';

type RGB = [number, number, number];
interface View {
  kind: SceneKind; inside: boolean; day: number; glow: number; wx: Weather; heat: number; color: string; banked: boolean;
  ups: Set<string>; people: number; placed: number; mind: number; snow: boolean; lamp: boolean; barred: boolean; ash: boolean; light: boolean; stoked: boolean; hour: number; wood: number; logs: number;
}
interface Cue { id: string; t0: number; dur: number; seed: number }

let cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D;
let W = 0, H = 0, motion = true, now = 0, last = 0, dt = 0.016;
let view: View | null = null;
let cues: Cue[] = [];
let flash = 0;
const embers: { x: number; y: number; vx: number; vy: number; life: number; s: number }[] = [];
let grain: HTMLCanvasElement | null = null;

const hash = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1): string => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const cl = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
const INSIDE: SceneKind[] = ['cabin', 'cellar', 'tunnel', 'mine', 'train'];

export function initScene(canvas: HTMLCanvasElement): void {
  cv = canvas;
  ctx = cv.getContext('2d')!;
  const fit = (): void => {
    const r = cv.getBoundingClientRect();
    const d = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(320, Math.round(r.width * d)); H = Math.max(120, Math.round(r.height * d));
    cv.width = W; cv.height = H;
  };
  fit();
  new ResizeObserver(fit).observe(cv);
  window.addEventListener('resize', fit);
  grain = document.createElement('canvas');
  grain.width = grain.height = 160;
  const g = grain.getContext('2d')!;
  const im = g.createImageData(160, 160);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 22; }
  g.putImageData(im, 0, 0);
  on((e) => { if (e.type === 'cue') sceneCue(e.id); });
  const loop = (ts: number): void => {
    requestAnimationFrame(loop);
    if (document.hidden || !view) return;
    if (!motion && ts - last < 400) return;
    dt = Math.min(0.05, Math.max(0.001, (ts - last) / 1000));
    last = ts; now = ts / 1000;
    try { draw(); } catch (err) { console.error(err); }
  };
  requestAnimationFrame(loop);
}
export const sceneMotion = (m: boolean): void => { motion = m; };
export function sceneCue(id: string): void {
  if (id === 'flash') { flash = 1; return; }
  const dur: Record<string, number> = { figure: 7, eyes: 5, stag: 8, knock: 1.4, moths: 10, shadow: 3, bluefire: 9, lightfar: 8, shake: 0.7 };
  cues.push({ id, t0: performance.now() / 1000, dur: dur[id] ?? 4, seed: Math.random() });
}

export function sceneUpdate(s: GameState): void {
  const sc = s.scene ? SCENES[s.scene] : null;
  let kind: SceneKind = s.where.at === 'cabin' ? 'cabin' : s.where.at === 'travel' ? 'forest' : LOCATION[s.where.loc]?.kind ?? 'forest';
  if (s.where.at === 'travel') {
    const l = LOCATION[s.where.to];
    const tags = l?.routes.find((r) => r.id === (s.where as { route: string }).route)?.tags ?? [];
    kind = tags.includes('rail') ? 'rail' : tags.includes('water') ? 'water' : tags.includes('deep') || s.where.leg >= 2 ? 'deepforest' : 'forest';
  }
  if (sc?.kind) kind = sc.kind;
  const hr = hourOf(s);
  let day = hr < 5 ? 0 : hr < 7.5 ? (hr - 5) / 2.5 : hr < 16.5 ? 1 : hr < 19.5 ? 1 - (hr - 16.5) / 3 : 0;
  const dim: Partial<Record<Weather, number>> = { overcast: 0.8, drizzle: 0.72, rain: 0.62, downpour: 0.5, storm: 0.42, mist: 0.8, fog: 0.7, snow: 0.8, blizzard: 0.55, gale: 0.8, still: 0.75 };
  day = 0.05 + 0.95 * day * (dim[s.weather] ?? 1);
  const heat = s.where.at === 'cabin' ? s.fire.heat : 0;
  const color = s.where.at === 'cabin' && s.fire.color !== 'none' && s.t < s.fire.colorUntil ? s.fire.color : 'none';
  const se = seasonOf(s);
  view = {
    kind, inside: INSIDE.includes(kind), day, wx: s.weather, heat, color, banked: s.fire.banked, hour: hr,
    glow: cl(Math.abs(hr - 6.2) < 1.3 ? 1 - Math.abs(hr - 6.2) / 1.3 : Math.abs(hr - 18) < 1.5 ? 1 - Math.abs(hr - 18) / 1.5 : 0),
    ups: new Set(s.cabin.upgrades), people: Object.values(s.npcs).filter((n) => n.status === 'home').length + (s.talk && s.where.at === 'cabin' && s.npcs[s.talk]?.status !== 'home' ? 1 : 0),
    placed: s.cabin.placed.length, mind: s.stats.mind, snow: se === 'firstsnow' || se === 'winter' || s.weather === 'snow' || s.weather === 'blizzard',
    lamp: s.cabin.windowLamp, barred: s.cabin.barred, ash: s.cabin.ashLine, light: !!carriedLight(s), stoked: !!s.flags['stoked'],
    wood: s.where.at === 'cabin' ? reach(s).reduce((n, x) => n + (ITEM[x.id]?.fuel ? x.n : 0), 0) : 0, logs: s.where.at === 'cabin' ? s.fire.fuel.length : 0,
  };
  const g = s.where.at === 'cabin' ? cl(heat / 70) : cl(view.day * 0.35 + (view.light ? 0.25 : 0));
  document.documentElement.style.setProperty('--glow', g.toFixed(2));
}

// ------------------------------------------------------------------ drawing
interface R { x: number; y: number; w: number; h: number }
const cueT = (id: string): Cue | undefined => cues.find((c) => c.id === id);
const env = (c: Cue): number => { const p = (now - c.t0) / c.dur; return cl(Math.min(p * 5, (1 - p) * 4)); };

function draw(): void {
  const v = view!;
  cues = cues.filter((c) => now - c.t0 < c.dur);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sh = cueT('shake') ?? cueT('knock');
  if (sh && motion) {
    const p = (now - sh.t0) / sh.dur;
    const k = sh.id === 'knock' ? (Math.sin(p * Math.PI * 6) > 0.6 ? 3 : 0) : 6 * (1 - p);
    ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
  }
  const full: R = { x: 0, y: 0, w: W, h: H };
  if (v.kind === 'cabin') cabin(v);
  else if (v.kind === 'cellar' || v.kind === 'tunnel' || v.kind === 'mine' || v.kind === 'train') under(v);
  else outside(v, full, v.kind);

  // carried light out of doors
  if (v.kind !== 'cabin' && v.light && v.day < 0.5) {
    const f = 0.9 + 0.1 * Math.sin(now * 9) * Math.sin(now * 3.3);
    const g = ctx.createRadialGradient(W * 0.5, H * 1.02, 0, W * 0.5, H * 1.02, H * 0.9 * f);
    g.addColorStop(0, `rgba(230,150,70,${0.3 * (1 - v.day)})`); g.addColorStop(1, 'rgba(230,150,70,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  }
  const sd = cueT('shadow');
  if (sd) {
    const p = (now - sd.t0) / sd.dur, x = (p * 1.6 - 0.3) * W;
    const g = ctx.createLinearGradient(x - W * 0.25, 0, x + W * 0.25, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // vignette, mind, grain
  const low = cl((45 - v.mind) / 45);
  const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * (0.35 - low * 0.12 + (motion ? Math.sin(now * 0.7) * 0.02 * low : 0)), W / 2, H * 0.55, W * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${(v.kind === 'cabin' ? 0.6 : 0.74) + low * 0.24})`);
  ctx.fillStyle = vg; ctx.fillRect(-10, -10, W + 20, H + 20);
  if (grain) {
    // a quiet grain: faint, and shifting a few times a second instead of every frame
    const gt = motion ? Math.floor(now * 7) : 0, ox = (hash(gt) * 160) | 0, oy = (hash(gt + 0.5) * 160) | 0;
    ctx.globalAlpha = 0.32;
    for (let x = -ox; x < W; x += 160) for (let y = -oy; y < H; y += 160) ctx.drawImage(grain, x, y);
    ctx.globalAlpha = 1;
  }
  if (flash > 0.01) { ctx.fillStyle = `rgba(215,225,235,${flash * 0.7})`; ctx.fillRect(0, 0, W, H); flash *= Math.pow(0.8, dt * 30); }
}

function fir(x: number, base: number, hgt: number, wid: number): void {
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const y0 = base - hgt * 0.18 * k, tw = wid * (1 - k * 0.19);
    ctx.moveTo(x - tw, y0); ctx.lineTo(x, y0 - hgt * 0.4); ctx.lineTo(x + tw, y0);
  }
  ctx.fill();
}

function outside(v: View, r: R, kind: SceneKind): void {
  ctx.save();
  ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
  ctx.translate(r.x, r.y);
  const w = r.w, h = r.h, d = v.day;
  const heavy = ['rain', 'downpour', 'storm', 'fog', 'blizzard', 'overcast', 'drizzle', 'snow'].includes(v.wx);
  let top = mix([4, 7, 9], [58, 72, 76], d), bot = mix([10, 15, 17], [112, 122, 116], d);
  if (v.wx === 'still') { top = mix(top, [60, 62, 50], 0.35 * d + 0.1); bot = mix(bot, [96, 92, 64], 0.4 * d + 0.1); }
  if (!heavy) bot = mix(bot, [150, 92, 50], v.glow * 0.55);
  if (kind === 'void') { top = [3, 3, 4]; bot = [14, 12, 16]; }
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.8);
  sky.addColorStop(0, css(top)); sky.addColorStop(1, css(bot));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  if (storming(v) && motion && Math.random() < 0.18 * dt) { flash = 1; }

  // stars and moon
  if (d < 0.3 && (v.wx === 'clear' || v.wx === 'frost' || v.wx === 'still' || kind === 'void')) {
    for (let i = 0; i < 70; i++) {
      const tw = 0.5 + 0.5 * Math.sin(now * (0.5 + hash(i) * 2) + i);
      ctx.fillStyle = `rgba(210,215,225,${(0.25 + 0.5 * hash(i + 9)) * (1 - d / 0.3) * (kind === 'void' ? 1 : 0.55 + 0.45 * tw)})`;
      ctx.fillRect(hash(i * 3) * w, hash(i * 7) * h * 0.55, 1.4, 1.4);
    }
    if (kind !== 'void') { ctx.fillStyle = `rgba(200,205,200,${0.5 * (1 - d / 0.3)})`; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.2, h * 0.035, 0, 7); ctx.fill(); }
  }
  const horizon = h * 0.72;
  const far = mix(bot, [10, 16, 14], 0.5), mid = mix(bot, [7, 12, 10], 0.78), near = mix(bot, [3, 6, 5], 0.94);
  if (kind !== 'void') {
    // ridge
    ctx.fillStyle = css(mix(bot, [14, 22, 20], 0.32));
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 60) { const u = x / w; ctx.lineTo(x, horizon - h * (0.2 + 0.1 * Math.sin(u * 5.1 + 1) + 0.05 * Math.sin(u * 13.7) + 0.02 * Math.sin(u * 41))); }
    ctx.lineTo(w, h); ctx.fill();
    const lf = cueT('lightfar');
    if (lf) {
      const a = env(lf) * (Math.sin(now * 2.2) > -0.3 ? 1 : 0.15), x = w * (0.2 + lf.seed * 0.6), y = horizon - h * 0.2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, h * 0.08); g.addColorStop(0, `rgba(240,180,90,${a})`); g.addColorStop(1, 'rgba(240,180,90,0)');
      ctx.fillStyle = g; ctx.fillRect(x - h * 0.1, y - h * 0.1, h * 0.2, h * 0.2);
    }
    const dense = kind === 'deepforest' ? 1.7 : kind === 'forest' || kind === 'shrine' || kind === 'grave' ? 1.2 : kind === 'clearing' ? 0.9 : 0.6;
    const layer = (n: number, col: RGB, yb: number, hh: number, seed: number, sway: number): void => {
      ctx.fillStyle = css(col);
      for (let i = 0; i < n; i++) {
        const x = ((i + hash(i + seed)) / n) * w * 1.1 - w * 0.05 + (motion ? Math.sin(now * 0.6 + i) * sway * windy(v) : 0);
        const th = hh * (0.6 + 0.7 * hash(i * 2.3 + seed));
        fir(x, yb + hash(i + seed * 3) * h * 0.04, th, th * 0.2);
      }
    };
    layer(Math.round(34 * dense), far, horizon, h * 0.3, 11, 0.4);
    figures(v, w, h, horizon);
    layer(Math.round(22 * dense), mid, horizon + h * 0.06, h * 0.46, 37, 0.9);
    // ground
    const gcol = v.snow ? mix([40, 46, 50], [150, 158, 162], d) : mix([5, 8, 7], [26, 32, 26], d);
    const gg = ctx.createLinearGradient(0, horizon, 0, h); gg.addColorStop(0, css(mix(gcol, mid, 0.5))); gg.addColorStop(1, css(mix(gcol, [0, 0, 0], 0.45)));
    ctx.fillStyle = gg; ctx.fillRect(0, horizon + h * 0.04, w, h);
    piece(v, kind, w, h, horizon, near, bot);
    if (kind === 'deepforest' || kind === 'forest') {
      ctx.fillStyle = css(near);
      const n = kind === 'deepforest' ? 9 : 4;
      for (let i = 0; i < n; i++) { const x = hash(i + 71) * w, tw = w * (0.012 + 0.02 * hash(i + 5)); ctx.fillRect(x, 0, tw, h); fir(x + tw / 2, h * 0.5, h * 0.9, w * 0.07); }
    }
  } else {
    ctx.strokeStyle = 'rgba(120,110,140,0.18)'; ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(w / 2, h * 0.62, w * 0.05 * (i + 1) * (1 + 0.03 * Math.sin(now * 0.4 + i)), h * 0.03 * (i + 1), 0, 0, 7); ctx.stroke(); }
  }
  // fog
  const fog = v.wx === 'fog' ? 0.5 : v.wx === 'mist' ? 0.28 : v.wx === 'still' ? 0.12 : kind === 'deepforest' ? 0.1 : 0.04;
  for (let i = 0; i < 5; i++) {
    const y = horizon - h * 0.12 + i * h * 0.09, x = ((now * (4 + i * 2) * (motion ? 1 : 0) + i * 300) % (w * 2)) - w * 0.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w * 0.6);
    const fc = mix(bot, [150, 156, 150], 0.4);
    g.addColorStop(0, css(fc, fog)); g.addColorStop(1, css(fc, 0));
    ctx.fillStyle = g; ctx.save(); ctx.scale(1, 0.35); ctx.fillRect(0, (y - h * 0.5) / 0.35, w, h / 0.35); ctx.restore();
  }
  if (v.wx === 'fog') { ctx.fillStyle = css(mix(bot, [140, 146, 140], 0.4), 0.3); ctx.fillRect(0, 0, w, h); }
  weather(v, w, h);
  ctx.restore();
}

const storming = (v: View): boolean => v.wx === 'storm';
const windy = (v: View): number => (v.wx === 'gale' || v.wx === 'blizzard' ? 4 : v.wx === 'wind' || v.wx === 'storm' ? 2.4 : v.wx === 'still' ? 0 : 1);

function weather(v: View, w: number, h: number): void {
  const rain = v.wx === 'drizzle' ? 40 : v.wx === 'rain' ? 110 : v.wx === 'downpour' || v.wx === 'storm' ? 220 : 0;
  if (rain) {
    ctx.strokeStyle = `rgba(170,185,195,${0.16 + v.day * 0.1})`; ctx.lineWidth = Math.max(1, h / 300);
    ctx.beginPath();
    const slant = windy(v) * 0.08, sp = v.wx === 'drizzle' ? 0.9 : 1.7;
    for (let i = 0; i < rain; i++) {
      const y = ((hash(i) + (motion ? now * sp * (0.8 + hash(i + 3) * 0.5) : 0)) % 1) * h * 1.15 - h * 0.1;
      const x = ((hash(i * 5.3) + y / h * slant) % 1) * w, len = h * (0.04 + 0.05 * hash(i + 8));
      ctx.moveTo(x, y); ctx.lineTo(x + len * slant, y + len);
    }
    ctx.stroke();
  }
  const snow = v.wx === 'snow' ? 120 : v.wx === 'blizzard' ? 320 : v.wx === 'frost' ? 14 : 0;
  if (snow) {
    ctx.fillStyle = `rgba(215,222,228,${0.5 + v.day * 0.3})`;
    const drift = v.wx === 'blizzard' ? 0.9 : 0.12;
    for (let i = 0; i < snow; i++) {
      const tt = motion ? now : 0;
      const y = ((hash(i) + tt * (0.07 + 0.08 * hash(i + 4))) % 1) * h;
      const x = (((hash(i * 3.1) + tt * drift * (0.5 + hash(i + 2)) + 0.02 * Math.sin(tt + i)) % 1) + 1) % 1 * w;
      const sz = 1 + hash(i + 12) * 2.2;
      ctx.fillRect(x, y, sz, sz);
    }
  }
}

function figures(v: View, w: number, h: number, horizon: number): void {
  const f = cueT('figure');
  if (f) {
    const a = env(f) * 0.9, x = w * (0.25 + f.seed * 0.5), fh = h * 0.3;
    ctx.fillStyle = `rgba(2,3,3,${a})`;
    ctx.beginPath(); ctx.ellipse(x, horizon - fh, fh * 0.055, fh * 0.075, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - fh * 0.09, horizon - fh * 0.9); ctx.lineTo(x + fh * 0.09, horizon - fh * 0.9); ctx.lineTo(x + fh * 0.06, horizon + h * 0.05); ctx.lineTo(x - fh * 0.06, horizon + h * 0.05); ctx.fill();
  }
  const e = cueT('eyes');
  if (e) {
    const a = env(e) * (Math.sin(now * 1.3 + e.seed * 9) > -0.85 ? 1 : 0), x = w * (0.15 + e.seed * 0.7), y = horizon - h * 0.05;
    ctx.fillStyle = `rgba(214,222,190,${a * 0.9})`;
    ctx.beginPath(); ctx.arc(x, y, h * 0.006, 0, 7); ctx.arc(x + h * 0.03, y, h * 0.006, 0, 7); ctx.fill();
  }
  const s = cueT('stag');
  if (s) {
    const a = env(s) * 0.62, x = w * (0.3 + s.seed * 0.4), u = h * 0.012, y = horizon + h * 0.03;
    ctx.fillStyle = `rgba(206,208,196,${a})`; ctx.strokeStyle = `rgba(206,208,196,${a})`; ctx.lineWidth = u * 0.5;
    ctx.beginPath(); ctx.ellipse(x, y - u * 9, u * 5, u * 2.4, 0, 0, 7); ctx.fill();
    for (const lx of [-4, -2.6, 2.8, 4]) ctx.fillRect(x + lx * u, y - u * 8, u * 0.7, u * 8);
    ctx.beginPath(); ctx.moveTo(x + u * 3.5, y - u * 10); ctx.lineTo(x + u * 6, y - u * 15); ctx.lineTo(x + u * 7.4, y - u * 14); ctx.lineTo(x + u * 5, y - u * 8.6); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + u * 7.2, y - u * 15, u * 1.5, u * 0.9, 0.3, 0, 7); ctx.fill();
    ctx.beginPath();
    for (const dx of [-1, 1]) { ctx.moveTo(x + u * 6.6, y - u * 15.6); ctx.lineTo(x + u * (6.6 + dx * 2.2), y - u * 20); ctx.moveTo(x + u * (6.6 + dx * 1.1), y - u * 17.8); ctx.lineTo(x + u * (6.6 + dx * 2.8), y - u * 18.4); ctx.moveTo(x + u * (6.6 + dx * 1.7), y - u * 19); ctx.lineTo(x + u * (6.6 + dx * 1.2), y - u * 21.5); }
    ctx.stroke();
  }
}

/** The thing that makes this place this place, as a silhouette on the ground line. */
function piece(v: View, kind: SceneKind, w: number, h: number, hz: number, col: RGB, sky: RGB): void {
  const g = hz + h * 0.07, u = h * 0.01;
  ctx.fillStyle = css(col); ctx.strokeStyle = css(col); ctx.lineWidth = u * 0.8;
  const box = (x: number, y: number, bw: number, bh: number): void => { ctx.fillRect(x, y - bh, bw, bh); };
  const roof = (x: number, y: number, bw: number, rh: number, over = u * 2): void => { ctx.beginPath(); ctx.moveTo(x - over, y); ctx.lineTo(x + bw / 2, y - rh); ctx.lineTo(x + bw + over, y); ctx.fill(); };
  const house = (x: number, bw: number, bh: number, rh: number): void => { box(x, g, bw, bh); roof(x, g - bh, bw, rh); };
  const glowAt = (x: number, y: number, rad: number, c: string, a: number): void => { const gr = ctx.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = gr; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); ctx.fillStyle = css(col); };
  const tracks = (): void => {
    ctx.strokeStyle = css(mix(col, sky, 0.25)); ctx.lineWidth = u * 0.7;
    ctx.beginPath(); ctx.moveTo(w * 0.46, hz + h * 0.05); ctx.lineTo(w * 0.2, h); ctx.moveTo(w * 0.5, hz + h * 0.05); ctx.lineTo(w * 0.62, h); ctx.stroke();
    for (let i = 0; i < 9; i++) { const p = (i / 9) ** 1.8, y = hz + h * 0.05 + p * (h - hz), xl = w * 0.46 - p * w * 0.26, xr = w * 0.5 + p * w * 0.12; ctx.lineWidth = u * (0.4 + p * 1.6); ctx.beginPath(); ctx.moveTo(xl - u * 2, y); ctx.lineTo(xr + u * 2, y); ctx.stroke(); }
    ctx.strokeStyle = css(col);
  };
  switch (kind) {
    case 'clearing': {
      house(w * 0.68, w * 0.13, u * 9, u * 6);
      ctx.fillRect(w * 0.3, g - u * 2.4, u * 4, u * 2.4);
      for (let i = 0; i < 6; i++) ctx.fillRect(w * 0.71 + i * u * 2.6, g - u * 3 - (i % 2) * u, u * 2.2, u * 3 + (i % 2) * u);
      break;
    }
    case 'village': {
      for (let i = 0; i < 8; i++) house(w * (0.06 + i * 0.115) + hash(i) * u * 4, w * (0.06 + 0.03 * hash(i + 4)), u * (8 + 5 * hash(i + 2)), u * (5 + 4 * hash(i + 7)));
      box(w * 0.52, g, u * 6, u * 30); roof(w * 0.52, g - u * 30, u * 6, u * 16, 0);
      ctx.fillRect(w * 0.52 + u * 2.7, g - u * 52, u * 0.6, u * 7); ctx.fillRect(w * 0.52 + u * 1.5, g - u * 50, u * 3, u * 0.6);
      break;
    }
    case 'tower': {
      const x = w * 0.6, tw = u * 9, th = u * 54;
      ctx.lineWidth = u * 0.9; ctx.beginPath();
      ctx.moveTo(x - tw, g); ctx.lineTo(x - tw * 0.5, g - th); ctx.moveTo(x + tw, g); ctx.lineTo(x + tw * 0.5, g - th);
      for (let i = 0; i < 5; i++) { const a = i / 5, b2 = (i + 1) / 5; const xa = tw * (1 - a * 0.5), xb = tw * (1 - b2 * 0.5); ctx.moveTo(x - xa, g - th * a); ctx.lineTo(x + xb, g - th * b2); ctx.moveTo(x + xa, g - th * a); ctx.lineTo(x - xb, g - th * b2); }
      ctx.stroke();
      box(x - tw * 0.85, g - th, tw * 1.7, u * 9); roof(x - tw * 0.85, g - th - u * 9, tw * 1.7, u * 4);
      break;
    }
    case 'rail': {
      tracks();
      ctx.fillRect(w * 0.66, g - u * 30, u * 0.9, u * 30); ctx.fillRect(w * 0.66 - u * 1.2, g - u * 33, u * 3.3, u * 6);
      glowAt(w * 0.66 + u * 0.45, g - u * 30, u * 9, '70,190,120', 0.55 + 0.1 * Math.sin(now * 3));
      house(w * 0.74, w * 0.1, u * 9, u * 4); box(w * 0.1, g, w * 0.3, u * 1.5);
      break;
    }
    case 'water': {
      const wy = hz + h * 0.1;
      const wg = ctx.createLinearGradient(0, wy, 0, h); wg.addColorStop(0, css(mix(sky, col, 0.55))); wg.addColorStop(1, css(mix(sky, col, 0.92)));
      ctx.fillStyle = wg; ctx.fillRect(0, wy, w, h - wy);
      ctx.strokeStyle = css(mix(sky, [200, 205, 200], 0.2), 0.3); ctx.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const y = wy + hash(i) * (h - wy), x = ((hash(i + 3) * w + (motion ? now * 14 * (0.4 + hash(i + 1)) : 0)) % (w * 1.2)) - w * 0.1, len = w * (0.02 + 0.06 * hash(i + 6)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke(); }
      ctx.fillStyle = css(col); ctx.fillRect(w * 0.18, wy - u * 3, w * 0.42, u * 4);
      for (let i = 0; i < 7; i++) ctx.fillRect(w * 0.18 + i * w * 0.07, wy - u * 8, u * 1.2, u * 9);
      break;
    }
    case 'shrine': {
      const x = w * 0.56;
      ctx.fillRect(x - u * 0.9, g - u * 26, u * 1.8, u * 26); ctx.fillRect(x - u * 6, g - u * 20, u * 12, u * 1.6);
      roof(x - u * 7, g - u * 25, u * 14, u * 5, u);
      for (let i = 0; i < 5; i++) ctx.fillRect(x - u * 14 + i * u * 7 + hash(i) * u * 2, g - u * 2, u * 3, u * 2);
      if (v.day < 0.6) glowAt(x, g - u * 14, u * 10, '220,150,70', 0.25 + 0.08 * Math.sin(now * 5));
      break;
    }
    case 'station': {
      box(w * 0.42, g, w * 0.3, u * 12); box(w * 0.5, g - u * 12, w * 0.1, u * 6);
      ctx.fillRect(w * 0.67, g - u * 60, u * 0.8, u * 60);
      ctx.lineWidth = u * 0.4; ctx.beginPath(); ctx.moveTo(w * 0.67, g - u * 58); ctx.lineTo(w * 0.6, g); ctx.moveTo(w * 0.67, g - u * 58); ctx.lineTo(w * 0.75, g); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(w * 0.47, g - u * 21, u * 6, u * 6, -0.5, Math.PI * 0.1, Math.PI * 1.1); ctx.fill(); ctx.fillRect(w * 0.47 - u * 0.4, g - u * 19, u * 0.8, u * 7);
      glowAt(w * 0.67 + u * 0.4, g - u * 60, u * 7, '200,50,40', Math.sin(now * 1.6) > 0.2 ? 0.7 : 0.1);
      break;
    }
    case 'grave': {
      for (let i = 0; i < 12; i++) {
        const x = w * (0.12 + i * 0.066) + hash(i + 2) * u * 5, ch = u * (7 + 6 * hash(i)), tilt = (hash(i + 5) - 0.5) * 0.35, y = g + hash(i + 9) * u * 8;
        ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.fillRect(-u * 0.5, -ch, u, ch); ctx.fillRect(-u * 2.2, -ch * 0.75, u * 4.4, u * 0.9); ctx.restore();
      }
      box(w * 0.78, g, u * 12, u * 13); roof(w * 0.78, g - u * 13, u * 12, u * 7);
      break;
    }
    case 'farm': {
      house(w * 0.2, w * 0.16, u * 13, u * 10); house(w * 0.56, w * 0.1, u * 9, u * 6);
      for (let i = 0; i < 16; i++) ctx.fillRect(w * 0.36 + i * u * 2.6, g - u * 4, u * 0.6, u * 4);
      ctx.fillRect(w * 0.36, g - u * 3, u * 42, u * 0.5);
      ctx.fillRect(w * 0.8, g - u * 12, u * 1.2, u * 12); ctx.beginPath(); ctx.moveTo(w * 0.8 - u * 8, g - u * 15); ctx.lineTo(w * 0.8 + u * 10, g - u * 9); ctx.stroke();
      break;
    }
    case 'sawmill': {
      box(w * 0.22, g, w * 0.36, u * 11); roof(w * 0.22, g - u * 11, w * 0.36, u * 7);
      ctx.fillRect(w * 0.52, g - u * 36, u * 3, u * 36);
      for (let r2 = 0; r2 < 3; r2++) for (let i = 0; i < 6 - r2; i++) { ctx.beginPath(); ctx.arc(w * 0.66 + i * u * 3.4 + r2 * u * 1.7, g - u * 1.6 - r2 * u * 3, u * 1.7, 0, 7); ctx.fill(); }
      break;
    }
    default: break;
  }
}

// --------------------------------------------------------------------- inside
/** Smooth 1-D noise: no cusps, so anything driven by it moves without jerks. */
const vn = (x: number): number => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return hash(i) * (1 - s) + hash(i + 1) * s; };
const PAL: Record<string, [string, string, string]> = { none: ['255,96,24', '255,160,50', '255,225,150'], blue: ['40,90,255', '90,160,255', '210,230,255'], green: ['40,170,80', '120,220,120', '220,255,210'], white: ['190,190,200', '225,225,235', '255,255,255'] };
const FIRELIGHT: Record<string, RGB> = { none: [1, 0.78, 0.55], blue: [0.45, 0.62, 1], green: [0.5, 1, 0.58], white: [0.92, 0.92, 1] };

interface Geo { u: number; ux: number; floor: number; top: number; wr: R; door: R; hx: number; hw: number; hh: number; ow: number; oh: number; ob: number }
function geo(): Geo {
  const u = H * 0.01, ux = W / 150, floor = H * 0.78;
  const hw = ux * 38, hh = u * 45;
  return {
    u, ux, floor, top: u * 5, wr: { x: ux * 10, y: u * 19, w: ux * 22, h: u * 31 }, door: { x: ux * 43, y: floor - u * 49, w: ux * 16, h: u * 49 },
    hx: ux * 116, hw, hh, ow: hw * 0.62, oh: hh * 0.62, ob: floor - u * 1.5,
  };
}
/** The mouth of the fireplace. The fire is clipped to this, so a big fire fills the firebox and no more. */
function openingPath(g: Geo, grow = 0): void {
  const w = g.ow / 2 + grow, oh = g.oh + grow, { hx, ob } = g;
  ctx.beginPath(); ctx.moveTo(hx - w, ob); ctx.lineTo(hx - w, ob - oh * 0.66); ctx.quadraticCurveTo(hx, ob - oh * 1.3, hx + w, ob - oh * 0.66); ctx.lineTo(hx + w, ob); ctx.closePath();
}

function fire(v: View, g: Geo, flick: number): void {
  const heat = v.heat;
  if (heat <= 0 && !v.logs) return;
  const { hx, ob, ow, oh, u } = g;
  const [c0, c1, c2] = PAL[cueT('bluefire') ? 'blue' : v.color] ?? PAL.none;
  const k = heat < 13 ? 0 : cl((heat - 8) / 72, 0.1, 1) * (v.banked ? 0.4 : 1);
  const hot = cl(heat / 14) * (v.banked ? 0.5 : 1);
  const t = motion ? now : 0;
  const base = ob - u * 3.4, th = u * 2.7;
  ctx.save();
  openingPath(g); ctx.clip();

  // the back of the firebox, lit from below
  if (heat > 0) {
    const r = oh * (0.55 + 0.75 * k);
    const gb = ctx.createRadialGradient(hx, base, 0, hx, base, r);
    gb.addColorStop(0, `rgba(${c0},${(0.22 + 0.42 * k) * hot * flick})`); gb.addColorStop(0.55, `rgba(${c0},${(0.08 + 0.16 * k) * hot})`); gb.addColorStop(1, `rgba(${c0},0)`);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gb; ctx.fillRect(hx - ow, ob - oh * 1.4, ow * 2, oh * 1.5);
    // bed of embers
    for (let i = 0; i < 16; i++) {
      const a = (0.25 + 0.45 * vn(t * (0.5 + hash(i) * 0.9) + i * 5.3)) * hot;
      ctx.fillStyle = `rgba(${i % 3 ? c0 : c1},${a})`;
      ctx.beginPath(); ctx.ellipse(hx + (hash(i + 1) - 0.5) * ow * 0.74, ob - u * (0.5 + hash(i + 3) * 1.3), u * (0.7 + hash(i + 7) * 0.9), u * 0.42, 0, 0, 7); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  const log = (cx: number, cy: number, len: number, rot: number, seed: number): void => {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.fillStyle = '#150e0a'; ctx.beginPath(); ctx.roundRect(-len / 2, -th / 2, len, th, th * 0.45); ctx.fill();
    ctx.fillStyle = '#33241a'; ctx.beginPath(); ctx.ellipse(len / 2 - th * 0.22, 0, th * 0.26, th * 0.44, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(70,52,38,0.7)'; ctx.lineWidth = Math.max(1, u * 0.18);
    ctx.beginPath(); ctx.moveTo(-len * 0.4, -th * 0.2); ctx.lineTo(len * 0.3, -th * 0.24); ctx.stroke();
    if (heat > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(${c0},${0.5 * hot})`; ctx.beginPath(); ctx.roundRect(-len / 2 + th * 0.3, th * 0.22, len - th * 0.7, th * 0.26, th * 0.12); ctx.fill();
      ctx.lineWidth = Math.max(1, th * 0.11);
      for (let j = 0; j < 6; j++) {
        const x0 = -len * 0.43 + j * len * 0.15, a = hot * (0.2 + 0.7 * vn(t * 0.8 + seed + j * 3.1));
        ctx.strokeStyle = `rgba(${c1},${a})`;
        ctx.beginPath(); ctx.moveTo(x0, th * 0.42); ctx.lineTo(x0 + len * 0.05, th * (0.05 + 0.2 * hash(seed + j))); ctx.lineTo(x0 + len * 0.1, th * 0.3); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  };
  const logs = Math.min(3, v.logs);
  if (logs >= 1) log(hx - ow * 0.03, base - th * 0.5, ow * 0.74, -0.03, 11);

  // flames
  const y0 = base - th * 0.55, maxH = (y0 - (ob - oh)) * 0.94;
  if (k > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const rise = maxH * (0.3 + 0.7 * k), span = ow * (0.42 + 0.4 * k);
    const layers: [string, number, number][] = [[c0, 1, 0.24], [c1, 0.66, 0.22], [c2, 0.34, 0.24]];
    const grads = layers.map(([c, , a]) => { const gr = ctx.createLinearGradient(0, y0, 0, y0 - rise * 1.05); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(0.6, `rgba(${c},${a * 0.8})`); gr.addColorStop(1, `rgba(${c},${a * 0.18})`); return gr; });
    const n = 8 + Math.round(k * 7);
    for (let i = 0; i < n; i++) {
      const p = n > 1 ? i / (n - 1) : 0.5, mid = 1 - Math.abs(p - 0.5) * 2;
      const bx = hx + (p - 0.5) * span + (hash(i + 31) - 0.5) * u * 0.8;
      const bw = u * (1.5 + 1.4 * hash(i + 2) + 1.2 * k);
      const hgt = rise * (0.42 + 0.58 * Math.sqrt(mid)) * (0.55 + 0.33 * vn(t * 1.9 + i * 7.3) + 0.12 * vn(t * 4.6 + i * 3.1));
      const lean = (vn(t * 1.4 + i * 11.7) - 0.5) * bw * 2.6, sway = (vn(t * 2.3 + i * 5.9) - 0.5) * bw * 1.5;
      layers.forEach(([, s], li) => {
        const w = bw * s, fh = hgt * (0.45 + 0.55 * s), tx = bx + lean * s, ty = y0 - fh;
        ctx.fillStyle = grads[li];
        ctx.beginPath(); ctx.moveTo(bx - w, y0 + u);
        ctx.bezierCurveTo(bx - w * 1.3 + sway * s, y0 - fh * 0.42, tx - w * 0.3 - sway * 0.4 * s, y0 - fh * 0.78, tx, ty);
        ctx.bezierCurveTo(tx + w * 0.3 - sway * 0.4 * s, y0 - fh * 0.78, bx + w * 1.3 + sway * s, y0 - fh * 0.42, bx + w, y0 + u);
        ctx.fill();
      });
    }
    // licks that tear loose and rise
    if (motion) for (let j = 0; j < 5; j++) {
      const sp = 0.55 + hash(j + 60) * 0.5, ph = t * sp + hash(j + 20), cyc = Math.floor(ph), p = ph - cyc;
      if (hash(cyc * 3.7 + j) > 0.25 + 0.6 * k) continue;
      const x = hx + (hash(cyc + j * 17) - 0.5) * span * 0.8 + Math.sin(p * 5 + j) * u * 0.8, y = y0 - rise * (0.45 + 0.6 * p), s = u * (1.5 + k) * (1 - p * 0.75), a = (1 - p) * Math.min(1, p * 6) * 0.5;
      ctx.fillStyle = `rgba(${c1},${a})`;
      ctx.beginPath(); ctx.moveTo(x - s * 0.5, y); ctx.quadraticCurveTo(x - s * 0.6, y - s, x + Math.sin(p * 9 + j) * s * 0.3, y - s * 2.2); ctx.quadraticCurveTo(x + s * 0.6, y - s, x + s * 0.5, y); ctx.quadraticCurveTo(x, y + s * 0.5, x - s * 0.5, y); ctx.fill();
    }
    // white heart of the fire
    const core = ctx.createRadialGradient(hx, y0 - rise * 0.12, 0, hx, y0 - rise * 0.12, span * 0.55);
    core.addColorStop(0, `rgba(${c2},${0.16 * k * flick})`); core.addColorStop(1, `rgba(${c2},0)`);
    ctx.fillStyle = core; ctx.fillRect(hx - span, y0 - rise, span * 2, rise + u * 3);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (logs >= 2) log(hx + ow * 0.07, base - th * 0.15, ow * 0.6, 0.07, 23);
  if (logs >= 3) log(hx - ow * 0.1, base - th * 1.15, ow * 0.5, -0.12, 37);
  if (v.banked && heat > 0) { ctx.fillStyle = 'rgba(120,114,106,0.5)'; ctx.beginPath(); ctx.ellipse(hx, base, ow * 0.4, th * 1.1, 0, 0, 7); ctx.fill(); }

  // smoke drawn up the flue
  if (k > 0 && motion) for (let j = 0; j < 5; j++) {
    const ph = t * 0.14 * (1 + hash(j + 80)) + hash(j + 85), p = ph - Math.floor(ph);
    const x = hx + (vn(t * 0.35 + j * 9.1) - 0.5) * ow * 0.5, y = y0 - maxH * (0.35 + 0.75 * p);
    ctx.fillStyle = `rgba(150,140,130,${0.07 * Math.sin(p * Math.PI) * (0.4 + k)})`;
    ctx.beginPath(); ctx.ellipse(x, y, u * (2 + 4 * p), u * (1.6 + 3 * p), 0, 0, 7); ctx.fill();
  }
  // sparks
  if (motion && k > 0 && embers.length < 70 && Math.random() < (2 + 26 * k) * dt) embers.push({ x: hx + (Math.random() - 0.5) * ow * 0.6, y: y0 - Math.random() * u * 3, vx: (Math.random() - 0.5) * ow * 0.3, vy: -oh * (0.3 + Math.random() * 0.55), life: 1, s: Math.random() * 100 });
  ctx.globalCompositeOperation = 'lighter';
  const sz = Math.max(1, u * 0.34);
  for (const e of embers) {
    e.x += (e.vx + Math.sin(now * 5 + e.s) * ow * 0.12) * dt; e.y += e.vy * dt; e.life -= dt * 0.85;
    ctx.fillStyle = `rgba(${e.life > 0.6 ? c2 : c1},${Math.max(0, e.life) * 0.9})`; ctx.fillRect(e.x, e.y, sz, sz);
  }
  for (let i = embers.length - 1; i >= 0; i--) if (embers[i].life <= 0) embers.splice(i, 1);
  ctx.globalCompositeOperation = 'source-over';

  // ironwork in front of the flames
  ctx.fillStyle = '#0b0a09';
  for (const sx of [-1, 1]) {
    const x = hx + sx * ow * 0.31;
    ctx.fillRect(x - u * 0.45, ob - u * 7.5, u * 0.9, u * 7.5);
    ctx.beginPath(); ctx.arc(x, ob - u * 8, u * 0.85, 0, 7); ctx.fill();
    ctx.fillRect(x - u * 1.5, ob - u * 0.7, u * 3, u * 0.7);
  }
  ctx.fillRect(hx - ow * 0.36, base - u * 0.1, ow * 0.72, u * 0.5);
  if (v.ups.has('pot_hook')) {
    const py = ob - oh * 0.5;
    ctx.strokeStyle = '#0b0a09'; ctx.lineWidth = u * 0.6;
    ctx.beginPath(); ctx.moveTo(hx - ow * 0.5, ob - oh * 0.86); ctx.lineTo(hx, ob - oh * 0.86); ctx.lineTo(hx, py - u * 3.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, py - u * 1.2, u * 2.9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(hx, py, u * 3.2, u * 2.7, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(hx - u * 3.4, py - u * 0.6, u * 6.8, u * 0.9);
    if (heat > 0) { ctx.strokeStyle = `rgba(${c0},${0.5 * hot})`; ctx.lineWidth = Math.max(1, u * 0.3); ctx.beginPath(); ctx.ellipse(hx, py, u * 3.2, u * 2.7, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  }
  ctx.restore();
}

function lightPool(x: number, y: number, rad: number, c: string, a: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.5, `rgba(${c},${a * 0.35})`); g.addColorStop(1, `rgba(${c},0)`);
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
}

function sitter(x: number, y: number, u: number, flip: number): void {
  ctx.beginPath(); ctx.arc(x, y - u * 13, u * 2.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - u * 3.4, y - u * 10); ctx.quadraticCurveTo(x, y - u * 12.5, x + u * 3.4, y - u * 10);
  ctx.lineTo(x + u * 3.2, y - u * 3); ctx.lineTo(x + flip * u * 7, y - u * 3); ctx.lineTo(x + flip * u * 7.4, y); ctx.lineTo(x + flip * u * 4.6, y); ctx.lineTo(x + flip * u * 4.4, y - u * 0.4); ctx.lineTo(x - u * 3.4, y - u * 0.4); ctx.fill();
}

// ---- water on the window glass
interface Drop { x: number; y: number; r: number; run: boolean; s: number; v: number; trail: number[] }
const drops: Drop[] = [];
function glass(v: View, g: Geo, lit: number): void {
  const { wr, u } = g;
  const level = v.wx === 'drizzle' ? 0.25 : v.wx === 'rain' ? 0.55 : v.wx === 'downpour' ? 0.85 : v.wx === 'storm' ? 1 : 0;
  ctx.save();
  ctx.beginPath(); ctx.rect(wr.x, wr.y, wr.w, wr.h); ctx.clip();
  ctx.fillStyle = 'rgba(8,12,14,0.12)'; ctx.fillRect(wr.x, wr.y, wr.w, wr.h);
  if (!level) drops.length = 0;
  else {
    const want = Math.round(14 + 38 * level);
    const bead = (): Drop => ({ x: Math.random(), y: Math.random(), r: 0.25 + Math.random() * 0.5, run: false, s: Math.random() * 100, v: 0, trail: [] });
    if (!drops.length) for (let i = 0; i < want * 0.8; i++) drops.push(bead());
    if (motion) {
      if (drops.length < want && Math.random() < (5 + 40 * level) * dt) drops.push(bead());
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        if (!d.run) {
          d.r += dt * 0.035 * (0.4 + hash(d.s)) * (0.5 + level);
          if (d.r > 0.8 + hash(d.s + 1) * 0.55) d.run = true;
          continue;
        }
        if (d.y > 1.03 || d.r < 0.28) { d.trail.splice(0, 2); if (!d.trail.length) drops.splice(i, 1); continue; }
        // runs in fits and starts, as water does on glass
        const st = vn(now * 1.2 + d.s), tv = (st < 0.36 ? 0 : (st - 0.36) / 0.64) * (0.3 + 0.55 * level) * (0.5 + d.r * 0.6);
        d.v += (tv - d.v) * Math.min(1, dt * 5);
        const dy = d.v * dt;
        d.y += dy; d.x += (vn(d.y * 16 + d.s * 3) - 0.5) * dy * 0.6; d.r -= dy * 0.25;
        if (!d.trail.length || d.y - d.trail[d.trail.length - 1] > 0.012) { d.trail.push(d.x, d.y); if (d.trail.length > 44) d.trail.splice(0, 2); }
        for (let j = drops.length - 1; j >= 0; j--) {
          const o = drops[j];
          if (o === d || o.run) continue;
          if (Math.abs(o.x - d.x) * wr.w < (o.r + d.r) * u * 0.6 && Math.abs(o.y - d.y) * wr.h < (o.r + d.r) * u * 0.7) { d.r = Math.min(1.5, d.r + o.r * 0.35); drops.splice(j, 1); if (j < i) i--; }
        }
      }
    }
    const X = (x: number): number => wr.x + x * wr.w, Y = (y: number): number => wr.y + y * wr.h, rad = (r: number): number => Math.max(0.8, r * u * 0.62);
    // trails
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const d of drops) {
      const n = d.trail.length / 2;
      for (let p = 0; p < n; p++) {
        const nx = p + 1 < n ? d.trail[p * 2 + 2] : d.x, ny = p + 1 < n ? d.trail[p * 2 + 3] : Math.min(d.y, 1.05);
        ctx.strokeStyle = `rgba(190,208,218,${0.05 + 0.2 * (p + 1) / n})`; ctx.lineWidth = rad(d.r) * (0.5 + 0.7 * (p + 1) / n);
        ctx.beginPath(); ctx.moveTo(X(d.trail[p * 2]), Y(d.trail[p * 2 + 1])); ctx.lineTo(X(nx), Y(ny)); ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
    // beads: body, shadow under, glint on top
    ctx.fillStyle = `rgba(185,205,216,${0.2 + v.day * 0.08})`; ctx.beginPath();
    for (const d of drops) if (d.y <= 1.03) { const r = rad(d.r); ctx.moveTo(X(d.x) + r, Y(d.y)); ctx.ellipse(X(d.x), Y(d.y), r, r * (d.run ? 1.35 : 1.1), 0, 0, 7); }
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath();
    for (const d of drops) if (d.y <= 1.03 && d.r > 0.45) { const r = rad(d.r); ctx.moveTo(X(d.x) + r * 0.8, Y(d.y) + r * 0.55); ctx.ellipse(X(d.x), Y(d.y) + r * 0.55, r * 0.8, r * 0.45, 0, 0, Math.PI); }
    ctx.fill();
    ctx.fillStyle = `rgba(240,246,250,${0.22 + v.day * 0.2})`;
    for (const d of drops) if (d.y <= 1.03) { const r = rad(d.r), s = Math.max(1, r * 0.3); ctx.fillRect(X(d.x) - r * 0.4, Y(d.y) - r * 0.55, s, s); }
  }
  // frost creeping in from the corners, snow lying on the sill outside
  if (v.snow || v.wx === 'frost') {
    for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = wr.x + cx * wr.w, y = wr.y + cy * wr.h, r = wr.w * (0.42 + 0.1 * hash(cx * 2 + cy + 5));
      const fr = ctx.createRadialGradient(x, y, 0, x, y, r);
      fr.addColorStop(0, 'rgba(215,226,232,0.34)'); fr.addColorStop(0.6, 'rgba(215,226,232,0.1)'); fr.addColorStop(1, 'rgba(215,226,232,0)');
      ctx.fillStyle = fr; ctx.fillRect(wr.x, wr.y, wr.w, wr.h);
      ctx.strokeStyle = 'rgba(230,238,242,0.2)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (0.1 + hash(i + cx * 9 + cy * 31) * 1.37) * (cy ? -1 : 1), dir = cx ? Math.PI - a : a, len = r * (0.3 + 0.5 * hash(i * 3 + cx + cy * 7));
        const ex = x + Math.cos(dir) * len, ey = y + Math.sin(dir) * len;
        ctx.moveTo(x, y); ctx.lineTo(ex, ey);
        ctx.moveTo(x + (ex - x) * 0.6, y + (ey - y) * 0.6); ctx.lineTo(x + (ex - x) * 0.6 + Math.cos(dir + 0.9) * len * 0.2, y + (ey - y) * 0.6 + Math.sin(dir + 0.9) * len * 0.2);
      }
      ctx.stroke();
    }
    if (v.snow) { const s = 150 + 80 * v.day; ctx.fillStyle = `rgba(${s | 0},${(s + 8) | 0},${(s + 14) | 0},0.95)`; ctx.beginPath(); ctx.moveTo(wr.x, wr.y + wr.h); for (let i = 0; i <= 12; i++) ctx.lineTo(wr.x + (i / 12) * wr.w, wr.y + wr.h - u * (1 + 1.1 * vn(i * 0.9 + 3))); ctx.lineTo(wr.x + wr.w, wr.y + wr.h); ctx.fill(); }
  }
  // the room's own light, faint in the glass
  if (lit > 0.05) {
    const rf = ctx.createLinearGradient(wr.x + wr.w, 0, wr.x + wr.w * 0.35, 0);
    rf.addColorStop(0, `rgba(255,150,60,${0.1 * lit})`); rf.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rf; ctx.fillRect(wr.x, wr.y, wr.w, wr.h); ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// ---- the room itself, painted once at full light and cached; the fire's light is laid over it each frame
let room: HTMLCanvasElement | null = null, roomSig = '';
function roomLayer(v: View, g: Geo): HTMLCanvasElement {
  const sig = [W, H, [...v.ups].sort().join(','), v.people, v.placed, v.barred, v.ash, Math.min(12, Math.ceil(v.wood / 2))].join('|');
  if (room && sig === roomSig) return room;
  room ??= document.createElement('canvas');
  room.width = W; room.height = H; roomSig = sig;
  const main = ctx;
  ctx = room.getContext('2d')!;
  try { paintRoom(v, g); } finally { ctx = main; }
  return room;
}

function paintRoom(v: View, g: Geo): void {
  const { u, ux, floor, top, wr, door, hx, hw, hh, ow, oh, ob } = g;
  const box = (c: string, x: number, y: number, w: number, h: number, r = 0): void => { ctx.fillStyle = c; if (r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); } else ctx.fillRect(x, y, w, h); };
  const line = (c: string, lw: number, ...p: number[]): void => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); };
  const poly = (c: string, ...p: number[]): void => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.fill(); };
  const oval = (c: string, x: number, y: number, rx: number, ry: number, a0 = 0, a1 = 7): void => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a0, a1); ctx.fill(); };
  const shade = (x: number, y: number, w: number, h: number, a0: number, a1: number): void => { const s = ctx.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, `rgba(0,0,0,${a0})`); s.addColorStop(1, `rgba(0,0,0,${a1})`); ctx.fillStyle = s; ctx.fillRect(x, y, w, h); };
  const thin = Math.max(1, u * 0.2);
  ctx.clearRect(0, 0, W, H);

  // ---- log walls
  const rows = 11, lh = (floor - top) / rows;
  for (let i = 0; i < rows; i++) {
    const y = top + i * lh;
    const lg = ctx.createLinearGradient(0, y, 0, y + lh);
    lg.addColorStop(0, '#9c7046'); lg.addColorStop(0.2, '#b28150'); lg.addColorStop(0.6, '#8a5f3a'); lg.addColorStop(1, '#4a301d');
    ctx.fillStyle = lg; ctx.fillRect(0, y, W, lh);
    for (let j = 0; j < 7; j++) { const x0 = hash(i * 13 + j * 1.7) * W, yy = y + lh * (0.2 + 0.6 * hash(i * 7 + j * 3)), len = W * (0.06 + 0.2 * hash(i + j * 5)); line('rgba(58,34,18,0.32)', thin, x0, yy, x0 + len * 0.5, yy + (hash(i * j + 2) - 0.5) * u * 0.8, x0 + len, yy); }
    if (hash(i * 5.3 + 1) > 0.35) { const kx = hash(i * 9.1 + 4) * W, ky = y + lh * 0.52; oval('rgba(48,28,14,0.7)', kx, ky, u * 1.1, u * 0.7); ctx.strokeStyle = 'rgba(48,28,14,0.35)'; ctx.lineWidth = thin; ctx.beginPath(); ctx.ellipse(kx, ky, u * 2, u * 1.25, 0, 0, 7); ctx.stroke(); }
    box('rgba(158,146,124,0.6)', 0, y + lh - u * 0.42, W, u * 0.34);
    box('rgba(20,12,8,0.5)', 0, y + lh - u * 0.1, W, u * 0.18);
  }
  // ceiling: joists and a tie beam
  box('#2c1c11', 0, 0, W, top);
  for (let x = ux * 7; x < W; x += ux * 23) { box('#4b301c', x, 0, ux * 3.4, top - u * 1.2); box('rgba(0,0,0,0.35)', x + ux * 2.6, 0, ux * 0.8, top - u * 1.2); }
  box('#5c3c23', 0, top - u * 1.8, W, u * 1.8); box('rgba(255,220,170,0.12)', 0, top - u * 1.8, W, u * 0.3);
  shade(0, top, W, u * 9, 0.5, 0);
  ctx.strokeStyle = 'rgba(210,210,205,0.13)'; ctx.lineWidth = thin; ctx.beginPath();
  for (let i = 0; i < 5; i++) { const a = 0.12 + i * 0.32; ctx.moveTo(0, top); ctx.lineTo(Math.cos(a) * u * 10, top + Math.sin(a) * u * 10); }
  for (const r of [4, 7, 9.6]) { ctx.moveTo(r * u, top + u * 0.3); ctx.quadraticCurveTo(r * u * 0.62, top + r * u * 0.62, u * 0.3, top + r * u); }
  ctx.stroke();

  // ---- floor
  const fg = ctx.createLinearGradient(0, floor, 0, H); fg.addColorStop(0, '#8b6340'); fg.addColorStop(1, '#3d2919');
  ctx.fillStyle = fg; ctx.fillRect(0, floor, W, H - floor);
  const bx0 = (i: number, y: number): number => W / 2 + i * ux * (12 + 9 * (y - floor) / (H - floor));
  for (let i = -9; i <= 9; i++) line('rgba(28,16,9,0.65)', thin * 1.2, bx0(i, floor), floor, bx0(i, H), H);
  for (let j = 0; j < 14; j++) { const y = floor + (H - floor) * (0.08 + 0.9 * hash(j + 3)), i = Math.floor(hash(j * 7 + 1) * 18) - 9; line('rgba(28,16,9,0.55)', thin, bx0(i, y), y, bx0(i + 1, y), y); }
  shade(0, floor - u * 3, W, u * 3, 0, 0.42); shade(0, floor, W, u * 3.5, 0.5, 0);

  // ---- window: casing, sill, curtains. The glass itself is cut out at the end.
  const c = u * 2.2;
  box('#6b472a', wr.x - c, wr.y - c, wr.w + c * 2, wr.h + c * 2); box('rgba(255,225,180,0.12)', wr.x - c, wr.y - c, wr.w + c * 2, u * 0.35);
  box('#2a1a10', wr.x - u * 0.5, wr.y - u * 0.5, wr.w + u, wr.h + u);
  box('#7b5433', wr.x - u * 4.2, wr.y + wr.h + c - u * 0.5, wr.w + u * 8.4, u * 1.9, u * 0.3); box('#573a22', wr.x - u * 3, wr.y + wr.h + c + u * 1.4, wr.w + u * 6, u * 1.7);
  shade(wr.x - u * 4.2, wr.y + wr.h + c + u * 1.4, wr.w + u * 8.4, u * 4, 0.45, 0);
  const shut = v.ups.has('shutters') || v.ups.has('storm_shutters'), heavy = v.ups.has('heavy_curtain');
  if (shut) for (const sx of [wr.x - c - u * 6.2, wr.x + wr.w + c + u * 0.4]) {
    box('#5a3c23', sx, wr.y - c, u * 5.8, wr.h + c * 2); line('rgba(24,14,8,0.6)', thin, sx + u * 1.9, wr.y - c, sx + u * 1.9, wr.y + wr.h + c); line('rgba(24,14,8,0.6)', thin, sx + u * 3.9, wr.y + wr.h + c, sx + u * 3.9, wr.y - c);
    box('#1b1816', sx, wr.y + u * 2, u * 5.8, u * 0.8); box('#1b1816', sx, wr.y + wr.h - u * 3, u * 5.8, u * 0.8);
  }
  if (heavy || !shut) {
    const ry = wr.y - c - u * 2.4, col = heavy ? '#6a2a22' : '#b3a586', fold = heavy ? 'rgba(30,8,6,0.45)' : 'rgba(70,60,40,0.35)', bot = wr.y + wr.h + c + (heavy ? u * 10 : u * 4);
    line('#17120e', u * 0.7, wr.x - u * 9.5, ry, wr.x + wr.w + u * 9.5, ry); oval('#17120e', wr.x - u * 9.5, ry, u * 0.8, u * 0.8); oval('#17120e', wr.x + wr.w + u * 9.5, ry, u * 0.8, u * 0.8);
    for (const sd of shut ? [-1] : [-1, 1]) {
      const xa = sd < 0 ? wr.x - u * 8.6 : wr.x + wr.w + u * 2.6, cw = u * 6;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(xa, ry); ctx.lineTo(xa + cw, ry);
      ctx.lineTo(xa + cw + u * 0.3, bot); for (let i = 5; i >= 0; i--) ctx.lineTo(xa + (i / 6) * cw, bot + (i % 2 ? u * 0.7 : 0)); ctx.closePath(); ctx.fill();
      for (let i = 1; i < 5; i++) line(fold, thin * 1.5, xa + (i / 5) * cw, ry + u * 0.4, xa + (i / 5) * cw + (hash(i + sd) - 0.5) * u, bot);
      box('rgba(255,240,210,0.1)', xa, ry, cw * 0.18, bot - ry);
    }
  }

  // ---- door
  box('#452c1a', door.x - u * 1.7, door.y - u * 1.7, door.w + u * 3.4, door.h + u * 1.7);
  box('#7a5232', door.x, door.y, door.w, door.h);
  for (let i = 0; i < 4; i++) { if (i % 2) box('rgba(0,0,0,0.1)', door.x + (i / 4) * door.w, door.y, door.w / 4, door.h); if (i) line('rgba(26,15,8,0.75)', thin * 1.4, door.x + (i / 4) * door.w, door.y, door.x + (i / 4) * door.w, door.y + door.h); }
  for (let j = 0; j < 9; j++) { const x = door.x + hash(j + 90) * door.w, y = door.y + hash(j + 95) * door.h * 0.9; line('rgba(40,22,10,0.3)', thin, x, y, x + (hash(j) - 0.5) * u, y + door.h * 0.1); }
  for (const f of [0.16, 0.8]) {
    const y = door.y + door.h * f;
    box('#68442a', door.x, y - u * 1.3, door.w, u * 2.6); box('rgba(0,0,0,0.3)', door.x, y + u * 1.3, door.w, u * 0.5);
    poly('#1a1715', door.x, y - u * 0.55, door.x + door.w * 0.56, y - u * 0.4, door.x + door.w * 0.62, y, door.x + door.w * 0.56, y + u * 0.4, door.x, y + u * 0.55);
    for (const nx of [0.08, 0.3, 0.5]) oval('#3a3531', door.x + door.w * nx, y, u * 0.22, u * 0.22);
  }
  box('#1a1715', door.x + door.w * 0.8, door.y + door.h * 0.5, door.w * 0.12, u * 3.4, u * 0.3);
  ctx.strokeStyle = '#1a1715'; ctx.lineWidth = u * 0.5; ctx.beginPath(); ctx.arc(door.x + door.w * 0.86, door.y + door.h * 0.5 + u * 4.3, u * 1.1, 0, 7); ctx.stroke();
  box('#33210f', door.x - u * 1.7, floor - u * 0.7, door.w + u * 3.4, u * 1.3);
  shade(door.x, door.y, door.w, u * 3, 0.35, 0);
  if (v.barred) {
    const y = door.y + door.h * 0.45;
    box('#5d3d23', door.x - u * 3.4, y, door.w + u * 6.8, u * 2.8, u * 0.3); box('rgba(255,225,180,0.12)', door.x - u * 3.4, y, door.w + u * 6.8, u * 0.4); box('rgba(0,0,0,0.35)', door.x - u * 3.4, y + u * 2.8, door.w + u * 6.8, u * 0.7);
    for (const x of [door.x - u * 2.6, door.x + door.w + u * 0.8]) box('#1a1715', x, y - u * 0.8, u * 1.8, u * 4.6);
  }
  if (v.ash) { ctx.fillStyle = 'rgba(206,201,190,0.85)'; for (let i = 0; i <= 14; i++) { const x = door.x - u * 1.5 + (i / 14) * (door.w + u * 3); ctx.beginPath(); ctx.ellipse(x, floor + u * 1.5 + (hash(i + 50) - 0.5) * u * 0.3, u * 0.9, u * 0.36, 0, 0, 7); ctx.fill(); } }

  // boots and the axe, left of the door; lantern on its hook
  for (const x of [ux * 35.6, ux * 38.2]) { box('#241b15', x, floor - u * 4.6, u * 1.7, u * 4.6, u * 0.3); box('#241b15', x, floor - u * 1.4, u * 2.9, u * 1.4, u * 0.5); box('rgba(255,220,170,0.1)', x, floor - u * 4.6, u * 0.4, u * 4.4); }
  line('#8d6c46', u * 0.75, ux * 40.1, floor, ux * 40.9, floor - u * 14);
  poly('#4b4a48', ux * 40.4, floor - u * 14.6, ux * 39, floor - u * 15.4, ux * 37.7, floor - u * 13.2, ux * 38.6, floor - u * 12, ux * 40.8, floor - u * 12.4); line('#8f8e8a', thin, ux * 37.8, floor - u * 13.2, ux * 38.6, floor - u * 12.1);
  { const x = ux * 37.6, y = top + u * 7; line('#17120e', thin * 1.5, x, top, x, y); box('#17120e', x - u * 1.5, y, u * 3, u * 0.8); box('rgba(150,140,105,0.38)', x - u * 1.2, y + u * 0.8, u * 2.4, u * 3.6); line('#17120e', thin, x - u * 1.2, y + u * 0.8, x - u * 1.2, y + u * 4.4, x + u * 1.2, y + u * 4.4, x + u * 1.2, y + u * 0.8); line('#17120e', thin, x, y + u * 0.8, x, y + u * 4.4); box('#17120e', x - u * 1.6, y + u * 4.4, u * 3.2, u * 0.8); }

  // coats, right of the door, and the bucket under them
  const pegs = v.ups.has('coat_pegs'), py = door.y + u * 9;
  if (pegs) box('#472e1b', ux * 60.4, py - u * 0.8, ux * 9.4, u * 1.5);
  const coats = pegs ? Math.min(3, 1 + v.people) : 1;
  for (let i = 0; i < (pegs ? 3 : 1); i++) {
    const x = ux * (62 + i * 3.3);
    box('#17120e', x - u * 0.3, py - u * 0.3, u * 0.6, u * 1.2);
    if (i < coats) {
      const cc = ['#514636', '#393e38', '#5b3b2e'][i];
      poly(cc, x - u * 0.8, py + u * 0.4, x + u * 0.8, py + u * 0.4, x + u * 2.3, py + u * 2.4, x + u * 2.9, py + u * 15, x - u * 2.9, py + u * 15, x - u * 2.3, py + u * 2.4);
      line('rgba(0,0,0,0.35)', thin * 1.4, x, py + u * 2, x + u * 0.2, py + u * 15); line('rgba(0,0,0,0.25)', thin, x - u * 1.6, py + u * 4, x - u * 2, py + u * 14); box('rgba(255,225,180,0.08)', x + u * 1.2, py + u * 3, u * 0.6, u * 11);
    }
  }
  { const x = ux * 61.5; poly('#6c6359', x - u * 2.7, floor - u * 5.2, x + u * 2.7, floor - u * 5.2, x + u * 2.2, floor, x - u * 2.2, floor); box('#2c2824', x - u * 2.6, floor - u * 4.2, u * 5.2, u * 0.5); box('#2c2824', x - u * 2.3, floor - u * 1.4, u * 4.6, u * 0.5); oval('#1b2226', x, floor - u * 5.2, u * 2.7, u * 0.7); ctx.strokeStyle = '#2c2824'; ctx.lineWidth = thin * 1.5; ctx.beginPath(); ctx.ellipse(x, floor - u * 5.2, u * 2.7, u * 3, 0, Math.PI, Math.PI * 2); ctx.stroke(); }

  // ---- shelf, and the table under it
  const sx = ux * 68, sw = ux * 17;
  const shelf = (y: number, books: boolean, seed: number): void => {
    box('#573922', sx, y, sw, u * 1.2); box('rgba(255,225,180,0.14)', sx, y, sw, u * 0.25); shade(sx, y + u * 1.2, sw, u * 2.2, 0.4, 0);
    poly('#3c2716', sx + u * 1.2, y + u * 1.2, sx + u * 2, y + u * 1.2, sx + u * 1.2, y + u * 3.6); poly('#3c2716', sx + sw - u * 1.2, y + u * 1.2, sx + sw - u * 2, y + u * 1.2, sx + sw - u * 1.2, y + u * 3.6);
    let x = sx + u * 0.9;
    for (let i = 0; x < sx + sw - u * 3.4; i++) {
      const r = hash(i * 3.3 + seed);
      if (books) { const bw = u * (0.9 + 0.8 * hash(i + seed * 2)), bh = u * (4 + 2.4 * r); box(['#6b2f28', '#2f4a3a', '#3b3f5a', '#7a6238', '#4a3a32'][i % 5], x, y - bh, bw, bh); box('rgba(230,210,160,0.4)', x, y - bh * 0.78, bw, u * 0.3); x += bw + u * 0.15; if (r > 0.8) x += u * 1.4; }
      else if (r < 0.3) { box('rgba(150,165,145,0.85)', x, y - u * 4, u * 2.4, u * 4, u * 0.5); box('#8f6a40', x + u * 0.3, y - u * 4.6, u * 1.8, u * 0.8); box('rgba(255,255,255,0.22)', x + u * 0.35, y - u * 3.4, u * 0.35, u * 2.6); x += u * 3.1; }
      else if (r < 0.55) { box('#8b7b66', x, y - u * 3.2, u * 3, u * 3.2, u * 0.7); box('#5f5346', x - u * 0.15, y - u * 3.5, u * 3.3, u * 0.7, u * 0.3); x += u * 3.7; }
      else if (r < 0.8) { box('#3c5943', x + u * 0.3, y - u * 3.4, u * 1.5, u * 3.4, u * 0.3); box('#3c5943', x + u * 0.75, y - u * 5.2, u * 0.6, u * 2); box('rgba(255,255,255,0.2)', x + u * 0.5, y - u * 3, u * 0.3, u * 2.4); x += u * 2.5; }
      else { box('#716a5e', x, y - u * 2.4, u * 2.6, u * 2.4); box('#4d483f', x, y - u * 1.5, u * 2.6, u * 0.4); x += u * 3.2; }
    }
  };
  shelf(u * 35, false, 3);
  if (v.ups.has('shelves') || v.ups.has('bookshelf')) shelf(u * 24.5, v.ups.has('bookshelf'), 9);
  if (v.ups.has('table')) {
    const ty = floor - u * 13, tx = sx - u, tw = sw + u * 2;
    shade(tx + u * 1.5, floor - u * 4, tw - u * 3, u * 4, 0, 0.4);
    box('#4f3420', tx + u * 1.6, ty + u * 1.5, u * 1.5, floor - ty - u * 1.5); box('#4f3420', tx + tw - u * 3.1, ty + u * 1.5, u * 1.5, floor - ty - u * 1.5); box('#472e1b', tx + u * 1.2, ty + u * 1.5, tw - u * 2.4, u * 1.6); box('#3c2716', tx + u * 3.1, floor - u * 3.6, tw - u * 6.2, u * 0.9);
    box('#73502f', tx, ty, tw, u * 1.6, u * 0.2); box('rgba(255,225,180,0.16)', tx, ty, tw, u * 0.3);
    oval('#8d8474', tx + u * 5, ty - u * 1.6, u * 2.2, u * 1.5, 0, Math.PI); box('#8d8474', tx + u * 2.8, ty - u * 1.9, u * 4.4, u * 0.4);
    box('#6e675c', tx + u * 9.4, ty - u * 2.2, u * 1.8, u * 2.2, u * 0.2); ctx.strokeStyle = '#6e675c'; ctx.lineWidth = thin * 1.6; ctx.beginPath(); ctx.arc(tx + u * 11.3, ty - u * 1.2, u * 0.7, -1.4, 1.4); ctx.stroke();
    box('#2b2622', tx + u * 14.4, ty - u * 0.5, u * 2.8, u * 0.5); box('#d9cfb4', tx + u * 15.3, ty - u * 2.6, u * 1, u * 2.1); line('#221a14', thin, tx + u * 15.8, ty - u * 2.6, tx + u * 15.8, ty - u * 3.2);
  }

  // ---- bed under the window
  {
    const x0 = ux * 3, x1 = ux * 34, my = floor - u * 9;
    shade(x0, floor - u * 4.4, x1 - x0, u * 4.4, 0.25, 0.6);
    box('#553722', x0, floor - u * 18, u * 2, u * 18, u * 0.4); oval('#553722', x0 + u, floor - u * 18.3, u * 1.4, u * 1.4); box('#553722', x1 - u * 2, floor - u * 12, u * 2, u * 12, u * 0.4); oval('#553722', x1 - u, floor - u * 12.3, u * 1.3, u * 1.3);
    box('#684428', x0 + u * 2, floor - u * 15.5, u * 0.9, u * 9);
    box('#5e3e25', x0 + u * 1.6, floor - u * 6.4, x1 - x0 - u * 3.2, u * 2.4); box('rgba(255,225,180,0.12)', x0 + u * 1.6, floor - u * 6.4, x1 - x0 - u * 3.2, u * 0.3);
    box('#b3a88e', x0 + u * 2, my, x1 - x0 - u * 4, u * 2.9, u * 1); box('rgba(0,0,0,0.18)', x0 + u * 2, my + u * 2, x1 - x0 - u * 4, u * 0.9, u * 0.4);
    box('#d6ccb4', x0 + u * 2.6, my - u * 2.6, u * 8.4, u * 3.2, u * 1.5); box('rgba(0,0,0,0.14)', x0 + u * 2.9, my - u * 0.5, u * 7.8, u * 0.9, u * 0.4);
    const bl = x0 + u * 11.5, br = x1 - u * 2;
    ctx.fillStyle = '#7a3027'; ctx.beginPath(); ctx.moveTo(bl, my - u * 0.9); ctx.quadraticCurveTo(bl + (br - bl) * 0.5, my - u * 2, br, my - u * 0.6); ctx.lineTo(br, floor - u * 4.4); for (let i = 8; i >= 0; i--) ctx.lineTo(bl + (i / 8) * (br - bl), floor - u * (3.6 + (i % 2) * 0.7)); ctx.closePath(); ctx.fill();
    for (const f of [0.62, 0.72, 0.9]) box('#c4aa7a', bl + (br - bl) * f, my - u * 1.3, (br - bl) * (f > 0.8 ? 0.03 : 0.05), floor - my - u * 2.9);
    box('#8f3d31', bl, my - u * 1.2, u * 2.4, floor - my - u * 3); line('rgba(30,8,6,0.4)', thin * 1.4, bl + (br - bl) * 0.3, my - u * 1.4, bl + (br - bl) * 0.34, floor - u * 4); line('rgba(30,8,6,0.3)', thin, bl + (br - bl) * 0.5, my - u * 1.6, bl + (br - bl) * 0.47, floor - u * 4);
  }

  // ---- hearth: stone body, chimney breast, arch, mantel
  const hl = hx - hw / 2, cl2 = hx - hw * 0.36, mt = floor - hh;
  const stones = (x0: number, x1: number, y0: number, y1: number, seed: number): void => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
    box('#48423b', x0, y0, x1 - x0, y1 - y0);
    const rh = u * 4.4;
    for (let r = 0, y = y1 - rh; y > y0 - rh; y -= rh, r++) {
      let x = x0 - u * 5 * hash(r * 3.1 + seed);
      for (let i = 0; x < x1; i++) {
        const w = u * (4.6 + 5.4 * hash(r * 17 + i * 5.3 + seed)), t = hash(r * 7 + i * 11 + seed);
        box(css(mix([112, 103, 92], [170, 158, 140], t)), x + u * 0.3, y + u * 0.3, w - u * 0.6, rh - u * 0.6, u * 0.8);
        box('rgba(255,240,215,0.13)', x + u * 0.7, y + u * 0.45, w - u * 1.4, u * 0.4, u * 0.2); box('rgba(0,0,0,0.2)', x + u * 0.6, y + rh - u * 1.1, w - u * 1.2, u * 0.6, u * 0.3);
        if (t > 0.7) line('rgba(40,36,32,0.4)', thin, x + w * 0.3, y + rh * 0.3, x + w * 0.55, y + rh * 0.6);
        x += w;
      }
    }
    ctx.restore();
  };
  stones(cl2, hx + hw * 0.36, 0, mt, 5);
  shade(cl2, 0, hw * 0.72, u * 10, 0.55, 0);
  stones(hl, hl + hw, mt, floor, 21);
  box('rgba(0,0,0,0.3)', hl - u * 0.5, mt, u * 0.5, hh); box('rgba(0,0,0,0.3)', cl2 - u * 0.5, 0, u * 0.5, mt);
  // horseshoe on the breast
  ctx.strokeStyle = '#1c1917'; ctx.lineWidth = u * 0.8; ctx.beginPath(); ctx.arc(hx, mt - u * 12, u * 2.3, Math.PI * 0.72, Math.PI * 2.28); ctx.stroke();
  // arch ring
  openingPath(g, u * 2.8); ctx.fillStyle = '#8c8272'; ctx.fill(); ctx.strokeStyle = '#3b352f'; ctx.lineWidth = thin * 1.6; ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, q = (w: number, o: number): [number, number] => [(1 - t) * (1 - t) * (hx - w) + 2 * t * (1 - t) * hx + t * t * (hx + w), (1 - t) * (1 - t) * (ob - o * 0.66) + 2 * t * (1 - t) * (ob - o * 1.3) + t * t * (ob - o * 0.66)];
    const [ax, ay] = q(ow / 2, oh), [bx, by] = q(ow / 2 + u * 2.8, oh + u * 2.8);
    line('#3b352f', thin * 1.4, ax, ay, bx, by);
  }
  for (const sd of [-1, 1]) for (let y = ob - u * 4; y > ob - oh * 0.62; y -= u * 4.2) line('#3b352f', thin * 1.4, hx + sd * ow / 2, y, hx + sd * (ow / 2 + u * 2.8), y);
  poly('#a89d8a', hx - u * 1.6, ob - oh * 0.98 + u * 0.2, hx + u * 1.6, ob - oh * 0.98 + u * 0.2, hx + u * 2.3, ob - oh * 0.98 - u * 3.6, hx - u * 2.3, ob - oh * 0.98 - u * 3.6);
  // firebox
  ctx.save(); openingPath(g); ctx.fillStyle = '#1c1511'; ctx.fill(); ctx.clip();
  for (let r = 0, y = ob - u * 2.3; y > ob - oh * 1.1; y -= u * 2.3, r++) {
    for (let x = hx - ow / 2 - (r % 2) * u * 2.4, i = 0; x < hx + ow / 2; x += u * 4.8, i++) box(css(mix([52, 38, 30], [78, 56, 44], hash(r * 5 + i * 3))), x + u * 0.15, y + u * 0.15, u * 4.5, u * 2);
  }
  { const so = ctx.createLinearGradient(0, ob - oh, 0, ob); so.addColorStop(0, 'rgba(0,0,0,0.85)'); so.addColorStop(0.7, 'rgba(0,0,0,0.3)'); so.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = so; ctx.fillRect(hx - ow, ob - oh * 1.3, ow * 2, oh * 1.3); }
  box('rgba(0,0,0,0.45)', hx - ow / 2, ob - oh, u * 1.6, oh); box('rgba(0,0,0,0.45)', hx + ow / 2 - u * 1.6, ob - oh, u * 1.6, oh);
  ctx.restore();
  // hearthstone
  box('#6a6257', hx - hw * 0.6, ob + u * 1.2, hw * 1.2, u * 2.2, u * 0.3); box('#9b9181', hx - hw * 0.6, ob, hw * 1.2, u * 1.6, u * 0.3); box('rgba(255,240,215,0.16)', hx - hw * 0.6, ob, hw * 1.2, u * 0.35);
  for (let i = 1; i < 5; i++) line('rgba(50,45,40,0.6)', thin, hx - hw * 0.6 + (i / 5) * hw * 1.2, ob, hx - hw * 0.6 + (i / 5) * hw * 1.2, ob + u * 3.2);
  // mantel
  shade(hl, mt, hw, u * 6, 0.55, 0);
  for (const sd of [-1, 1]) poly('#4a301c', hx + sd * hw * 0.5, mt, hx + sd * (hw * 0.5 - u * 3), mt, hx + sd * hw * 0.5, mt + u * 4);
  box('#6b4529', hx - hw * 0.63, mt - u * 3.2, hw * 1.26, u * 3.2, u * 0.3); box('rgba(255,225,180,0.2)', hx - hw * 0.63, mt - u * 3.2, hw * 1.26, u * 0.4); box('rgba(0,0,0,0.3)', hx - hw * 0.63, mt - u * 0.7, hw * 1.26, u * 0.7);
  for (let j = 0; j < 5; j++) { const x = hx - hw * 0.6 + hash(j + 70) * hw, y = mt - u * (0.9 + 1.6 * hash(j + 72)); line('rgba(40,22,10,0.35)', thin, x, y, x + hw * 0.2, y); }
  for (let i = 0; i < Math.min(7, v.placed); i++) {
    const x = hx - hw * 0.55 + (i + 0.5) * (hw * 1.1 / 7), y = mt - u * 3.2, kind = Math.floor(hash(i + 40) * 5);
    if (kind === 0) { box('#2b2622', x - u * 1.2, y - u * 0.5, u * 2.4, u * 0.5); box('#d9cfb4', x - u * 0.45, y - u * 3.6, u * 0.9, u * 3.1); line('#221a14', thin, x, y - u * 3.6, x, y - u * 4.2); }
    else if (kind === 1) { box('rgba(150,165,145,0.85)', x - u * 1.1, y - u * 3.2, u * 2.2, u * 3.2, u * 0.5); box('#8f6a40', x - u * 0.8, y - u * 3.8, u * 1.6, u * 0.7); }
    else if (kind === 2) { box('#3c2716', x - u * 1.5, y - u * 4.2, u * 3, u * 4.2); box('#a79a7c', x - u * 1, y - u * 3.7, u * 2, u * 3.2); }
    else if (kind === 3) { oval('#7d7466', x, y - u * 3.5, u * 0.8, u * 0.8); poly('#7d7466', x - u * 1.1, y, x + u * 1.1, y, x + u * 0.5, y - u * 2.9, x - u * 0.5, y - u * 2.9); }
    else { oval('#5d6a66', x, y - u * 1.1, u * 1.6, u * 1.1); box('rgba(255,255,255,0.18)', x - u * 0.9, y - u * 1.7, u * 0.5, u * 0.4); }
  }
  // kettle on the hearthstone
  { const x = hx + ow / 2 + u * 4.4, y = ob; oval('#161412', x, y - u * 2, u * 2.5, u * 2); box('#161412', x - u * 1.4, y - u * 4.2, u * 2.8, u * 0.7, u * 0.3); oval('#161412', x, y - u * 4.6, u * 0.5, u * 0.5); poly('#161412', x + u * 1.8, y - u * 2.2, x + u * 3.6, y - u * 3.8, x + u * 3.9, y - u * 3.3, x + u * 2.3, y - u * 1.2); ctx.strokeStyle = '#161412'; ctx.lineWidth = thin * 1.8; ctx.beginPath(); ctx.arc(x, y - u * 3.6, u * 2.2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); box('rgba(255,235,200,0.16)', x - u * 1.6, y - u * 3, u * 0.5, u * 1.4, u * 0.2); }
  // poker and shovel
  { const x = hx + hw / 2 + u * 2.2; box('#161412', x - u * 1.4, floor - u * 1, u * 4.6, u * 1, u * 0.3); line('#1c1917', u * 0.5, x, floor - u * 1, x, floor - u * 19); line('#1c1917', u * 0.5, x + u * 1.8, floor - u * 1, x + u * 1.8, floor - u * 18); ctx.strokeStyle = '#1c1917'; ctx.lineWidth = u * 0.5; ctx.beginPath(); ctx.arc(x, floor - u * 19.8, u * 0.8, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x + u * 1.8, floor - u * 18.8, u * 0.8, 0, 7); ctx.stroke(); box('#1c1917', x + u * 0.9, floor - u * 5.4, u * 1.8, u * 3, u * 0.3); line('#1c1917', u * 0.5, x, floor - u * 2.4, x - u * 0.9, floor - u * 2.9); }

  // ---- firewood, stacked against the hearth
  {
    const n = v.wood <= 0 ? 0 : Math.min(12, Math.ceil(v.wood / 2)), r = u * 1.6, right = hl - u * 0.8;
    if (v.ups.has('hearth_rack')) {
      const y = u * 41; line('#1c1917', u * 0.5, right - u * 9.4, y, right, y); box('#1c1917', right - u * 9.4, y - u * 0.3, u * 0.5, u * 1.6); box('#1c1917', right - u * 0.5, y - u * 0.3, u * 0.5, u * 1.6);
      box('#9a8f7a', right - u * 8.6, y, u * 2.6, u * 6.4); line('rgba(0,0,0,0.25)', thin, right - u * 7.3, y, right - u * 7.3, y + u * 6.4);
      box('#6f5145', right - u * 5.2, y, u * 1.7, u * 4.6, u * 0.4); box('#6f5145', right - u * 3, y, u * 1.7, u * 4.2, u * 0.4);
    }
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 3), cx = right - r - (i % 3) * r * 2.04 - (row % 2) * r, cy = floor - r - row * r * 1.78;
      oval('#5b3c24', cx, cy, r, r); oval(css(mix([150, 108, 68], [182, 142, 96], hash(i + 60))), cx, cy, r * 0.82, r * 0.82);
      ctx.strokeStyle = 'rgba(80,50,28,0.55)'; ctx.lineWidth = thin; ctx.beginPath(); ctx.arc(cx, cy, r * 0.5, 0, 7); ctx.moveTo(cx + r * 0.22, cy); ctx.arc(cx, cy, r * 0.22, 0, 7); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(i * 2.1) * r * 0.8, cy + Math.sin(i * 2.1) * r * 0.8); ctx.stroke();
    }
    if (v.ups.has('wood_box')) { const bw = r * 7.4, bx = right - bw + u * 0.3; for (let j = 0; j < 3; j++) { box('#5a3b22', bx, floor - u * (1.9 + j * 2.1), bw, u * 1.7); box('rgba(255,225,180,0.1)', bx, floor - u * (1.9 + j * 2.1), bw, u * 0.3); } box('#3e2817', bx, floor - u * 6.6, u * 1.1, u * 6.6); box('#3e2817', bx + bw - u * 1.1, floor - u * 6.6, u * 1.1, u * 6.6); }
  }

  // ---- right of the hearth: the workbench, or a barrel and the broom
  if (v.ups.has('workbench')) {
    const x = ux * 141, y = floor - u * 15;
    shade(x, floor - u * 5, W - x, u * 5, 0, 0.45);
    box('#4a301c', x + u * 1.2, y + u * 2.4, u * 1.8, floor - y - u * 2.4); box('#3e2817', x + u * 1.2, floor - u * 5.5, W - x, u * 1.2);
    box('#6a4529', x, y, W - x, u * 2.4); box('rgba(255,225,180,0.16)', x, y, W - x, u * 0.35);
    box('#26221f', x + u * 1.6, y - u * 2.6, u * 2.6, u * 2.6); box('#26221f', x + u * 0.6, y - u * 1.9, u * 4.6, u * 0.7);
    poly('#8b8a86', x + u * 1, u * 40, x + u * 7.6, u * 38.6, x + u * 7.6, u * 41.4, x + u * 1, u * 41.8); box('#553722', x + u * 0.2, u * 39.4, u * 1.8, u * 3, u * 0.5);
    line('#8d6c46', u * 0.7, x + u * 4.6, u * 46, x + u * 4.6, u * 53); box('#26221f', x + u * 3.3, u * 45, u * 2.8, u * 1.5);
  } else {
    const x = ux * 144.5;
    line('#8d6c46', u * 0.6, ux * 148.6, floor - u * 2, ux * 147.4, floor - u * 22); poly('#a48d56', ux * 147.6, floor - u * 5, ux * 149.6, floor - u * 5, ux * 150.4, floor, ux * 147, floor);
    shade(x - u * 3.4, floor - u * 2, u * 6.8, u * 2, 0, 0.4);
    box('#6a4a2e', x - u * 3.2, floor - u * 9.5, u * 6.4, u * 9.5, u * 1.3); for (const f of [0.16, 0.5, 0.84]) box('#26221f', x - u * 3.3, floor - u * 9.5 * f - u * 0.3, u * 6.6, u * 0.6);
    for (let i = 1; i < 4; i++) line('rgba(30,18,10,0.5)', thin, x - u * 3.2 + i * u * 1.6, floor - u * 9.3, x - u * 3.2 + i * u * 1.6, floor - u * 0.2);
    oval('#7a5838', x, floor - u * 9.5, u * 3, u * 0.7);
  }

  // ---- herbs drying overhead
  if (v.ups.has('herb_beam')) for (let i = 0; i < 8; i++) {
    const x = ux * (76 + i * 2.6), len = u * (2 + 2.2 * hash(i + 77)), col = ['#55683f', '#6b6a3c', '#4a5b45', '#7a6a48'][i % 4];
    line('#b8a987', thin, x, top, x, top + len);
    poly(col, x - u * 0.5, top + len, x + u * 0.5, top + len, x + u * 1.3, top + len + u * 4.4, x, top + len + u * 5.2, x - u * 1.3, top + len + u * 4.4);
    line('rgba(0,0,0,0.25)', thin, x, top + len, x, top + len + u * 4.8);
  }

  // ---- rug before the fire
  { const x = hx - hw * 0.34, y = floor + u * 11.5, rx = ux * 27, ry = u * 6.2; oval('rgba(0,0,0,0.35)', x, y + u * 0.6, rx * 1.02, ry * 1.05); oval('#6c2b25', x, y, rx, ry); ctx.strokeStyle = '#b89868'; ctx.lineWidth = u * 0.6; ctx.beginPath(); ctx.ellipse(x, y, rx * 0.86, ry * 0.8, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = '#3d4a44'; ctx.lineWidth = u * 0.5; ctx.beginPath(); ctx.ellipse(x, y, rx * 0.68, ry * 0.58, 0, 0, 7); ctx.stroke(); poly('#b89868', x - rx * 0.28, y, x, y - ry * 0.34, x + rx * 0.28, y, x, y + ry * 0.34); poly('#6c2b25', x - rx * 0.14, y, x, y - ry * 0.17, x + rx * 0.14, y, x, y + ry * 0.17); }

  // ---- chairs, or the people in them
  const seatX = hx - hw * 0.62;
  const chair = (x: number, y: number): void => {
    oval('rgba(0,0,0,0.35)', x + u * 3, y, u * 4.6, u * 0.9);
    box('#452c1a', x, y - u * 14, u * 1.1, u * 14); box('#452c1a', x + u * 5.2, y - u * 6, u * 1, u * 6);
    box('#5a3b22', x, y - u * 6.4, u * 6.4, u * 1.1, u * 0.3); box('#452c1a', x + u * 0.6, y - u * 2.6, u * 5, u * 0.6);
    for (const f of [9, 11.4, 13.4]) box('#5a3b22', x - u * 0.2, y - u * f, u * 1.5, u * 1);
    box('rgba(255,225,180,0.14)', x + u * 0.8, y - u * 14, u * 0.3, u * 7.6);
  };
  if (v.people === 0) { chair(seatX - u * 11, floor + u * 5); if (v.ups.has('second_chair')) chair(seatX - u * 24, floor + u * 7.5); }
  ctx.fillStyle = '#1c1612';
  for (let i = 0; i < Math.min(5, v.people); i++) sitter(seatX - u * (7 + i * 10), floor + u * (1.4 + (i % 2) * 2.6), u, 1);

  ctx.clearRect(wr.x, wr.y, wr.w, wr.h);
}

function cabin(v: View): void {
  const g = geo(), { u, floor, wr, door, hx, oh, ob } = g;
  const lit = cl(v.heat / 75) * (v.banked ? 0.45 : 1);
  const flick = motion ? 0.88 + 0.12 * (0.6 * vn(now * 4.7) + 0.4 * vn(now * 12.3)) : 1;
  const tint = cueT('bluefire') ? 'blue' : v.color;

  // the clearing through the glass, then the room around it
  outside(v, wr, 'clearing');
  glass(v, g, lit);
  ctx.drawImage(roomLayer(v, g), 0, 0);

  // light: what the day lends through the window, and what the fire gives
  const amb: RGB = mix([0.06, 0.066, 0.08], [0.34, 0.35, 0.36], v.day);
  if (v.lamp) { amb[0] += 0.05; amb[1] += 0.035; amb[2] += 0.015; }
  const fl = FIRELIGHT[tint] ?? FIRELIGHT.none, I = (v.heat <= 0 ? 0 : v.heat < 13 ? 0.1 + v.heat * 0.006 : 0.3 + lit * 0.62) * flick;
  const at = (f: number): string => `rgb(${Math.min(255, (amb[0] + fl[0] * I * f) * 255) | 0},${Math.min(255, (amb[1] + fl[1] * I * f) * 255) | 0},${Math.min(255, (amb[2] + fl[2] * I * f) * 255) | 0})`;
  const fy = ob - oh * 0.35, lm = ctx.createRadialGradient(hx, fy, 0, hx, fy, H * (0.75 + lit * 0.85));
  lm.addColorStop(0, at(1)); lm.addColorStop(0.16, at(0.74)); lm.addColorStop(0.38, at(0.38)); lm.addColorStop(0.68, at(0.12)); lm.addColorStop(1, at(0));
  ctx.save();
  ctx.beginPath(); ctx.rect(-20, -20, W + 40, H + 40); ctx.rect(wr.x, wr.y, wr.w, wr.h); ctx.clip('evenodd');
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = lm; ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.restore();

  // sash bars, dark against the sky with the fire on their near edge
  ctx.strokeStyle = css(mix([6, 5, 4], [96, 64, 40], cl(amb[0] * 1.2 + I * 0.25))); ctx.lineWidth = u * 0.9; ctx.strokeRect(wr.x, wr.y, wr.w, wr.h);
  ctx.lineWidth = u * 0.75; ctx.beginPath(); ctx.moveTo(wr.x + wr.w / 2, wr.y); ctx.lineTo(wr.x + wr.w / 2, wr.y + wr.h); ctx.moveTo(wr.x, wr.y + wr.h / 2); ctx.lineTo(wr.x + wr.w, wr.y + wr.h / 2); ctx.stroke();
  if (I > 0.2) { ctx.strokeStyle = `rgba(255,170,90,${0.18 * I})`; ctx.lineWidth = Math.max(1, u * 0.2); ctx.beginPath(); ctx.moveTo(wr.x + wr.w / 2 + u * 0.4, wr.y); ctx.lineTo(wr.x + wr.w / 2 + u * 0.4, wr.y + wr.h); ctx.moveTo(wr.x, wr.y + wr.h / 2 + u * 0.4); ctx.lineTo(wr.x + wr.w, wr.y + wr.h / 2 + u * 0.4); ctx.stroke(); }
  if (v.lamp) {
    const lx = wr.x + wr.w * 0.76, ly = wr.y + wr.h;
    ctx.fillStyle = '#17120e'; ctx.fillRect(lx - u * 1.4, ly - u * 1.2, u * 2.8, u * 1.2); ctx.fillRect(lx - u * 0.9, ly - u * 5.6, u * 1.8, u * 0.5);
    ctx.fillStyle = 'rgba(255,210,140,0.28)'; ctx.fillRect(lx - u * 1, ly - u * 5.1, u * 2, u * 3.9);
    lightPool(lx, ly - u * 3, H * 0.34, '240,180,90', 0.34 * flick);
    ctx.fillStyle = 'rgba(255,226,160,0.96)'; ctx.beginPath(); ctx.ellipse(lx, ly - u * 2.7, u * 0.6, u * (1.3 + 0.2 * vn(now * 6)), 0, 0, 7); ctx.fill();
  }
  const kn = cueT('knock');
  if (kn) { ctx.strokeStyle = `rgba(220,200,160,${0.5 * env(kn)})`; ctx.lineWidth = u * 0.6; ctx.strokeRect(door.x - u, door.y - u, door.w + u * 2, door.h + u); }

  fire(v, g, flick);

  if (v.heat > 0) lightPool(hx, fy, H * (0.3 + lit * 0.75) * (0.97 + 0.03 * flick), tint === 'blue' ? '90,140,255' : tint === 'green' ? '90,200,110' : '255,150,60', (v.heat < 13 ? 0.07 : 0.1 + lit * 0.16) * flick);
  const m = cueT('moths');
  if (m) { ctx.fillStyle = `rgba(255,170,80,${0.9 * env(m)})`; for (let i = 0; i < 14; i++) { const a = now * (0.8 + hash(i) * 1.4) + i, rr = H * (0.07 + 0.12 * hash(i + 3)); ctx.fillRect(hx + Math.cos(a) * rr * 1.5, floor - oh * 0.8 + Math.sin(a * 1.3) * rr, u * 0.7, u * 0.7); } }
  if (!v.stoked) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H); }
}

/** Cellars, tunnels, the mine, the inside of the train: dark places with one source of light. */
function under(v: View): void {
  const u = H * 0.01, floor = H * 0.8;
  const lit = v.light ? 0.5 : 0.12;
  const wall: RGB = mix([2, 2, 3], v.kind === 'train' ? [44, 36, 30] : [38, 38, 36], lit), dark: RGB = mix([0, 0, 0], [16, 15, 14], lit);
  ctx.fillStyle = css(wall); ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = css(dark); ctx.fillStyle = css(dark);
  if (v.kind === 'tunnel' || v.kind === 'mine') {
    for (let i = 0; i < 7; i++) {
      const p = i / 7, s = 1 - p * 0.86, cx = W / 2, cy = H * 0.56;
      ctx.fillStyle = css(mix(wall, [0, 0, 0], p * 0.95));
      ctx.beginPath(); ctx.moveTo(cx - W * 0.42 * s, cy + H * 0.5 * s); ctx.lineTo(cx - W * 0.42 * s, cy - H * 0.1 * s); ctx.quadraticCurveTo(cx, cy - H * (v.kind === 'mine' ? 0.5 : 0.85) * s, cx + W * 0.42 * s, cy - H * 0.1 * s); ctx.lineTo(cx + W * 0.42 * s, cy + H * 0.5 * s); ctx.fill();
      if (v.kind === 'mine' && i < 5) { ctx.fillStyle = css(dark); ctx.fillRect(cx - W * 0.4 * s, cy - H * 0.26 * s, W * 0.8 * s, u * 2.4 * s); ctx.fillRect(cx - W * 0.4 * s, cy - H * 0.26 * s, u * 2.4 * s, H * 0.8 * s); ctx.fillRect(cx + W * 0.4 * s - u * 2.4 * s, cy - H * 0.26 * s, u * 2.4 * s, H * 0.8 * s); }
    }
    ctx.strokeStyle = css(mix(wall, [90, 90, 90], 0.2)); ctx.lineWidth = u * 0.6;
    ctx.beginPath(); ctx.moveTo(W * 0.3, H); ctx.lineTo(W * 0.485, H * 0.62); ctx.moveTo(W * 0.7, H); ctx.lineTo(W * 0.515, H * 0.62); ctx.stroke();
    if (v.kind === 'mine') { ctx.fillStyle = 'rgba(40,60,66,0.5)'; ctx.fillRect(0, H * 0.86, W, H * 0.14); }
  } else if (v.kind === 'train') {
    for (let i = 0; i < 6; i++) { const x = W * (0.06 + i * 0.16), ww = W * 0.11; outside(v, { x, y: H * 0.2, w: ww, h: H * 0.3 }, 'rail'); ctx.strokeStyle = css(dark); ctx.lineWidth = u * 1.2; ctx.strokeRect(x, H * 0.2, ww, H * 0.3); }
    ctx.fillStyle = css(dark);
    for (let i = 0; i < 6; i++) { const x = W * (0.03 + i * 0.16); ctx.fillRect(x, floor - u * 16, u * 2, u * 16); ctx.fillRect(x, floor - u * 7, W * 0.07, u * 2.4); }
    ctx.fillRect(0, floor, W, H - floor);
  } else {
    for (let i = 0; i < 9; i++) { const y = (i / 9) * floor; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); for (let j = 0; j < 16; j++) { const x = (j + (i % 2) * 0.5) * (W / 15); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + floor / 9); ctx.stroke(); } }
    ctx.fillRect(0, floor, W, H - floor);
    for (let i = 0; i < 6; i++) ctx.fillRect(W * 0.08 + i * u * 4, floor - (6 - i) * u * 5, u * 4.2, (6 - i) * u * 5);
    ctx.fillStyle = css(mix(wall, [90, 80, 70], 0.3)); ctx.fillRect(W * 0.55, floor - u * 5, W * 0.16, u * 5);
    lightPool(W * 0.63, floor - u * 5, H * 0.5, '255,140,60', 0.1 + 0.03 * Math.sin(now * 2));
  }
  if (v.light) lightPool(W * 0.5, H * 0.75, H * 0.9, '235,160,80', 0.22 * (0.93 + 0.07 * Math.sin(now * 9)));
  const f = cueT('figure') ?? cueT('eyes');
  if (f) { const a = env(f); ctx.fillStyle = f.id === 'eyes' ? `rgba(214,222,190,${a})` : `rgba(0,0,0,${a})`; if (f.id === 'eyes') { ctx.beginPath(); ctx.arc(W * 0.49, H * 0.56, u * 0.5, 0, 7); ctx.arc(W * 0.515, H * 0.56, u * 0.5, 0, 7); ctx.fill(); } else { ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.5, u * 1.4, u * 1.9, 0, 0, 7); ctx.fill(); ctx.fillRect(W * 0.5 - u * 2, H * 0.52, u * 4, H * 0.2); } }
}
