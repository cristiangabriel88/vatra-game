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
/** What fills the window frame: nothing, rags stuffed in, boards nailed over, glass set from shards with pine glue, or a whole pane. */
export type WindowState = 'open' | 'rags' | 'boarded' | 'glazed' | 'pane';
/** Where rain comes through a bad roof, and what it spoils there. */
export type LeakSpot = 'bed' | 'shelves' | 'hearth' | 'door';
/** A drip through the roof. `under`: the vessel set to catch it (an item id) and `got`: how many measures it holds. */
export interface Leak { spot: LeakSpot; under?: string; got?: number; /** When it started: the first hour only drips, giving you time to act. */ since?: number }
export type Slot = 'body' | 'feet' | 'hands' | 'head' | 'back' | 'light' | 'hand';
/** `keep`: keeping a hearth fire away from their own place (see `NpcDef.keeper`). */
export type NpcStatus = 'unknown' | 'met' | 'home' | 'gone' | 'dead' | 'keep';
/** `guest`: met, and staying at the cabin for now (see the `guest` npc effect). */
export type NpcIs = 'unknown' | 'met' | 'home' | 'gone' | 'dead' | 'keep' | 'alive' | 'known' | 'companion' | 'away' | 'guest';
export type Job = 'rest' | 'wood' | 'forage' | 'water' | 'cook' | 'mend' | 'watch' | 'garden' | 'fish' | 'trap';
export type Mode = 'forgiving' | 'hard' | 'permadeath';

/** Visual backdrop for the scene canvas. */
export type Mat = 'cloth' | 'wadding' | 'wool' | 'felt' | 'leather' | 'fleece' | 'oilskin' | 'rubber';

