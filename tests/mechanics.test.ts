// The engine's rules for conversations, guests, sleep and timing, and the items' verbs.
import { describe, expect, it } from 'vitest';
import { ENCOUNTER, ENCOUNTERS, LOCATIONS, NPC, NPCS, SCENES } from '../src/content/index';
import { ITEM } from '../src/content/items';
import { isGuest, test as cond } from '../src/engine/cond';
import { armed, flag, hour, leg, said, since, worn } from '../src/engine/dsl';
import { apply } from '../src/engine/fx';
import ONCE_V1 from '../src/engine/once-v1.json';
import { migrate, renameOnceFlags } from '../src/engine/save';
import { DAY, dayOf, hourOf, newGame } from '../src/engine/state';
import type { Choice, Encounter, GameState, NpcDef, Scene } from '../src/engine/types';
import * as game from '../src/game';
import { add, count } from '../src/systems/inv';
import { beginTalk, isHere, npcOf } from '../src/systems/npc';
import { choicesOf, choose, defenceFactor, trigger } from '../src/systems/scenes';
import { advance } from '../src/systems/world';
import * as travel from '../src/systems/travel';

const fresh = (seed = 7): GameState => { const s = newGame(seed, 'forgiving'); game.begin(s); s.flags['stoked'] = true; return s; };
const fed = (s: GameState): void => { for (const k of ['food', 'water', 'warmth', 'health', 'mind'] as const) s.stats[k] = 95; };
/** Set the clock to day d at hour h. */
const at = (s: GameState, d: number, h: number): void => { s.t = (d - 1) * DAY + Math.round(h * 60); s.lastDay = d; };
const labels = (s: GameState, id: string): string[] => choicesOf(s, id).map((x) => x.c.label);
const pick = (s: GameState, id: string, label: string): void => {
  const c = choicesOf(s, id).find((x) => x.c.label === label);
  if (!c) throw new Error(`no choice "${label}" in ${id}: ${labels(s, id).join(' | ')}`);
  choose(s, id, c.i);
};
const lastText = (s: GameState): string => s.feed[s.feed.length - 1]?.s ?? '';

// ------------------------------------------------------------- test content
const reg = (sc: Scene): void => { SCENES[sc.id] = sc; };
const regEnc = (e: Encounter): void => { ENCOUNTERS.push(e); ENCOUNTER[e.id] = e; reg(e); };
const npc: NpcDef = {
  id: 'tester', name: 'Ana Tester', short: 'Ana', role: 'test person', desc: 'A woman of forty in a grey coat.', traits: [], likes: [], jobs: ['rest'],
  greet: [
    { if: [{ t: 'var', k: 'talks:tester', op: '<=', v: 1 }], t: '"You are new," she says.' },
    { t: '"Back again," she says.' },
  ],
  bye: [
    { label: 'Ask if she wants to stay', if: [{ t: 'npc', id: 'tester', is: 'met' }, { t: 'not', c: flag('tester_asked') }], goto: 'tester.stay' },
    { label: 'Say goodbye', text: '"Go on, then."' },
  ],
  topics: [
    { label: 'Ask how she is', id: 'how', text: [{ if: [flag('snowing_test')], t: '"Cold," she says.' }, { t: '"Well enough," she says.' }] },
    { label: 'Ask about the village', id: 'village', if: [said('tester', 'how')], text: '"Empty," she says.' },
    { label: 'Ask her to mend your coat', repeat: true, time: 30, text: 'She mends the coat and shows you the stitches.', again: 'She mends it again.' },
    { label: 'Share a meal', daily: true, text: 'You eat together.' },
    { label: 'Ask her a hard question', id: 'hard', goto: 'tester.hard' },
  ],
  scenes: [
    { id: 'tester.hard', text: 'She looks at the door.', choices: [
      { label: 'Press her', id: 'pressed', text: '"No," she says, and stops talking.', goto: 'end' },
      { label: 'Let it go', text: 'You talk about the weather instead.' },
    ] },
    { id: 'tester.stay', text: '"Can I stay tonight?"', choices: [
      { label: 'Stay tonight', text: '"Thank you."', fx: [{ t: 'flag', k: 'tester_asked', v: true }, { t: 'npc', id: 'tester', to: 'guest' }] },
      { label: 'Live here', text: '"Then I will."', fx: [{ t: 'flag', k: 'tester_asked', v: true }, { t: 'npc', id: 'tester', to: 'join' }] },
      { label: 'Not now', text: '"All right."', fx: [{ t: 'flag', k: 'tester_asked', v: true }], goto: 'end' },
    ] },
  ],
};
NPCS.push(npc); NPC[npc.id] = npc; for (const sc of npc.scenes!) reg(sc);

