// The page: scene canvas, header, narrative feed and the contextual action panel.
import { AILMENT } from '../content/ailments';
import { LOCATION, NPC } from '../content/index';
import { ITEM, itOf } from '../content/items';
import { testAll } from '../engine/cond';
import { apply } from '../engine/fx';
import { clockText, dayOf, feed, hasFeature, hourOf, phaseOf, seasonOf } from '../engine/state';
import type { GameState, Recipe, StatKey } from '../engine/types';
import * as game from '../game';
import { classOf } from '../scene/derive';
import { count, countTag, move, reach } from '../systems/inv';
import { beginTalk, isHere, nameOf, shortOf } from '../systems/npc';
import { choicesOf, choose, isRepeat, closeTalk, talkId } from '../systems/scenes';
import { beginReturn, restOnRoad, turnBack, walkOn } from '../systems/travel';
import { bodyTrend, fireMinutes, grateWords, isSnowing } from '../systems/world';
import { bedWet, LEAK_WHERE, VESSEL } from '../systems/parts';
import { anyFrozen, wetness } from '../systems/wet';
import { riskTip } from '../systems/odds';

/** The backward watch counts the fire down: rounded the way you would read it off a dial. */
const watchLeft = (m: number): string => (m < 50 ? `${Math.max(5, Math.round(m / 5) * 5)} min` : `${Math.round(m / 30) / 2} h`);
import { $, G, act, h, onRender, render, stir, type SheetId } from './core';

// A click anywhere but the eat and drink list puts the chosen item back
document.addEventListener('click', (e) => {
  if (!picked || (e.target as Element | null)?.closest?.('[data-eat], #eat-pop')) return;
  picked = null;
  setTimeout(render, 0);
}, true);

// A click beside an open sheet closes it, and does nothing else
document.addEventListener('click', (e) => {
  if (!G.sheet) return;
  const t = e.target as Element | null;
  if (!t?.closest || t.closest('#sheet, #nav, #modal, #toast, #dev')) return;
  e.stopPropagation();
  e.preventDefault();
  openSheet(null);
}, true);

export function buildShell(root: HTMLElement): void {
  root.replaceChildren(
    h('div', { id: 'top' }, h('div', { id: 'when' }), h('div', { id: 'nav' })),
    h('div', { id: 'upper' },
      h('div', { id: 'left' },
        h('div', { id: 'stage' }, h('canvas', { id: 'scene' })),
        h('div', { id: 'place' }),
        h('div', { id: 'status' }),
      ),
      // a click on the story shows at once whatever is still surfacing
      h('div', { id: 'feed', 'aria-live': 'polite', onclick: () => settle($('feed')) }),
    ),
    h('div', { id: 'side' }),
    // on a phone the actions wait in a drawer this bar pulls up; on a wide screen it is never shown
    h('button', { id: 'pull', onclick: () => setDrawer(!document.body.classList.contains('acts-open')) }),
  );
  setDrawer(false);
  document.body.append(
    h('div', { id: 'sheet' }, h('header', null, h('h2'), h('button', { class: 'x', onclick: () => openSheet(null) }, 'close')), h('div', { class: 'body' })),
    h('div', { id: 'eat-pop' }),
    h('div', { id: 'toast' }),
    h('div', { id: 'modal' }),
    h('div', { id: 'dev' }),
  );
  onRender(renderTop);
  onRender(renderFeed);
  onRender(renderStatus);
  onRender(renderSide);
  onRender(renderEatPop);
  // a chosen action lets the drawer fall, so what follows can be read; picking a food to cook keeps it up, for its box of choices
  const fall = (e: Event): void => {
    if ((e.target as Element | null)?.closest?.('.act')) setTimeout(() => { if (!$('eat-pop').classList.contains('on')) setDrawer(false); }, 0);
  };
  $('side').addEventListener('click', fall);
  $('eat-pop').addEventListener('click', fall);
  $('side').addEventListener('scroll', placeEatPop);
  window.addEventListener('resize', placeEatPop);
}

/** Opens or closes the actions drawer of the phone layout. Elsewhere the class does nothing. */
function setDrawer(open: boolean): void {
  document.body.classList.toggle('acts-open', open);
  $('pull').textContent = open ? '▾  the story' : 'what to do  ▴';
}

