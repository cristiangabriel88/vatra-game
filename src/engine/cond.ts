import { NPC } from '../content/index';
import { ITEM } from '../content/items';
import { beds, defence, HOME_RANKS, homeRank } from '../systems/cabin';
import { canSupply, hearthDays, keeperOf, keptBy } from '../systems/hearths';
import { attention } from '../systems/listener';
import { bestTool, carriedLight, countTag, count, lightSource, reach } from '../systems/inv';
import { atCabin, dayOf, hasFeature, hourOf, phaseOf, seasonOf } from './state';
import type { Cond, GameState, Op, Text } from './types';

const cmp = (a: number, op: Op, b: number): boolean => {
  switch (op) {
    case '>=': return a >= b;
    case '<=': return a <= b;
    case '==': return a === b;
    case '!=': return a !== b;
    case '>': return a > b;
    case '<': return a < b;
  }
};

export const residentsOf = (s: GameState): string[] =>
  Object.keys(s.npcs).filter((id) => s.npcs[id].status === 'home');

export function placeOf(s: GameState): string {
  if (s.where.at === 'cabin') return 'cabin';
  if (s.where.at === 'travel') return 'travel';
  return s.where.loc;
}

/** A small stable hash of a text (FNV-1a): what the "no answer twice" memory stores. */
export function textHash(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Ordinary topics with this person you have never raised, of those offered now. A topic already asked counts as
 * heard even when its answer would change today (small talk, place, the hour). Services (repeat, daily) and the
 * keeper question itself do not count. */
export function openTopics(s: GameState, id: string): number {
  const d = NPC[id];
  if (!d) return 0;
  let n = 0;
  for (const c of d.topics) {
    if (c.repeat || c.daily || c.id === 'keep_ask') continue;
    const key = c.id ?? c.label;
    if (c.once && s.flags[`o:talk:${id}:${key}`]) continue;
    if (!testAll(s, c.if) || !testAll(s, c.needs)) continue;
    if (s.heard?.[`talk:${id}|${key}`] === undefined && !(c.id && s.flags[`said:${id}:${c.id}`])) n++;
  }
  return n;
}

/** A person staying at the cabin without living there: met, with a stay that has not run out. */
export const isGuest = (s: GameState, id: string): boolean =>
  s.npcs[id]?.status === 'met' && (s.vars[`stay:${id}`] ?? 0) >= dayOf(s);

/** The strongest working light you carry (0 for none). */
export function lightPower(s: GameState): number {
  let best = 0;
  for (const st of s.pack) {
    const p = ITEM[st.id]?.light?.power ?? 0;
    if (p > best && (st.c === undefined || st.c > 0)) best = p;
  }
  return best;
}

/** The best weapon value among the things you can lay hands on. */
export function armedWith(s: GameState): number {
  let best = 0;
  const loaded = reach(s).some((st) => ITEM[st.id]?.tags?.includes('ammo') && st.n > 0);
  for (const st of reach(s)) {
    let w = ITEM[st.id]?.weapon ?? 0;
    if (ITEM[st.id]?.tags?.includes('gun') && !loaded) w = Math.min(w, 2); // an empty rifle is only a club
    if (w > best && (st.c === undefined || st.c > 0)) best = w;
  }
  return best;
}

export function isDark(s: GameState): boolean {
  const p = phaseOf(s);
  const night = p === 'night' || p === 'evening' || (p === 'dusk' && s.weather !== 'clear');
  if (!night) return false;
  if (atCabin(s)) return s.fire.heat < 13 && !carriedLight(s) && !s.cabin.windowLamp && !s.stash.some((x) => s.cabin.lights?.[x.id] && (x.c ?? 0) > 0);
  return !carriedLight(s);
}

export function test(s: GameState, c: Cond): boolean {
  switch (c.t) {
    case 'flag': return !!s.flags[c.k];
    case 'var': return cmp(s.vars[c.k] ?? 0, c.op, c.v);
    case 'item': return count(s, c.id) >= c.n;
    case 'tag': return countTag(s, c.tag) >= c.n;
    case 'phase': return c.in.includes(phaseOf(s));
    case 'weather': return c.in.includes(s.weather);
    case 'season': return c.in.includes(seasonOf(s));
    case 'day': return cmp(dayOf(s), c.op, c.v);
    case 'stat': return cmp(s.stats[c.k], c.op, c.v);
    case 'place': return c.in.includes(placeOf(s));
    case 'npc': {
      const st = s.npcs[c.id]?.status ?? 'unknown';
      switch (c.is) {
        case 'alive': return st !== 'dead';
        case 'known': return st !== 'unknown';
        case 'away': return st !== 'dead' && st !== 'home';
        case 'companion': return s.companion === c.id;
        case 'guest': return isGuest(s, c.id);
        default: return st === c.is;
      }
    }
    case 'bond': return cmp(s.npcs[c.id]?.bond ?? 0, c.op, c.v);
    case 'upgrade': return s.cabin.upgrades.includes(c.id);
    case 'fire': return cmp(s.fire.heat, c.op, c.v);
    case 'residents': return cmp(residentsOf(s).length, c.op, c.v);
    case 'feature': return hasFeature(s, c.k);
    case 'injured': return c.id ? s.ailments.some((a) => a.id === c.id) : s.ailments.length > 0;
    case 'mode': return c.in.includes(s.mode);
    case 'dark': return isDark(s);
    case 'since': {
      const d = s.vars[c.k];
      return cmp(d === undefined ? 9999 : dayOf(s) - d, c.op, c.days);
    }
    case 'hour': {
      const h = hourOf(s);
      return c.from <= c.to ? h >= c.from && h < c.to : h >= c.from || h < c.to;
    }
    case 'leg': {
      const w = s.where;
      if (w.at !== 'travel') return false;
      if (c.dir !== 'any' && (c.dir === 'home') !== (w.back && !w.from)) return false;
      return !c.to?.length || c.to.includes(w.to);
    }
    case 'nearHome': { const w = s.where; return w.at === 'travel' && w.back && !w.from && w.legs - w.leg <= 1; }
    case 'defence': return cmp(defence(s), c.op, c.v);
    case 'part': return cmp(s.cabin.parts[c.p], c.op, c.v);
    case 'window': return c.in.includes(s.cabin.window);
    case 'leak': return (s.cabin.leaks ?? []).some((l) => !c.spot || l.spot === c.spot);
    case 'rank': return cmp(HOME_RANKS.indexOf(homeRank(s)), c.op, c.v);
    case 'pests': return cmp(s.cabin.pests ?? 0, c.op, c.v);
    case 'soot': return cmp(s.fire.soot, c.op, c.v);
    case 'armed': return armedWith(s) >= c.n;
    case 'bright': return lightPower(s) >= c.n;
    case 'worn': { const t = bestTool(s, c.tag); return !!t && (t.c ?? 100) < 90; }
    case 'room': return residentsOf(s).length < beds(s);
    case 'placed': return s.cabin.placed.includes(c.id);
    case 'unsure': return s.journal.some((j) => j.unsure);
    case 'canLight': return lightSource(s) !== null;
    case 'sparky': return s.fire.fuel.some((x) => (ITEM[x.id]?.fuel?.spark ?? 0) > 0);
    case 'keeps':
      if (c.id && c.loc) return keptBy(s, c.id) === c.loc;
      if (c.id) return keptBy(s, c.id) !== null;
      return !!c.loc && keeperOf(s, c.loc) !== null;
    case 'spent': return openTopics(s, c.id) <= c.n;
    case 'hdays': return cmp(hearthDays(s, c.loc), c.op, c.v);
    case 'attention': return cmp(attention(s), c.op, c.v);
    case 'canSupply': return canSupply(s);
    case 'not': return !test(s, c.c);
    case 'any': return c.cs.some((x) => test(s, x));
    case 'all': return c.cs.every((x) => test(s, x));
  }
}

export const testAll = (s: GameState, cs?: Cond[]): boolean => !cs || cs.every((c) => test(s, c));

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
/** Fill in counts written into a text: {v:name} is the var's value in digits, {w:name} in words (up to twenty), {day} today's number. */
const fill = (s: GameState, t: string): string =>
  t.includes('{')
    ? t.replace(/\{v:([\w:]+)\}/g, (_, k: string) => String(s.vars[k] ?? 0))
      .replace(/\{w:([\w:]+)\}/g, (_, k: string) => { const n = Math.round(s.vars[k] ?? 0); return WORDS[n] ?? String(n); })
      .replace(/\{day\}/g, String(dayOf(s)))
    : t;

/** Resolve a Text (plain or conditional variants) to a string. */
export function resolveText(s: GameState, t: Text | undefined): string {
  if (!t) return '';
  if (typeof t === 'string') return fill(s, t);
  for (const v of t) if (testAll(s, v.if)) return fill(s, v.t);
  return '';
}