reg({ id: 'test.room', text: 'A room.', choices: [
  { label: 'Look at the wall', text: 'A wall.' },
  { label: 'Pick up a stone', text: 'A stone.', fx: [{ t: 'give', id: 'stone', n: 1 }] },
  { label: 'Go on', id: 'go', once: true, text: 'You go on.' },
] });

// a night visit that always comes when it can, and one choice that sleeps on
const nightEnc: Encounter = {
  id: 'test.knock', trig: 'night', cat: 'cabin', beats: ['unease', 'suspense', 'danger', 'curiosity', 'comfort', 'relief', 'discovery'], w: 0, cd: 0,
  text: 'A knock.', choices: [
    { label: 'Ignore it and sleep', text: 'You turn over.', fx: [{ t: 'sleepOn', rate: 1 }] },
    { label: 'Sit up until light', text: 'You sit up.', fx: [{ t: 'waitUntil', h: 6 }] },
    { label: 'Open the door', outcomes: [
      { w: 1, text: 'It bites you.', fx: [{ t: 'stat', k: 'health', d: -10 }] },
      { w: 1, text: 'Nothing there.' },
    ] },
  ],
};
regEnc(nightEnc);
const dawnEnc: Encounter = { id: 'test.dawn', trig: 'dawn', cat: 'cabin', beats: ['curiosity', 'comfort', 'relief', 'unease', 'discovery', 'suspense', 'danger'], w: 0, cd: 0,
  text: [{ if: [flag('woke')], t: 'You wake to birds.' }, { t: 'Birds outside.' }], choices: [{ label: 'Get up', text: 'You get up.' }] };
regEnc(dawnEnc);
const roadEnc: Encounter = { id: 'test.road', trig: 'travel', cat: 'wild', beats: ['curiosity'], w: 0, cd: 0, text: 'On the road, a fox.', choices: [{ label: 'Walk on', text: 'It goes.' }] };
regEnc(roadEnc);

/** Only the test encounters can be picked while this runs. */
function only<T>(ids: string[], fn: () => T): T {
  const ws = new Map(ENCOUNTERS.map((e) => [e, e.w]));
  for (const e of ENCOUNTERS) e.w = ids.includes(e.id) ? 1000 : 0;
  try { return fn(); } finally { for (const [e, w] of ws) e.w = w; }
}

