// Local persistence: autosave, dawn checkpoint, manual slots, export/import, versioned migration.
import { HUB } from '../content/hub';
import { isPocket, ITEM } from '../content/items';
import { NPC, SCENES } from '../content/index';
import ONCE_V1 from './once-v1.json';
import { repairHearths } from '../systems/hearths';
import { SAVE_VERSION } from './state';
import type { Choice, GameState } from './types';

const KEY = 'vatra';
export type SlotId = 'auto' | 'dawn' | 'backup' | 'slot1' | 'slot2' | 'slot3';
export interface SlotInfo { id: SlotId; day: number; when: number; mode: string; ended: string | null }

interface Envelope { v: number; when: number; sum: number; state: GameState }

const checksum = (str: string): number => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

/** The current choices of a scene, for renaming old keys: the hub, a scene, or a person's topics. */
function choicesNow(scene: string): Choice[] {
  if (scene === 'hub') return HUB.choices;
  if (scene.startsWith('talk:')) return NPC[scene.slice(5)]?.topics ?? [];
  return SCENES[scene]?.choices ?? [];
}

/** Version 1 remembered a used `once` choice by its place in the list (`o:<scene>:<index>`); version 2 by its id or label. */
export function renameOnceFlags(flags: Record<string, boolean>): Record<string, boolean> {
  const v1 = ONCE_V1 as Record<string, Record<string, string>>;
  const out: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(flags)) {
    const m = /^o:(.+):(\d+)$/.exec(k);
    const old = m ? v1[m[1]]?.[m[2]] : undefined;
    if (!m || old === undefined) { out[k] = v; continue; }
    const now = choicesNow(m[1]).find((c) => c.was === old || c.label === old);
    out[`o:${m[1]}:${now ? now.id ?? now.label : old}`] = v;
  }
  return out;
}

/** Each migration lifts a save from version n to n+1. */
const MIGRATIONS: Record<number, (s: any) => any> = {
  1: (s) => {
    s.heard = {};
    if (s.flags) s.flags = renameOnceFlags(s.flags);
    for (const n of Object.values(s.npcs ?? {}) as any[]) delete n.romance;
    delete s.flags?.['cooked_today'];
    return s;
  },
};

export function migrate(raw: any): GameState | null {
  if (!raw || typeof raw !== 'object' || typeof raw.v !== 'number') return null;
  let s = raw;
  while (s.v < SAVE_VERSION) {
    const m = MIGRATIONS[s.v];
    if (!m) return null;
    s = m(s);
    s.v += 1;
  }
  if (s.v > SAVE_VERSION) return null;
  // structural repair: fill anything missing so an older or damaged save cannot crash the game
  const need = ['stats', 'fire', 'cabin', 'stash', 'pack', 'flags', 'vars', 'npcs', 'where', 'director'];
  for (const k of need) if (s[k] === undefined || s[k] === null) return null;
  s.equip ??= {}; s.features ??= []; s.queue ??= []; s.sched ??= []; s.journal ??= []; s.links ??= [];
  s.recipes ??= []; s.discovered ??= []; s.visited ??= {}; s.seen ??= {}; s.feed ??= []; s.endings ??= [];
  s.ailments ??= []; s.talk ??= null; s.trade ??= null; s.scene ??= null; s.node ??= null; s.companion ??= null;
  s.cabin.lights ??= {}; s.cabin.marks ??= [];
  // repair quality, the window and the drips came later: an older house was mended properly, with glass in its window unless it was broken
  s.cabin.fix ??= { roof: 'proper', walls: 'proper', door: 'proper', windows: 'proper', chimney: 'proper' };
  s.cabin.window ??= s.cabin.parts.windows < 15 ? 'open' : s.cabin.parts.windows < 30 ? 'rags' : 'glazed';
  s.cabin.leaks ??= [];
  s.cabin.pests ??= 5;
  // the coal bed came later: older saves get one to match how the fire stood
  s.fire.coals ??= s.fire.heat <= 0 ? 0 : s.fire.heat < 13 ? s.fire.heat * 5 : 60;
  // relit hearths came to burn down later: fires lit in an older save get their few days from now
  repairHearths(s);
  s.sleepDebt ??= 0; s.deaths ??= 0; s.ended ??= null; s.lastDay ??= 1; s.heard ??= {};
  // once: keys, knives, the watch and such, found before they went straight into the pack, come off the shelf and onto you
  if (!s.flags['pocketed']) {
    s.flags['pocketed'] = true;
    for (let i = s.stash.length - 1; i >= 0; i--) {
      const st = s.stash[i], d = ITEM[st.id];
      if (!d || !isPocket(d)) continue;
      s.stash.splice(i, 1);
      const same = s.pack.find((x: { id: string; c?: number }) => x.id === st.id && x.c === st.c);
      if (same) same.n += st.n; else s.pack.push(st);
    }
  }
  return s as GameState;
}

