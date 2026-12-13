import type { Part } from '../engine/types';

/**
 * Traces left in the cabin by things that happened: they are kept in `cabin.marks` and drawn in the picture.
 * `days`: how long a trace lasts before it fades or is trodden away (null: until something removes it).
 * `part`: it goes when that part of the cabin is mended. `clean`: it can be cleaned away, and how that reads;
 * `done`: the line written when it is. `gloom`: how much it lowers the room's comfort while it is there
 * (1 for mess, 2 for something uncanny), so cleaning up is worth doing.
 */
export interface MarkDef { name: string; days: number | null; part?: Part; clean?: string; done?: string; gloom?: number }

export const MARKS: Record<string, MarkDef> = {
  mud: { name: 'mud trodden in from the door', days: 1, clean: 'Sweep up the mud', done: 'You sweep the dried mud out of the door. It was only mud.', gloom: 1 },
  handprint: { name: 'a handprint on the glass', days: 3, clean: 'Wipe the glass', done: 'You wipe the glass with your sleeve. The print was on the outside.', gloom: 2 },
  sill_smudges: { name: 'four finger smudges on the outer sill', days: 2, gloom: 2 },
  axe_panel: { name: 'the panel the axe split', days: null, part: 'door', gloom: 1 },
  frost_inside: { name: 'ice ferns on the inside of the glass', days: 1, clean: 'Scrape the ice off the glass', done: 'You scrape the glass with your thumbnail. The ice comes away in the shape of a hand.', gloom: 2 },
  ash_prints: { name: 'small bare prints in the ash', days: 1, clean: 'Sweep the prints away', done: 'You sweep the little prints into the grate.', gloom: 2 },
  ash_circle: { name: 'a circle drawn with a finger in the ash', days: 2, clean: 'Sweep the hearthstone', done: 'You sweep the circle away. The stone underneath is cold.', gloom: 2 },
  soot: { name: 'a heap of soot on the hearthstone', days: 2, clean: 'Sweep up the soot', done: 'You shovel the soot into the grate. The hearthstone is grey again.', gloom: 1 },
  burn: { name: 'a black coin burned into the boards', days: null },
  puddle: { name: 'water on the floor', days: 1, clean: 'Mop up the water', done: 'You mop the floor. The boards stay dark where it lay.', gloom: 1 },
  pencil: { name: 'a dose written on the wall in pencil', days: null },
  chalk: { name: 'the alphabet chalked along the stone', days: null, clean: 'Wipe off the chalk', done: 'You wipe the letters off the stone. A pale smear of alphabet stays.' },
  deathmark: { name: 'a notch deeper than the others', days: null },
  chair_turned: { name: 'the chair turned to face the bed', days: 1, clean: 'Turn the chair back', done: 'You turn the chair back to the fire, where it belongs.', gloom: 2 },
  chair_pulled: { name: 'the second chair pulled out, as if for someone', days: 1, clean: 'Push the chair back', done: 'You push the chair back to the wall. Nobody needs it.', gloom: 2 },
  pane_crack: { name: 'a pane split corner to corner', days: null, part: 'windows', gloom: 1 },
  pane_resin: { name: 'a crack sealed with amber resin', days: null, part: 'windows' },
  pane_paper: { name: 'newspaper pasted over a pane', days: null, part: 'windows', gloom: 1 },
  groove: { name: 'a board pried up over a long smooth groove', days: null, clean: 'Nail the board back down', done: 'You nail the board back over the groove. You use more nails than it needs.', gloom: 2 },
  moss: { name: 'moss shaken out of the wall', days: 2, clean: 'Sweep up the moss', done: 'You sweep the moss up and push some of it back between the logs.', gloom: 1 },
  snow_bed: { name: 'snow sifted onto the foot of the bed', days: 1, gloom: 1 },
  jars_turned: { name: 'every jar turned to face the wall', days: 3, clean: 'Turn the jars back round', done: 'You turn every jar back to face the room. Your hands shake a little.', gloom: 2 },
  dust_ring: { name: 'a clean ring in the dust on the shelf', days: 2, gloom: 2 },
  sat_in: { name: 'the dust on the floor sat in', days: 1, clean: 'Sweep the floor', done: 'You sweep the corner clean.', gloom: 2 },
  coins_chair: { name: 'coins in a ring on the cold chair', days: 3, gloom: 2 },
  photo_down: { name: 'the photograph face down on the boards', days: null, clean: 'Hang the photograph back up', done: 'You hang the photograph back on its nail. The faces look the same as before. You check twice.', gloom: 2 },
};
