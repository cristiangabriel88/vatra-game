// The cold hearth: a dead cabin fire starts a clock, and the house gets worse the longer it stays dark.
import { describe, expect, it } from 'vitest';
import { ENCOUNTERS } from '../src/content/index';
import { RING } from '../src/content/hearths';
import { apply } from '../src/engine/fx';
import { DAY, newGame } from '../src/engine/state';
import type { GameState } from '../src/engine/types';
import * as game from '../src/game';
import { darkStage, DARK_SIGNS, deathScar, encounterMul, gapMin, residentsTend, ringAnswers, streakDawn, violate } from '../src/systems/dark';
import { startKeeping } from '../src/systems/hearths';
import { add } from '../src/systems/inv';
import { npcOf } from '../src/systems/npc';
import { beginReturn, walkOn } from '../src/systems/travel';
import { wantedBeats } from '../src/systems/scenes';
import { addAilment, advance, nudgeFire } from '../src/systems/world';

const SIGN_TEXT = new Set(DARK_SIGNS.flat());
const DARK_CONTENT_STAGES = [1, 2, 3, 4];
const fresh = (seed = 7): GameState => { const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true; return s; };
const at = (s: GameState, d: number, h: number): void => { s.t = (d - 1) * DAY + Math.round(h * 60); s.lastDay = d; };
/** Keep the body going so long waits test the house, not starvation. */
const fed = (s: GameState): void => { for (const k of ['food', 'water', 'warmth', 'rest', 'health'] as const) s.stats[k] = 90; s.stats.mind = 90; };
/** Put the fire out the honest way: let the last glow go in one tick. */
const killFire = (s: GameState): void => { s.fire.fuel = []; s.fire.coals = 0; s.fire.heat = 0.3; advance(s, 10); };
const hoursDark = (s: GameState, h: number): void => { s.vars['dark_since'] = s.t - h * 60; advance(s, 10); };
const relight = (s: GameState, loc: string): void => {
  const h = RING.find((x) => x.loc === loc)!;
  apply(s, [{ t: 'flag', k: h.flag, v: true }, { t: 'var', k: 'hearths', d: 1 }]);
};

describe('the dark clock', () => {
  it('starts when the fire dies, and climbs through the stages at 2, 12, 24 and 48 hours', () => {
    const s = fresh(); at(s, 4, 14); fed(s);
    killFire(s);
    expect(s.vars['dark_since']).toBeDefined();
    expect(s.flags['dark_today']).toBe(true);
    expect(darkStage(s)).toBe(0);
    for (const [h, stage] of [[1.5, 0], [2.2, 1], [12.5, 2], [24.5, 3], [48.5, 4]] as const) {
      hoursDark(s, h);
      expect(darkStage(s)).toBe(stage);
      expect(s.vars['dark_stage']).toBe(stage);
    }
  });

  it('does nothing before the first fire is lit', () => {
    const s = newGame(3, 'forgiving'); game.begin(s);
    killFire(s);
    expect(s.vars['dark_since']).toBeUndefined();
  });

  it('stops at once when the fire is relit', () => {
    const s = fresh(); at(s, 4, 14); fed(s);
    killFire(s); hoursDark(s, 30);
    expect(darkStage(s)).toBe(3);
    add(s, 'matches', 2); add(s, 'twigs', 2); add(s, 'branches', 2);
    game.stoke(s, 'twigs');
    expect(s.fire.heat).toBeGreaterThanOrEqual(13);
    expect(s.vars['dark_since']).toBeUndefined();
    expect(darkStage(s)).toBe(0);
    expect(s.feed.some((f) => f.s.includes('only a room again'))).toBe(true);
  });

  it('runs while you are away', () => {
    const s = fresh(); at(s, 4, 9); fed(s);
    killFire(s);
    s.where = { at: 'loc', loc: 'tower' };
    hoursDark(s, 13);
    expect(darkStage(s)).toBe(2);
    expect(s.feed.some((f) => f.s.includes('ice on the inside'))).toBe(false); // you did not see it happen
  });

  it('wears on the mind faster at each stage', () => {
    const drop = (h: number): number => {
      const s = fresh(); at(s, 4, 13); fed(s); s.stats.mind = 60;
      killFire(s); if (h) hoursDark(s, h);
      const m = s.stats.mind; advance(s, 60); return m - s.stats.mind;
    };
    expect(drop(13)).toBeGreaterThan(drop(0));
    expect(drop(49)).toBeGreaterThan(drop(13));
  });
});

