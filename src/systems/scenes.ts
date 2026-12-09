// Scene runner, encounter selection and the tension director.
import { HUB } from '../content/hub';
import { ENCOUNTER, ENCOUNTERS, NPC, SCENE_LOC, SCENES } from '../content/index';
import { resolveText, testAll } from '../engine/cond';
import { apply } from '../engine/fx';
import { dayOf, feed, pickW } from '../engine/state';
import type { Beat, Choice, Encounter, GameState, Outcome, Scene, Trigger } from '../engine/types';
import { beginReturn } from './travel';
import { advance } from './world';

export const talkId = (npc: string): string => `talk:${npc}`;

export function getScene(s: GameState, id: string | null): Scene | null {
  if (!id) return null;
  if (id === 'hub') return HUB;
  if (id.startsWith('talk:')) {
    const d = NPC[id.slice(5)];
    if (!d) return null;
    return { id, text: '', choices: [...d.topics, { label: 'Leave it there', goto: 'end' }] };
  }
  return SCENES[id] ?? null;
}

export interface Shown { i: number; c: Choice; ok: boolean }
export function choicesOf(s: GameState, id: string): Shown[] {
  const sc = getScene(s, id);
  if (!sc) return [];
  const out: Shown[] = [];
  sc.choices.forEach((c, i) => {
    if (c.once && s.flags[`o:${id}:${i}`]) return;
    if (!testAll(s, c.if)) return;
    out.push({ i, c, ok: testAll(s, c.needs) });
  });
  return out;
}

function rollOutcome(s: GameState, c: Choice): Outcome {
  if (!c.outcomes?.length) return { w: 1, text: c.text ?? '', fx: c.fx, goto: c.goto };
  const rows = c.outcomes.filter((o) => testAll(s, o.if));
  const o = pickW(s, rows, (r) => {
    let w = r.w;
    for (const m of r.mods ?? []) if (testAll(s, m.if)) w *= m.mul;
    return w;
  });
  return o ?? c.outcomes[c.outcomes.length - 1];
}

export function enterScene(s: GameState, id: string): void {
  const sc = getScene(s, id);
  if (!sc) { s.scene = null; return; }
  s.scene = id;
  if (s.where.at === 'loc' && SCENE_LOC[id] === s.where.loc) s.node = id;
  const enc = ENCOUNTER[id];
  if (enc) noteEncounter(s, enc);
  if (sc.title) feed(s, sc.title, 'h');
  feed(s, resolveText(s, sc.text));
  apply(s, sc.onEnter);
  if (s.talk && !id.startsWith('talk:') && !isNpcScene(s, id)) s.scene = talkId(s.talk);
}

const isNpcScene = (s: GameState, id: string): boolean => !!s.talk && !!NPC[s.talk]?.scenes?.some((x) => x.id === id);

function settle(s: GameState): void {
  // nothing left to show: run anything waiting
  while (!s.scene && s.queue.length && !s.flags['dead'] && !s.ended) {
    const next = s.queue.shift()!;
    if (ENCOUNTER[next] || SCENES[next]) enterScene(s, next);
  }
}

/** Pick choice i (index into the scene's own choice list). */
export function choose(s: GameState, sceneId: string, i: number): void {
  const sc = getScene(s, sceneId);
  const c = sc?.choices[i];
  if (!sc || !c) return;
  if (!testAll(s, c.if) || !testAll(s, c.needs)) return;
  const talkBefore = s.talk;
  feed(s, c.label, 'you');
  if (c.once) s.flags[`o:${sceneId}:${i}`] = true;
  if (c.time) advance(s, c.time, s.where.at === 'cabin' ? 'work' : 'travel');
  const o = rollOutcome(s, c);
  feed(s, resolveText(s, o.text));
  apply(s, o.fx);
  if (s.flags['dead'] || s.ended) { s.scene = null; s.talk = null; return; }

  const goto = o.goto ?? c.goto;
  const isTalkScene = sceneId.startsWith('talk:');
  // an effect opened a conversation
  if (s.talk && s.talk !== talkBefore) { s.scene = talkId(s.talk); return; }
  if (goto === 'leave') {
    s.scene = null; s.node = null; s.talk = null;
    if (s.where.at === 'loc') beginReturn(s);
    return;
  }
  if (goto && goto !== 'end') { enterScene(s, goto); return; }

  if (sceneId === 'hub') { s.scene = null; settle(s); return; }
  if (s.talk) {
    if (isTalkScene && goto === 'end') {
      s.talk = null;
      s.scene = s.where.at === 'loc' ? s.node : null;
      settle(s);
    } else s.scene = talkId(s.talk);
    return;
  }
  if (s.where.at === 'loc') {
    s.scene = SCENE_LOC[sceneId] === s.where.loc && goto !== 'end' ? sceneId : s.node;
    if (s.scene && SCENE_LOC[s.scene] === s.where.loc) s.node = s.scene;
    return;
  }
  s.scene = null;
  settle(s);
}

