// People: joining, leaving, daily life at the cabin, gifts and barter values.
import { HEARTH_AT } from '../content/hearths';
import { NPC } from '../content/index';
import { ITEM } from '../content/items';
import { LOOT } from '../content/loot';
import { emit } from '../engine/bus';
import { isGuest, residentsOf, resolveText, test } from '../engine/cond';
import { chance, clamp, dayOf, deepWinter, feed, pickW, rint, seasonOf } from '../engine/state';
import type { GameState, Job, NpcState, Stack } from '../engine/types';
import { hasUp } from './cabin';
import { keeperOf, keptBy, startKeeping, stopKeeping } from './hearths';
import { noteHelped } from './listener';
import { add, countTag, feedGained, remove } from './inv';
import { PATCH_CAP } from './parts';
import { isSnowing, mendMarks } from './world';

export function npcOf(s: GameState, id: string): NpcState {
  let n = s.npcs[id];
  if (!n) n = s.npcs[id] = { status: 'unknown', bond: 0, job: 'rest', mem: [], since: 0, hungry: 0 };
  return n;
}
export const nameOf = (s: GameState, id: string): string => {
  const d = NPC[id];
  if (!d) return id;
  if (id === 'lia' && !s.flags['lia_named']) return 'Maria';
  return d.name;
};
export const shortOf = (s: GameState, id: string): string => {
  const d = NPC[id];
  if (!d) return id;
  if (id === 'lia' && s.flags['lia_named']) return 'Lia';
  return d.short;
};

/** People who are with you now: living at the cabin, staying as guests, or visiting today; away from home, your companion. */
export function isHere(s: GameState, id: string): boolean {
  const n = s.npcs[id];
  if (!n || n.status === 'dead' || n.status === 'unknown') return false;
  if (s.talk === id) return true;
  if (s.where.at === 'cabin') return n.status === 'home' || isGuest(s, id) || (n.status === 'met' && s.vars[`guest:${id}`] === dayOf(s));
  // a keeper is found at the fire they keep
  return s.companion === id || (s.where.at === 'loc' && keptBy(s, id) === s.where.loc);
}

/** Open a conversation: their greeting for this moment. */
export function beginTalk(s: GameState, id: string): void {
  setNpc(s, id, 'meet');
  s.talk = id;
  if (s.where.at === 'cabin') s.vars[`guest:${id}`] = dayOf(s);
  // the greeting sees this conversation counted (talks == 1 the first time) and the day of the one before (talked)
  s.vars[`talks:${id}`] = (s.vars[`talks:${id}`] ?? 0) + 1;
  // at the fire they keep, they greet you as its keeper
  const keeping = s.where.at === 'loc' && keptBy(s, id) === s.where.loc ? NPC[id]?.keeper?.greet : undefined;
  const line = resolveText(s, keeping) || resolveText(s, NPC[id]?.greet);
  if (line) feed(s, line);
  s.vars[`talked:${id}`] = dayOf(s);
}

export function bondAdd(s: GameState, id: string, d: number): void {
  const n = npcOf(s, id);
  n.bond = clamp(n.bond + d, -100, 100);
  // a real kindness, not a nod: the last person you helped is the voice the dark will borrow
  if (d >= 2) noteHelped(s, id);
}
export function remember(s: GameState, id: string, text: string): void {
  const n = npcOf(s, id);
  if (!n.mem.includes(text)) n.mem.push(text);
  if (n.mem.length > 14) n.mem.shift();
}