// ---------------------------------------------------------------- the rules
describe('no answer twice', () => {
  it('a talk topic goes once its answer is heard, and comes back when the answer would change', () => {
    const s = fresh();
    beginTalk(s, 'tester'); s.scene = 'talk:tester';
    expect(labels(s, 'talk:tester')).toContain('Ask how she is');
    pick(s, 'talk:tester', 'Ask how she is');
    expect(lastText(s)).toBe('"Well enough," she says.');
    expect(labels(s, 'talk:tester')).not.toContain('Ask how she is');
    s.flags['snowing_test'] = true;
    expect(labels(s, 'talk:tester')).toContain('Ask how she is');
    pick(s, 'talk:tester', 'Ask how she is');
    expect(lastText(s)).toBe('"Cold," she says.');
    expect(labels(s, 'talk:tester')).not.toContain('Ask how she is');
  });
  it('in other scenes only choices that change nothing are hidden', () => {
    const s = fresh();
    s.scene = 'test.room';
    pick(s, 'test.room', 'Look at the wall');
    pick(s, 'test.room', 'Pick up a stone');
    expect(labels(s, 'test.room')).toEqual(['Pick up a stone', 'Go on']);
  });
  it('repeat choices stay, with their second text; daily choices come back at dawn', () => {
    const s = fresh(); fed(s);
    beginTalk(s, 'tester'); s.scene = 'talk:tester';
    pick(s, 'talk:tester', 'Ask her to mend your coat');
    expect(lastText(s)).toBe('She mends the coat and shows you the stitches.');
    pick(s, 'talk:tester', 'Ask her to mend your coat');
    expect(lastText(s)).toBe('She mends it again.');
    expect(labels(s, 'talk:tester')).toContain('Ask her to mend your coat');
    pick(s, 'talk:tester', 'Share a meal');
    expect(labels(s, 'talk:tester')).not.toContain('Share a meal');
    advance(s, DAY);
    expect(labels(s, 'talk:tester')).toContain('Share a meal');
  });
  it('once choices are remembered by id or label, not by their place in the list', () => {
    const s = fresh();
    s.scene = 'test.room';
    pick(s, 'test.room', 'Go on');
    expect(s.flags['o:test.room:go']).toBe(true);
    expect(labels(s, 'test.room')).not.toContain('Go on');
  });
});

describe('conversations', () => {
  it('open with a greeting chosen by state', () => {
    const s = fresh();
    beginTalk(s, 'tester');
    expect(lastText(s)).toBe('"You are new," she says.');
    s.talk = null;
    beginTalk(s, 'tester');
    expect(lastText(s)).toBe('"Back again," she says.');
    expect(s.vars['talks:tester']).toBe(2);
    expect(cond(s, since('talked:tester', '==', 0))).toBe(true);
  });
  it('layers open through what has been said', () => {
    const s = fresh();
    beginTalk(s, 'tester'); s.scene = 'talk:tester';
    expect(labels(s, 'talk:tester')).not.toContain('Ask about the village');
    pick(s, 'talk:tester', 'Ask how she is');
    expect(s.flags['said:tester:how']).toBe(true);
    expect(labels(s, 'talk:tester')).toContain('Ask about the village');
  });
  it('a choice in a person\'s own scene counts as said, and "end" there closes the talk', () => {
    const s = fresh();
    beginTalk(s, 'tester'); s.scene = 'talk:tester';
    pick(s, 'talk:tester', 'Ask her a hard question');
    expect(s.scene).toBe('tester.hard');
    pick(s, 'tester.hard', 'Press her');
    expect(s.flags['said:tester:pressed']).toBe(true);
    expect(s.talk).toBeNull();
    expect(s.scene).toBeNull();
  });
  it('the way out of a talk can lead into a question first', () => {
    const s = fresh();
    beginTalk(s, 'tester'); s.scene = 'talk:tester';
    expect(labels(s, 'talk:tester')).toContain('Ask if she wants to stay');
    expect(labels(s, 'talk:tester')).not.toContain('Say goodbye');
    pick(s, 'talk:tester', 'Ask if she wants to stay');
    expect(s.scene).toBe('tester.stay');
    pick(s, 'tester.stay', 'Not now');
    expect(s.talk).toBeNull();
    beginTalk(s, 'tester'); s.scene = 'talk:tester';
    expect(labels(s, 'talk:tester')).toContain('Say goodbye');
    pick(s, 'talk:tester', 'Say goodbye');
    expect(lastText(s)).toBe('"Go on, then."');
    expect(s.talk).toBeNull();
  });
});

