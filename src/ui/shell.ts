// The page: scene canvas, header, narrative feed and the contextual action panel.
import { AILMENT } from '../content/ailments';
import { LOCATION, NPC } from '../content/index';
import { ITEM } from '../content/items';
import { apply } from '../engine/fx';
import { clockText, dayOf, feed, hasFeature, phaseOf, seasonOf } from '../engine/state';
import type { GameState, StatKey } from '../engine/types';
import * as game from '../game';
import { count, countTag, reach } from '../systems/inv';
import { nameOf, shortOf } from '../systems/npc';
import { choicesOf, choose, closeTalk, talkId } from '../systems/scenes';
import { beginReturn, restOnRoad, turnBack, walkOn } from '../systems/travel';
import { isSnowing } from '../systems/world';
import { $, G, act, h, onRender, render, stir, type SheetId } from './core';

export function buildShell(root: HTMLElement): void {
  root.replaceChildren(
    h('div', { id: 'top' }, h('div', { id: 'when' }), h('div', { id: 'nav' })),
    h('div', { id: 'upper' },
      h('div', { id: 'left' },
        h('div', { id: 'stage' }, h('canvas', { id: 'scene' })),
        h('div', { id: 'place' }),
        h('div', { id: 'status' }),
      ),
      h('div', { id: 'feed', 'aria-live': 'polite' }),
    ),
    h('div', { id: 'side' }),
  );
  document.body.append(
    h('div', { id: 'sheet' }, h('header', null, h('h2'), h('button', { class: 'x', onclick: () => openSheet(null) }, 'close')), h('div', { class: 'body' })),
    h('div', { id: 'toast' }),
    h('div', { id: 'modal' }),
    h('div', { id: 'dev' }),
  );
  onRender(renderTop);
  onRender(renderFeed);
  onRender(renderStatus);
  onRender(renderSide);
}

export function openSheet(id: SheetId | null): void {
  const s = G.s;
  if (G.sheet === 'trade' && id !== 'trade' && s) s.trade = null;
  G.sheet = G.sheet === id ? null : id;
  if (id) G.fresh.delete(id);
  render();
}

// --------------------------------------------------------------------- header
const WX: Record<string, string> = {
  clear: 'clear', overcast: 'overcast', drizzle: 'drizzle', rain: 'rain', downpour: 'hard rain', storm: 'thunder', mist: 'ground mist', fog: 'fog',
  wind: 'wind', gale: 'gale', frost: 'frost', snow: 'snow', blizzard: 'blizzard', mild: 'mild', still: 'the still',
};
const SEASON: Record<string, string> = { autumn: 'late autumn', firstsnow: 'first snow', winter: 'winter', thaw: 'thaw' };
const NAV: [SheetId, string, (s: GameState) => boolean][] = [
  ['pack', 'Pack', (s) => hasFeature(s, 'inventory')],
  ['make', 'Make', (s) => hasFeature(s, 'craft') || hasFeature(s, 'cook')],
  ['cabin', 'Cabin', (s) => hasFeature(s, 'cabin') && s.where.at === 'cabin'],
  ['map', 'Map', (s) => hasFeature(s, 'map')],
  ['journal', 'Journal', (s) => hasFeature(s, 'journal')],
  ['people', 'People', (s) => hasFeature(s, 'people')],
  ['menu', 'Menu', () => true],
];

export function placeName(s: GameState): string {
  if (s.where.at === 'cabin') return s.flags['stoked'] ? 'the cabin' : '';
  if (s.where.at === 'travel') return s.where.back ? 'the way home' : `on the way to ${LOCATION[s.where.to]?.name ?? 'somewhere'}`;
  return LOCATION[s.where.loc]?.name ?? '';
}

function renderTop(): void {
  const s = G.s;
  const bits: (Node | string)[] = [];
  if (hasFeature(s, 'time')) bits.push(`day ${dayOf(s)} · `, h('b', null, clockText(s)), ` · ${phaseOf(s)}`);
  else if (s.flags['stoked']) bits.push(phaseOf(s));
  if (hasFeature(s, 'weather')) bits.push(` · ${WX[s.weather]} · ${SEASON[seasonOf(s)]}`);
  $('when').replaceChildren(...bits);
  $('nav').replaceChildren(...NAV.filter(([, , ok]) => ok(s)).map(([id, label]) =>
    h('button', { class: (G.sheet === id ? 'on ' : '') + (G.fresh.has(id) ? 'new' : ''), onclick: () => openSheet(id) }, label)));
  $('place').textContent = placeName(s);
}

