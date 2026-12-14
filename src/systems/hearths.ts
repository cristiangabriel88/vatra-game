// Relit hearths burn down unless fed or kept. A keeper is a person who has gone to keep one fire for good.
// State: flag `hearth_<loc>` while it burns, var `hearths` counts them, var `hfire:<loc>` is the day it goes cold,
// var `hcold:<loc>` is 1 once a fire you relit has burned out (until it is relit), var `keep:<npc>` is the place in
// the ring (1..8) of the hearth that person keeps.
import { HEARTH_AT, MAX_DAYS, RELIT_DAYS, RING } from '../content/hearths';
import { ITEM } from '../content/items';
import { dayOf, feed } from '../engine/state';
import type { GameState, Stack } from '../engine/types';
import { countSpendable, reach, remove, removeTag } from './inv';

const ringIndex = (loc: string): number => RING.findIndex((h) => h.loc === loc) + 1;

/** The hearth this person keeps, if any (only while they are alive and have not left). */
export function keptBy(s: GameState, id: string): string | null {
  const st = s.npcs[id]?.status;
  if (!st || st === 'dead' || st === 'gone' || st === 'unknown') return null;
  const i = s.vars[`keep:${id}`] ?? 0;
  return i > 0 ? RING[i - 1]?.loc ?? null : null;
}

/** Who keeps the hearth at this place, if anyone. */
export function keeperOf(s: GameState, loc: string): string | null {
  for (const id of Object.keys(s.npcs)) if (keptBy(s, id) === loc) return id;
  return null;
}

export const hearthLit = (s: GameState, loc: string): boolean => !!HEARTH_AT[loc] && !!s.flags[HEARTH_AT[loc].flag];

/** Days of wood left: a kept fire never runs out; a cold one has none. */
export function hearthDays(s: GameState, loc: string): number {
  if (!hearthLit(s, loc)) return 0;
  if (keeperOf(s, loc)) return MAX_DAYS;
  return Math.max(0, (s.vars[`hfire:${loc}`] ?? dayOf(s) + RELIT_DAYS) - dayOf(s));
}

/** A hearth flag has just been set: the fire has wood for a few days, and it is no longer "gone out again".
 * True when the flag is one of the ring's. */
export function onHearthLit(s: GameState, flag: string): boolean {
  const h = RING.find((x) => x.flag === flag);
  if (!h) return false;
  s.vars[`hfire:${h.loc}`] = dayOf(s) + RELIT_DAYS;
  delete s.vars[`hcold:${h.loc}`];
  // the most fires of the ring ever burning at once, for the record of the run
  const lit = RING.filter((x) => s.flags[x.flag]).length;
  s.vars['hearths_peak'] = Math.max(s.vars['hearths_peak'] ?? 0, lit);
  return true;
}

// ------------------------------------------------------------ supplying a keeper
/** What a keeper is left: two logs, and food worth a good meal or two. */
export const SUPPLY_LOGS = 2, SUPPLY_FOOD = 30;
/** Food you could leave: what keeps a person going, not a sip or a crumb, nothing that might make them ill. */
const fit = (st: Stack): boolean => { const d = ITEM[st.id]; const f = d?.food; return !!f && !d.unique && (f.food ?? 0) >= 6 && !(f.risk && f.risk > 0.2); };
const foodOn = (s: GameState): number => reach(s).filter(fit).reduce((a, st) => a + (ITEM[st.id].food!.food ?? 0) * st.n, 0);
export const canSupply = (s: GameState): boolean => countSpendable(s, 'log') >= SUPPLY_LOGS && foodOn(s) >= SUPPLY_FOOD;
/** Leave the supplies: the logs, and food until it is a meal's worth, what spoils soonest first. */
export function supplyKeeper(s: GameState, id: string): void {
  if (!canSupply(s)) return;
  removeTag(s, 'log', SUPPLY_LOGS);
  let got = 0, guard = 0;
  while (got < SUPPLY_FOOD && guard++ < 20) {
    const st = reach(s).filter(fit).sort((a, b) => (ITEM[a.id].food!.spoil ?? 99) - (ITEM[b.id].food!.spoil ?? 99))[0];
    if (!st) break;
    got += ITEM[st.id].food!.food ?? 0;
    remove(s, st.id, 1);
  }
  s.vars[`supplied:${id}`] = dayOf(s);
}

/** A log on the fire: one more day, up to the most it can hold. */
export function feedHearth(s: GameState, loc: string): void {
  if (!hearthLit(s, loc) || keeperOf(s, loc)) return;
  const day = dayOf(s);
  s.vars[`hfire:${loc}`] = Math.min(day + MAX_DAYS, Math.max(day, s.vars[`hfire:${loc}`] ?? day) + 1);
}

/** This person goes to keep the fire at `loc`. Callers check that they may (see setNpc). */
export function startKeeping(s: GameState, id: string, loc: string): void {
  s.vars[`keep:${id}`] = ringIndex(loc);
}

/** A keeper is gone (dead, left): their fire has a few days of wood from today. */
export function stopKeeping(s: GameState, id: string): void {
  const loc = keptBy(s, id);
  delete s.vars[`keep:${id}`];
  if (loc && hearthLit(s, loc)) s.vars[`hfire:${loc}`] = dayOf(s) + RELIT_DAYS;
}

/** At dawn: unkept fires whose wood has run out go cold. */
export function hearthDawn(s: GameState): void {
  const day = dayOf(s);
  for (const h of RING) {
    if (!s.flags[h.flag]) continue;
    if (keeperOf(s, h.loc)) { s.vars[`hfire:${h.loc}`] = day + RELIT_DAYS; continue; }
    if ((s.vars[`hfire:${h.loc}`] ?? day + RELIT_DAYS) > day) continue;
    coolHearth(s, h.loc);
    if (s.where.at === 'loc' && s.where.loc === h.loc) feed(s, 'The fire you relit here has burned down to cold ash in the night.', 'bad');
  }
}

/** A relit fire goes out: burned down, or put out by something else. */
export function coolHearth(s: GameState, loc: string): void {
  const h = HEARTH_AT[loc];
  if (!h || !s.flags[h.flag]) return;
  delete s.flags[h.flag];
  s.vars['hearths'] = Math.max(0, (s.vars['hearths'] ?? 1) - 1);
  s.vars[`hcold:${loc}`] = 1;
}

/** Old saves: hearths lit before fires could burn down get the full few days from now. */
export function repairHearths(s: GameState): void {
  for (const h of RING) if (s.flags[h.flag] && s.vars[`hfire:${h.loc}`] === undefined) s.vars[`hfire:${h.loc}`] = dayOf(s) + RELIT_DAYS;
}
