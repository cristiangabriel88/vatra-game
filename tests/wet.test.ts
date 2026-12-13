// Wet clothes: rain soaks what you wear, a fire dries it, cold leaves it wet or freezes it.
import { describe, expect, it } from 'vitest';
import { migrate } from '../src/engine/save';
import { DAY, newGame } from '../src/engine/state';
import type { GameState, Stack } from '../src/engine/types';
import * as game from '../src/game';
import { add, clothingWarmth, equip, packWeight } from '../src/systems/inv';
import { feltTemp, tickWet } from '../src/systems/world';
import { exposed, fireHere, wornStack } from '../src/systems/wet';

const fresh = (seed = 7): GameState => {
  const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true;
  for (const k of ['food', 'water', 'warmth', 'health', 'mind', 'rest'] as const) s.stats[k] = 95;
  return s;
};
/** Fix the weather for the rest of the test. */
const sky = (s: GameState, w: GameState['weather']): void => { s.weather = w; s.weatherUntil = s.t + 100 * DAY; };
const at = (s: GameState, d: number, h: number): void => { s.t = (d - 1) * DAY + Math.round(h * 60); s.lastDay = d; };
const coat = (s: GameState): Stack => wornStack(s, 'body')!;
/** n ten-minute steps of drying or soaking, nothing else moving. */
const ticks = (s: GameState, n: number, act: 'idle' | 'work' = 'idle'): void => { for (let i = 0; i < n; i++) tickWet(s, 1, act); };
const wear = (s: GameState, id: string): void => { add(s, id, 1, { quiet: true }); equip(s, ITEM_SLOT[id], id); };
const ITEM_SLOT: Record<string, 'body' | 'feet'> = { raincoat: 'body', wool_sweater: 'body', rubber_boots: 'feet' };

describe('soaking', () => {
  it('an hour gathering wood in rain soaks the thin coat; an oiled raincoat keeps most of it out', () => {
    const s = fresh(); at(s, 1, 10); sky(s, 'rain');
    game.gatherWood(s, 1);
    expect(coat(s).id).toBe('thin_coat');
    expect(coat(s).wet).toBeGreaterThan(60);
    expect(coat(s).wet).toBeLessThan(85);
    expect(s.journal.some((j) => j.id === 'wet_through')).toBe(true);
    const r = fresh(); at(r, 1, 10); sky(r, 'rain'); wear(r, 'raincoat');
    game.gatherWood(r, 1);
    expect(coat(r).id).toBe('raincoat');
    expect(coat(r).wet ?? 0).toBeLessThan(25);
  });

  it('dry weather leaves you dry; foraging in rain wets you too', () => {
    const s = fresh(); at(s, 1, 10); sky(s, 'overcast'); s.vars['last_rain_t'] = -1e9;
    game.gatherWood(s, 1);
    expect(coat(s).wet ?? 0).toBe(0);
    const f = fresh(); at(f, 1, 10); sky(f, 'rain');
    game.forage(f);
    expect(coat(f).wet ?? 0).toBeGreaterThan(30);
  });

  it('indoors at the cabin nothing soaks', () => {
    const s = fresh(); sky(s, 'downpour');
    ticks(s, 6);
    expect(coat(s).wet ?? 0).toBe(0);
  });

  it('the stream fills old boots and mostly spares rubber ones', () => {
    const s = fresh(); at(s, 1, 10); sky(s, 'overcast'); s.flags['found_stream'] = true; add(s, 'cup');
    game.fetchWater(s, 'stream');
    const old = wornStack(s, 'feet')!.wet ?? 0;
    const r = fresh(); at(r, 1, 10); sky(r, 'overcast'); r.flags['found_stream'] = true; add(r, 'cup'); wear(r, 'rubber_boots');
    game.fetchWater(r, 'stream');
    expect(old).toBeGreaterThan(30);
    expect(wornStack(r, 'feet')!.wet ?? 0).toBeLessThan(old / 2);
  });
});

