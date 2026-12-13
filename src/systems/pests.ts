// Mice: they come in through gaps between the logs, under a door that hangs loose and up through an old floor, and
// they eat what is stored, chew what is soft and keep you awake. Sound walls, a new floor, traps and a cat keep them down.
import { ITEM } from '../content/items';
import { atCabin, chance, clamp, feed, rint, seasonOf } from '../engine/state';
import type { GameState } from '../engine/types';

const hasUp = (s: GameState, id: string): boolean => s.cabin.upgrades.includes(id);

/** What mice eat from the stores: anything dry, baked, cured or raw that is not sealed in a tin. */
const EDIBLE = ['grain', 'bread', 'dairy', 'meat', 'fish', 'seed', 'nut', 'root', 'fruit'];
const edible = (id: string): boolean => {
  const d = ITEM[id];
  return !!d && (d.cat === 'food' || id === 'seeds') && !d.tags?.includes('tinned') && !!d.tags?.some((t) => EDIBLE.includes(t));
};
/** What they chew to line their nests. */
const CHEW = ['cloth', 'cord', 'rope', 'felt', 'sack', 'newspaper', 'cardboard'];

/** How many mice the house lets in each day, before anything is done about them. */
export function pestRise(s: GameState): number {
  const p = s.cabin.parts;
  let r = (p.walls < 40 ? 6 : p.walls < 60 ? 3 : 0) + (p.door < 40 ? 3 : 0) + (hasUp(s, 'floorboards') ? 0 : 1) + (s.flags['mouse_nest'] ? 3 : 0);
  // they come in from the cold once it turns
  if (r > 1 && ['firstsnow', 'winter'].includes(seasonOf(s))) r += 2;
  return r;
}

const WORD = (x: number): string => (x < 15 ? 'none to speak of' : x < 35 ? 'a few' : x < 60 ? 'many' : 'everywhere');
export const pestWord = (s: GameState): string => WORD(s.cabin.pests ?? 0);

/** Each dawn: mice come in or die off, the traps and the cat take some, and the rest eat and chew. */
export function pestDawn(s: GameState): void {
  const home = atCabin(s);
  let x = s.cabin.pests ?? 0;
  const rise = pestRise(s);
  x += rise > 1 ? rise : -3;
  if (s.flags['cat']) x -= 12;
  let caught = 0;
  const traps = s.stash.filter((st) => st.id === 'mouse_trap').reduce((n, st) => n + st.n, 0);
  for (let i = 0; i < Math.min(3, traps); i++) if (x > 0 && chance(s, 0.5)) { x -= 6; caught++; }
  x = clamp(x);
  s.cabin.pests = x;
  if (caught && home) feed(s, caught === 1 ? 'There is a mouse in one of the traps.' : `There are mice in ${caught} of the traps.`, 'q');
  if (x < 15) return;

  // they eat: a meat safe or pantry shelves keep half of it out of reach
  const guard = hasUp(s, 'meat_safe') || hasUp(s, 'pantry_shelves') ? 0.5 : 1;
  const bites = x >= 60 ? 3 : x >= 35 ? 2 : 1;
  const lost: string[] = [];
  for (let i = 0; i < bites; i++) {
    if (!chance(s, 0.55 * guard)) continue;
    const food = s.stash.filter((st) => edible(st.id));
    if (!food.length) break;
    const st = food[rint(s, 0, food.length - 1)];
    st.n -= 1;
    if (st.n <= 0) s.stash.splice(s.stash.indexOf(st), 1);
    lost.push(ITEM[st.id].name.toLowerCase());
  }
  // and line their nests with whatever is soft
  if (x >= 40 && chance(s, 0.3)) {
    const soft = s.stash.filter((st) => CHEW.includes(st.id));
    if (soft.length) {
      const st = soft[rint(s, 0, soft.length - 1)];
      st.n -= 1;
      if (st.n <= 0) s.stash.splice(s.stash.indexOf(st), 1);
      lost.push(`${ITEM[st.id].name.toLowerCase()}, chewed to shreds`);
    }
  }
  if (lost.length && home) feed(s, `Mice have been at the stores in the night: ${[...new Set(lost)].join(', ')}.`, 'bad');
}

/** Scratching in the walls and running over the beams: sleep is broken when there are many. */
export const pestSleep = (s: GameState): number => {
  const x = s.cabin.pests ?? 0;
  return x >= 50 ? 0.15 : x >= 30 ? 0.07 : 0;
};
