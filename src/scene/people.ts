// People in the room: whoever lives here and is not out at their work, and whoever has come to visit today.
// Each one is recognisable by what the story says about them: a lambskin hat, a scarf with roses, a rifle.
import { castShadow, fill, groove, oval, poly, ramp, rect, shape, tint, W, type Surf } from './materials';
import { dome } from './objects';

type RGB = [number, number, number];
export interface Figure {
  coat: RGB; skin: RGB; hair?: RGB;
  hat: 'none' | 'lambskin' | 'cap' | 'brim' | 'scarf' | 'held';
  /** Breadth and height against an ordinary grown man. */
  bulk: number; tall: number;
  /** A coat or robe down to the shins. */
  long?: boolean;
  boots?: RGB;
  extra?: 'pipe' | 'rifle' | 'lamp' | 'glasses' | 'child';
}
const LOOKS: Record<string, Figure> = {
  anca: { coat: [50, 48, 54], skin: [196, 160, 136], hair: [36, 28, 24], hat: 'none', bulk: 0.86, tall: 0.95 },
  bogdan: { coat: [92, 74, 52], skin: [168, 126, 98], hat: 'lambskin', bulk: 0.95, tall: 0.9, extra: 'pipe' },
  costin: { coat: [58, 62, 56], skin: [190, 150, 124], hair: [52, 40, 30], hat: 'cap', bulk: 0.78, tall: 1 },
  dorin: { coat: [68, 60, 46], skin: [176, 134, 106], hair: [44, 36, 30], hat: 'brim', bulk: 1.28, tall: 1.05, extra: 'rifle' },
  ilinca: { coat: [104, 104, 102], skin: [200, 166, 142], hair: [72, 52, 36], hat: 'none', bulk: 0.84, tall: 0.95 },
  lia: { coat: [92, 56, 50], skin: [204, 170, 146], hair: [122, 86, 52], hat: 'none', bulk: 0.84, tall: 0.95, long: true },
  nobody: { coat: [20, 20, 24], skin: [218, 214, 208], hair: [28, 26, 26], hat: 'held', bulk: 0.94, tall: 1.1, long: true },
  petra: { coat: [60, 56, 64], skin: [196, 164, 140], hair: [156, 152, 146], hat: 'none', bulk: 0.9, tall: 1, boots: [96, 90, 80] },
  radu: { coat: [32, 42, 62], skin: [182, 140, 112], hair: [122, 118, 112], hat: 'none', bulk: 1, tall: 1, extra: 'lamp' },
  simion: { coat: [70, 76, 62], skin: [190, 160, 136], hair: [152, 152, 148], hat: 'none', bulk: 0.84, tall: 1.12, long: true, extra: 'glasses' },
  tudora: { coat: [40, 36, 40], skin: [184, 146, 118], hat: 'scarf', bulk: 1.2, tall: 0.94, extra: 'child' },
  vasile: { coat: [84, 74, 60], skin: [146, 104, 78], hat: 'lambskin', bulk: 0.8, tall: 0.8 },
};
const MATEI: Figure = { coat: [70, 64, 56], skin: [196, 158, 130], hair: [60, 44, 32], hat: 'none', bulk: 0.5, tall: 0.55 };
const ANYONE: Figure = { coat: [62, 58, 52], skin: [186, 148, 122], hair: [60, 48, 38], hat: 'none', bulk: 0.9, tall: 1 };
export const figureOf = (id: string): Figure => LOOKS[id] ?? ANYONE;

const rgb = (c: RGB, k = 1): string => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
export interface Drawn { x: number; y: number; w: number; h: number; glow?: [number, number] }