export type SceneKind =
  | 'cabin' | 'clearing' | 'forest' | 'deepforest' | 'village' | 'tower' | 'rail' | 'tunnel'
  | 'water' | 'mine' | 'shrine' | 'station' | 'grave' | 'farm' | 'sawmill' | 'train' | 'cellar' | 'void'
  /** Somebody else's room: a hut, a shop, a kitchen. Drawn as that room, never as the player's cabin. */
  | 'room';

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
  | { t: 'since'; k: string; op: Op; days: number } // days since the day stored in var k (never stamped = very long ago)
  | { t: 'hour'; from: number; to: number } // clock hour in [from, to), wrapping past midnight when from > to
  | { t: 'leg'; dir: 'out' | 'home' | 'any'; to?: string[] } // on the road: going out, coming home, toward a place
  | { t: 'nearHome' }                       // on the last stretch of the walk home
  | { t: 'defence'; op: Op; v: number }     // how well the cabin is defended (systems/cabin defence)
  | { t: 'part'; p: Part; op: Op; v: number } // the condition of a part of the cabin, 0..100
  | { t: 'window'; in: WindowState[] }      // what fills the window frame
  | { t: 'leak'; spot?: LeakSpot }          // the roof is letting rain in (at this spot)
  | { t: 'rank'; op: Op; v: number }        // how good a home the cabin is: 0 shelter, 1 hut, 2 cabin, 3 home
  | { t: 'pests'; op: Op; v: number }       // how many mice are in the house, 0..100
  | { t: 'soot'; op: Op; v: number }        // soot in the chimney, 0..100
  | { t: 'bright'; n: number }              // carrying a working light of at least this power (candle 1, torch or oil lamp 2, storm or carbide lamp 3)
  | { t: 'armed'; n: number }               // carrying something with at least this weapon value
  | { t: 'worn'; tag: string }              // the best tool with this tag could do with sharpening or mending
  | { t: 'room' }                           // there is a bed for one more resident (systems/cabin beds)
  | { t: 'placed'; id: string }             // this item is on display in the cabin (a keepsake on the shelf)
  | { t: 'sparky' }                          // something that throws sparks (pine) is burning in the grate
  | { t: 'canLight' }                        // you can get a flame: the fire, steel, lighter, match, flint and blade, lens in sun, ember pot
  | { t: 'unsure' }                          // some journal entry was written while your mind was bad and is not yet gone over
  | { t: 'keeps'; id?: string; loc?: string } // someone keeps a hearth fire: this person, at this hearth, or both
  | { t: 'spent'; id: string; n: number }   // at most n ordinary topics with this person are still unheard
  | { t: 'hdays'; loc: string; op: Op; v: number } // days of wood left in this relit hearth (0 when cold)
  | { t: 'attention'; op: Op; v: number }   // how much the fires you keep draw what listens in the dark (systems/listener)
  | { t: 'canSupply' }                       // you have two logs and a meal's worth of food to leave for a keeper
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
  /** `guest`: stays at the cabin for `days` nights (default 1) without moving in. */
  /** `keep`: goes to keep the hearth fire at `loc` for good. */
  | { t: 'npc'; id: string; to: 'meet' | 'join' | 'leave' | 'die' | 'guest' | 'keep'; days?: number; loc?: string }
  | { t: 'stamp'; k: string }                     // var k = today (read with the `since` condition)
  | { t: 'sleepOn'; rate: number }                // when the scene closes, sleep out the rest of an interrupted night
  | { t: 'waitUntil'; h: number }                 // pass time awake until the next h:00
  | { t: 'remember'; id: string; text: string }   // adds a line to an NPC's memory log
  | { t: 'talk'; id: string }                     // open the conversation screen with an NPC
  | { t: 'trade'; id: string }                    // open barter with an NPC
  | { t: 'journal'; id: string }
  | { t: 'forget' }                               // lose one journal fact (pedlar's price)
  | { t: 'unforget' }                             // get back the last journal entry lost to `forget`
  | { t: 'forecast' }                             // say what the sky shows about the coming weather (from the window)
  | { t: 'confirm' }                              // go over unsure journal entries: they become sure, and can be linked
  | { t: 'nextWx'; to: Weather }                  // decide what the weather turns to next (a forecast that comes true)
  | { t: 'discover'; loc: string }
  | { t: 'unlock'; k: Feature }
  | { t: 'log'; text: string }
  | { t: 'tension'; d: number }
  | { t: 'damage'; part: Part; d: number }        // negative d damages, positive repairs
  | { t: 'leak'; spot: LeakSpot; under?: string }  // rain comes through the roof here (with a vessel set under it)
  | { t: 'catch'; spot: LeakSpot }                 // set the best free vessel under the drip at this spot
  | { t: 'window'; to: WindowState }               // put this in the window frame
  | { t: 'pests'; d: number }                      // more mice (or fewer, below zero)
  | { t: 'soot'; to: number }                      // the chimney's soot burned or swept down to this
  | { t: 'mendWorst'; gain: number }               // someone mends the worst part of the house properly
  | { t: 'stopLeaks' }                             // the drips are stopped for now (what was caught goes to the stores)
  | { t: 'bedAside' }                              // the bed is dragged out from under the drip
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
  | { t: 'feedHearth'; loc: string }              // a log on a relit hearth: a day more of fire, up to five
  | { t: 'supply'; id: string }                   // leave two logs and a meal's worth of food for this keeper
  | { t: 'firecolor'; c: 'blue' | 'green' | 'white' | 'none' }
  | { t: 'weather'; to: Weather }
  | { t: 'home' }                                 // return to the cabin immediately
  | { t: 'shortcut' }                             // on the way home: only one leg of the walk is left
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
  /** Stable key: `once` and `daily` remember the choice by it (default: the label). In a talk, `said(npc, id)` tests it. */
  id?: string;
  /** Hidden until the next dawn once picked. */
  daily?: boolean;
  /** Always offered, even when its answer has been heard (services: treatment, sharpening, a shared meal). */
  repeat?: boolean;
  /** Text for the second and later picks of a `repeat` choice. */
  again?: Text;
  /** The label this choice had in save version 1, when it was reworded (lets old saves keep `once` progress). */
  was?: string;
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
  /** Pressed again straight after itself, it is ignored. */
  noRepeat?: boolean;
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
  /** Someone or something is at the door: what the spy-hole (or the attic lookout) shows. With either built, the
   * scene offers "Look through the spy-hole" first. */
  door?: Text;
}

