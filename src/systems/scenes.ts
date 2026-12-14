// Scene runner, encounter selection and the tension director.
import { HEARTH_ROOM } from '../content/hearths';
import { HUB } from '../content/hub';
import { ENCOUNTER, ENCOUNTERS, LOCATION, NPC, SCENE_LOC, SCENES } from '../content/index';
import { resolveText, testAll, textHash } from '../engine/cond';
import { emit } from '../engine/bus';
import { apply } from '../engine/fx';
import { atCabin, dayOf, feed, pickW } from '../engine/state';
import type { Beat, Choice, Effect, Encounter, GameState, Outcome, Scene, Trigger } from '../engine/types';
import { defence, hasUp } from './cabin';
import { darkStage, flameStreak } from './dark';
import { hearthDays, keeperOf, keptBy } from './hearths';
import { attention, heldHearth } from './listener';
import { houseOdds } from './odds';
import { count } from './inv';
import { beginReturn } from './travel';
import { advance } from './world';

export const talkId = (npc: string): string => `talk:${npc}`;

/** The encounter a scene belongs to: itself, or the encounter whose `sub` it is. */
const PARENT: Record<string, Encounter> = {};
for (const e of ENCOUNTERS) { PARENT[e.id] = e; for (const sub of e.sub ?? []) PARENT[sub.id] = e; }
export const encounterOf = (sceneId: string): Encounter | null => ENCOUNTER[sceneId] ?? PARENT[sceneId] ?? null;

// ------------------------------------------------------------- choice memory
/** What a choice is remembered by: its id, or its label. */
export const choiceKey = (c: Choice): string => c.id ?? c.label;
export const onceKey = (sceneId: string, c: Choice): string => `o:${sceneId}:${choiceKey(c)}`;
/** Ends in `_today`, so the dawn clears it. */
export const dailyKey = (sceneId: string, c: Choice): string => `d:${sceneId}:${choiceKey(c)}_today`;
const heardKey = (sceneId: string, c: Choice): string => `${sceneId}|${choiceKey(c)}`;

export { textHash };

const isTalk = (sceneId: string): boolean => sceneId.startsWith('talk:');

/** A choice that only tells you something: picking it again would show the same words, so it is not offered again. */
function answered(s: GameState, sceneId: string, c: Choice): boolean {
  if (c.goto || c.outcomes?.length || c.repeat || c.daily) return false;
  if (!isTalk(sceneId) && (c.fx?.length || c.time)) return false;
  const seen = s.heard?.[heardKey(sceneId, c)];
  if (seen === undefined) return false;
  const text = resolveText(s, c.text);
  return !!text && seen === textHash(text);
}

// --------------------------------------------------------------------- scenes
export function getScene(s: GameState, id: string | null): Scene | null {
  if (!id) return null;
  if (id === 'hub') return HUB;
  if (id.startsWith('talk:')) {
    const d = NPC[id.slice(5)];
    if (!d) return null;
    const b = d.bye?.find((x) => testAll(s, x.if));
    const bye: Choice = b ? { label: b.label, text: b.text, fx: b.fx, goto: b.goto ?? 'end' } : { label: 'Leave it there', goto: 'end' };
    return { id, text: '', choices: [...d.topics, bye] };
  }
  const sc = SCENES[id] ?? null;
  // at the door: the spy-hole, or the lookout under the roof, shows who is there before you answer
  if (sc?.door && atCabin(s) && (hasUp(s, 'peephole') || hasUp(s, 'lookout'))) {
    const label = hasUp(s, 'peephole') ? 'Look through the spy-hole' : 'Look down from the attic lookout';
    return { ...sc, choices: [{ id: 'peek', label, text: sc.door }, ...sc.choices] };
  }
  return sc;
}

/** The choice picked last, if nothing else has been done since: a `noRepeat` choice pressed twice in a row is ignored the second time. */
let lastPick = '', prevPick = '';
/** Called at the start of every action: what was picked last becomes the previous pick, and this action starts with none. */
export const beginAct = (): void => { prevPick = lastPick; lastPick = ''; };

/** Would pressing this choice now be ignored as a straight repeat? (The UI uses it to stay silent too.) */
export const isRepeat = (id: string, i: number, c: Choice): boolean => !!c.noRepeat && lastPick === `${id}:${i}`;

