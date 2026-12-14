// Small constructors so content files read like prose rather than object soup.
import type {
  Cond, Effect, Feature, LeakSpot, Mode, NpcIs, Op, Part, Phase, Season, StatKey, Weather, WindowState,
} from './types';

// ---- conditions
export const flag = (k: string): Cond => ({ t: 'flag', k });
export const not = (c: Cond): Cond => ({ t: 'not', c });
export const noflag = (k: string): Cond => not(flag(k));
export const any = (...cs: Cond[]): Cond => ({ t: 'any', cs });
export const all = (...cs: Cond[]): Cond => ({ t: 'all', cs });
export const v = (k: string, op: Op, n: number): Cond => ({ t: 'var', k, op, v: n });
export const has = (id: string, n = 1): Cond => ({ t: 'item', id, n });
export const hasTag = (tag: string, n = 1): Cond => ({ t: 'tag', tag, n });
export const phase = (...p: Phase[]): Cond => ({ t: 'phase', in: p });
export const wx = (...w: Weather[]): Cond => ({ t: 'weather', in: w });
export const season = (...s: Season[]): Cond => ({ t: 'season', in: s });
export const day = (op: Op, n: number): Cond => ({ t: 'day', op, v: n });
export const stat = (k: StatKey, op: Op, n: number): Cond => ({ t: 'stat', k, op, v: n });
export const at = (...places: string[]): Cond => ({ t: 'place', in: places });
export const npc = (id: string, is: NpcIs): Cond => ({ t: 'npc', id, is });
export const bond = (id: string, op: Op, n: number): Cond => ({ t: 'bond', id, op, v: n });
export const up = (id: string): Cond => ({ t: 'upgrade', id });
export const fire = (op: Op, n: number): Cond => ({ t: 'fire', op, v: n });
export const residents = (op: Op, n: number): Cond => ({ t: 'residents', op, v: n });
export const feature = (k: Feature): Cond => ({ t: 'feature', k });
export const injured = (id?: string): Cond => ({ t: 'injured', id });
export const mode = (...m: Mode[]): Cond => ({ t: 'mode', in: m });
export const dark = (): Cond => ({ t: 'dark' });
/** True at dusk, evening or night. */
export const afterDark = (): Cond => phase('dusk', 'evening', 'night');
export const daylight = (): Cond => phase('dawn', 'morning', 'afternoon');
export const lowMind = (): Cond => stat('mind', '<', 35);
/** In a conversation, the topic with this id has been raised (set when it is picked). */
export const said = (npcId: string, id: string): Cond => flag(`said:${npcId}:${id}`);
/** Days since `stamp(k)` last ran; true for any `>=` test if it never ran. */
export const since = (k: string, op: Op, days: number): Cond => ({ t: 'since', k, op, days });
/** The clock hour is in [from, to); wraps past midnight when from > to. */
export const hour = (from: number, to: number): Cond => ({ t: 'hour', from, to });
/** On the road: 'out' toward a place, 'home' on the way back, 'any'; optionally only toward these places. */
export const leg = (dir: 'out' | 'home' | 'any', ...to: string[]): Cond => ({ t: 'leg', dir, to: to.length ? to : undefined });
/** On the way home with one leg left: close enough to see the window or smell the smoke. */
export const nearHome = (): Cond => ({ t: 'nearHome' });
export const defence = (op: Op, n: number): Cond => ({ t: 'defence', op, v: n });
/** The condition of a part of the cabin, 0..100. */
export const part = (p: Part, op: Op, n: number): Cond => ({ t: 'part', p, op, v: n });
/** What fills the window frame. */
export const win = (...w: WindowState[]): Cond => ({ t: 'window', in: w });
/** The roof is letting rain through (at this spot). */
export const leaking = (spot?: LeakSpot): Cond => ({ t: 'leak', spot });
/** How good a home the cabin is: 0 shelter, 1 hut, 2 cabin, 3 home. */
export const rank = (op: Op, n: number): Cond => ({ t: 'rank', op, v: n });
/** Mice in the house, 0..100. */
export const pests = (op: Op, n: number): Cond => ({ t: 'pests', op, v: n });
/** Soot in the chimney, 0..100. */
export const soot = (op: Op, n: number): Cond => ({ t: 'soot', op, v: n });
/** Carrying something with at least this weapon value. */
export const armed = (n = 1): Cond => ({ t: 'armed', n });
/** You carry a working light of at least this power: candle 1, torch or oil lamp 2, storm or carbide lamp 3. */
export const bright = (n = 1): Cond => ({ t: 'bright', n });
/** How much the fires you keep draw what listens in the dark: 0 none, 1 noticed, 2 watched (systems/listener). */
export const attention = (op: Op, n: number): Cond => ({ t: 'attention', op, v: n });
/** You have two logs and a meal's worth of food to leave for a keeper. */
export const canSupply = (): Cond => ({ t: 'canSupply' });
/** The best tool with this tag is below good condition. */
export const worn = (tag: string): Cond => ({ t: 'worn', tag });
/** The player was asleep when this event began (set by sleep for night and dawn events). */
export const woke = (): Cond => flag('woke');
export const awake = (): Cond => noflag('woke');
/** There is a bed for one more person to live here. */
export const roomFor = (): Cond => ({ t: 'room' });
/** This item is on display in the cabin (given a place, or a resident's keepsake). */
export const shelf = (id: string): Cond => ({ t: 'placed', id });
/** Conversations opened with this person so far, this one included (in a greeting too). */
export const talks = (id: string, op: Op, n: number): Cond => v(`talks:${id}`, op, n);
/** The first conversation with this person (in its greeting and its topics). */
export const firstTalk = (id: string): Cond => v(`talks:${id}`, '<=', 1);
/** In a greeting: days since the conversation before this one. In topics it is always 0 (today). */
export const lastTalk = (id: string, op: Op, days: number): Cond => since(`talked:${id}`, op, days);

