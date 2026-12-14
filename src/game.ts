// The game's verbs. The interface calls these; each changes the state and returns.
import { AILMENT } from './content/ailments';
import { JLINKS, NPC, SCENES } from './content/index';
import { isPluralName, ITEM, itOf, plural } from './content/items';
import { PART_REPAIRS, RECIPE, RECIPES } from './content/recipes';
import { UPGRADE, UPGRADES } from './content/upgrades';
import { emit } from './engine/bus';
import { residentsOf, testAll } from './engine/cond';
import { addJournal, apply, rollLoot, unlockFeature } from './engine/fx';
import { atCabin, chance, clamp, DAY, dayOf, deepWinter, feed, hasFeature, hourOf, phaseOf, rint, seasonOf, stretchOf, toldThisStretch, whileTimePasses } from './engine/state';
import type { GameState, Job, LeakSpot, Part, Recipe, Stack, Upgrade, WindowState } from './engine/types';
import { canPay, displaySlots, hasTools, hasUp, pay } from './systems/cabin';
import { add, feedGained, bestTool, lightSource, type Light, count, countSpendable, countTag, fixEquip, move, reach, remove, removeTag, wearTag } from './systems/inv';
import { bedWet, dripVessel, LEAK_WHERE, leakWant, PATCH_CAP, VESSEL, vesselsInUse, workSlow } from './systems/parts';
import { bondAdd, buyPrice, giftValue, npcOf, remember, sellPrice, shortOf, stockOf, stockTake } from './systems/npc';
import { darkStage, encounterMul, gapMin, tellFedBy } from './systems/dark';
import { nightFrom, nightMul } from './systems/listener';
import { enterScene, onSceneClosed, trigger } from './systems/scenes';
import { type Activity, addAilment, advance, bedWarmth, cureAilment, GRATE_KG, grateLoad, isSnowing, isWet, litOf, mendMarks, setMark } from './systems/world';
import { MARKS } from './content/marks';
import { canWet, fireHere, wornStack } from './systems/wet';

const outdoors = (s: GameState, minutes: number, act: Activity = 'work'): void => {
  s.flags['outdoors'] = true;
  advance(s, minutes, act);
  delete s.flags['outdoors'];
  if (atCabin(s) && (isWet(s.weather) || isSnowing(s.weather))) setMark(s, 'mud'); // you bring the weather in on your boots
};

export function begin(s: GameState): void {
  feed(s, 'The fire has almost gone out.');
  feed(s, 'You are lying on bare boards in a room you do not know. Rain on a roof. A few coals in a stone fireplace, going from orange to grey.', 'q');
}

// ------------------------------------------------------------------------ fire
export function fireWord(s: GameState): string {
  const h = s.fire.heat;
  if (h <= 0) return 'dead';
  if (h < 13) return s.fire.banked ? 'covered embers' : 'embers';
  if (h < 30) return 'low';
  if (h < 55) return 'steady';
  if (h < 80) return 'bright';
  return 'roaring';
}
export const fuelsHere = (s: GameState): Stack[] => reach(s).filter((x) => ITEM[x.id]?.fuel);
/** How long a fuel burns, for a label: "5 min", "1.5 h". */
export const burnTime = (min: number): string => (min >= 60 ? `${Math.round(min / 6) / 10} h` : `${Math.round(min)} min`);
/** What to tell the player about a fuel before they put it on. */
export function fuelNote(id: string): string {
  const f = ITEM[id]?.fuel;
  if (!f) return '';
  const catching = f.tinder ? 'Catches at once' : f.catch >= 30 ? 'Needs a hot fire to catch' : f.catch >= 10 ? 'Slow to catch' : 'Catches quickly';
  return `${catching}; burns about ${burnTime(f.burn)}.`;
}

export function stoke(s: GameState, id: string): void {
  const d = ITEM[id];
  const f = d?.fuel;
  if (!f || count(s, id) < 1) return;
  const fi = s.fire;
  if (grateLoad(s) + d.w > GRATE_KG) { feed(s, 'The grate is full. Let it burn down a little.', 'q'); return; }
  const flame = fi.fuel.some((p) => litOf(p) >= 1);
  const damp = !!d.tags?.includes('damp');
  if (fi.heat <= 0 && fi.coals <= 0) {
    const light = lightSource(s, false);
    if (!light) { feed(s, 'The fireplace is stone cold and you have nothing to strike a light with.', 'bad'); return; }
    const tinder = f.tinder ? id : reach(s).find((x) => ITEM[x.id]?.fuel?.tinder)?.id;
    if (!tinder && light !== 'ember') { feed(s, 'A cold fireplace needs tinder first: twigs, bark or paper.', 'q'); return; }
    spendLight(s, light);
    if (tinder && tinder !== id) { remove(s, tinder, 1); const t = ITEM[tinder].fuel!; fi.fuel.push({ id: tinder, left: t.burn, total: t.burn, lit: 1 }); }
    if (light === 'ember') fi.coals = Math.max(fi.coals, 40);
    fi.heat = 14;
    feed(s, light === 'match' ? 'The match flares. You cup it to the tinder and hold still until it catches.'
      : light === 'ember' ? 'You tip the live coals from the ember pot into the grate and blow on them. They catch.'
      : light === 'lens' ? 'You hold the lens over the tinder until a white point of sun makes it smoke, then blow it into a flame.'
      : 'Sparks land in the tinder. A thread of smoke, then a small flame.', 'good');
    emit({ type: 'sound', id: 'crack' });
  } else if (damp && !flame) {
    feed(s, 'The damp wood only smokes on the embers. It needs a proper flame under it, or drying first.', 'q');
    return;
  }
  remove(s, id, 1);
  // tinder catches from a flame or live coals at once; anything bigger has to catch from the fire under it
  const first = !s.flags['stoked'];
  const lit = f.tinder || first ? 1 : 0;
  fi.fuel.push({ id, left: f.burn, total: f.burn, lit });
  fi.banked = false;
  if (lit && fi.heat < 13) fi.heat = 13;
  if (first) {
    s.flags['stoked'] = true;
    feed(s, 'You feed the coals and breathe on them until your head swims. A flame stands up. The room comes out of the dark around you, a wall at a time.', 'good');
    unlockFeature(s, 'warmth');
  } else {
    const strong = flame && fi.heat >= 30;
    const pl = plural(id);
    const line = damp ? (pl ? 'They hiss and steam. They have to dry out on the flames before they will burn.' : 'It hisses and steams. It has to dry out on the flames before it will burn.')
      : f.tinder ? (f.spark ? (pl ? 'They catch with a crack and a spray of sparks.' : 'It catches with a crack and a spray of sparks.') : pl ? 'They flare up at once.' : 'It flares up at once.')
      : !flame ? (pl ? 'They sit on the coals and smoke. With no flame under them, they will be slow to catch; kindling would help.' : 'It sits on the coals and smokes. With no flame under it, it will be slow to catch; kindling would help.')
      : f.catch >= 10 && !strong ? (pl ? 'They lie on the small flames, blackening. A fire this low will take a long while to get them going.' : 'It lies on the small flames, blackening. A fire this low will take a long while to get it going.')
      : f.catch >= 10 ? (pl ? 'The flames lick up round them. They will take a little while to catch properly.' : 'The flames lick up round it. It will take a little while to catch properly.')
      : f.spark ? (pl ? 'They catch with a crack and a spray of sparks.' : 'It catches with a crack and a spray of sparks.') : `The fire takes ${itOf(id)}.`;
    feed(s, `${d.name}. ${line}`, 'q');
  }
  if (id === 'book_poems' || id === 'book_tales' || id === 'book_almanac') { s.flags['burned_a_book'] = true; s.stats.mind = clamp(s.stats.mind - 3); }
  advance(s, 2);
}

