// Side sheets: pack, making, cabin, map, journal, people, barter, menu.
import { ENDINGS } from '../content/endings';
import { HEARTHS, type HearthDef } from '../content/hearths';
import { JLINKS, JOURNAL, LOCATION, NPC, NPCS } from '../content/index';
import { ITEM, itOf } from '../content/items';
import { LORE } from '../content/lore';
import { PART_REPAIRS } from '../content/recipes';
import { UPGRADE } from '../content/upgrades';
import * as store from '../engine/save';
import { dayOf, feed } from '../engine/state';
import type { GameState, Ing, ItemDef, Job, Part, Recipe, Slot, Stack, WindowState } from '../engine/types';
import * as game from '../game';
import { canPay, comfort, defence, displaySlots, hasTools, HOME_RANKS, homeRank, type HomeRank, ingHave, ingName } from '../systems/cabin';
import { hasGutter, stateOf } from '../systems/parts';
import { pestWord } from '../systems/pests';
import { hearthDays, keeperOf, keptBy } from '../systems/hearths';
import { canWet, fireHere, warmKept, wetLabel } from '../systems/wet';
import * as inv from '../systems/inv';
import { isGuest, testAll } from '../engine/cond';
import { beginTalk, buyPrice, isHere, nameOf, npcOf, sellPrice, shortOf, stockOf } from '../systems/npc';
import { defenceFactor, talkId } from '../systems/scenes';
import { HOME, closedWay, crossMinutes, crossRouteMinutes, depart, knownLocations, routeMinutes, routesOf } from '../systems/travel';
import { $, G, act, closeModal, h, hooks, onRender, render, showTitle, stir, toast } from './core';
import { playStarted } from '../stats';
import { showHistory } from './history';
import { openSheet } from './shell';

const TITLES: Record<string, string> = { pack: 'what you have', make: 'making', cabin: 'the cabin', map: 'the valley', journal: 'journal', people: 'people', trade: 'barter', menu: 'menu' };
const sec = (title: string, right = ''): HTMLElement => h('div', { class: 'sec' }, h('span', null, title), h('span', null, right));
const b = (label: string, fn: () => void, ok = true, tip = ''): HTMLElement => h('button', { onclick: fn, disabled: !ok, title: tip || null }, label);
const chips = (opts: [string, string][], cur: string, set: (k: string) => void): HTMLElement =>
  h('div', { class: 'chips' }, ...opts.map(([k, label]) => h('button', { class: k === cur ? 'on' : '', onclick: () => { set(k); render(); } }, label)));
const cost = (s: GameState, ins: Ing[], tools?: string[]): HTMLElement => {
  const el = h('div', { class: 'need' });
  ins.forEach((g, i) => { const have = ingHave(s, g); el.append(i ? ', ' : '', h('span', { class: have >= g.n ? '' : 'miss' }, `${ingName(g)} ${Math.min(have, 99)}/${g.n}`)); });
  for (const t of tools ?? []) el.append(ins.length ? ' · ' : '', h('span', { class: inv.countTag(s, t) > 0 ? '' : 'miss' }, `tool: ${t}`));
  return el;
};
const kg = (x: number): string => `${Math.round(x * 10) / 10} kg`;

let shown: string | null = null;

export function initSheets(): void {
  onRender(() => {
    const el = $('sheet');
    const id = G.sheet;
    // a sheet opened afresh starts with nothing picked out
    if (id !== shown) { sel = null; shown = id; }
    el.classList.toggle('open', !!id);
    el.classList.toggle('map', id === 'map');
    el.classList.toggle('menu', id === 'menu');
    if (!id) return;
    el.querySelector('h2')!.textContent = TITLES[id];
    const body = el.querySelector('.body') as HTMLElement;
    const top = body.scrollTop;
    const s = G.s;
    body.replaceChildren(...({ pack, make, cabin, map, journal, people, trade, menu }[id](s).filter(Boolean) as HTMLElement[]));
    body.scrollTop = top;
    if (id === 'map') fitMap(body);
  });
  window.addEventListener('resize', () => { if (G.sheet === 'map') fitMap($('sheet').querySelector('.body') as HTMLElement); });
}

/** Size the map to the room the text under it leaves, so the whole sheet fits without scrolling. */
function fitMap(body: HTMLElement): void {
  const svg = body.querySelector('#map') as SVGElement | null;
  if (!svg) return;
  svg.style.height = '0px';
  const cs = getComputedStyle(body);
  const rest = [...body.children].filter((c) => c !== svg).reduce((a, c) => {
    const st = getComputedStyle(c);
    return a + (c as HTMLElement).offsetHeight + parseFloat(st.marginTop) + parseFloat(st.marginBottom);
  }, 0);
  const free = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - rest - 4;
  const wide = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  svg.style.height = `${Math.max(200, Math.min(free, wide / 1.25, 640))}px`;
}

// ----------------------------------------------------------------------- pack
let filter = 'all';
let sel: { from: 'pack' | 'stash'; id: string } | null = null;
const CATS: [string, string][] = [['all', 'all'], ['food', 'food'], ['fuel', 'fuel'], ['tool', 'tools'], ['clothing', 'clothing'], ['medical', 'medicine'], ['material', 'materials'], ['paper', 'papers'], ['unique', 'strange']];
const catOf = (d: ItemDef): string => (d.unique ? 'unique' : d.cat === 'drink' ? 'food' : d.cat === 'light' ? 'tool' : ['natural', 'salvage', 'home', 'trade'].includes(d.cat) ? 'material' : d.cat);
const worn = (s: GameState, id: string): boolean => Object.values(s.equip).includes(id);
const freshness = (st: Stack, d: ItemDef): string => {
  if (!d.food?.spoil || st.age === undefined) return '';
  const left = d.food.spoil - st.age;
  return left <= 1 ? 'on the turn' : left <= 3 ? `${Math.ceil(left)} days left` : 'fresh';
};