// ---- effects
export const give = (id: string, n = 1): Effect => ({ t: 'give', id, n });
export const take = (id: string, n = 1): Effect => ({ t: 'take', id, n });
export const takeTag = (tag: string, n = 1): Effect => ({ t: 'takeTag', tag, n });
export const loot = (table: string, rolls?: number): Effect => ({ t: 'loot', table, rolls });
export const st = (k: StatKey, d: number): Effect => ({ t: 'stat', k, d });
export const set = (k: string): Effect => ({ t: 'flag', k, v: true });
export const unset = (k: string): Effect => ({ t: 'flag', k, v: false });
export const inc = (k: string, d = 1): Effect => ({ t: 'var', k, d });
export const setv = (k: string, n: number): Effect => ({ t: 'setvar', k, v: n });
export const time = (min: number): Effect => ({ t: 'time', min });
export const hurt = (id: string): Effect => ({ t: 'injury', id });
export const cure = (id: string): Effect => ({ t: 'cure', id });
export const bondUp = (id: string, d: number): Effect => ({ t: 'bond', id, d });
/** 'guest' keeps them at the cabin for `days` nights (default 1) without moving in. */
export const npcTo = (id: string, to: 'meet' | 'join' | 'leave' | 'die' | 'guest', days?: number): Effect =>
  (days === undefined ? { t: 'npc', id, to } : { t: 'npc', id, to, days });
