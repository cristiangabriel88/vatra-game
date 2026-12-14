import { isPocket, ITEM, item, plural } from '../content/items';
import { emit } from '../engine/bus';
import { atCabin, feed, hourOf, rnd } from '../engine/state';
import type { GameState, ItemDef, Slot, Stack } from '../engine/types';
import { warmKept, waterKg } from './wet';

/** Everything the player can reach right now: the pack, plus the cabin's stores when at home. */
export function reach(s: GameState): Stack[] {
  return atCabin(s) ? [...s.pack, ...s.stash] : s.pack;
}

const usable = (st: Stack): boolean => st.c === undefined || st.c > 0;

export function count(s: GameState, id: string): number {
  let n = 0;
  for (const st of reach(s)) if (st.id === id && usable(st)) n += st.n;
  return n;
}

export function countTag(s: GameState, tag: string): number {
  let n = 0;
  for (const st of reach(s)) {
    const d = ITEM[st.id];
    if (d?.tags?.includes(tag) && usable(st)) n += st.n;
  }
  return n;
}

/** Like countTag, but only what can be used up: a unique thing is never spent as an ingredient or a cost. */
export function countSpendable(s: GameState, tag: string): number {
  let n = 0;
  for (const st of reach(s)) {
    const d = ITEM[st.id];
    if (d?.tags?.includes(tag) && !d.unique && usable(st)) n += st.n;
  }
  return n;
}

export const hasItem = (s: GameState, id: string, n = 1): boolean => count(s, id) >= n;
export const hasTagN = (s: GameState, tag: string, n = 1): boolean => countTag(s, tag) >= n;

function addTo(list: Stack[], d: ItemDef, n: number, c?: number): void {
  if (d.dur) {
    for (let i = 0; i < n; i++) list.push({ id: d.id, n: 1, c: c ?? 100 });
    return;
  }
  const ex = list.find((x) => x.id === d.id);
  if (ex) {
    if (d.food?.spoil !== undefined) ex.age = ((ex.age ?? 0) * ex.n) / (ex.n + n);
    ex.n += n;
  } else {
    list.push(d.food?.spoil !== undefined ? { id: d.id, n, age: 0 } : { id: d.id, n });
  }
}

/** Give items. At the cabin they go to the stores; away from it, into the pack. */
/** "Damp branches ×5, Dry twigs ×2": the same item named once, counts summed. */
export const listItems = (rows: [string, number][]): string => {
  const sum = new Map<string, number>();
  for (const [id, n] of rows) if (n > 0) sum.set(id, (sum.get(id) ?? 0) + n);
  return [...sum].map(([id, n]) => (n > 1 ? `${ITEM[id]?.name ?? id} ×${n}` : ITEM[id]?.name ?? id)).join(', ');
};
/** The one way a thing coming into your hands is written: a green line of its own. */
export function feedGained(s: GameState, rows: [string, number][]): void {
  const what = listItems(rows);
  if (what) feed(s, `Gained: ${what}.`, 'good');
}

/** Unique items that can be made again once the last one is used up or goes cold. */
export const RENEWABLE = new Set(['ember_pot']);

export function add(s: GameState, id: string, n = 1, opts: { c?: number; quiet?: boolean; to?: 'pack' | 'stash' } = {}): void {
  if (n <= 0) return;
  const d = item(id);
  // a unique thing exists once; a renewable one (the ember pot) once at a time
  if (d.unique && (count(s, id) > 0 || (s.flags[`got:${id}`] && !RENEWABLE.has(id)))) return;
  if (d.unique) s.flags[`got:${id}`] = true;
  if (id === 'ember_pot') s.vars['ember_made'] = s.t; // its coals keep about a day
  let c = opts.c;
  if (d.dur && c === undefined) c = d.unique ? 100 : Math.round(55 + rnd(s) * 40);
  const wearSlot = d.wear?.slot;
  const autoWear = wearSlot && wearSlot !== 'hand' && !s.equip[wearSlot];
  const lightSlot = d.light && !s.equip.light;
  const to = opts.to ?? (autoWear || lightSlot || isPocket(d) || !atCabin(s) ? 'pack' : 'stash');
  addTo(to === 'pack' ? s.pack : s.stash, d, n, c);
  if (autoWear && wearSlot) s.equip[wearSlot] = id;
  if (lightSlot) s.equip.light = id;
  if (!opts.quiet) emit({ type: 'item', id, n });
}

