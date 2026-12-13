// Relit hearths burn down unless fed or kept, and people can be asked to keep them.
import { describe, expect, it } from 'vitest';
import { NPC } from '../src/content/index';
import { RING } from '../src/content/hearths';
import { openTopics, resolveText, textHash } from '../src/engine/cond';
import { apply } from '../src/engine/fx';
import { migrate } from '../src/engine/save';
import { DAY, newGame } from '../src/engine/state';
import type { GameState } from '../src/engine/types';
import * as game from '../src/game';
import { hearthDawn, hearthDays, keeperOf, keptBy } from '../src/systems/hearths';
import { add, count } from '../src/systems/inv';
import { beginTalk, isHere, npcOf, setNpc } from '../src/systems/npc';
import { choicesOf, choose, enterScene, talkId } from '../src/systems/scenes';
import { advance } from '../src/systems/world';
import { deriveCabin } from '../src/scene/derive';

const fresh = (seed = 7): GameState => { const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true; return s; };
const at = (s: GameState, d: number, h: number): void => { s.t = (d - 1) * DAY + Math.round(h * 60); s.lastDay = d; };
const labels = (s: GameState, id = s.scene!): string[] => choicesOf(s, id).map((x) => x.c.label);
const pick = (s: GameState, label: string, id = s.scene!): void => {
  const c = choicesOf(s, id).find((x) => x.c.label === label && x.ok);
  if (!c) throw new Error(`no choice "${label}" in ${id}: ${labels(s, id).join(' | ')}`);
  choose(s, id, c.i);
};
const goTo = (s: GameState, loc: string, scene: string): void => { s.where = { at: 'loc', loc }; s.node = scene; enterScene(s, scene); };
/** Light a hearth the way the relight choices do. */
const relight = (s: GameState, loc: string): void => {
  const h = RING.find((x) => x.loc === loc)!;
  apply(s, [{ t: 'flag', k: h.flag, v: true }, { t: 'var', k: 'hearths', d: 1 }]);
};
const litCount = (s: GameState): number => RING.filter((h) => s.flags[h.flag]).length;
/** Every ordinary topic with this person heard, as if talked through. */
const talkedOut = (s: GameState, id: string): void => {
  for (const c of NPC[id].topics) {
    const key = c.id ?? c.label;
    if (c.once) s.flags[`o:talk:${id}:${key}`] = true;
    s.heard[`talk:${id}|${key}`] = textHash(resolveText(s, c.text));
  }
};
const ready = (s: GameState, id: string, status: 'home' | 'met', bond = 30): void => {
  const n = npcOf(s, id); n.status = status; n.bond = bond;
  s.vars[`talks:${id}`] = 6;
  talkedOut(s, id);
};

