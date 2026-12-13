// Relit hearths burn down unless fed or kept. A keeper is a person who has gone to keep one fire for good.
// State: flag `hearth_<loc>` while it burns, var `hearths` counts them, var `hfire:<loc>` is the day it goes cold,
// var `hcold:<loc>` is 1 once a fire you relit has burned out (until it is relit), var `keep:<npc>` is the place in
// the ring (1..8) of the hearth that person keeps.
import { HEARTH_AT, MAX_DAYS, RELIT_DAYS, RING } from '../content/hearths';
import { dayOf, feed } from '../engine/state';
import type { GameState } from '../engine/types';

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

/** A hearth flag has just been set: the fire has wood for a few days, and it is no longer "gone out again". */
export function onHearthLit(s: GameState, flag: string): void {
  const h = RING.find((x) => x.flag === flag);
  if (!h) return;
  s.vars[`hfire:${h.loc}`] = dayOf(s) + RELIT_DAYS;
  delete s.vars[`hcold:${h.loc}`];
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