function takeFrom(list: Stack[], id: string, n: number): number {
  let left = n;
  for (let i = list.length - 1; i >= 0 && left > 0; i--) {
    const st = list[i];
    if (st.id !== id) continue;
    const k = Math.min(st.n, left);
    st.n -= k;
    left -= k;
    if (st.n <= 0) list.splice(i, 1);
  }
  return n - left;
}

/** Remove up to n of an item; returns how many were actually removed. */
export function remove(s: GameState, id: string, n = 1): number {
  let got = 0;
  if (atCabin(s)) got += takeFrom(s.stash, id, n);
  if (got < n) got += takeFrom(s.pack, id, n - got);
  fixEquip(s);
  return got;
}

/** Remove n items carrying a tag, cheapest first, never a unique one. Returns the ids removed. */
export function removeTag(s: GameState, tag: string, n = 1): string[] {
  const out: string[] = [];
  for (let k = 0; k < n; k++) {
    const pick = reach(s)
      .filter((st) => ITEM[st.id]?.tags?.includes(tag) && usable(st) && !ITEM[st.id].unique)
      .sort((a, b) => ITEM[a.id].v - ITEM[b.id].v)[0];
    if (!pick) break;
    remove(s, pick.id, 1);
    out.push(pick.id);
  }
  return out;
}

/** Drop equipment references to things no longer carried. */
export function fixEquip(s: GameState): void {
  for (const k of Object.keys(s.equip) as Slot[]) {
    const id = s.equip[k];
    if (id && !s.pack.some((st) => st.id === id)) delete s.equip[k];
  }
}

export function bestTool(s: GameState, tag: string): Stack | null {
  let best: Stack | null = null;
  for (const st of reach(s)) {
    const d = ITEM[st.id];
    if (!d?.tags?.includes(tag) || !usable(st)) continue;
    if (!best || (st.c ?? 100) > (best.c ?? 100)) best = st;
  }
  return best;
}

/** Wear down (or, with negative d, restore) the best tool carrying a tag. Returns a message if it broke. */
export function wearTag(s: GameState, tag: string, d: number): string | null {
  // only something that can wear takes the wear: a trowel or a box of matches beside the shovel or the lighter
  // must not spare them for ever
  const st = d < 0 ? worstTool(s, tag) : bestWearing(s, tag);
  if (!st || st.c === undefined) return null;
  // tools hung on the tool wall between jobs stay dry and wear a fifth slower
  const hard = (s.mode === 'forgiving' ? 0.7 : 1) * (s.cabin.upgrades.includes('tool_wall') ? 0.8 : 1);
  st.c = Math.max(0, Math.min(100, st.c - (d > 0 ? d * hard : d)));
  if (st.c <= 0) return plural(st.id) ? `Your ${ITEM[st.id].name.toLowerCase()} are past using until they are mended.` : `Your ${ITEM[st.id].name.toLowerCase()} is past using until it is mended.`;
  return null;
}

function bestWearing(s: GameState, tag: string): Stack | null {
  let best: Stack | null = null;
  for (const st of reach(s)) {
    if (!ITEM[st.id]?.tags?.includes(tag) || st.c === undefined || !usable(st)) continue;
    if (!best || st.c > (best.c ?? 0)) best = st;
  }
  return best;
}

function worstTool(s: GameState, tag: string): Stack | null {
  let worst: Stack | null = null;
  for (const st of reach(s)) {
    const d = ITEM[st.id];
    if (!d?.tags?.includes(tag) || st.c === undefined) continue;
    if (!worst || st.c < (worst.c ?? 100)) worst = st;
  }
  return worst;
}

/** What a stack weighs, with the water in it if it is wet. */
export const stackWeight = (st: Stack): number => (ITEM[st.id]?.w ?? 0) * st.n + waterKg(st);
export const packWeight = (s: GameState): number => s.pack.reduce((a, st) => a + stackWeight(st), 0);

