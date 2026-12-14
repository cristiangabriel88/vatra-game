// Development only: a panel for driving the scene by hand. It works on a copy of the game state,
// so nothing done here touches the real game. Loaded from main.ts only in dev builds (F2, or ?scene).
import { LOCATION, NPCS } from '../content/index';
import { ITEMS } from '../content/items';
import { MARKS } from '../content/marks';
import { UPGRADES } from '../content/upgrades';
import { emit } from '../engine/bus';
import type { GameState, Weather } from '../engine/types';
import { G, h, render } from '../ui/core';
import { sceneDebug, sceneHots } from './engine';
import { INDOOR } from './outdoor';

const WX: Weather[] = ['clear', 'overcast', 'drizzle', 'rain', 'downpour', 'storm', 'mist', 'fog', 'wind', 'gale', 'frost', 'snow', 'blizzard', 'mild', 'still'];
// where the picture is: the cabin, any place, or the country on a way of each kind
const WAYS = ['forest', 'deep', 'rail', 'water', 'road', 'ridge'];
const PLACES = ['cabin', ...Object.values(LOCATION).filter((l) => !INDOOR.includes(l.kind)).map((l) => l.id).sort(), ...WAYS.map((w) => `way:${w}`)];
const o = {
  on: false, place: 'cabin', heat: 40, hour: 0, wx: 'clear' as Weather, winter: false, banked: false, barred: false, ash: false, sillLamp: false, lampsLit: true,
  logs: 6, sticks: 4, kindling: 3, paper: 2, coal: 0, windows: 58, door: 72, roof: 52, walls: 60, chimney: 60, soot: 30, ashes: 3, mind: 80,
  objects: [] as string[], marks: [] as string[], ups: [] as string[], stored: [] as string[], people: [] as string[], hots: false,
};
let box: HTMLElement | null = null, overlay: HTMLElement | null = null, stat: HTMLElement | null = null;

function transform(s: GameState): GameState {
  const c = structuredClone(s);
  c.where = whereOf(o.place); c.scene = null;
  c.t = ((o.winter ? 30 : 3) * 24 + o.hour) * 60; c.weather = o.wx; c.stats.mind = o.mind;
  c.fire.heat = o.heat; c.fire.banked = o.banked; c.fire.soot = o.soot; c.fire.ash = o.ashes;
  c.fire.fuel = o.heat >= 13 ? Array.from({ length: 1 + Math.floor(o.heat / 34) }, () => ({ id: 'birch_log', left: 60, total: 90, lit: 1 })) : [];
  c.fire.coals = o.heat <= 0 ? 0 : o.heat < 13 ? o.heat * 5 : 80;
  c.cabin.barred = o.barred; c.cabin.ashLine = o.ash; c.cabin.windowLamp = o.sillLamp;
  c.cabin.parts = { ...c.cabin.parts, windows: o.windows, door: o.door, roof: o.roof, walls: o.walls, chimney: o.chimney };
  c.cabin.upgrades = [...o.ups]; c.cabin.marks = o.marks.map((id) => ({ id, day: 1 }));
  c.stash = [];
  const put = (id: string, n: number): void => { if (n > 0) c.stash.push({ id, n }); };
  put('birch_log', o.logs); put('branches', o.sticks); put('twigs', o.kindling); put('newspaper', o.paper); put('coal', o.coal);
  c.cabin.placed = []; c.cabin.lights = {};
  for (const id of o.stored) put(id, ITEMS.find((x) => x.id === id)?.dur ? 1 : 3);
  // residents at home and at work in the room (a job they do indoors), so they can be seen
  c.npcs = {}; c.talk = null;
  for (const id of o.people) c.npcs[id] = { status: 'home', bond: 5, job: 'rest', mem: [], since: 0, hungry: 0 };
  o.people.forEach((id, i) => { c.npcs[id].job = (['mend', 'cook', 'rest', 'watch'] as const)[i % 4]; });
  for (const id of o.objects) {
    const d = ITEMS.find((x) => x.id === id);
    if (d?.light) { c.stash.push({ id, n: 1, c: 80 }); if (o.lampsLit) c.cabin.lights[id] = true; } else if (d) c.cabin.placed.push(id);
  }
  return c;
}

