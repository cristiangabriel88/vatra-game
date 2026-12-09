import { carriedLight, countTag, count } from '../systems/inv';
import { atCabin, dayOf, hasFeature, phaseOf, seasonOf } from './state';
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
    case 'not': return !test(s, c.c);
    case 'any': return c.cs.some((x) => test(s, x));
    case 'all': return c.cs.every((x) => test(s, x));
  }
}

export const testAll = (s: GameState, cs?: Cond[]): boolean => !cs || cs.every((c) => test(s, c));

/** Resolve a Text (plain or conditional variants) to a string. */
export function resolveText(s: GameState, t: Text | undefined): string {
  if (!t) return '';
  if (typeof t === 'string') return t;
  for (const v of t) if (testAll(s, v.if)) return v.t;
  return '';
}