describe('relit hearths burn down', () => {
  it('a relit fire lasts three days, then goes cold, and the count follows', () => {
    const s = fresh();
    at(s, 5, 10);
    relight(s, 'tower');
    expect(hearthDays(s, 'tower')).toBe(3);
    expect(s.vars['hearths']).toBe(1);
    for (const d of [6, 7]) { at(s, d, 6); hearthDawn(s); expect(s.flags['hearth_tower']).toBe(true); }
    at(s, 8, 6); hearthDawn(s);
    expect(s.flags['hearth_tower']).toBeUndefined();
    expect(s.vars['hearths']).toBe(0);
    expect(s.vars['hcold:tower']).toBe(1);
    relight(s, 'tower');
    expect(s.vars['hcold:tower']).toBeUndefined();
    expect(s.vars['hearths']).toBe(litCount(s));
  });

  it('the dawn of the world runs it', () => {
    const s = fresh();
    at(s, 5, 10);
    relight(s, 'weir');
    s.vars['hfire:weir'] = 6;
    at(s, 5, 23);
    advance(s, 8 * 60);
    expect(s.flags['hearth_weir']).toBeUndefined();
    expect(s.vars['hearths']).toBe(0);
  });

  it('a log a day keeps it in, up to five days of wood', () => {
    const s = fresh();
    at(s, 5, 10);
    relight(s, 'tower');
    goTo(s, 'tower', 'tower.hut');
    expect(s.feed.some((f) => f.s.includes('wood on it for a few days'))).toBe(true);
    add(s, 'birch_log', 5);
    pick(s, 'Put a log on the fire', 'tower.hut');
    expect(hearthDays(s, 'tower')).toBe(4);
    pick(s, 'Put a log on the fire', 'tower.hut');
    expect(hearthDays(s, 'tower')).toBe(5);
    expect(labels(s, 'tower.hut')).not.toContain('Put a log on the fire');
  });

  it('ember-moths show the night before it goes out', () => {
    const s = fresh();
    at(s, 5, 10);
    relight(s, 'cemetery');
    s.vars['hfire:cemetery'] = 6;
    goTo(s, 'cemetery', 'cemetery.lodge');
    expect(s.feed.some((f) => f.s.includes('red eyespots'))).toBe(true);
  });

  it('fills a clay pot with embers at a burning hearth', () => {
    const s = fresh();
    at(s, 5, 10);
    relight(s, 'tower');
    goTo(s, 'tower', 'tower.hut');
    expect(choicesOf(s, 'tower.hut').find((x) => x.c.label === 'Fill the clay pot with embers')?.ok).toBe(false);
    add(s, 'clay_pot', 1);
    pick(s, 'Fill the clay pot with embers', 'tower.hut');
    expect(count(s, 'ember_pot')).toBe(1);
    expect(count(s, 'clay_pot')).toBe(0);
    expect(labels(s, 'tower.hut')).not.toContain('Fill the clay pot with embers');
  });

  it('old saves get the full few days for fires lit before', () => {
    const s = fresh();
    at(s, 9, 10);
    s.flags['hearth_farm'] = true; s.vars['hearths'] = 1;
    const m = migrate(JSON.parse(JSON.stringify(s)))!;
    expect(m.vars['hfire:farm']).toBe(12);
  });
});