export interface Shown { i: number; c: Choice; ok: boolean }
export function choicesOf(s: GameState, id: string): Shown[] {
  const sc = getScene(s, id);
  if (!sc) return [];
  const out: Shown[] = [];
  sc.choices.forEach((c, i) => {
    if (c.once && s.flags[onceKey(id, c)]) return;
    if (c.daily && s.flags[dailyKey(id, c)]) return;
    if (!testAll(s, c.if)) return;
    if (answered(s, id, c)) return;
    if (movesKeeper(s, c)) return;
    out.push({ i, c, ok: testAll(s, c.needs) });
  });
  return out;
}

/** A keeper stays with their fire: a choice that would have them move in or stay the night is not offered. */
function movesKeeper(s: GameState, c: Choice): boolean {
  const fx = [...(c.fx ?? []), ...(c.outcomes ?? []).flatMap((o) => o.fx ?? [])];
  return fx.some((e) => e.t === 'npc' && (e.to === 'join' || e.to === 'guest') && keptBy(s, e.id) !== null);
}

/** In a hearth-house, a line on how its fire stands: who keeps it, or how much wood it has left. */
export function hearthNote(s: GameState, loc: string): string {
  const keeper = keeperOf(s, loc);
  if (keeper) {
    const line = resolveText(s, NPC[keeper]?.keeper?.line);
    return heldHearth(s, loc) ? `${line} Your logs are stacked by the hearth and your food is on the shelf. This fire is held.` : line;
  }
  const d = hearthDays(s, loc);
  if (d <= 0) return '';
  if (d === 1) return 'The fire is low. Grey moths with red eyespots have settled on the hearthstone. Without more wood it will be out by morning.';
  if (d === 2) return 'The fire has burned down a good way. There is wood on it for about two more days.';
  return 'The fire is well fed. There is wood on it for a few days yet.';
}

/** Things that hurt you or your house: health lost, an injury, damage, something taken, a hard fright, death. */
function harmful(fx?: Effect[]): boolean {
  return !!fx?.some((e) =>
    (e.t === 'stat' && ((e.k === 'health' && e.d < 0) || (e.k === 'mind' && e.d <= -6)))
    || e.t === 'injury' || (e.t === 'damage' && e.d < 0) || e.t === 'take' || e.t === 'takeTag' || e.t === 'die');
}
/** What a night visitor takes is cut by salt: nothing at all while you have the salt glove, half with the salt dish out. */
function guarded(s: GameState, sceneId: string, fx: Effect[] | undefined, rolled: boolean): Effect[] | undefined {
  const e = encounterOf(sceneId);
  // salt keeps off what you do not see; it does nothing against a person, or against what you hand over yourself
  if (!fx || !rolled || !e?.visit || e.cat === 'human' || e.trig !== 'night' || !atCabin(s)) return fx;
  const glove = count(s, 'salt_glove') > 0, dish = hasUp(s, 'salt_dish');
  if (!glove && !dish) return fx;
  const out: Effect[] = [];
  let kept = false;
  for (const x of fx) {
    if (x.t !== 'take' && x.t !== 'takeTag') { out.push(x); continue; }
    const n = glove ? 0 : Math.floor(x.n / 2);
    if (n < x.n) kept = true;
    if (n > 0) out.push({ ...x, n });
  }
  if (kept) feed(s, glove ? 'Whatever came, it took nothing. The salt glove lies where you left it, crusted white.' : 'It took less than it might have. The salt on the windowsill has been disturbed.', 'q');
  return out;
}

/** How much a well-defended cabin cuts the odds of the bad outcomes of a night visit. */
/** Below 1 the bad outcomes are rarer; a house left open (an empty window frame, a door hanging loose) makes them likelier. */
export const defenceFactor = (s: GameState): number => Math.min(1.3, Math.max(0.4, 1 - 0.07 * defence(s)));