export function bank(s: GameState): void {
  const fi = s.fire;
  if (fi.heat < 13) return;
  fi.banked = !fi.banked;
  feed(s, fi.banked ? 'You rake ash over the coals and close the chimney flap. It will keep low and slow till morning.' : 'You rake the ash back. The fire breathes in and brightens.', 'q');
}

export function siftAsh(s: GameState): void {
  const n = Math.floor(s.fire.ash);
  if (n < 1) return;
  s.fire.ash -= n;
  add(s, 'ash', Math.min(n, 6));
  advance(s, 10, 'work');
  feed(s, 'You rake out the cold ash and sift it through your fingers into a tin.', 'q');
  if (chance(s, 0.12)) { const it = ['nails', 'old_coin', 'scrap_metal', 'bone'][rint(s, 0, 3)]; add(s, it, 1); feed(s, `Something in the ash: ${ITEM[it].name.toLowerCase()}. You did not put it there.`); }
}

export function sweepFlue(s: GameState): void {
  if (countTag(s, 'brush') < 1) return;
  advance(s, 40, 'work');
  s.fire.soot = 5;
  feed(s, 'You work the brush up the chimney. Soot comes down like black snow. The fire draws clean afterwards.', 'good');
}

// ------------------------------------------------------------------ body & use
/** How an item is taken: eaten, drunk or smoked. */
export function verbOf(id: string): 'eat' | 'drink' | 'smoke' {
  const d = ITEM[id];
  const f = d?.food;
  if (f?.verb) return f.verb;
  return d?.cat === 'drink' || (f?.water && !f.food) ? 'drink' : 'eat';
}

/** What lights a smoke: the fire, or a match or lighter from your things. Null when there is nothing. */
/** Use up what striking the light costs. */
function spendLight(s: GameState, l: Light): void {
  if (l === 'match') remove(s, 'matches', 1);
  else if (l === 'lighter') wearTag(s, 'firestarter', 2);
  else if (l === 'flint') wearTag(s, 'blade', 1);
  else if (l === 'ember') { remove(s, 'ember_pot', 1); add(s, 'clay_pot', 1, { quiet: true }); }
}
const LIGHT_LINE: Record<Light, string> = {
  fire: 'a splinter from the fire', steel: 'the fire steel', lighter: 'the lighter', match: 'a match',
  flint: 'sparks struck from the flint on your blade', lens: 'the lens, focusing the sun', ember: 'a coal from the ember pot',
};
const smokeLight = (s: GameState): Light | null => lightSource(s);

export function eat(s: GameState, id: string): void {
  const d = ITEM[id];
  const f = d?.food;
  if (!f || count(s, id) < 1) return;
  const verb = verbOf(id);
  const one = f.unit ?? `the ${d.name.toLowerCase()}`;
  let line = `You ${verb} ${one}.`;
  if (verb === 'smoke') {
    const light = smokeLight(s);
    if (!light) { feed(s, `You have nothing to light ${one} with.`, 'q'); return; }
    if (light !== 'ember') spendLight(s, light); // a cigarette does not need the pot's coals, only one of them
    line = `You light ${one} with ${LIGHT_LINE[light]} and smoke it.`;
  }
  remove(s, id, 1);
  const st = s.stats;
  const add2 = (k: keyof typeof st, v?: number): void => { if (v) st[k] = clamp(st[k] + v); };
  add2('food', f.food); add2('water', f.water); add2('mind', f.mind); add2('warmth', f.warmth); add2('rest', f.rest); add2('health', f.health);
  if (f.leaves) add(s, f.leaves, 1, { quiet: true });
  const eased = useMedEffects(s, id); // a medicine, or a tea that treats what ails you
  if (eased.length) line += ` ${eased.join(', ')}.`;
  const hot = d.tags?.includes('hot');
  if (hot && atCabin(s) && s.fire.heat >= 13) { line += ' It is still hot, and you feel better for it.'; st.mind = clamp(st.mind + 2); }
  // something hot inside you mends the body a little: a real meal more than a cup
  if (hot) st.health = clamp(st.health + (f.food ? 4 : 1.5));
  feed(s, line, 'q');
  // clean hands from the washstand halve the chance of a bad stomach that day
  if (f.risk && chance(s, f.risk * (s.mode === 'forgiving' ? 0.75 : 1) * (s.flags['washed_today'] ? 0.5 : 1))) addAilment(s, f.ill ?? 'gutrot');
  if (d.tags?.includes('meal') && atCabin(s) && residentsOf(s).length && !s.flags['shared_today']) {
    s.flags['shared_today'] = true;
    for (const r of residentsOf(s)) bondAdd(s, r, 1);
  }
  unlockFeature(s, 'hunger');
  advance(s, 5);
}

function useMedEffects(s: GameState, id: string): string[] {
  const d = ITEM[id];
  const helped: string[] = [];
  for (const a of [...s.ailments]) {
    const def = AILMENT[a.id];
    const direct = d.med?.cures?.includes(a.id);
    const byTag = (d.tags ?? []).some((t) => def?.treat?.includes(t));
    if (!direct && !byTag) continue;
    const outright = (d.tags ?? []).some((t) => ['antibiotic', 'antidote', 'blacksalt', 'kit'].includes(t)) && direct;
    if (outright || (id === 'black_salt' && a.id === 'marked')) { cureAilment(s, a.id); helped.push(`${def.name} cured`); }
    else if (!a.treated) { a.treated = true; a.since = s.t; helped.push(`${def.name} treated`); }
  }
  return helped;
}

export function useMed(s: GameState, id: string): void {
  const d = ITEM[id];
  if (!d?.med || count(s, id) < 1) return;
  const helped = useMedEffects(s, id);
  if (!helped.length && !d.med.health && !d.med.mind && !d.med.rest) { feed(s, 'It would do nothing for what ails you now.', 'q'); return; }
  // a one-of-a-kind thing is never used up, so its comfort comes once a day, not every ten minutes
  const daily = `used_${id}_today`;
  if (d.unique && !helped.length && s.flags[daily]) { feed(s, 'It has done what it can for you today.', 'q'); return; }
  if (d.unique) s.flags[daily] = true;
  else remove(s, id, 1);
  const st = s.stats;
  if (d.med.health) st.health = clamp(st.health + d.med.health);
  if (d.med.mind) st.mind = clamp(st.mind + d.med.mind);
  if (d.med.rest) st.rest = clamp(st.rest + d.med.rest);
  feed(s, helped.length ? `${d.name}: ${helped.join(', ').toLowerCase()}.` : `You use the ${d.name.toLowerCase()}.`, 'good');
  advance(s, 10);
}

