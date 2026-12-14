import { describe, expect, it } from 'vitest';
import { ENCOUNTERS, LOCATION } from '../src/content/index';
import { ITEM } from '../src/content/items';
import { RECIPES } from '../src/content/recipes';
import { test as cond } from '../src/engine/cond';
import { flag, has, not, v } from '../src/engine/dsl';
import { apply } from '../src/engine/fx';
import { migrate, pack, unpack } from '../src/engine/save';
import { clockText, dayOf, newGame, phaseOf, rnd, SAVE_VERSION } from '../src/engine/state';
import * as game from '../src/game';
import { add, count, countTag } from '../src/systems/inv';
import { choicesOf, choose, eligible, moodOnly, pickEncounter } from '../src/systems/scenes';
import { advance, warmthStep } from '../src/systems/world';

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
  it('tinder is gone in minutes, logs burn for hours, and everything in the grate burns at once', () => {
    const s = fresh();
    add(s, 'oak_log', 2, { quiet: true }); add(s, 'branches', 3, { quiet: true });
    game.stoke(s, 'twigs');
    advance(s, 8);
    expect(s.fire.fuel.length).toBe(0);
    game.stoke(s, 'twigs'); game.stoke(s, 'branches'); game.stoke(s, 'branches');
    expect(s.fire.fuel.filter((p) => (p.lit ?? 1) >= 1).length).toBe(1);
    advance(s, 10);
    // the branches caught from the twigs and burn together
    expect(s.fire.fuel.filter((p) => p.id === 'branches' && (p.lit ?? 1) >= 1).length).toBe(2);
    game.stoke(s, 'oak_log'); game.stoke(s, 'oak_log');
    advance(s, 60);
    expect(s.fire.heat).toBeGreaterThanOrEqual(55);
    advance(s, 120);
    expect(s.fire.heat).toBeGreaterThanOrEqual(13);
    advance(s, 120);
    expect(s.fire.fuel.length).toBe(0);
  });
  it('a log on bare coals is slow to catch; on a working fire it catches quickly', () => {
    const cold = fresh(), warm = fresh();
    for (const s of [cold, warm]) add(s, 'birch_log', 1, { quiet: true });
    add(warm, 'branches', 2, { quiet: true });
    cold.flags['stoked'] = true; // past the first feeding, which always takes
    game.stoke(cold, 'birch_log');
    game.stoke(warm, 'twigs'); game.stoke(warm, 'branches'); game.stoke(warm, 'branches'); advance(warm, 8); game.stoke(warm, 'birch_log');
    advance(cold, 20); advance(warm, 20);
    const birch = (s: typeof cold) => s.fire.fuel.find((p) => p.id === 'birch_log')!;
    expect(birch(warm).lit ?? 1).toBe(1);
    expect(birch(cold).lit ?? 1).toBeLessThan(1);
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

// ------------------------------------------------------------- the picture
import { classOf, deriveCabin, signature, stageOf } from '../src/scene/derive';
import { toggleCabinLight } from '../src/game';
import { move } from '../src/systems/inv';
import { MARKS } from '../src/content/marks';
import { fadeMarks, mendMarks } from '../src/systems/world';

describe('the cabin picture follows the state', () => {
  const home = (): ReturnType<typeof newGame> => { const s = newGame(7, 'forgiving'); s.flags['stoked'] = true; return s; };

  it('shows what is stored in the cabin and not what is carried', () => {
    const s = home();
    s.stash = []; s.pack.push({ id: 'birch_log', n: 4 });
    expect(deriveCabin(s).piles).toHaveLength(0);
    move(s, 'pack', s.pack.findIndex((x) => x.id === 'birch_log'), 4);
    const piles = deriveCabin(s).piles;
    expect(piles).toHaveLength(1);
    expect(piles[0]).toMatchObject({ cls: 'logs', n: 4, stage: 2 });
    move(s, 'stash', 0, 4);
    expect(deriveCabin(s).piles).toHaveLength(0);
  });

  it('grows and shrinks the woodpile with the real count', () => {
    expect([0, 1, 2, 3, 5, 6, 10, 11, 20, 21].map(stageOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5]);
    const s = home();
    s.stash = [{ id: 'oak_log', n: 12 }];
    const before = signature(deriveCabin(s));
    s.stash[0].n = 2;
    const m = deriveCabin(s);
    expect(m.piles[0].stage).toBe(1);
    expect(signature(m)).not.toBe(before);
    expect(classOf('twigs')).toBe('kindling');
    expect(classOf('newspaper')).toBe('paper');
    expect(classOf('hatchet')).toBeNull();
  });

  it('lights a lamp left in the cabin apart from the fire, and it burns down', () => {
    const s = home();
    s.fire.heat = 0;
    s.stash.push({ id: 'oil_lamp', n: 1, c: 2 }, { id: 'matches', n: 3 });
    expect(deriveCabin(s).lamps[0]).toMatchObject({ id: 'oil_lamp', lit: false });
    toggleCabinLight(s, 'oil_lamp');
    expect(deriveCabin(s).lamps[0].lit).toBe(true);
    toggleCabinLight(s, 'oil_lamp');
    expect(deriveCabin(s).lamps[0].lit).toBe(false);
    toggleCabinLight(s, 'oil_lamp');
    advance(s, 600);
    expect(deriveCabin(s).lamps[0].lit).toBe(false);
    expect(s.cabin.lights['oil_lamp']).toBeUndefined();
  });

  it('a lamp taken into the pack is no longer a light in the room', () => {
    const s = home();
    s.stash.push({ id: 'storm_lamp', n: 1, c: 90 }, { id: 'matches', n: 3 });
    toggleCabinLight(s, 'storm_lamp');
    move(s, 'stash', s.stash.findIndex((x) => x.id === 'storm_lamp'), 1);
    expect(deriveCabin(s).lamps).toHaveLength(0);
    expect(s.cabin.lights['storm_lamp']).toBeUndefined();
  });

  it('shows the bar, displayed things and nothing of yours in another building', () => {
    const s = home();
    s.cabin.barred = true; s.cabin.placed = ['clock'];
    expect(deriveCabin(s)).toMatchObject({ barred: true, placed: ['clock'], home: true });
    s.where = { at: 'loc', loc: 'halt' };
    expect(deriveCabin(s)).toMatchObject({ home: false, barred: false, placed: [], piles: [] });
  });

  it('survives a save, and repairs a save from before lamps and marks', () => {
    const s = home();
    s.cabin.lights['candle'] = true; s.cabin.marks.push({ id: 'mud', day: 2 });
    const back = unpack(pack(s))!;
    expect(back.cabin.lights).toEqual({ candle: true });
    expect(back.cabin.marks).toEqual([{ id: 'mud', day: 2 }]);
    const old = JSON.parse(JSON.stringify(s)); delete old.cabin.lights; delete old.cabin.marks;
    const fixed = migrate(old)!;
    expect(fixed.cabin.lights).toEqual({});
    expect(fixed.cabin.marks).toEqual([]);
  });

  it('keeps other things left in the room, merged by kind, with their wear', () => {
    const s = home();
    s.stash = [{ id: 'canned_beans', n: 2 }, { id: 'canned_beans', n: 1 }, { id: 'axe', n: 1, c: 20 }, { id: 'damp_branches', n: 3 }];
    const m = deriveCabin(s);
    expect(m.stored).toEqual(expect.arrayContaining([{ id: 'canned_beans', n: 3, c: 100 }, { id: 'axe', n: 1, c: 20 }]));
    expect(m.rack).toEqual([]);
    s.cabin.upgrades.push('hearth_rack');
    expect(deriveCabin(s).rack).toEqual([{ id: 'damp_branches', n: 3 }]);
  });

  it('shows residents unless they are out at their work by day, and the guests of the day', () => {
    const s = home();
    s.npcs = { bogdan: { status: 'home', job: 'wood', bond: 3, mem: [], since: 0, hungry: 0 }, ilinca: { status: 'home', job: 'mend', bond: 3, mem: [], since: 0, hungry: 0 }, vasile: { status: 'met', job: 'rest', bond: 1, mem: [], since: 0, hungry: 0 } };
    s.t = 2 * 1440 + 11 * 60;
    expect(deriveCabin(s).people.map((p) => p.id)).toEqual(['ilinca']);
    s.t = 2 * 1440 + 20 * 60;
    expect(deriveCabin(s).people.map((p) => p.id)).toEqual(['bogdan', 'ilinca']);
    s.vars['guest:vasile'] = dayOf(s);
    expect(deriveCabin(s).people.map((p) => p.id)).toEqual(['bogdan', 'ilinca', 'vasile']);
    expect(deriveCabin(s).household).toEqual(['bogdan', 'ilinca']);
  });

  it('leaves traces that fade, are cleaned away, or go when the part is mended', () => {
    const s = home();
    apply(s, [{ t: 'mark', id: 'mud', on: true }, { t: 'mark', id: 'pane_resin', on: true }, { t: 'mark', id: 'burn', on: true }]);
    expect(deriveCabin(s).marks).toEqual(['mud', 'pane_resin', 'burn']);
    expect(game.marksToClean(s).map((x) => x.id)).toEqual(['mud']);
    game.cleanMark(s, 'mud');
    expect(deriveCabin(s).marks).toEqual(['pane_resin', 'burn']);
    apply(s, [{ t: 'mark', id: 'mud', on: true }]);
    s.t += 2 * 1440; fadeMarks(s);
    expect(deriveCabin(s).marks).toEqual(['pane_resin', 'burn']);
    s.cabin.parts.windows = 50; mendMarks(s, 'windows');
    expect(deriveCabin(s).marks).toContain('pane_resin');
    s.cabin.parts.windows = 80; mendMarks(s, 'windows');
    expect(deriveCabin(s).marks).toEqual(['burn']);
    apply(s, [{ t: 'mark', id: 'burn', on: false }]);
    expect(deriveCabin(s).marks).toEqual([]);
  });

  it('every trace the content leaves is one the picture knows', () => {
    const seen = new Set<string>();
    const walk = (x: unknown): void => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { const o = x as Record<string, unknown>; if (o.t === 'mark') seen.add(String(o.id)); Object.values(o).forEach(walk); } };
    walk(ENCOUNTERS);
    expect(seen.size).toBeGreaterThan(10);
    for (const id of seen) expect(MARKS[id], id).toBeDefined();
  });
});

// ------------------------------------------------------------- out of doors
import { INDOOR, deriveOut, outSignature, sunAt, viewOf } from '../src/scene/outdoor';
import type { GameState } from '../src/engine/types';

describe('the outdoor picture follows the state', () => {
  const put = (s: GameState, where: GameState['where']): GameState => { s.where = where; s.scene = null; return s; };
  const way = (tag: string, not: string[] = []): GameState['where'] => {
    for (const l of Object.values(LOCATION)) for (const r of l.routes) if (r.tags?.includes(tag) && !not.some((x) => r.tags?.includes(x))) return { at: 'travel', to: l.id, route: r.id, leg: 1, legs: 3, back: false };
    throw new Error(`no route tagged ${tag}`);
  };

  it('paints the place you are at, and the country between places by the kind of way', () => {
    const s = newGame(7, 'forgiving');
    expect(viewOf(put(s, { at: 'loc', loc: 'weir' })).view).toBe('weir');
    expect(viewOf(put(s, { at: 'loc', loc: 'blind' })).view).toBe('blind');
    expect(viewOf(put(s, way('rail'))).view).toBe('line');
    expect(viewOf(put(s, way('water', ['rail']))).view).toBe('stream');
    expect(viewOf(put(s, { at: 'cabin' })).kind).toBe('cabin');
    // the mine, the tunnel and the train are seen from outside until you go in
    for (const [loc, view] of [['tunnel', 'portal'], ['mine', 'headframe'], ['train', 'embankment']]) expect(viewOf(put(s, { at: 'loc', loc })).view).toBe(view);
    expect(INDOOR).toContain(viewOf(put(s, { at: 'loc', loc: 'mine' })).kind);
  });

  it('shows the yard only from your own cabin, and only what has been built or found there', () => {
    const s = put(newGame(7, 'forgiving'), { at: 'cabin' });
    expect(deriveOut(s).yard).toBeNull();
    s.cabin.upgrades = [];
    expect(deriveOut(s, true).yard).toEqual({ ups: [], marks: [], well: false });
    s.cabin.upgrades = ['chopping_block', 'woodshed_roof']; s.flags['found_well'] = true;
    s.cabin.marks = [{ id: 'sill_smudges', day: 1 }];
    expect(deriveOut(s, true).yard).toEqual({ ups: ['chopping_block', 'woodshed_roof'], marks: ['sill_smudges'], well: true });
  });

  it('puts smoke at a chimney and light in a window only where a hearth has been lit', () => {
    const s = put(newGame(7, 'forgiving'), { at: 'loc', loc: 'weir' });
    expect(deriveOut(s).hearth).toBe(false);
    s.flags['hearth_weir'] = true;
    expect(deriveOut(s).hearth).toBe(true);
    put(s, { at: 'loc', loc: 'farm' });
    expect(deriveOut(s).hearth).toBe(false);
  });

  it('lays snow and strips the leaves with the season and the weather', () => {
    const s = put(newGame(7, 'forgiving'), { at: 'loc', loc: 'weir' });
    s.weather = 'clear';
    const autumn = deriveOut(s);
    expect(autumn.snow).toBe(0);
    expect(autumn.leaves).toBeGreaterThan(0.5);
    s.weather = 'blizzard';
    expect(deriveOut(s)).toMatchObject({ snow: 1, ice: true });
    s.weather = 'downpour';
    expect(deriveOut(s).flood).toBe(true);
  });

  it('repaints when something painted changes, not with the hour or the rain', () => {
    const s = put(newGame(7, 'forgiving'), { at: 'loc', loc: 'halt' });
    s.weather = 'clear';
    const a = outSignature(deriveOut(s));
    s.t += 5 * 60; s.weather = 'rain';
    expect(outSignature(deriveOut(s))).toBe(a);
    s.flags['signal_fixed'] = true;
    expect(outSignature(deriveOut(s))).not.toBe(a);
  });

  it('the sun is up by day and under the horizon at night', () => {
    expect(sunAt(12).e).toBeGreaterThan(0.4);
    expect(sunAt(2).e).toBeLessThan(0);
    expect(sunAt(22).e).toBeLessThan(0);
    expect(sunAt(9).t).toBeLessThan(sunAt(15).t);
  });
});

// ------------------------------------------------------------- rooms and the ground underneath
import { SCENES } from '../src/content/index';
import { deriveRoom, roomOf, roomSignature, ROOMS } from '../src/scene/room';
import { OUT_SCENES } from '../src/scene/outdoor';
import { ROOM_IDS } from '../src/scene/scenes/rooms';

describe('every interior is drawn as itself', () => {
  const at = (s: GameState, loc: string, scene: string): GameState => { s.where = { at: 'loc', loc }; s.scene = scene; s.node = scene; return s; };

  it('names only scenes that exist, and has a painting for every room it names', () => {
    for (const id of [...Object.keys(ROOMS), ...Object.keys(OUT_SCENES)]) expect(SCENES[id], id).toBeDefined();
    for (const r of new Set(Object.values(ROOMS))) expect(ROOM_IDS, r).toContain(r);
  });

  it('gives every indoor scene a room or an outdoor view of its own, so none falls back on a stand-in', () => {
    const indoor = new Set(['room', 'cellar', 'tunnel', 'mine', 'train']);
    for (const [id, sc] of Object.entries(SCENES)) {
      const loc = id.split('.')[0];
      if (!indoor.has(sc.kind ?? '') && !['mine', 'tunnel', 'train'].includes(loc)) continue;
      if (sc.kind && !indoor.has(sc.kind)) continue;
      expect(ROOMS[id] ?? OUT_SCENES[id], id).toBeDefined();
    }
  });

  it("never shows the player's cabin for somebody else's room", () => {
    const s = newGame(7, 'forgiving');
    expect(roomOf(at(s, 'halt', 'halt.hut'))).toBe('hut');
    expect(roomOf(at(s, 'sawmill', 'sawmill.store'))).toBe('store');
    expect(roomOf(at(s, 'mine', 'mine.headframe'))).toBeNull();
    s.where = { at: 'cabin' }; s.scene = null; s.node = null;
    expect(roomOf(s)).toBeNull();
  });

  it('paints a thing only while it can still be taken', () => {
    const s = at(newGame(7, 'forgiving'), 'sawmill', 'sawmill.store');
    const before = deriveRoom(s, 'store');
    expect(before.has).toContain('saw');
    const i = SCENES['sawmill.store'].choices.findIndex((c) => c.label.startsWith('Take the bow saw'));
    choose(s, 'sawmill.store', i);
    const after = deriveRoom(s, 'store');
    expect(after.has).not.toContain('saw');
    expect(roomSignature(after)).not.toBe(roomSignature(before));
  });

  it('repaints for what changes in the room, not for the hour or the weather', () => {
    const s = at(newGame(7, 'forgiving'), 'halt', 'halt.hut');
    const a = roomSignature(deriveRoom(s, 'hut'));
    s.t += 5 * 60; s.weather = 'storm';
    expect(roomSignature(deriveRoom(s, 'hut'))).toBe(a);
    s.flags['hearth_halt'] = true;
    expect(roomSignature(deriveRoom(s, 'hut'))).not.toBe(a);
  });
});

describe('warmth', () => {
  const cold =(heat: number) => { const s = fresh(); s.fire.heat = heat; s.fire.fuel = []; s.stats.warmth = 60; return s; };

  it('runs out steadily at home with no fire, or only embers', () => {
    for (const heat of [0, 9]) {
      const s = cold(heat);
      advance(s, 60);
      expect(s.stats.warmth, `heat ${heat}`).toBeLessThan(59);
    }
  });

  it('climbs by a burning fire, but a low one cannot make you warm', () => {
    const s = fresh();
    s.fire.heat = 60; s.fire.coals = 80; s.fire.fuel = [{ id: 'oak_log', left: 999, total: 999 }, { id: 'oak_log', left: 999, total: 999 }]; s.stats.warmth = 30;
    advance(s, 60);
    expect(s.stats.warmth).toBeGreaterThan(36);
    const low = fresh();
    low.fire.heat = 15; low.fire.fuel = []; low.stats.warmth = 80;
    advance(low, 60);
    expect(low.stats.warmth).toBeLessThan(80);
  });

  it('falls outside and on the road, and less while you work', () => {
    const s = cold(60);
    s.flags['outdoors'] = true;
    expect(warmthStep(s, 'idle')).toBeLessThan(0);
    expect(warmthStep(s, 'work')).toBeLessThan(0);
    expect(warmthStep(s, 'work')).toBeGreaterThan(warmthStep(s, 'idle'));
    delete s.flags['outdoors'];
    s.where = { at: 'travel', to: 'village', route: 'cart_road', leg: 0, legs: 3, back: false };
    expect(warmthStep(s, 'travel')).toBeLessThan(0);
    expect(warmthStep(s, 'travel')).toBeGreaterThan(warmthStep(s, 'idle'));
  });

  it('asleep, the bed keeps your heat, and the morning says so', () => {
    const s = fresh();
    s.cabin.parts.roof = 80; // a sound roof: no drip on the bed
    advance(s, 10 * 60); // morning: no night visitors to break the sleep
    s.fire.heat = 0; s.fire.fuel = []; s.stats.warmth = 60; s.scene = null;
    expect(warmthStep(s, 'sleep')).toBeGreaterThan(warmthStep(s, 'idle'));
    add(s, 'blanket', 1, { quiet: true, to: 'stash' });
    game.sleep(s, 120);
    expect(s.stats.warmth).toBeGreaterThan(55);
    expect(s.feed[s.feed.length - 1].s).toMatch(/the bed was warm/);
  });
});

describe('starving holds off the purely calm moments', () => {
  it('no mood-only event is picked below the hunger warning, but finds still are', () => {
    const s = newGame(7, 'forgiving');
    s.t = 1440 * 6 + 60 * 11; s.stats.food = 10;
    for (let i = 0; i < 300; i++) {
      for (const trig of ['cabin', 'dawn', 'travel'] as const) {
        const e = pickEncounter(s, trig, ['forest', 'ridge', 'road', 'stream']);
        expect(e && moodOnly(e)).toBeFalsy();
      }
    }
    expect(moodOnly(ENCOUNTERS.find((e) => e.id === 'cabin.q_song')!)).toBe(true);
    expect(moodOnly(ENCOUNTERS.find((e) => e.id === 'forage.chanterelles')!)).toBe(false);
  });
});