// a tap anywhere outside the drawer (on the story, say) lets it fall
document.addEventListener('click', (e) => {
  if (!document.body.classList.contains('acts-open')) return;
  if ((e.target as Element | null)?.closest?.('#side, #pull, #eat-pop, #sheet, #modal, #toast, #dev')) return;
  setDrawer(false);
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('acts-open')) setDrawer(false); });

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
  if (s.where.at === 'travel') return s.where.back ? (s.where.from ? `back to ${LOCATION[s.where.from]?.name ?? 'somewhere'}` : 'the way home') : `on the way to ${LOCATION[s.where.to]?.name ?? 'somewhere'}`;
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
/** Pace of the story: a word surfaces every WORD ms, a batch never takes longer than MAX ms in all, and a pause of GAP ms falls between paragraphs. */
const WORD = 34, MAX = 3400, GAP = 180;

/** Content marks words for italics with `*asterisks*`. */
function rich(text: string): (string | HTMLElement)[] {
  return text.split(/(\*[^*\n]+\*)/).filter(Boolean).map((x) => (x.length > 2 && x[0] === '*' && x[x.length - 1] === '*' ? h('em', null, x.slice(1, -1)) : x));
}
/** Fill a paragraph word by word, each on its own beat from `t` onwards; returns the beat after the last word. */
function reveal(p: HTMLElement, text: string, t: number, step: number): number {
  for (const part of rich(text)) {
    const host = typeof part === 'string' ? p : part;
    const words = (typeof part === 'string' ? part : part.textContent ?? '').split(/(\s+)/);
    if (host !== p) { host.textContent = ''; p.append(host); }
    for (const w of words) {
      if (!w) continue;
      if (/^\s+$/.test(w)) { host.append(w); continue; }
      const sp = h('span', { class: 'w' }, w);
      sp.style.animationDelay = `${Math.round(t)}ms`;
      host.append(sp);
      t += step;
    }
  }
  return t;
}
/** The text of each paragraph that was filled word by word, so it can be laid down as plain text once it has surfaced. */
const source = new WeakMap<Element, string>();
/** Show at once everything still surfacing. A paragraph done surfacing goes back to plain text: hundreds of word spans
 *  left in the feed would make every later line slower to lay out. */
function settle(box: HTMLElement): void {
  for (const p of Array.from(box.children)) {
    p.classList.add('done');
    const text = source.get(p);
    if (text !== undefined) { p.replaceChildren(...rich(text)); source.delete(p); }
  }
}

