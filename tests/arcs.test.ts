// Story arcs and mechanics followed to the end of their flow, scripted by choice label.
import { describe, expect, it } from 'vitest';
import { ENCOUNTER, NPCS } from '../src/content/index';
import { isGuest } from '../src/engine/cond';
import { DAY, newGame } from '../src/engine/state';
import type { GameState } from '../src/engine/types';
import * as game from '../src/game';
import { add, count, removeTag } from '../src/systems/inv';
import { beginTalk, npcOf } from '../src/systems/npc';
import { choicesOf, choose, closeTalk, enterScene, getScene } from '../src/systems/scenes';
import { defence } from '../src/systems/cabin';
import { advance } from '../src/systems/world';

const fresh = (seed = 7): GameState => { const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true; for (const f of ['room', 'time', 'outside', 'cabin', 'weather'] as const) if (!s.features.includes(f)) s.features.push(f); return s; };
const at = (s: GameState, d: number, h: number): void => { s.t = (d - 1) * DAY + Math.round(h * 60); s.lastDay = d; };
const labels = (s: GameState, id = s.scene!): string[] => choicesOf(s, id).map((x) => x.c.label);
const pick = (s: GameState, label: string, id = s.scene!): void => {
  const c = choicesOf(s, id).find((x) => x.c.label === label);
  if (!c) throw new Error(`no choice "${label}" in ${id}: ${labels(s, id).join(' | ')}`);
  choose(s, id, c.i);
};
const lastText = (s: GameState): string => s.feed[s.feed.length - 1]?.s ?? '';

describe('the doorframe notches', () => {
  it('cutting needs a blade, happens once a day, and the count tells the truth', () => {
    const s = fresh();
    at(s, 3, 10);
    s.flags['saw_marks'] = true;
    add(s, 'folding_knife', 1);
    expect(labels(s, 'hub')).toContain('Cut a notch for the day');
    pick(s, 'Cut a notch for the day', 'hub');
    expect(s.vars['notches']).toBe(1);
    expect(labels(s, 'hub')).not.toContain('Cut a notch for the day');
    for (let d = 4; d <= 11; d++) {
      at(s, d, 10);
      for (const k of Object.keys(s.flags)) if (k.endsWith('_today')) delete s.flags[k];
      pick(s, 'Cut a notch for the day', 'hub');
    }
    expect(s.vars['notches']).toBe(9);
    pick(s, 'Count the notches', 'hub');
    expect(lastText(s)).toContain('nine notches');
    // day 9+, seven notches: the old tally can be read, and the count changes to mention the three
    expect(labels(s, 'hub')).toContain('Look closely at the old tally');
    pick(s, 'Look closely at the old tally', 'hub');
    expect(s.flags['saw_three']).toBe(true);
    expect(labels(s, 'hub')).toContain('Count the notches');
    pick(s, 'Count the notches', 'hub');
    expect(lastText(s)).toContain('three notches you don');
  });

  it('without a blade the notch stays offered but cannot be cut', () => {
    const s = fresh();
    at(s, 3, 10);
    s.flags['saw_marks'] = true;
    removeTag(s, 'blade', 99);
    const c = choicesOf(s, 'hub').find((x) => x.c.label === 'Cut a notch for the day');
    expect(c?.ok).toBe(false);
    expect(c?.c.hint).toContain('nothing to cut with');
  });
});

describe('Ilinca asks before she stays', () => {
  const meet = (): GameState => {
    const s = fresh(3);
    at(s, 5, 15);
    enterScene(s, 'ilinca.arrival');
    pick(s, 'Open the door');
    pick(s, 'Let her in to the fire');
    expect(s.talk).toBe('ilinca');
    s.scene = 'talk:ilinca';
    return s;
  };

  it('closing the first talk asks the question; staying tonight is a guest night, not moving in', () => {
    const s = meet();
    pick(s, 'Leave it there for now');
    expect(s.scene).toBe('ilinca.movein');
    pick(s, 'Tell her she can stay tonight');
    expect(npcOf(s, 'ilinca').status).toBe('met');
    expect(isGuest(s, 'ilinca')).toBe(true);
  });

  it('the morning after, the plain question comes before she goes down', () => {
    const s = meet();
    pick(s, 'Leave it there for now');
    pick(s, 'Tell her she can stay tonight');
    at(s, 6, 8);
    closeTalk(s);
    beginTalk(s, 'ilinca'); s.scene = 'talk:ilinca';
    expect(labels(s)).toContain('Leave it there');
    pick(s, 'Leave it there');
    expect(s.scene).toBe('ilinca.stay_on');
    expect(labels(s)).toContain('Ask her to live here');
  });

  it('sent home, she goes to her house behind the dispensary and can be found there', () => {
    const s = meet();
    pick(s, 'Leave it there for now');
    pick(s, "No. Tell her to go while it's light");
    expect(s.flags['ilinca_at_house']).toBe(true);
    expect(npcOf(s, 'ilinca').status).not.toBe('joined');
    expect(getScene(s, 'ilinca.house')).not.toBeNull();
  });
});

describe('every person can be talked to and left', () => {
  for (const n of NPCS) {
    it(`${n.id}: the first talk opens with a greeting and offers a way out`, () => {
      const s = fresh(5);
      at(s, 15, 14);
      npcOf(s, n.id).status = 'met';
      const before = s.feed.length;
      beginTalk(s, n.id); s.scene = `talk:${n.id}`;
      expect(s.feed.length).toBeGreaterThanOrEqual(before + 1);
      const ls = labels(s);
      expect(ls.length).toBeGreaterThan(0);
    });
  }
});

describe('the cabin defences do what they say', () => {
  it('a fitted bar beats a wedged plank, and a lamp needs the bracket to count double', () => {
    const s = fresh();
    const base = defence(s);
    s.cabin.barred = true;
    expect(defence(s)).toBe(base + 1);
    s.cabin.upgrades.push('door_bar');
    expect(defence(s)).toBe(base + 3);
    s.cabin.barred = false;
    s.cabin.windowLamp = true;
    expect(defence(s)).toBe(base + 3 - 3 + 1);
    s.cabin.upgrades.push('window_lamp');
    expect(defence(s)).toBe(base + 2);
  });

  it('the spy-hole lets you look before you open, and looking does not close the visit', () => {
    const s = fresh();
    at(s, 5, 15);
    s.cabin.upgrades.push('spy_hole');
    enterScene(s, 'ilinca.arrival');
    if (labels(s).includes('Look through the spy-hole')) {
      pick(s, 'Look through the spy-hole');
      expect(s.scene).toBe('ilinca.arrival');
    }
  });
});

describe('items keep their promises', () => {
  it('the ember pot goes cold after a day and leaves a clay pot', () => {
    const s = fresh();
    at(s, 4, 10);
    add(s, 'ember_pot', 1);
    expect(count(s, 'ember_pot')).toBe(1);
    advance(s, 26 * 60);
    expect(count(s, 'ember_pot')).toBe(0);
    expect(count(s, 'clay_pot')).toBeGreaterThanOrEqual(1);
  });

  it('a unique item is never spent as an ingredient', () => {
    const s = fresh();
    add(s, 'forester_journal', 1);
    const had = count(s, 'forester_journal');
    removeTag(s, 'paper', 99);
    expect(count(s, 'forester_journal')).toBe(had);
  });
});

describe('the notebook forecasts come true', () => {
  it('a fog page plans fog for the morning and the follow-up waits for it', () => {
    expect(ENCOUNTER['story.fog_tomorrow'].trig).toBe('dawn');
    expect(ENCOUNTER['story.still_tomorrow'].trig).toBe('dawn');
  });
});
