// Cues: brief visual events the story sends (lightning, a figure at the treeline, a knock that shakes the door).
// One clock for every scene, so a cue keeps running when the picture changes from one place to another.
export interface Cue { id: string; t0: number; dur: number; seed: number }

const DUR: Record<string, number> = { figure: 7, eyes: 5, stag: 8, knock: 1.4, moths: 10, shadow: 3, bluefire: 9, lightfar: 8, shake: 0.7 };
/** The running cues, the lightning still in the sky, and the scene clock (seconds, the frame timer's). */
export const C = { list: [] as Cue[], flash: 0, now: performance.now() / 1000 };

export function addCue(id: string): void {
  if (id === 'flash') { C.flash = 1; return; }
  C.list.push({ id, t0: performance.now() / 1000, dur: DUR[id] ?? 4, seed: Math.random() });
}
/** Once a frame: finished cues are forgotten and lightning fades. */
export function tickCues(now: number, dt: number): void {
  C.now = now;
  C.list = C.list.filter((c) => now - c.t0 < c.dur);
  C.flash = C.flash > 0.01 ? C.flash * Math.pow(0.8, dt * 30) : 0;
}
export const cueT = (id: string): Cue | undefined => C.list.find((c) => c.id === id);
/** How strongly a cue shows: quick to come, slower to go. */
export const env = (c: Cue): number => { const p = (C.now - c.t0) / c.dur; return Math.max(0, Math.min(1, Math.min(p * 5, (1 - p) * 4))); };
/** How strongly a running cue shows right now, 0 when it is not running. */
export const cueLevel = (id: string): number => { const c = cueT(id); return c ? env(c) : 0; };
/** How far through a running cue is, 0..1, or -1 when it is not running. */
export const cuePhase = (id: string): number => { const c = cueT(id); return c ? (C.now - c.t0) / c.dur : -1; };
