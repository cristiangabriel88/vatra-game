// Small constructors so content files read like prose rather than object soup.
import type {
  Cond, Effect, Feature, Mode, NpcIs, Op, Part, Phase, Season, StatKey, Weather,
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
export const npcTo = (id: string, to: 'meet' | 'join' | 'leave' | 'die'): Effect => ({ t: 'npc', id, to });
export const remember = (id: string, text: string): Effect => ({ t: 'remember', id, text });
export const talk = (id: string): Effect => ({ t: 'talk', id });
export const trade = (id: string): Effect => ({ t: 'trade', id });
export const note = (id: string): Effect => ({ t: 'journal', id });
export const forget = (): Effect => ({ t: 'forget' });
export const discover = (loc: string): Effect => ({ t: 'discover', loc });
export const unlock = (k: Feature): Effect => ({ t: 'unlock', k });
export const say = (text: string): Effect => ({ t: 'log', text });
export const tense = (d: number): Effect => ({ t: 'tension', d });
export const dmg = (part: Part, d: number): Effect => ({ t: 'damage', part, d });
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
export const fireColor = (c: 'blue' | 'green' | 'white' | 'none'): Effect => ({ t: 'firecolor', c });
export const setWx = (to: Weather): Effect => ({ t: 'weather', to });
export const goHome = (): Effect => ({ t: 'home' });
export const companion = (id: string | null): Effect => ({ t: 'companion', id });