export function setNpc(s: GameState, id: string, to: 'meet' | 'join' | 'leave' | 'die'): void {
  const n = npcOf(s, id);
  const d = NPC[id];
  if (!s.features.includes('people')) { s.features.push('people'); emit({ type: 'feature', k: 'people' }); }
  if (to !== 'meet') delete s.vars[`stay:${id}`];
  if (to === 'meet') {
    if (n.status === 'unknown') n.status = 'met';
  } else if (to === 'join') {
    // a keeper stays with their fire
    if (n.status === 'dead' || n.status === 'home' || keptBy(s, id)) return;
    n.status = 'home';
    n.since = s.t;
    n.hungry = 0;
    n.job = d?.best ?? 'rest';
    if (d?.keepsake && !s.cabin.placed.includes(d.keepsake)) {
      s.cabin.placed.push(d.keepsake);
      if (ITEM[d.keepsake]?.unique) s.flags[`got:${d.keepsake}`] = true;
      feed(s, `${shortOf(s, id)} puts something of theirs on the shelf: ${ITEM[d.keepsake]?.name.toLowerCase() ?? 'a keepsake'}.`, 'good');
    }
    feed(s, `${nameOf(s, id)} lives at the cabin now.`, 'good');
  } else if (to === 'leave') {
    if (n.status === 'dead') return;
    stopKeeping(s, id);
    n.status = 'gone';
    s.flags['someone_left'] = true;
    if (s.companion === id) s.companion = null;
  } else {
    stopKeeping(s, id);
    n.status = 'dead';
    s.flags['someone_died'] = true;
    if (s.companion === id) s.companion = null;
    s.stats.mind = clamp(s.stats.mind - 10);
  }
}

/** They go to keep the hearth fire at `loc` for good. People with a hearth-house of their own keep only that one,
 * and stay where they live; anyone else leaves the cabin (or wherever they are) for the fire. */
export function keepAt(s: GameState, id: string, loc: string): void {
  const n = npcOf(s, id);
  const k = NPC[id]?.keeper;
  const h = HEARTH_AT[loc];
  if (!k || !h || !s.flags[h.flag] || n.status === 'dead' || n.status === 'gone' || n.status === 'unknown') return;
  if (keptBy(s, id) || keeperOf(s, loc) || (k.own && k.own !== loc)) return;
  delete s.vars[`stay:${id}`];
  delete s.vars[`guest:${id}`];
  if (s.companion === id) s.companion = null;
  n.status = k.own ? 'met' : 'keep';
  n.hungry = 0;
  startKeeping(s, id, loc);
  feed(s, k.own ? `${shortOf(s, id)} will keep the fire at ${h.place} from now on.` : `${shortOf(s, id)} has gone to keep the fire at ${h.place}.`, 'good');
}

// ---- feeding: residents eat from the stores each dawn
function eatFromStash(s: GameState, need: number): number {
  let got = 0;
  const foods = (): Stack[] => s.stash
    .filter((x) => { const f = ITEM[x.id]?.food; return f && (f.food ?? 0) >= 6 && !(f.risk && f.risk > 0.2) && !ITEM[x.id].tags?.includes('luxury'); })
    .sort((a, b) => (ITEM[a.id].food!.spoil ?? 99) - (ITEM[b.id].food!.spoil ?? 99));
  let guard = 0;
  while (got < need && guard++ < 12) {
    const f = foods()[0];
    if (!f) break;
    got += ITEM[f.id].food!.food ?? 0;
    const leaves = ITEM[f.id].food!.leaves;
    f.n -= 1;
    if (f.n <= 0) s.stash.splice(s.stash.indexOf(f), 1);
    if (leaves) add(s, leaves, 1, { quiet: true, to: 'stash' });
  }
  return got;
}

const JOB_LINE: Record<Job, string> = {
  rest: 'rested', wood: 'brought in wood', forage: 'foraged among the trees and put what they found in the stores', water: 'carried water',
  cook: 'kept a pot going', mend: 'went round the cabin with a hammer', watch: 'sat up through the dark hours',
  garden: 'worked the beds', fish: 'went down to the stream', trap: 'walked the snare line',
};

