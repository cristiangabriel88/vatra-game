// The fabric of the house: what each part's state does, patches against proper repairs, the drips, the window.
import { describe, expect, it } from 'vitest';
import { apply } from '../src/engine/fx';
import { migrate } from '../src/engine/save';
import { DAY, newGame } from '../src/engine/state';
import type { GameState } from '../src/engine/types';
import * as game from '../src/game';
import { PART_REPAIRS } from '../src/content/recipes';
import { defence, fabricDefence, homeRank } from '../src/systems/cabin';
import { buyPrice, sellPrice, setNpc } from '../src/systems/npc';
import { choicesOf, choose, enterScene } from '../src/systems/scenes';
import { add, count } from '../src/systems/inv';
import { bedWet, hasGutter, leakHour, PATCH_CAP, tightness, workSlow } from '../src/systems/parts';
import { advance, bedWarmth, fireCeiling, residentsIdle, roomTemp } from '../src/systems/world';

const fresh = (seed = 7): GameState => { const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true; return s; };
const at = (s: GameState, d: number, h: number): void => { s.t = (d - 1) * DAY + Math.round(h * 60); s.lastDay = d; };
const opt = (part: string, label: RegExp): number => PART_REPAIRS[part].opts.findIndex((o) => label.test(o.label));
const give = (s: GameState, id: string, n = 1): void => add(s, id, n, { quiet: true, to: 'stash' });
/** An hour of weather on the roof. */
const hr = (s: GameState): void => { s.t += 60; leakHour(s); };

describe('the house begins in a bad way', () => {
  it('a poor roof, rags in the window, and both only patched', () => {
    const s = fresh();
    expect(s.cabin.parts.roof).toBeLessThan(40);
    expect(s.cabin.window).toBe('rags');
    expect(s.cabin.fix.roof).toBe('patch');
  });
});

describe('patches and proper repairs', () => {
  it('a patch cannot make a part sound; a proper repair can', () => {
    const s = fresh();
    give(s, 'tarp'); give(s, 'cord', 2);
    game.repairPart(s, 'roof', opt('roof', /tarpaulin/));
    expect(s.cabin.parts.roof).toBe(PATCH_CAP);
    expect(s.cabin.fix.roof).toBe('patch');
    // a second patch on a part already at the cap is not offered and does nothing
    expect(game.repairUseful(s, 'roof', opt('roof', /tarpaulin/))).toBe(false);
    give(s, 'board', 2); give(s, 'nails', 8); give(s, 'hammer');
    game.repairPart(s, 'roof', opt('roof', /boards/));
    expect(s.cabin.parts.roof).toBeGreaterThan(PATCH_CAP);
    expect(s.cabin.fix.roof).toBe('proper');
  });

  it('a patched part wears out much faster', () => {
    const a = fresh(), b = fresh();
    a.cabin.parts.door = 50; b.cabin.parts.door = 50;
    a.cabin.fix.door = 'patch';
    game.wait(a, 24 * 60); game.wait(b, 24 * 60);
    expect(a.cabin.parts.door).toBeLessThan(b.cabin.parts.door);
  });

  it('shingles slow the roof\'s wear and keep the rain out', () => {
    const s = fresh();
    s.cabin.parts.roof = 35;
    at(s, 3, 12); s.weather = 'rain'; s.weatherUntil = s.t + 600;
    hr(s); hr(s);
    expect(s.cabin.leaks.length).toBeGreaterThan(0);
    const t = fresh();
    t.cabin.parts.roof = 35; t.cabin.upgrades.push('shingle_roof');
    at(t, 3, 12); t.weather = 'rain'; t.weatherUntil = t.t + 600;
    hr(t); hr(t);
    expect(t.cabin.leaks.length).toBe(0);
  });
});