describe('guests', () => {
  it('stay the night without moving in, eat from the stores, and go when the stay ends', () => {
    const s = fresh(); fed(s);
    at(s, 3, 19);
    beginTalk(s, 'tester'); s.scene = 'talk:tester';
    pick(s, 'talk:tester', 'Ask if she wants to stay');
    pick(s, 'tester.stay', 'Stay tonight');
    expect(npcOf(s, 'tester').status).toBe('met');
    expect(isGuest(s, 'tester')).toBe(true);
    s.talk = null; s.scene = null;
    expect(isHere(s, 'tester')).toBe(true);
    s.stash.push({ id: 'bread', n: 3 }, { id: 'clean_water', n: 3 });
    advance(s, 12 * 60); // through the dawn of day 4
    expect(count(s, 'bread') + count(s, 'clean_water')).toBeLessThan(6);
    expect(isGuest(s, 'tester')).toBe(true); // the morning after: still here to be asked
    advance(s, DAY);
    expect(isGuest(s, 'tester')).toBe(false);
    expect(isHere(s, 'tester')).toBe(false);
  });
  it('moving in ends the stay and makes them a resident', () => {
    const s = fresh();
    apply(s, [{ t: 'npc', id: 'tester', to: 'meet' }, { t: 'npc', id: 'tester', to: 'guest', days: 3 }]);
    expect(s.vars['stay:tester']).toBe(dayOf(s) + 3);
    apply(s, [{ t: 'npc', id: 'tester', to: 'join' }]);
    expect(npcOf(s, 'tester').status).toBe('home');
    expect(s.vars['stay:tester']).toBeUndefined();
  });
});

describe('sleep and the hours of the night', () => {
  it('an evening nap is never broken by a night visit', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = fresh(seed); fed(s);
      at(s, 3, 19);
      only(['test.knock'], () => game.sleep(s, 230));
      expect(s.scene).toBeNull();
      expect(hourOf(s)).toBeCloseTo(22 + 50 / 60, 5);
    }
  });
  it('a night visit wakes you between 23:00 and 05:00, with the waking flag set while it lasts', () => {
    let woken = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = fresh(seed); fed(s);
      at(s, 3, 21);
      only(['test.knock'], () => game.sleep(s, 540));
      if (s.scene !== 'test.knock') continue;
      woken++;
      const h = hourOf(s);
      expect(h >= 23 || h < 5).toBe(true);
      expect(s.flags['woke']).toBe(true);
      expect(s.sleepDebt).toBeGreaterThan(0);
      pick(s, 'test.knock', 'Open the door');
      expect(s.flags['woke']).toBeUndefined();
    }
    expect(woken).toBeGreaterThan(10);
  });
  it('sleeping on sleeps out the night and wakes you at the planned hour', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = fresh(seed); fed(s);
      at(s, 3, 21);
      s.stats.rest = 30;
      only(['test.knock'], () => game.sleep(s, 540));
      if (s.scene !== 'test.knock') continue;
      only([], () => pick(s, 'test.knock', 'Ignore it and sleep'));
      expect(hourOf(s)).toBeCloseTo(6, 5);
      expect(s.sleepDebt).toBe(0);
      expect(s.stats.rest).toBeGreaterThan(60);
      expect(s.vars['wake_line']).toBeDefined(); // the waking line was given
      return;
    }
    throw new Error('no seed woke');
  });
  it('sitting up until light passes the time awake, and the bed is no longer waiting', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = fresh(seed); fed(s);
      at(s, 3, 21);
      only(['test.knock'], () => game.sleep(s, 540));
      if (s.scene !== 'test.knock') continue;
      pick(s, 'test.knock', 'Sit up until light');
      expect(hourOf(s)).toBe(6);
      expect(s.sleepDebt).toBe(0);
      return;
    }
    throw new Error('no seed woke');
  });
  it('dawn events come on waking, and to someone already up only when written for it', () => {
    // a dawn event comes on three mornings in four: find a seed where it does
    let s = fresh(1);
    for (let seed = 1; seed <= 30; seed++) {
      s = fresh(seed); fed(s);
      at(s, 3, 22);
      s.vars['night_woken_at'] = s.t; // no night visit this time
      only(['test.dawn'], () => game.sleep(s, 540));
      if (s.scene) break;
    }
    expect(s.scene).toBe('test.dawn');
    expect(s.flags['woke']).toBe(true);
    expect(s.feed.some((f) => f.s === 'You wake to birds.')).toBe(true);
    pick(s, 'test.dawn', 'Get up');
    expect(s.flags['woke']).toBeUndefined();

    const up = fresh(3); fed(up);
    at(up, 3, 23); advance(up, 7 * 60 + 20); // sat up all night: 06:20 on day 4
    only(['test.dawn'], () => game.afterCabin(up, 60));
    expect(up.scene).toBeNull();
    const up2 = fresh(3); fed(up2);
    at(up2, 3, 23); advance(up2, 7 * 60 + 20);
    dawnEnc.awake = true;
    try { only(['test.dawn'], () => { for (let i = 0; i < 5 && !up2.scene; i++) { delete up2.vars['dawn_evt']; game.afterCabin(up2, 60); } }); } finally { delete dawnEnc.awake; }
    expect(up2.scene).toBe('test.dawn');
    expect(lastText(up2)).toBe('Birds outside.');
  });
  it('night visits come to someone sitting up only after 23:00', () => {
    const s = fresh(4); fed(s);
    at(s, 3, 21);
    s.director.lastEvent = -9999;
    only(['test.knock'], () => game.afterCabin(s, 600));
    expect(s.scene).toBeNull();
    at(s, 3, 23.5);
    only(['test.knock'], () => { for (let i = 0; i < 20 && !s.scene; i++) { s.director.lastEvent = -9999; s.director.quietUntil = 0; game.afterCabin(s, 600); } });
    expect(s.scene).toBe('test.knock');
  });
});

