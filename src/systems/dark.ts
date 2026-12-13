// The cold hearth. When the cabin fire dies, a clock starts: the longer the ninth fire stays dark, the worse the
// house gets. Relighting stops the clock at once.
//
// State (all in vars and flags, so old saves need nothing):
//   var `dark_since`      the minute the fire died (absent while it burns)
//   var `dark_stage`      0..4, kept up to date every tick so content can test v('dark_stage', ...)
//   var `dark_peak`       the worst stage of this dark spell
//   var `dark_ring`       the minute the last ring hearth went out because of the dark
//   var `dark_carry`      minutes already on the clock the next time the fire dies (left by a death in the dark)
//   var `dark_carry_until` the day that carry is forgotten
//   var `dark_sign_at`    the minute the last sign was shown
//   var `dark_signs_seen` a bit per sign already shown, cleared stage by stage once all of a stage's have come
//   var `flame_streak`    days in a row the fire has not died
//   var `fed_by_npc`      set while a resident has kept the fire in; told on waking or coming home
//   flag `dark_today`     the fire died since the last dawn
import { NPC } from '../content/index';
import { ITEM } from '../content/items';
import { RING } from '../content/hearths';
import { emit } from '../engine/bus';
import { residentsOf } from '../engine/cond';
import { atCabin, chance, clamp, DAY, dayOf, feed, rint } from '../engine/state';
import type { GameState, Part } from '../engine/types';
import { coolHearth, keeperOf } from './hearths';
import { addAilment, fireMinutes, GRATE_KG, grateLoad, setMark } from './world';

/** Hours of darkness at which each stage begins. */
export const DARK_STAGES = [2, 12, 24, 48];

export function darkHours(s: GameState): number {
  const since = s.vars['dark_since'];
  return since === undefined ? 0 : Math.max(0, (s.t - since) / 60);
}

export function darkStage(s: GameState): number {
  if (s.vars['dark_since'] === undefined) return 0;
  const h = darkHours(s);
  let n = 0;
  for (const at of DARK_STAGES) if (h >= at) n++;
  return n;
}

/** How much more often things come, by stage, on top of the lit-fire rate. */
const MUL = [1, 2, 2.5, 3, 4];
/** The least time between two events at the cabin, by stage. */
const GAP = [80, 60, 45, 30, 20];
/** Extra mind lost every ten minutes at the cabin, by stage. */
export const DARK_DRAIN = [0, 0.12, 0.25, 0.45, 0.7];

export const encounterMul = (s: GameState): number => MUL[darkStage(s)];
export const gapMin = (s: GameState): number => GAP[darkStage(s)];

const STAGE_LINE = [
  '',
  'The cold has gone all the way through the room. The corners have started making small sounds, sounds a warm house does not make.',
  'There is ice on the inside of the window. The ash on the hearthstone has been disturbed, and you did not touch it.',
  'Things in the cabin will not stay where you put them. A door you shut stands open. The dark in the corners stays there, whatever the light.',
  'Every sound in the valley stops at once. In the silence, something at the edge of the clearing is listening for your breathing.',
];
const STAGE_SOUND = ['', 'creak', 'breath', 'scratch', 'silence'];

/** Small wrong things between the stages: no choice, only a line. */
export const DARK_SIGNS: string[][] = [
  [],
  [
    'Somewhere in the walls something is breathing, slower than you.',
    'The ash in the grate has been smoothed flat, as if by a palm.',
    'A cup you left on the table has moved to the edge of it.',
    'The latch lifts a little, and settles again. Nobody is at the door.',
  ],
  [
    'There is a handprint of ice on the inside of the glass. The fingers are too long.',
    'Something has sat on the bed. The dent is still there, and still cold.',
    'Your name is said once, very quietly, from under the floor.',
    'The cold coming off the fireplace is colder than the room.',
  ],
  [
    'Wet footprints cross the floor to the bed and do not come back.',
    'From the dark grate comes the sound of someone chewing.',
    'Someone breathes on the back of your neck, slow and cold. The room behind you is empty.',
    'You hear your own voice outside, asking to be let in.',
  ],
  [
    'Something taps on the wall by your head, matching your heartbeat.',
    'You hear nothing at all: not the wind, not your own steps.',
    'The door is open. You do not remember opening it. Outside, the trees are closer.',
    'Every coal in the grate is turned to face the bed.',
  ],
];

