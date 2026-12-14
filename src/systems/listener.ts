// What listens in the dark, and how much it attends to you. A fire kept for days on end, and every relit hearth of the
// ring, can be seen a long way off: the longer the streak and the more fires burn, the more often something comes, the
// earlier in the evening, and the night after a relighting is the worst. A hearth that someone keeps, and that you keep
// supplied, is held: it no longer draws anything.
//
// State: var `relit_t` the minute a ring hearth was last relit; flag `relit_night` until the night after it has been
// answered; var `last_helped` the person you last did a real kindness for (index into HELPED, plus one);
// var `attention_told` the last attention band the dawn has spoken of.
import { HELPED } from '../content/encounters/listener';
import { RING } from '../content/hearths';
import { dayOf, feed } from '../engine/state';
import type { GameState } from '../engine/types';
import { flameStreak } from './dark';
import { keeperOf } from './hearths';

/** Days a keeper's fire stays held after you leave them supplies. */
export const SUPPLY_DAYS = 6;

/** A ring fire that a keeper tends and you have kept supplied: it draws nothing. */
export function heldHearth(s: GameState, loc: string): boolean {
  const k = keeperOf(s, loc);
  return !!k && dayOf(s) - (s.vars[`supplied:${k}`] ?? -99) <= SUPPLY_DAYS;
}

/** The night after a relighting: from the relighting until the next morning is well begun. */
export const relitRecently = (s: GameState): boolean => s.vars['relit_t'] !== undefined && s.t - s.vars['relit_t'] < 20 * 60;

/** How much the fires you keep draw what listens: 0 for a new or broken streak and no hearths, about 3 at the most. */
export function attention(s: GameState): number {
  let a = Math.min(1.5, Math.max(0, flameStreak(s) - 2) / 6);
  for (const h of RING) if (s.flags[h.flag] && !heldHearth(s, h.loc)) a += 0.25;
  if (relitRecently(s)) a += 1;
  return a;
}

/** The hour from which a night visit can come while you sit up: eleven, an hour sooner once you are noticed, two once watched. */
export const nightFrom = (s: GameState): number => { const a = attention(s); return a >= 2 ? 21 : a >= 1 ? 22 : 23; };

/** How much more often a night visit comes, while you sit up or lie asleep. */
export const nightMul = (s: GameState): number => 1 + 0.2 * attention(s);

/** A ring hearth has just been relit: the night after it will be hard. */
export function onRelit(s: GameState): void {
  s.vars['relit_t'] = s.t;
  s.flags['relit_night'] = true;
}

/** At dawn: the relighting's night is over; say so when the attention has grown or eased since it was last spoken of. */
export function listenerDawn(s: GameState): void {
  if (s.flags['relit_night'] && !relitRecently(s)) delete s.flags['relit_night'];
  const a = attention(s);
  const band = a >= 2 ? 2 : a >= 1 ? 1 : 0;
  const was = s.vars['attention_told'] ?? 0;
  if (band === was) return;
  s.vars['attention_told'] = band;
  if (s.where.at !== 'cabin') return;
  if (band > was) feed(s, band === 2
    ? 'The ground under the window is pressed flat this morning, all along the wall, as if something stood there till first light. Your fires are seen from a long way off now.'
    : 'In the night something came to the edge of the clearing and stood where your light ends. A fire kept this long is noticed.', 'bad');
  else feed(s, 'The nights have been quieter. Whatever was watching the fires has looked away, for now.', 'good');
}

/** You did someone a real kindness: the next voice at the door may borrow theirs. */
export function noteHelped(s: GameState, id: string): void {
  const i = HELPED.indexOf(id);
  if (i >= 0) s.vars['last_helped'] = i + 1;
}

