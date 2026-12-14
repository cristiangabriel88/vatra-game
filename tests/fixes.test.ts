// Fixes from the audit (docs/audit.md): each test pins one repaired rule.
import { describe, expect, it } from 'vitest';
import { LOCATION } from '../src/content/index';
import { armedWith, resolveText, test as cond } from '../src/engine/cond';
import { ENDING } from '../src/content/endings';
import { nearHome } from '../src/engine/dsl';
import { apply } from '../src/engine/fx';
import { DAY, newGame } from '../src/engine/state';
import type { GameState } from '../src/engine/types';
import * as game from '../src/game';
import { add, count, reach, remove, wearTag } from '../src/systems/inv';
import { ITEM } from '../src/content/items';
import { RECIPES, RECIPE } from '../src/content/recipes';
import { npcOf, setNpc, stockOf, stockTake } from '../src/systems/npc';
import { addAilment, advance } from '../src/systems/world';
import { legsFor, restOnRoad } from '../src/systems/travel';

const fresh = (seed = 7): GameState => { const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true; return s; };
const fed = (s: GameState): void => { for (const k of ['food', 'water', 'warmth', 'health', 'mind', 'rest'] as const) s.stats[k] = 95; };

describe('audit fixes', () => {
  it('a second ember pot can be packed after the first is used up', () => {
    const s = fresh();
    add(s, 'ember_pot', 1);
    expect(count(s, 'ember_pot')).toBe(1);
    remove(s, 'ember_pot', 1); // a relit hearth takes it
    add(s, 'ember_pot', 1);
    expect(count(s, 'ember_pot')).toBe(1);
    add(s, 'ember_pot', 1); // still only one at a time
    expect(count(s, 'ember_pot')).toBe(1);
  });

  it('every walk has at least two legs, so something can happen on the way', () => {
    expect(legsFor(35)).toBe(2);
    expect(legsFor(70)).toBe(2);
    expect(legsFor(200)).toBe(5);
  });

  it('the keepers\' path shortens the walk home instead of skipping it', () => {
    const s = fresh();
    const l = Object.values(LOCATION)[0];
    s.where = { at: 'travel', to: l.id, route: l.routes[0].id, leg: 1, legs: 6, back: true };
    expect(cond(s, nearHome())).toBe(false);
    apply(s, [{ t: 'shortcut' }]);
    expect(s.where).toMatchObject({ at: 'travel', leg: 1, legs: 2 });
    expect(cond(s, nearHome())).toBe(true);
  });

  it('only two rests against a tree per stretch of road', () => {
    const s = fresh(); fed(s); s.stats.rest = 20;
    const l = Object.values(LOCATION)[0];
    s.where = { at: 'travel', to: l.id, route: l.routes[0].id, leg: 1, legs: 3, back: false };
    const t0 = s.t;
    restOnRoad(s); restOnRoad(s); restOnRoad(s);
    expect(s.t - t0).toBe(40);
  });

  it('gifts earn trust once a day per person, and water earns none', () => {
    const s = fresh();
    npcOf(s, 'ilinca').status = 'home';
    const b0 = npcOf(s, 'ilinca').bond;
    add(s, 'clean_water', 3);
    game.giveGift(s, 'ilinca', 'clean_water');
    expect(npcOf(s, 'ilinca').bond).toBe(b0);
    add(s, 'canned_beans', 3);
    game.giveGift(s, 'ilinca', 'canned_beans');
    const b1 = npcOf(s, 'ilinca').bond;
    expect(b1).toBeGreaterThan(b0);
    game.giveGift(s, 'ilinca', 'canned_beans');
    expect(npcOf(s, 'ilinca').bond).toBe(b1);
  });

  it('a nurse at home speeds healing but not the turn to infection', () => {
    const s = fresh(); fed(s);
    npcOf(s, 'ilinca').status = 'home';
    addAilment(s, 'cut');
    advance(s, 2.5 * 24 * 60, 'idle'); fed(s);
    expect(s.ailments.some((a) => a.id === 'infection')).toBe(false);
  });

  it('a chill turns to fever only if you stay cold', () => {
    const warm = fresh(); fed(warm);
    addAilment(warm, 'chill');
    for (let h = 0; h < 80; h++) { advance(warm, 60, 'idle'); fed(warm); }
    expect(warm.ailments.some((a) => a.id === 'fever')).toBe(false);
    const cold = fresh(); fed(cold);
    addAilment(cold, 'chill');
    for (let h = 0; h < 60; h++) { advance(cold, 60, 'idle'); fed(cold); cold.stats.warmth = 25; }
    expect(cold.ailments.some((a) => a.id === 'fever')).toBe(true);
  });

  it('a smoke cough slows mending without stopping it', () => {
    const s = fresh(); fed(s); s.stats.health = 50;
    addAilment(s, 'lungs');
    advance(s, 120, 'idle');
    expect(s.stats.health).toBeGreaterThan(50);
  });

  it('herb tea treats a smoke cough', () => {
    const s = fresh();
    addAilment(s, 'lungs');
    add(s, 'herb_tea', 1);
    game.eat(s, 'herb_tea');
    expect(s.ailments.find((a) => a.id === 'lungs')?.treated).toBe(true);
  });

  it('an empty rifle is only a club', () => {
    const s = fresh();
    add(s, 'rifle', 1);
    expect(armedWith(s)).toBeLessThanOrEqual(2);
    add(s, 'cartridge', 2);
    expect(armedWith(s)).toBe(4);
  });

  it('the window lamp needs a lamp or candle ends', () => {
    const s = fresh();
    for (const st of [...s.stash, ...s.pack]) if (['lamp_oil', 'tallow', 'candle_stub', 'candle', 'oil_lamp', 'storm_lamp', 'tallow_lamp', 'carbide_lamp'].includes(st.id)) st.n = 0;
    s.stash = s.stash.filter((x) => x.n > 0); s.pack = s.pack.filter((x) => x.n > 0);
    add(s, 'lamp_oil', 1, { to: 'stash' });
    game.toggleLamp(s);
    expect(s.cabin.windowLamp).toBeFalsy();
    add(s, 'oil_lamp', 1, { to: 'stash' });
    game.toggleLamp(s);
    expect(s.cabin.windowLamp).toBe(true);
  });

  it('foraging is a daylight job', () => {
    const s = fresh();
    s.t = 2 * DAY + 22 * 60;
    const t0 = s.t;
    game.forage(s);
    expect(s.t).toBe(t0);
  });

  it('a resident\'s keepsake cannot be taken down while they live here', () => {
    const s = fresh();
    setNpc(s, 'radu', 'join');
    const i = s.cabin.placed.indexOf('radu_watch');
    expect(i).toBeGreaterThanOrEqual(0);
    game.unplaceItem(s, i);
    expect(s.cabin.placed).toContain('radu_watch');
    expect(count(s, 'radu_watch')).toBe(0);
  });

  it('a trader who lives at the cabin does not restock', () => {
    const s = fresh();
    setNpc(s, 'radu', 'join');
    stockTake(s, 'radu', 'storm_lamp', 1);
    s.t += 10 * DAY;
    apply(s, [{ t: 'trade', id: 'radu' }]);
    expect(stockOf(s, 'radu').find(([id]) => id === 'storm_lamp')).toBeUndefined();
  });

  it('ending text follows the state it was reached in', () => {
    const s = fresh();
    const first = (): string => resolveText(s, ENDING['ninth_fire'].text[0]);
    expect(first()).toContain('one pair of hands');
    setNpc(s, 'radu', 'join');
    expect(first()).toContain('the people under your roof');
    expect(ENDING['last_train'].stay).toBeUndefined();
    expect(ENDING['the_walk'].stay).toBeUndefined();
    expect(ENDING['ninth_fire'].stay?.label).toBe('Go on keeping the fire');
  });
});

