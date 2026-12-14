// The painter, off the main thread. Painting a room or a stretch of country takes a good fraction of a second
// on a slow machine; done here, the page keeps answering and the fire keeps moving while the new picture is made.
// The engine sends a model, this paints it and sends the layers back as bitmaps, ready for the card.
import type { CabinModel } from './derive';
import { makeSurf, type Surf } from './materials';
import { makeOSurf, paintOut, type OSurf, type OutModel } from './outdoor';
import type { RoomModel } from './room';
import { cabinGeo, paintCabin } from './scenes/cabin';
import { paintRoom } from './scenes/rooms';

export type PaintJob =
  | { kind: 'cabin'; key: string; w: number; h: number; model: CabinModel; notches: number }
  | { kind: 'out'; key: string; w: number; h: number; model: OutModel }
  | { kind: 'room'; key: string; w: number; h: number; model: RoomModel };

let surf: Surf | null = null, osurf: OSurf | null = null, rsurf: Surf | null = null;
const bits = (cs: CanvasRenderingContext2D[]): ImageBitmap[] => cs.map((c) => (c.canvas as unknown as OffscreenCanvas).transferToImageBitmap());

self.onmessage = (e: MessageEvent<PaintJob>): void => {
  const j = e.data, t0 = performance.now();
  try {
    if (j.kind === 'cabin') {
      if (!surf || surf.w !== j.w || surf.h !== j.h) surf = makeSurf(j.w, j.h);
      const geo = cabinGeo(j.w, j.h), painted = paintCabin(surf, geo, j.model, j.notches);
      const bm = bits([surf.c, surf.r, surf.s]);
      postMessage({ kind: j.kind, key: j.key, geo, painted, bm, ms: performance.now() - t0 }, { transfer: bm });
    } else if (j.kind === 'room') {
      if (!rsurf || rsurf.w !== j.w || rsurf.h !== j.h) rsurf = makeSurf(j.w, j.h);
      const painted = paintRoom(rsurf, j.model);
      const bm = bits([rsurf.c, rsurf.r, rsurf.s]);
      postMessage({ kind: j.kind, key: j.key, painted, bm, ms: performance.now() - t0 }, { transfer: bm });
    } else {
      if (!osurf || osurf.w !== j.w || osurf.h !== j.h) osurf = makeOSurf(j.w, j.h);
      const painted = paintOut(osurf, j.model);
      const bm = bits([osurf.c, osurf.r, osurf.s, osurf.x]);
      postMessage({ kind: j.kind, key: j.key, painted, bm, ms: performance.now() - t0 }, { transfer: bm });
    }
  } catch (err) {
    postMessage({ kind: j.kind, key: j.key, error: String(err) });
  }
};
