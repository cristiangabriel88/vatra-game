// Where things go in a room. A room offers places (a shelf, the floor under the table, a row of pegs) and each
// thing has its own order of preference among them; a place exists only when the furniture it belongs to does.
// Nothing is ever dropped: what fits nowhere else ends up on the open floor, and small things behind a door.
import { ITEM } from '../../content/items';
import { lookOf, sizeOf, type How, type Look } from '../things';

export interface Slot {
  id: string;
  /** The line things stand on (y) and its span (x0..x1), in pixels; `h` the most height it has room for. */
  x0: number; x1: number; y: number; h: number;
  how: How;
  /** Hanging and leaning places: the fixed points things go on (x of each peg, nail or foot). */
  at?: number[];
  /** Behind a door: what goes here is listed, not drawn. */
  hidden?: boolean;
  /** Painting order: 0 on the wall, 1 against the wall on the floor, 2 on or under furniture, 3 the open floor. */
  z: number;
  /** For a second row once the first is full (the open floor). */
  wrap?: number;
  used: number;
  row: number;
}
export interface Put { id: string; n: number; c: number; L: Look; slot: Slot; x: number; y: number; how: How; dir: number; label?: string; target?: string }
export interface Thing { id: string; n: number; c: number; L?: Look; label?: string; target?: string; pref?: string[] }

export const slot = (id: string, x0: number, x1: number, y: number, h: number, z: number, o: Partial<Slot> = {}): Slot =>
  ({ id, x0, x1, y, h, how: 'stand', z, used: 0, row: 0, ...o });

const HERB = new Set(['dried_apple', 'dried_mushroom', 'nettle', 'wild_garlic', 'herbs', 'yarrow', 'willow_bark', 'plantain', 'valerian']);
const HANGS = new Set(['coat', 'hat', 'gloves', 'bag', 'coil', 'cup', 'bundle']);

/** The places a thing would rather be, best first. */
export function prefOf(id: string, L: Look): string[] {
  const food = ITEM[id]?.cat === 'food';
  switch (L.kind) {
    case 'tin': return food ? ['pantry', 'cup_lo', 'cup_hi', 'shelves', 'table', 'hidden'] : ['door_shelf', 'shelves', 'cup_lo', 'hidden'];
    case 'jar': return ['pantry', 'cup_hi', 'cup_lo', 'shelves', 'table', 'hidden'];
    case 'bottle': return ['cup_hi', 'cup_lo', 'shelves', 'pantry', 'door_shelf', 'table', 'hidden'];
    case 'sack': return food ? ['under_table', 'corner', 'under_bed', 'door_floor'] : ['corner', 'under_table', 'door_floor', 'under_bed'];
    case 'heap': return food ? ['pantry', 'table', 'cup_lo', 'shelves', 'hidden'] : ['shelves', 'door_shelf', 'under_table', 'corner', 'hidden'];
    case 'bundle': return HERB.has(id) ? ['herb_beam', 'pantry', 'shelves', 'table', 'hidden'] : L.v === 'fleece' ? ['under_bed', 'corner', 'shelves'] : ['shelves', 'under_bed', 'cup_lo', 'table', 'hidden'];
    case 'slab': return ['meat_safe', 'pantry', 'cup_lo', 'table', 'hidden'];
    case 'loaf': return ['table', 'pantry', 'cup_lo', 'shelves', 'hidden'];
    case 'bowl': return ['table', 'cup_hi', 'shelves', 'hidden'];
    case 'cup': return ['cup_hi', 'table', 'shelves', 'pegs', 'hidden'];
    case 'pot': return ['hook', 'hearth_r', 'hearth_l', 'under_table'];
    case 'bucket': return ['hearth_r', 'door_floor', 'under_table', 'corner'];
    case 'jug': return ['table', 'hearth_r', 'hearth_l', 'under_table'];
    case 'folded': return ['under_bed', 'shelves', 'cup_lo', 'bed_top', 'hidden'];
    case 'roll': return ['under_bed', 'corner', 'bed_top'];
    case 'coat': return ['pegs', 'bed_top'];
    case 'hat': return ['pegs', 'door_shelf', 'bed_top', 'hidden'];
    case 'boots': return ['door_floor', 'under_bed', 'corner'];
    case 'gloves': return ['pegs', 'door_shelf', 'table', 'hidden'];
    case 'bag': return ['pegs', 'door_floor', 'corner', 'under_bed'];
    case 'long': case 'plank': case 'sled': return ['lean_corner', 'lean_door', 'lean_bed'];
    case 'tool': return ['door_shelf', 'shelves', 'table', 'cup_lo', 'hidden'];
    case 'coil': return ['pegs', 'shelves', 'under_bed', 'corner'];
    case 'box': return ['shelves', 'cup_lo', 'door_shelf', 'under_bed', 'hidden'];
    case 'bits': return ['door_shelf', 'cup_hi', 'shelves', 'table', 'hidden'];
    case 'papers': return ['bookshelf', 'table', 'shelves', 'mantel', 'hidden'];
    case 'book': return ['bookshelf', 'shelves', 'table', 'mantel', 'under_bed', 'hidden'];
    case 'lump': return ['shelves', 'under_table', 'corner', 'hidden'];
    case 'trap': return ['under_bed', 'corner'];
    case 'bell': case 'horn': return ['door_shelf', 'shelves', 'mantel', 'table', 'hidden'];
    case 'radio': return ['radio_shelf', 'sill', 'table', 'shelves', 'mantel'];
    case 'camera': return ['shelves', 'mantel', 'table', 'door_shelf', 'hidden'];
    case 'emberpot': return ['hearth_l', 'hearth_r'];
    case 'lantern': return ['table', 'shelves', 'door_shelf'];
    case 'antler': return ['mantel', 'shelves', 'door_shelf', 'hidden'];
    case 'candles': return ['mantel', 'table', 'cup_hi', 'shelves', 'hidden'];
    case 'show': return ['mantel', 'shelves', 'table', 'sill', 'hidden'];
    case 'frame': return ['mantel', 'shelves', 'door_shelf', 'under_table'];
  }
}