/** The fire has died (called from the fire's own tick). The clock starts, with whatever a death in the dark left on it. */
export function onFireDied(s: GameState): void {
  if (!s.flags['stoked'] || s.vars['dark_since'] !== undefined) return;
  s.vars['dark_since'] = s.t - (s.vars['dark_carry'] ?? 0);
  delete s.vars['dark_carry'];
  delete s.vars['dark_carry_until'];
  s.flags['dark_today'] = true;
  s.vars['flame_streak'] = 0;
}

/** The fire is alight again: the clock stops at once. */
function relit(s: GameState): void {
  const peak = s.vars['dark_peak'] ?? 0;
  delete s.vars['dark_since'];
  delete s.vars['dark_peak'];
  delete s.vars['dark_ring'];
  s.vars['dark_stage'] = 0;
  if (peak >= 2 && atCabin(s)) feed(s, 'The flames take hold. Something in the walls goes quiet, and the room is only a room again.', 'good');
}

/** Every ten minutes, after the fire: keep the stage up to date and run what each new stage brings. */
export function tickDark(s: GameState): void {
  if (s.vars['dark_since'] === undefined) return;
  if (s.fire.heat >= 13) { relit(s); return; }
  // a scene gave one of the far fires away to keep the thing walking the ring from coming here
  if (s.flags['dark_ring_give']) { delete s.flags['dark_ring_give']; ringAnswers(s); }
  const was = s.vars['dark_stage'] ?? 0, now = darkStage(s);
  s.vars['dark_stage'] = now;
  if (now <= was) {
    // past stage 3 the ring keeps answering: another fire goes out for each further day of dark
    if (now >= 3 && s.t - (s.vars['dark_ring'] ?? s.t) >= DAY) ringAnswers(s);
    return;
  }
  s.vars['dark_peak'] = Math.max(s.vars['dark_peak'] ?? 0, now);
  for (let k = was + 1; k <= now; k++) enterStage(s, k);
}

function enterStage(s: GameState, k: number): void {
  s.director.tension = clamp(s.director.tension + 6 * k);
  // away from home you do not see it happen; the homecoming shows what it left
  if (atCabin(s)) {
    feed(s, STAGE_LINE[k], 'bad');
    s.vars['dark_sign_at'] = s.t; // the stage's own line counts as this stretch's sign
    emit({ type: 'sound', id: STAGE_SOUND[k] });
    if (k >= 3) emit({ type: 'cue', id: 'shadow' });
  }
  if (k >= 2) violate(s, k - 1);
  if (k === 3 || k === 4) ringAnswers(s);
}

/** Once an hour while dark: perhaps a sign. None again until the stage's others have all come, and only one in any one sleep:
 * awake, at least two hours apart; asleep, ten, so a night brings one thing that woke you, not a list. */
export function darkHourly(s: GameState): void {
  const k = s.vars['dark_stage'] ?? 0;
  if (k <= 0 || !atCabin(s) || s.scene) return;
  const asleep = s.vars['rest_rate'] !== undefined;
  if (s.t - (s.vars['dark_sign_at'] ?? -9999) < (asleep ? 600 : 120)) return;
  if (!chance(s, [0, 0.18, 0.28, 0.38, 0.45][k])) return;
  // each stage deals its signs like a deck: none comes again until all the others have been seen
  const deck = DARK_SIGNS[k].map((t, i) => ({ t, bit: 1 << (k * 4 + i) }));
  let seen = s.vars['dark_signs_seen'] ?? 0;
  let pool = deck.filter((x) => !(seen & x.bit));
  if (!pool.length) { for (const x of deck) seen &= ~x.bit; pool = deck; }
  const pick = pool[rint(s, 0, pool.length - 1)];
  s.vars['dark_signs_seen'] = seen | pick.bit;
  s.vars['dark_sign_at'] = s.t;
  feed(s, pick.t, 'q');
  if (k >= 2 && chance(s, 0.4)) emit({ type: 'sound', id: ['breath', 'scratch', 'steps', 'knock3'][rint(s, 0, 3)] });
}