describe('the drips', () => {
  const rainy = (roof: number): GameState => {
    const s = fresh();
    s.cabin.parts.roof = roof;
    at(s, 3, 12); s.weather = 'rain'; s.weatherUntil = s.t + 900;
    return s;
  };

  it('a poor roof lets the rain through over the bed first, and the bed then sleeps cold', () => {
    const s = rainy(30);
    const warm = bedWarmth(s);
    hr(s); hr(s);
    expect(s.cabin.leaks.map((l) => l.spot)).toEqual(['bed']);
    hr(s);
    expect(bedWet(s)).toBe(true);
    expect(bedWarmth(s)).toBeLessThan(warm);
  });

  it('a failing roof leaks in many places, a worn one only in a downpour, a sound one never', () => {
    const f = rainy(10); for (let i = 0; i < 3; i++) hr(f);
    expect(f.cabin.leaks.length).toBe(3);
    const w = rainy(50); for (let i = 0; i < 3; i++) hr(w);
    expect(w.cabin.leaks.length).toBe(0);
    w.weather = 'downpour'; for (let i = 0; i < 3; i++) hr(w);
    expect(w.cabin.leaks.length).toBe(1);
    const ok = rainy(80); ok.weather = 'storm'; for (let i = 0; i < 3; i++) hr(ok);
    expect(ok.cabin.leaks.length).toBe(0);
  });

  it('a vessel under the drip keeps the bed dry until it runs over, and gives dirty water', () => {
    const s = rainy(30);
    hr(s); hr(s);
    give(s, 'pot');
    game.catchDrip(s, 'bed');
    expect(s.cabin.leaks[0].under).toBe('pot');
    hr(s); hr(s);
    expect(bedWet(s)).toBe(false);
    hr(s); hr(s); hr(s); // the pot is full and running over
    expect(bedWet(s)).toBe(true);
    const before = count(s, 'dirty_water');
    game.emptyDrip(s, 'bed');
    expect(count(s, 'dirty_water')).toBe(before + 2);
  });

  it('a vessel under a drip is not carried to the water', () => {
    const s = rainy(30);
    hr(s); hr(s);
    give(s, 'bucket');
    expect(game.vesselCap(s)).toBe(4);
    game.catchDrip(s, 'bed');
    expect(game.vesselCap(s)).toBe(0);
  });

  it('the drips stop some hours after the rain, and what was caught goes to the stores', () => {
    const s = rainy(30);
    hr(s); hr(s);
    give(s, 'bucket'); game.catchDrip(s, 'bed'); hr(s); hr(s);
    s.weather = 'clear';
    const before = count(s, 'dirty_water');
    for (let i = 0; i < 6; i++) hr(s);
    expect(s.cabin.leaks.length).toBe(0);
    expect(count(s, 'dirty_water')).toBeGreaterThan(before);
  });

  it('a proper roof repair stops the drips', () => {
    const s = rainy(30);
    hr(s); hr(s);
    give(s, 'board'); give(s, 'nails', 4); give(s, 'hammer');
    game.repairPart(s, 'roof', opt('roof', /boards/));
    expect(s.cabin.leaks.length).toBe(0);
  });
});

describe('the window', () => {
  it('boards keep the cold out better than rags, glass best of all', () => {
    const s = fresh();
    at(s, 3, 11);
    const rags = tightness(s);
    s.cabin.window = 'boarded';
    const boards = tightness(s);
    s.cabin.window = 'glazed';
    expect(boards).toBeGreaterThan(rags);
    expect(tightness(s)).toBeGreaterThan(boards);
    s.cabin.window = 'open';
    expect(roomTemp(s)).toBeLessThan((s.cabin.window = 'glazed', roomTemp(s)));
  });

  it('a boarded window hides the sky, slows close work by day without a lamp, and hides a lamp in it', () => {
    const s = fresh();
    at(s, 3, 11);
    give(s, 'board', 2); give(s, 'nails', 4); give(s, 'hammer');
    game.repairPart(s, 'windows', opt('windows', /boards/));
    expect(s.cabin.window).toBe('boarded');
    apply(s, [{ t: 'forecast' }]);
    expect(s.feed[s.feed.length - 1].s).toMatch(/no sky to read/);
    expect(workSlow(s)).toBe(1.4);
    s.cabin.windowLamp = true;
    const behindBoards = defence(s);
    s.cabin.window = 'glazed';
    expect(defence(s)).toBeGreaterThan(behindBoards);
  });

  it('glass from a whole pane makes the window sound at once', () => {
    const s = fresh();
    give(s, 'window_pane'); give(s, 'pitch');
    game.repairPart(s, 'windows', opt('windows', /whole pane/));
    expect(s.cabin.window).toBe('pane');
    expect(s.cabin.parts.windows).toBeGreaterThanOrEqual(85);
  });

  it('glass falls out of a frame that is smashed', () => {
    const s = fresh();
    s.cabin.window = 'glazed'; s.cabin.parts.windows = 30;
    apply(s, [{ t: 'damage', part: 'windows', d: -20 }]);
    expect(s.cabin.window).toBe('open');
  });
});

