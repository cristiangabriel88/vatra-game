// Flow explorer: walks every encounter, every location and every person's conversation from several
// prepared states, taking every choice to a bounded depth, and fails on what a player would hit as a bug:
// an exception, a stuck screen (a scene that is open but offers nothing to pick), or a scene id that does
// not exist. It also lists the choices it never saw offered, which points at impossible conditions.
// npm run explore [-- --depth=8 --nodes=300 --report]
import { writeFileSync } from 'node:fs';
import { ENCOUNTERS, LOCATIONS, NPCS, SCENES } from '../src/content/index';
import { DAY, newGame } from '../src/engine/state';
import type { GameState } from '../src/engine/types';
import * as game from '../src/game';
import { add } from '../src/systems/inv';
import { beginTalk, npcOf } from '../src/systems/npc';
import { test as cond, resolveText, textHash } from '../src/engine/cond';
import { RING } from '../src/content/hearths';
import { keepAt } from '../src/systems/npc';
import { choicesOf, choose, enterScene, getScene } from '../src/systems/scenes';

const arg = (k: string, d: number): number => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d);
const DEPTH = arg('depth', 7);
const NODES = arg('nodes', 250);
const REPORT = process.argv.includes('--report');

export interface Problem { root: string; path: string[]; what: string }

/** A playable state on day d at hour h, with a lit fire, decent stats and a useful pack. */
export function prepared(seed: number, d: number, h: number, extra: (s: GameState) => void = () => {}): GameState {
  const s = newGame(seed, 'forgiving');
  game.begin(s);
  s.flags['stoked'] = true;
  s.t = (d - 1) * DAY + Math.round(h * 60); s.lastDay = d;
  for (const k of ['food', 'water', 'warmth', 'health', 'mind', 'rest'] as const) if (k in s.stats) s.stats[k as keyof typeof s.stats] = 80;
  for (const id of ['folding_knife', 'hunting_knife', 'matches', 'candle', 'salt', 'ash', 'tobacco', 'bread', 'clean_water', 'birch_log', 'kindling', 'bandage']) {
    try { add(s, id, 3); } catch { /* an item that does not exist in this build */ }
  }
  extra(s);
  return s;
}

const clone = (s: GameState): GameState => structuredClone(s);

/** Take every path from the open scene to depth DEPTH, at most NODES states. */
export function walk(root: string, start: GameState, seen: Set<string>, problems: Problem[], forced = false): number {
  let nodes = 0;
  const stack: { s: GameState; path: string[] }[] = [{ s: start, path: [] }];
  while (stack.length && nodes < NODES) {
    const { s, path } = stack.pop()!;
    nodes++;
    if (!s.scene || s.flags['dead'] || s.ended) continue;
    const id = s.scene;
    const sc = getScene(s, id);
    if (!sc) { problems.push({ root, path, what: `scene '${id}' is open but does not exist` }); continue; }
    const shown = choicesOf(s, id);
    for (const x of shown) seen.add(`${id}|${x.c.label}`);
    const usable = shown.filter((x) => x.ok);
    if (!usable.length) { if (!forced) problems.push({ root, path, what: `stuck in '${id}': ${shown.length ? 'every choice is blocked' : 'no choice offered'}` }); continue; }
    if (path.length >= DEPTH) continue;
    for (const x of usable) {
      const n = clone(s);
      try { choose(n, id, x.i); } catch (e) {
        problems.push({ root, path: [...path, `${id} > ${x.c.label}`], what: `throws: ${(e as Error).message}` });
        continue;
      }
      stack.push({ s: n, path: [...path, `${id} > ${x.c.label}`] });
    }
  }
  return nodes;
}