/** What a cold house lets in: `n` things taken, spoiled, opened, marked or broken. */
export function violate(s: GameState, n: number): string[] {
  const done: string[] = [];
  // say it the way you would come to know it: on waking, or sitting right there and only now seeing it
  const asleep = s.vars['rest_rate'] !== undefined;
  const ways = ['steal', 'spoil', 'door', 'mark', 'break'];
  for (let i = 0; i < n; i++) {
    const way = ways[rint(s, 0, ways.length - 1)];
    if (way === 'steal') {
      const can = s.stash.filter((x) => { const d = ITEM[x.id]; return d && !d.unique && (d.food || d.fuel || d.med); });
      if (can.length) {
        const st = can[rint(s, 0, can.length - 1)];
        const k = Math.min(st.n, rint(s, 1, 3));
        st.n -= k;
        if (st.n <= 0) s.stash.splice(s.stash.indexOf(st), 1);
        done.push(`something has been at the ${ITEM[st.id].name.toLowerCase()} in your stores`);
        continue;
      }
    }
    if (way === 'spoil') {
      const food = s.stash.filter((x) => ITEM[x.id]?.food?.spoil !== undefined);
      if (food.length) {
        const st = food[rint(s, 0, food.length - 1)];
        s.stash.splice(s.stash.indexOf(st), 1);
        done.push(`grey mould has taken the ${ITEM[st.id].name.toLowerCase()}${asleep ? ' while you slept' : ', faster than any mould can grow'}`);
        continue;
      }
    }
    if (way === 'door' && s.cabin.barred) {
      s.cabin.barred = false;
      delete s.flags['door_barred'];
      done.push('the door you barred is unbarred');
      continue;
    }
    if (way === 'break') {
      const part: Part = (['walls', 'door', 'windows'] as Part[])[rint(s, 0, 2)];
      s.cabin.parts[part] = clamp(s.cabin.parts[part] - 4);
      done.push(part === 'walls' ? 'moss has been pulled out from between the logs' : part === 'door' ? (asleep ? 'there are scratches deep in the door' : 'there are scratches deep in the door, and you heard nothing') : 'a pane has a new crack');
      if (part === 'walls') setMark(s, 'moss');
      continue;
    }
    const marks: [string, string][] = [
      ['frost_inside', 'ice ferns have grown on the inside of the glass'],
      ['ash_prints', 'small bare prints cross the ash on the hearthstone'],
      ['chair_turned', asleep ? 'the chair has been turned to face the bed' : 'the chair has been turned to face the bed, and you never saw it move'],
      ['chair_pulled', 'the second chair has been pulled out from the table, as if for someone'],
    ];
    const [m, line] = marks[rint(s, 0, marks.length - 1)];
    setMark(s, m);
    done.push(line);
  }
  const told = [...new Set(done)];
  if (told.length && atCabin(s)) feed(s, `You notice that ${told.join(', and ')}.`, 'bad');
  return done;
}

/** The ninth fire is dark, and the ring feels it: one unkept fire you lit goes out. Kept fires hold. */
export function ringAnswers(s: GameState): void {
  s.vars['dark_ring'] = s.t;
  const lit = RING.filter((h) => s.flags[h.flag] && !keeperOf(s, h.loc));
  if (!lit.length) return;
  // the fire with the least wood left goes first
  lit.sort((a, b) => (s.vars[`hfire:${a.loc}`] ?? 0) - (s.vars[`hfire:${b.loc}`] ?? 0));
  const h = lit[0];
  coolHearth(s, h.loc);
  feed(s, `Far off, toward ${h.place}, a fire you lit goes out. You feel it in your teeth.`, 'bad');
}