describe('the door, the walls, the warmth', () => {
  it('a loose door and an empty frame let things in; a tight door keeps them out', () => {
    const s = fresh();
    s.cabin.window = 'glazed';
    s.cabin.parts.door = 10;
    expect(fabricDefence(s)).toBe(-2);
    s.cabin.parts.door = 90;
    expect(fabricDefence(s)).toBe(1);
  });

  it('a tight house holds the fire\'s heat much better than a failing one', () => {
    const s = fresh();
    s.fire.heat = 50;
    for (const p of ['roof', 'walls', 'door', 'windows'] as const) s.cabin.parts[p] = 10;
    s.cabin.window = 'open';
    const bad = fireCeiling(s, 'idle');
    for (const p of ['roof', 'walls', 'door', 'windows'] as const) s.cabin.parts[p] = 95;
    s.cabin.window = 'pane';
    expect(fireCeiling(s, 'idle') - bad).toBeGreaterThan(15);
  });
});

describe('water', () => {
  it('the well needs something to carry the water in, and freezes on hard winter mornings', () => {
    const s = fresh();
    s.features.push('well');
    s.pack = s.pack.filter((x) => !['pot', 'cup', 'bucket'].includes(x.id));
    s.stash = s.stash.filter((x) => !['pot', 'cup', 'bucket'].includes(x.id));
    game.fetchWater(s, 'well');
    expect(count(s, 'clean_water')).toBe(0);
    give(s, 'bucket');
    s.flags['well_frozen_today'] = true;
    game.fetchWater(s, 'well');
    expect(count(s, 'clean_water')).toBe(0);
    game.breakIce(s);
    game.fetchWater(s, 'well');
    expect(count(s, 'clean_water')).toBe(4);
  });
});

describe('older saves', () => {
  it('get a properly mended house, glass by the state of the window, and no drips', () => {
    const s: any = JSON.parse(JSON.stringify(fresh()));
    delete s.cabin.fix; delete s.cabin.window; delete s.cabin.leaks;
    s.cabin.parts.windows = 58;
    const m = migrate(s)!;
    expect(m.cabin.fix.roof).toBe('proper');
    expect(m.cabin.window).toBe('glazed');
    expect(m.cabin.leaks).toEqual([]);
  });
});

/** Days passing with the body kept going, so only the house changes. */
const liveDays = (s: GameState, n: number): void => {
  for (let h = 0; h < n * 6; h++) {
    for (const k of ['food', 'water', 'warmth', 'rest', 'health', 'mind'] as const) s.stats[k] = 90;
    add(s, 'potato', 1, { quiet: true, to: 'stash' });
    s.scene = null;
    advance(s, 4 * 60);
  }
};