export function readItem(s: GameState, id: string): void {
  const d = ITEM[id];
  if (!d || count(s, id) < 1) return;
  if (d.read) addJournal(s, d.read);
  if (d.teaches?.length && !s.flags[`read:${id}`]) {
    s.flags[`read:${id}`] = true;
    for (const r of d.teaches) { if (!s.recipes.includes(r)) s.recipes.push(r); s.flags[`learned:${r}`] = true; }
    advance(s, 40);
    feed(s, `You read the ${d.name.toLowerCase()} by the light you have. There are things in it you can make now.`, 'good');
    s.stats.mind = clamp(s.stats.mind + 3);
  } else if (d.tags?.includes('book') && !s.flags['read_today']) {
    s.flags['read_today'] = true;
    advance(s, 40);
    s.stats.mind = clamp(s.stats.mind + 5);
    feed(s, `An hour with the ${d.name.toLowerCase()}. For an hour you forget where you are.`, 'q');
  } else feed(s, d.desc, 'q');
}

export function useItem(s: GameState, id: string): void {
  const d = ITEM[id];
  if (!d?.use || count(s, id) < 1 || s.scene) return;
  if (SCENES[d.use.scene]) enterScene(s, d.use.scene);
}

export function placeItem(s: GameState, id: string): void {
  const d = ITEM[id];
  if (!d?.comfort || count(s, id) < 1 || !atCabin(s)) return;
  if (s.cabin.placed.length >= displaySlots(s)) { feed(s, 'There is nowhere left to put it. Shelves would help.', 'q'); return; }
  remove(s, id, 1);
  s.cabin.placed.push(id);
  feed(s, `You find a place for the ${d.name.toLowerCase()}. The room looks more lived in.`, 'good');
}
export function unplaceItem(s: GameState, i: number): void {
  const id = s.cabin.placed[i];
  if (!id) return;
  const owner = Object.entries(s.npcs).find(([who, n]) => NPC[who]?.keepsake === id && n.status === 'home');
  if (owner) { feed(s, `That belongs to ${shortOf(s, owner[0])}. It stays where they put it.`, 'q'); return; }
  s.cabin.placed.splice(i, 1);
  delete s.flags[`got:${id}`];
  add(s, id, 1, { quiet: true, to: 'stash' });
}

// ------------------------------------------------------------------ rest & wait
/** Night visits come only between 23:00 and 05:00; sitting up, from an hour or two sooner once your fires are noticed (`from`). */
export const isNightHour = (t: number, from = 23): boolean => { const h = (t % DAY) / 60; return h >= from || h < 5; };

/** Lying down in the evening or the night, you sleep through the night and wake some time between 06:30 and 08:00, later when worn out.
 *  The day turns at 06:00, so the morning always comes with the waking. By day it is a nap, as long as the tiredness asks for. */
function sleepLength(s: GameState): { min: number; nap: boolean } {
  const h = hourOf(s);
  if (h >= 19 || h < 5) {
    const wake = Math.min(480, rint(s, 39, 48) * 10 + (s.stats.rest < 35 ? 20 : 0));
    return { min: (DAY + wake - (s.t % DAY)) % DAY, nap: false };
  }
  return { min: Math.min(300, Math.max(60, Math.round((100 - s.stats.rest) / 1.6) * 10 / 1.2)), nap: true };
}

const BACK_TO_BED = ['You lie down again and wait for sleep to come back.', 'Back under the covers. It is a long time before your eyes close.', 'You lie down once more. The night is not over yet.'];
export function sleep(s: GameState, minutes?: number): void {
  if (!atCabin(s) || s.scene || s.talk) return;
  // a night's sleep (or the rest of one) ends at its exact hour; only a nap or a set length is rounded to ten minutes
  const plan = minutes !== undefined ? { min: minutes, nap: true } : s.sleepDebt > 0 ? { min: s.sleepDebt, nap: false } : sleepLength(s);
  const want = plan.nap ? Math.max(60, Math.round(plan.min / 10) * 10) : Math.max(10, plan.min);
  // going back to bed after being woken carries on the same night's sleep, and says so in a line not yet used tonight
  const again = s.sleepDebt > 0 && s.vars['sleep_stretch'] !== undefined;
  if (!again) s.vars['sleep_stretch'] = stretchOf(s);
  const back = again ? BACK_TO_BED.find((t) => !toldThisStretch(s, t)) : undefined;
  if (back) whileTimePasses(() => feed(s, back, 'q')); // still owed sleep here, so it counts against the night you lay down in
  s.sleepDebt = 0;
  delete s.vars['sleep_on'];
  delete s.flags['woke'];
  s.vars['sleep_day0'] = s.lastDay;
  s.vars['sleep_w0'] = Math.round(s.stats.warmth);
  s.vars['sleep_lit0'] = s.fire.heat >= 13 ? 1 : 0;
  if (!again) feed(s, s.fire.heat >= 13 ? 'You lie down with your back to the fire.' : 'You lie down in the cold and pull what you have around you.', 'q');
  restFor(s, want, 1);
}

/** Sleep `want` minutes at `rate` of the usual rest. A night visit may wake you, once a night, between 23:00 and 05:00. */
function restFor(s: GameState, want: number, rate: number): void {
  const end = s.t + want;
  const asleep = (min: number): void => {
    s.vars['rest_rate'] = Math.round(rate * 100);
    advance(s, min, 'sleep');
    delete s.vars['rest_rate'];
  };
  // a dark house: from the second stage sleep always breaks; at the fourth it breaks again and again, by day as well
  const dk = atCabin(s) ? darkStage(s) : 0;
  const lock = dk >= 4 ? 120 : 480;
  const moments: number[] = [];
  // the next waking can come no sooner than `lock` after the last one
  const from = Math.max(s.t + 30, (s.vars['night_woken_at'] ?? -9999) + lock + 10);
  for (let t = Math.ceil(from / 10) * 10; t <= end - 30; t += 10) if (isNightHour(t) || dk >= 3) moments.push(t);
  const watched = (s.vars['watched_tonight'] ?? 0) > 0;
  // the night after a ring fire is relit, something always comes; the more your fires are noticed, the likelier a visit
  const relit = !!s.flags['relit_night'] && atCabin(s);
  if (moments.length && chance(s, dk >= 2 || relit ? 1 : Math.min(0.95, (watched ? 0.55 : 0.72) * nightMul(s)))) {
    asleep(moments[rint(s, 0, moments.length - 1)] - s.t);
    if (s.flags['dead']) return;
    s.flags['woke'] = true;
    if (trigger(s, isNightHour(s.t) ? 'night' : 'cabin')) { s.sleepDebt = end - s.t; s.vars['night_woken_at'] = s.t; return; }
    delete s.flags['woke'];
  }
  asleep(end - s.t);
  if (s.flags['dead']) return;
  wakeUp(s);
}

