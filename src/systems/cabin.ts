import { ITEM } from '../content/items';
import { UPGRADE } from '../content/upgrades';
import type { GameState, Ing, Upgrade } from '../engine/types';
import { count, countTag, remove, removeTag } from './inv';

type BonusKey = keyof NonNullable<Upgrade['bonus']>;

export function bonus(s: GameState, k: BonusKey): number {
  let x = 0;
  for (const id of s.cabin.upgrades) x += UPGRADE[id]?.bonus?.[k] ?? 0;
  return x;
}
export const hasUp = (s: GameState, id: string): boolean => s.cabin.upgrades.includes(id);

export function partsAvg(s: GameState): number {
  const p = s.cabin.parts;
  return (p.roof + p.walls + p.door + p.windows) / 4;
}

export function comfort(s: GameState): number {
  let c = bonus(s, 'comfort');
  for (const id of s.cabin.placed) c += ITEM[id]?.comfort ?? 1;
  return c;
}

export function defence(s: GameState): number {
  let d = bonus(s, 'defence');
  if (s.cabin.barred) d += 1;
  if (s.cabin.ashLine) d += 1;
  if (s.cabin.windowLamp) d += 1;
  return d;
}

export const displaySlots = (s: GameState): number => 4 + bonus(s, 'storage');

// ---- paying costs (shared by crafting, building and repairs)
export const ingName = (g: Ing): string => (g.id ? ITEM[g.id]?.name ?? g.id : `any ${g.tag}`);
export const ingHave = (s: GameState, g: Ing): number => (g.id ? count(s, g.id) : countTag(s, g.tag!));
export const canPay = (s: GameState, ins: Ing[]): boolean => ins.every((g) => ingHave(s, g) >= g.n);
export const hasTools = (s: GameState, tools?: string[]): boolean => !tools || tools.every((t) => countTag(s, t) > 0);
export function pay(s: GameState, ins: Ing[]): void {
  for (const g of ins) {
    if (g.id) remove(s, g.id, g.n);
    else removeTag(s, g.tag!, g.n);
  }
}