function whereOf(place: string): GameState['where'] {
  if (place === 'cabin') return { at: 'cabin' };
  if (!place.startsWith('way:')) return { at: 'loc', loc: place };
  // a route of that kind and no stronger one: rail beats water beats road beats ridge beats deep
  const tag = place.slice(4), order = ['rail', 'water', 'road', 'ridge', 'deep'], above = order.slice(0, Math.max(0, order.indexOf(tag)));
  for (const l of Object.values(LOCATION)) for (const r of l.routes) {
    const tags = r.tags ?? [], fits = tag === 'forest' ? !order.some((t) => tags.includes(t)) : tags.includes(tag) && !above.some((t) => tags.includes(t));
    if (fits) return { at: 'travel', to: l.id, route: r.id, leg: 1, legs: 3, back: false };
  }
  return { at: 'cabin' };
}

function refresh(): void {
  sceneDebug.transform = o.on ? transform : null;
  if (G.playing) render();
}
const row = (label: string, ...kids: (Node | string)[]): HTMLElement => h('label', { style: 'display:flex;gap:6px;align-items:center;margin:1px 0' }, h('span', { style: 'width:74px;flex:none' }, label), ...kids);
function slider<K extends keyof typeof o>(key: K, min: number, max: number, step = 1): HTMLElement {
  const out = h('span', null, String(o[key]));
  const el = h('input', { type: 'range', min, max, step, value: o[key], style: 'flex:1' });
  el.addEventListener('input', () => { (o[key] as number) = Number(el.value); out.textContent = el.value; refresh(); });
  return row(key, el, out);
}
function check<K extends keyof typeof o>(key: K, label: string = key, after?: () => void): HTMLElement {
  const el = h('input', { type: 'checkbox' }); el.checked = !!o[key];
  el.addEventListener('change', () => { (o[key] as boolean) = el.checked; refresh(); after?.(); });
  return h('label', { style: 'margin-right:8px;white-space:nowrap' }, el, ' ', label);
}
function many(key: 'objects' | 'marks' | 'ups' | 'stored' | 'people', label: string, opts: string[]): HTMLElement {
  const sel = h('select', null, h('option', { value: '' }, `add ${label}…`), ...opts.map((x) => h('option', { value: x }, x)));
  const list = h('span', { style: 'color:#8a8' });
  const show = (): void => { list.textContent = o[key].join(', ') || '(none)'; };
  sel.addEventListener('change', () => { if (sel.value && !o[key].includes(sel.value)) o[key].push(sel.value); sel.value = ''; show(); refresh(); });
  const clear = h('button', { onclick: () => { o[key].length = 0; show(); refresh(); } }, 'clear');
  show();
  return h('div', null, sel, clear, ' ', list);
}