function doJob(s: GameState, id: string, n: NpcState, got: [string, number][]): string | null {
  const best = NPC[id]?.best === n.job ? 1.5 : 1;
  const k = (a: number, b: number): number => Math.max(1, Math.round(rint(s, a, b) * best));
  const give = (item: string, q: number): void => { add(s, item, q, { quiet: true, to: 'stash' }); got.push([item, q]); };
  switch (n.job) {
    case 'wood': {
      const wet = ['rain', 'downpour', 'storm', 'drizzle'].includes(s.weather);
      give(wet ? 'damp_branches' : 'branches', k(3, 5));
      give('twigs', k(2, 4));
      if (countTag(s, 'chop') > 0 || s.stash.some((x) => ITEM[x.id]?.tags?.includes('chop'))) give(chance(s, 0.5) ? 'birch_log' : 'pine_log', k(1, 3));
      break;
    }
    case 'forage': {
      if (deepWinter(s) && isSnowing(s.weather) && chance(s, 0.5)) return null; // fresh deep snow hides what is left
      const tab = LOOT[seasonOf(s) === 'autumn' ? 'forage_autumn' : seasonOf(s) === 'thaw' ? 'forage_thaw' : 'forage_winter'];
      for (let i = 0; i < Math.round(2 * best); i++) {
        const row = pickW(s, tab.rows, (r) => r[1]);
        if (row) give(row[0], rint(s, row[2], row[3]));
      }
      break;
    }
    case 'water': give(s.fire.heat > 25 ? 'clean_water' : 'dirty_water', k(3, 5)); break;
    case 'cook': s.stats.mind = clamp(s.stats.mind + 2 * best); break;
    case 'mend': {
      // with no materials they can keep a patch together, not make it sound: rags stay rags until you put glass in
      const parts = s.cabin.parts;
      const cap = (p: keyof typeof parts): number => (s.cabin.fix?.[p] === 'patch' ? PATCH_CAP : 100);
      const worst = (Object.keys(parts) as (keyof typeof parts)[]).filter((p) => parts[p] < cap(p)).sort((a, b) => parts[a] - parts[b])[0];
      if (!worst) return null;
      parts[worst] = Math.min(cap(worst), clamp(parts[worst] + 5 * best));
      mendMarks(s, worst);
      break;
    }
    case 'watch': s.vars['watched_tonight'] = 1; break;
    case 'garden': if (hasUp(s, 'garden_beds') && chance(s, 0.5 * best)) give(['potato', 'carrot', 'onion', 'cabbage'][rint(s, 0, 3)], k(1, 2)); else return null; break;
    case 'fish': if (seasonOf(s) !== 'winter' && chance(s, 0.55 * best)) give('raw_fish', k(1, 2)); else return null; break;
    case 'trap': if (chance(s, 0.4 * best)) { give('raw_meat', 1); if (chance(s, 0.3)) give('hide', 1); } else return null; break;
    case 'rest': bondAdd(s, id, 0.5); return null;
  }
  return JOB_LINE[n.job];
}

export function npcDawn(s: GameState): void {
  s.vars['watched_tonight'] = 0;
  // guests eat from the stores like everyone else, and do no work
  for (const id of Object.keys(s.npcs)) if (isGuest(s, id)) { eatFromStash(s, 24); remove(s, 'clean_water', 1) || remove(s, 'dirty_water', 1); }
  const home = residentsOf(s);
  if (!home.length) return;
  const cook = home.some((id) => s.npcs[id].job === 'cook');
  const lines: string[] = [];
  const brought: [string, number][] = [];
  for (const id of home) {
    const n = s.npcs[id];
    if (s.companion === id && s.where.at !== 'cabin') continue;
    const need = cook ? 24 : 32;
    const got = eatFromStash(s, need);
    remove(s, 'clean_water', 1) || remove(s, 'dirty_water', 1);
    if (got < need * 0.5) {
      n.hungry += 1;
      bondAdd(s, id, -4);
      if (n.hungry === 2) lines.push(`${shortOf(s, id)} has not eaten properly in two days and says nothing about it.`);
    } else {
      n.hungry = 0;
      bondAdd(s, id, s.fire.heat >= 13 ? 0.6 : 0.2);
    }
    // in a house that lets the weather in, nobody works for it for long
    const did = (s.vars['shelter_days'] ?? 0) >= 3 ? null : doJob(s, id, n, brought);
    if (did) lines.push(`${shortOf(s, id)} ${did}.`);
    // leaving
    const def = NPC[id];
    const wants = (def?.leaveIf?.some((c) => test(s, c)) ?? false) || n.hungry >= 4 || n.bond <= -40;
    if (wants) {
      setNpc(s, id, 'leave');
      feed(s, def?.leaveText ?? `${shortOf(s, id)} has gone. The bed is made and their things are not there.`, 'bad');
    }
  }
  if ((s.vars['shelter_days'] ?? 0) === 3 && s.where.at === 'cabin') lines.push('Nobody has done their work today. Nobody says why. They are looking at the roof.');
  if (s.where.at === 'cabin' && lines.length) feed(s, lines.join(' '), 'q');
  if (s.where.at === 'cabin') feedGained(s, brought);
}

