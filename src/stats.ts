// Anonymous play statistics for the author: how far playthroughs get and where they stop. Sent only from the real site,
// only once a game is begun or continued, and never from a game the developer panel was opened in. Every message is the
// whole summary of one playthrough and replaces the one before, so a lost message does no harm.
import { editRun, type RunRecord } from './engine/history';
import { dayOf } from './engine/state';
import type { GameState } from './engine/types';
import { type Play, type Step, STEPS, type Why } from './stats-shape';

const URL_ = '/api/ping';
/** Set by the statistics page on the author's own devices: their games are not counted. */
const MINE = 'vatra:mine';
const IDLE = 120_000, HIDE_GAP = 120_000, TICK = 15_000;
/** News is held this long, so that things happening together (a death, then waking) go as one message and in order. */
const HOLD = 4_000;

/** The real site, or the local Netlify server it is tested with. */
const home = (): boolean => { const l = globalThis.location; return l?.hostname === 'playvatra.com' || l?.host === 'localhost:8888'; };
const mine = (): boolean => { try { return localStorage.getItem(MINE) === '1'; } catch { return false; } };

let cur: GameState | null = null;
let sound = false;
let mins = 0, sat = '', lastInput = 0, lastSent = 0, wired = false;
let held: { why: Why; timer: ReturnType<typeof setTimeout> } | null = null;

const newId = (): string => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

/** The story steps this playthrough has reached so far. */
export function stepsOf(s: GameState, r: RunRecord): Step[] {
  const f = Object.values(r.fates);
  const has: Record<Step, boolean> = {
    fire: !!s.flags['stoked'], day2: r.day >= 2, out: Object.keys(s.visited).length > 0, met: f.length > 0,
    home: f.some((x) => x === 'lived' || x === 'kept'), book: !!s.flags['know_ledger'],
    hearth1: r.hearths >= 1, hearth4: r.hearths >= 4, hearth8: r.hearths >= 8, ending: r.endings.length > 0,
  };
  return STEPS.filter((k) => has[k] || r.steps?.includes(k));
}

export function playOf(s: GameState, r: RunRecord, why: Why, touch: boolean, snd: boolean): Play {
  const st = s.stats, w = s.where;
  return {
    id: r.rid!, began: r.began, why, mode: s.mode, again: !!r.again, touch, sound: snd,
    mins: Math.round((r.mins ?? 0) * 10) / 10, sits: r.sits ?? 1, day: r.day, deaths: r.deaths, causes: (r.causes ?? []).slice(-12),
    notches: r.notches, hearths: r.hearths, endings: r.endings, steps: r.steps ?? [], places: r.places ?? [], fates: r.fates,
    journal: s.journal.length, built: s.cabin.upgrades.length, over: r.over,
    stop: {
      day: dayOf(s), hour: Math.floor((s.t % 1440) / 60), at: w.at === 'loc' ? w.loc : w.at === 'travel' ? `to:${w.to}` : 'cabin', scene: s.scene ?? '',
      food: Math.round(st.food), water: Math.round(st.water), warmth: Math.round(st.warmth), rest: Math.round(st.rest), mind: Math.round(st.mind), health: Math.round(st.health),
    },
  };
}

/** Bring the record's statistics up to date. */
export function noteStats(s: GameState, add: { mins?: number; sit?: boolean; cause?: string } = {}): RunRecord {
  return editRun(s, (r, all) => {
    if (!r.rid) { r.rid = newId(); r.again = all.length > 1; }
    r.mins = (r.mins ?? 0) + (add.mins ?? 0);
    if (add.sit) r.sits = (r.sits ?? 0) + 1;
    if (add.cause) r.causes = [...(r.causes ?? []), add.cause].slice(-12);
    r.places = [...new Set([...(r.places ?? []), ...Object.keys(s.visited)])];
    r.steps = stepsOf(s, r);
  });
}

function send(why: Why, add: { sit?: boolean; cause?: string } = {}): void {
  const s = cur;
  if (!s || !home() || mine()) return;
  try {
    noteStats(s, { ...add, mins });
    mins = 0;
    const going = why === 'hide' || why === 'leave';
    if (!going) {
      if (held) clearTimeout(held.timer);
      held = { why, timer: setTimeout(() => { held = null; post(s, why); }, HOLD) };
      return;
    }
    // the page may be about to close: send now, unless there is nothing much to add
    if (held) clearTimeout(held.timer);
    else if (why === 'hide' && Date.now() - lastSent < HIDE_GAP) return;
    held = null;
    post(s, why);
  } catch { /* statistics must never get in the way of the game */ }
}
function post(s: GameState, why: Why): void {
  try {
    const r = noteStats(s);
    if (r.dev) return;
    lastSent = Date.now();
    navigator.sendBeacon?.(URL_, JSON.stringify(playOf(s, r, why, matchMedia('(pointer: coarse)').matches, sound)));
  } catch { /* statistics must never get in the way of the game */ }
}

function wire(): void {
  if (wired) return;
  wired = true;
  const touch = (): void => { lastInput = Date.now(); };
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(e, touch, { passive: true });
  setInterval(() => { if (cur && document.visibilityState === 'visible' && Date.now() - lastInput < IDLE) mins += TICK / 60_000; }, TICK);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send('hide'); });
}

/** A game is on the screen: begun, continued, or gone on with after a death or an ending. */
export function playStarted(s: GameState, snd: boolean): void {
  if (!home()) return;
  wire();
  cur = s; sound = snd; lastInput = Date.now();
  if (document.getElementById('dev')?.classList.contains('open')) playTampered(s);
  // going on after a death is the same sitting
  const sitting = `${s.seed}${s.mode}`;
  send('start', { sit: sat !== sitting });
  sat = sitting;
}
export function playNoted(s: GameState, why: 'dawn' | 'death' | 'ending', snd: boolean, cause?: string): void { if (cur) { cur = s; sound = snd; send(why, { cause }); } }
/** Back at the title. */
export function playLeft(): void { if (cur) send('leave'); cur = null; sat = ''; }
/** The developer panel was used in this game: it is never counted from here on. */
export function playTampered(s: GameState): void { if (home()) editRun(s, (r) => { r.dev = true; }); }