/** How you wake, by how well you slept: ten ways of saying it, never the same one twice running. */
const WAKE: { rest: number; t: string }[] = [
  { rest: 80, t: 'You wake rested, and for a moment you do not remember where you are.' },
  { rest: 80, t: 'You slept deep, and you wake with a clear head.' },
  { rest: 80, t: 'You wake easily, the way you used to before all this.' },
  { rest: 80, t: 'You come awake slowly, rested all the way through.' },
  { rest: 50, t: 'You wake stiff, but better.' },
  { rest: 50, t: 'There is an ache across your shoulders, but the worst of the tiredness has gone.' },
  { rest: 50, t: 'Your sleep came in pieces, but there were enough of them.' },
  { rest: 0, t: 'You wake unrefreshed.' },
  { rest: 0, t: 'Your eyes are gritty and your head is heavy. It was not enough sleep.' },
  { rest: 0, t: 'Sleep would not hold you. You get up as tired as you lay down.' },
];

function wakeLine(s: GameState): string {
  const band = s.stats.rest > 80 ? 80 : s.stats.rest > 50 ? 50 : 0;
  const pool = WAKE.map((w, i) => ({ ...w, i })).filter((w) => w.rest === band && w.i !== s.vars['wake_line']);
  const w = pool[rint(s, 0, pool.length - 1)];
  s.vars['wake_line'] = w.i;
  return w.t;
}

function wakeUp(s: GameState): void {
  const w0 = s.vars['sleep_w0'] ?? s.stats.warmth, lit0 = !!s.vars['sleep_lit0'];
  feed(s, `${wakeLine(s)} ${sleptWarm(s, w0, lit0)}`, 'q');
  tellFedBy(s);
  if (darkStage(s) >= 1) feed(s, 'Your dreams were of a cold room, and of someone standing at the foot of the bed. The sleep did you little good.', 'bad');
  // a whole night by a living fire gives back what the dark took
  if (lit0 && s.fire.heat >= 13 && s.ailments.some((a) => a.id === 'hollowed') && cureAilment(s, 'hollowed')) feed(s, 'You wake by the fire and feel whole again, as if something has been put back.', 'good');
  if (s.lastDay !== (s.vars['sleep_day0'] ?? s.lastDay)) dawnEvent(s, true);
}

// A night visit that ends with `sleepOn` sends you back to sleep until you would have woken; the waking flag lasts only as long as the scene.
onSceneClosed((s) => {
  delete s.flags['woke'];
  const r = s.vars['sleep_on'];
  if (r === undefined) return;
  delete s.vars['sleep_on'];
  if (!atCabin(s) || s.sleepDebt <= 0) return;
  const left = s.sleepDebt;
  s.sleepDebt = 0;
  restFor(s, left, r / 100);
});

/** What kept you warm in the night, or did not: the fire, the bed, or nothing at all. */
function sleptWarm(s: GameState, w0: number, lit0: boolean): string {
  const lit = s.fire.heat >= 13, dw = s.stats.warmth - w0, bed = bedWarmth(s);
  const cover = count(s, 'quilt') > 0 ? 'the quilt' : count(s, 'blanket') > 0 ? 'the blanket' : count(s, 'mattress') > 0 ? 'the straw' : null;
  const WARMER = ['You are warmer now than when you lay down.', 'The chill you went to bed with is gone.', 'For once your hands and feet are warm.'];
  const COLDER = ['The cold is in your joints.', 'Your feet are numb, and it takes a while to stop shivering.', 'You are colder now than when you lay down.'];
  const after = dw >= 4 ? ` ${WARMER[rint(s, 0, 2)]}` : dw <= -12 ? ` ${COLDER[rint(s, 0, 2)]}` : '';
  if (lit) return `The fire burned on while you slept${cover ? `, and ${cover} kept its heat close around you` : ''}.${after}`;
  const died0 = lit0 ? 'The fire sank to embers while you slept' : 'There was no fire to keep you';
  if (bedWet(s)) return `${died0}, and the bedding was wet from the roof. It held none of your heat, and you woke again and again.${after}`;
  const died = lit0 ? 'The fire sank to embers while you slept' : 'There was no fire to keep you';
  if (cover && bed >= 0.6) return `${died}, but the bed was warm: under ${cover} your own heat stayed with you.${after}`;
  if (cover || bed >= 0.5) return `${died}. The bed held a little of your heat, not all of it.${after}`;
  return `${died}. On the bare bedstead the cold came in from every side, and you slept curled tight round yourself.${after}`;
}

/** The morning's event. Waking, it can be anything written for waking up; up already, only follow-ups and events marked `awake`. */
function dawnEvent(s: GameState, woke: boolean): void {
  if (s.vars['dawn_evt'] === s.lastDay) return;
  s.vars['dawn_evt'] = s.lastDay;
  if (s.scene || s.talk) return;
  if (woke) s.flags['woke'] = true;
  if (trigger(s, 'dawn', undefined, true)) return;
  if (chance(s, 0.75) && trigger(s, 'dawn', undefined, false, woke ? undefined : (e) => !!e.awake)) return;
  delete s.flags['woke'];
}

/** Kneel at running water on the way and drink from your hands: free, cold, and not quite safe. */
export function drinkStream(s: GameState): void {
  if (s.where.at !== 'travel' || s.scene) return;
  const d = ITEM['dirty_water'].food!;
  s.stats.water = clamp(s.stats.water + (d.water ?? 0));
  feed(s, 'You kneel where the water runs fastest and drink from your cupped hands. It is cold enough to ache in your teeth.', 'q');
  if (d.risk && chance(s, d.risk * (s.mode === 'forgiving' ? 0.75 : 1))) addAilment(s, d.ill ?? 'gutrot');
  unlockFeature(s, 'thirst');
  advance(s, 5);
}

export function wait(s: GameState, minutes: number): void {
  advance(s, minutes, 'idle');
  feed(s, minutes >= 60 ? 'An hour goes by.' : 'Time passes.', 'q');
}

/** Called after any cabin action that used time: this is where the house's own events happen. */
export function afterCabin(s: GameState, minutes: number): void {
  if (!atCabin(s) || s.scene || s.talk || s.flags['dead'] || s.ended) return;
  // up before the house: the morning's event comes between 06:00 and 09:00, and only one written for someone already awake
  const h = hourOf(s);
  if (s.lastDay !== (s.vars['dawn_evt'] ?? 1) && h >= 6 && h < 9) { dawnEvent(s, false); if (s.scene) return; }
  const trig = isNightHour(s.t, nightFrom(s)) ? 'night' : 'cabin';
  if (trigger(s, trig, undefined, true)) return;
  if (!s.flags['stoked'] || minutes <= 0) return;
  // a dark hearth brings things sooner and closer together; past the third stage there is no quiet spell at all
  const dk = darkStage(s);
  if (s.t - s.director.lastEvent < gapMin(s) || (dk < 3 && s.t < s.director.quietUntil)) return;
  const cap = dk >= 4 ? 0.95 : dk >= 2 ? 0.8 : 0.6;
  const p = Math.min(cap, (minutes / 60) * (trig === 'night' ? 0.28 * nightMul(s) : 0.2) * 1.5 * encounterMul(s));
  if (chance(s, p)) trigger(s, trig);
}

