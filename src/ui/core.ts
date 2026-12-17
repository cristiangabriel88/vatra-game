// Interface core: the one live game, the action wrapper, modal flow (title, death, endings), toasts.
import { DEATHS, ENDING } from '../content/endings';
import { ITEM } from '../content/items';
import { JOURNAL, LOCATION } from '../content/index';
import { emit, on } from '../engine/bus';
import { loadHistory, noteRun } from '../engine/history';
import * as store from '../engine/save';
import { showHistory } from './history';
import { dayOf, feed, newGame } from '../engine/state';
import type { GameState, Mode } from '../engine/types';
import { resolveText } from '../engine/cond';
import { afterCabin, begin } from '../game';
import { deathScar } from '../systems/dark';
import { beginAct, enterScene } from '../systems/scenes';
import { playLeft, playNoted, playStarted } from '../stats';

export type SheetId = 'pack' | 'make' | 'cabin' | 'map' | 'journal' | 'people' | 'trade' | 'menu';

export const G = {
  s: null as unknown as GameState,
  settings: store.loadSettings(),
  sheet: null as SheetId | null,
  deathCause: '',
  fresh: new Set<string>(),
  playing: false,
};

type Tag = keyof HTMLElementTagNameMap;
type Kid = Node | string | null | undefined | false;
export function h<K extends Tag>(tag: K, attrs: Record<string, unknown> | null = null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'disabled') (el as HTMLButtonElement).disabled = true;
    else el.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid) el.append(kid);
  return el;
}
export const $ = (id: string): HTMLElement => document.getElementById(id)!;

const renderers: (() => void)[] = [];
export const onRender = (f: () => void): void => { renderers.push(f); };
export function render(): void { if (G.playing) for (const f of renderers) f(); }

export function toast(text: string, onClick?: () => void): void {
  const box = $('toast');
  const d = h('div', null, text);
  if (onClick) { d.classList.add('click'); d.addEventListener('click', () => { onClick(); d.remove(); }); }
  box.append(d);
  while (box.children.length > 3) box.firstChild!.remove();
  setTimeout(() => d.remove(), 4600);
}

/** You cross the room: sometimes the floorboards answer. */
export function stir(chance = 0.4): void {
  if (G.s?.where.at === 'cabin' && Math.random() < chance) emit({ type: 'sound', id: 'floor' });
}

/** Run a game verb, then let the house react, check for death and endings, save, and redraw. */
export function act(fn: () => void): void {
  const s = G.s;
  if (!s || s.flags['dead'] || s.ended) return;
  const t0 = s.t, day0 = s.lastDay;
  beginAct();
  try {
    fn();
    if (s.talk && !s.scene) s.scene = `talk:${s.talk}`;
    if (!s.flags['dead'] && !s.ended && s.where.at === 'cabin' && !s.scene && !s.talk) afterCabin(s, s.t - t0);
    if (!s.flags['dead'] && !s.ended && s.where.at === 'loc' && !s.scene && !s.talk) enterScene(s, s.node ?? LOCATION[s.where.loc].start);
  } catch (err) {
    console.error(err);
    s.scene = null; s.talk = null;
    feed(s, 'For a moment the world loses its place. You steady yourself.', 'q');
  }
  if (s.flags['dead']) { render(); showDeath(); return; }
  if (s.ended) { render(); showEnding(); return; }
  if (s.trade) G.sheet = 'trade';
  else if (G.sheet === 'trade') G.sheet = null;
  if (s.where.at !== 'cabin' && (G.sheet === 'cabin' || G.sheet === 'map')) G.sheet = null;
  if (s.lastDay !== day0) { store.save(s, 'dawn'); noteRun(s); playNoted(s, 'dawn', G.settings.audio); toast(`day ${dayOf(s)}`); }
  store.save(s, 'auto');
  render();
}

// ------------------------------------------------------------------- modal
export function modal(...kids: Kid[]): HTMLElement {
  const m = $('modal');
  m.replaceChildren(h('div', { class: 'box' }, ...kids));
  m.classList.remove('open', 'title');
  void m.offsetWidth;
  m.classList.add('open');
  return m;
}
export const closeModal = (): void => { $('modal').classList.remove('open'); };
const choice = (label: string, sub: string, fn: () => void): HTMLElement =>
  h('button', { onclick: fn }, label, sub ? h('small', null, sub) : null);

