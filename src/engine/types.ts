// Core type definitions for VATRA. All content is declarative data built from these types.

export type Phase = 'dawn' | 'morning' | 'afternoon' | 'dusk' | 'evening' | 'night';
export type Season = 'autumn' | 'firstsnow' | 'winter' | 'thaw';
export type Weather =
  | 'clear' | 'overcast' | 'drizzle' | 'rain' | 'downpour' | 'storm' | 'mist' | 'fog'
  | 'wind' | 'gale' | 'frost' | 'snow' | 'blizzard' | 'mild' | 'still';
export type StatKey = 'food' | 'water' | 'warmth' | 'rest' | 'mind' | 'health';
export type Risk = 'safe' | 'uncertain' | 'risky' | 'desperate';
export type Beat = 'comfort' | 'curiosity' | 'unease' | 'suspense' | 'danger' | 'relief' | 'discovery';
export type Op = '>=' | '<=' | '==' | '>' | '<' | '!=';
export type Part = 'roof' | 'walls' | 'door' | 'windows' | 'chimney';
export type Slot = 'body' | 'feet' | 'hands' | 'head' | 'back' | 'light' | 'hand';
export type NpcStatus = 'unknown' | 'met' | 'home' | 'gone' | 'dead';
export type NpcIs = 'unknown' | 'met' | 'home' | 'gone' | 'dead' | 'alive' | 'known' | 'companion' | 'away';
export type Job = 'rest' | 'wood' | 'forage' | 'water' | 'cook' | 'mend' | 'watch' | 'garden' | 'fish' | 'trap';
export type Mode = 'forgiving' | 'hard' | 'permadeath';

/** Visual backdrop for the scene canvas. */
export type SceneKind =
  | 'cabin' | 'clearing' | 'forest' | 'deepforest' | 'village' | 'tower' | 'rail' | 'tunnel'
  | 'water' | 'mine' | 'shrine' | 'station' | 'grave' | 'farm' | 'sawmill' | 'train' | 'cellar' | 'void';

/** Things that can be switched on in the interface as the game reveals itself. */
export type Feature =
  | 'warmth' | 'hunger' | 'thirst' | 'rest' | 'mind' | 'health' | 'inventory' | 'time' | 'weather'
  | 'outside' | 'craft' | 'cabin' | 'people' | 'map' | 'journal' | 'radio' | 'cook' | 'build'
  | 'basement' | 'attic' | 'well' | 'garden' | 'sleep' | 'room' | 'defence';

// ---------------------------------------------------------------- conditions
export type Cond =
  | { t: 'flag'; k: string }
  | { t: 'var'; k: string; op: Op; v: number }
  | { t: 'item'; id: string; n: number }
  | { t: 'tag'; tag: string; n: number }
  | { t: 'phase'; in: Phase[] }
  | { t: 'weather'; in: Weather[] }
  | { t: 'season'; in: Season[] }
  | { t: 'day'; op: Op; v: number }
  | { t: 'stat'; k: StatKey; op: Op; v: number }
  | { t: 'place'; in: string[] }            // 'cabin', 'travel', or a location id
  | { t: 'npc'; id: string; is: NpcIs }
  | { t: 'bond'; id: string; op: Op; v: number }
  | { t: 'upgrade'; id: string }
  | { t: 'fire'; op: Op; v: number }        // hearth heat 0..100
  | { t: 'residents'; op: Op; v: number }
  | { t: 'feature'; k: Feature }
  | { t: 'injured'; id?: string }
  | { t: 'mode'; in: Mode[] }
  | { t: 'dark' }                           // night or evening without a carried light
  | { t: 'not'; c: Cond }
  | { t: 'any'; cs: Cond[] }
  | { t: 'all'; cs: Cond[] };