describe('pacing in the dark', () => {
  it('brings things sooner and more often by stage', () => {
    const s = fresh(); at(s, 4, 14);
    expect(encounterMul(s)).toBe(1); expect(gapMin(s)).toBe(80);
    killFire(s); hoursDark(s, 49);
    expect(encounterMul(s)).toBe(4); expect(gapMin(s)).toBe(20);
  });

  it('wants fear, not comfort, once the house is dark', () => {
    const s = fresh(); at(s, 6, 14); fed(s);
    killFire(s); hoursDark(s, 13);
    s.director.tension = 80;
    expect(wantedBeats(s)[0]).toBe('danger');
  });

  it('has dark encounters for each stage written so far, all gated on a dead fire', () => {
    const dark = ENCOUNTERS.filter((e) => e.cat === 'dark' && e.trig !== 'home');
    for (const e of dark) expect(JSON.stringify(e.when)).toContain('"t":"fire","op":"<=","v":0');
    for (const k of DARK_CONTENT_STAGES) expect(dark.some((e) => JSON.stringify(e.when).includes(`"k":"dark_stage","op":">=","v":${k}`))).toBe(true);
  });

  it('has a homecoming for every stage, and death only on desperate choices', () => {
    for (let k = 1; k <= 4; k++) expect(ENCOUNTERS.some((e) => e.trig === 'home' && JSON.stringify(e.when).includes(`"k":"dark_stage","op":">=","v":${k}`))).toBe(true);
    for (const e of ENCOUNTERS.filter((x) => x.cat === 'dark')) for (const c of e.choices) {
      const kills = JSON.stringify(c).includes('"t":"die"');
      if (kills) expect(c.risk).toBe('desperate');
      // every visit that can kill also offers a way through that cannot
      if (kills) expect(e.choices.some((o) => !JSON.stringify(o).includes('"t":"die"'))).toBe(true);
    }
  });

  it('coming home to a cabin dark for a day opens a homecoming', () => {
    const s = fresh(); at(s, 8, 11); fed(s);
    killFire(s);
    s.where = { at: 'loc', loc: 'tower' };
    hoursDark(s, 26);
    beginReturn(s);
    for (let i = 0; i < 20 && (s.where.at as string) === 'travel'; i++) { s.scene = null; s.node = null; fed(s); walkOn(s); }
    expect(s.where.at).toBe('cabin');
    expect(s.scene).toBe('dark.home_occupant');
  });

  it('a dark night brings dark things', () => {
    let darkSeen = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = fresh(seed); at(s, 6, 22.5); fed(s);
      killFire(s); hoursDark(s, 13);
      game.sleep(s);
      if (s.scene?.startsWith('dark.')) darkSeen++;
    }
    expect(darkSeen).toBeGreaterThanOrEqual(8);
  });

  it('wakes you every time from the second stage', () => {
    let woke = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = fresh(seed); at(s, 6, 22.5); fed(s);
      killFire(s); hoursDark(s, 13);
      game.sleep(s);
      if (s.scene) woke++;
    }
    expect(woke).toBe(6);
  });
});

describe('what the dark does to the house and the ring', () => {
  it('takes, spoils, opens and marks', () => {
    const s = fresh(); at(s, 5, 14);
    add(s, 'birch_log', 6, { to: 'stash' }); add(s, 'hardtack', 3, { to: 'stash' });
    const done = violate(s, 6);
    expect(done.length).toBe(6);
  });

  it('puts out an unkept ring fire at stage 3, and spares a kept one', () => {
    const s = fresh(); at(s, 10, 14); fed(s);
    relight(s, 'tower'); relight(s, 'halt');
    npcOf(s, 'radu').status = 'met';
    startKeeping(s, 'radu', 'halt');
    killFire(s); hoursDark(s, 24.5);
    expect(s.flags['hearth_tower']).toBeUndefined();
    expect(s.flags['hearth_halt']).toBe(true);
    expect(s.vars['hearths']).toBe(1);
    ringAnswers(s); // nothing unkept is left to go out
    expect(s.flags['hearth_halt']).toBe(true);
  });
});

