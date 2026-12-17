// Hidden developer panel: backtick, or ?dev in the address.
import { ENDINGS } from '../content/endings';
import { ENCOUNTERS, LOCATIONS, NPCS } from '../content/index';
import { ITEMS } from '../content/items';
import { RECIPES } from '../content/recipes';
import { UPGRADES } from '../content/upgrades';
import { emit } from '../engine/bus';
import { apply, discover, unlockFeature } from '../engine/fx';
import { dayOf, phaseOf } from '../engine/state';
import type { Feature, Trigger, Weather } from '../engine/types';
import { add } from '../systems/inv';
import { setNpc } from '../systems/npc';
import { eligible, startEncounter, wantedBeats } from '../systems/scenes';
import { advance, setWeather } from '../systems/world';
import { canWet, WET_SLOTS, wornStack } from '../systems/wet';
import { playTampered } from '../stats';
import { $, G, act, h, onRender, render } from '../ui/core';

let open = false;
let info = '';
const FEATURES: Feature[] = ['warmth', 'hunger', 'thirst', 'rest', 'mind', 'health', 'inventory', 'time', 'weather', 'outside', 'craft', 'cabin', 'people', 'map', 'journal', 'radio', 'cook', 'build', 'sleep', 'room', 'defence', 'well'];
const WX: Weather[] = ['clear', 'overcast', 'drizzle', 'rain', 'downpour', 'storm', 'mist', 'fog', 'wind', 'gale', 'frost', 'snow', 'blizzard', 'mild', 'still'];

export function initDev(): void { onRender(() => { if (open && !busy) draw(); }); }
let busy = false;
export function toggleDev(): void { open = !open; $('dev').classList.toggle('open', open); if (open) { if (G.playing) playTampered(G.s); draw(); } }

const pick = (label: string, opts: string[], fn: (v: string) => void): HTMLElement => {
  const sel = h('select', null, h('option', { value: '' }, label), ...opts.map((o) => h('option', { value: o }, o)));
  sel.addEventListener('change', () => { if (sel.value) fn(sel.value); sel.value = ''; draw(); });
  return sel;
};
const btn = (label: string, fn: () => void): HTMLElement => h('button', { onclick: () => { fn(); draw(); } }, label);

function draw(): void {
  if (!G.playing) { $('dev').replaceChildren(h('pre', null, 'start a game first')); return; }
  const s = G.s;
  const run = (fn: () => void): void => { busy = true; act(fn); busy = false; };
  $('dev').replaceChildren(
    h('div', null,
      btn('+1h', () => run(() => advance(s, 60))), btn('+6h', () => run(() => advance(s, 360))),
      btn('next dawn', () => run(() => advance(s, ((1440 + 365 - (s.t % 1440)) % 1440) || 1440))),
      btn('+5 days', () => run(() => { for (let i = 0; i < 5 && !s.flags['dead']; i++) { for (const k of ['food', 'water', 'warmth', 'rest'] as const) s.stats[k] = 90; advance(s, 1440); } })),
      btn('mend me', () => run(() => { for (const k of Object.keys(s.stats) as (keyof typeof s.stats)[]) s.stats[k] = 95; s.ailments = []; s.fire.heat = 60; })),
      btn('all features', () => run(() => { for (const f of FEATURES) unlockFeature(s, f); s.flags['stoked'] = true; s.flags['found_stream'] = true; })),
      btn('whole map', () => run(() => { for (const l of LOCATIONS) discover(s, l.id); unlockFeature(s, 'map'); })),
      btn('all recipes', () => run(() => { for (const r of RECIPES) if (!s.recipes.includes(r.id)) s.recipes.push(r.id); })),
      btn('all upgrades', () => run(() => { for (const u of UPGRADES) if (!s.cabin.upgrades.includes(u.id)) s.cabin.upgrades.push(u.id); })),
      btn('starter kit', () => run(() => { for (const [id, n] of [['hatchet', 1], ['folding_knife', 1], ['matches', 10], ['birch_log', 20], ['clean_water', 10], ['canned_beans', 6], ['rope', 2], ['tallow_lamp', 1], ['board', 8], ['nails', 30], ['hammer', 1]] as [string, number][]) { try { add(s, id, n, { quiet: true }); } catch { /* id absent */ } } })),
      btn('soak me', () => run(() => { for (const [slot] of WET_SLOTS) { const st = wornStack(s, slot); if (st && canWet(ITEMS.find((d) => d.id === st.id))) st.wet = 90; } })),
      btn('close scene', () => run(() => { s.scene = null; s.talk = null; s.trade = null; })),
      btn('kill fire', () => run(() => { s.fire.fuel = []; s.fire.coals = 0; s.fire.heat = 0.3; s.flags['stoked'] = true; advance(s, 10); })),
      btn('dark +12h', () => run(() => { if (s.vars['dark_since'] !== undefined) { s.vars['dark_since'] -= 720; advance(s, 10); } })),
    ),
    h('div', null,
      pick('weather', WX, (v) => run(() => setWeather(s, v as Weather))),
      pick('give item', ITEMS.map((i) => i.id).sort(), (v) => run(() => add(s, v, 1))),
      pick('encounter', ENCOUNTERS.map((e) => e.id).sort(), (v) => run(() => startEncounter(s, v))),
      pick('npc joins', NPCS.map((n) => n.id), (v) => run(() => setNpc(s, v, 'join'))),
      pick('npc talk', NPCS.map((n) => n.id), (v) => run(() => apply(s, [{ t: 'talk', id: v }, { t: 'log', text: `(${v})` }]))),
      pick('ending', ENDINGS.map((e) => e.id), (v) => run(() => apply(s, [{ t: 'ending', id: v }]))),
      pick('cue', ['flash', 'figure', 'eyes', 'stag', 'knock', 'moths', 'shadow', 'bluefire', 'lightfar', 'shake'], (v) => emit({ type: 'cue', id: v })),
      pick('sound', ['knock3', 'creak', 'floor', 'door','bell', 'thunder', 'owl', 'wolf', 'static', 'voice', 'musicbox', 'whistle', 'steps', 'drip', 'crack', 'birds', 'silence', 'train', 'breath', 'scratch'], (v) => emit({ type: 'sound', id: v })),
      pick('why not?', ['cabin', 'night', 'dawn', 'travel', 'forage', 'radio', 'home'], (v) => {
        const ok = ENCOUNTERS.filter((e) => eligible(s, e, v as Trigger, ['forest']));
        info = `dark stage ${s.vars['dark_stage'] ?? 0} · streak ${s.vars['flame_streak'] ?? 0}\n${v}: ${ok.length} eligible of ${ENCOUNTERS.filter((e) => e.trig === v).length}\nwanted beats: ${wantedBeats(s).join(', ')}\n${ok.map((e) => `${e.id} [${e.beats.join('/')}] w${e.w}`).join('\n')}`;
      }),
      btn('die', () => run(() => apply(s, [{ t: 'die', cause: 'cold' }]))),
      btn('flags', () => { info = Object.keys(s.flags).filter((k) => !k.startsWith('o:')).join(' ') + '\n' + JSON.stringify(s.vars); }),
      btn('state', () => { info = JSON.stringify({ stats: s.stats, fire: s.fire, director: s.director, where: s.where, scene: s.scene, talk: s.talk, sched: s.sched, npcs: s.npcs }, null, 1); }),
    ),
    h('pre', null, `seed ${s.seed} · day ${dayOf(s)} ${phaseOf(s)} · tension ${Math.round(s.director.tension)} · scene ${s.scene ?? '-'}\n${info}`),
  );
}
export { render };