export function capacity(s: GameState): number {
  let cap = 14;
  for (const slot of ['back', 'hand'] as Slot[]) {
    const id = s.equip[slot];
    if (id) cap += ITEM[id]?.wear?.carry ?? 0;
  }
  if (s.companion) cap += 8;
  for (const a of s.ailments) if (a.id === 'fracture' || a.id === 'shoulder') cap -= 4;
  return Math.max(6, cap);
}

/** Move n of a stack between pack and stash (only meaningful at the cabin). */
export function move(s: GameState, from: 'pack' | 'stash', index: number, n: number): void {
  const src = from === 'pack' ? s.pack : s.stash;
  const dst = from === 'pack' ? s.stash : s.pack;
  const st = src[index];
  if (!st) return;
  const k = Math.min(n, st.n);
  const d = item(st.id);
  // a lamp carried out of the room is no longer a light in it
  if (from === 'stash' && d.light && !s.stash.some((x, i) => i !== index && x.id === st.id && (x.c ?? 0) > 0)) delete s.cabin.lights?.[st.id];
  if (d.dur) {
    src.splice(index, 1);
    dst.push(st);
  } else {
    st.n -= k;
    if (st.n <= 0) src.splice(index, 1);
    const ex = dst.find((x) => x.id === st.id);
    if (ex) {
      if (st.age !== undefined) ex.age = ((ex.age ?? 0) * ex.n + st.age * k) / (ex.n + k);
      ex.n += k;
    } else dst.push({ id: st.id, n: k, age: st.age });
  }
  fixEquip(s);
}

export function equip(s: GameState, slot: Slot, id: string | null): void {
  if (id === null) { delete s.equip[slot]; return; }
  // make sure it is carried
  if (!s.pack.some((st) => st.id === id)) {
    const i = s.stash.findIndex((st) => st.id === id && usable(st));
    if (i < 0) return;
    move(s, 'stash', i, 1);
  }
  s.equip[slot] = id;
  // whatever was hung up to dry comes down when you put it on
  const st = s.pack.find((x) => x.id === id);
  if (st?.hung) delete st.hung;
}

export function slotFor(d: ItemDef): Slot | null {
  if (d.wear) return d.wear.slot;
  if (d.light) return 'light';
  return null;
}

export function clothingWarmth(s: GameState): { warm: number; rain: number } {
  let warm = 0, rain = 0;
  for (const slot of ['body', 'feet', 'hands', 'head', 'hand'] as Slot[]) {
    const id = s.equip[slot];
    if (!id) continue;
    const st = s.pack.find((x) => x.id === id);
    const d = ITEM[id];
    const f = st?.c !== undefined ? 0.5 + st.c / 200 : 1;
    warm += (d?.wear?.warm ?? 0) * f * warmKept(st, d); // wet cloth keeps less of your heat
    rain += (d?.wear?.rain ?? 0) * f;
  }
  return { warm, rain };
}

/** The carried light, if it still has life in it. */
export function carriedLight(s: GameState): Stack | null {
  const id = s.equip.light;
  if (!id) return null;
  const st = s.pack.find((x) => x.id === id && usable(x));
  return st ?? null;
}

export function comfortOfPlaced(s: GameState): number {
  let c = 0;
  for (const id of s.cabin.placed) c += ITEM[id]?.comfort ?? 1;
  return c;
}

// ---------------------------------------------------------------- light
export type Light = 'fire' | 'steel' | 'lighter' | 'match' | 'flint' | 'lens' | 'ember';
const working = (s: GameState, id: string): boolean => reach(s).some((x) => x.id === id && (x.c === undefined || x.c > 0));
/** What you can get a flame from right now, cheapest first: the fire, a fire steel, the lighter, a match, flint struck
 * on a blade, a lens in clear midday sun, or the coals of an ember pot. */
export function lightSource(s: GameState, fireOk = true): Light | null {
  if (fireOk && atCabin(s) && s.fire.heat >= 13) return 'fire';
  if (working(s, 'firesteel')) return 'steel';
  if (working(s, 'lighter')) return 'lighter';
  if (count(s, 'matches') > 0) return 'match';
  if (count(s, 'flint') > 0 && countTag(s, 'blade') > 0) return 'flint';
  const h = hourOf(s);
  if (count(s, 'lens') > 0 && s.weather === 'clear' && h >= 10 && h < 15) return 'lens';
  if (count(s, 'ember_pot') > 0) return 'ember';
  return null;
}