export function closeTalk(s: GameState): void {
  s.talk = null;
  s.trade = null;
  s.scene = s.where.at === 'loc' ? s.node : null;
  settle(s);
}

// ------------------------------------------------------------------- director
function noteEncounter(s: GameState, e: Encounter): void {
  const day = dayOf(s);
  s.seen[e.id] = day;
  s.director.lastEvent = s.t;
  const b = e.beats[0] ?? 'curiosity';
  s.director.lastBeat = b;
  if (b === 'danger' || b === 'suspense') { s.director.lastDanger = day; s.director.quietUntil = s.t + 240; }
  if (b === 'discovery') s.director.lastDiscovery = day;
}

/** Which beats the pacing wants next, most wanted first. */
export function wantedBeats(s: GameState): Beat[] {
  const d = s.director;
  const day = dayOf(s);
  if (d.tension > 65 || day - d.lastDanger < 1) return ['relief', 'comfort', 'curiosity'];
  if (s.stats.mind < 30 || s.stats.health < 35) return ['comfort', 'relief', 'curiosity'];
  if (day - d.lastDiscovery >= 3) return ['discovery', 'curiosity', 'unease'];
  if (d.tension < 28 && day - d.lastDanger >= 2 && day >= 3) return ['unease', 'suspense', 'danger', 'curiosity'];
  if (d.lastBeat === 'comfort' || d.lastBeat === 'relief') return ['curiosity', 'unease', 'discovery'];
  return ['comfort', 'curiosity', 'unease'];
}

export function eligible(s: GameState, e: Encounter, trig: Trigger, routeTags?: string[]): boolean {
  if (e.trig !== trig || e.w <= 0) return false;
  const last = s.seen[e.id];
  const day = dayOf(s);
  if (last !== undefined && (e.once || day - last < (e.cd ?? 6))) return false;
  if (e.route && !(routeTags ?? []).some((t) => e.route!.includes(t))) return false;
  return testAll(s, e.when);
}

export function pickEncounter(s: GameState, trig: Trigger, routeTags?: string[]): Encounter | null {
  const want = wantedBeats(s);
  const rows = ENCOUNTERS.filter((e) => eligible(s, e, trig, routeTags));
  return pickW(s, rows, (e) => {
    let w = e.w;
    const rank = Math.min(...e.beats.map((b) => { const k = want.indexOf(b); return k < 0 ? 9 : k; }));
    w *= rank === 0 ? 3 : rank === 1 ? 2 : rank === 2 ? 1.3 : 0.45;
    if (s.seen[e.id] === undefined) w *= 1.4;
    if (s.mode === 'forgiving' && e.beats.includes('danger')) w *= 0.7;
    return w;
  });
}

function dueScheduled(s: GameState, trig: Trigger): Encounter | null {
  const day = dayOf(s);
  for (let i = 0; i < s.sched.length; i++) {
    const it = s.sched[i];
    if (it.day > day) continue;
    const e = ENCOUNTER[it.id];
    if (!e) { s.sched.splice(i, 1); i--; continue; }
    const fits = e.trig === trig || (e.trig === 'manual' && (trig === 'cabin' || trig === 'dawn' || trig === 'night'));
    if (!fits || !testAll(s, e.when)) { if (day - it.day > 12) { s.sched.splice(i, 1); i--; } continue; }
    s.sched.splice(i, 1);
    return e;
  }
  return null;
}

/** Try to start an encounter for a trigger. Returns true if one began. */
export function trigger(s: GameState, trig: Trigger, routeTags?: string[], scheduledOnly = false): boolean {
  if (s.scene || s.talk || s.flags['dead'] || s.ended) return false;
  const e = dueScheduled(s, trig) ?? (scheduledOnly ? null : pickEncounter(s, trig, routeTags));
  if (!e) return false;
  enterScene(s, e.id);
  return true;
}

export function startEncounter(s: GameState, id: string): void {
  if (s.scene) s.queue.push(id); else enterScene(s, id);
}