// ----------------------------------------------------------------------- feed
const drawn = new WeakSet<object>();
let batch = 0;
function renderFeed(): void {
  const s = G.s;
  const box = $('feed');
  const fresh = s.feed.filter((e) => !drawn.has(e));
  if (!fresh.length) return;
  const rebuild = fresh.length === s.feed.length;
  if (rebuild) box.replaceChildren();
  batch++;
  fresh.forEach((e, i) => {
    drawn.add(e);
    const p = h('p', { class: e.k || null, 'data-b': batch }, e.s);
    if (rebuild && s.feed.length > 4 && i < s.feed.length - 4) p.classList.add('old');
    else p.style.animationDelay = `${Math.min(i, 8) * 140}ms`;
    box.append(p);
  });
  for (const p of Array.from(box.children) as HTMLElement[]) if (Number(p.dataset.b) < batch - 2) p.classList.add('old');
  while (box.children.length > 90) box.firstChild!.remove();
  requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
}

// --------------------------------------------------------------------- status
const WORDS: Record<StatKey, string[]> = {
  food: ['starving', 'famished', 'hungry', 'peckish', 'fed', 'full'],
  water: ['parched', 'very thirsty', 'thirsty', 'dry', 'fine', 'quenched'],
  warmth: ['freezing', 'numb', 'cold', 'chilled', 'warm', 'glowing'],
  rest: ['collapsing', 'exhausted', 'worn', 'tired', 'rested', 'fresh'],
  mind: ['coming apart', 'frayed', 'shaken', 'uneasy', 'steady', 'calm'],
  health: ['dying', 'failing', 'hurt', 'sore', 'sound', 'hale'],
};
const LABEL: Record<StatKey, string> = { food: 'hunger', water: 'thirst', warmth: 'warmth', rest: 'rest', mind: 'mind', health: 'body' };
export const statWord = (k: StatKey, v: number): string => WORDS[k][v <= 8 ? 0 : v < 22 ? 1 : v < 40 ? 2 : v < 58 ? 3 : v < 85 ? 4 : 5];

function statEl(label: string, word: string, v: number, cls = ''): HTMLElement {
  const b = h('b'); b.style.width = `${Math.max(0, Math.min(100, v))}%`;
  return h('div', { class: `stat ${cls} ${v < (label === 'fire' ? 13 : 25) ? 'low' : ''}` }, h('span', null, label, h('em', null, word)), h('i', null, b));
}

function renderStatus(): void {
  const s = G.s;
  const box = $('status');
  box.replaceChildren();
  if (!s.flags['stoked']) return;
  if (s.where.at === 'cabin') box.append(statEl('fire', game.fireWord(s), s.fire.heat, s.fire.heat >= 13 ? 'fire' : ''));
  const show: [StatKey, boolean][] = [
    ['warmth', hasFeature(s, 'warmth')], ['food', hasFeature(s, 'hunger')], ['water', hasFeature(s, 'thirst')],
    ['rest', hasFeature(s, 'sleep') || hasFeature(s, 'rest')], ['mind', hasFeature(s, 'mind')],
    ['health', hasFeature(s, 'health') || s.stats.health < 60],
  ];
  for (const [k, ok] of show) if (ok) box.append(statEl(LABEL[k], statWord(k, s.stats[k]), s.stats[k]));
  if (s.ailments.length) box.append(h('div', { id: 'ail' }, s.ailments.map((a) => (AILMENT[a.id]?.name ?? a.id) + (a.treated ? ' (treated)' : '')).join(' · ')));
}

// -------------------------------------------------------------------- actions
interface Btn { label: string; fn: () => void; ok?: boolean; hint?: string; time?: number; risk?: string; tip?: string; step?: number }
const mins = (m?: number): string => (!m ? '' : m >= 60 ? `${Math.round(m / 6) / 10} h` : `${m} min`);
const btn = (b: Btn): HTMLElement =>
  h('button', { class: 'act', disabled: b.ok === false, onclick: () => { if (b.step) stir(b.step); b.fn(); }, title: b.tip },
    h('span', null, b.label),
    b.time && G.settings.hints ? h('small', { class: 't' }, mins(b.time)) : null,
    b.risk ? h('span', { class: `risk ${b.risk}` }, b.risk) : null,
    b.hint && b.ok === false ? h('small', { class: 'why' }, b.hint) : null);
