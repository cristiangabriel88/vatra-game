// Every interior that is not the player's cabin: other people's rooms, the ground under the cabin, the tunnel, the
// mine, the stopped train. This file decides which room the state is in and what stands in it; the painting is in
// scenes/rooms.ts. A thing that can be taken is in the picture exactly while the choice that takes it is still on offer.
import { SCENES } from '../content/index';
import { ITEM } from '../content/items';
import { test, testAll } from '../engine/cond';
import { npc } from '../engine/dsl';
import { hourOf } from '../engine/state';
import type { GameState, Weather } from '../engine/types';
import { carriedLight } from '../systems/inv';
import { onceKey } from '../systems/scenes';
import { OUT_SCENES, sceneAt } from './outdoor';

export type RoomId =
  | 'hut' | 'store' | 'foreman' | 'bunkhouse' | 'shop' | 'dispensary' | 'kitchen'
  | 'winding' | 'lamproom' | 'minecabin' | 'adit' | 'level' | 'shaft' | 'flooded' | 'badair' | 'fall' | 'heading' | 'beyond'
  | 'tunnel' | 'refuge' | 'lived' | 'tally' | 'mosswall' | 'tunnelend'
  | 'cab' | 'corridor' | 'blind' | 'compartment' | 'dining' | 'sleeper' | 'van'
  | 'cell' | 'niche' | 'cellar' | 'basement' | 'passage';

/** Which room each interior scene is. A scene of an indoor kind that is not listed falls back on its kind. */
export const ROOMS: Record<string, RoomId> = {
  'halt.hut': 'hut', 'radu.meet3': 'hut',
  'sawmill.store': 'store', 'sawmill.house': 'foreman', 'sawmill.ledger': 'foreman', 'sawmill.bunkhouse': 'bunkhouse',
  'anca.shop': 'shop', 'ilinca.dispensary': 'dispensary', 'ilinca.dispensary_in': 'dispensary', 'ilinca.invite': 'kitchen',
  'mine.winding': 'winding', 'mine.lamproom': 'lamproom', 'mine.cabin': 'minecabin', 'mine.adit': 'adit', 'mine.level1': 'level',
  'mine.shaft': 'shaft', 'mine.level2': 'flooded', 'mine.waist': 'flooded', 'mine.badair': 'badair', 'mine.fall': 'fall',
  'mine.heading': 'heading', 'mine.beyond': 'beyond',
  'tunnel.first': 'tunnel', 'tunnel.curve': 'tunnel', 'tunnel.refuge': 'refuge', 'tunnel.lived': 'lived', 'tunnel.tally': 'tally',
  'tunnel.wall': 'mosswall', 'tunnel.beyond': 'tunnelend',
  'train.cab': 'cab', 'train.second': 'corridor', 'train.compartment': 'blind', 'train.inside': 'compartment', 'train.dining': 'dining',
  'train.sleeper': 'sleeper', 'train.briefcase': 'sleeper', 'train.van': 'van', 'train.watches': 'van',
  'shrine.cell': 'cell', 'shrine.niche': 'niche', 'farm.cellar': 'cellar',
  'story.basement': 'basement', 'story.ninth_fire': 'basement', 'story.last_match': 'basement', 'story.passage': 'passage',
};
const BY_KIND: Record<string, RoomId> = { room: 'hut', cellar: 'cellar', tunnel: 'tunnel', mine: 'level', train: 'corridor' };
/** What a room's window (or open door) looks out on, painted by the outdoor painter. */
export const WINDOW_VIEW: Partial<Record<RoomId, string>> = {
  hut: 'line', store: 'forest', foreman: 'forest', bunkhouse: 'forest', shop: 'village', dispensary: 'village', kitchen: 'village',
  winding: 'forest', lamproom: 'forest', cell: 'forest',
  cab: 'line', corridor: 'clearing', blind: 'clearing', compartment: 'clearing', dining: 'clearing', sleeper: 'clearing', van: 'clearing',
};

export interface RoomModel {
  room: RoomId;
  /** What is there: things still to be taken, fires lit, people present, doors open. Each a short word the painter knows. */
  has: string[];
  /** How many of something, where the amount shows (boards on the rack, coal in the tender, coals in the cups). */
  n: Record<string, number>;
  // read every frame, never painted
  hour: number; wx: Weather;
  /** The light carried, 0 for none, and whether it burns blue. */
  carried: number; blue: boolean;
  /** The cabin's fire, seen down the hatch from the room under it. */
  above: number;
}