describe('the streak, the people at home, and death', () => {
  it('counts days the fire never died, pays mind from the third, and resets on a dark day', () => {
    const s = fresh(); at(s, 5, 6); fed(s); s.stats.mind = 50;
    s.fire.heat = 40;
    streakDawn(s); streakDawn(s);
    expect(s.vars['flame_streak']).toBe(2);
    streakDawn(s);
    expect(s.vars['flame_streak']).toBe(3);
    expect(s.stats.mind).toBe(52);
    s.flags['dark_today'] = true;
    streakDawn(s);
    expect(s.vars['flame_streak']).toBe(0);
  });

  it('a fire drowned outright (rain down the chimney) starts the dark clock and ends the streak', () => {
    const s = fresh(); at(s, 5, 14); fed(s);
    s.fire.heat = 40; s.vars['flame_streak'] = 2;
    nudgeFire(s, -100);
    expect(s.fire.heat).toBe(0);
    advance(s, 10);
    expect(s.vars['dark_since']).toBeDefined();
    expect(s.vars['flame_streak']).toBe(0);
    streakDawn(s);
    expect(s.vars['flame_streak']).toBe(0);
  });

  it('a morning with a stone-cold grate never counts toward the streak', () => {
    const s = fresh(); at(s, 5, 6); fed(s);
    s.fire.heat = 0; s.fire.coals = 0; s.fire.fuel = []; s.vars['flame_streak'] = 2;
    streakDawn(s);
    expect(s.vars['flame_streak']).toBe(0);
  });

  it('a resident keeps a low fire in while you sleep, but does not relight a dead one', () => {
    const s = fresh(); at(s, 8, 2);
    npcOf(s, 'ilinca').status = 'home';
    add(s, 'oak_log', 2, { to: 'stash' });
    s.fire.fuel = [{ id: 'branches', left: 20, total: 35, lit: 1 }]; s.fire.heat = 30; s.fire.coals = 10;
    s.vars['rest_rate'] = 100;
    residentsTend(s);
    expect(s.fire.fuel.some((p) => p.id === 'oak_log')).toBe(true);
    expect(s.vars['fed_by_npc']).toBeGreaterThan(0);
    const d = fresh(); at(d, 8, 2);
    npcOf(d, 'ilinca').status = 'home';
    add(d, 'oak_log', 2, { to: 'stash' });
    d.fire = { ...d.fire, fuel: [], heat: 0, coals: 0 };
    d.vars['rest_rate'] = 100;
    residentsTend(d);
    expect(d.fire.fuel.length).toBe(0);
  });

  it('hollowed holds the mind at half until a night by a living fire', () => {
    const s = fresh(); at(s, 5, 14); fed(s);
    addAilment(s, 'hollowed');
    advance(s, 10);
    expect(s.stats.mind).toBeLessThanOrEqual(50);
  });

  it('a death in the dark leaves the clock part charged and the cold in your bones', () => {
    const dead = fresh(); at(dead, 6, 3); killFire(dead); hoursDark(dead, 13);
    const r = fresh(); at(r, 6, 6);
    deathScar(dead, r);
    expect(r.vars['flame_streak']).toBe(0);
    expect(r.ailments.some((a) => a.id === 'bones')).toBe(true);
    killFire(r);
    expect(darkStage(r)).toBe(1);
  });
});

describe('signs in a cold house', () => {
  it('a night asleep brings at most one, and no sign comes again before the others of its stage', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = fresh(seed); at(s, 6, 21); fed(s);
      s.vars['dark_since'] = s.t - 30 * 60; s.vars['dark_stage'] = 3; s.vars['dark_peak'] = 3;
      const n0 = s.feed.length;
      const signs = (from: number): string[] => s.feed.slice(from).map((f) => f.s).filter((t) => SIGN_TEXT.has(t));
      s.vars['rest_rate'] = 100; advance(s, 9 * 60); delete s.vars['rest_rate'];
      expect(signs(n0).length, `seed ${seed}: ${signs(n0).join(" | ")}`).toBeLessThanOrEqual(1);
      fed(s); advance(s, 14 * 60); fed(s);
      // within a stage, no sign repeats before all four have come
      for (const deck of DARK_SIGNS) {
        const got = signs(n0).filter((t) => deck.includes(t)).slice(0, deck.length);
        expect(new Set(got).size, got.join(' | ')).toBe(got.length);
      }
    }
  });
});