// ------------------------------------------------------------------- effects
export type Effect =
  | { t: 'give'; id: string; n: number }
  | { t: 'take'; id: string; n: number }
  | { t: 'takeTag'; tag: string; n: number }
  | { t: 'loot'; table: string; rolls?: number }
  | { t: 'stat'; k: StatKey; d: number }
  | { t: 'flag'; k: string; v: boolean }
  | { t: 'var'; k: string; d: number }
  | { t: 'setvar'; k: string; v: number }
  | { t: 'time'; min: number }
  | { t: 'injury'; id: string }
  | { t: 'cure'; id: string }
  | { t: 'bond'; id: string; d: number }
  | { t: 'npc'; id: string; to: 'meet' | 'join' | 'leave' | 'die' }
  | { t: 'remember'; id: string; text: string }   // adds a line to an NPC's memory log
  | { t: 'talk'; id: string }                     // open the conversation screen with an NPC
  | { t: 'trade'; id: string }                    // open barter with an NPC
  | { t: 'journal'; id: string }
  | { t: 'forget' }                               // lose one journal fact (pedlar's price)
  | { t: 'discover'; loc: string }
  | { t: 'unlock'; k: Feature }
  | { t: 'log'; text: string }
  | { t: 'tension'; d: number }
  | { t: 'damage'; part: Part; d: number }        // negative d damages, positive repairs
  | { t: 'wear'; tag: string; d: number }         // wear down the best tool with this tag
  | { t: 'schedule'; id: string; days: number }   // queue an encounter
  | { t: 'ending'; id: string }
  | { t: 'die'; cause: string }
  | { t: 'sound'; id: string }
  | { t: 'cue'; id: string }                      // one-off visual cue on the scene canvas
  | { t: 'learn'; id: string }                    // learn a recipe
  | { t: 'grant'; id: string }                    // grant a cabin upgrade
  | { t: 'place'; id: string }                    // put a keepsake/comfort item on display
  | { t: 'mark'; id: string; on: boolean }          // leave (or clear) a trace in the cabin: see content/marks.ts
  | { t: 'fire'; d: number }                      // nudge hearth heat
  | { t: 'firecolor'; c: 'blue' | 'green' | 'white' | 'none' }
  | { t: 'weather'; to: Weather }
  | { t: 'home' }                                 // return to the cabin immediately
  | { t: 'companion'; id: string | null };

// -------------------------------------------------------------------- scenes
export type Text = string | { if?: Cond[]; t: string }[];

export interface Outcome {
  /** Base weight. */
  w: number;
  /** Only eligible when all are true. */
  if?: Cond[];
  /** Weight multipliers applied when their conditions hold. */
  mods?: { if: Cond[]; mul: number }[];
  text: Text;
  fx?: Effect[];
  goto?: string;
}

export interface Choice {
  label: string;
  /** Rough danger shown to the player. */
  risk?: Risk;
  /** Hidden unless all are true. */
  if?: Cond[];
  /** Shown but disabled unless all are true; `hint` explains what is missing. */
  needs?: Cond[];
  hint?: string;
  /** Minutes this choice takes. */
  time?: number;
  /** Can be picked once per game; hidden afterwards. */
  once?: boolean;
  /** Shorthand for a single certain outcome. */
  text?: Text;
  fx?: Effect[];
  /** The part of the room this belongs to, so it can also be reached by pointing at the picture. */
  at?: string;
  /** Scene id to enter next. Special values: 'leave' (leave a location and travel home), 'end' (close the scene). */
  goto?: string;
  /** Weighted outcomes; overrides the shorthand above. */
  outcomes?: Outcome[];
}

export interface Scene {
  id: string;
  title?: string;
  text: Text;
  /** Backdrop override. */
  kind?: SceneKind;
  onEnter?: Effect[];
  choices: Choice[];
}

export type Trigger = 'cabin' | 'night' | 'dawn' | 'travel' | 'forage' | 'radio' | 'manual';

export interface Encounter extends Scene {
  trig: Trigger;
  cat: 'cabin' | 'wild' | 'human' | 'quiet' | 'chain' | 'radio';
  beats: Beat[];
  /** Selection weight. */
  w: number;
  /** Days before it may recur. Ignored when `once`. */
  cd?: number;
  once?: boolean;
  when?: Cond[];
  /** Further scenes reachable by `goto`. */
  sub?: Scene[];
  /** For travel encounters: only on routes with one of these tags. */
  route?: string[];
}

