// Wet clothes. Each worn garment holds its own wetness (Stack.wet, 0..100): rain and snow soak it according to how hard
// they come down and what it is made of; wet cloth keeps less of your heat, chills you as it dries and weighs more.
// It dries slowly on your body, very slowly when you are cold, and fast by a burning fire. The tick lives in world.ts.
import { HEARTH_ROOM } from '../content/hearths';
import { LOCATION, SCENES } from '../content/index';
import { ITEM } from '../content/items';
import { atCabin, dayOf } from '../engine/state';
import type { GameState, ItemDef, Mat, Slot, Stack } from '../engine/types';
import { hearthLit } from './hearths';

/** kept: share of its warmth a soaked garment still gives. dry: how fast it gives up water. absorb: kg of water per kg of cloth when soaked. */
export const MAT: Record<Mat, { kept: number; dry: number; absorb: number }> = {
  cloth: { kept: 0.2, dry: 1.4, absorb: 1.0 },
  wadding: { kept: 0.15, dry: 0.5, absorb: 1.5 }, // cotton padding: a sponge, cold and slow
  wool: { kept: 0.6, dry: 0.8, absorb: 0.8 }, // still warm when wet
  felt: { kept: 0.5, dry: 0.5, absorb: 1.2 },
  leather: { kept: 0.5, dry: 0.6, absorb: 0.4 },
  fleece: { kept: 0.55, dry: 0.4, absorb: 0.6 }, // sheepskin: heavy, and a day and a night to dry
  oilskin: { kept: 0.8, dry: 1.8, absorb: 0.15 },
  rubber: { kept: 0.7, dry: 2.0, absorb: 0.05 },
};

/** The slots weather reaches, and how much each one's wetness chills you. */
export const WET_SLOTS: [Slot, number][] = [['body', 1], ['feet', 0.4], ['head', 0.2], ['hands', 0.15]];

export const matOf = (d: ItemDef | undefined): (typeof MAT)[Mat] | null => (d?.wear?.mat ? MAT[d.wear.mat] : null);
export const canWet = (d: ItemDef | undefined): boolean => !!d?.wear?.mat;

/** The stack worn in this slot: the first carried one of that kind, as clothingWarmth has always taken it. */
export function wornStack(s: GameState, slot: Slot): Stack | null {
  const id = s.equip[slot];
  return id ? s.pack.find((x) => x.id === id) ?? null : null;
}

/** Share of its warmth a garment gives now: all of it dry, what its stuff keeps when soaked, less again frozen stiff. */
export function warmKept(st: Stack | undefined | null, d: ItemDef | undefined): number {
  const m = matOf(d);
  if (!st || !m || !st.wet) return 1;
  return (1 - (st.wet / 100) * (1 - m.kept)) * (st.frozen ? 0.7 : 1);
}

/** The water a garment is carrying, in kg. */
export function waterKg(st: Stack): number {
  const d = ITEM[st.id];
  const m = matOf(d);
  return m && st.wet ? d.w * m.absorb * (st.wet / 100) * st.n : 0;
}

/** How wet you are, 0..1, the coat counting most. Frozen things count for more. */
export function wetness(s: GameState): number {
  let w = 0;
  for (const [slot, k] of WET_SLOTS) {
    const st = wornStack(s, slot);
    if (st?.wet) w += (st.wet / 100) * k * (st.frozen ? 1.4 : 1);
  }
  return w / 1.75;
}
export const anyFrozen = (s: GameState): boolean => WET_SLOTS.some(([slot]) => !!wornStack(s, slot)?.frozen);

/** Bogdan sits by his fire at the blind while he still lives there. */
const bogdanAtBlind = (s: GameState): boolean => {
  const st = s.npcs['bogdan']?.status ?? 'unknown';
  const guest = st === 'met' && (s.vars['stay:bogdan'] ?? 0) >= dayOf(s);
  return (st === 'unknown' || st === 'met') && !guest && s.companion !== 'bogdan';
};

/** The heat of a fire burning where you are (0 if none): your own hearth, a relit hearth room, Bogdan's fire ring. */
export function fireHere(s: GameState): number {
  if (atCabin(s)) return !s.flags['outdoors'] && s.fire.heat >= 13 ? s.fire.heat : 0;
  if (s.where.at !== 'loc') return 0;
  const room = s.node ? HEARTH_ROOM[s.node] : undefined;
  if (room?.loc && hearthLit(s, room.loc)) return 45;
  if (s.where.loc === 'blind' && bogdanAtBlind(s)) return 35;
  return 0;
}

/** Kinds of place with a roof and walls over you. */
const SHELTER = new Set(['cabin', 'room', 'cellar', 'tunnel', 'mine', 'train']);

/** Out under the sky: a chore in the yard, the road, or a place without a roof over the spot you stand in. */
export function exposed(s: GameState): boolean {
  if (atCabin(s)) return !!s.flags['outdoors'];
  if (s.where.at === 'travel') return true;
  if (s.where.at !== 'loc') return false;
  if (s.node && HEARTH_ROOM[s.node]) return false;
  if (s.where.loc === 'blind' && bogdanAtBlind(s)) return false; // under his tarp, by the fire
  const kind = (s.node ? SCENES[s.node]?.kind : undefined) ?? LOCATION[s.where.loc]?.kind;
  return !kind || !SHELTER.has(kind);
}

/** "wet 63%", "frozen 40%", "wet 20% · hung": empty for a dry thing. */
export function wetLabel(st: Stack): string {
  const p = Math.round(st.wet ?? 0);
  if (p < 1) return '';
  return `${st.frozen ? 'frozen' : 'wet'} ${p}%${st.hung ? ' · hung' : ''}`;
}