function renderFeed(): void {
  const s = G.s;
  const box = $('feed');
  const fresh = s.feed.filter((e) => !drawn.has(e));
  if (!fresh.length) return;
  const rebuild = fresh.length === s.feed.length;
  if (rebuild) box.replaceChildren();
  settle(box); // whatever was still coming in is shown whole; the new lines take the stage
  batch++;
  const motion = !document.body.classList.contains('reduce');
  const words = fresh.reduce((n, e) => n + e.s.split(/\s+/).length, 0);
  const step = Math.min(WORD, MAX / Math.max(1, words));
  let t = 0;
  fresh.forEach((e, i) => {
    drawn.add(e);
    const p = h('p', { class: e.k || null, 'data-b': batch });
    const past = rebuild && i < s.feed.length - 4;
    if (past || !motion) { p.append(...rich(e.s)); p.classList.add('done'); if (past) p.classList.add('old'); }
    else if (e.k === 'h' || e.k === 'you') { p.append(...rich(e.s)); p.style.animationDelay = `${Math.round(t)}ms`; t += e.k === 'you' ? 240 : 420; }
    else { t = reveal(p, e.s, t, step) + GAP; source.set(p, e.s); }
    box.append(p);
  });
  // what has already happened steps back: the batch before dims a little, anything older further
  for (const p of Array.from(box.children) as HTMLElement[]) {
    const age = batch - Number(p.dataset.b);
    p.classList.toggle('prev', age === 1);
    if (age >= 2) p.classList.add('old');
  }
  while (box.children.length > 90) box.firstChild!.remove();
  // bring the new lines into view; if they are more than the box holds, start from their top
  requestAnimationFrame(() => {
    const first = box.querySelector<HTMLElement>(`p[data-b="${batch}"]`);
    const end = box.scrollHeight - box.clientHeight;
    box.scrollTop = first && !rebuild ? Math.min(end, first.offsetTop - 28) : end;
  });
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

function statEl(label: string, word: string, v: number, cls = '', tip?: string, extra?: HTMLElement | null): HTMLElement {
  const b = h('b'); b.style.width = `${Math.max(0, Math.min(100, v))}%`;
  return h('div', { class: `stat ${cls} ${v < (label === 'fire' ? 13 : 25) ? 'low' : ''}`, title: tip }, h('span', null, h('span', null, label), h('em', null, word, extra ?? null)), h('i', null, b));
}

/** The body's heading, told on hover: mending, holding or failing, and why. */
function bodyTip(s: typeof G.s): string {
  const { perHour, why } = bodyTrend(s);
  const r = Math.round(perHour * 10) / 10;
  if (Math.abs(r) < 0.1) return why.length ? `holding · ${why.join(', ')}` : 'holding';
  return r > 0 ? `mending, about +${r} an hour sitting still` : `failing, about ${r} an hour · ${why.join(', ')}`;
}

function renderStatus(): void {
  const s = G.s;
  const box = $('status');
  box.replaceChildren();
  if (!s.flags['stoked']) return;
  // every bar, once it has appeared, stays for good: the fire too, away from home
  box.append(statEl('fire', game.fireWord(s), s.fire.heat, s.fire.heat >= 13 ? 'fire' : ''));
  const all = dayOf(s) >= 3; // from the third day on every bar shows, saves from before this rule included
  const show: [StatKey, boolean][] = [
    ['warmth', all || hasFeature(s, 'warmth')], ['food', all || hasFeature(s, 'hunger')], ['water', all || hasFeature(s, 'thirst')],
    ['rest', all || hasFeature(s, 'sleep') || hasFeature(s, 'rest')], ['mind', all || hasFeature(s, 'mind')],
    ['health', all || hasFeature(s, 'health')],
  ];
  for (const [k, ok] of show) {
    if (!ok) continue;
    // wet clothes show beside the warmth, in blue
    const wet = k === 'warmth' ? (anyFrozen(s) ? 'frozen' : wetness(s) >= 0.3 ? 'wet' : '') : '';
    box.append(statEl(LABEL[k], statWord(k, s.stats[k]), s.stats[k], `k-${k}`, k === 'health' ? bodyTip(s) : wet ? `your clothes are ${wet}` : undefined, wet ? h('span', { class: 'wet' }, ` · ${wet}`) : null));
  }
  if (s.ailments.length) box.append(h('div', { id: 'ail' }, s.ailments.map((a) => (AILMENT[a.id]?.name ?? a.id) + (a.treated ? ' (treated)' : '')).join(' · ')));
}

// -------------------------------------------------------------------- actions
interface Btn { label: string; fn: () => void; ok?: boolean; hint?: string; time?: number; risk?: string; tip?: string; step?: number; mute?: () => boolean; echo?: string | false }
const mins = (m?: number): string => (!m ? '' : m >= 60 ? `${Math.round(m / 6) / 10} h` : `${m} min`);
const btn = (b: Btn): HTMLElement =>
  h('button', { class: 'act', disabled: b.ok === false, onclick: () => {
    if (b.step && !b.mute?.()) stir(b.step);
    // the chosen action is written out first, in yellow, then whatever follows from it
    if (b.ok !== false && b.echo !== false) feed(G.s, b.echo ?? b.label, 'you');
    b.fn();
  }, title: b.tip },
    h('span', null, b.label),
    b.time && G.settings.hints ? h('small', { class: 't' }, mins(b.time)) : null,
    b.risk ? h('span', { class: `risk ${b.risk}` }, b.risk) : null,
    b.hint && b.ok === false ? h('small', { class: 'why' }, b.hint) : null);
type Opt = Btn | null | false;
/** The same actions, filed under the part of the room they belong to, so pointing at the picture offers them too. Rebuilt with the panel. */
const spots = new Map<string, Btn[]>();
const put = (at: string, ...bs: Opt[]): void => { for (const b of bs) if (b) spots.set(at, [...(spots.get(at) ?? []), b]); };
export const actionsAt = (target: string): HTMLElement[] => (spots.get(target) ?? []).map(btn);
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
    // on a choice with a risk, the one thing that most tilts it here, on hover
    tip: c.risk && c.risk !== 'safe' ? riskTip(s, id) || undefined : undefined,
    hint: !ok ? c.hint ?? 'Not now.' : undefined, time: c.time,
    echo: false, // choose() writes the label itself
    fn: () => act(() => choose(s, id, i)),
    step: id === 'hub' ? 0.3 : 0,
    mute: () => isRepeat(id, i, c),
  }));
  if (id === 'hub') rows.forEach(({ c }, k) => { if (c.at) put(c.at, btns[k]); });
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
  beginTalk(s, id);
  s.scene = talkId(id);
}