/** They go to keep the hearth fire at `loc` for good (content/keepers.ts offers it). */
export const keepAt = (id: string, loc: string): Effect => ({ t: 'npc', id, to: 'keep', loc });
/** A log on the relit fire at `loc`: one more day of wood, up to five. */
export const feedHearth = (loc: string): Effect => ({ t: 'feedHearth', loc });
/** Someone keeps a hearth fire: `keeps('ilinca')` anywhere, `keeps(undefined, 'tower')` anyone at the tower, or both. */
export const keeps = (id?: string, loc?: string): Cond => ({ t: 'keeps', id, loc });
/** At most n ordinary topics with this person are left unheard. */
export const spent = (id: string, n: number): Cond => ({ t: 'spent', id, n });
/** Days of wood left in the relit hearth at `loc` (0 when cold, 5 when kept). */
export const hdays = (loc: string, op: Op, n: number): Cond => ({ t: 'hdays', loc, op, v: n });
/** Remember today in var k, for `since(k, ...)`. */
export const stamp = (k: string): Effect => ({ t: 'stamp', k });
/** When this scene closes, sleep out the rest of the interrupted night (rate: how restful, 1 normal). Does nothing if you were awake. */
export const sleepOn = (rate = 1): Effect => ({ t: 'sleepOn', rate });
/** Pass time awake until the next h:00. */
export const waitUntil = (h: number): Effect => ({ t: 'waitUntil', h });
export const remember = (id: string, text: string): Effect => ({ t: 'remember', id, text });
export const talk = (id: string): Effect => ({ t: 'talk', id });
export const trade = (id: string): Effect => ({ t: 'trade', id });
export const note = (id: string): Effect => ({ t: 'journal', id });
export const forget = (): Effect => ({ t: 'forget' });
/** Get back the last journal entry lost to `forget` (nothing if none was lost). */
export const unforget = (): Effect => ({ t: 'unforget' });
/** Say what the sky shows about the weather to come (see world.ts forecast). */
export const forecast = (): Effect => ({ t: 'forecast' });
/** Go over the journal entries written while your mind was bad: they become sure and can be linked. */
export const confirm = (): Effect => ({ t: 'confirm' });
/** Decide what the weather turns to at its next change. */
export const nextWx = (to: Weather): Effect => ({ t: 'nextWx', to });
/** Something that spits sparks (pine) is burning in the grate. */
export const sparky = (): Cond => ({ t: 'sparky' });
/** You have some way to light a flame (see inv.ts lightSource). */
export const canLight = (): Cond => ({ t: 'canLight' });
/** Some journal entry is still unsure (written while your mind was bad). */
export const unsure = (): Cond => ({ t: 'unsure' });
export const discover = (loc: string): Effect => ({ t: 'discover', loc });
export const unlock = (k: Feature): Effect => ({ t: 'unlock', k });
export const say = (text: string): Effect => ({ t: 'log', text });
export const tense = (d: number): Effect => ({ t: 'tension', d });
export const dmg = (part: Part, d: number): Effect => ({ t: 'damage', part, d });
/** Rain comes through the roof at this spot, with a vessel set under it if one is named. */
export const leak = (spot: LeakSpot, under?: string): Effect => ({ t: 'leak', spot, under });
/** Set the best free vessel under the drip at this spot. */
export const catchAt = (spot: LeakSpot): Effect => ({ t: 'catch', spot });
/** Put this in the window frame. */
export const setWindow = (to: WindowState): Effect => ({ t: 'window', to });
/** More mice in the house, or fewer. */
export const mice = (d: number): Effect => ({ t: 'pests', d });
/** The chimney's soot burned or swept down to this. */
export const sootTo = (to: number): Effect => ({ t: 'soot', to });
/** Someone mends the worst part of the house properly. */
export const mendWorst = (gain: number): Effect => ({ t: 'mendWorst', gain });
/** The drips are stopped for now. */
export const stopLeaks = (): Effect => ({ t: 'stopLeaks' });
/** The bed is dragged out from under the drip: the water lands on the floor. */
export const bedAside = (): Effect => ({ t: 'bedAside' });
export const wearTool = (tag: string, d = 4): Effect => ({ t: 'wear', tag, d });
export const later = (id: string, days: number): Effect => ({ t: 'schedule', id, days });
export const ending = (id: string): Effect => ({ t: 'ending', id });
export const die = (cause: string): Effect => ({ t: 'die', cause });
export const snd = (id: string): Effect => ({ t: 'sound', id });
export const cue = (id: string): Effect => ({ t: 'cue', id });
export const learn = (id: string): Effect => ({ t: 'learn', id });
export const grant = (id: string): Effect => ({ t: 'grant', id });
export const place = (id: string): Effect => ({ t: 'place', id });
/** Leave a trace in the cabin that the picture shows until it fades or is cleaned (content/marks.ts). */
export const mark = (id: string): Effect => ({ t: 'mark', id, on: true });
export const unmark = (id: string): Effect => ({ t: 'mark', id, on: false });
export const fireAdd = (d: number): Effect => ({ t: 'fire', d });
/** Leave two logs and a meal's worth of food for the person keeping a hearth. */
export const supply = (id: string): Effect => ({ t: 'supply', id });
export const fireColor = (c: 'blue' | 'green' | 'white' | 'none'): Effect => ({ t: 'firecolor', c });
export const setWx = (to: Weather): Effect => ({ t: 'weather', to });
export const goHome = (): Effect => ({ t: 'home' });
export const shortcut = (): Effect => ({ t: 'shortcut' });
export const companion = (id: string | null): Effect => ({ t: 'companion', id });