describe('asking someone to keep a hearth', () => {
  it('comes up only late: enough talks, trust, few topics left, and a lit hearth with no keeper', () => {
    const s = fresh();
    at(s, 9, 10);
    const n = npcOf(s, 'ilinca'); n.status = 'home'; n.bond = 30;
    s.vars['talks:ilinca'] = 6;
    const ask = 'Ask her to keep one of the hearth fires';
    relight(s, 'tower');
    expect(openTopics(s, 'ilinca')).toBeGreaterThan(1);
    expect(labels(s, talkId('ilinca'))).not.toContain(ask);
    talkedOut(s, 'ilinca');
    expect(openTopics(s, 'ilinca')).toBeLessThanOrEqual(1);
    expect(labels(s, talkId('ilinca'))).toContain(ask);
    s.vars['talks:ilinca'] = 3;
    expect(labels(s, talkId('ilinca'))).not.toContain(ask);
    s.vars['talks:ilinca'] = 6; n.bond = 5;
    expect(labels(s, talkId('ilinca'))).not.toContain(ask);
    n.bond = 30;
    delete s.flags['hearth_tower'];
    expect(labels(s, talkId('ilinca'))).not.toContain(ask);
  });

  it('an easygoing person goes, keeps the fire, and is found there', () => {
    const s = fresh();
    at(s, 9, 10);
    ready(s, 'ilinca', 'home');
    relight(s, 'tower');
    beginTalk(s, 'ilinca'); s.scene = talkId('ilinca');
    pick(s, 'Ask her to keep one of the hearth fires');
    expect(s.scene).toBe('keep.ilinca');
    pick(s, 'Ask her to keep the fire at the tower');
    expect(s.talk).toBeNull();
    expect(keptBy(s, 'ilinca')).toBe('tower');
    expect(keeperOf(s, 'tower')).toBe('ilinca');
    expect(npcOf(s, 'ilinca').status).toBe('keep');
    expect(isHere(s, 'ilinca')).toBe(false);
    expect(deriveCabin(s).people.some((p) => p.id === 'ilinca')).toBe(false);
    // she stays with her fire: no moving back in, no guest nights
    setNpc(s, 'ilinca', 'join');
    apply(s, [{ t: 'npc', id: 'ilinca', to: 'guest' }]);
    expect(npcOf(s, 'ilinca').status).toBe('keep');
    expect(s.vars['stay:ilinca']).toBeUndefined();
    // the fire does not burn down while she keeps it
    for (let d = 10; d <= 20; d++) { at(s, d, 6); hearthDawn(s); }
    expect(s.flags['hearth_tower']).toBe(true);
    // at the tower she is there, and greets you as its keeper
    goTo(s, 'tower', 'tower.approach');
    expect(isHere(s, 'ilinca')).toBe(true);
    expect(labels(s, 'tower.approach')).toContain('Speak with Ilinca');
    goTo(s, 'tower', 'tower.hut');
    expect(labels(s, 'tower.hut')).toContain('Speak with Ilinca');
    expect(labels(s, 'tower.hut')).not.toContain('Put a log on the fire');
    expect(s.feed.some((f) => f.s.includes('Ilinca sits by the fire'))).toBe(true);
    pick(s, 'Speak with Ilinca', 'tower.hut');
    expect(s.feed.some((f) => f.s.includes('You found me'))).toBe(true);
  });

  it('a keeper who dies leaves the fire a few days of wood', () => {
    const s = fresh();
    at(s, 9, 10);
    ready(s, 'petra', 'met');
    relight(s, 'weir');
    apply(s, [{ t: 'npc', id: 'petra', to: 'keep', loc: 'weir' }]);
    expect(keptBy(s, 'petra')).toBe('weir');
    at(s, 15, 10);
    setNpc(s, 'petra', 'die');
    expect(keeperOf(s, 'weir')).toBeNull();
    expect(hearthDays(s, 'weir')).toBe(3);
  });

  it('people with a hearth of their own keep only that one, and stay home', () => {
    const s = fresh();
    at(s, 9, 10);
    ready(s, 'anca', 'home');
    relight(s, 'tower');
    expect(labels(s, talkId('anca'))).not.toContain('Ask her to keep the fire at the farm');
    relight(s, 'farm');
    beginTalk(s, 'anca'); s.scene = talkId('anca');
    pick(s, 'Ask her to keep the fire at the farm');
    expect(labels(s)).toEqual(['Ask her to keep the fire at the farm', 'Say you will think about it']);
    pick(s, 'Ask her to keep the fire at the farm');
    expect(keptBy(s, 'anca')).toBe('farm');
    expect(npcOf(s, 'anca').status).toBe('met');
    goTo(s, 'farm', 'farm.yard');
    expect(isHere(s, 'anca')).toBe(true);
  });

  it('the stubborn need the right argument: a wrong one costs trust and closes it for two days', () => {
    const s = fresh();
    at(s, 30, 10);
    ready(s, 'simion', 'met', 30);
    relight(s, 'village');
    s.where = { at: 'loc', loc: 'village' };
    beginTalk(s, 'simion'); s.scene = talkId('simion');
    const ask = 'Ask him to keep the fire at the priest\'s house';
    pick(s, ask);
    expect(s.scene).toBe('simion.keep_argue');
    pick(s, 'Tell him it is a priest\'s duty');
    expect(npcOf(s, 'simion').bond).toBe(26);
    beginTalk(s, 'simion'); s.scene = talkId('simion');
    expect(labels(s)).not.toContain(ask);
    at(s, 32, 10);
    s.vars['hfire:village'] = 40;
    expect(labels(s)).toContain(ask);
    pick(s, ask);
    pick(s, 'Tell him whoever comes back will look for a lit window');
    expect(s.scene).toBe('keep.simion');
    pick(s, ask);
    expect(keptBy(s, 'simion')).toBe('village');
    expect(npcOf(s, 'simion').status).toBe('met');
  });

  it('the right argument without enough trust is a gentle no', () => {
    const s = fresh();
    at(s, 9, 10);
    ready(s, 'bogdan', 'met', 15);
    relight(s, 'tower');
    s.where = { at: 'loc', loc: 'blind' };
    beginTalk(s, 'bogdan'); s.scene = talkId('bogdan');
    pick(s, 'Ask him to keep one of the hearth fires');
    pick(s, 'Tell him the nine fires were never meant to go out');
    expect(npcOf(s, 'bogdan').bond).toBe(15);
    expect(keptBy(s, 'bogdan')).toBeNull();
  });
});
