import { ITEM } from '../content/items';
import { MARKS } from '../content/marks';
import { NPC } from '../content/index';
import { UPGRADE } from '../content/upgrades';
import type { GameState, Ing, Part, Upgrade } from '../engine/types';
import { partState, type PartState } from './parts';
import { count, countSpendable, countTag, remove, removeTag } from './inv';

type BonusKey = keyof NonNullable<Upgrade['bonus']>;

export function bonus(s: GameState, k: BonusKey): number {
  let x = 0;
  for (const id of s.cabin.upgrades) x += UPGRADE[id]?.bonus?.[k] ?? 0;
  return x;
}
export const hasUp = (s: GameState, id: string): boolean => s.cabin.upgrades.includes(id);

/** Things kept by people who are dead or gone: on the memorial shelf they count twice. */
function mourned(s: GameState, id: string): boolean {
  return Object.entries(s.npcs).some(([who, n]) => NPC[who]?.keepsake === id && (n.status === 'gone' || n.status === 'dead'));
}

/** How much a trace left in the room weighs on you until it is cleaned or fades: mess 1, something uncanny 2. */
export function gloom(s: GameState): number {
  let g = 0;
  for (const m of s.cabin.marks ?? []) g += MARKS[m.id]?.gloom ?? 0;
  return g;
}

export function comfort(s: GameState): number {
  // daylight through glass is a comfort; boards and rags shut it out
  let c = bonus(s, 'comfort') + (s.cabin.window === 'pane' ? 2 : s.cabin.window === 'glazed' ? 1 : 0) + (s.flags['cat'] ? 2 : 0);
  const shelf = hasUp(s, 'memorial_shelf');
  for (const id of s.cabin.placed) c += (ITEM[id]?.comfort ?? 1) * (shelf && mourned(s, id) ? 2 : 1);
  return c - gloom(s);
}

// ------------------------------------------------------------ how good a home it is
export type HomeRank = 'shelter' | 'hut' | 'cabin' | 'home';
export const HOME_RANKS: HomeRank[] = ['shelter', 'hut', 'cabin', 'home'];
/** The score where each rank begins. */
const RANK_AT: Record<HomeRank, number> = { shelter: -99, hut: 10, cabin: 16, home: 22 };
const PART_PTS: Record<PartState, number> = { failing: 0, poor: 1, worn: 2, solid: 3, tight: 4 };
const WINDOW_PTS: Record<string, number> = { open: -2, rags: -1, boarded: 0, glazed: 1, pane: 2 };

/** How good a home the cabin is: each part's state (less for a patch), the window, the drips, improvements, comfort. */
export function homeScore(s: GameState): number {
  let x = 0;
  for (const p of ['roof', 'walls', 'door', 'windows', 'chimney'] as Part[]) x += Math.max(0, PART_PTS[partState(s, p)] - (s.cabin.fix?.[p] === 'patch' ? 1 : 0));
  x += WINDOW_PTS[s.cabin.window ?? 'glazed'] ?? 0;
  x -= (s.cabin.leaks ?? []).length;
  x += s.cabin.upgrades.filter((id) => UPGRADE[id]?.area === 'house').length;
  x += Math.min(4, Math.floor(Math.max(0, comfort(s)) / 6));
  return x;
}
export function homeRank(s: GameState): HomeRank {
  const x = homeScore(s);
  return [...HOME_RANKS].reverse().find((r) => x >= RANK_AT[r])!;
}
export const rankAtLeast = (s: GameState, r: HomeRank): boolean => HOME_RANKS.indexOf(homeRank(s)) >= HOME_RANKS.indexOf(r);
/** Points still wanted for the next rank, or 0 at the top. */
export function toNextRank(s: GameState): number {
  const i = HOME_RANKS.indexOf(homeRank(s));
  return i >= HOME_RANKS.length - 1 ? 0 : RANK_AT[HOME_RANKS[i + 1]] - homeScore(s);
}

/** Beds for people who live here: two to begin with, one more with the second bunk, two more with the sleeping loft. */
export const beds = (s: GameState): number => 2 + (hasUp(s, 'bunk') ? 1 : 0) + (hasUp(s, 'loft_beds') ? 2 : 0);

/**
 * How hard the cabin is to get at: what is built, plus what is done tonight. A barred door counts 3 with the
 * fitted bar and 1 with a wedged plank; the ash line 1; a lit lamp 1 on the sill, 2 on the bracket, and 1 more
 * when the porch lantern hangs out with it.
 */
export function defence(s: GameState): number {
  let d = bonus(s, 'defence') + fabricDefence(s);
  if (s.cabin.barred) d += hasUp(s, 'door_bar') ? 3 : 1;
  if (s.cabin.ashLine) d += 1;
  // a lamp behind boards is seen by nothing outside; behind glass it lights the yard, and you see what comes into it
  const win = s.cabin.window;
  if (s.cabin.windowLamp && win !== 'boarded') d += (hasUp(s, 'window_lamp') ? 2 : 1) + (hasUp(s, 'porch_lantern') ? 1 : 0) + (win === 'glazed' || win === 'pane' ? 1 : 0);
  return d;
}
/** What the door and the window themselves add or take away: a door that hangs loose and an empty frame let things in. */
export function fabricDefence(s: GameState): number {
  const door = s.cabin.parts.door, win = s.cabin.window;
  return (door < 20 ? -2 : door < 40 ? -1 : door >= 80 ? 1 : 0) + (win === 'open' ? -2 : win === 'rags' ? -1 : 0) + (s.flags['wall_hole'] ? -2 : 0);
}

export const displaySlots = (s: GameState): number => 4 + bonus(s, 'storage');

// ---- paying costs (shared by crafting, building and repairs)
export const ingName = (g: Ing): string => (g.id ? ITEM[g.id]?.name ?? g.id : `any ${g.tag}`);
export const ingHave = (s: GameState, g: Ing): number => (g.id ? count(s, g.id) : countSpendable(s, g.tag!));
export const canPay = (s: GameState, ins: Ing[]): boolean => ins.every((g) => ingHave(s, g) >= g.n);
export const hasTools = (s: GameState, tools?: string[]): boolean => !tools || tools.every((t) => countTag(s, t) > 0);
export function pay(s: GameState, ins: Ing[]): void {
  for (const g of ins) {
    if (g.id) remove(s, g.id, g.n);
    else removeTag(s, g.tag!, g.n);
  }
}
