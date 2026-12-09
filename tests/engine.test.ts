import { describe, expect, it } from 'vitest';
import { ENCOUNTERS } from '../src/content/index';
import { ITEM } from '../src/content/items';
import { RECIPES } from '../src/content/recipes';
import { test as cond } from '../src/engine/cond';
import { flag, has, not, v } from '../src/engine/dsl';
import { apply } from '../src/engine/fx';
import { migrate, pack, unpack } from '../src/engine/save';
import { clockText, dayOf, newGame, phaseOf, rnd, SAVE_VERSION } from '../src/engine/state';
import * as game from '../src/game';
import { add, count, countTag } from '../src/systems/inv';
import { choicesOf, choose, eligible, pickEncounter } from '../src/systems/scenes';
import { advance } from '../src/systems/world';

const fresh = (seed = 7) => { const s = newGame(seed, 'forgiving'); game.begin(s); return s; };

describe('clock', () => {
  it('starts on the first evening and reaches dawn', () => {
    const s = fresh();
    expect(dayOf(s)).toBe(1);
    expect(clockText(s)).toBe('21:40');
    expect(phaseOf(s)).toBe('evening');
    for (const k of ['food', 'water', 'warmth'] as const) s.stats[k] = 100;
    advance(s, 9 * 60);
    expect(dayOf(s)).toBe(2);
    expect(s.lastDay).toBe(2);
    expect(phaseOf(s)).toBe('dawn');
  });
});

describe('fire', () => {
  it('catches from embers, burns fuel down, and dies without it', () => {
    const s = fresh();
    game.stoke(s, 'twigs');
    expect(s.flags['stoked']).toBe(true);
    expect(s.fire.heat).toBeGreaterThanOrEqual(13);
    expect(count(s, 'twigs')).toBe(2);
    game.stoke(s, 'branches');
    advance(s, 60);
    expect(s.fire.heat).toBeGreaterThan(13);
    for (const k of ['food', 'water', 'warmth', 'health'] as const) s.stats[k] = 100;
    advance(s, 24 * 60);
    expect(s.fire.fuel.length).toBe(0);
    expect(s.fire.heat).toBeLessThan(13);
  });
  it('a banked fire outlasts an open one', () => {
    const a = fresh(), b = fresh();
    for (const s of [a, b]) { add(s, 'birch_log', 2, { quiet: true }); game.stoke(s, 'twigs'); game.stoke(s, 'birch_log'); advance(s, 20); }
    game.bank(b);
    advance(a, 300); advance(b, 300);
    const left = (s: typeof a): number => s.fire.fuel.reduce((x, f) => x + f.left, 0);
    expect(left(b)).toBeGreaterThan(left(a));
  });
});

describe('conditions and effects', () => {
  it('evaluates flags, items, vars and negation', () => {
    const s = fresh();
    expect(cond(s, flag('x'))).toBe(false);
    apply(s, [{ t: 'flag', k: 'x', v: true }, { t: 'give', id: 'matches', n: 2 }, { t: 'var', k: 'n', d: 3 }]);
    expect(cond(s, flag('x'))).toBe(true);
    expect(cond(s, has('matches', 2))).toBe(true);
    expect(cond(s, not(has('matches', 3)))).toBe(true);
    expect(cond(s, v('n', '>=', 3))).toBe(true);
  });
  it('a once-only choice disappears after it is taken', () => {
    const s = fresh();
    game.stoke(s, 'twigs');
    const look = choicesOf(s, 'hub').find((x) => x.c.label === 'Look around')!;
    expect(look).toBeTruthy();
    choose(s, 'hub', look.i);
    expect(choicesOf(s, 'hub').some((x) => x.c.label === 'Look around')).toBe(false);
  });
});

describe('crafting', () => {
  it('pays ingredients, respects tag substitution, and produces output', () => {
    const s = fresh();
    const r = RECIPES.find((x) => x.station === 'hands' && !x.secret && !x.if && !x.tools?.length && x.in.some((g) => g.tag))!;
    expect(r).toBeTruthy();
    expect(game.canCraft(s, r)).toBe(false);
    for (const g of r.in) {
      const id = g.id ?? Object.values(ITEM).find((d) => d.tags?.includes(g.tag!) && !d.dur)!.id;
      add(s, id, g.n, { quiet: true });
    }
    expect(game.canCraft(s, r)).toBe(true);
    const out = r.out[0][0];
    const before = count(s, out);
    game.craft(s, r.id, 1);
    expect(count(s, out)).toBeGreaterThanOrEqual(before + r.out[0][1]);
    expect(game.canCraft(s, r)).toBe(false);
  });
  it('tinned food is not a spare tin', () => {
    const s = fresh();
    const before = countTag(s, 'tin');
    add(s, 'canned_beans', 1, { quiet: true });
    expect(countTag(s, 'tin')).toBe(before);
  });
});

describe('saves', () => {
  it('round-trips exactly', () => {
    const s = fresh(42);
    game.stoke(s, 'twigs'); advance(s, 130);
    const r = unpack(pack(s))!;
    expect(r).toEqual(JSON.parse(JSON.stringify(s)));
  });
  it('rejects rubbish and future versions, repairs missing lists', () => {
    expect(unpack('not json')).toBeNull();
    expect(migrate({ v: SAVE_VERSION + 1 })).toBeNull();
    const raw = JSON.parse(JSON.stringify(fresh())) as Record<string, unknown>;
    delete raw.queue; delete raw.journal;
    const m = migrate(raw)!;
    expect(m.queue).toEqual([]);
    expect(m.journal).toEqual([]);
  });
});

describe('encounters', () => {
  it('respects once and cooldown', () => {
    const s = fresh();
    const e = ENCOUNTERS.find((x) => x.trig === 'cabin' && !x.when?.length && !x.once && x.w > 0);
    if (!e) return;
    expect(eligible(s, e, 'cabin')).toBe(true);
    s.seen[e.id] = dayOf(s);
    expect(eligible(s, e, 'cabin')).toBe(false);
    expect(eligible(s, e, 'night')).toBe(false);
  });
  it('only ever picks eligible encounters', () => {
    const s = fresh(3);
    game.stoke(s, 'twigs');
    for (let i = 0; i < 50; i++) { const e = pickEncounter(s, 'cabin'); if (e) expect(eligible(s, e, 'cabin')).toBe(true); }
  });
});

describe('determinism', () => {
  it('the same seed gives the same world', () => {
    const play = (): string => {
      const s = fresh(1234);
      game.stoke(s, 'twigs'); game.stoke(s, 'branches');
      for (let i = 0; i < 6; i++) { s.stats.food = s.stats.water = s.stats.warmth = 90; game.gatherWood(s, 1); game.forage(s); if (s.scene) { const c = choicesOf(s, s.scene).find((x) => x.ok); if (c) choose(s, s.scene, c.i); s.scene = null; } advance(s, 240); }
      return JSON.stringify([s.t, s.weather, s.stash, s.stats, s.rng]);
    };
    expect(play()).toBe(play());
  });
  it('the generator is uniform enough and reproducible', () => {
    const a = fresh(9), b = fresh(9);
    const xs = Array.from({ length: 200 }, () => rnd(a)), ys = Array.from({ length: 200 }, () => rnd(b));
    expect(xs).toEqual(ys);
    const mean = xs.reduce((p, c) => p + c, 0) / xs.length;
    expect(mean).toBeGreaterThan(0.4); expect(mean).toBeLessThan(0.6);
  });
});