describe('drying', () => {
  it('by a steady fire a soaked coat dries in a few hours; cold and out in the open it stays wet', () => {
    const s = fresh(); at(s, 1, 14); sky(s, 'overcast'); s.fire.heat = 50; coat(s).wet = 90;
    ticks(s, 24);
    expect(coat(s).wet ?? 0).toBe(0);
    const c = fresh(); at(c, 1, 14); sky(c, 'overcast'); c.vars['last_rain_t'] = -1e9; c.stats.warmth = 15; coat(c).wet = 90; c.flags['outdoors'] = true;
    ticks(c, 36);
    expect(coat(c).wet).toBeGreaterThan(50);
  });

  it('a warm body dries faster than a cold one', () => {
    const warm = fresh(); at(warm, 1, 14); sky(warm, 'overcast'); warm.fire.heat = 0; warm.stats.warmth = 80; coat(warm).wet = 90;
    const cold = fresh(); at(cold, 1, 14); sky(cold, 'overcast'); cold.fire.heat = 0; cold.stats.warmth = 15; coat(cold).wet = 90;
    ticks(warm, 12); ticks(cold, 12);
    expect(coat(warm).wet!).toBeLessThan(coat(cold).wet!);
  });

  it('hung by the fire a coat dries faster than worn', () => {
    const worn = fresh(); sky(worn, 'overcast'); worn.fire.heat = 40; coat(worn).wet = 90;
    const hung = fresh(); sky(hung, 'overcast'); hung.fire.heat = 40;
    const st = coat(hung); st.wet = 90;
    game.hangToDry(hung, st);
    expect(st.hung).toBe(true);
    expect(hung.equip.body).toBeUndefined();
    ticks(worn, 6); ticks(hung, 6);
    expect(st.wet ?? 0).toBeLessThan(coat(worn).wet ?? 0);
    equip(hung, 'body', st.id);
    expect(st.hung).toBeUndefined();
  });

  it('cannot hang things up with no fire', () => {
    const s = fresh(); s.fire.heat = 0; const st = coat(s); st.wet = 60;
    game.hangToDry(s, st);
    expect(st.hung).toBeUndefined();
  });
});

describe('what wet clothes do', () => {
  it('a wet coat keeps less warmth and you feel colder; wool keeps more of its warmth than cloth', () => {
    const s = fresh(); s.fire.heat = 0;
    const dryW = clothingWarmth(s).warm, dryT = feltTemp(s);
    coat(s).wet = 100;
    expect(clothingWarmth(s).warm).toBeLessThan(dryW);
    expect(feltTemp(s)).toBeLessThan(dryT - 4);
    const w = fresh(); wear(w, 'wool_sweater');
    const wDry = clothingWarmth(w).warm; coat(w).wet = 100;
    const c = fresh(); const cDry = clothingWarmth(c).warm; coat(c).wet = 100;
    expect(clothingWarmth(w).warm / wDry).toBeGreaterThan(clothingWarmth(c).warm / cDry);
  });

  it('wet clothes weigh more', () => {
    const s = fresh(); const before = packWeight(s);
    coat(s).wet = 100;
    expect(packWeight(s)).toBeGreaterThan(before + 0.5);
  });

  it('wet clothes freeze in hard cold and thaw by the fire', () => {
    const s = fresh(); at(s, 1, 2); sky(s, 'blizzard'); s.flags['outdoors'] = true; coat(s).wet = 60;
    ticks(s, 1);
    expect(coat(s).frozen).toBe(true);
    expect(s.journal.some((j) => j.id === 'clothes_frozen')).toBe(true);
    delete s.flags['outdoors']; s.fire.heat = 50;
    ticks(s, 1);
    expect(coat(s).frozen).toBeUndefined();
  });
});

describe('where a fire is', () => {
  it('a relit hearth room and Bogdan\'s fire count; neither is out in the rain', () => {
    const s = fresh();
    s.where = { at: 'loc', loc: 'tower' }; s.node = 'tower.hut';
    expect(fireHere(s)).toBe(0);
    s.flags['hearth_tower'] = true;
    expect(fireHere(s)).toBeGreaterThan(0);
    expect(exposed(s)).toBe(false);
    s.where = { at: 'loc', loc: 'blind' }; s.node = null;
    expect(fireHere(s)).toBeGreaterThan(0);
    expect(exposed(s)).toBe(false);
    s.npcs['bogdan'] = { ...(s.npcs['bogdan'] ?? {}), status: 'dead' } as GameState['npcs'][string];
    expect(fireHere(s)).toBe(0);
    expect(exposed(s)).toBe(true);
  });
});

describe('old saves', () => {
  it('load with dry clothes', () => {
    const raw = JSON.parse(JSON.stringify(fresh())) as Record<string, any>;
    const m = migrate(raw)!;
    expect(wornStack(m, 'body')!.wet).toBeUndefined();
    expect(() => tickWet(m, 1, 'idle')).not.toThrow();
  });
});
