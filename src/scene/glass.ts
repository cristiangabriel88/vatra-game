// The glass itself: rain beading and running down it, frost creeping in from the corners, snow lying on the
// sill outside. A transparent layer the light pass lays over the view through the window.
import { hash, vn } from './materials';

interface Drop { x: number; y: number; r: number; run: boolean; s: number; v: number; trail: number[] }
const drops: Drop[] = [];
/** How many steps of fade a trail is drawn in. */
const BANDS = 4;

export interface GlassState {
  /** How hard it rains against the window, 0..1. */
  rain: number;
  frost: boolean; snow: boolean;
  /** Daylight 0..1, and how bright the room behind the glass is 0..1: beads catch one or the other. */
  day: number; lit: number;
}

/** Paint the glass layer for this frame. `u` is the room's unit, so beads keep their size when the picture does. */
export function paintGlass(cv: HTMLCanvasElement, u: number, st: GlassState, now: number, dt: number, motion: boolean): void {
  const ctx = cv.getContext('2d')!, w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h);
  const level = st.rain, catchLight = 0.35 + 0.65 * Math.max(st.day, st.lit * 0.6);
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
        const sv = vn(now * 1.2 + d.s), tv = (sv < 0.36 ? 0 : (sv - 0.36) / 0.64) * (0.3 + 0.55 * level) * (0.5 + d.r * 0.6);
        d.v += (tv - d.v) * Math.min(1, dt * 5);
        const dy = d.v * dt;
        d.y += dy; d.x += (vn(d.y * 16 + d.s * 3) - 0.5) * dy * 0.6; d.r -= dy * 0.25;
        if (!d.trail.length || d.y - d.trail[d.trail.length - 1] > 0.012) { d.trail.push(d.x, d.y); if (d.trail.length > 44) d.trail.splice(0, 2); }
        for (let j = drops.length - 1; j >= 0; j--) {
          const o = drops[j];
          if (o === d || o.run) continue;
          if (Math.abs(o.x - d.x) * w < (o.r + d.r) * u * 0.6 && Math.abs(o.y - d.y) * h < (o.r + d.r) * u * 0.7) { d.r = Math.min(1.5, d.r + o.r * 0.35); drops.splice(j, 1); if (j < i) i--; }
        }
      }
    }
    const X = (x: number): number => x * w, Y = (y: number): number => y * h, rad = (r: number): number => Math.max(0.8, r * u * 0.62);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // each trail thins and fades towards its old end: drawn as a few joined runs, one per band of fade, not a stroke per step
    for (const d of drops) {
      const n = d.trail.length / 2;
      if (!n) continue;
      const pt = (p: number): [number, number] => (p < n ? [X(d.trail[p * 2]), Y(d.trail[p * 2 + 1])] : [X(d.x), Y(Math.min(d.y, 1.05))]);
      for (let b = 0; b < BANDS; b++) {
        const p0 = Math.floor((b * n) / BANDS), p1 = Math.floor(((b + 1) * n) / BANDS);
        if (p1 <= p0) continue;
        const k = (p1 + 0.5) / n;
        ctx.strokeStyle = `rgba(190,208,218,${(0.05 + 0.2 * k) * catchLight})`; ctx.lineWidth = rad(d.r) * (0.5 + 0.7 * k);
        ctx.beginPath(); ctx.moveTo(...pt(p0));
        for (let p = p0 + 1; p <= p1; p++) ctx.lineTo(...pt(p));
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
    // beads: body, shadow under, glint on top
    ctx.fillStyle = `rgba(185,205,216,${(0.2 + st.day * 0.08) * catchLight})`; ctx.beginPath();
    for (const d of drops) if (d.y <= 1.03) { const r = rad(d.r); ctx.moveTo(X(d.x) + r, Y(d.y)); ctx.ellipse(X(d.x), Y(d.y), r, r * (d.run ? 1.35 : 1.1), 0, 0, 7); }
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath();
    for (const d of drops) if (d.y <= 1.03 && d.r > 0.45) { const r = rad(d.r); ctx.moveTo(X(d.x) + r * 0.8, Y(d.y) + r * 0.55); ctx.ellipse(X(d.x), Y(d.y) + r * 0.55, r * 0.8, r * 0.45, 0, 0, Math.PI); }
    ctx.fill();
    ctx.fillStyle = `rgba(240,246,250,${(0.22 + st.day * 0.2) * catchLight})`;
    for (const d of drops) if (d.y <= 1.03) { const r = rad(d.r), s = Math.max(1, r * 0.3); ctx.fillRect(X(d.x) - r * 0.4, Y(d.y) - r * 0.55, s, s); }
  }
  // frost creeping in from the corners
  if (st.frost || st.snow) {
    for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const x = cx * w, y = cy * h, r = w * (0.42 + 0.1 * hash(cx * 2 + cy + 5));
      const fr = ctx.createRadialGradient(x, y, 0, x, y, r);
      fr.addColorStop(0, `rgba(215,226,232,${0.34 * catchLight})`); fr.addColorStop(0.6, `rgba(215,226,232,${0.1 * catchLight})`); fr.addColorStop(1, 'rgba(215,226,232,0)');
      ctx.fillStyle = fr; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = `rgba(230,238,242,${0.2 * catchLight})`; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const a = (0.1 + hash(i + cx * 9 + cy * 31) * 1.37) * (cy ? -1 : 1), dir = cx ? Math.PI - a : a, len = r * (0.3 + 0.5 * hash(i * 3 + cx + cy * 7));
        const ex = x + Math.cos(dir) * len, ey = y + Math.sin(dir) * len;
        ctx.moveTo(x, y); ctx.lineTo(ex, ey);
        ctx.moveTo(x + (ex - x) * 0.6, y + (ey - y) * 0.6); ctx.lineTo(x + (ex - x) * 0.6 + Math.cos(dir + 0.9) * len * 0.2, y + (ey - y) * 0.6 + Math.sin(dir + 0.9) * len * 0.2);
      }
      ctx.stroke();
    }
  }
}