// ------------------------------------------------------------------- gathering
export function gatherWood(s: GameState, hours = 1): void {
  const total = new Map<string, number>();
  let done = 0;
  for (let h = 0; h < hours && !s.flags['dead']; h++) {
    outdoors(s, 60, 'heavy');
    const wet = isWet(s.weather) || s.weather === 'mist' || s.weather === 'fog' || isSnowing(s.weather);
    // an hour of dragging deadfall brings in some fifteen or twenty kilos, most of it wrist-thick stuff
    const got: [string, number][] = [[wet ? 'damp_branches' : 'branches', rint(s, 10, 14)], ['twigs', rint(s, 3, 6)]];
    if (chance(s, 0.4)) got.push([['pinecone', 'bark', 'birch_bark', 'moss', 'resin'][rint(s, 0, 4)], rint(s, 1, 3)]);
    if (countTag(s, 'chop') > 0) {
      const kind = chance(s, 0.15) ? 'oak_log' : chance(s, 0.5) ? 'birch_log' : 'pine_log';
      // oak sheds the wet; birch and pine come in soaked about half the time, still birch and pine
      const soaked = wet && kind !== 'oak_log' && chance(s, 0.5);
      got.push([soaked ? (kind === 'pine_log' ? 'damp_pine_log' : 'damp_log') : kind, rint(s, 4, 6) + (hasUp(s, 'chopping_block') ? 1 : 0) + (countTag(s, 'fell') > 0 ? 2 : 0)]);
      const msg = wearTag(s, 'chop', 3); if (msg) feed(s, msg, 'bad');
    }
    for (const [id, n] of got) { add(s, id, n, { quiet: true }); total.set(id, (total.get(id) ?? 0) + n); }
    done++;
  }
  if (!done) return;
  // one entry however many hours it took
  const axe = countTag(s, 'chop') > 0;
  const lead = done === 1
    ? (axe ? 'An hour with the hatchet at the edge of the clearing.' : 'An hour dragging fallen wood out of the firs.')
    : (axe ? `${done} hours with the hatchet, and the clearing edge is bare of dead wood.` : `${done} hours of dragging fallen wood out of the firs, back and forth until your arms ache.`);
  feed(s, lead, 'q');
  feedGained(s, [...total]);
}

export function forage(s: GameState): void {
  if (['evening', 'night'].includes(phaseOf(s))) { feed(s, 'It is too dark under the trees to find anything.', 'q'); return; }
  outdoors(s, 60);
  if (s.flags['dead']) return;
  // a little over half of the hours outside bring a moment of their own; the rest are spent picking
  if (chance(s, 0.55) && trigger(s, 'forage')) return;
  const season = seasonOf(s);
  const tab = season === 'autumn' ? 'forage_autumn' : season === 'thaw' ? 'forage_thaw' : 'forage_winter';
  // in the deep winter fresh snow buries what is left: while it falls, half the hours bring nothing at all
  if (deepWinter(s) && isSnowing(s.weather) && chance(s, 0.5)) {
    feed(s, 'An hour digging at the new snow under the trees with numb hands. Everything that grows is under it, frozen hard. Nothing worth carrying.', 'q');
    return;
  }
  const rows = rollLoot(s, tab);
  const room = 10 - count(s, 'pine_needles');
  if (room > 0 && chance(s, 0.7)) rows.push(['pine_needles', Math.min(room, rint(s, 3, 5))]);
  for (const [id, n] of rows) add(s, id, n, { quiet: true });
  feed(s, rows.length ? 'An hour among the trees.' : 'An hour among the trees. Nothing worth carrying.', 'q');
  feedGained(s, rows);
}

/** What everything you carry will hold on a trip to the water: vessels standing under a drip stay where they are. */
export function vesselCap(s: GameState): number {
  let n = 0;
  for (const [id, cap] of Object.entries(VESSEL)) n += cap * Math.max(0, count(s, id) - (atCabin(s) ? vesselsInUse(s, id) : 0));
  return Math.min(n, 8);
}
/** Snow lies to be gathered: always in winter, and for a couple of days after it falls. */
export const snowLying = (s: GameState): boolean => isSnowing(s.weather) || (seasonOf(s) === 'winter') || dayOf(s) - (s.vars['last_snow'] ?? -99) <= 2;
export const wellFrozen = (s: GameState): boolean => !!s.flags['well_frozen_today'];

export function fetchWater(s: GameState, from: 'stream' | 'well' | 'snow'): void {
  if (vesselCap(s) < 1) { feed(s, 'You have nothing to carry water in.', 'q'); return; }
  if (from === 'well') {
    if (wellFrozen(s)) { feed(s, 'The well is frozen over. The bucket bounces off the ice.', 'q'); return; }
    const n = Math.min(4, vesselCap(s));
    outdoors(s, 12);
    add(s, 'clean_water', n, { quiet: true });
    feed(s, `The winch creaks. The bucket comes up cold and clear, and you fill what you brought: ${n === 1 ? 'one measure' : `${n} measures`}.`, 'q');
    feedGained(s, [['clean_water', n]]);
  } else if (from === 'snow') {
    if (!snowLying(s)) { feed(s, 'There is no clean snow left lying, only grey slush.', 'q'); return; }
    outdoors(s, 10);
    add(s, 'dirty_water', Math.min(2, vesselCap(s)), { quiet: true });
    feed(s, 'You pack snow into whatever will hold it and set it by the fireplace to melt.', 'q');
    feedGained(s, [['dirty_water', Math.min(2, vesselCap(s))]]);
  } else {
    outdoors(s, 25);
    // the bank is mud and the good water is a step out: the boots go in
    const boots = wornStack(s, 'feet'), bd = boots && ITEM[boots.id];
    if (boots && bd && canWet(bd)) {
      const before = boots.wet ?? 0;
      boots.wet = Math.min(100, before + 40 * Math.max(0.05, 1 - (bd.wear?.rain ?? 0) / 8));
      if (boots.wet - before >= 15) feed(s, `You step in to reach the clean water and the stream comes in over your ${bd.name.toLowerCase()}.`, 'q');
    }
    const n = vesselCap(s);
    if (count(s, 'tuning_fork') > 0) {
      // the fork hums loudest over the spring that comes up clean through the stones
      add(s, 'clean_water', n, { quiet: true });
      feed(s, `The tuning fork in your pocket hums louder as you walk the bank. Where it is loudest, a spring comes up clean through the stones. You fill ${n === 1 ? 'one measure' : `${n} measures`} there. This water is safe to drink.`, 'q');
      feedGained(s, [['clean_water', n]]);
    } else {
      add(s, 'dirty_water', n, { quiet: true });
      feed(s, `Down to the stream and back, with everything that will hold water. ${n} ${n === 1 ? 'measure' : 'measures'}, cold enough to hurt your knuckles. Better boiled.`, 'q');
      feedGained(s, [['dirty_water', n]]);
    }
  }
  unlockFeature(s, 'thirst');
}