function rollOutcome(s: GameState, sceneId: string, c: Choice, text: Choice['text']): Outcome {
  if (!c.outcomes?.length) return { w: 1, text: text ?? '', fx: c.fx, goto: c.goto };
  const rows = c.outcomes.filter((o) => testAll(s, o.if));
  const night = atCabin(s) && encounterOf(sceneId)?.trig === 'night';
  const guard = night ? defenceFactor(s) : 1;
  const o = pickW(s, rows, (r) => {
    let w = r.w;
    for (const m of r.mods ?? []) if (testAll(s, m.if)) w *= m.mul;
    if (guard < 1 && harmful(r.fx)) w *= guard;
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
  feed(s, resolveText(s, sc.text));
  const hearth = HEARTH_ROOM[id];
  if (hearth) { const note = hearthNote(s, hearth.loc); if (note) feed(s, note); }
  apply(s, sc.onEnter);
  if (s.talk && !id.startsWith('talk:') && !isNpcScene(s, id)) s.scene = talkId(s.talk);
}

const isNpcScene = (s: GameState, id: string): boolean => !!s.talk && !!NPC[s.talk]?.scenes?.some((x) => x.id === id);

/** Called whenever the screen is left with nothing open (other systems hook in: sleep resumes, the waking flag clears). */
const closers: ((s: GameState) => void)[] = [];
export const onSceneClosed = (f: (s: GameState) => void): void => { closers.push(f); };

function settle(s: GameState): void {
  // nothing left to show: run anything waiting
  while (!s.scene && s.queue.length && !s.flags['dead'] && !s.ended) {
    const next = s.queue.shift()!;
    if (ENCOUNTER[next] || SCENES[next]) enterScene(s, next);
  }
  if (!s.scene && !s.talk && !s.flags['dead'] && !s.ended) for (const f of closers) f(s);
}

const INDOORS = new Set(['cabin', 'room', 'cellar', 'station', 'tower', 'mine', 'tunnel', 'train']);
/** Going from one place to another inside a location: boards underfoot indoors, leaf litter outdoors. Looking about stays silent. */
function moveSound(s: GameState, from: string, to: string): void {
  if (s.where.at !== 'loc' || from === to) return;
  const loc = s.where.loc;
  if (SCENE_LOC[from] !== loc || SCENE_LOC[to] !== loc) return;
  const kind = getScene(s, to)?.kind ?? LOCATION[loc]?.kind;
  if (!kind || kind === 'void') return;
  if (INDOORS.has(kind)) { if (Math.random() < 0.5) emit({ type: 'sound', id: 'floor' }); } else if (Math.random() < 0.7) emit({ type: 'sound', id: 'walk' });
}

/** Pick choice i (index into the scene's own choice list). */
export function choose(s: GameState, sceneId: string, i: number): void {
  const sc = getScene(s, sceneId);
  const c = sc?.choices[i];
  if (!sc || !c) return;
  if (!testAll(s, c.if) || !testAll(s, c.needs)) return;
  if (c.noRepeat && prevPick === `${sceneId}:${i}`) { lastPick = prevPick; return; } // same action twice in a row: ignored
  lastPick = `${sceneId}:${i}`;
  const talkBefore = s.talk;
  const hk = heardKey(sceneId, c);
  const before = (s.heard ??= {})[hk];
  feed(s, c.label, 'you');
  if (c.once) s.flags[onceKey(sceneId, c)] = true;
  if (c.daily) s.flags[dailyKey(sceneId, c)] = true;
  // a topic raised with someone, in the topic list or in one of their own scenes, is remembered as said
  if (c.id && (isTalk(sceneId) || isNpcScene(s, sceneId))) s.flags[`said:${isTalk(sceneId) ? sceneId.slice(5) : s.talk}:${c.id}`] = true;
  if (c.time) advance(s, c.time, s.where.at === 'cabin' ? 'work' : 'travel');
  const o = rollOutcome(s, sceneId, c, c.repeat && c.again && before !== undefined ? c.again : c.text);
  const said = resolveText(s, o.text);
  s.heard[hk] = textHash(said);
  feed(s, said);
  // the same action with the same outcome as the last one adds nothing to the board
  const f = s.feed;
  const n = f.length;
  if (n >= 4 && f[n - 2].k === 'you' && f[n - 4].k === 'you' && f[n - 4].s === f[n - 2].s && f[n - 3].s === f[n - 1].s) f.splice(n - 2, 2);
  apply(s, guarded(s, sceneId, o.fx, !!c.outcomes?.length));
  if (s.flags['dead'] || s.ended) { s.scene = null; s.talk = null; return; }

  const goto = o.goto ?? c.goto;
  const isTalkScene = isTalk(sceneId);
  // an effect opened a conversation
  if (s.talk && s.talk !== talkBefore) { s.scene = talkId(s.talk); return; }
  if (goto === 'leave') {
    s.scene = null; s.node = null; s.talk = null;
    if (s.where.at === 'loc') beginReturn(s);
    return;
  }
  if (goto && goto !== 'end') { moveSound(s, sceneId, goto); enterScene(s, goto); return; }

  // looking through the spy-hole changes nothing: the visitor is still at the door
  if (c.id === 'peek' && sc.door) { s.scene = sceneId; return; }
  if (sceneId === 'hub') { s.scene = null; settle(s); return; }
  if (s.talk) {
    // 'end' closes the conversation, from the topic list or from one of the person's own scenes
    if (goto === 'end' && (isTalkScene || isNpcScene(s, sceneId))) {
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
  if (b === 'danger' || b === 'suspense') { s.director.lastDanger = day; s.director.quietUntil = s.t + 150; }
  if (b === 'discovery') s.director.lastDiscovery = day;
}

/** Which beats the pacing wants next, most wanted first. */
export function wantedBeats(s: GameState): Beat[] {
  const d = s.director;
  const day = dayOf(s);
  // a dark hearth wants fear: past the second stage nothing gives you a breather
  const dk = atCabin(s) ? darkStage(s) : 0;
  if (dk >= 2) return ['danger', 'suspense', 'unease', 'curiosity'];
  if (dk === 1 && s.stats.mind >= 30 && s.stats.health >= 35) return ['unease', 'suspense', 'danger', 'curiosity'];
  if (d.tension > 65 || day - d.lastDanger < 1) return ['relief', 'comfort', 'curiosity'];
  if (s.stats.mind < 30 || s.stats.health < 35) return ['comfort', 'relief', 'curiosity'];
  if (day - d.lastDiscovery >= 3) return ['discovery', 'curiosity', 'unease'];
  if (d.tension < 28 && day - d.lastDanger >= 2 && day >= 3) return ['unease', 'suspense', 'danger', 'curiosity'];
  if (d.lastBeat === 'comfort' || d.lastBeat === 'relief') return ['curiosity', 'unease', 'discovery'];
  return ['comfort', 'curiosity', 'unease'];
}

export type EncFilter = (e: Encounter) => boolean;

/** Days before an encounter can come again. Radio broadcasts come round sooner with the radio on its shelf by the
 * window, and again sooner once Costin has seen to the set: each halves the wait. */
export function cooldown(s: GameState, e: Encounter): number {
  const cd = e.cd ?? 6;
  if (e.trig !== 'radio') return cd;
  const k = (s.cabin.upgrades.includes('radio_shelf') ? 0.5 : 1) * (s.flags['costin_radio_tuned'] ? 0.5 : 1);
  return Math.max(1, Math.round(cd * k));
}

export function eligible(s: GameState, e: Encounter, trig: Trigger, routeTags?: string[]): boolean {
  if (e.trig !== trig || e.w <= 0) return false;
  const last = s.seen[e.id];
  const day = dayOf(s);
  if (last !== undefined && (e.once || day - last < cooldown(s, e))) return false;
  if (e.route && !(routeTags ?? []).some((t) => e.route!.includes(t))) return false;
  // closed shutters keep the night's window visits away; the thorn fence keeps animals out of the yard
  if (e.visit === 'window' && trig === 'night' && hasUp(s, 'shutters')) return false;
  if (e.visit === 'yard' && e.cat === 'wild' && hasUp(s, 'thorn_fence')) return false;
  return testAll(s, e.when);
}

/** Effects that only touch the mood of a moment: a quiet event made of nothing else gives the body nothing. */
const MOOD_FX = new Set<Effect['t']>(['stat', 'tension', 'sound', 'cue', 'log', 'time']);
const BODY_STATS = new Set(['food', 'water', 'health']);
const moodCache = new Map<string, boolean>();
/** A calm event that changes nothing but mood: a song, sun on the boards, resin burning. */
export function moodOnly(e: Encounter): boolean {
  const hit = moodCache.get(e.id);
  if (hit !== undefined) return hit;
  const fx: Effect[] = [];
  for (const sc of [e, ...(e.sub ?? [])]) {
    fx.push(...(sc.onEnter ?? []));
    for (const c of sc.choices) { fx.push(...(c.fx ?? [])); for (const o of c.outcomes ?? []) fx.push(...(o.fx ?? [])); }
  }
  const r = e.cat === 'quiet' && e.beats.includes('comfort')
    && fx.every((f) => MOOD_FX.has(f.t) && !(f.t === 'stat' && BODY_STATS.has(f.k)));
  moodCache.set(e.id, r);
  return r;
}
/** Starving, nobody sits singing: below the hunger warning the purely calm moments hold off. Finds still come. */
const STARVING = 22;

export function pickEncounter(s: GameState, trig: Trigger, routeTags?: string[], filter?: EncFilter): Encounter | null {
  const want = wantedBeats(s);
  const starving = s.stats.food < STARVING;
  const rows = ENCOUNTERS.filter((e) => eligible(s, e, trig, routeTags) && (!filter || filter(e)) && !(starving && moodOnly(e)));
  return pickW(s, rows, (e) => {
    let w = e.w;
    const rank = Math.min(...e.beats.map((b) => { const k = want.indexOf(b); return k < 0 ? 9 : k; }));
    w *= rank === 0 ? 3 : rank === 1 ? 2 : rank === 2 ? 1.3 : 0.45;
    if (s.seen[e.id] === undefined) w *= 1.4;
    if (s.mode === 'forgiving' && e.beats.includes('danger')) w *= 0.7;
    // what comes to a cold house comes first to it
    const dk = atCabin(s) ? darkStage(s) : 0;
    if (e.cat === 'dark') w *= 2 + dk;
    // and crowds out the ordinary: from the second stage the house's own small events mostly stop
    else if (dk >= 2 && (trig === 'night' || trig === 'cabin')) w *= dk >= 3 ? 0.12 : 0.4;
    // a fire kept for days on end keeps the worst away, but it is also what draws things by night: the longer the streak
    // and the more hearths of the ring burn unheld, the likelier the night visit is something that has come to see the fire
    if (flameStreak(s) >= 3 && e.beats.includes('danger')) w *= 0.6;
    if (trig === 'night') {
      const a = attention(s);
      if (e.beats.includes('suspense')) w *= 1 + 0.35 * a;
      if (e.beats.includes('danger')) w *= 1 + 0.15 * a;
    }
    return w;
  });
}

/** A follow-up queued with `later` plays through its own trigger, at the first moment its conditions hold. */
function dueScheduled(s: GameState, trig: Trigger, routeTags?: string[], filter?: EncFilter): Encounter | null {
  const day = dayOf(s);
  for (let i = 0; i < s.sched.length; i++) {
    const it = s.sched[i];
    if (it.day > day) continue;
    const e = ENCOUNTER[it.id];
    // a once encounter that has already played is not played again, even when queued twice
    if (!e || (e.once && s.seen[e.id] !== undefined)) { s.sched.splice(i, 1); i--; continue; }
    const fits = e.trig === trig && (!e.route || (routeTags ?? []).some((t) => e.route!.includes(t))) && (!filter || filter(e));
    if (!fits || !testAll(s, e.when)) { if (day - it.day > (e.expire ?? 6)) { s.sched.splice(i, 1); i--; } continue; }
    s.sched.splice(i, 1);
    return e;
  }
  return null;
}

/** Try to start an encounter for a trigger. Returns true if one began. */
export function trigger(s: GameState, trig: Trigger, routeTags?: string[], scheduledOnly = false, filter?: EncFilter): boolean {
  if (s.scene || s.talk || s.flags['dead'] || s.ended) return false;
  const e = dueScheduled(s, trig, routeTags, filter) ?? (scheduledOnly ? null : pickEncounter(s, trig, routeTags, filter));
  if (!e) return false;
  // the tripwire bells or the stones on the porch give warning of a night visitor
  if (trig === 'night' && e.visit && atCabin(s)) {
    if (hasUp(s, 'bell_wire')) feed(s, 'The tins on the tripwire rattle in the dark. Something has crossed into the clearing.', 'bad');
    else if (hasUp(s, 'noise_trap') && e.visit !== 'yard') feed(s, 'Stones clatter off the porch boards. Something has stepped onto the porch.', 'bad');
  }
  enterScene(s, e.id);
  // what stands between you and it, said plainly before you choose
  if (trig === 'night' && e.visit && atCabin(s)) feed(s, houseOdds(s), 'q');
  return true;
}

export function startEncounter(s: GameState, id: string): void {
  if (s.scene) s.queue.push(id); else enterScene(s, id);
}