export function pack(s: GameState): string {
  const body = JSON.stringify(s);
  const env: Envelope = { v: s.v, when: Date.now(), sum: checksum(body), state: s };
  return JSON.stringify(env);
}
export function unpack(text: string): GameState | null {
  try {
    const env = JSON.parse(text) as Envelope;
    if (!env?.state) return null;
    if (typeof env.sum === 'number' && checksum(JSON.stringify(env.state)) !== env.sum) {
      // damaged or hand-edited: still try, migration repairs what it can
    }
    return migrate(env.state);
  } catch { return null; }
}

const store = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export function save(s: GameState, slot: SlotId): boolean {
  const ls = store();
  if (!ls) return false;
  try {
    if (slot === 'auto') { const prev = ls.getItem(`${KEY}:auto`); if (prev) ls.setItem(`${KEY}:backup`, prev); }
    ls.setItem(`${KEY}:${slot}`, pack(s));
    return true;
  } catch { return false; }
}
export function load(slot: SlotId): GameState | null {
  const ls = store();
  const t = ls?.getItem(`${KEY}:${slot}`);
  if (!t) return null;
  const s = unpack(t);
  if (!s && slot === 'auto') return load('backup');
  return s;
}
export function wipe(slot: SlotId): void { store()?.removeItem(`${KEY}:${slot}`); }
export function info(slot: SlotId): SlotInfo | null {
  const ls = store();
  const t = ls?.getItem(`${KEY}:${slot}`);
  if (!t) return null;
  try {
    const env = JSON.parse(t) as Envelope;
    return { id: slot, day: Math.floor(env.state.t / 1440) + 1, when: env.when, mode: env.state.mode, ended: env.state.ended };
  } catch { return null; }
}

/** The recorded sounds, each with its own volume in the menu. */
export const SOUND_IDS = ['fire', 'rainForest', 'rainRoof', 'forestDay', 'forestNight', 'crickets', 'creak', 'walk', 'knock', 'howl', 'door'] as const;
export type SoundId = (typeof SOUND_IDS)[number];
export interface Settings { ambience: number; music: number; effects: number; sounds: Record<SoundId, number>; motion: boolean; hints: boolean; audio: boolean; textSize: number }
export const DEFAULT_SETTINGS: Settings = {
  ambience: 0.7, music: 0.5, effects: 0.7, sounds: { fire: 0.8, rainForest: 0.8, rainRoof: 0.8, forestDay: 0.8, forestNight: 0.8, crickets: 0.8, creak: 0.8, walk: 0.8, knock: 0.8, howl: 0.8, door: 0.8 },
  motion: true, hints: true, audio: true, textSize: 1,
};
export function loadSettings(): Settings {
  const fresh = (): Settings => ({ ...DEFAULT_SETTINGS, sounds: { ...DEFAULT_SETTINGS.sounds } });
  try {
    const raw = JSON.parse(store()?.getItem(`${KEY}:settings`) ?? '{}');
    return { ...fresh(), ...raw, sounds: { ...DEFAULT_SETTINGS.sounds, ...raw?.sounds } };
  } catch { return fresh(); }
}
export function saveSettings(x: Settings): void { try { store()?.setItem(`${KEY}:settings`, JSON.stringify(x)); } catch { /* ignore */ } }
/** Endings ever reached, kept across games. */
export function loadEndings(): string[] { try { return JSON.parse(store()?.getItem(`${KEY}:endings`) ?? '[]'); } catch { return []; } }
export function recordEnding(id: string): void {
  const e = loadEndings();
  if (!e.includes(id)) { e.push(id); try { store()?.setItem(`${KEY}:endings`, JSON.stringify(e)); } catch { /* ignore */ } }
}