describe('follow-ups wait for their own moment', () => {
  it('a road follow-up does not play at the cabin, plays on the road, and is dropped if it never fits', () => {
    const s = fresh(); fed(s);
    apply(s, [{ t: 'schedule', id: 'test.road', days: 1 }]);
    advance(s, DAY);
    expect(trigger(s, 'cabin', undefined, true)).toBe(false);
    expect(trigger(s, 'travel', ['forest'], true)).toBe(true);
    expect(s.scene).toBe('test.road');
    s.scene = null;
    apply(s, [{ t: 'schedule', id: 'test.road', days: 0 }]);
    at(s, dayOf(s) + 7, 12); // a week on, never once on the road
    expect(trigger(s, 'cabin', undefined, true)).toBe(false);
    expect(s.sched.some((x) => x.id === 'test.road')).toBe(false);
  });
});

describe('conditions', () => {
  it('hour wraps past midnight; leg knows the way home; armed and worn read your things', () => {
    const s = fresh();
    at(s, 2, 23.5);
    expect(cond(s, hour(23, 5))).toBe(true);
    at(s, 3, 2);
    expect(cond(s, hour(23, 5))).toBe(true);
    expect(cond(s, hour(5, 23))).toBe(false);
    s.where = { at: 'travel', to: 'village', route: 'cart_road', leg: 1, legs: 3, back: true };
    expect(cond(s, leg('home'))).toBe(true);
    expect(cond(s, leg('out'))).toBe(false);
    expect(cond(s, leg('any', 'halt'))).toBe(false);
    s.where = { at: 'cabin' };
    const weapon = Object.values(ITEM).find((d) => (d.weapon ?? 0) >= 2)!;
    expect(cond(s, armed(weapon.weapon))).toBe(false);
    add(s, weapon.id, 1, { quiet: true });
    expect(cond(s, armed(weapon.weapon))).toBe(true);
    const blade = s.pack.concat(s.stash).find((x) => ITEM[x.id]?.tags?.includes('blade') && x.c !== undefined);
    if (blade) {
      blade.c = 100;
      expect(cond(s, worn('blade'))).toBe(false);
      for (const x of s.pack.concat(s.stash)) if (ITEM[x.id]?.tags?.includes('blade') && x.c !== undefined) x.c = 40;
      expect(cond(s, worn('blade'))).toBe(true);
    }
  });
  it('a well-defended cabin cuts the odds of harm in a night visit', () => {
    const s = fresh();
    expect(defenceFactor(s)).toBeGreaterThan(1); // rags in the window keep nothing out
    s.cabin.window = 'glazed';
    expect(defenceFactor(s)).toBe(1);
    s.cabin.barred = true; s.cabin.ashLine = true; s.cabin.windowLamp = true;
    expect(defenceFactor(s)).toBeLessThan(1);
    expect(defenceFactor(s)).toBeGreaterThanOrEqual(0.4);
    const harm = (defended: boolean): number => {
      let n = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const x = fresh(seed); fed(x); at(x, 3, 1);
        if (defended) for (let k = 0; k < 6; k++) x.cabin.upgrades.push(...['door_bar', 'shutters', 'thorn_fence', 'window_bars', 'tripwire', 'spy_hole'].slice(k, k + 1));
        x.cabin.barred = defended; x.cabin.ashLine = defended; x.cabin.windowLamp = defended;
        x.scene = 'test.knock';
        pick(x, 'test.knock', 'Open the door');
        if (x.feed.some((f) => f.s === 'It bites you.')) n++;
      }
      return n;
    };
    expect(harm(true)).toBeLessThan(harm(false) * 0.85);
  });
});