// ---- gifts
export function giftValue(s: GameState, id: string, itemId: string): number {
  const d = NPC[id];
  const it = ITEM[itemId];
  if (!d || !it) return 0;
  const hit = (list?: string[]): boolean => !!list && (list.includes(itemId) || (it.tags ?? []).some((t) => list.includes(t)));
  if (hit(d.dislikes)) return -3;
  if (hit(d.likes)) return Math.min(9, 4 + Math.round(it.v / 4));
  // water and a handful of forage are not gifts
  if (it.tags?.includes('water') || it.tags?.includes('forage') || it.v < 2) return 0;
  if (it.food || it.cat === 'medical') return 2;
  return it.v >= 5 ? 1 : 0;
}

// ---- barter
/** Word gets round that you keep a good house: people deal more fairly with someone who is plainly staying. */
const standing = (s: GameState): number => {
  const r = s.vars['home_rank'] ?? 0;
  // a carpenter who saw a poor house tells the valley about it, and for a while it costs you
  const talk = s.vars['bad_word'] !== undefined && dayOf(s) - s.vars['bad_word'] < 6 ? -0.1 : 0;
  return (r >= 3 ? 0.1 : r >= 2 ? 0.05 : 0) + talk;
};
export function buyPrice(s: GameState, id: string, itemId: string): number {
  const m = (NPC[id]?.trader?.markup ?? 1.3) * (1 - standing(s));
  return Math.max(1, Math.round((ITEM[itemId]?.v ?? 1) * m));
}
export function sellPrice(s: GameState, id: string, itemId: string): number {
  const it = ITEM[itemId];
  if (!it || it.unique) return 0;
  const wants = NPC[id]?.trader?.wants ?? [];
  const liked = wants.includes(itemId) || (it.tags ?? []).some((t) => wants.includes(t));
  return Math.max(0, Math.round(it.v * (liked ? 1.25 : 0.7) * (1 + standing(s))));
}
/** What a trader carries at this time of year: the usual stock, and what they bring only in this season. */
function fullStock(s: GameState, id: string): [string, number][] {
  const t = NPC[id]?.trader;
  if (!t) return [];
  const extra = t.season?.[seasonOf(s)] ?? [];
  return [...t.stock, ...extra.filter(([item]) => !t.stock.some(([x]) => x === item))];
}
/** Seasonal goods are only on the cart in their season; out of it they are not offered, whatever is left of them. */
const inSeason = (s: GameState, id: string, item: string): boolean => fullStock(s, id).some(([x]) => x === item);
/** A trader's stock is kept in vars so it depletes and slowly refills. A seasonal line starts empty until the next restock. */
export function stockOf(s: GameState, id: string): [string, number][] {
  const base = NPC[id]?.trader?.stock ?? [];
  return fullStock(s, id).map(([item, n]) => [item, s.vars[`stock:${id}:${item}`] ?? (base.some(([x]) => x === item) ? n : 0)] as [string, number]).filter(([, n]) => n > 0);
}
export function stockTake(s: GameState, id: string, itemId: string, n: number): void {
  if (!inSeason(s, id, itemId)) return;
  const base = fullStock(s, id).find(([i]) => i === itemId)?.[1] ?? 0;
  const cur = s.vars[`stock:${id}:${itemId}`] ?? base;
  s.vars[`stock:${id}:${itemId}`] = Math.max(0, cur - n);
}
export function restock(s: GameState, id: string): void {
  for (const [item, n] of fullStock(s, id)) s.vars[`stock:${id}:${item}`] = n;
  s.vars[`restock_season:${id}`] = SEASONS.indexOf(seasonOf(s));
}
const SEASONS = ['autumn', 'firstsnow', 'winter', 'thaw'];
/** A trader met in a new season has restocked for it, however lately you last traded. */
export const newSeason = (s: GameState, id: string): boolean => s.vars[`restock_season:${id}`] !== SEASONS.indexOf(seasonOf(s));