describe('audit fixes, 2026-12-14', () => {
  const stack = (s: GameState, id: string) => reach(s).find((x) => x.id === id)!;

  it('a box of matches does not spare the lighter, nor a trowel the shovel', () => {
    const s = fresh();
    add(s, 'lighter', 1); add(s, 'matches', 5); add(s, 'shovel', 1); add(s, 'trowel', 1);
    wearTag(s, 'firestarter', 2);
    expect(stack(s, 'lighter').c).toBeLessThan(100);
    wearTag(s, 'dig', 3);
    expect(stack(s, 'shovel').c).toBeLessThan(100);
  });

  it('Black Salt lifts the mind once a day, not every ten minutes', () => {
    const s = fresh();
    add(s, 'black_salt', 1);
    s.stats.mind = 50;
    game.useMed(s, 'black_salt');
    const after = s.stats.mind;
    expect(after).toBeGreaterThan(50);
    game.useMed(s, 'black_salt');
    expect(s.stats.mind).toBeLessThanOrEqual(after);
    expect(count(s, 'black_salt')).toBe(1);
  });

  it('re-pointing the spear keeps the knife', () => {
    const s = fresh();
    add(s, 'spear', 1); add(s, 'folding_knife', 1);
    stack(s, 'spear').c = 40;
    const knives = count(s, 'folding_knife');
    expect(game.mendCost(s, stack(s, 'spear')).ok).toBe(true);
    game.mend(s, stack(s, 'spear'));
    expect(stack(s, 'spear').c).toBeGreaterThan(40);
    expect(count(s, 'folding_knife')).toBe(knives);
  });

  it('a one-of-a-kind thing cannot pay for a repair', () => {
    const s = fresh();
    for (const id of ['cordage', 'rope', 'twine', 'cord', 'bark_cord']) { while (count(s, id) > 0) remove(s, id, 1); }
    for (const st of [...reach(s)]) if (ITEM[st.id]?.tags?.includes('cordage')) remove(s, st.id, st.n);
    add(s, 'stone_hatchet', 1); add(s, 'spindle', 1);
    stack(s, 'stone_hatchet').c = 30;
    expect(game.mendCost(s, stack(s, 'stone_hatchet')).ok).toBe(false);
  });

  it('a brew gives back no more water than went into it', () => {
    for (const r of RECIPES) {
      const water = r.in.filter((g) => g.tag === 'water' || ['dirty_water', 'clean_water', 'rain_water', 'hot_water'].includes(g.id ?? '')).reduce((n, g) => n + (g.n ?? 1), 0);
      // a stew or soup gets water from what is cooked in it; a drink only from the water
      if (!water || !r.out.every(([id]) => ITEM[id]?.cat === 'drink')) continue;
      const out = r.out.reduce((n, [id, k]) => n + (ITEM[id]?.food?.water ?? 0) * k, 0);
      expect(out, r.id).toBeLessThanOrEqual(water * 32);
    }
    expect(RECIPE['melt_snow'].out).toEqual([['clean_water', 1]]);
  });
});