/** Whatever can be eaten or drunk within reach: the pack, and the room as well at home. Smokes have a group of their own. */
/** The item chosen in the eat and drink list, waiting to be eaten or cooked. */
let picked: string | null = null;
/** What can be done with the picked item, shown in a small box laid over the panel beside it. */
let pickRows: Btn[] = [];
function renderEatPop(): void {
  const pop = $('eat-pop');
  if (!picked || !pickRows.length) { pop.classList.remove('on'); pop.replaceChildren(); return; }
  pop.replaceChildren(h('h4', null, ITEM[picked].name.toLowerCase()), ...pickRows.map(btn));
  pop.classList.add('on');
  placeEatPop();
}
/** Keeps the box under its chip, or above it when there is no room below. */
function placeEatPop(): void {
  const pop = $('eat-pop'), chip = document.querySelector<HTMLElement>('#side [data-pick]');
  if (!pop.classList.contains('on')) return;
  if (!chip) { pop.classList.remove('on'); return; }
  const r = chip.getBoundingClientRect(), w = pop.offsetWidth, ht = pop.offsetHeight, m = 6;
  const left = Math.max(m, Math.min(window.innerWidth - w - m, r.left));
  const below = r.bottom + 4, above = r.top - ht - 4;
  pop.style.left = `${left}px`;
  pop.style.top = `${below + ht + m <= window.innerHeight || above < m ? below : above}px`;
}
/** Cooking recipes that start from this item. Water in a recipe is not a reason to offer it. */
const cooksFrom = (s: GameState, id: string): Recipe[] =>
  game.recipesKnown(s).filter((r) => r.kind === 'cook' && r.in.some((g) => g.id === id || (g.tag && g.tag !== 'water' && ITEM[id].tags?.includes(g.tag)) || (g.tag === 'water' && ITEM[id].tags?.includes('water') && game.canCraft(s, r))));
const cookWhy = (s: GameState, r: Recipe): string =>
  !testAll(s, r.needs) ? r.hint ?? 'not now' : s.where.at !== 'cabin' ? 'needs your fireplace' : s.fire.heat < 25 ? 'needs a proper fire' : !game.hasToolsFor(s, r) ? 'you have nothing to heat it in' : 'you lack something for it';