const sceneOf = sceneAt;
/** The room the state is in, or null when it is out of doors or in the player's own cabin. */
export function roomOf(s: GameState): RoomId | null {
  const id = sceneOf(s), sc = id ? SCENES[id] : null;
  if (id && OUT_SCENES[id]) return null;
  if (id && ROOMS[id]) return ROOMS[id];
  if (s.where.at === 'travel') return null;
  const k = sc?.kind ?? (s.where.at === 'loc' ? undefined : 'cabin');
  if (k && BY_KIND[k]) return BY_KIND[k];
  return null;
}

/** A choice is still on offer: its conditions hold and, if it can be made only once, it has not been. */
function live(s: GameState, scene: string, label: string): boolean {
  const c = SCENES[scene]?.choices.find((x) => x.label === label || x.id === label);
  if (!c) return false;
  return testAll(s, c.if) && !(c.once && s.flags[onceKey(scene, c)]);
}
const done = (s: GameState, scene: string, label: string): boolean => {
  const c = SCENES[scene]?.choices.find((x) => x.label === label || x.id === label);
  return !!c && !!s.flags[onceKey(scene, c)];
};

export function deriveRoom(s: GameState, room: RoomId): RoomModel {
  const has: string[] = [], n: Record<string, number> = {};
  const f = (k: string): boolean => !!s.flags[k];
  const on = (word: string, yes: boolean): void => { if (yes) has.push(word); };
  const id = sceneOf(s) ?? '';
  const light = carriedLight(s), def = light ? ITEM[light.id] : null;
  let carried = def?.light?.power ?? 0;
  switch (room) {
    case 'hut': {
      const here = test(s, npc('radu', 'met')) && !test(s, npc('radu', 'guest'));
      on('stove', f('hearth_halt'));
      on('radu', here || test(s, npc('radu', 'gone')) || id === 'radu.meet3');
      on('away', test(s, npc('radu', 'gone')));
      on('burner', here && !f('hearth_halt'));
      on('log', id === 'radu.meet3');
      break;
    }
    case 'store':
      on('saw', live(s, 'sawmill.store', 'Take the bow saw from its outline'));
      on('axe', live(s, 'sawmill.store', 'Take the felling axe'));
      on('offcuts', live(s, 'sawmill.store', 'Take the short lengths by the door'));
      on('drawers', done(s, 'sawmill.store', 'Empty the bench drawers'));
      on('racked', done(s, 'sawmill.store', 'Go through the racks'));
      n.boards = 3 - (done(s, 'sawmill.store', 'Carry off sawn boards from the rack') ? 1 : 0) - (done(s, 'sawmill.store', 'Take more boards') ? 1 : 0);
      break;
    case 'foreman':
      on('stove', f('hearth_sawmill'));
      on('ring', !f('sawmill_ring_taken'));
      on('ledger', id === 'sawmill.ledger');
      break;
    case 'bunkhouse':
      on('turned', done(s, 'sawmill.bunkhouse', 'Turn over the four hands'));
      on('deck', !done(s, 'sawmill.bunkhouse', 'Take the rest of the deck'));
      on('lockers', done(s, 'sawmill.bunkhouse', 'Go through the lockers'));
      on('bunks', done(s, 'sawmill.bunkhouse', 'Go through the bunks'));
      break;
    case 'shop':
      on('anca', true);
      on('crate', !f('anca_plates_found'));
      break;
    case 'dispensary':
      on('ilinca', true);
      on('inside', id === 'ilinca.dispensary_in');
      on('bag', !f('ilinca_bag_found'));
      break;
    case 'kitchen':
      on('ilinca', true); on('stove', true);
      break;
    case 'winding':
      on('slate', true);
      break;
    case 'lamproom':
      on('lamp', live(s, 'mine.lamproom', 'Go along the lamp racks'));
      on('tins', live(s, 'mine.lamproom', 'Open the tins on the filling bench'));
      on('signal', live(s, 'mine.lamproom', 'The signal lamp on the windowsill'));
      on('drip', f('mine_took_lamp'));
      break;
    case 'minecabin':
      on('saint', f('mine_saint_lit'));
      break;
    case 'flooded':
      on('waist', id === 'mine.waist');
      on('brass', id === 'mine.level2' && live(s, 'mine.level2', 'Reach for the brass under the water'));
      break;
    case 'fall':
      on('line', f('mine_line'));
      break;
    case 'heading':
      on('coal', live(s, 'mine.heading', 'Take the coal already cut'));
      on('emptied', f('mine_got_key'));
      break;
    case 'beyond':
      // the dive put the light out: whatever is carried gives none here
      carried = 0;
      on('dipped', f('mine_called'));
      break;
    case 'refuge':
      on('kit', live(s, 'tunnel.refuge', `Take down the lineman's kit`));
      break;
    case 'lived':
      on('candle', live(s, 'tunnel.lived', 'Take the candle stub'));
      on('salt', f('tunnel_salt_left') && !live(s, 'tunnel.lived', 'Take the candle stub') && !done(s, 'tunnel.lived', 'Take the candle stub'));
      break;
    case 'tunnelend':
      on('far', true);
      break;
    case 'tunnel':
      on('behind', id === 'tunnel.first');
      break;
    case 'cab':
      on('locker', live(s, 'train.cab', `Open the driver's locker`));
      n.coal = 2 - (done(s, 'train.cab', 'Shovel coal from the tender') ? 1 : 0) - (done(s, 'train.cab', 'Take more coal') ? 1 : 0);
      on('ajar', (s.vars['visits_train'] ?? 0) >= 2);
      break;
    case 'corridor':
      on('tickets', live(s, 'train.second', 'Pick up the tickets on the floor'));
      on('satchel', live(s, 'train.second', `Open the child's satchel`));
      on('crossword', live(s, 'train.second', 'Finish the crossword'));
      on('opened', f('train_blind_opened'));
      break;
    case 'blind':
      on('opened', f('train_blind_opened'));
      on('down', f('train_blind_refused'));
      break;
    case 'compartment':
      on('raised', done(s, 'train.inside', 'Raise the blind'));
      on('rack', live(s, 'train.inside', 'Take what is in the rack'));
      break;
    case 'dining':
      on('felt', f('train_cup_felt'));
      on('drunk', done(s, 'train.dining', 'Drink it'));
      break;
    case 'sleeper':
      on('blanket', live(s, 'train.sleeper', 'Strip a berth of its blanket'));
      on('case', id === 'train.briefcase');
      on('badge', live(s, 'train.briefcase', 'Take the pass from the lid pocket'));
      break;
    case 'van':
      on('watch', !f('train_watch_taken'));
      on('umbrella', live(s, 'train.watches', 'Take an umbrella apart for its ribs'));
      on('sack', live(s, 'train.van', 'Go through the mail sack'));
      on('tray', id === 'train.watches');
      break;
    case 'cell':
      on('fire', f('hearth_shrine'));
      on('blanket', live(s, 'shrine.cell', 'Take the blanket from the bed-shelf'));
      on('herbs', live(s, 'shrine.cell', 'Take down what is left of the herbs'));
      break;
    case 'niche':
      on('horn', live(s, 'shrine.niche', 'Take down the horn'));
      on('glove', live(s, 'shrine.niche', 'Unfold the cloth'));
      break;
    case 'cellar':
      on('jam', live(s, 'farm.cellar', 'Take plum jam from the top shelf'));
      on('pickles', live(s, 'farm.cellar', 'Take pickles'));
      on('kraut', live(s, 'farm.cellar', 'Open the cabbage barrel'));
      on('tuica', live(s, 'farm.cellar', 'Tap the demijohn'));
      on('nest', live(s, 'farm.cellar', 'Look behind the barrels'));
      break;
    case 'basement':
      on('book', live(s, 'story.basement', 'Open the book on the reading stand'));
      on('passage', f('know_ledger'));
      on('glow', id === 'story.ninth_fire');
      on('box', id === 'story.last_match');
      n.cups = id === 'story.ninth_fire' ? 8 : 0;
      n.hearths = Math.min(8, s.vars['hearths'] ?? 0);
      break;
    case 'passage':
      on('kit', live(s, 'story.passage', 'Take what the keepers left'));
      on('stroke', done(s, 'story.passage', 'Add a stroke beside your own'));
      break;
  }
  return {
    room, has: has.sort(), n,
    hour: hourOf(s), wx: s.weather,
    carried, blue: !!def?.tags?.includes('bluelight'),
    above: room === 'basement' && s.where.at === 'cabin' ? s.fire.heat : 0,
  };
}

/** Changes whenever the room has to be painted again; the hour, the weather and the light carried are not in it. */
export const roomSignature = (m: RoomModel): string => `${m.room}|${m.has.join(',')}|${Object.entries(m.n).map(([k, v]) => `${k}${v}`).join(',')}`;