export type Trigger = 'cabin' | 'night' | 'dawn' | 'travel' | 'forage' | 'radio' | 'manual' | 'home';

export interface Encounter extends Scene {
  trig: Trigger;
  cat: 'cabin' | 'wild' | 'human' | 'quiet' | 'chain' | 'radio' | 'dark';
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
  /** Dawn encounters only: may also play on the first cabin action of a day you did not sleep through (written for both). */
  awake?: boolean;
  /** For a follow-up queued with `later`: days it may wait for a fitting moment before it is dropped (default 6). */
  expire?: number;
  /** Something comes to the cabin from outside: to the door, into the yard, or to a window. At night the tripwire
   * bells and the porch stones warn of it, closed shutters keep window visits away, the thorn fence keeps animals
   * out of the yard, and the salt dish and the salt glove cut what a visitor takes. */
  visit?: 'door' | 'yard' | 'window';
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
  /** How it burns in an open fireplace. kw: heat given while it is properly alight. burn: minutes it burns once
   *  alight, on a fire of its own size. catch: minutes it takes to catch on a working fire (far longer on bare coals).
   *  coal: minutes of glowing coal bed it leaves behind. glow: burns as coals, without a flame (charcoal, coal). */
  fuel?: { kw: number; burn: number; catch: number; coal: number; smoke?: number; spark?: number; tinder?: boolean; glow?: boolean };
  food?: {
    food?: number; water?: number; mind?: number; warmth?: number; rest?: number; health?: number;
    /** How it is taken: default 'drink' for the drink category, else 'eat'. Smoking needs a flame. */
    verb?: 'eat' | 'drink' | 'smoke';
    /** One portion in words, for the feed: "a cigarette", "a cup of milk". Default: "the <name>". */
    unit?: string;
    /** Days until it spoils. Absent = keeps forever. */
    spoil?: number;
    /** Chance (0..1) of making you ill when eaten. */
    risk?: number; ill?: string;
    /** Item left behind after use, e.g. an empty tin. */
    leaves?: string;
    /** What it turns into once it has stood about an hour: hot water goes cold. */
    cools?: string;
  };
  med?: { cures?: string[]; health?: number; mind?: number; rest?: number };
  /** mat: what it is made of, which decides how it takes rain and dries (see systems/wet.ts). */
  wear?: { slot: Slot; warm?: number; rain?: number; carry?: number; mat?: Mat };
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
  /** Only listed when true: for what is learned or found, never for what comes and goes. */
  if?: Cond[];
  /** Listed but greyed unless all are true (snow lying, say); `hint` says what is missing. */
  needs?: Cond[];
  hint?: string;
  desc?: string;
}

export interface Upgrade {
  id: string;
  name: string;
  area: 'house' | 'hearth' | 'room' | 'kitchen' | 'bedroom' | 'attic' | 'basement' | 'workshop' | 'yard' | 'defence' | 'comfort';
  desc: string;
  /** Line written to the feed when built. */
  built?: string;
  cost: Ing[];
  tools?: string[];
  time: number;
  /** Only listed when true: for what is learned or found, never for what comes and goes. */
  if?: Cond[];
  /** Listed but greyed unless all are true (a part in good enough shape, say); `hint` says what is missing. */
  needs?: Cond[];
  hint?: string;
  bonus?: { insul?: number; defence?: number; comfort?: number; storage?: number; dry?: number; water?: number; foodKeep?: number };
  fx?: Effect[];
  /** An improvement to a part of the cabin: how fast it wears from now on (×) and how much a storm takes from it (×). */
  part?: { p: Part; decay?: number; storm?: number };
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
  /** Only worsens while warmth is below this (a chill turns to fever if you stay cold). */
  worsenCold?: number;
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
  /** season: what they bring only at that time of year, on top of the usual stock. */
  trader?: { stock: [string, number][]; wants: string[]; markup?: number; season?: Partial<Record<Season, [string, number][]>> };
  /** First line when a conversation opens; variants by state (first talk, trust, place, time, recent events). */
  greet?: Text;
  /** How the conversation is closed: the first entry whose `if` holds is offered. Default: "Leave it there". */
  bye?: Bye[];
  /** Conversation topics; a topic is a choice shown on the talk screen. */
  topics: Choice[];
  /** Scenes reachable from topics. */
  scenes?: Scene[];
  /** If any group is true at dawn, they leave. */
  leaveIf?: Cond[];
  /** Line shown when they leave of their own accord. */
  leaveText?: string;
  /** They can be asked, late in their talk, to keep a relit hearth fire for good (content/hearths.ts builds the topic). */
  keeper?: KeeperDef;
}

