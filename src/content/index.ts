// The content registry: gathers every content file into lookup tables.
import type { Encounter, JournalEntry, JournalLink, LocationDef, NpcDef, Scene } from '../engine/types';

import * as cabinE from './encounters/cabin';
import * as radioE from './encounters/radio';
import * as nightE from './encounters/night';
import * as dawnE from './encounters/dawn';
import * as travelE from './encounters/travel';
import * as forageE from './encounters/forage';
import * as peopleE from './encounters/people';
import * as darkE from './encounters/dark';
import * as houseE from './encounters/house';
import * as listenerE from './encounters/listener';
import * as storyE from './story';

import * as blind from './locations/blind';
import * as tower from './locations/tower';
import * as weir from './locations/weir';
import * as cemetery from './locations/cemetery';
import * as farm from './locations/farm';
import * as village from './locations/village';
import * as shrine from './locations/shrine';
import * as halt from './locations/halt';
import * as tunnel from './locations/tunnel';
import * as train from './locations/train';
import * as sawmill from './locations/sawmill';
import * as mine from './locations/mine';
import * as station from './locations/station';
import * as hollow from './locations/hollow';

import * as ilinca from './npcs/ilinca';
import * as bogdan from './npcs/bogdan';
import * as radu from './npcs/radu';
import * as tudora from './npcs/tudora';
import * as costin from './npcs/costin';
import * as anca from './npcs/anca';
import * as simion from './npcs/simion';
import * as lia from './npcs/lia';
import * as vasile from './npcs/vasile';
import * as dorin from './npcs/dorin';
import * as petra from './npcs/petra';
import * as nobody from './npcs/nobody';

import { JOURNAL_CORE, LINKS } from './journal';
import { keeperContent } from './keepers';

type Mod = { encounters?: Encounter[]; journal?: JournalEntry[]; location?: LocationDef; npc?: NpcDef; scenes?: Scene[] };
const mods: Mod[] = [
  cabinE, radioE, nightE, dawnE, travelE, forageE, peopleE, darkE, houseE, listenerE, storyE,
  blind, tower, weir, cemetery, farm, village, shrine, halt, tunnel, train, sawmill, mine, station, hollow,
  ilinca, bogdan, radu, tudora, costin, anca, simion, lia, vasile, dorin, petra, nobody,
];

export const ENCOUNTERS: Encounter[] = [];
export const LOCATIONS: LocationDef[] = [];
export const NPCS: NpcDef[] = [];
export const JOURNAL: Record<string, JournalEntry> = {};
export const SCENES: Record<string, Scene> = {};
/** Which location a scene belongs to, if any. */
export const SCENE_LOC: Record<string, string> = {};
export const JLINKS: JournalLink[] = LINKS;
export const DUPLICATES: string[] = [];

const reg = (sc: Scene, loc?: string): void => {
  if (SCENES[sc.id]) DUPLICATES.push(`scene ${sc.id}`);
  SCENES[sc.id] = sc;
  if (loc) SCENE_LOC[sc.id] = loc;
};

for (const j of JOURNAL_CORE) JOURNAL[j.id] = j;
for (const m of mods) {
  for (const e of m.encounters ?? []) {
    ENCOUNTERS.push(e);
    reg(e);
    for (const sub of e.sub ?? []) reg(sub);
  }
  for (const sc of m.scenes ?? []) reg(sc);
  if (m.location) {
    LOCATIONS.push(m.location);
    for (const sc of m.location.scenes) reg(sc, m.location.id);
  }
  if (m.npc) {
    NPCS.push(m.npc);
    for (const sc of m.npc.scenes ?? []) reg(sc);
  }
  for (const j of m.journal ?? []) {
    if (JOURNAL[j.id]) DUPLICATES.push(`journal ${j.id}`);
    JOURNAL[j.id] = j;
  }
}

// people who can keep a hearth fire: their question, their scene, and what every hearth room offers
for (const sc of keeperContent(NPCS, LOCATIONS)) reg(sc);

export const ENCOUNTER: Record<string, Encounter> = Object.fromEntries(ENCOUNTERS.map((e) => [e.id, e]));
export const LOCATION: Record<string, LocationDef> = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));
export const NPC: Record<string, NpcDef> = Object.fromEntries(NPCS.map((n) => [n.id, n]));