describe('how good a home it is', () => {
  it('a new game is a shelter; a proper roof makes it a hut, glass and a sound roof a cabin', () => {
    const s = fresh();
    expect(homeRank(s)).toBe('shelter');
    s.cabin.parts.roof = 59; s.cabin.fix.roof = 'proper';
    expect(homeRank(s)).toBe('hut');
    s.cabin.parts.roof = 84; s.cabin.window = 'glazed'; s.cabin.parts.windows = 62; s.cabin.fix.windows = 'proper';
    expect(homeRank(s)).toBe('cabin');
  });

  it('a better house is told at dawn, once, with a lift and a journal entry', () => {
    const s = fresh();
    s.cabin.parts.roof = 84; s.cabin.fix.roof = 'proper'; s.cabin.window = 'glazed'; s.cabin.parts.windows = 62; s.cabin.fix.windows = 'proper';
    at(s, 3, 5.5); s.weather = 'clear'; s.weatherUntil = s.t + 900;
    game.wait(s, 60);
    expect(s.flags['rank_cabin']).toBe(true);
    expect(s.journal.some((j) => j.id === 'house_cabin')).toBe(true);
  });

  it('a sound house sleeps better than a shelter', () => {
    const a = fresh(), b = fresh();
    for (const s of [a, b]) { at(s, 3, 13); s.weather = 'clear'; s.weatherUntil = s.t + 900; s.stats.rest = 20; s.stats.warmth = 70; s.fire.heat = 40; }
    for (const p of ['roof', 'walls', 'door', 'windows', 'chimney'] as const) { b.cabin.parts[p] = 90; b.cabin.fix[p] = 'proper'; }
    b.cabin.window = 'pane';
    expect(homeRank(b)).toBe('home');
    advance(a, 60, 'sleep'); advance(b, 60, 'sleep');
    expect(b.stats.rest).toBeGreaterThan(a.stats.rest);
  });

  it('people living in a shelter complain, then stop working, then one of them goes', () => {
    const s = fresh();
    setNpc(s, 'lia', 'join');
    s.npcs['lia'].job = 'watch'; // a mender would hold the patches together and lift the house out of shelter
    expect(s.npcs['lia'].status).toBe('home');
    at(s, 3, 12); s.weather = 'clear'; s.weatherUntil = s.t + 9 * DAY;
    liveDays(s, 3);
    expect(residentsIdle(s)).toBe(true);
    liveDays(s, 3);
    expect(s.npcs['lia'].status).not.toBe('home');
  });

  it('traders deal more fairly with someone who keeps a home', () => {
    const s = fresh();
    const was = buyPrice(s, 'vasile', 'lamp_oil');
    s.vars['home_rank'] = 3;
    expect(buyPrice(s, 'vasile', 'lamp_oil')).toBeLessThanOrEqual(was);
    expect(sellPrice(s, 'vasile', 'board')).toBeGreaterThanOrEqual((s.vars['home_rank'] = 0, sellPrice(s, 'vasile', 'board')));
  });
});

describe('looking harder', () => {
  it('the back of the woodshed needs a light, and hides a whole pane of glass', () => {
    const s = fresh();
    s.features.push('outside');
    at(s, 3, 11);
    const label = 'Search the dark back of the woodshed with a light';
    const row = (): { ok: boolean } | undefined => choicesOf(s, 'hub').find((x) => x.c.label === label);
    expect(row()?.ok).toBe(false);
    add(s, 'candle', 1, { quiet: true });
    expect(row()?.ok).toBe(true);
    choose(s, 'hub', choicesOf(s, 'hub').find((x) => x.c.label === label)!.i);
    expect(count(s, 'window_pane')).toBe(1);
  });

  it('the old gutter from under the woodpile works as gutters do', () => {
    const s = fresh();
    s.cabin.upgrades.push('rain_barrel', 'old_gutter');
    expect(hasGutter(s)).toBe(true);
  });
});