describe('items are taken the right way', () => {
  it('cigarettes are smoked and need a light; milk is drunk', () => {
    const s = fresh();
    expect(game.verbOf('cigarettes')).toBe('smoke');
    expect(game.verbOf('milk')).toBe('drink');
    expect(game.verbOf('bread')).toBe('eat');
    s.fire.heat = 0; s.fire.fuel = [];
    s.pack = s.pack.filter((x) => !['matches', 'lighter', 'firesteel'].includes(x.id));
    s.stash = s.stash.filter((x) => !['matches', 'lighter', 'firesteel'].includes(x.id));
    add(s, 'cigarettes', 2, { quiet: true });
    game.eat(s, 'cigarettes');
    expect(count(s, 'cigarettes')).toBe(2);
    expect(lastText(s)).toMatch(/nothing to light/);
    add(s, 'matches', 1, { quiet: true });
    game.eat(s, 'cigarettes');
    expect(count(s, 'cigarettes')).toBe(1);
    expect(count(s, 'matches')).toBe(0);
    expect(lastText(s)).toBe('You light a cigarette with a match and smoke it.');
    add(s, 'milk', 1, { quiet: true });
    game.eat(s, 'milk');
    expect(lastText(s)).toBe('You drink a cup of goat milk.');
  });
});

describe('old saves', () => {
  it('keep their used once-choices under the new keys', () => {
    const v1 = ONCE_V1 as Record<string, Record<string, string>>;
    const [i, label] = Object.entries(v1['hub'])[0];
    const flags = renameOnceFlags({ [`o:hub:${i}`]: true, other: true });
    expect(flags).toEqual({ [`o:hub:${label}`]: true, other: true });
    const raw = JSON.parse(JSON.stringify(fresh())) as Record<string, any>;
    raw.v = 1; delete raw.heard; raw.flags[`o:hub:${i}`] = true;
    const m = migrate(raw)!;
    expect(m.v).toBe(2);
    expect(m.heard).toEqual({});
    expect(m.flags[`o:hub:${label}`]).toBe(true);
    expect(m.flags[`o:hub:${i}`]).toBeUndefined();
  });
});

export type { Choice };

describe('water, boiling and recovery', () => {
  it('boiling needs a vessel and a steady fire, and hot water cools after an hour', () => {
    const s = fresh(); s.flags['found_stream'] = true; fed(s);
    s.fire.heat = 95; s.stash.length = 0; s.pack.length = 0;
    expect(game.vesselCap(s)).toBe(0);
    game.fetchWater(s, 'stream');
    expect(count(s, 'dirty_water')).toBe(0);
    add(s, 'cup'); add(s, 'tin_can');
    expect(game.vesselCap(s)).toBe(2);
    game.fetchWater(s, 'stream');
    expect(count(s, 'dirty_water')).toBe(2);
    game.craft(s, 'boil_water', 2);
    expect(count(s, 'hot_water')).toBe(2);
    fed(s); advance(s, 150);
    expect(count(s, 'hot_water')).toBe(0);
    expect(count(s, 'clean_water')).toBe(2);
  });
  it('rain water is safe and the body mends when nothing drains it', () => {
    expect(ITEM['rain_water'].food?.risk).toBeUndefined();
    const s = fresh(); fed(s); s.stats.health = 50; s.ailments.length = 0;
    advance(s, 60);
    expect(s.stats.health).toBeGreaterThan(50.9);
  });
});