/** Every root the explorer starts from: encounters at fitting moments, locations, and each person at several stages. */
export function roots(): { name: string; make: () => GameState; forced?: boolean }[] {
  const out: { name: string; make: () => GameState; forced?: boolean }[] = [];
  const hourFor: Record<string, number> = { night: 2, dawn: 6, cabin: 14, travel: 11, forage: 11, radio: 21, manual: 14 };
  for (const e of ENCOUNTERS) {
    for (const [d, seed] of [[6, 3], [30, 11]] as const) {
      out.push({ name: `enc ${e.id} d${d}`, make: () => {
        const s = prepared(seed, d, hourFor[e.trig] ?? 12, (x) => { if (e.trig === 'night' || e.trig === 'dawn') x.flags['woke'] = true; });
        if (e.trig === 'travel') { const l = LOCATIONS[0]; s.where = { at: 'travel', to: l.id, route: l.routes[0].id, leg: 0, legs: 2, back: false }; }
        // a follow-up or chained event opens only where its own conditions hold; elsewhere it is not a real root
        if (!(e.when ?? []).every((c) => cond(s, c))) { s.scene = null; return s; }
        enterScene(s, e.id);
        return s;
      } });
    }
    // forced in where its conditions do not hold: only exceptions and missing scenes count here
    {
      out.push({ name: `enc ${e.id} forced`, forced: true, make: () => {
        const s = prepared(5, 20, hourFor[e.trig] ?? 12, (x) => { x.flags['woke'] = true; });
        enterScene(s, e.id);
        return s;
      } });
    }
  }
  for (const l of LOCATIONS) {
    for (const h of [10, 20]) out.push({ name: `loc ${l.id} h${h}`, make: () => {
      const s = prepared(5, 12, h, (x) => { add(x, 'oil_lamp', 1); });
      s.where = { at: 'loc', loc: l.id };
      enterScene(s, l.start);
      return s;
    } });
  }
  const stages: [string, number, number][] = [['new', 0, 6], ['known', 25, 15], ['close', 55, 30]];
  for (const n of NPCS) {
    for (const [tag, bond, d] of stages) out.push({ name: `talk ${n.id} ${tag}`, make: () => {
      const s = prepared(9, d, 15);
      const st = npcOf(s, n.id); st.status = 'met'; st.bond = bond;
      beginTalk(s, n.id); s.scene = `talk:${n.id}`;
      return s;
    } });
  }
  // hearth keepers: every relit fire burning, each person talked out and asked; then each found at the fire they keep
  const allLit = (x: GameState): void => { for (const h of RING) x.flags[h.flag] = true; x.vars['hearths'] = RING.length; add(x, 'birch_log', 4); add(x, 'clay_pot', 1); };
  for (const l of LOCATIONS) if (RING.some((h) => h.loc === l.id)) out.push({ name: `loc ${l.id} lit`, make: () => {
    const s = prepared(5, 12, 12, (x) => { allLit(x); add(x, 'oil_lamp', 1); });
    s.where = { at: 'loc', loc: l.id };
    enterScene(s, l.start);
    return s;
  } });
  for (const n of NPCS.filter((x) => x.keeper)) {
    const home = n.keeper!.own;
    out.push({ name: `talk ${n.id} keeper ask`, make: () => {
      const s = prepared(9, 30, 15, allLit);
      const st = npcOf(s, n.id); st.status = 'home'; st.bond = 30;
      s.vars[`talks:${n.id}`] = 6;
      for (const c of n.topics) { const k = c.id ?? c.label; if (c.once) s.flags[`o:talk:${n.id}:${k}`] = true; s.heard[`talk:${n.id}|${k}`] = textHash(resolveText(s, c.text)); }
      if (n.id === 'lia') s.flags['lia_named'] = true;
      beginTalk(s, n.id); s.scene = `talk:${n.id}`;
      return s;
    } });
    out.push({ name: `loc keeper ${n.id}`, make: () => {
      const s = prepared(9, 30, 15, allLit);
      const st = npcOf(s, n.id); st.status = 'met'; st.bond = 30;
      const loc = home ?? 'tower';
      keepAt(s, n.id, loc);
      s.where = { at: 'loc', loc };
      enterScene(s, RING.find((h) => h.loc === loc)!.room);
      return s;
    } });
  }
  return out;
}

export function explore(): { problems: Problem[]; seen: Set<string>; nodes: number } {
  const problems: Problem[] = [];
  const seen = new Set<string>();
  let nodes = 0;
  for (const r of roots()) {
    let s: GameState;
    try { s = r.make(); } catch (e) { problems.push({ root: r.name, path: [], what: `cannot start: ${(e as Error).message}` }); continue; }
    nodes += walk(r.name, s, seen, problems, r.forced);
  }
  return { problems, seen, nodes };
}

if (process.argv[1]?.endsWith('explore.ts')) {
  const { problems, seen, nodes } = explore();
  const all: string[] = [];
  for (const sc of Object.values(SCENES)) for (const c of sc.choices) all.push(`${sc.id}|${c.label}`);
  for (const n of NPCS) for (const c of n.topics) all.push(`talk:${n.id}|${c.label}`);
  const never = all.filter((k) => !seen.has(k));
  const uniq = new Map<string, Problem>();
  for (const p of problems) if (!uniq.has(p.what)) uniq.set(p.what, p);
  for (const p of uniq.values()) console.log(`PROBLEM ${p.what}\n   from ${p.root}${p.path.length ? `: ${p.path.join(' / ')}` : ''}`);
  console.log(`${nodes} states explored · ${uniq.size} distinct problems · ${seen.size}/${all.length} choices seen offered`);
  if (REPORT) { writeFileSync('explore-unseen.txt', never.join('\n')); console.log('unseen choices written to explore-unseen.txt'); }
  process.exit(uniq.size ? 1 : 0);
}