export interface KeeperDef {
  /** Their own hearth-house: they keep only that fire, and stay where they live. Without it they go to any lit hearth. */
  own?: string;
  /** him / her: used in the generated labels. */
  pro: 'him' | 'her';
  /** Extra conditions for the question to be offered (story arcs still open, and so on). */
  if?: Cond[];
  /** A scene of theirs with the arguments, for the stubborn: the fitting one goes on to `keep.<id>`. */
  argue?: string;
  /** Their answer when asked (or, for the stubborn, once convinced), before you name a hearth. */
  ask: Text;
  /** What they say and do when they agree. Must read true wherever you ask them. */
  agree: Text;
  /** Story state to tidy when they agree (a pending question, a house they were living in). */
  fx?: Effect[];
  /** One sentence for the hearth room while they keep it. */
  line: Text;
  /** Their greeting when you find them at the hearth they keep, away from their own place (unused with `own`). */
  greet?: Text;
}

export interface Bye {
  label: string;
  if?: Cond[];
  text?: Text;
  fx?: Effect[];
  /** A scene of this person's to open instead of closing (e.g. the move-in question). */
  goto?: string;
}

export interface JournalEntry {
  id: string;
  tab: 'fact' | 'question' | 'place' | 'person' | 'object';
  title: string;
  text: string;
}

export interface JournalLink { a: string; b: string; text: string; fx?: Effect[] }

/** An ending: each paragraph may vary with the state it was reached in. `stay` is the choice to go on playing;
 *  leave it out where the player has left the valley. */
export interface EndingDef { id: string; title: string; text: Text[]; secret?: boolean; stay?: { label: string; desc: string } }

// --------------------------------------------------------------------- state
/** wet: 0..100 for clothing soaked by the weather; frozen: wet and frozen stiff; hung: taken off and hung by a fire to dry. */
export interface Stack { id: string; n: number; c?: number; age?: number; wet?: number; frozen?: true; hung?: true }

export interface FireState {
  /** 0 dead, 1..12 embers, 13+ flame. */
  heat: number;
  /** Everything in the grate, burning together. left/total: minutes of burning. lit: 0..1, how far it has caught
   *  (missing means alight, as in older saves). */
  fuel: { id: string; left: number; total: number; lit?: number }[];
  /** The bed of live coals, in minutes it would glow on its own in an open grate. */
  coals: number;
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
}

export type Where =
  | { at: 'cabin' }
  /** from/min: a cross-country walk set out from another place (not the cabin), and its total minutes. */
  | { at: 'travel'; to: string; route: string; leg: number; legs: number; back: boolean; from?: string; min?: number; rests?: number }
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
    /** How each part was last mended: a patch (rags, tarp, bark) cannot make it sound and wears out fast; a proper repair can. */
    fix: Record<Part, 'patch' | 'proper'>;
    window: WindowState;
    leaks: Leak[];
    /** Mice in the house, 0..100. */
    pests?: number;
  };
  stash: Stack[];
  pack: Stack[];
  equip: Partial<Record<Slot, string>>;
  flags: Record<string, true>;
  vars: Record<string, number>;
  /** Answers already given, by `<scene>|<choice key>`: a hash of the text shown. A choice whose answer would be the same is not offered again. */
  heard: Record<string, number>;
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
  /** Lines the passing of time has already told this day or night (see stretchOf), so none is told twice in one. */
  told?: { at: number; lines: string[] };
  deaths: number;
  ended: string | null;
  endings: string[];
  lastDay: number;
}