function pack(s: GameState): (HTMLElement | null)[] {
  const home = s.where.at === 'cabin';
  const rowsOf = (from: 'pack' | 'stash'): Stack[] =>
    s[from].filter((st) => filter === 'all' || catOf(ITEM[st.id]) === filter).sort((x, y) => ITEM[x.id].name.localeCompare(ITEM[y.id].name));
  // something is always picked out, so the top of the sheet keeps its place: the first thing carried, else the first in the cabin
  const shownFrom = (from: 'pack' | 'stash'): boolean => from === 'pack' || home;
  if (!sel || !shownFrom(sel.from) || !rowsOf(sel.from).some((st) => st.id === sel!.id)) {
    const first = rowsOf('pack')[0] ?? (home ? rowsOf('stash')[0] : undefined);
    sel = first ? { from: rowsOf('pack')[0] ? 'pack' : 'stash', id: first.id } : null;
  }
  const list = (from: 'pack' | 'stash'): HTMLElement[] => {
    const rows = rowsOf(from);
    if (!rows.length) return [h('p', { class: 'note' }, 'Nothing.')];
    return rows.map((st) => {
      const d = ITEM[st.id];
      const on = sel?.from === from && sel.id === st.id;
      return h('button', { class: `row ${on ? 'sel' : ''} ${d.unique ? 'u' : ''} ${worn(s, st.id) && from === 'pack' ? 'worn' : ''}`, onclick: () => { sel = { from, id: st.id }; render(); } },
        h('span', null, d.name + (st.n > 1 ? ` ×${st.n}` : ''), wetLabel(st) ? h('span', { class: 'wet' }, ` ${wetLabel(st)}`) : null),
        h('span', { class: 'n' }, kg(inv.stackWeight(st))));
    });
  };
  const w = inv.packWeight(s), cap = inv.capacity(s);
  const out: (HTMLElement | null)[] = [];
  const carried = h('div', null, h('h3', null, h('span', null, 'carried'), h('span', { class: w > cap ? 'miss' : '' }, `${kg(w)} of ${kg(cap)}`)), ...list('pack'));

  const idx = sel ? s[sel.from].findIndex((x) => x.id === sel!.id) : -1;
  if (sel && idx >= 0) {
    const st = s[sel.from][idx];
    const d = ITEM[st.id];
    const from = sel.from;
    const slot = inv.slotFor(d) as Slot | null;
    const eq = slot && s.equip[slot] === d.id;
    const meta: string[] = [kg(d.w) + (st.n > 1 ? ' each' : '')];
    if (st.c !== undefined) meta.push(`condition ${Math.round(st.c)}%`);
    const fr = freshness(st, d); if (fr) meta.push(fr);
    if (d.wear?.warm) meta.push(`warmth ${d.wear.warm}`);
    if (d.wear?.rain) meta.push(d.wear.rain >= 6 ? 'keeps rain off' : d.wear.rain >= 3 ? 'keeps some rain off' : 'lets rain through');
    const wetNote = wetLabel(st) ? `${wetLabel(st)} · keeps ${Math.round(100 * warmKept(st, d))}% of its warmth` : '';
    if (d.wear?.carry) meta.push(`carries ${d.wear.carry} kg more`);
    if (d.fuel) meta.push(`burns ${game.burnTime(d.fuel.burn)}`, d.fuel.tinder ? 'catches at once' : d.fuel.catch >= 30 ? 'needs a hot fire' : d.fuel.catch >= 10 ? 'slow to catch' : 'catches quickly');
    if (d.light) meta.push('gives light');
    if (d.comfort) meta.push('a comfort to have about');
    const m = d.dur && d.repair ? game.mendCost(s, st) : null;
    const go = (fn: () => void): (() => void) => () => act(fn);
    out.push(h('div', { class: 'detail top' }, h('h3', null, d.name), h('p', null, d.desc), LORE[d.id] ? h('p', { class: 'lore' }, LORE[d.id]) : null, h('div', { class: 'meta' }, meta.join(' · '), wetNote ? h('span', { class: 'wet' }, ` · ${wetNote}`) : null),
      h('div', { class: 'btns' },
        d.food ? b({ eat: 'Eat', drink: 'Drink', smoke: 'Smoke' }[game.verbOf(d.id)], go(() => game.eat(s, d.id))) : null,
        d.med && (!d.food || d.tags?.includes('antiseptic')) ? b(d.food ? `Clean a wound with ${itOf(d.id)}` : 'Use', go(() => game.useMed(s, d.id))) : null,
        d.read || d.teaches || d.tags?.includes('book') ? b('Read', go(() => game.readItem(s, d.id))) : null,
        d.use ? b(d.use.label, () => { G.sheet = null; act(() => game.useItem(s, d.id)); }, !s.scene, s.scene ? 'Not in the middle of this.' : '') : null,
        slot ? b(eq ? (slot === 'light' || slot === 'hand' ? 'Put away' : 'Take off') : slot === 'light' ? 'Carry as your light' : slot === 'hand' ? 'Carry in hand' : 'Put on', go(() => inv.equip(s, slot, eq ? null : d.id))) : null,
        d.comfort && home ? b(`Give ${itOf(d.id)} a place in the room`, go(() => { stir(0.6); game.placeItem(s, d.id); })) : null,
        st.hung && from === 'pack' ? b('Take down', go(() => game.takeDown(s, st))) : null,
        !st.hung && st.wet && from === 'pack' && canWet(d) ? b('Hang by the fire to dry', go(() => game.hangToDry(s, st)), fireHere(s) > 0, fireHere(s) > 0 ? '' : 'There is no fire here to dry it by.') : null,
        m ? b('Mend', go(() => game.mend(s, st)), m.ok, m.why) : null,
        d.fuel && home && s.flags['stoked'] ? b('Put on the fire', go(() => game.stoke(s, d.id))) : null,
        home ? b(from === 'pack' ? 'Leave in the cabin' : 'Take with you', go(() => inv.move(s, from, idx, 1))) : null,
        home && st.n > 1 ? b(`…all of ${itOf(d.id)}`, go(() => inv.move(s, from, idx, st.n))) : null,
        !home && !d.unique ? b(`Leave ${itOf(d.id)} behind`, go(() => { inv.remove(s, d.id, st.n); feed(s, `You leave the ${d.name.toLowerCase()} by the path.`, 'q'); })) : null,
      ),
      m && !m.ok ? h('p', { class: 'note' }, m.why) : null));
  }
  // the description and what can be done sit on top; the things themselves below
  out.push(chips(CATS, filter, (k) => { filter = k; }));
  out.push(home ? h('div', { class: 'cols' }, carried, h('div', null, h('h3', null, h('span', null, 'in the cabin'), h('span', null, `${s.stash.length} kinds`)), ...list('stash'))) : carried);
  if (w > cap) out.push(h('p', { class: 'note' }, 'You are carrying more than you comfortably can. The road will be slower.'));
  return out;
}

// ----------------------------------------------------------------------- make
let kind = 'ready';
const KINDS: [string, string][] = [['ready', 'can make now'], ['all', 'everything'], ['cook', 'cooking'], ['craft', 'by hand'], ['carpentry', 'woodwork'], ['sew', 'sewing'], ['repair', 'repairs'], ['preserve', 'preserving'], ['dismantle', 'taking apart']];
const stationNote = (s: GameState, r: Recipe): string =>
  !testAll(s, r.needs) ? (r.hint ?? 'not now').replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()) : game.stationOk(s, r) ? '' : r.station === 'fire' ? (s.where.at === 'cabin' ? 'needs a proper fire' : 'needs your fireplace') : r.station === 'bench' ? 'needs the workbench' : 'needs a smokehouse';