// --------------------------------------------------------------------- items
export type ItemCat =
  | 'fuel' | 'natural' | 'salvage' | 'tool' | 'light' | 'food' | 'drink' | 'medical'
  | 'clothing' | 'home' | 'trade' | 'paper' | 'unique';

export interface ItemDef {
  id: string;
  name: string;
  cat: ItemCat;
  desc: string;
  /** Weight in kg per unit. */
  w: number;
  /** Barter value per unit. */
  v: number;
  tags?: string[];
  /** Has a condition (0..100) and does not stack. */
  dur?: boolean;
  /** Item tag of the material that repairs it. */
  repair?: string;
  fuel?: { heat: number; burn: number; smoke?: number; spark?: number; tinder?: boolean };
  food?: {
    food?: number; water?: number; mind?: number; warmth?: number; rest?: number; health?: number;
    /** Days until it spoils. Absent = keeps forever. */
    spoil?: number;
    /** Chance (0..1) of making you ill when eaten. */
    risk?: number; ill?: string;
    /** Item left behind after use, e.g. an empty tin. */
    leaves?: string;
  };
  med?: { cures?: string[]; health?: number; mind?: number; rest?: number };
  wear?: { slot: Slot; warm?: number; rain?: number; carry?: number };
  light?: { power: number };
  /** Bonus in a stand-off when carried. */
  weapon?: number;
  unique?: boolean;
  /** Comfort it gives when displayed in the cabin. */
  comfort?: number;
  /** Journal entry gained by reading or examining it. */
  read?: string;
  /** Recipe learned by reading it. */
  teaches?: string[];
  /** A scene opened by using it. */
  use?: { label: string; scene: string };
}

export interface Ing { id?: string; tag?: string; n: number }

export interface Recipe {
  id: string;
  name: string;
  station: 'hands' | 'fire' | 'bench' | 'smokehouse';
  kind: 'craft' | 'cook' | 'sew' | 'carpentry' | 'repair' | 'preserve' | 'dismantle';
  in: Ing[];
  /** Tool tags required but not consumed. */
  tools?: string[];
  out: [string, number][];
  /** Minutes. */
  time: number;
  /** Must be learned (via the `learn` effect or a manual) before it appears. */
  secret?: boolean;
  /** Only listed when true. */
  if?: Cond[];
  desc?: string;
}

export interface Upgrade {
  id: string;
  name: string;
  area: 'hearth' | 'room' | 'kitchen' | 'bedroom' | 'attic' | 'basement' | 'workshop' | 'yard' | 'defence' | 'comfort';
  desc: string;
  /** Line written to the feed when built. */
  built?: string;
  cost: Ing[];
  tools?: string[];
  time: number;
  if?: Cond[];
  bonus?: { insul?: number; defence?: number; comfort?: number; storage?: number; dry?: number; water?: number; foodKeep?: number };
  fx?: Effect[];
}

export interface Ailment {
  id: string;
  name: string;
  kind: 'injury' | 'illness';
  desc: string;
  /** Per-hour stat changes while active. */
  drain?: Partial<Record<StatKey, number>>;
  /** Days until it heals by itself (when treated, half). 0 = never without treatment. */
  days: number;
  /** Item tags that treat it. */
  treat?: string[];
  /** Becomes this if untreated for `worsenDays`. */
  worsen?: string;
  worsenDays?: number;
  /** Travel time multiplier, e.g. 1.3 for a sprained ankle. */
  slow?: number;
}

// --------------------------------------------------------------------- world
export interface RouteDef {
  id: string;
  name: string;
  desc: string;
  /** One-way minutes in fair weather. */
  min: number;
  /** 0 calm .. 3 dangerous. */
  risk: 0 | 1 | 2 | 3;
  tags?: string[];
  if?: Cond[];
}

export interface LocationDef {
  id: string;
  name: string;
  blurb: string;
  kind: SceneKind;
  /** Where the forester's ink puts it (0..100 map units). */
  ink: { x: number; y: number };
  /** Where it really is, if the ink is wrong. Corrected on first visit. */
  real?: { x: number; y: number };
  /** Extra conditions for it to appear on the map even when discovered. */
  if?: Cond[];
  routes: RouteDef[];
  /** Id of the entry scene. */
  start: string;
  scenes: Scene[];
}