describe('travel between places', () => {
  const walk = (s: GameState): void => {
    for (let i = 0; i < 40 && s.where.at === 'travel'; i++) { s.scene = null; s.talk = null; travel.walkOn(s); }
  };
  const fedUp = (s: GameState): void => { s.stats.food = 100; s.stats.water = 100; s.stats.health = 100; s.stats.rest = 100; s.stats.warmth = 100; };
  it('sets out from one place straight across to another', () => {
    const [a, b] = [LOCATIONS[0], LOCATIONS[1]];
    const s = fresh(); fedUp(s);
    travel.depart(s, a.id, a.routes[0].id); walk(s);
    expect(s.where).toEqual({ at: 'loc', loc: a.id });
    const via = a.routes[0].min + b.routes[0].min;
    const min = travel.crossMinutes(a.id, b.id, b.routes[0]);
    expect(min).toBeGreaterThanOrEqual(20);
    expect(min).toBeLessThanOrEqual(via);
    s.scene = s.node; fedUp(s);
    travel.depart(s, b.id, b.routes[0].id);
    expect(s.where).toMatchObject({ at: 'travel', to: b.id, from: a.id, min });
    walk(s);
    expect(s.where).toEqual({ at: 'loc', loc: b.id });
  });
  it('turning back on a cross walk goes back to where it started', () => {
    const [a, b] = [LOCATIONS[0], LOCATIONS[1]];
    const s = fresh(); fedUp(s);
    s.where = { at: 'loc', loc: a.id };
    travel.depart(s, b.id, b.routes[0].id);
    travel.turnBack(s);
    expect(s.where).toEqual({ at: 'loc', loc: a.id });
    s.where = { at: 'loc', loc: a.id };
    travel.depart(s, b.id, b.routes[0].id);
    const w = s.where as GameState['where'];
    if (w.at === 'travel') w.legs = 3;
    s.scene = null; travel.walkOn(s); s.scene = null;
    travel.turnBack(s);
    walk(s);
    expect(s.where).toEqual({ at: 'loc', loc: a.id });
  });
});

describe('body condition', () => {
  it('low needs wear health down gradually, thirst hardest', async () => {
    const { wear } = await import('../src/systems/world');
    expect(wear('water', 60)).toBe(0);
    expect(wear('water', 20)).toBeGreaterThan(0);
    expect(wear('water', 0)).toBeGreaterThan(wear('water', 15));
    for (const k of ['warmth', 'food', 'rest'] as const) {
      expect(wear('water', 10)).toBeGreaterThan(wear(k, 10));
      expect(wear('water', 0)).toBeGreaterThan(wear(k, 0));
    }
  });
});

describe('sun on the walk', () => {
  const walk = (weather: GameState['weather'], h: number): number => {
    const s = fresh(); fed(s); s.stats.mind = 60; at(s, 2, h);
    s.weather = weather; s.weatherUntil = s.t + 600;
    s.where = { at: 'travel', to: LOCATIONS[0].id, route: LOCATIONS[0].routes[0].id, leg: 0, legs: 3, back: false };
    advance(s, 60, 'travel');
    return s.stats.mind;
  };
  it('a clear sky in daylight lifts the mind a little while walking', () => {
    expect(walk('clear', 10) - walk('overcast', 10)).toBeGreaterThan(1);
    expect(walk('clear', 10) - walk('overcast', 10)).toBeLessThan(2);
  });
  it('a mild day counts as much as a clear one', () => {
    expect(walk('mild', 14)).toBeCloseTo(walk('clear', 14), 5);
  });
  it('not before the sun is up', () => {
    expect(walk('clear', 5)).toBeCloseTo(walk('overcast', 5), 5);
  });
});