function make(s: GameState): (HTMLElement | null)[] {
  const all = game.recipesKnown(s);
  const rows = all.filter((r) => (kind === 'ready' ? game.canCraft(s, r) : kind === 'all' || r.kind === kind));
  const out: (HTMLElement | null)[] = [chips(KINDS, kind, (k) => { kind = k; })];
  if (!rows.length) out.push(h('p', { class: 'note' }, kind === 'ready' ? 'Nothing you can make with what is to hand. Look under “everything” to see what you lack.' : 'Nothing of that sort yet.'));
  for (const r of rows) {
    const max = game.maxCraft(s, r);
    const note = stationNote(s, r);
    const outs = r.out.map(([o, q]) => ITEM[o].name + (q > 1 ? ` ×${q}` : '')).join(', ');
    out.push(h('div', { class: `recipe ${max ? '' : 'no'}`, title: r.desc ?? ITEM[r.out[0]?.[0]]?.desc ?? '' },
      h('div', null, r.name, h('span', { class: 'n', style: 'color:var(--dim);font-size:.85em' }, `  → ${outs} · ${r.time >= 60 ? `${Math.round(r.time / 6) / 10} h` : `${r.time} min`}`)),
      h('div', { class: 'btns' }, b('Make', () => act(() => { stir(); game.craft(s, r.id, 1); }), max > 0), max > 1 ? b(`×${Math.min(max, 5)}`, () => act(() => game.craft(s, r.id, Math.min(max, 5)))) : null),
      (() => { const c = cost(s, r.in, r.tools); if (note) c.append(' · ', h('span', { class: 'miss' }, note)); return c; })()));
  }
  out.push(h('p', { class: 'note', style: 'margin-top:14px' }, `${all.length} things you know how to make.`));
  return out;
}

// ---------------------------------------------------------------------- cabin
const PARTS: Part[] = ['roof', 'walls', 'door', 'windows', 'chimney'];
const WINDOW_WORD: Record<WindowState, string> = { open: 'an empty frame', rags: 'rags in the frame', boarded: 'boarded over', glazed: 'pieced glass', pane: 'a whole pane' };
/** What a part's state does to you, said plainly, so the reason to mend it is in front of you. */
function partNote(s: GameState, p: Part): string {
  const v = s.cabin.parts[p], w = s.cabin.window;
  if (p === 'roof') {
    const n = s.cabin.leaks.length;
    const now = n ? `Leaking in ${n === 1 ? 'one place' : `${n} places`} now. ` : '';
    return now + (v < 20 ? 'Rain comes through in three places at once, even in a drizzle.' : v < 40 ? 'Rain comes through, over the bed first. Wet bedding sleeps cold.' : v < 60 ? 'It holds in rain, but not in a downpour or a storm.' : 'It keeps the rain out.')
      + (hasGutter(s) ? '' : ' With no gutters, heavy rain runs down the walls.');
  }
  if (p === 'windows') return w === 'open' ? 'Wind and snow come straight in, and so can anything else.' : w === 'rags' ? 'Rags let the cold through and keep most of the light out.'
    : w === 'boarded' ? 'Warm, but dark by day: you cannot read the sky, close work goes slowly without a lamp, and a lamp in the window is not seen.'
    : w === 'glazed' ? 'Daylight comes in. Pieced glass can split in a hard frost.' : 'Daylight and a clear view of the sky and the yard.';
  if (p === 'walls') return v < 40 ? 'The wind comes through the gaps between the logs. They count most for keeping the heat in.' : v < 60 ? 'Draughty. The walls count most for keeping the heat in.' : 'They hold the heat.';
  if (p === 'door') return v < 40 ? 'It hangs loose: a gale throws it open, and it keeps nothing out.' : v >= 80 ? 'It shuts tight and keeps things out.' : 'It shuts.';
  return v < 40 ? 'Smoke seeps through the cracks into the room when the fire is high, and it draws badly.' : v < 60 ? 'It draws, not well.' : 'It draws well.';
}
const AREAS: Record<string, string> = { house: 'the house itself', hearth: 'fireplace', room: 'room', kitchen: 'kitchen corner', bedroom: 'bed', attic: 'attic', basement: 'under the floor', workshop: 'workshop', yard: 'yard', defence: 'keeping things out', comfort: 'comforts' };

function cabin(s: GameState): (HTMLElement | null)[] {
  const out: (HTMLElement | null)[] = [];
  const cf = comfort(s), df = defence(s);
  const safer = Math.round((1 - defenceFactor(s)) * 100);
  const marks = (s.cabin.marks ?? []).length;
  out.push(h('p', { class: 'note' }, `The room is ${cf < 4 ? 'bare' : cf < 10 ? 'plain' : cf < 18 ? 'homely' : cf < 28 ? 'comfortable' : 'a home'}${marks ? ', though it needs cleaning up' : ''}. A warm, comfortable room steadies your mind faster.`));
  out.push(h('p', { class: 'note' }, `Against what is outside it is ${df < 3 ? 'open' : df < 7 ? 'latched' : df < 12 ? 'secured' : 'well defended'}${safer > 0 ? `: what comes in the night is ${safer}% less likely to do harm` : ''}. Barring the door, the ash line and a lit lamp count only on the night you do them.`));
  const rank = homeRank(s), next = HOME_RANKS[HOME_RANKS.indexOf(rank) + 1];
  const RANK_SAY: Record<HomeRank, string> = {
    shelter: 'It is a shelter, no more: you sleep badly, the house wears on you, and anyone living here will not put up with it for long.',
    hut: 'It is a hut: it keeps most of the weather out.',
    cabin: 'It is a cabin: you sleep better here, the house steadies you, and traders deal a little more fairly with someone plainly staying.',
    home: 'It is a home: the best sleep, the steadiest mind, and the fairest dealing from traders.',
  };
  out.push(h('p', { class: 'note' }, `${RANK_SAY[rank]}${next ? ` Mend and improve it a little more and it will be a ${next}.` : ''}`));
  const px = s.cabin.pests ?? 0;
  if (px >= 15) out.push(h('p', { class: 'note' }, `Mice: ${pestWord(s)}. They come in through gaps in the walls, under a loose door and up through the old floor, and they eat the stores${px >= 30 ? ' and keep you awake' : ''}. Solid walls, a new floor, traps or a cat keep them down.`));
  out.push(sec('fabric of the house', rank));
  for (const p of PARTS) {
    const v = s.cabin.parts[p];
    const bar = h('b'); bar.style.width = `${v}%`;
    const opts = PART_REPAIRS[p]?.opts ?? [];
    const word = `${stateOf(v)}${p === 'windows' ? `, ${WINDOW_WORD[s.cabin.window]}` : ''}${s.cabin.fix[p] === 'patch' ? ', patched' : ''}`;
    out.push(h('div', { class: 'recipe' },
      h('div', null, PART_REPAIRS[p]?.name ?? p, h('span', { class: 'n', style: 'color:var(--dim)' }, `  ${word}`), h('div', { class: `bar ${v < 40 ? 'low' : ''}` }, bar)),
      h('div', null),
      h('div', { class: 'need', style: 'grid-column:1/-1' }, partNote(s, p)),
      // every repair stays listed: one that would do nothing now is greyed with the reason, so none comes and goes as the part wears
      ...opts.map((o, i) => { const why = game.repairBlock(s, p, i); return h('div', { class: 'need', style: `grid-column:1/-1;display:flex;justify-content:space-between;gap:12px${why ? ';opacity:.55' : ''}` },
        h('span', null, o.label, o.q === 'patch' ? h('span', { style: 'color:var(--faint)' }, ' (a patch)') : null, ': ', why ? h('span', { style: 'color:var(--faint)' }, why) : cost(s, o.in, o.tools)),
        h('span', { class: 'btns', style: 'margin:0' }, b('Do it', () => act(() => { stir(0.6); game.repairPart(s, p, i); }), !why && canPay(s, o.in) && hasTools(s, o.tools)))); })));
  }
  const open = game.upgradesOpen(s);
  if (open.length) {
    out.push(sec('to build', `${s.cabin.upgrades.length} done`));
    let area = '';
    for (const u of [...open].sort((x, y) => x.area.localeCompare(y.area))) {
      if (u.area !== area) { area = u.area; out.push(h('div', { class: 'meta', style: 'margin-top:10px;color:var(--faint);font-variant:small-caps;letter-spacing:.14em;font-size:.78em' }, AREAS[area] ?? area)); }
      out.push(h('div', { class: `recipe ${game.canBuild(s, u) ? '' : 'no'}` },
        h('div', null, u.name, h('span', { class: 'n', style: 'color:var(--dim);font-size:.85em' }, `  ${u.time >= 60 ? `${Math.round(u.time / 6) / 10} h` : `${u.time} min`}`)),
        h('div', { class: 'btns' }, b('Build', () => act(() => { stir(0.6); game.build(s, u.id); }), game.canBuild(s, u))),
        h('div', { class: 'need' }, u.desc, h('br'), cost(s, u.cost, u.tools), testAll(s, u.needs) ? null : h('span', { class: 'miss' }, ` · ${u.hint ?? 'Not yet.'}`))));
    }
  }
  if (s.cabin.upgrades.length) { out.push(sec('done')); out.push(h('p', { class: 'note' }, s.cabin.upgrades.map((id) => UPGRADE[id]?.name ?? id).join(' · '))); }
  out.push(sec('about the room', `${s.cabin.placed.length} of ${displaySlots(s)} places`));
  if (!s.cabin.placed.length) out.push(h('p', { class: 'note' }, 'Nothing of yours is on show. Some things are a comfort just to see.'));
  s.cabin.placed.forEach((id, i) => out.push(h('div', { class: 'row' }, h('span', null, ITEM[id]?.name ?? id), h('span', { class: 'btns', style: 'margin:0' }, b('Take down', () => act(() => { stir(0.6); game.unplaceItem(s, i); }))))));
  return out;
}