// -------------------------------------------------------------------- crafting
export function stationOk(s: GameState, r: Recipe): boolean {
  if (r.station === 'hands') return true;
  if (!atCabin(s)) return false;
  if (r.station === 'fire') return s.fire.heat >= 25;
  if (r.station === 'bench') return hasUp(s, 'workbench');
  return hasUp(s, 'smokehouse');
}
export const recipesKnown = (s: GameState): Recipe[] =>
  RECIPES.filter((r) => (!r.secret || s.recipes.includes(r.id)) && testAll(s, r.if));
export const hasToolsFor = (s: GameState, r: Recipe): boolean => hasTools(s, r.tools);
/** A unique thing you already hold cannot be made a second time. */
const uniqueHeld = (s: GameState, r: Recipe): boolean => r.out.some(([o]) => ITEM[o]?.unique && count(s, o) > 0);
export const canCraft = (s: GameState, r: Recipe): boolean => testAll(s, r.needs) && stationOk(s, r) && hasTools(s, r.tools) && canPay(s, r.in) && !uniqueHeld(s, r);
export function maxCraft(s: GameState, r: Recipe): number {
  if (!canCraft(s, r)) return 0;
  if (r.out.some(([o]) => ITEM[o]?.unique)) return 1;
  if (!r.in.length) return 3;
  let m = 20;
  for (const g of r.in) m = Math.min(m, Math.floor((g.id ? count(s, g.id) : countTag(s, g.tag!)) / g.n));
  return m;
}
export function craft(s: GameState, id: string, n = 1): void {
  const r = RECIPE[id];
  if (!r) return;
  let made = 0;
  for (let k = 0; k < n; k++) {
    if (!canCraft(s, r)) break;
    pay(s, r.in);
    // close work in a room with the window boarded and no lamp lit goes slowly
    const t = r.time * (r.kind === 'cook' && hasUp(s, 'pot_hook') ? 0.67 : 1) * (r.kind === 'cook' ? 1 : workSlow(s));
    advance(s, t, 'work');
    for (const [o, q] of r.out) add(s, o, q, { quiet: true });
    for (const tool of r.tools ?? []) wearTag(s, tool, 1.5);
    made++;
    if (s.flags['dead']) break;
  }
  if (!made) return;
  feed(s, `${r.name}.`, 'q');
  feedGained(s, r.out.map(([o, q]) => [o, q * made]));
  if (r.out.some(([o]) => ITEM[o].food?.cools)) s.vars['hot_since'] = s.t;
  if (r.kind === 'cook') { unlockFeature(s, 'cook'); emit({ type: 'sound', id: 'crack' }); }
  for (const [o] of r.out) if (ITEM[o].read) addJournal(s, ITEM[o].read!);
  fixEquip(s);
}

// -------------------------------------------------------------------- building
export const upgradesOpen = (s: GameState): Upgrade[] => UPGRADES.filter((u) => !s.cabin.upgrades.includes(u.id) && testAll(s, u.if));
export const canBuild = (s: GameState, u: Upgrade): boolean => testAll(s, u.needs) && canPay(s, u.cost) && hasTools(s, u.tools);
export function build(s: GameState, id: string): void {
  const u = UPGRADE[id];
  if (!u || s.cabin.upgrades.includes(id) || !canBuild(s, u) || !atCabin(s)) return;
  pay(s, u.cost);
  if (u.area === 'yard' || u.area === 'defence') outdoors(s, u.time, 'heavy'); else advance(s, u.time, 'work');
  for (const t of u.tools ?? []) wearTag(s, t, 3);
  s.cabin.upgrades.push(id);
  feed(s, u.built ?? `${u.name}: done.`, 'good');
  apply(s, u.fx);
  s.stats.mind = clamp(s.stats.mind + 3);
  emit({ type: 'sound', id: 'creak' });
}

const WINDOW_RANK: Record<WindowState, number> = { open: 0, rags: 1, boarded: 2, glazed: 3, pane: 4 };
/** Why a repair would do nothing now, or null when it would help: a patch cannot take a part past worn, other work
 *  only helps a part not yet tight, and nothing worse than what is in the window frame is worth putting in. The menu
 *  lists every repair all the time and greys these out with the reason, so none comes and goes as the part wears. */
export function repairBlock(s: GameState, part: Part, opt: number): string | null {
  const o = PART_REPAIRS[part]?.opts[opt];
  if (!o) return 'No such repair.';
  const v = s.cabin.parts[part];
  if (o.window && o.window !== s.cabin.window) return WINDOW_RANK[o.window] > WINDOW_RANK[s.cabin.window] ? null : 'what is in the frame now is better';
  if (o.q === 'patch' && v >= PATCH_CAP) return 'a patch can do no more; it wants a proper repair';
  if (v >= 96) return 'it needs nothing now';
  return null;
}
export const repairUseful = (s: GameState, part: Part, opt: number): boolean => repairBlock(s, part, opt) === null;
export function repairPart(s: GameState, part: Part, opt: number): void {
  const o = PART_REPAIRS[part]?.opts[opt];
  if (!o || !canPay(s, o.in) || !hasTools(s, o.tools) || !repairUseful(s, part, opt)) return;
  pay(s, o.in);
  if (part === 'roof' || part === 'chimney') outdoors(s, o.time, 'heavy'); else advance(s, o.time, 'work');
  for (const t of o.tools ?? []) wearTag(s, t, 2);
  const was = s.cabin.parts[part];
  let v = Math.max(was + o.gain, o.min ?? 0);
  // a patch holds the part together, no more; and anything nailed over the window replaces whatever was in it
  if (o.q === 'patch') v = Math.min(v, Math.max(was, PATCH_CAP));
  s.cabin.parts[part] = clamp(v);
  s.cabin.fix[part] = o.q;
  // the hole where the bottom log rotted out is closed once the walls are sound again
  if (part === 'walls' && s.cabin.parts.walls >= 60) delete s.flags['wall_hole'];
  if (o.window) s.cabin.window = o.window;
  // a roof mended properly stops the drips; a patch stops the worst of them
  if (part === 'roof') {
    const want = leakWant(s);
    if (s.cabin.leaks.length > want) {
      for (const l of s.cabin.leaks.slice(want)) if ((l.got ?? 0) >= 1) add(s, 'dirty_water', Math.floor(l.got!), { quiet: true, to: 'stash' });
      s.cabin.leaks = s.cabin.leaks.slice(0, want);
    }
  }
  mendMarks(s, part);
  const name = PART_REPAIRS[part]?.name.toLowerCase() ?? part;
  const are = part === 'walls' ? 'are' : 'is';
  feed(s, o.q === 'patch'
    ? `${o.label}. It will hold, for now. A patch like this works loose, and the ${name} will not be solid until it is mended properly.`
    : `${o.label}. The ${name} ${are} the better for it.`, 'good');
}