function build(): HTMLElement {
  const place = h('select', null, ...PLACES.map((x) => h('option', { value: x }, x)));
  place.addEventListener('change', () => { o.place = place.value; refresh(); });
  const wx = h('select', null, ...WX.map((x) => h('option', { value: x }, x)));
  wx.addEventListener('change', () => { o.wx = wx.value as Weather; refresh(); });
  const view = h('select', null, ...['final', 'colour', 'relief', 'light only', 'fire-shadow mask'].map((x, i) => h('option', { value: i }, x)));
  view.addEventListener('change', () => { sceneDebug.view = Number(view.value); });
  const cue = (id: string): HTMLElement => h('button', { onclick: () => emit({ type: 'cue', id }) }, id === 'flash' ? 'lightning' : id);
  const fx = h('input', { type: 'checkbox' }); fx.checked = true; fx.addEventListener('change', () => { sceneDebug.effects = fx.checked; });
  const inst = h('input', { type: 'checkbox' }); inst.addEventListener('change', () => { sceneDebug.instant = inst.checked; });
  const qual = h('select', null, ...['auto', 'low', 'middle', 'full'].map((x, i) => h('option', { value: i - 1 }, x)));
  qual.addEventListener('change', () => { sceneDebug.quality = Number(qual.value); });
  stat = h('pre', { style: 'margin:4px 0 0;color:#8a8' });
  const showable = ITEMS.filter((x) => x.comfort || x.light).map((x) => x.id).sort();
  return h('div', { id: 'scene-inspector', style: 'position:fixed;right:8px;bottom:8px;z-index:61;width:330px;max-height:86vh;overflow:auto;background:#000d;border:1px solid #444;padding:8px;font:12px/1.5 ui-monospace,monospace;color:#9c9' },
    h('div', { style: 'color:#cfc;margin-bottom:4px' }, 'scene inspector · works on a copy of the state'),
    check('on', 'override the game state'),
    row('place', place), slider('heat', 0, 100), slider('hour', 0, 23.5, 0.5), row('weather', wx),
    h('div', null, check('winter'), check('banked'), check('barred'), check('ash', 'ash line'), check('sillLamp', 'window lamp'), check('lampsLit', 'lamps lit')),
    slider('logs', 0, 30), slider('sticks', 0, 20), slider('kindling', 0, 30), slider('paper', 0, 12), slider('coal', 0, 20),
    slider('windows', 0, 100), slider('door', 0, 100), slider('roof', 0, 100), slider('walls', 0, 100), slider('chimney', 0, 100), slider('soot', 0, 100), slider('ashes', 0, 40), slider('mind', 0, 100),
    many('objects', 'object', showable), many('stored', 'stored thing', ITEMS.filter((x) => !x.light && !x.fuel).map((x) => x.id).sort()),
    many('ups', 'upgrade', UPGRADES.map((x) => x.id)), many('marks', 'trace', Object.keys(MARKS)), many('people', 'resident', NPCS.map((x) => x.id)),
    h('div', null, ...['flash', 'figure', 'eyes', 'stag', 'knock', 'moths', 'shadow', 'bluefire', 'lightfar', 'shake'].map(cue)),
    row('layer', view), row('quality', qual),
    h('div', null, h('label', { style: 'margin-right:8px' }, fx, ' effects'), h('label', { style: 'margin-right:8px' }, inst, ' no easing'), check('hots', 'show hotspots', drawHots)),
    stat,
  );
}

function drawHots(): void {
  overlay?.remove(); overlay = null;
  if (!o.hots || !box) return;
  overlay = h('div', { style: 'position:absolute;inset:0;pointer-events:none;z-index:2' },
    ...sceneHots().map((t) => h('div', { style: `position:absolute;left:${t.fx * 100}%;top:${t.fy * 100}%;width:${t.fw * 100}%;height:${t.fh * 100}%;outline:1px solid #6f6a;font:9px monospace;color:#9f9;overflow:hidden` }, t.target)));
  document.getElementById('stage')?.append(overlay);
}

export function toggleInspector(): void {
  if (box) { box.remove(); box = null; o.on = false; o.hots = false; refresh(); drawHots(); return; }
  box = build();
  document.body.append(box);
}
setInterval(() => {
  if (!box || !stat) return;
  stat.textContent = `${sceneDebug.fps.toFixed(0)} fps · frame ${sceneDebug.ms.toFixed(1)} ms · repaint ${sceneDebug.paintMs.toFixed(0)} ms · quality ${['low', 'middle', 'full'][sceneDebug.level]}`;
  if (o.hots) drawHots();
}, 500);
window.addEventListener('keydown', (e) => { if (e.key === 'F2') { e.preventDefault(); toggleInspector(); } });
if (new URLSearchParams(location.search).has('scene')) toggleInspector();