// ---------------------------------------------------------------- the streak
/** At dawn, before the day's flags are cleared: a day the fire never died is one more day on the streak. */
export function streakDawn(s: GameState): void {
  if (s.vars['dark_carry_until'] !== undefined && dayOf(s) >= s.vars['dark_carry_until']) { delete s.vars['dark_carry']; delete s.vars['dark_carry_until']; }
  if (!s.flags['stoked']) return;
  const cold = s.fire.heat <= 0 && s.fire.coals <= 0;
  if (cold || s.flags['dark_today'] || s.vars['dark_since'] !== undefined) { s.vars['flame_streak'] = 0; return; }
  const n = (s.vars['flame_streak'] ?? 0) + 1;
  s.vars['flame_streak'] = n;
  if (n >= 3) s.stats.mind = clamp(s.stats.mind + 2);
  if (!atCabin(s)) return;
  if (n === 3) feed(s, 'Three days and the fire has not gone out once. The cabin feels like yours. The nights have been quieter.', 'good');
  else if (n === 7) feed(s, 'A week, and the fire has never gone out. Whatever comes to the clearing at night now stops at the edge of the light and will not cross it.', 'good');
}

export const flameStreak = (s: GameState): number => s.vars['flame_streak'] ?? 0;

// ---------------------------------------------------------- people at home
/** Once an hour: someone who lives here puts wood on a fire that is running low while you sleep or are away.
 * They keep a fire in; they do not relight a dead one. */
export function residentsTend(s: GameState): void {
  const home = residentsOf(s);
  if (!home.length || !s.flags['stoked']) return;
  const asleep = s.vars['rest_rate'] !== undefined;
  if (atCabin(s) && !asleep) return;
  const fi = s.fire;
  if (fi.heat <= 0 && fi.coals <= 0) return;
  if (fireMinutes(s) >= 60) return;
  const order = ['oak_log', 'birch_log', 'pine_log', 'branches'];
  const id = order.find((x) => s.stash.some((st) => st.id === x && st.n > 0));
  if (!id) return;
  const d = ITEM[id];
  if (grateLoad(s) + d.w > GRATE_KG) return;
  const st = s.stash.find((x) => x.id === id)!;
  st.n -= 1;
  if (st.n <= 0) s.stash.splice(s.stash.indexOf(st), 1);
  fi.fuel.push({ id, left: d.fuel!.burn, total: d.fuel!.burn, lit: 0 });
  fi.banked = false;
  s.vars['fed_by_npc'] = Object.keys(s.npcs).indexOf(home[rint(s, 0, home.length - 1)]) + 1;
}

/** Tell the player who kept the fire in, once, when they wake or come home. */
export function tellFedBy(s: GameState): void {
  const i = s.vars['fed_by_npc'];
  if (!i) return;
  delete s.vars['fed_by_npc'];
  const id = Object.keys(s.npcs)[i - 1];
  const name = id ? NPC[id]?.name : undefined;
  if (name) feed(s, `${name} kept the fire in while you were gone from it.`, 'good');
}

// ---------------------------------------------------------------- after a death
/** Waking at the last dawn after dying with the fire dark: the house remembers. */
export function deathScar(dead: GameState, r: GameState): void {
  r.vars['flame_streak'] = 0;
  delete r.vars['dark_since']; delete r.vars['dark_peak']; delete r.vars['dark_ring'];
  r.vars['dark_stage'] = 0;
  if ((dead.vars['dark_stage'] ?? 0) < 1) return;
  r.vars['dark_carry'] = DARK_STAGES[0] * 60;
  r.vars['dark_carry_until'] = dayOf(r) + 2;
  addAilment(r, 'bones');
}