export interface NpcDef {
  id: string;
  name: string;
  /** Short name used in running text. */
  short: string;
  role: string;
  desc: string;
  traits: string[];
  /** Item ids or tags they are glad to receive. */
  likes: string[];
  dislikes?: string[];
  jobs: Job[];
  /** A job they do noticeably well. */
  best?: Job;
  /** Item placed in the cabin when they move in. */
  keepsake?: string;
  romance?: boolean;
  trader?: { stock: [string, number][]; wants: string[]; markup?: number };
  /** Conversation topics; a topic is a choice shown on the talk screen. */
  topics: Choice[];
  /** Scenes reachable from topics. */
  scenes?: Scene[];
  /** If any group is true at dawn, they leave. */
  leaveIf?: Cond[];
  /** Line shown when they leave of their own accord. */
  leaveText?: string;
}

export interface JournalEntry {
  id: string;
  tab: 'fact' | 'question' | 'place' | 'person' | 'object';
  title: string;
  text: string;
}

export interface JournalLink { a: string; b: string; text: string; fx?: Effect[] }

export interface EndingDef { id: string; title: string; text: string[]; secret?: boolean }

// --------------------------------------------------------------------- state
export interface Stack { id: string; n: number; c?: number; age?: number }

export interface FireState {
  /** 0 dead, 1..12 embers, 13+ flame. */
  heat: number;
  fuel: { id: string; left: number; total: number }[];
  banked: boolean;
  soot: number;
  ash: number;
  color: 'none' | 'blue' | 'green' | 'white';
  colorUntil: number;
}

export interface NpcState {
  status: NpcStatus;
  bond: number;
  job: Job;
  mem: string[];
  since: number;
  hungry: number;
  romance?: boolean;
}

export type Where =
  | { at: 'cabin' }
  | { at: 'travel'; to: string; route: string; leg: number; legs: number; back: boolean }
  | { at: 'loc'; loc: string };

export interface GameState {
  v: number;
  seed: number;
  rng: number;
  mode: Mode;
  /** Minutes since day 1, 00:00. */
  t: number;
  weather: Weather;
  weatherUntil: number;
  stats: Record<StatKey, number>;
  ailments: { id: string; since: number; treated: boolean }[];
  fire: FireState;
  cabin: { parts: Record<Part, number>; upgrades: string[]; placed: string[]; ashLine: boolean; windowLamp: boolean; barred: boolean;
    /** Lamps and candles left in the cabin that are burning, by item id. */
    lights: Record<string, true>;
    /** Traces left in the room by things that happened: scratches, mud, a handprint. Each fades after a few days. */
    marks: { id: string; day: number }[];
  };
  stash: Stack[];
  pack: Stack[];
  equip: Partial<Record<Slot, string>>;
  flags: Record<string, true>;
  vars: Record<string, number>;
  features: Feature[];
  npcs: Record<string, NpcState>;
  companion: string | null;
  where: Where;
  /** Active scene id, if any, and the scene to return to in a location. */
  scene: string | null;
  node: string | null;
  /** NPC id while a conversation is open. */
  talk: string | null;
  /** NPC id while barter is open. */
  trade: string | null;
  /** Encounters waiting to play as soon as the current scene closes. */
  queue: string[];
  /** Set when the night's sleep was interrupted, so the player can go back to bed. */
  sleepDebt: number;
  seen: Record<string, number>;
  sched: { id: string; day: number }[];
  journal: { id: string; day: number; unsure?: boolean }[];
  links: string[];
  recipes: string[];
  discovered: string[];
  visited: Record<string, number>;
  director: { tension: number; lastDanger: number; lastDiscovery: number; lastEvent: number; lastBeat: Beat; quietUntil: number };
  feed: { s: string; k: string }[];
  deaths: number;
  ended: string | null;
  endings: string[];
  lastDay: number;
}