function eatGroups(s: GameState, extra: Opt[] = []): (HTMLElement | null)[] {
  if (!hasFeature(s, 'hunger') && !hasFeature(s, 'thirst')) return [];
  const foods = new Map<string, number>(), smokes = new Map<string, number>();
  for (const st of reach(s)) {
    const d = ITEM[st.id];
    if (!d) continue;
    if (d.food) { const m = game.verbOf(st.id) === 'smoke' ? smokes : foods; m.set(st.id, (m.get(st.id) ?? 0) + st.n); }
    else if (s.where.at === 'cabin' && cooksFrom(s, st.id).length) foods.set(st.id, (foods.get(st.id) ?? 0) + st.n);
  }
  if (picked && !foods.has(picked)) picked = null;
  const chip = ([id, n]: [string, number]): Btn => ({
    label: `${ITEM[id].name.toLowerCase()} ×${n}`, tip: ITEM[id].desc,
    echo: s.where.at === 'cabin' && cooksFrom(s, id).length ? false : ITEM[id].food ? takeLabel(id) : false,
    fn: () => {
      if (s.where.at === 'cabin' && cooksFrom(s, id).length) { picked = picked === id ? null : id; render(); }
      else act(() => game.eat(s, id));
    },
  });
  const rows: Btn[] = [];
  if (picked) {
    const id = picked;
    if (ITEM[id].food) rows.push({ label: `${game.verbOf(id) === 'drink' ? 'Drink' : 'Eat'} ${ITEM[id].food!.unit ?? `the ${ITEM[id].name.toLowerCase()}`}`, fn: () => { picked = null; act(() => game.eat(s, id)); } });
    for (const r of cooksFrom(s, id)) {
      const ok = game.canCraft(s, r);
      rows.push({ label: r.name, time: r.time, ok, hint: ok ? undefined : cookWhy(s, r), tip: r.desc,
        fn: () => { picked = null; act(() => game.craft(s, r.id, r.out[0][0] === 'hot_water' ? Math.max(1, game.maxCraft(s, r)) : 1)); } });
    }
  }
  pickRows = rows;
  const eatBox = group('eat and drink', extra, [...foods].map(chip));
  eatBox?.setAttribute('data-eat', '1');
  // the picked chip is marked, so the box of choices can be laid beside it
  const shown = [...foods].findIndex(([id]) => id === picked);
  const chipEl = shown >= 0 ? eatBox?.querySelectorAll<HTMLElement>('.inline .act')[shown] : null;
  if (chipEl) { chipEl.classList.add('on'); chipEl.dataset.pick = '1'; }
  return [
    eatBox,
    smokes.size ? group('smoke', [...smokes].map(chip)) : null,
  ];
}

/** "Eat the bread", "Drink a cup of milk", "Smoke a cigarette". */
const takeLabel = (id: string): string => {
  const d = ITEM[id], v = game.verbOf(id);
  return `${v[0].toUpperCase()}${v.slice(1)} ${d.food?.unit ?? `the ${d.name.toLowerCase()}`}`;
};

/** Three hours of work, named for the part of the day they take up (offered only from dawn to dusk, 05:00 to 19:00). */
function longStint(h: number): string {
  if (h < 10) return 'through the morning';
  if (h < 13) return 'through the middle of the day';
  if (h < 16) return 'through the afternoon';
  return 'through the evening';
}

/** Things done by getting up and crossing the room: the boards may creak underfoot. */
const walking = (opts: Opt[], chance = 0.45): Opt[] => opts.map((b) => b && { ...b, step: chance });

/** What the grate holds, for the fire's heading: how many pieces are burning and how many are still catching. */
function grateSay(s: GameState): string {
  const g = grateWords(s);
  return `${g.burning ? ` · ${g.burning} burning` : ''}${g.catching ? ` · ${g.catching} catching` : ''}`;
}