function head(s: Surf, F: Figure, hx: number, hy: number, r: number, dir: number, u: number): void {
  if (F.hair && F.hat !== 'scarf') fill(s, oval(hx - dir * r * 0.2, hy - r * 0.1, r * 1.05, r * 1.08), { col: rgb(F.hair), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.8 });
  fill(s, oval(hx + dir * r * 0.12, hy + r * 0.05, r * 0.86, r), { col: rgb(F.skin, 0.72), lift: 0.84, grain: 0.3 });
  dome(s, hx + dir * r * 0.12, hy + r * 0.05, r * 0.86, r, 0.35);
  // the face turned toward what they are looking at: a nose, a dark eye, the jaw in shadow
  fill(s, poly(hx + dir * r * 0.9, hy - r * 0.1, hx + dir * r * 1.12, hy + r * 0.28, hx + dir * r * 0.86, hy + r * 0.34), { col: rgb(F.skin, 0.66), lift: 0.9 });
  fill(s, oval(hx - dir * r * 0.1, hy + r * 0.15, r * 0.18, r * 0.26), { col: rgb(F.skin, 0.55), lift: 0.8 });
  fill(s, oval(hx + dir * r * 0.55, hy - r * 0.08, r * 0.1, r * 0.07), { col: 'rgb(20,16,14)', lift: 0.7 });
  tint(s, oval(hx + dir * r * 0.12, hy + r * 0.05, r * 0.86, r), ramp(s.c, hx - dir * r, 0, hx + dir * r, 0, [0, W(0.55)], [0.7, '#fff'], [1, W(0.9)]));
  if (F.hat === 'lambskin') {
    fill(s, rect(hx - r * 0.95, hy - r * 1.75, r * 1.9, r * 1.1, r * 0.3), { col: 'rgb(34,30,28)', mat: 'cloth', sx: u * 0.8, sy: u * 0.8, lift: 0.86, grain: 1.4 });
  } else if (F.hat === 'cap') {
    fill(s, oval(hx - dir * r * 0.05, hy - r * 0.62, r * 0.98, r * 0.52), { col: rgb(F.coat, 0.8), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
    fill(s, poly(hx + dir * r * 0.4, hy - r * 0.55, hx + dir * r * 1.45, hy - r * 0.42, hx + dir * r * 0.4, hy - r * 0.3), { col: rgb(F.coat, 0.7), lift: 0.88 });
  } else if (F.hat === 'brim') {
    fill(s, rect(hx - r * 1.55, hy - r * 0.62, r * 3.1, r * 0.26, r * 0.1), { col: 'rgb(40,34,28)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.9 });
    fill(s, rect(hx - r * 0.85, hy - r * 1.45, r * 1.7, r * 0.9, r * 0.25), { col: 'rgb(44,38,32)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
  } else if (F.hat === 'scarf') {
    // black, with roses: worn knotted under the chin, falling to the shoulders
    fill(s, (g) => { g.moveTo(hx - r * 1.15, hy + r * 1.3); g.quadraticCurveTo(hx - r * 1.35, hy - r * 1.35, hx + dir * r * 0.2, hy - r * 1.2); g.quadraticCurveTo(hx + dir * r * 1.15, hy - r * 0.9, hx + dir * r * 0.8, hy + r * 0.2); g.lineTo(hx + dir * r * 0.3, hy + r * 1.4); g.closePath(); }, { col: 'rgb(22,20,22)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
    for (let i = 0; i < 5; i++) fill(s, oval(hx - dir * r * (0.7 - (i % 3) * 0.35), hy - r * (0.6 - i * 0.38), r * 0.16, r * 0.13), { col: i % 2 ? 'rgb(150,40,46)' : 'rgb(170,60,60)', lift: 0.88 });
    fill(s, oval(hx + dir * r * 0.4, hy + r * 0.1, r * 0.55, r * 0.68), { col: rgb(F.skin, 0.72), lift: 0.86 });
    dome(s, hx + dir * r * 0.4, hy + r * 0.1, r * 0.55, r * 0.68, 0.35);
    fill(s, oval(hx + dir * r * 0.6, hy - r * 0.06, r * 0.09, r * 0.06), { col: 'rgb(20,16,14)', lift: 0.7 });
  } else if (F.hair && F.hair[0] > 140) {
    fill(s, oval(hx - dir * r * 0.75, hy - r * 0.55, r * 0.36, r * 0.32), { col: rgb(F.hair), mat: 'cloth', sx: u, sy: u, lift: 0.86 }); // grey hair, pinned up
  }
}

/** Someone sitting: (x, y) is under the hips on the floor, `seat` how high they sit, `dir` the way they face. */
export function seated(s: Surf, id: string, x: number, y: number, seat: number, dir: number, u: number, fx: number, F = figureOf(id)): Drawn {
  const k = F.tall, b = F.bulk, hipY = y - seat, sh = u * 12.5 * k, tw = u * 5.4 * b, r = u * 2.25 * k;
  const knee = x + dir * u * 7 * k, lean = dir * u * 1.6;
  castShadow(s, x + dir * u * 2, y, u * 9 * b, sh + seat, fx, 0.6);
  const boot = F.boots ? rgb(F.boots) : 'rgb(30,26,22)';
  // legs: thigh along the seat, shin down to the boards
  const legW = u * 2.5 * b, shinX = knee - dir * legW * 0.5;
  fill(s, rect(Math.min(shinX, shinX + dir * legW), hipY, legW, seat - u * 0.8), { col: 'rgb(42,38,34)', mat: 'cloth', sx: u * 2, sy: u * 3, lift: 0.82 });
  fill(s, (g) => { g.moveTo(knee - dir * legW * 0.2, y - u * 1.2); g.lineTo(knee + dir * u * 2.4, y - u * 0.4); g.lineTo(knee + dir * u * 2.4, y); g.lineTo(knee - dir * legW * 0.7, y); g.closePath(); }, { col: boot, mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
  // the coat: over the thighs, and to the shins when it is long
  const coat = rgb(F.coat), lap = poly(x - dir * tw * 0.45, hipY - u * 1.4, knee + dir * u * 0.8, hipY - u * 1.4, knee + dir * u * 1, hipY + u * 1.6, x - dir * tw * 0.5, hipY + u * 1.6);
  fill(s, lap, { col: coat, mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.84 });
  if (F.long) fill(s, poly(knee - dir * u * 2.6, hipY, knee + dir * u * 1.2, hipY, knee + dir * u * 1.4, y - seat * 0.35, knee - dir * u * 2.2, y - seat * 0.32), { col: rgb(F.coat, 0.92), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.8 });
  // the body, leaning a little toward what they face
  const torso = (g: CanvasRenderingContext2D): void => {
    g.moveTo(x - dir * tw * 0.55, hipY + u * 1.2); g.lineTo(x + dir * tw * 0.5, hipY + u * 1.2);
    g.quadraticCurveTo(x + dir * tw * 0.62 + lean, hipY - sh * 0.5, x + dir * tw * 0.36 + lean, hipY - sh);
    g.lineTo(x - dir * tw * 0.4 + lean, hipY - sh); g.quadraticCurveTo(x - dir * tw * 0.62 + lean * 0.5, hipY - sh * 0.5, x - dir * tw * 0.55, hipY + u * 1.2); g.closePath();
  };
  fill(s, torso, { col: coat, mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.88 });
  shape(s, rect(x - tw, hipY - sh, tw * 2 + Math.abs(lean), sh + u * 1.2), ramp(s.r, x - dir * tw, 0, x + dir * tw, 0, [0, W(0.62)], [0.55, '#fff'], [1, W(0.72)]));
  tint(s, rect(x - tw, hipY - sh, tw * 2 + Math.abs(lean), sh + u * 1.2), ramp(s.c, x - dir * tw, 0, x + dir * tw, 0, [0, W(0.6)], [0.6, '#fff'], [1, W(0.86)]));
  groove(s, [x + dir * tw * 0.42 + lean * 0.8, hipY - sh * 0.85, x + dir * tw * 0.5, hipY], Math.max(1, u * 0.14), 0.4, 0.4);
  // the near arm, the hand resting on the knee
  const shX = x + dir * tw * 0.05 + lean, shY = hipY - sh * 0.86;
  fill(s, poly(shX - u * 1.1, shY, shX + u * 1.1, shY, x + dir * u * 2.2, hipY - u * 1.2, x + dir * u * 0.2, hipY - u * 0.4), { col: rgb(F.coat, 0.86), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.92 });
  fill(s, poly(x + dir * u * 0.2, hipY - u * 2.2, x + dir * u * 2.2, hipY - u * 2.4, knee - dir * u * 0.4, hipY - u * 2.2, knee - dir * u * 0.6, hipY - u * 0.8, x + dir * u * 0.4, hipY - u * 0.6), { col: rgb(F.coat, 0.84), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.93 });
  fill(s, oval(knee - dir * u * 0.2, hipY - u * 1.5, u * 1.05 * b, u * 0.8), { col: rgb(F.skin, F.hat === 'held' ? 0.9 : 0.68), lift: 0.92 });
  // head and neck
  const hx = shX + dir * u * 0.7, hy = shY - r * 1.25;
  fill(s, rect(hx - u * 0.8, shY - r * 0.6, u * 1.6, r * 0.7), { col: rgb(F.skin, 0.5), lift: 0.8 });
  head(s, F, hx, hy, r, dir, u);
  let glow: [number, number] | undefined;
  if (F.extra === 'pipe') { const px = hx + dir * r * 0.9, py = hy + r * 0.5; groove(s, [px, py, px + dir * u * 1.8, py + u * 0.6], Math.max(1, u * 0.32), 0.9, 0.2); fill(s, rect(px + dir * u * 1.6 - u * 0.4, py + u * 0.1, u * 0.8, u * 1.1, u * 0.2), { col: 'rgb(46,32,24)', lift: 0.85 }); glow = [px + dir * u * 2, py + u * 0.2]; }
  if (F.extra === 'glasses') { s.c.strokeStyle = 'rgba(200,196,180,0.7)'; s.c.lineWidth = Math.max(1, u * 0.14); s.c.beginPath(); s.c.ellipse(hx + dir * r * 0.58, hy - r * 0.08, r * 0.24, r * 0.18, 0, 0, 7); s.c.stroke(); }
  if (F.hat === 'held') { const cx = knee - dir * u * 2.4; fill(s, oval(cx, hipY - u * 2.3, u * 3, u * 0.5), { col: 'rgb(18,18,20)', lift: 0.95 }); fill(s, rect(cx - u * 1.6, hipY - u * 4.2, u * 3.2, u * 2, u * 0.5), { col: 'rgb(22,22,24)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.93 }); }
  if (F.extra === 'rifle') { const rx = x - dir * tw * 1.1; groove(s, [rx, y, rx + dir * u * 2.4, y - u * 26], Math.max(1, u * 0.5), 0.95, 0.15); fill(s, poly(rx - u * 0.9, y, rx + u * 0.9, y, rx + dir * u * 0.9 + u * 0.4, y - u * 8, rx + dir * u * 0.7 - u * 0.4, y - u * 8), { col: 'rgb(70,44,26)', mat: 'wood', sx: u * 3, sy: u * 9, rot: 1.57, lift: 0.86 }); }
  if (F.extra === 'lamp') { const lx = knee + dir * u * 4; fill(s, rect(lx - u * 1.3, y - u * 3.8, u * 2.6, u * 3.8, u * 0.3), { col: 'rgb(38,40,42)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.86 }); fill(s, oval(lx, y - u * 2.2, u * 0.7, u * 0.7), { col: 'rgb(120,40,34)', lift: 0.9 }); groove(s, [lx - u * 0.8, y - u * 3.8, lx, y - u * 5, lx + u * 0.8, y - u * 3.8], Math.max(1, u * 0.2), 0.8, 0.3); }
  if (F.extra === 'child') seated(s, 'matei', knee + dir * u * 4.5, y + u * 1.5, u * 0.2, -dir, u, fx, MATEI);
  return { x: Math.min(x - tw, knee + dir * u * 2.6), y: hy - r * 1.8, w: Math.abs(knee + dir * u * 2.6 - (x - dir * tw)) + u, h: y - (hy - r * 1.8), glow };
}

/** Someone asleep on a bed or a bunk, under whatever covers they have; head toward the bedhead at x0. */
export function lying(s: Surf, id: string, x0: number, x1: number, y: number, u: number, F = figureOf(id)): Drawn {
  const r = u * 2.1 * F.tall, len = Math.min(x1 - x0 - u * 2, u * 26 * F.tall);
  fill(s, (g) => { g.moveTo(x0 + r * 2.2, y); g.quadraticCurveTo(x0 + r * 2.4, y - u * 4.2 * F.bulk, x0 + len * 0.45, y - u * 3.8 * F.bulk); g.quadraticCurveTo(x0 + len * 0.8, y - u * 3.2, x0 + len, y - u * 1.4); g.lineTo(x0 + len, y); g.closePath(); }, { col: rgb(F.coat, 0.95), mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.86 });
  shape(s, rect(x0, y - u * 5, len, u * 5), ramp(s.r, 0, y - u * 4.5, 0, y, [0, W(1)], [1, W(0.6)]));
  head(s, F.hat === 'held' || F.hat === 'brim' || F.hat === 'cap' ? { ...F, hat: 'none' } : F, x0 + r * 1.3, y - r * 0.9, r, 1, u);
  return { x: x0, y: y - u * 5.2, w: len, h: u * 5.2 };
}