// ------------------------------------------------------------------------ map
let mapSel: string | null = null;
// the detail pane last shown under the map, and for which place, so a new pick can fade over it
let paneKey = '';
let paneLast: HTMLElement | null = null;
const NS = 'http://www.w3.org/2000/svg';
const sv = (tag: string, attrs: Record<string, string | number>, text = ''): SVGElement => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text) el.textContent = text;
  return el;
};
const pos = (s: GameState, id: string): { x: number; y: number } => {
  const l = LOCATION[id];
  const p = l.real && s.visited[id] ? l.real : l.ink;
  return { x: p.x * 1.25, y: p.y };
};
const RISK = ['a quiet way', 'an uncertain way', 'a bad way', 'a way people did not come back from'];
type Hearth = 'lit' | 'cold' | 'unseen';
/** What the player knows of one hearth: lit, seen cold, or not yet seen. The cabin's is your own fire. */
const hearthState = (s: GameState, r: HearthDef): Hearth =>
  !r.loc ? (s.fire.heat >= 13 ? 'lit' : 'cold') : s.flags[r.flag] ? 'lit' : s.visited[r.loc] ? 'cold' : 'unseen';

/** How a burning hearth is kept: by someone, or by the wood you left on it. */
function fireWords(s: GameState, loc: string): string {
  const k = keeperOf(s, loc);
  if (k) return `kept by ${shortOf(s, k)}`;
  const d = hearthDays(s, loc);
  return d <= 1 ? 'wood for less than a day' : `wood for about ${['', 'one', 'two', 'three', 'four', 'five'][d] ?? d} days`;
}

/** The strip under the map: the nine fires in order. */
function ringStrip(s: GameState): HTMLElement {
  const lit = HEARTHS.filter((r) => hearthState(s, r) === 'lit').length;
  const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'all nine'];
  return h('div', { class: 'ring' },
    h('div', { class: 'count' }, lit === 9 ? 'The whole ring is burning.' : `${NUM[lit][0].toUpperCase()}${NUM[lit].slice(1)} of the nine fires burning.`),
    h('div', { class: 'fires' }, ...HEARTHS.map((r) => {
      const st = hearthState(s, r);
      const where = r.loc ? (st === 'unseen' ? 'not yet found' : LOCATION[r.loc].name) : 'the cabin, your own fire';
      return h('span', { class: `fire ${st}`, title: `${r.n}: ${where}${st === 'lit' ? `, burning${r.loc ? `, ${fireWords(s, r.loc)}` : ''}` : st === 'cold' ? ', cold' : ''}` }, h('i'), r.n);
    })));
}

/** Under a hearth-house's name: how its fire stands, once you have been there and know what the hearths are. */
function hearthLine(s: GameState, loc: string): HTMLElement | null {
  const r = HEARTHS.find((x) => x.loc === loc);
  if (!r || !s.flags['know_hearth_houses'] || !s.visited[loc]) return null;
  const k = keeperOf(s, loc);
  const text = k ? `Hearth ${r.n} is burning. ${nameOf(s, k)} keeps it.`
    : s.flags[r.flag] ? `Hearth ${r.n} is burning, with ${fireWords(s, loc)} left. Nobody keeps it.`
      : s.vars[`hcold:${loc}`] ? `Hearth ${r.n} has gone cold again. It needs embers from a burning fire to relight it.`
        : `Hearth ${r.n} is cold.`;
  return h('p', { class: `hearthline ${k || s.flags[r.flag] ? 'lit' : 'cold'}` }, text);
}