function cabinGroups(s: GameState): (HTMLElement | null)[] {
  if (!s.flags['stoked']) {
    const tinder = reach(s).find((x) => ITEM[x.id]?.fuel?.tinder) ?? game.fuelsHere(s)[0];
    const first: Btn = { label: 'Feed the coals', ok: !!tinder, fn: () => act(() => tinder && game.stoke(s, tinder.id)) };
    put('fire', first);
    return [group('', [first])];
  }
  const out: (HTMLElement | null)[] = [];
  out.push(sceneGroup(s, 'hub', 'here'));

  // fire
  const fuels = new Map<string, number>();
  for (const st of game.fuelsHere(s)) fuels.set(st.id, (fuels.get(st.id) ?? 0) + st.n);
  const fi = s.fire;
  const fireRows = walking([
    hasFeature(s, 'sleep') && { label: fi.banked ? 'Rake the fire open' : 'Cover the fire with ash for the night', ok: fi.heat >= 13, hint: 'There is no fire to cover.', fn: () => act(() => game.bank(s)) },
    fi.ash >= 1 && hasFeature(s, 'room') && { label: 'Rake out and sift the ash', time: 10, fn: () => act(() => game.siftAsh(s)) },
    fi.soot > 35 && { label: 'Sweep the chimney', time: 40, ok: countTag(s, 'brush') > 0, hint: 'You have nothing to sweep it with.', fn: () => act(() => game.sweepFlue(s)) },
  ]);
  const fuelChips = walking([...fuels].map(([id, n]) => ({ label: `${ITEM[id].name.toLowerCase()} ×${n}`, echo: `Put ${ITEM[id].name.toLowerCase()} on the fire`, tip: `${ITEM[id].desc} ${game.fuelNote(id)}`, fn: () => act(() => game.stoke(s, id)) })), 0.3);
  put('fire', ...fireRows, ...fuelChips);
  for (const [id] of fuels) { const cls = classOf(id); if (cls && s.stash.some((x) => x.id === id)) put(`pile:${cls}`, { label: `Put ${ITEM[id].name.toLowerCase()} on the fire`, step: 0.3, fn: () => act(() => game.stoke(s, id)) }); }
  out.push(group('the fire', fireRows, fuelChips,
  `${game.fireWord(s)}${grateSay(s)}${fi.fuel.length && count(s, 'backward_watch') > 0 ? ` · by the watch, ${watchLeft(fireMinutes(s))} left` : ''}`));

  // body
  out.push(...eatGroups(s));
  out.push(group('yourself', walking([
    hasFeature(s, 'sleep') && { label: s.sleepDebt > 0 ? 'Go back to bed' : 'Sleep', fn: () => act(() => game.sleep(s)) },
    hasFeature(s, 'room') && { label: 'Sit a while', time: 60, fn: () => act(() => game.wait(s, 60)) },
    count(s, 'windup_radio') > 0 && { label: 'Wind the radio and listen', time: 10, fn: () => act(() => game.windRadio(s)) },
  ])));

  // outside
  if (hasFeature(s, 'outside')) {
    const dayLeft = !['evening', 'night'].includes(phaseOf(s));
    const cold = seasonOf(s) === 'firstsnow' || seasonOf(s) === 'winter' || isSnowing(s.weather);
    out.push(group('outside', walking([
      { label: countTag(s, 'chop') > 0 ? 'Cut and gather wood' : 'Gather fallen wood', time: 60, fn: () => act(() => game.gatherWood(s, 1)) },
      dayOf(s) >= 2 && { label: dayLeft ? `Gather wood ${longStint(hourOf(s))}` : 'Gather wood for three hours', time: 180, ok: dayLeft, hint: 'Not enough daylight left for it.', fn: () => act(() => game.gatherWood(s, 3)) },
      dayOf(s) >= 2 && { label: 'Forage among the trees', time: 60, ok: dayLeft, hint: 'Too dark to see what grows.', fn: () => act(() => game.forage(s)) },
      !!s.flags['found_stream'] && { label: 'Fetch water from the stream', time: 25, ok: game.vesselCap(s) > 0, hint: 'You have nothing to carry water in.', fn: () => act(() => game.fetchWater(s, 'stream')) },
      hasFeature(s, 'well') && !game.wellFrozen(s) && { label: 'Draw water from the well', time: 12, ok: game.vesselCap(s) > 0, hint: 'You have nothing to carry water in.', fn: () => act(() => game.fetchWater(s, 'well')) },
      hasFeature(s, 'well') && game.wellFrozen(s) && { label: 'Break the ice on the well', time: 20, fn: () => act(() => game.breakIce(s)) },
      cold && hasFeature(s, 'thirst') && game.snowLying(s) && { label: 'Bring in snow to melt', time: 10, ok: game.vesselCap(s) > 0, hint: 'You have nothing to carry it in.', fn: () => act(() => game.fetchWater(s, 'snow')) },
      hasFeature(s, 'map') && { label: 'Set out…', echo: false, fn: () => { G.sheet = 'map'; render(); } },
    ])));
    if (hasFeature(s, 'map')) put('door', { label: 'Set out…', echo: false, fn: () => { G.sheet = 'map'; render(); } });
  }

  // the house
  const c = s.cabin;
  const lampable = countTag(s, 'lampfuel') + count(s, 'tallow') + count(s, 'candle_stub') > 0;
  const lampIds = [...new Set(s.stash.filter((x) => ITEM[x.id]?.light).map((x) => x.id))];
  const lampRows = lampIds.map((id): Btn => {
    const lit = !!c.lights[id], name = ITEM[id].name.toLowerCase(), spent = !s.stash.some((x) => x.id === id && (x.c ?? 0) > 0);
    return { label: lit ? `Put out the ${name}` : `Light the ${name}`, ok: lit || !spent, hint: 'It is spent.', fn: () => act(() => game.toggleCabinLight(s, id)) };
  });
  lampIds.forEach((id, k) => put(`lamp:${id}`, lampRows[k], { label: 'Take it with you', fn: () => act(() => { const i = s.stash.findIndex((x) => x.id === id); if (i >= 0) move(s, 'stash', i, 1); }) }));
  c.placed.forEach((id, i) => put(`placed:${i}`, { label: `Take the ${ITEM[id]?.name.toLowerCase() ?? id} down`, fn: () => act(() => game.unplaceItem(s, i)) }));
  const houseRows = walking([
    dayOf(s) >= 2 && { label: c.barred ? 'Lift the bar from the door' : 'Bar the door', fn: () => act(() => game.toggleBar(s)) },
    (count(s, 'ash') > 0 || c.ashLine || s.flags['ash_line_laid']) && dayOf(s) >= 2 && { label: c.ashLine ? 'The ash line is laid' : 'Lay ash across the doorstep', time: c.ashLine ? 0 : 5, ok: !c.ashLine && count(s, 'ash') > 0, hint: c.ashLine ? undefined : 'You have no ash. Rake it out of the fireplace.', fn: () => act(() => game.toggleAsh(s)) },
    (lampable || c.windowLamp || s.flags['window_lamp_used']) && dayOf(s) >= 2 && { label: c.windowLamp ? 'Put out the window lamp' : 'Light a lamp in the window', ok: c.windowLamp || lampable, hint: 'You have nothing to burn in it.', fn: () => act(() => game.toggleLamp(s)) },
    ...lampRows,
  ]);
  // the drips through the roof: something under each, emptied before it runs over
  const vessel = game.dripVessel(s);
  const dripRows = walking(c.leaks.flatMap((l): Opt[] => {
    const where = LEAK_WHERE[l.spot];
    if (!l.under || l.under === 'floor') return [{ label: `Set ${vessel ? `the ${ITEM[vessel].name.toLowerCase()}` : 'something'} under the drip ${where}`, ok: !!vessel, hint: 'You have nothing free to catch it in.', fn: () => act(() => game.catchDrip(s, l.spot)) }];
    const name = ITEM[l.under].name.toLowerCase(), full = (l.got ?? 0) >= (VESSEL[l.under] ?? 1);
    return [
      { label: `Empty the ${name} under the drip ${where}${full ? ' (full)' : ''}`, ok: (l.got ?? 0) >= 1, hint: 'Hardly anything in it yet.', fn: () => act(() => game.emptyDrip(s, l.spot)) },
      { label: `Take the ${name} from under the drip`, fn: () => act(() => game.emptyDrip(s, l.spot, true)) },
    ];
  }));
  if (bedWet(s)) dripRows.push(...walking([{ label: 'Dry the bedding by the fire', time: 60, ok: s.fire.heat >= 25, hint: 'The fire is too low to dry anything.', fn: () => act(() => game.dryBedding(s)) }]));
  houseRows.push(...dripRows);
  put('door', houseRows[0], houseRows[1]); put('window', houseRows[2]);
  out.push(group('the house', houseRows));

  // traces left in the room that can be cleaned away
  const tidy = walking(game.marksToClean(s).map(({ id, label }): Btn => ({ label, time: 10, fn: () => act(() => game.cleanMark(s, id)) })));
  tidy.forEach((b, k) => b && put(`mark:${game.marksToClean(s)[k].id}`, b));
  out.push(group('clean up', tidy));

  // things kept in the room: pointing at one offers what the pack sheet would
  const seen = new Set<string>();
  s.stash.forEach((st, idx) => {
    const d = ITEM[st.id];
    if (!d || d.light || seen.has(st.id)) return;
    seen.add(st.id);
    const name = d.name.toLowerCase(), mc = d.dur && d.repair ? game.mendCost(s, st) : null;
    put(`item:${st.id}`,
      !!d.food && { label: takeLabel(d.id), fn: () => act(() => game.eat(s, d.id)) },
      !!d.med && (!d.food || !!d.tags?.includes('antiseptic')) && { label: d.food ? `Clean a wound with the ${name}` : `Use the ${name}`, fn: () => act(() => game.useMed(s, d.id)) },
      !!(d.read || d.teaches || d.tags?.includes('book')) && { label: `Read the ${name}`, fn: () => act(() => game.readItem(s, d.id)) },
      !!d.use && !s.scene && { label: d.use.label, fn: () => act(() => game.useItem(s, d.id)) },
      !!d.comfort && { label: `Give ${itOf(d.id)} a place in the room`, step: 0.6, fn: () => act(() => game.placeItem(s, d.id)) },
      !!mc && { label: `Mend the ${name}`, ok: mc.ok, hint: mc.why, fn: () => act(() => game.mend(s, st)) },
      !!d.fuel && { label: `Put ${itOf(d.id)} on the fire`, step: 0.3, fn: () => act(() => game.stoke(s, d.id)) },
      { label: `Take ${itOf(d.id)} with you`, fn: () => act(() => move(s, 'stash', idx, 1)) },
      st.n > 1 && { label: `…all of ${itOf(d.id)}`, echo: 'Take all with you', fn: () => act(() => move(s, 'stash', idx, st.n)) },
    );
  });
  // whoever is in the room can be spoken to from the picture
  for (const id of Object.keys(s.npcs)) if (isHere(s, id)) put(`npc:${id}`, { label: `Speak with ${shortOf(s, id)}`, fn: () => act(() => startTalk(s, id)) });
  return out;
}