type Opt = Btn | null | false;
/** One titled category: optional small chips (fuel, food) above its ordinary rows. */
const group = (title: string, rows: Opt[], chips: Opt[] = [], sub = ''): HTMLElement | null => {
  const list = rows.filter(Boolean) as Btn[], small = chips.filter(Boolean) as Btn[];
  if (!list.length && !small.length) return null;
  return h('div', { class: 'group' },
    title ? h('h4', null, title, sub ? h('i', null, sub) : null) : null,
    small.length ? h('div', { class: 'inline' }, ...small.map(btn)) : null,
    list.length ? h('div', { class: 'rows' }, ...list.map(btn)) : null);
};

function sceneGroup(s: GameState, id: string, title: string): HTMLElement | null {
  const rows = choicesOf(s, id);
  const btns: Btn[] = rows.map(({ i, c, ok }) => ({
    label: c.label, ok, risk: c.risk,
    hint: !ok ? c.hint ?? 'Not now.' : undefined, time: c.time,
    fn: () => act(() => choose(s, id, i)),
    step: id === 'hub' ? 0.3 : 0,
  }));
  if (id !== 'hub' && !btns.some((b) => b.ok !== false)) {
    btns.push({
      label: s.where.at === 'loc' ? 'Turn for home' : 'Go on',
      fn: () => act(() => {
        if (s.talk) closeTalk(s);
        else if (s.where.at === 'loc') { s.scene = null; beginReturn(s); }
        else s.scene = null;
      }),
    });
  }
  return group(title, btns);
}

function startTalk(s: GameState, id: string): void {
  s.talk = id; s.scene = talkId(id);
  feed(s, nameOf(s, id), 'h');
}

/** Things done by getting up and crossing the room: the boards may creak underfoot. */
const walking = (opts: Opt[], chance = 0.45): Opt[] => opts.map((b) => b && { ...b, step: chance });