// ---------------------------------------------------------------- the drips
export { dripVessel };
export function catchDrip(s: GameState, spot: LeakSpot): void {
  const l = s.cabin.leaks.find((x) => x.spot === spot), id = dripVessel(s);
  if (!l || (l.under && l.under !== 'floor') || !id || !atCabin(s)) return;
  // what stands under a drip stays in the house
  const i = s.pack.findIndex((x) => x.id === id);
  if (i >= 0 && s.stash.filter((x) => x.id === id).reduce((n, x) => n + x.n, 0) <= vesselsInUse(s, id)) move(s, 'pack', i, 1);
  l.under = id; l.got = 0;
  advance(s, 2, 'idle');
  feed(s, `You set the ${ITEM[id].name.toLowerCase()} under the drip ${LEAK_WHERE[spot]}. Each drop lands in it with a small hollow note.`, 'q');
}
export function emptyDrip(s: GameState, spot: LeakSpot, takeAway = false): void {
  const l = s.cabin.leaks.find((x) => x.spot === spot);
  if (!l?.under || l.under === 'floor') return;
  const n = Math.floor(l.got ?? 0), name = ITEM[l.under].name.toLowerCase();
  if (n > 0) add(s, 'dirty_water', n, { quiet: true, to: 'stash' });
  l.got = 0;
  if (takeAway) { delete l.under; delete l.got; }
  advance(s, 3, 'idle');
  feed(s, n > 0 ? `You pour off what the ${name} caught: roof water, grey with soot and bits of moss. It wants boiling.` : `The ${name} has hardly anything in it yet.`, 'q');
  if (n > 0) feedGained(s, [['dirty_water', n]]);
}
/** Hang the bedding by the fire until it is dry. */
export function dryBedding(s: GameState): void {
  if (!bedWet(s) || s.fire.heat < 25) return;
  advance(s, 60, 'work');
  delete s.vars['bed_wet_until'];
  feed(s, 'You hang the bedding over a chair by the fire and turn it until it steams and stops steaming. It smells of smoke, but it is dry.', 'good');
}
export function breakIce(s: GameState): void {
  if (!wellFrozen(s)) return;
  outdoors(s, 20, 'heavy');
  delete s.flags['well_frozen_today'];
  feed(s, 'You lower a weighted bucket and drop it again and again until the ice in the well shaft cracks and black water comes up through it.', 'q');
}

export function mendCost(s: GameState, st: Stack): { ok: boolean; why: string } {
  const d = ITEM[st.id];
  const pl = plural(st.id);
  if (!d?.repair || st.c === undefined) return { ok: false, why: pl ? 'They cannot be mended.' : 'It cannot be mended.' };
  if (st.c >= 96) return { ok: false, why: pl ? 'They need nothing.' : 'It needs nothing.' };
  const tag = d.repair;
  if (tag === 'sharpen') return countTag(s, 'sharpen') > 0 || hasUp(s, 'grindstone') ? { ok: true, why: `Sharpen ${itOf(st.id)}` } : { ok: false, why: 'Needs a sharpening stone or file.' };
  if (tag === 'file') return countTag(s, 'file') > 0 ? { ok: true, why: `Dress ${itOf(st.id)} with a file` } : { ok: false, why: 'Needs a file.' };
  // a blade re-points a spear and is kept; it is a tool here, not a material
  if (tag === 'blade') return countTag(s, 'blade') > 0 ? { ok: true, why: `Re-point ${itOf(st.id)} with a blade` } : { ok: false, why: 'Needs a knife or a blade.' };
  // a one-of-a-kind thing is never spent, so it can't pay for a repair either
  return countSpendable(s, tag) > 0 ? { ok: true, why: `Uses one ${tag}` } : { ok: false, why: `Needs something for ${itOf(st.id)}: ${tag}.` };
}
export function mend(s: GameState, st: Stack): void {
  const d = ITEM[st.id];
  if (!mendCost(s, st).ok || st.c === undefined) return;
  const tag = d.repair!;
  if (tag !== 'sharpen' && tag !== 'file' && tag !== 'blade') removeTag(s, tag, 1);
  const gain = hasUp(s, 'bench_vise') ? 60 : hasUp(s, 'workbench') ? 45 : 30;
  st.c = Math.min(100, st.c + gain);
  advance(s, 20 * workSlow(s), 'work');
  feed(s, d.light ? `You fill and trim the ${d.name.toLowerCase()}.` : `You mend the ${d.name.toLowerCase()}.`, 'good');
}

// --------------------------------------------------------------------- defences
export function toggleAsh(s: GameState): void {
  if (s.cabin.ashLine) return;
  if (count(s, 'ash') < 1) { feed(s, 'You have no sifted ash. Rake out the fireplace.', 'q'); return; }
  remove(s, 'ash', 1);
  s.cabin.ashLine = true; s.flags['ash_line_laid'] = true;
  feed(s, 'You lay a line of ash across the doorstep, even and unbroken. In the morning you will see whether anything crossed it.', 'q');
  advance(s, 5);
}
export function toggleLamp(s: GameState): void {
  if (s.cabin.windowLamp) { s.cabin.windowLamp = false; delete s.flags['window_lamp_lit']; feed(s, hasUp(s, 'porch_lantern') ? 'You put out the window lamp and take the lantern in from the porch.' : 'You put out the window lamp.', 'q'); return; }
  if (countTag(s, 'lampfuel') + count(s, 'tallow') + count(s, 'candle_stub') < 1) { feed(s, 'Nothing to burn in it: lamp oil, animal fat or candle ends.', 'q'); return; }
  // candle ends stand on the sill by themselves; oil and fat need a lamp to burn in
  if (count(s, 'candle_stub') < 1 && !reach(s).some((x) => ITEM[x.id]?.tags?.includes('light') && ITEM[x.id]?.light && x.id !== 'torch')) { feed(s, 'You have oil or fat, but no lamp to burn it in.', 'q'); return; }
  s.cabin.windowLamp = true; s.flags['window_lamp_lit'] = true; s.flags['window_lamp_used'] = true;
  const where = hasUp(s, 'window_lamp') ? 'You set a lamp on the bracket in the window and light it. It can be seen from the ridge.' : 'You light a lamp on the windowsill. The light falls on the snow and the path outside.';
  feed(s, hasUp(s, 'porch_lantern') ? `${where} You hang a lantern on the porch hook as well.` : where, 'q');
}
/** Light, or put out, a lamp or candle that has been left in the cabin. It burns on its own, apart from the fire. */
export function toggleCabinLight(s: GameState, id: string): void {
  const d = ITEM[id];
  if (!d?.light || !atCabin(s)) return;
  const name = d.name.toLowerCase();
  if (s.cabin.lights[id]) { delete s.cabin.lights[id]; feed(s, `You put out the ${name}.`, "q"); return; }
  const st = s.stash.find((x) => x.id === id && (x.c ?? 0) > 0);
  const pl = plural(id);
  if (!st) { feed(s, s.stash.some((x) => x.id === id) ? `The ${name} ${pl ? 'are' : 'is'} spent.` : `The ${name} ${pl ? 'are' : 'is'} not set down here. Leave ${itOf(id)} in the cabin first.`, "q"); return; }
  const light = lightSource(s);
  if (!light) { feed(s, "Nothing to light it from: no flame in the grate, nothing to strike.", "q"); return; }
  if (light !== 'fire' && light !== 'ember') spendLight(s, light);
  s.cabin.lights[id] = true;
  feed(s, `You light the ${name}. ${pl ? 'They light' : 'It lights'} the corners the fire does not reach.`, "q");
}
export function toggleBar(s: GameState): void {
  s.cabin.barred = !s.cabin.barred;
  if (s.cabin.barred) s.flags['door_barred'] = true; else delete s.flags['door_barred'];
  const fitted = hasUp(s, 'door_bar');
  feed(s, s.cabin.barred ? (fitted ? 'The bar drops into its brackets.' : 'You wedge a plank under the latch and against the floor.') : (fitted ? 'You lift the bar from the door.' : 'You kick the plank out from under the latch.'), 'q');
}