function renderSide(): void {
  const s = G.s;
  const side = $('side');
  const kids: (HTMLElement | null)[] = [];
  const comp = s.companion;
  spots.clear();
  pickRows = [];
  if (s.scene && s.scene !== 'hub') {
    const talking = s.scene.startsWith('talk:') && s.talk;
    kids.push(sceneGroup(s, s.scene, talking ? nameOf(s, s.talk!).toLowerCase() : ''));
    if (talking) kids.push(group('', [
      !!NPC[s.talk!]?.trader && { label: 'See what there is to trade', fn: () => act(() => apply(s, [{ t: 'trade', id: s.talk! }])) },
      hasFeature(s, 'inventory') && { label: 'Offer a gift', echo: false, fn: () => { G.sheet = 'people'; render(); } },
    ]));
    else if (comp && !s.talk && s.where.at === 'loc' && s.scene === s.node) kids.push(group('', [{ label: `Speak with ${shortOf(s, comp)}`, fn: () => act(() => startTalk(s, comp)) }]));
    // in a place away from home, between its events, there is time to eat from the pack
    if (!talking && s.where.at === 'loc' && s.scene === s.node) kids.push(...eatGroups(s));
  } else if (s.where.at === 'cabin') kids.push(...cabinGroups(s));
  else if (s.where.at === 'travel') {
    const w = s.where;
    kids.push(h('p', { class: 'note' }, `${w.back ? (w.from ? `Back to ${LOCATION[w.from]?.name}` : 'Homeward') : LOCATION[w.to]?.name}: ${w.legs - w.leg} ${w.legs - w.leg === 1 ? 'stretch' : 'stretches'} to go.`));
    kids.push(group('the road', [
      { label: 'Walk on', fn: () => act(() => walkOn(s)) },
      { label: 'Rest against a tree', time: 20, fn: () => act(() => restOnRoad(s)) },
      !w.back && { label: 'Turn back', fn: () => act(() => turnBack(s)) },
      !!comp && { label: `Speak with ${shortOf(s, comp)}`, fn: () => act(() => startTalk(s, comp!)) },
    ]));
    const r = LOCATION[w.to]?.routes.find((x) => x.id === w.route);
    kids.push(...eatGroups(s, [hasFeature(s, 'thirst') && !!r?.tags?.includes('water') && { label: 'Drink from the stream', time: 5, fn: () => act(() => game.drinkStream(s)) }]));
  }
  side.replaceChildren(...(kids.filter(Boolean) as HTMLElement[]));
  if (!side.childElementCount && document.body.classList.contains('acts-open')) setDrawer(false);
}
export { NPC };