// closing or reloading the page keeps where you are, even mid-conversation
globalThis.addEventListener?.('pagehide', () => {
  const s = G.s;
  if (G.playing && s && !s.flags['dead'] && !s.ended) store.save(s, 'auto');
});

export const hooks = { audioOn: (): void => {}, audioOff: (): void => {}, started: (): void => {} };

function start(s: GameState): void {
  G.s = s; G.playing = true; G.sheet = null; G.deathCause = '';
  closeModal();
  hooks.started();
  render();
  playStarted(s, G.settings.audio);
}

export function newRun(mode: Mode): void {
  const s = newGame((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0, mode);
  s.endings = store.loadEndings();
  begin(s);
  store.save(s, 'dawn'); store.save(s, 'auto');
  noteRun(s);
  start(s);
}
export function resume(slot: store.SlotId): boolean {
  const s = store.load(slot);
  if (!s) return false;
  delete s.flags['outdoors'];
  if (s.flags['dead'] || s.ended) { s.ended = null; }
  start(s);
  return true;
}

// five taps on the title, one after another, open the author's statistics (public/stats.html, behind a passphrase)
let knocks: number[] = [];
function knock(): void {
  const now = Date.now();
  knocks = [...knocks.filter((t) => now - t < 3000), now];
  if (knocks.length >= 5) { knocks = []; if (location.protocol.startsWith('http')) location.href = '/stats.html'; }
}

/** The author's two links, at the foot of the title and of the menu. */
export const credits = (): HTMLElement[] => [
  h('a', { href: 'https://ko-fi.com/s/1bd08ce885', target: '_blank', rel: 'noopener' }, 'support the game on Ko-fi'),
  h('a', { href: 'https://cristiangabriel.dev', target: '_blank', rel: 'noopener' }, 'cristiangabriel.dev'),
];

export function showTitle(): void {
  G.playing = false;
  playLeft();
  const auto = store.info('auto');
  const seen = store.loadEndings();
  const listen = h('button', {
    class: 'listen',
    onclick: () => {
      G.settings.audio = !G.settings.audio; store.saveSettings(G.settings);
      if (G.settings.audio) hooks.audioOn(); else hooks.audioOff();
      listen.firstChild!.textContent = G.settings.audio ? 'Sound is on' : 'Sound is off';
    },
  }, G.settings.audio ? 'Sound is on' : 'Sound is off', h('small', null, 'Best with headphones.'));
  const manual = (['slot1', 'slot2', 'slot3'] as store.SlotId[]).map((id) => store.info(id)).filter(Boolean) as store.SlotInfo[];
  const m = modal(
    h('h1', { onclick: knock }, 'VATRA'),
    h('div', { class: 'sub' }, 'the listening woods'),
    h('div', { class: 'choices' },
      auto ? choice('Continue', `Day ${auto.day}, ${auto.mode}`, () => { resume('auto') || newRun('forgiving'); }) : null,
      ...manual.map((m, i) => choice(`Kept place ${i + 1}`, `Day ${m.day}, ${m.mode}`, () => { resume(m.id); })),
      (() => { const bt = choice(auto ? 'Begin again' : 'Wake', 'If you die, you wake at the last dawn. Something small will be different.', () => newRun('forgiving')); if (auto || manual.length) bt.classList.add('gap'); return bt; })(),
      choice('Wake, and be careful', 'Harsher cold, leaner woods. Death still returns you to the last dawn.', () => newRun('hard')),
      choice('Wake once', 'One life. Death ends the story and takes the save with it.', () => newRun('permadeath')),
      loadHistory().length ? (() => { const bt = choice('What the valley remembers', 'Every time you have woken here, and what came of it.', () => showHistory(showTitle)); bt.classList.add('gap'); return bt; })() : null,
      listen,
    ),
    seen.length ? h('div', { class: 'foot' }, `Endings found: ${seen.length} of 7.`) : null,
  );
  // the title is black from the first frame: no fading the scene out behind it, only the words come up
  m.classList.add('title');
  m.append(h('div', { class: 'credit' }, ...credits()));
}

export function showDeath(): void {
  const s = G.s;
  const c = G.deathCause;
  const line = DEATHS[c] ?? (c ? (/^[A-Z]/.test(c) ? c : `You ${c}`) + (/[.!?]$/.test(c) ? '' : '.') : 'The valley keeps you.');
  const perm = s.mode === 'permadeath';
  noteRun(s, perm ? { over: true, cause: c } : {});
  playNoted(s, 'death', G.settings.audio, c || 'unknown');
  if (perm) { for (const k of ['auto', 'dawn', 'backup'] as store.SlotId[]) store.wipe(k); }
  modal(
    h('h2', null, perm ? 'The fire goes out' : 'Dark'),
    h('p', null, line),
    h('p', { class: 'sub' }, `Day ${dayOf(s)}.`),
    h('div', { class: 'choices' },
      perm ? null : choice('Wake at the last dawn', 'It was a dream. Most of it.', () => {
        const r = store.load('dawn') ?? newGame(s.seed, s.mode);
        if (!r.feed.length) begin(r);
        r.deaths = s.deaths + 1;
        r.endings = s.endings;
        r.flags['deathmark_pending'] = true;
        deathScar(s, r);
        delete r.flags['dead']; delete r.flags['outdoors'];
        r.rng = (r.rng ^ Math.imul(r.deaths, 2654435761)) >>> 0;
        const st = r.stats;
        const floor = s.mode === 'forgiving' ? 45 : 25;
        for (const k of ['food', 'water', 'warmth', 'rest'] as const) st[k] = Math.max(st[k], floor);
        st.health = Math.max(st.health, s.mode === 'forgiving' ? 60 : 35);
        st.mind = Math.max(st.mind, 30);
        if (r.fire.heat < 8) { r.fire.heat = 8; r.fire.coals = Math.max(r.fire.coals, 40); }
        // you wake in your own bed, whatever the morning's save was in the middle of
        if (r.where.at !== 'cabin') { r.where = { at: 'cabin' }; r.node = null; r.companion = null; }
        r.scene = null; r.talk = null; r.trade = null; r.queue = [];
        r.sleepDebt = 0;
        feed(r, 'You wake with your heart pounding. Grey light. You remember the end clearly: how you died. The rest of the dream is already going.', 'q');
        // the notch is there at once, not a morning later
        r.vars['dawn_evt'] = r.lastDay;
        r.flags['woke'] = true;
        enterScene(r, 'story.deathmark');
        store.save(r, 'auto');
        start(r);
      }),
      choice('Leave the valley', 'Back to the beginning.', showTitle),
    ),
  );
}

export function showEnding(): void {
  const s = G.s;
  const e = ENDING[s.ended ?? ''];
  store.recordEnding(s.ended ?? '');
  noteRun(s);
  playNoted(s, 'ending', G.settings.audio);
  modal(
    h('h2', null, e?.title ?? 'An ending'),
    ...(e?.text ?? []).map((t) => resolveText(s, t)).filter(Boolean).map((t) => h('p', null, t)),
    h('div', { class: 'choices' },
      ...(e?.stay ? [choice(e.stay.label, e.stay.desc, () => {
        s.ended = null; s.flags['endless'] = true;
        if (dayOf(s) >= 25) s.flags['thaw_next'] = true;
        s.where = { at: 'cabin' }; s.scene = null; s.node = null; s.talk = null; s.trade = null;
        feed(s, 'It is an ordinary morning, and the fire needs wood.', 'q');
        store.save(s, 'auto');
        start(s);
      })] : []),
      choice('Begin again', '', showTitle),
    ),
    h('div', { class: 'foot' }, `Day ${dayOf(s)}. Endings found: ${store.loadEndings().length} of 7.`),
  );
}

// ------------------------------------------------------------- bus → interface
on((e) => {
  if (e.type === 'death') G.deathCause = e.cause;
  else if (e.type === 'toast') toast(e.text);
  else if (e.type === 'journal' && G.playing) { G.fresh.add('journal'); toast(`journal · ${JOURNAL[e.id]?.title ?? ''}`.toLowerCase(), () => { G.sheet = 'journal'; G.fresh.delete('journal'); render(); }); }
  else if (e.type === 'feature') {
    const map: Record<string, SheetId> = { inventory: 'pack', craft: 'make', cabin: 'cabin', map: 'map', people: 'people', journal: 'journal' };
    if (map[e.k]) G.fresh.add(map[e.k]);
  }
});
