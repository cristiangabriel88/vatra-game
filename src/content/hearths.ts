// The nine hearths of the ring. The shrine in the middle is I, the ring runs sunwise from the tower, and the cabin is
// IX. The eight away from the cabin can be relit, burn down unless fed or kept, and can be kept by a person.

export interface HearthDef {
  /** The numeral cut in the beam. */
  n: string;
  /** Location id, or null for the cabin (your own fire). */
  loc: string | null;
  /** Set while it burns (counted by the var `hearths`). */
  flag: string;
  /** The scene with the fireplace in it. */
  room: string;
  /** How running text names the place: "the fire at the tower". */
  place: string;
}

export const HEARTHS: HearthDef[] = [
  { n: 'I', loc: 'shrine', flag: 'hearth_shrine', room: 'shrine.cell', place: 'the shrine' },
  { n: 'II', loc: 'tower', flag: 'hearth_tower', room: 'tower.hut', place: 'the tower' },
  { n: 'III', loc: 'halt', flag: 'hearth_halt', room: 'halt.hut', place: 'the halt' },
  { n: 'IV', loc: 'cemetery', flag: 'hearth_cemetery', room: 'cemetery.lodge', place: 'the cemetery' },
  { n: 'V', loc: 'village', flag: 'hearth_village', room: 'village.priest_house', place: 'the priest\'s house' },
  { n: 'VI', loc: 'farm', flag: 'hearth_farm', room: 'farm.house', place: 'the farm' },
  { n: 'VII', loc: 'weir', flag: 'hearth_weir', room: 'weir.house', place: 'the mill house' },
  { n: 'VIII', loc: 'sawmill', flag: 'hearth_sawmill', room: 'sawmill.house', place: 'the sawmill' },
  { n: 'IX', loc: null, flag: '', room: 'hub', place: 'the cabin' },
];

/** The eight that can be relit and kept. */
export const RING: (HearthDef & { loc: string })[] = HEARTHS.filter((h): h is HearthDef & { loc: string } => !!h.loc);
export const HEARTH_AT: Record<string, HearthDef & { loc: string }> = Object.fromEntries(RING.map((h) => [h.loc, h]));
export const HEARTH_ROOM: Record<string, HearthDef & { loc: string }> = Object.fromEntries(RING.map((h) => [h.room, h]));

/** Days a fire lasts after it is relit with two logs, and the most days of wood it can hold. */
export const RELIT_DAYS = 3;
export const MAX_DAYS = 5;