function map(s: GameState): (HTMLElement | null)[] {
  const known = knownLocations(s);
  const svg = sv('svg', { id: 'map', viewBox: '0 0 125 100' });
  let r = s.seed >>> 0;
  const rnd = (): number => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  // contour scribbles and tree ticks
  svg.append(sv('rect', { x: 0, y: 0, width: 125, height: 100, fill: '#15130f' }));
  for (let i = 0; i < 16; i++) {
    const cx = rnd() * 125, cy = rnd() * 100, rr = 6 + rnd() * 16;
    let d = '';
    for (let a = 0; a <= 12; a++) { const t = (a / 12) * Math.PI * 2; const q = rr * (0.8 + rnd() * 0.35); d += `${a ? 'L' : 'M'}${(cx + Math.cos(t) * q).toFixed(1)} ${(cy + Math.sin(t) * q * 0.7).toFixed(1)}`; }
    svg.append(sv('path', { d: d + 'Z', fill: 'none', stroke: '#3a3324', 'stroke-width': 0.2 }));
  }
  for (let i = 0; i < 260; i++) { const x = rnd() * 125, y = rnd() * 100; svg.append(sv('path', { d: `M${x} ${y}l.7 -1.8l.7 1.8`, fill: 'none', stroke: '#4a4530', 'stroke-width': 0.22 })); }
  const hx = HOME.x * 1.25, hy = HOME.y;
  for (const l of known) {
    const p = pos(s, l.id);
    const mx = (hx + p.x) / 2 + (p.y - hy) * 0.12, my = (hy + p.y) / 2 - (p.x - hx) * 0.12;
    svg.append(sv('path', { d: `M${hx} ${hy}Q${mx} ${my} ${p.x} ${p.y}`, fill: 'none', stroke: s.visited[l.id] ? '#8a7a55' : '#5a5038', 'stroke-width': 0.3, 'stroke-dasharray': s.visited[l.id] ? '1.4 0.8' : '0.5 1.2' }));
  }
  // from a place, the way across to the one picked out
  if (s.where.at === 'loc' && mapSel && mapSel !== s.where.loc && known.some((k) => k.id === mapSel)) {
    const a = pos(s, s.where.loc), c = pos(s, mapSel);
    svg.append(sv('path', { d: `M${a.x} ${a.y}L${c.x} ${c.y}`, fill: 'none', stroke: '#d9903d', 'stroke-width': 0.3, 'stroke-dasharray': '0.6 1', opacity: 0.8 }));
  }
  // fog
  const defs = sv('defs', {});
  const mask = sv('mask', { id: 'fog' });
  mask.append(sv('rect', { x: 0, y: 0, width: 125, height: 100, fill: '#fff' }));
  const blur = sv('filter', { id: 'soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }); blur.append(sv('feGaussianBlur', { stdDeviation: 5 })); defs.append(blur);
  const holes = sv('g', { filter: 'url(#soft)' });
  holes.append(sv('circle', { cx: hx, cy: hy, r: 11, fill: '#000' }));
  for (const l of known) { const p = pos(s, l.id); holes.append(sv('circle', { cx: p.x, cy: p.y, r: s.visited[l.id] ? 12 : 7, fill: '#000' })); }
  mask.append(holes); defs.append(mask); svg.append(defs);
  svg.append(sv('rect', { x: 0, y: 0, width: 125, height: 100, fill: '#0c0b09', opacity: 0.93, mask: 'url(#fog)' }));
  // marks
  const home = sv('g', {});
  home.append(sv('path', { d: `M${hx - 1.6} ${hy + 1.2}v-2l1.6 -1.4l1.6 1.4v2z`, fill: '#d9903d' }), sv('text', { x: hx + 2.6, y: hy + 1 }, 'the cabin'));
  svg.append(home);
  // the hearths, once you know what they are: an ember where one burns again, a grey ring where you found it cold
  const ring = !!s.flags['know_hearth_houses'];
  if (ring) {
    const glow = sv('filter', { id: 'ember', x: '-100%', y: '-100%', width: '300%', height: '300%' });
    glow.append(sv('feGaussianBlur', { stdDeviation: 0.9 })); defs.append(glow);
    // the ring itself, filling in as it is relit: II to IX sunwise and back to II, each stretch between two fires you have
    // found drawn in, and lit like an ember where both ends burn; from the first fire in the middle, a spoke to each that burns
    const at = (r: HearthDef): { x: number; y: number } | null =>
      !r.loc ? { x: hx, y: hy - 0.5 } : hearthState(s, r) !== 'unseen' && known.some((k) => k.id === r.loc) ? pos(s, r.loc) : null;
    const ringG = sv('g', { class: 'ringlines' });
    const outer = HEARTHS.slice(1);
    outer.forEach((r, i) => {
      const nx = outer[(i + 1) % outer.length], a = at(r), c = at(nx);
      if (!a || !c) return;
      const both = hearthState(s, r) === 'lit' && hearthState(s, nx) === 'lit';
      ringG.append(sv('path', { d: `M${a.x} ${a.y}L${c.x} ${c.y}`, fill: 'none', stroke: both ? '#e07a2a' : '#4d473a', 'stroke-width': both ? 0.45 : 0.25, 'stroke-dasharray': both ? '' : '0.8 1.2', opacity: both ? 0.75 : 0.6 }));
    });
    const mid = at(HEARTHS[0]);
    if (mid) for (const r of outer) {
      const p = at(r);
      if (!p || hearthState(s, r) !== 'lit') continue;
      const hot = hearthState(s, HEARTHS[0]) === 'lit';
      ringG.append(sv('path', { d: `M${mid.x} ${mid.y}L${p.x} ${p.y}`, fill: 'none', stroke: hot ? '#c8692a' : '#4d473a', 'stroke-width': 0.2, 'stroke-dasharray': '0.4 0.9', opacity: hot ? 0.6 : 0.4 }));
    }
    svg.append(ringG);
    for (const r of HEARTHS) {
      const st = hearthState(s, r);
      if (st === 'unseen' || (r.loc && !known.some((k) => k.id === r.loc))) continue;
      const p = r.loc ? pos(s, r.loc) : { x: hx, y: hy - 0.5 };
      const g = sv('g', { class: `hearth ${st}` });
      if (st === 'lit') g.append(sv('circle', { cx: p.x, cy: p.y, r: 2.6, fill: '#e07a2a', opacity: 0.55, filter: 'url(#ember)' }));
      else g.append(sv('circle', { cx: p.x, cy: p.y, r: 2, fill: 'none', stroke: '#6b665a', 'stroke-width': 0.25 }));
      const keeper = r.loc && st === 'lit' ? keeperOf(s, r.loc) : null;
      g.append(sv('text', { x: p.x, y: p.y + 5, 'text-anchor': 'middle' }, keeper ? `${r.n} · ${shortOf(s, keeper)}` : r.n));
      svg.append(g);
    }
  }
  for (const l of known) {
    const p = pos(s, l.id);
    const g = sv('g', { class: `loc ${mapSel === l.id ? 'sel' : ''}` });
    g.append(sv('circle', { cx: p.x, cy: p.y, r: 4, fill: 'transparent' }));
    if (s.visited[l.id]) g.append(sv('circle', { cx: p.x, cy: p.y, r: 0.9, fill: mapSel === l.id ? '#d9903d' : '#cdbf9f' }));
    else g.append(sv('path', { d: `M${p.x - 0.9} ${p.y - 0.9}l1.8 1.8m0 -1.8l-1.8 1.8`, stroke: mapSel === l.id ? '#d9903d' : '#cdbf9f', 'stroke-width': 0.35 }));
    if (l.real && s.visited[l.id]) { const o = { x: l.ink.x * 1.25, y: l.ink.y }; g.append(sv('path', { d: `M${o.x - 1} ${o.y - 1}l2 2m0 -2l-2 2`, stroke: '#7a3b2c', 'stroke-width': 0.3 })); }
    g.append(sv('text', { x: p.x + (p.x > 95 ? -2 : 2), y: p.y - 1.6, 'text-anchor': p.x > 95 ? 'end' : 'start' }, l.name));
    g.addEventListener('click', () => { mapSel = mapSel === l.id ? null : l.id; render(); });
    svg.append(g);
  }
  const out: (HTMLElement | null)[] = [svg as unknown as HTMLElement];
  if (ring) out.push(ringStrip(s));
  // under the map, a box of fixed height: what you picked out fades in over what was there before, so nothing above it moves
  const pane: HTMLElement[] = [];
  if (!known.length) pane.push(h('p', { class: 'note' }, 'The forester inked very little. The rest you will have to walk.'));
  else if (!mapSel) pane.push(h('p', { class: 'note hint' }, 'Pick out a place on the map to see the ways there.'));
  const l = mapSel ? LOCATION[mapSel] : null;
  if (l && known.includes(l)) {
    const home2 = s.where.at === 'cabin' && !s.scene;
    // from another place: straight across the forest, between its events
    const here = s.where.at === 'loc' ? s.where.loc : null;
    const away = !!here && here !== l.id && s.scene === s.node && !s.talk;
    const canGo = home2 || away;
    const why = here === l.id ? 'You are here.' : here ? 'Only between events.' : 'Only from your own door.';
    const routes = here && here !== l.id ? routesOf(s, l).slice(0, 1) : routesOf(s, l);
    pane.push(h('div', { class: 'detail' }, h('h3', null, l.name), s.visited[l.id] ? h('p', null, l.blurb) : null,
      h('div', { class: 'meta' }, s.visited[l.id] ? `you have been here ${s.visited[l.id] === 1 ? 'once' : `${s.visited[l.id]} times`}` : 'you have not been here'),
      hearthLine(s, l.id),
      ...routes.map((rt) => h('div', { class: 'recipe' },
        h('div', null, here && here !== l.id ? 'Across the forest' : rt.name, h('span', { class: 'n', style: 'color:var(--dim);font-size:.85em' }, here && here !== l.id
          ? `  about ${Math.round(crossRouteMinutes(s, here, l.id, rt) / 6) / 10} h from ${LOCATION[here].name} · ${RISK[rt.risk]}`
          : `  about ${Math.round(routeMinutes(s, rt) / 6) / 10} h each way · ${RISK[rt.risk]}`)),
        h('div', { class: 'btns' }, (() => {
          const shut = closedWay(s, here && here !== l.id ? crossMinutes(here, l.id, rt) : rt.min);
          return b('Set out', () => { G.sheet = null; act(() => depart(s, l.id, rt.id)); }, canGo && !shut, shut ?? (canGo ? '' : why));
        })()),
        h('div', { class: 'need' }, here && here !== l.id ? 'Off the paths, straight through the trees by the map and the light.' : rt.desc,
          closedWay(s, here && here !== l.id ? crossMinutes(here, l.id, rt) : rt.min) ? h('span', { class: 'miss' }, ' · drifted shut since the blizzard') : null)))));
    const w = inv.packWeight(s), cap = inv.capacity(s);
    const light = inv.carriedLight(s);
    pane.push(h('p', { class: 'note', style: 'margin-top:12px' }, `You would carry ${kg(w)} of ${kg(cap)}. ${light ? `Your light: ${ITEM[light.id].name.toLowerCase()}.` : 'You carry no light.'} ${s.fire.heat >= 13 ? (s.fire.banked ? 'The fire is covered with ash and burning low.' : 'The fire is burning; cover it with ash if you will be gone long.') : 'The fireplace is cold.'}`));
    const res = Object.keys(s.npcs).filter((id) => s.npcs[id].status === 'home');
    if (res.length && home2) pane.push(h('div', { class: 'btns' }, b(s.companion ? `Go without ${shortOf(s, s.companion)}` : 'Going alone', () => act(() => game.askAlong(s, null)), !!s.companion),
      ...res.filter((id) => id !== s.companion).map((id) => b(`Ask ${shortOf(s, id)} along`, () => act(() => game.askAlong(s, id))))));
  }
  const key = mapSel ?? '';
  const now = h('div', { class: `pane${key !== paneKey && paneLast ? ' in' : ''}` }, ...pane);
  const info = h('div', { class: 'mapinfo' });
  if (key !== paneKey && paneLast) {
    // while the two panes cross, the box holds still with no scrollbar; then the old one goes, and a bar shows only if the new one is too long
    const old = paneLast;
    old.className = 'pane out'; info.classList.add('fading'); info.append(old);
    setTimeout(() => { old.remove(); info.classList.remove('fading'); }, 420);
  }
  info.append(now);
  paneKey = key; paneLast = now;
  out.push(info);
  return out;
}

// -------------------------------------------------------------------- journal
let tab = 'question';
let picks: string[] = [];
let linkNote = '';
const TABS: [string, string][] = [['question', 'questions'], ['fact', 'what you know'], ['place', 'places'], ['person', 'people'], ['object', 'things']];

function journal(s: GameState): (HTMLElement | null)[] {
  const rows = s.journal.filter((j) => JOURNAL[j.id]?.tab === tab).reverse();
  const out: (HTMLElement | null)[] = [chips(TABS.map(([k, l]) => [k, `${l} ${s.journal.filter((j) => JOURNAL[j.id]?.tab === k).length || ''}`] as [string, string]), tab, (k) => { tab = k; })];
  if (picks.length) {
    out.push(h('div', { class: 'detail', style: 'margin:0 0 12px;padding:0 0 10px;border-top:0;border-bottom:1px solid var(--line)' },
      h('div', { class: 'meta' }, `held side by side: ${picks.map((p) => JOURNAL[p]?.title).join('  +  ')}`),
      h('div', { class: 'btns' },
        b('See whether they join', () => {
          const [a, c] = picks;
          const done = s.links.some((k) => k === `${a}+${c}` || k === `${c}+${a}`);
          let ok = false;
          act(() => { ok = game.linkEntries(s, a, c); });
          const doubt = game.unsureEntry(s, a) || game.unsureEntry(s, c);
          linkNote = ok ? 'They join. Something follows from it.' : done ? 'You have already put these together.' : doubt ? "You wrote one of these when your head was bad. Check it at the house before you trust it." : 'Nothing joins them. Not yet, or not ever.';
          picks = []; render();
        }, picks.length === 2),
        b('Put them down', () => { picks = []; linkNote = ''; render(); }))));
  } else out.push(h('p', { class: 'note' }, linkNote || (s.journal.length > 5 ? `Pick any two entries to hold them side by side. Some things only mean something together. (${s.links.length} of ${JLINKS.length} joined.)` : '')));
  if (!rows.length) out.push(h('p', { class: 'note' }, 'Nothing written here yet.'));
  for (const j of rows) {
    const e = JOURNAL[j.id];
    out.push(h('div', { class: `jentry ${j.unsure ? 'unsure' : ''} ${picks.includes(j.id) ? 'sel' : ''}`, onclick: () => { linkNote = ''; picks = picks.includes(j.id) ? picks.filter((p) => p !== j.id) : [...picks, j.id].slice(-2); render(); } },
      h('b', null, e.title), h('span', { class: 'n', style: 'color:var(--faint);font-size:.8em' }, `  day ${j.day}${j.unsure ? ' · unsure' : ''}`), h('p', null, e.text)));
  }
  return out;
}

// --------------------------------------------------------------------- people
let giftFor: string | null = null;
const JOBS: Record<Job, string> = { rest: 'rest', wood: 'cut wood', forage: 'forage', water: 'carry water', cook: 'cook', mend: 'mend things', watch: 'keep watch at night', garden: 'tend the garden', fish: 'fish', trap: 'walk the snares' };
const mood = (bond: number): string => (bond < -20 ? 'cold toward you' : bond < 5 ? 'wary of you' : bond < 15 ? 'civil' : bond < 30 ? 'at ease with you' : bond < 50 ? 'warm toward you' : 'close to you');

function people(s: GameState): (HTMLElement | null)[] {
  const out: (HTMLElement | null)[] = [];
  const day = dayOf(s);
  const here = (id: string): boolean => isHere(s, id);
  const ids = NPCS.map((d) => d.id).filter((id) => s.npcs[id] && s.npcs[id].status !== 'unknown');
  const order = (id: string): number => (here(id) ? 0 : s.npcs[id].status === 'home' ? 1 : keptBy(s, id) ? 2 : s.npcs[id].status === 'met' ? 3 : 4);
  ids.sort((a, c) => order(a) - order(c));
  if (!ids.length) out.push(h('p', { class: 'note' }, 'You have met no one.'));
  for (const id of ids) {
    const n = npcOf(s, id), d = NPC[id];
    const present = here(id);
    const keeps = keptBy(s, id);
    const state = n.status === 'dead' ? 'dead' : n.status === 'gone' ? 'gone' : keeps ? `keeps the fire at ${HEARTHS.find((x) => x.loc === keeps)?.place}` : s.companion === id ? 'walking with you' : n.status === 'home' ? `lives here · day ${Math.max(1, day - n.since + 1)}` : isGuest(s, id) ? 'staying the night' : present ? 'at your fire' : 'met';
    const el = h('div', { class: 'person', style: n.status === 'dead' || n.status === 'gone' ? 'opacity:.5' : '' },
      h('h3', null, nameOf(s, id), h('small', null, state)),
      h('p', null, `${d.role}. ${d.desc}`),
      n.status === 'home' || present ? h('p', null, `${shortOf(s, id)} seems ${mood(n.bond)}.${n.hungry > 0 ? ' And hungry.' : ''}`) : null,
      n.mem.length ? h('ul', null, ...n.mem.slice(-5).map((m) => h('li', null, m))) : null);
    if (present && n.status !== 'dead') {
      el.append(h('div', { class: 'btns' },
        s.talk !== id ? b('Talk', () => { G.sheet = null; act(() => { beginTalk(s, id); s.scene = talkId(id); }); }, !s.scene) : null,
        b(giftFor === id ? 'Never mind' : 'Give something…', () => { giftFor = giftFor === id ? null : id; render(); }),
        n.status === 'home' && s.where.at === 'cabin' ? b(s.companion === id ? 'Ask to stay behind' : 'Ask along on the next walk', () => act(() => game.askAlong(s, s.companion === id ? null : id))) : null));
      if (giftFor === id) {
        const seen = new Set<string>();
        const items = inv.reach(s).filter((st) => { const it = ITEM[st.id]; if (it.unique || seen.has(st.id) || (it.v < 2 && !it.food)) return false; seen.add(st.id); return true; }).slice(0, 40);
        el.append(h('div', { class: 'chips', style: 'margin-top:8px' }, ...items.map((st) => h('button', { onclick: () => act(() => game.giveGift(s, id, st.id)) }, ITEM[st.id].name.toLowerCase()))));
      }
    }
    if (n.status === 'home' && s.where.at === 'cabin') el.append(h('div', { class: 'chips', style: 'margin:8px 0 0' }, h('span', { style: 'color:var(--faint)' }, 'by day:'), ...d.jobs.map((j) => h('button', { class: n.job === j ? 'on' : '', onclick: () => act(() => game.setJob(s, id, j)) }, JOBS[j] + (d.best === j ? ' *' : '')))));
    out.push(el);
  }
  return out;
}

// ---------------------------------------------------------------------- trade
let offer: { give: Record<string, number>; take: Record<string, number> } = { give: {}, take: {} };
let offerFor = '';
function trade(s: GameState): (HTMLElement | null)[] {
  const id = s.trade;
  if (!id) return [h('p', { class: 'note' }, 'No one to trade with.')];
  if (offerFor !== id) { offer = { give: {}, take: {} }; offerFor = id; }
  const bump = (side: Record<string, number>, k: string, d: number, max: number): void => { side[k] = Math.max(0, Math.min(max, (side[k] ?? 0) + d)); if (!side[k]) delete side[k]; render(); };
  const stock = stockOf(s, id);
  const mine = new Map<string, number>();
  for (const st of inv.reach(s)) if (sellPrice(s, id, st.id) > 0 && (st.c === undefined || st.c > 0) && !Object.values(s.equip).includes(st.id)) mine.set(st.id, (mine.get(st.id) ?? 0) + st.n);
  let gv = 0, tv = 0;
  for (const [k, n] of Object.entries(offer.give)) gv += sellPrice(s, id, k) * n;
  for (const [k, n] of Object.entries(offer.take)) tv += buyPrice(s, id, k) * n;
  const row = (k: string, n: number, price: number, side: Record<string, number>): HTMLElement =>
    h('div', { class: `row ${side[k] ? 'sel' : ''}` },
      h('button', { onclick: () => bump(side, k, 1, n), title: ITEM[k].desc }, `${ITEM[k].name} ×${n}`),
      h('span', { class: 'n' }, side[k] ? h('button', { onclick: () => bump(side, k, -1, n) }, `${side[k]} offered  −`) : `worth ${price}`));
  return [
    h('p', { class: 'note' }, `${nameOf(s, id)} lays things out. Nothing here has a price, only what each of you thinks it is worth.`),
    h('div', { class: 'cols' },
      h('div', null, h('h3', null, h('span', null, 'theirs'), h('span', null, `asking ${tv}`)), ...(stock.length ? stock.map(([k, n]) => row(k, n, buyPrice(s, id, k), offer.take)) : [h('p', { class: 'note' }, 'Nothing left.')])),
      h('div', null, h('h3', null, h('span', null, 'yours'), h('span', null, `offering ${gv}`)), ...[...mine].sort((a, c) => sellPrice(s, id, c[0]) - sellPrice(s, id, a[0])).map(([k, n]) => row(k, n, sellPrice(s, id, k), offer.give)))),
    h('div', { class: 'detail' },
      h('p', null, tv === 0 ? 'Choose what you want from them, then what you will part with.' : gv >= tv ? (gv - tv >= 3 ? 'They would take that gladly.' : 'They would take that.') : `Not enough. They want about ${tv - gv} more.`),
      h('div', { class: 'btns' },
        b('Shake on it', () => { act(() => { if (game.barter(s, id, offer.give, offer.take)) offer = { give: {}, take: {} }; }); }, tv > 0 && gv >= tv),
        b('Clear the table', () => { offer = { give: {}, take: {} }; render(); }),
        b('Enough trading', () => openSheet(null)))),
  ];
}

// ----------------------------------------------------------------------- menu
function slider(label: string, get: () => number, set: (v: number) => void): HTMLElement {
  const input = h('input', { type: 'range', min: 0, max: 100, value: Math.round(get() * 100) });
  input.addEventListener('input', () => { set(Number(input.value) / 100); store.saveSettings(G.settings); hooks.audioOn(); });
  return h('label', { class: 'opt' }, label, input);
}
const mixSlider = (label: string, key: 'ambience' | 'music' | 'effects'): HTMLElement => slider(label, () => G.settings[key], (v) => { G.settings[key] = v; });
const SOUND_LABEL: Record<store.SoundId, string> = { fire: 'Fire in the hearth', rainRoof: 'Rain on the roof', rainForest: 'Rain in the wood', forestDay: 'The wood by day', forestNight: 'The wood at night', crickets: 'Crickets', creak: 'Floorboards', walk: 'Footsteps in the wood', knock: 'Knocking', howl: 'Howling', door: 'The door' };
const toggle = (label: string, on: boolean, fn: () => void): HTMLElement => h('label', { class: 'opt' }, label, h('span', { class: 'btns', style: 'margin:0' }, b(on ? 'on' : 'off', fn)));

function menu(s: GameState): (HTMLElement | null)[] {
  const st = G.settings;
  const setv = (fn: () => void): (() => void) => () => { fn(); store.saveSettings(st); applySettings(); render(); };
  const out: (HTMLElement | null)[] = [];
  out.push(sec('sound'));
  out.push(toggle('Sound', st.audio, setv(() => { st.audio = !st.audio; if (st.audio) hooks.audioOn(); else hooks.audioOff(); })));
  if (st.audio) {
    out.push(mixSlider('Weather, fire and room', 'ambience'), mixSlider('Music', 'music'), mixSlider('Events', 'effects'));
    out.push(sec('each sound', 'within weather, fire and room'));
    for (const id of store.SOUND_IDS) out.push(slider(SOUND_LABEL[id], () => st.sounds[id], (v) => { st.sounds[id] = v; }));
  }
  out.push(sec('reading'));
  out.push(h('label', { class: 'opt' }, 'Text size', h('span', { class: 'btns', style: 'margin:0' }, b('smaller', setv(() => { st.textSize = Math.max(0.85, st.textSize - 0.08); })), b('larger', setv(() => { st.textSize = Math.min(1.4, st.textSize + 0.08); })))));
  out.push(toggle('Movement in the picture and text', st.motion, setv(() => { st.motion = !st.motion; })));
  out.push(toggle('Show how long things take', st.hints, setv(() => { st.hints = !st.hints; })));
  out.push(sec('keeping your place', `${s.mode} · day ${dayOf(s)}${s.deaths ? ` · ${s.deaths} deaths` : ''}`));
  out.push(h('p', { class: 'note' }, s.mode === 'permadeath' ? 'The game keeps itself as you go. In this mode there are no kept places to go back to.' : 'The game keeps itself at every dawn and whenever you leave or return. You can also keep a place by hand.'));
  if (s.mode !== 'permadeath') for (const id of ['slot1', 'slot2', 'slot3'] as store.SlotId[]) {
    const inf = store.info(id);
    out.push(h('div', { class: 'row' }, h('span', null, `Place ${id.slice(4)}`, h('span', { class: 'n' }, inf ? `  day ${inf.day}, ${new Date(inf.when).toLocaleDateString()}` : '  empty')),
      h('span', { class: 'btns', style: 'margin:0' },
        b('Keep here', () => { store.save(s, id); toast('kept'); render(); }, !s.scene || s.scene === 'hub', 'Not in the middle of something.'),
        inf ? b('Go back to it', () => { const r = store.load(id); if (r) { G.s = r; G.sheet = null; toast('returned'); render(); playStarted(r, st.audio); } }) : null)));
  }
  out.push(h('div', { class: 'btns', style: 'margin-top:10px' },
    b('Save to a file', () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([store.pack(s)], { type: 'application/json' })), download: `vatra-day-${dayOf(s)}.json` });
      document.body.append(a); a.click(); a.remove();
    }),
    b('Load from a file', () => {
      const f = h('input', { type: 'file', accept: '.json,application/json' });
      f.addEventListener('change', async () => {
        const text = await f.files?.[0]?.text();
        const r = text ? store.unpack(text) : null;
        if (!r) { toast('that file could not be read'); return; }
        G.s = r; G.sheet = null; store.save(r, 'auto'); toast('loaded'); render(); playStarted(r, st.audio);
      });
      f.click();
    }),
    b('Leave to the title', () => { store.save(s, 'auto'); G.sheet = null; render(); showTitle(); })));
  const seen = store.loadEndings();
  out.push(sec('endings', `${seen.length} of ${ENDINGS.length}`));
  const found = ENDINGS.filter((e) => seen.includes(e.id)).map((e) => e.title);
  if (found.length) out.push(h('p', { class: 'note' }, found.join('   ')));
  out.push(h('div', { class: 'btns' }, b('What the valley remembers', () => showHistory(() => { closeModal(); render(); }))));
  if (location.hostname === 'playvatra.com') out.push(h('p', { class: 'note' }, 'The site counts playthroughs and how far they get, without names or cookies, to make the game better.'));
  out.push(h('div', { class: 'credit-line' }, h('a', { href: 'https://cristiangabriel.dev', target: '_blank', rel: 'noopener' }, 'cristiangabriel.dev')));
  return out;
}

export function applySettings(): void {
  const st = G.settings;
  document.documentElement.style.setProperty('--scale', String(st.textSize));
  // Only the in-game setting decides. The OS reduce-motion flag is ignored on purpose:
  // Windows turns it on whenever "Animation effects" is off, which froze the scene there.
  document.body.classList.toggle('reduce', !st.motion);
}
