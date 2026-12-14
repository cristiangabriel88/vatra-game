// The late-game pressure of 2026-12-14 (docs/audit.md items 94 to 96, 98): what listens, the deep winter, clothes
// that wear, and keepers you supply.
import { describe, expect, it } from 'vitest';
import { DAY, deepWinter, newGame } from '../src/engine/state';
import type { GameState } from '../src/engine/types';
import * as game from '../src/game';
import { add, count } from '../src/systems/inv';
import { attention, heldHearth, nightFrom, onRelit, relitRecently } from '../src/systems/listener';
import { canSupply, supplyKeeper } from '../src/systems/hearths';
import { RAGS, tickClothes } from '../src/systems/garb';
import { wornStack } from '../src/systems/wet';
import { LORE } from '../src/content/lore';
import { ITEM } from '../src/content/items';

const fresh = (seed = 7): GameState => { const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true; return s; };

describe('the Listener', () => {
  it('starts at nothing and grows with the streak and with unheld ring fires', () => {
    const s = fresh();
    expect(attention(s)).toBe(0);
    expect(nightFrom(s)).toBe(23);
    s.vars['flame_streak'] = 8;
    expect(attention(s)).toBeCloseTo(1);
    expect(nightFrom(s)).toBe(22);
    s.flags['hearth_tower'] = true;
    s.flags['hearth_halt'] = true;
    expect(attention(s)).toBeCloseTo(1.5);
  });
  it('a relighting makes the next night the worst, and it passes', () => {
    const s = fresh();
    onRelit(s);
    expect(s.flags['relit_night']).toBe(true);
    expect(attention(s)).toBeCloseTo(1);
    s.t += 21 * 60;
    expect(relitRecently(s)).toBe(false);
  });
  it('a supplied keeper holds the hearth, and it stops drawing attention', () => {
    const s = fresh();
    s.flags['hearth_tower'] = true;
    s.npcs['simion'] = { ...(s.npcs['simion'] ?? {}), status: 'met' } as never;
    s.vars['keep:simion'] = 2; // RING[1] is the tower
    expect(heldHearth(s, 'tower')).toBe(false);
    expect(attention(s)).toBeCloseTo(0.25);
    add(s, 'birch_log', 2); add(s, 'canned_beans', 2);
    expect(canSupply(s)).toBe(true);
    supplyKeeper(s, 'simion');
    expect(count(s, 'canned_beans')).toBe(0);
    expect(heldHearth(s, 'tower')).toBe(true);
    expect(attention(s)).toBe(0);
    s.t += 7 * DAY;
    expect(heldHearth(s, 'tower')).toBe(false);
  });
});

describe('the deep winter', () => {
  it('runs from day 30 to day 40 unless the thaw has come', () => {
    const s = fresh();
    expect(deepWinter(s)).toBe(false);
    s.t += 31 * DAY;
    expect(deepWinter(s)).toBe(true);
    s.flags['thaw'] = true;
    expect(deepWinter(s)).toBe(false);
  });
});

describe('clothes', () => {
  it('wear with hours outdoors and never below rags', () => {
    const s = fresh();
    const slot = (['body', 'feet', 'hands', 'head'] as const).find((k) => { const st = wornStack(s, k); return st && st.c !== undefined && ITEM[st.id].repair; });
    expect(slot).toBeDefined();
    const st = wornStack(s, slot!)!;
    st.c = 80;
    s.flags['outdoors'] = true;
    tickClothes(s, 60, 'heavy');
    expect(st.c).toBeLessThan(80);
    for (let i = 0; i < 400; i++) tickClothes(s, 60, 'heavy');
    expect(st.c).toBe(RAGS);
  });
  it('do not wear asleep, or sitting by the fire', () => {
    const s = fresh();
    const st = wornStack(s, 'body');
    if (!st || st.c === undefined) return;
    st.c = 80;
    tickClothes(s, 60, 'sleep');
    tickClothes(s, 60, 'idle');
    expect(st.c).toBe(80);
  });
});

describe('item lore', () => {
  it('belongs to real items', () => {
    for (const id of Object.keys(LORE)) expect(ITEM[id], id).toBeDefined();
  });
});