describe('mice', () => {
  const dawnAt = (s: GameState): void => { at(s, 4, 5.5); s.weather = 'clear'; s.weatherUntil = s.t + 900; s.scene = null; advance(s, 60); };

  it('come in through poor walls and a loose door, and die off in a sound house with a new floor', () => {
    const s = fresh();
    s.cabin.parts.walls = 30; s.cabin.parts.door = 30; s.cabin.pests = 20;
    dawnAt(s);
    expect(s.cabin.pests).toBeGreaterThan(20);
    const t = fresh();
    t.cabin.parts.walls = 80; t.cabin.parts.door = 80; t.cabin.upgrades.push('floorboards'); t.cabin.pests = 20;
    dawnAt(t);
    expect(t.cabin.pests).toBeLessThan(20);
  });

  it('eat the stores, and fewer with a meat safe', () => {
    let a = 0, b = 0;
    for (let seed = 1; seed <= 40; seed++) {
      for (const safe of [false, true]) {
        const s = fresh(seed);
        s.cabin.pests = 70; s.cabin.parts.walls = 30;
        if (safe) s.cabin.upgrades.push('meat_safe');
        add(s, 'flour', 10, { quiet: true, to: 'stash' });
        dawnAt(s);
        const lost = 10 - count(s, 'flour');
        if (safe) b += lost; else a += lost;
      }
    }
    expect(a).toBeGreaterThan(0);
    expect(b).toBeLessThan(a);
  });

  it('a cat and traps keep them down', () => {
    const s = fresh(), t = fresh();
    for (const x of [s, t]) { x.cabin.parts.walls = 50; x.cabin.pests = 50; }
    t.flags['cat'] = true;
    add(t, 'mouse_trap', 2, { quiet: true, to: 'stash' });
    dawnAt(s); dawnAt(t);
    expect(t.cabin.pests!).toBeLessThan(s.cabin.pests!);
  });

  it('many mice break your sleep', () => {
    const a = fresh(), b = fresh();
    for (const s of [a, b]) { at(s, 3, 13); s.weather = 'clear'; s.weatherUntil = s.t + 900; s.stats.rest = 20; s.stats.warmth = 70; s.fire.heat = 40; }
    b.cabin.pests = 70;
    advance(a, 60, 'sleep'); advance(b, 60, 'sleep');
    expect(b.stats.rest).toBeLessThan(a.stats.rest);
  });
});

describe('what neglect brings on', () => {
  it('a stray cat stays only in a sound house', () => {
    for (const good of [true, false]) {
      const s = fresh();
      at(s, 4, 11); s.weather = 'clear';
      if (good) { for (const p of ['roof', 'walls', 'door', 'windows', 'chimney'] as const) { s.cabin.parts[p] = 85; s.cabin.fix[p] = 'proper'; } s.cabin.window = 'pane'; }
      else { s.cabin.parts.roof = 59; s.cabin.fix.roof = 'proper'; }
      s.cabin.pests = 40;
      add(s, 'raw_meat', 1, { quiet: true, to: 'stash' });
      enterScene(s, 'house.stray_cat');
      const c = choicesOf(s, 'house.stray_cat').find((x) => /meat/.test(x.c.label))!;
      choose(s, 'house.stray_cat', c.i);
      expect(!!s.flags['cat']).toBe(good);
      expect(s.cabin.pests!).toBeLessThan(40);
    }
  });

  it('a rotten log giving way opens the house to the night until the walls are mended', () => {
    const s = fresh();
    s.cabin.window = 'glazed';
    const d0 = fabricDefence(s);
    apply(s, [{ t: 'flag', k: 'wall_hole', v: true }]);
    expect(fabricDefence(s)).toBe(d0 - 2);
    s.cabin.parts.walls = 50;
    give(s, 'board', 2); give(s, 'nails', 6); give(s, 'hammer');
    game.repairPart(s, 'walls', opt('walls', /Board over/));
    expect(s.flags['wall_hole']).toBeUndefined();
  });

  it('water on a chimney fire puts the fire out with it', () => {
    const s = fresh();
    s.fire.heat = 60; s.fire.soot = 90;
    add(s, 'clean_water', 2, { quiet: true });
    enterScene(s, 'house.chimney_fire');
    const c = choicesOf(s, 'house.chimney_fire').find((x) => /water/.test(x.c.label))!;
    choose(s, 'house.chimney_fire', c.i);
    expect(s.fire.heat).toBe(0);
    expect(s.fire.soot).toBeLessThan(90);
  });

  it('a carpenter who saw a poor house costs you at the traders for a while', () => {
    const s = fresh();
    const was = buyPrice(s, 'vasile', 'storm_lamp');
    apply(s, [{ t: 'stamp', k: 'bad_word' }]);
    expect(buyPrice(s, 'vasile', 'storm_lamp')).toBeGreaterThan(was);
  });
});