function cabinGroups(s: GameState): (HTMLElement | null)[] {
  if (!s.flags['stoked']) {
    const tinder = reach(s).find((x) => ITEM[x.id]?.fuel?.tinder) ?? game.fuelsHere(s)[0];
    return [group('', [{ label: 'Feed the coals', ok: !!tinder, fn: () => act(() => tinder && game.stoke(s, tinder.id)) }])];
  }
  const out: (HTMLElement | null)[] = [];
  out.push(sceneGroup(s, 'hub', 'here'));

  // fire
  const fuels = new Map<string, number>();
  for (const st of game.fuelsHere(s)) fuels.set(st.id, (fuels.get(st.id) ?? 0) + st.n);
  const fi = s.fire;
  out.push(group('the fire', walking([
    fi.heat >= 13 && hasFeature(s, 'sleep') && { label: fi.banked ? 'Rake the fire open' : 'Cover the fire with ash for the night', fn: () => act(() => game.bank(s)) },
    fi.ash >= 1 && hasFeature(s, 'room') && { label: 'Rake out and sift the ash', time: 10, fn: () => act(() => game.siftAsh(s)) },
    countTag(s, 'brush') > 0 && fi.soot > 35 && { label: 'Sweep the chimney', time: 40, fn: () => act(() => game.sweepFlue(s)) },
  ]), walking([...fuels].map(([id, n]) => ({ label: `${ITEM[id].name.toLowerCase()} ×${n}`, tip: ITEM[id].desc, fn: () => act(() => game.stoke(s, id)) })), 0.3),
  `${game.fireWord(s)}${fi.fuel.length ? ` · ${fi.fuel.length} burning` : ''}`));

  // body
  if (hasFeature(s, 'hunger') || hasFeature(s, 'thirst')) {
    const foods = new Map<string, number>();
    for (const st of reach(s)) if (ITEM[st.id]?.food) foods.set(st.id, (foods.get(st.id) ?? 0) + st.n);
    out.push(group('eat and drink', [], [...foods].slice(0, 10).map(([id, n]) => ({ label: `${ITEM[id].name.toLowerCase()} ×${n}`, tip: ITEM[id].desc, fn: () => act(() => game.eat(s, id)) }))));
  }
  out.push(group('yourself', walking([
    hasFeature(s, 'sleep') && { label: s.sleepDebt > 0 ? 'Go back to bed' : 'Sleep', fn: () => act(() => game.sleep(s)) },
    hasFeature(s, 'room') && { label: 'Sit a while', time: 60, fn: () => act(() => game.wait(s, 60)) },
    count(s, 'windup_radio') > 0 && { label: 'Wind the radio and listen', time: 10, fn: () => act(() => game.windRadio(s)) },
  ])));

  // outside
  if (hasFeature(s, 'outside')) {
    const cold = seasonOf(s) === 'firstsnow' || seasonOf(s) === 'winter' || isSnowing(s.weather);
    out.push(group('outside', walking([
      { label: countTag(s, 'chop') > 0 ? 'Cut and gather wood' : 'Gather fallen wood', time: 60, fn: () => act(() => game.gatherWood(s, 1)) },
      dayOf(s) >= 2 && { label: 'Gather wood through the morning', time: 180, fn: () => act(() => game.gatherWood(s, 3)) },
      dayOf(s) >= 2 && { label: 'Forage among the trees', time: 60, fn: () => act(() => game.forage(s)) },
      !!s.flags['found_stream'] && { label: 'Fetch water from the stream', time: 25, fn: () => act(() => game.fetchWater(s, 'stream')) },
      hasFeature(s, 'well') && { label: 'Draw water from the well', time: 8, fn: () => act(() => game.fetchWater(s, 'well')) },
      cold && hasFeature(s, 'thirst') && { label: 'Bring in snow to melt', time: 10, fn: () => act(() => game.fetchWater(s, 'snow')) },
      hasFeature(s, 'map') && { label: 'Set out…', fn: () => { G.sheet = 'map'; render(); } },
    ])));
  }

  // the house
  const c = s.cabin;
  const lampable = countTag(s, 'lampfuel') + count(s, 'tallow') + count(s, 'candle_stub') > 0;
  out.push(group('the house', walking([
    dayOf(s) >= 2 && { label: c.barred ? 'Lift the bar from the door' : 'Bar the door', fn: () => act(() => game.toggleBar(s)) },
    (count(s, 'ash') > 0 || c.ashLine) && dayOf(s) >= 2 && { label: c.ashLine ? 'The ash line is laid' : 'Lay ash across the doorstep', time: c.ashLine ? 0 : 5, ok: !c.ashLine, fn: () => act(() => game.toggleAsh(s)) },
    (lampable || c.windowLamp) && dayOf(s) >= 2 && { label: c.windowLamp ? 'Put out the window lamp' : 'Light a lamp in the window', fn: () => act(() => game.toggleLamp(s)) },
  ])));
  return out;
}

function renderSide(): void {
  const s = G.s;
  const side = $('side');
  const kids: (HTMLElement | null)[] = [];
  const comp = s.companion;
  if (s.scene && s.scene !== 'hub') {
    const talking = s.scene.startsWith('talk:') && s.talk;
    kids.push(sceneGroup(s, s.scene, talking ? nameOf(s, s.talk!).toLowerCase() : ''));
    if (talking) kids.push(group('', [
      !!NPC[s.talk!]?.trader && { label: 'See what there is to trade', fn: () => act(() => apply(s, [{ t: 'trade', id: s.talk! }])) },
      hasFeature(s, 'inventory') && { label: 'Offer a gift', fn: () => { G.sheet = 'people'; render(); } },
    ]));
    else if (comp && !s.talk && s.where.at === 'loc' && s.scene === s.node) kids.push(group('', [{ label: `Speak with ${shortOf(s, comp)}`, fn: () => act(() => startTalk(s, comp)) }]));
  } else if (s.where.at === 'cabin') kids.push(...cabinGroups(s));
  else if (s.where.at === 'travel') {
    const w = s.where;
    kids.push(h('p', { class: 'note' }, `${w.back ? 'Homeward' : LOCATION[w.to]?.name}: ${w.legs - w.leg} ${w.legs - w.leg === 1 ? 'stretch' : 'stretches'} to go.`));
    kids.push(group('the road', [
      { label: 'Walk on', fn: () => act(() => walkOn(s)) },
      { label: 'Rest against a tree', time: 20, fn: () => act(() => restOnRoad(s)) },
      !w.back && { label: 'Turn back', fn: () => act(() => turnBack(s)) },
      !!comp && { label: `Speak with ${shortOf(s, comp)}`, fn: () => act(() => startTalk(s, comp!)) },
    ]));
  }
  side.replaceChildren(...(kids.filter(Boolean) as HTMLElement[]));
}
export { NPC };