/** Find every thing its place. `u` is the room's unit, for gaps and for what counts as small. */
export function allocate(things: Thing[], slots: Map<string, Slot>, u: number): { puts: Put[]; hidden: Thing[] } {
  const puts: Put[] = [], hidden: Thing[] = [];
  const gap = u * 0.5;
  for (const t of things) {
    const L = t.L ?? lookOf(t.id), sz = sizeOf(L, t.n, u);
    let done = false;
    for (const sid of [...(t.pref ?? prefOf(t.id, L)), 'floor']) {
      const sl = slots.get(sid);
      if (!sl) continue;
      if (sl.hidden) { if (sz.h <= sl.h) { hidden.push(t); done = true; break; } continue; }
      if (sl.at) {
        if (sl.used >= sl.at.length) continue;
        // only what has a handle, a loop or a string can hang; over the fire, only the iron pot
        const hangs = sl.id === 'hook' ? L.kind === 'pot' && L.v === 'iron' : HANGS.has(L.kind) || (L.kind === 'slab' && L.v === 'fish') || (L.kind === 'pot' && L.v === 'pan');
        if (sl.how === 'hang' && !hangs) continue;
        const how: How = sl.how;
        puts.push({ ...t, L, slot: sl, x: sl.at[sl.used], y: sl.y, how, dir: sl.used % 2 ? -1 : 1 });
        sl.used++; done = true; break;
      }
      if (sz.h > sl.h) continue;
      const span = sl.x1 - sl.x0;
      if (sl.used + sz.w > span) {
        if (!sl.wrap || sl.row > 0 || sz.w > span) continue;
        sl.row = 1; sl.used = 0;
      }
      const lean = L.kind === 'book' && sl.id === 'bookshelf';
      puts.push({ ...t, L, slot: sl, x: sl.x0 + sl.used + sz.w / 2, y: sl.y + sl.row * (sl.wrap ?? 0), how: lean ? 'lean' : 'stand', dir: 1 });
      sl.used += sz.w + gap; done = true; break;
    }
    if (!done) hidden.push(t);
  }
  return { puts, hidden };
}