// ----------------------------------------------------------------------- traces
/** Traces in the cabin that can be cleaned away now, and what doing it is called. */
export const marksToClean = (s: GameState): { id: string; label: string }[] =>
  (s.cabin.marks ?? []).flatMap((m) => { const c = MARKS[m.id]?.clean; return c ? [{ id: m.id, label: c }] : []; });
export function cleanMark(s: GameState, id: string): void {
  const d = MARKS[id];
  if (!d?.clean || !atCabin(s) || !(s.cabin.marks ?? []).some((m) => m.id === id)) return;
  setMark(s, id, false);
  advance(s, 10, 'work');
  feed(s, d.done ?? `${d.clean}. It is done.`, 'q');
}

export function windRadio(s: GameState): void {
  if (count(s, 'windup_radio') < 1 || s.scene) return;
  advance(s, 10);
  unlockFeature(s, 'radio');
  emit({ type: 'sound', id: 'static' });
  feed(s, 'Thirty turns of the crank. The dial glows the colour of weak tea. You turn it slowly through the static.', 'q');
  if (!trigger(s, 'radio')) { feed(s, 'Static from one end of the dial to the other. Nobody is broadcasting.', 'q'); }
}

// ----------------------------------------------------------------------- people
export function giveGift(s: GameState, npc: string, id: string): void {
  if (count(s, id) < 1 || ITEM[id]?.unique) return;
  // trust from gifts comes once a day per person; a second gift the same day is only thanked
  const today = dayOf(s);
  let v = giftValue(s, npc, id);
  if (v > 0 && s.vars[`gift_day:${npc}`] === today) v = 0;
  if (v > 0) s.vars[`gift_day:${npc}`] = today;
  remove(s, id, 1);
  bondAdd(s, npc, v);
  const nm = shortOf(s, npc);
  const it = ITEM[id].name.toLowerCase();
  feed(s, v >= 4 ? `${nm} turns the ${it} over in their hands and smiles. It is a good gift.` : v > 0 ? `${nm} thanks you for the ${it}.` : v < 0 ? `${nm} takes the ${it} and puts ${itOf(id)} aside without looking at ${itOf(id)}. They did not want ${itOf(id)}.` : `${nm} takes the ${it} with a nod.`, 'q');
  if (v >= 4) remember(s, npc, `You gave them ${ITEM[id].name.toLowerCase()}.`);
}
export function setJob(s: GameState, npc: string, job: Job): void {
  const n = npcOf(s, npc);
  if (n.status !== 'home' || !NPC[npc]?.jobs.includes(job)) return;
  n.job = job;
}
export function askAlong(s: GameState, npc: string | null): void {
  if (npc && (npcOf(s, npc).status !== 'home' || npcOf(s, npc).bond < 10)) { feed(s, npc ? `${shortOf(s, npc)} would rather stay by the fire.` : '', 'q'); return; }
  s.companion = npc;
  if (npc) feed(s, `${shortOf(s, npc)} will come with you.`, 'q');
}
export function barter(s: GameState, npc: string, giveIds: Record<string, number>, takeIds: Record<string, number>): boolean {
  let gv = 0, tv = 0;
  for (const [id, n] of Object.entries(giveIds)) gv += sellPrice(s, npc, id) * n;
  for (const [id, n] of Object.entries(takeIds)) tv += buyPrice(s, npc, id) * n;
  if (tv <= 0 || gv < tv) return false;
  const stock = Object.fromEntries(stockOf(s, npc));
  for (const [id, n] of Object.entries(takeIds)) if ((stock[id] ?? 0) < n) return false;
  for (const [id, n] of Object.entries(giveIds)) if (count(s, id) < n) return false;
  for (const [id, n] of Object.entries(giveIds)) remove(s, id, n);
  for (const [id, n] of Object.entries(takeIds)) { add(s, id, n, { quiet: true }); stockTake(s, npc, id, n); }
  // a fair deal builds trust once a day; a generous one more than a fair one
  if (s.vars[`barter_day:${npc}`] !== dayOf(s)) { s.vars[`barter_day:${npc}`] = dayOf(s); bondAdd(s, npc, gv - tv >= 3 ? 2 : 1); }
  feed(s, `You and ${shortOf(s, npc)} shake on it.`, 'q');
  feedGained(s, Object.entries(takeIds));
  return true;
}

// ---------------------------------------------------------------------- journal
/** An entry written while your mind was bad cannot be trusted, or joined to another, until you go over it. */
export const unsureEntry = (s: GameState, id: string): boolean => !!s.journal.find((j) => j.id === id)?.unsure;

export function linkEntries(s: GameState, a: string, b: string): boolean {
  if (unsureEntry(s, a) || unsureEntry(s, b)) return false;
  const l = JLINKS.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  const key = l ? `${l.a}+${l.b}` : '';
  if (!l || s.links.includes(key)) return false;
  s.links.push(key);
  feed(s, l.text, 'good');
  apply(s, l.fx);
  s.director.lastDiscovery = dayOf(s);
  return true;
}

export { hasFeature, bestTool };

// ------------------------------------------------------------- wet clothes
/** Take a wet thing off and hang it by the fire where you are: it dries about twice as fast as on you. */
export function hangToDry(s: GameState, st: Stack): void {
  const d = ITEM[st.id];
  if (!st.wet || !canWet(d) || fireHere(s) <= 0 || !s.pack.includes(st)) return;
  const slot = d.wear!.slot;
  if (s.equip[slot] === st.id && wornStack(s, slot) === st) delete s.equip[slot];
  st.hung = true;
  const pl = isPluralName(d.name);
  feed(s, `You take off the ${d.name.toLowerCase()} and hang ${pl ? 'them' : 'it'} close to the fire. Steam starts to come off ${pl ? 'them' : 'it'}.`, 'q');
}
export function takeDown(s: GameState, st: Stack): void {
  if (!st.hung) return;
  delete st.hung;
  feed(s, `You take the ${ITEM[st.id].name.toLowerCase()} down from by the fire.`, 'q');
}
