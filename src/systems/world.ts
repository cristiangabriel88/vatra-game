// The simulation: time, fire, weather, body, mind, ailments, and what happens at each dawn.
import { AILMENT } from '../content/ailments';
import { MARKS } from '../content/marks';
import { ITEM } from '../content/items';
import { emit } from '../engine/bus';
import { isDark, residentsOf } from '../engine/cond';
import { atCabin, chance, clamp, DAY, dayOf, feed, hourOf, phaseOf, pickW, rint, rnd, seasonOf } from '../engine/state';
import type { GameState, Part, Season, StatKey, Weather } from '../engine/types';
import { bonus, comfort, hasUp, partsAvg } from './cabin';
import { add, carriedLight, clothingWarmth, count, countTag, fixEquip, remove, removeTag } from './inv';
import { npcDawn } from './npc';

export type Activity = 'idle' | 'work' | 'sleep' | 'travel';

// --------------------------------------------------------------------- weather
const TABLE: Record<Season, Partial<Record<Weather, number>>> = {
  autumn: { clear: 5, overcast: 6, drizzle: 5, rain: 5, downpour: 2, storm: 1.2, mist: 3, fog: 2, wind: 3, gale: 1, frost: 1.5, mild: 2, still: 0.5 },
  firstsnow: { clear: 4, overcast: 6, drizzle: 2, rain: 2, mist: 2, fog: 3, wind: 3, gale: 1.5, frost: 5, snow: 6, blizzard: 1, still: 0.8, storm: 0.4 },
  winter: { clear: 4, overcast: 5, fog: 2, wind: 3, gale: 2, frost: 6, snow: 7, blizzard: 2.2, still: 1.2 },
  thaw: { clear: 6, overcast: 4, drizzle: 4, rain: 3, mist: 3, mild: 6, wind: 2 },
};
const FAMILY: Weather[][] = [
  ['drizzle', 'rain', 'downpour', 'storm'], ['frost', 'snow', 'blizzard'], ['wind', 'gale'],
  ['mist', 'fog', 'overcast'], ['clear', 'mild'],
];
const WX_LINE: Record<Weather, string[]> = {
  clear: ['The cloud tears open. Stars, or sun, hard and clean.', 'The sky clears. The forest stands very sharp.'],
  overcast: ['A lid of grey cloud settles on the ridges.', 'The light goes flat and even.'],
  drizzle: ['A fine rain begins, too light to hear.', 'The air turns to wet wool.'],
  rain: ['Rain comes steadily through the firs.', 'Rain drums on the roof tiles.'],
  downpour: ['The rain thickens until the trees are only a sound.', 'Water sheets off the edge of the roof.'],
  storm: ['Thunder walks along the ridge.', 'The storm arrives all at once, like a slammed door.'],
  mist: ['Mist rises from the stream and pools between the trunks.', 'The clearing softens at its edges.'],
  fog: ['Fog. The woodshed is a rumour.', 'The fog comes down and takes the trees one row at a time.'],
  wind: ['Wind gets up. The firs begin their long hush.', 'A cold wind finds every gap.'],
  gale: ['The gale leans on the cabin until the beams speak.', 'The forest roars like surf.'],
  frost: ['Frost. Every twig is coated white.', 'The air has teeth this morning.'],
  snow: ['Snow begins, slow and without sound.', 'Snow is falling. The world is being put away.'],
  blizzard: ['The blizzard takes the sky and the ground both.', 'White, in every direction, moving.'],
  mild: ['A soft, mild air, almost kind.', 'The day is warm for the season. It feels borrowed.'],
  still: ['The wind drops. Then the birds stop. Nothing moves at all.', 'Stillness. Even the stream seems to be holding its breath.'],
};

function nextWeather(s: GameState): void {
  const tab = TABLE[seasonOf(s)];
  const fam = FAMILY.find((f) => f.includes(s.weather)) ?? [];
  const rows = (Object.keys(tab) as Weather[]).filter((w) => w !== s.weather);
  const ph = phaseOf(s);
  const w = pickW(s, rows, (k) => {
    let x = tab[k] ?? 0;
    if (fam.includes(k)) x *= 2.4;
    if ((k === 'mist' || k === 'fog') && (ph === 'dawn' || ph === 'night')) x *= 2;
    if (k === 'still') x *= dayOf(s) < 4 ? 0 : s.director.tension < 35 ? 1.6 : 0.5;
    if (k === 'storm' || k === 'blizzard') x *= s.mode === 'forgiving' ? 0.7 : 1;
    return x;
  }) ?? 'overcast';
  s.weather = w;
  s.weatherUntil = s.t + (w === 'still' ? rint(s, 50, 130) : w === 'storm' || w === 'blizzard' ? rint(s, 90, 240) : rint(s, 150, 420));
  const lines = WX_LINE[w];
  feed(s, lines[Math.floor(rnd(s) * lines.length)], 'q');
  if (w === 'storm') emit({ type: 'sound', id: 'thunder' });
  if (w === 'still') emit({ type: 'sound', id: 'silence' });
}

export const isWet = (w: Weather): boolean => ['drizzle', 'rain', 'downpour', 'storm'].includes(w);
export const isSnowing = (w: Weather): boolean => w === 'snow' || w === 'blizzard';

// ----------------------------------------------------------------- temperature
export function outsideTemp(s: GameState): number {
  const base: Record<Season, number> = { autumn: 7, firstsnow: 0, winter: -6, thaw: 9 };
  const ph: Record<string, number> = { night: -4, dawn: -3, morning: -1, afternoon: 3, dusk: 0, evening: -3 };
  const wx: Partial<Record<Weather, number>> = { clear: 1, rain: -1, downpour: -2, storm: -2, wind: -3, gale: -6, frost: -4, snow: -2, blizzard: -9, mild: 5, still: -1 };
  return base[seasonOf(s)] + ph[phaseOf(s)] + (wx[s.weather] ?? 0);
}
export function roomTemp(s: GameState): number {
  const pa = partsAvg(s);
  return outsideTemp(s) + 5 + bonus(s, 'insul') * 1.2 + pa * 0.04 + s.fire.heat * 0.36 * (0.6 + 0.4 * (pa / 100));
}
/** The cold as your skin meets it: the air where you are, what you wear, rain or snow on you, a little shelter. */
export function feltTemp(s: GameState): number {
  const cw = clothingWarmth(s);
  const inside = atCabin(s) && !s.flags['outdoors'];
  let t = (inside ? roomTemp(s) : outsideTemp(s)) + cw.warm * 0.55;
  if (!inside && (isWet(s.weather) || isSnowing(s.weather))) t -= Math.max(0, 7 - cw.rain * 0.9);
  if (!atCabin(s) && s.where.at === 'loc') t += 2; // some shelter among walls
  return t;
}

// ------------------------------------------------------------------ body heat
// Warmth comes from the fire. Away from a burning hearth the body gives its heat away, faster the colder it is;
// hard work makes some of it back. Asleep, the bed keeps what you have.

/** How well the bed holds your own heat: the old bedstead a little, each kind of bedding more. About 0.3 to 1.5. */
const BEDDING: Record<string, number> = { blanket: 0.35, quilt: 0.6, mattress: 0.3 };
export function bedWarmth(s: GameState): number {
  let b = 0.3 + (hasUp(s, 'straw_tick') ? 0.2 : 0) + (hasUp(s, 'bed_frame') ? 0.1 : 0);
  for (const [id, v] of Object.entries(BEDDING)) b += Math.min(id === 'blanket' ? 2 : 1, count(s, id)) * v;
  return Math.min(1.5, b);
}
/** How warm a burning fire can make you: the size of the fire above all, then the room, the night outside and your clothes. */
export function fireCeiling(s: GameState, act: Activity): number {
  const c = 20 + s.fire.heat * 1.05 + bonus(s, 'insul') * 3 + (partsAvg(s) - 60) * 0.15 + Math.min(0, outsideTemp(s)) * 0.7
    + clothingWarmth(s).warm * 0.4 + (act === 'sleep' ? bedWarmth(s) * 12 : 0);
  return Math.max(0, Math.min(100, c));
}
/** Heat lost in ten minutes with no fire to sit by. */
const chill = (felt: number): number => 0.2 + Math.max(0, 16 - felt) * 0.05;

/** The change in warmth over ten minutes. */
export function warmthStep(s: GameState, act: Activity): number {
  const w = s.stats.warmth;
  const inside = atCabin(s) && !s.flags['outdoors'];
  const felt = feltTemp(s);
  const hard = s.mode === 'forgiving' ? 0.85 : 1.12;
  if (inside && s.fire.heat >= 13) {
    // by a burning fire warmth climbs toward what it can give, and eases back if you came in warmer than that
    const top = fireCeiling(s, act);
    return w < top ? Math.min(0.4 + s.fire.heat / 60, (top - w) * 0.3) : -Math.min(0.4, (w - top) * 0.1);
  }
  if (inside && act === 'sleep') {
    // no fire, but the bed: it keeps your own heat in, and good bedding even gathers a little back
    const bed = bedWarmth(s);
    const keep = 18 + bed * 32 + Math.min(0, felt - 8) * (2.4 - bed); // a hard frost gets through thin bedding
    if (w < keep) return Math.min(0.12 + 0.18 * bed, keep - w);
    return -Math.min((chill(felt) * hard) / (1 + 3 * bed), w - keep);
  }
  // embers, a dead hearth, or out in the weather: warmth runs out steadily; work makes some of it back
  return -chill(felt) * hard * (act === 'work' ? 0.45 : act === 'travel' ? 0.65 : 1);
}

// ------------------------------------------------------------------------ fire
function tickFire(s: GameState, f: number): void {
  const fi = s.fire;
  if (fi.color !== 'none' && s.t > fi.colorUntil) fi.color = 'none';
  if (fi.fuel.length) {
    const cur = fi.fuel[0];
    const d = ITEM[cur.id]?.fuel ?? { heat: 40, burn: 30 };
    let rate = fi.banked ? 0.35 : 1;
    if (hasUp(s, 'fire_irons')) rate *= 0.88;
    cur.left -= 10 * f * rate;
    const draw = 0.75 + 0.25 * (s.cabin.parts.chimney / 100) - (fi.soot > 70 ? (fi.soot - 70) / 100 : 0);
    let target = d.heat * draw;
    if (fi.banked) target = Math.min(target, 30);
    const step = 7 * f;
    fi.heat += Math.max(-step, Math.min(step, target - fi.heat));
    fi.soot = Math.min(100, fi.soot + (d.smoke ?? 0.3) * 0.1 * f * (hasUp(s, 'chimney_cowl') ? 0.6 : 1));
    fi.ash += 0.03 * f;
    if (cur.left <= 0) {
      fi.fuel.shift();
      if (!fi.fuel.length && atCabin(s)) feed(s, 'The last of the wood settles into coals.', 'q');
    }
  } else if (fi.heat > 12) {
    fi.heat = Math.max(12, fi.heat - 5 * f);
  } else if (fi.heat > 0) {
    fi.heat -= (fi.banked ? 0.05 : 0.11) * f * (hasUp(s, 'hearth_stones') ? 0.7 : 1);
    if (fi.heat <= 0) {
      fi.heat = 0;
      fi.banked = false;
      s.flags['fire_died'] = true;
      if (atCabin(s)) feed(s, 'The fire is dead. The cold comes in like water under a door.', 'bad');
    }
  }
}

// ------------------------------------------------------------------------ body
const WARN: [StatKey, number, string][] = [
  ['food', 22, 'Hunger has stopped being a feeling and become a sound.'],
  ['water', 22, 'Your tongue is thick. You need to drink.'],
  ['warmth', 22, 'You cannot feel your fingers properly. You need heat.'],
  ['rest', 15, 'You are so tired the edges of things have begun to crawl.'],
  ['mind', 22, 'Your thoughts keep arriving a little late, in the wrong order.'],
  ['health', 30, 'You are in a bad way. One more hard thing could finish you.'],
];

function tickBody(s: GameState, f: number, act: Activity): void {
  const st = s.stats;
  const hard = s.mode === 'forgiving' ? 0.85 : 1.12;
  const effort = act === 'work' || act === 'travel' ? 1.3 : act === 'sleep' ? 0.6 : 1;
  st.food -= 0.4 * f * hard * effort;
  st.water -= 0.48 * f * hard * effort;
  if (act === 'sleep') {
    let q = atCabin(s) ? 0.8 : 0.5;
    if (hasUp(s, 'bed_frame')) q += 0.15;
    if (hasUp(s, 'straw_tick')) q += 0.15;
    q += st.warmth > 40 ? 0.1 : -0.25;
    st.rest += 1.75 * f * q;
  } else {
    st.rest -= 0.6 * f * (act === 'work' ? 1.4 : act === 'travel' ? 1.3 : 1) * (s.mode === 'forgiving' ? 0.9 : 1);
  }

  st.warmth += warmthStep(s, act) * f;

  const hurt = s.mode === 'forgiving' ? 0.7 : 1;
  if (st.food > 35 && st.water > 35 && st.warmth > 35) st.health += 0.1 * f * (act === 'sleep' ? 2 : 1);
  if (st.food <= 0) st.health -= 0.45 * f * hurt;
  if (st.water <= 0) st.health -= 0.8 * f * hurt;
  if (st.warmth <= 0) st.health -= 0.7 * f * hurt;
  if (st.rest <= 0) { st.health -= 0.15 * f * hurt; st.mind -= 0.25 * f; }

  // mind
  let dm = 0;
  const n = residentsOf(s).length;
  if (atCabin(s)) {
    if (s.fire.heat >= 13) dm += 0.1 + Math.min(0.14, comfort(s) * 0.006);
    else if (isDark(s)) dm -= 0.3;
    dm += Math.min(3, n) * 0.04;
    if (n === 0 && dayOf(s) > 6) dm -= 0.03;
  } else {
    if (isDark(s)) dm -= 0.45;
    else if (phaseOf(s) === 'night' || phaseOf(s) === 'evening') dm -= 0.12;
    if (s.companion) dm += 0.06;
    if (s.weather === 'still') dm -= 0.25;
    if (s.weather === 'fog') dm -= 0.05;
  }
  if (st.food < 20) dm -= 0.08;
  if (st.rest < 15) dm -= 0.1;
  if (s.director.tension > 70) dm -= 0.05;
  if (act === 'sleep' && st.warmth > 40) dm += 0.1;
  if (dm < 0 && s.mode === 'forgiving') dm *= 0.8;
  st.mind += dm * f;

  for (const k of Object.keys(st) as StatKey[]) st[k] = clamp(st[k]);

  if (st.mind <= 0) {
    st.mind = 18;
    st.health = clamp(st.health - 6);
    s.flags['mind_broke'] = true;
    feed(s, 'Something in you lets go for a while. When you come back you are standing at the door with your hand on the latch, and you do not know for how long.', 'bad');
    emit({ type: 'cue', id: 'shadow' });
  }

  for (const [k, lim, line] of WARN) {
    const key = `warn_${k}`;
    if (st[k] < lim && !s.flags[key]) { s.flags[key] = true; feed(s, line, 'bad'); }
    else if (st[k] > lim + 12 && s.flags[key]) delete s.flags[key];
  }
}

// ---------------------------------------------------------------------- lights
const BURN: Record<string, number> = { candle: 1.6, torch: 1.1, tallow_lamp: 0.5, oil_lamp: 0.25, storm_lamp: 0.2, carbide_lamp: 0.28, blue_lantern: 0.3 };
/** Lamps left burning in the cabin use themselves up whether or not anyone is home to see them. */
// ---------------------------------------------------------------------- traces
/** Leave a trace in the cabin, or clear one. A trace left again is simply fresh again. */
export function setMark(s: GameState, id: string, on = true): void {
  const ms = (s.cabin.marks ??= []);
  const i = ms.findIndex((m) => m.id === id);
  if (!on) { if (i >= 0) ms.splice(i, 1); return; }
  if (i >= 0) ms[i].day = dayOf(s); else ms.push({ id, day: dayOf(s) });
}
/** Traces go with time: trodden away, dried, swept by draughts. */
export function fadeMarks(s: GameState): void {
  const day = dayOf(s);
  s.cabin.marks = (s.cabin.marks ?? []).filter((m) => { const d = MARKS[m.id]; return !d || d.days === null || day - m.day < d.days; });
}
/** A part repaired properly takes its damage marks with it, once it is sound again. */
export function mendMarks(s: GameState, part: Part): void {
  if (s.cabin.parts[part] < 70) return;
  s.cabin.marks = (s.cabin.marks ?? []).filter((m) => MARKS[m.id]?.part !== part);
}

function tickCabinLights(s: GameState, f: number): void {
  const lit = s.cabin.lights;
  if (!lit) return;
  for (const id of Object.keys(lit)) {
    const st = s.stash.find((x) => x.id === id && (x.c ?? 0) > 0);
    if (!st || st.c === undefined) { delete lit[id]; continue; }
    st.c = Math.max(0, st.c - (BURN[id] ?? 0.4) * f);
    if (st.c <= 0) {
      delete lit[id];
      const d = ITEM[id];
      if (atCabin(s)) feed(s, `The ${d.name.toLowerCase()} gutters and goes out.`, 'q');
      if (!d.repair) s.stash.splice(s.stash.indexOf(st), 1);
    }
  }
}
function tickLight(s: GameState, f: number): void {
  tickCabinLights(s, f);
  if (atCabin(s)) return;
  const p = phaseOf(s);
  const need = p === 'night' || p === 'evening' || p === 'dusk' || (s.where.at === 'loc' && ['tunnel', 'mine'].includes(s.where.loc));
  if (!need) return;
  const st = carriedLight(s);
  if (!st || st.c === undefined) return;
  let rate = BURN[st.id] ?? 0.4;
  const stormproof = ITEM[st.id]?.tags?.includes('stormproof');
  if (!stormproof && (s.weather === 'gale' || s.weather === 'storm' || s.weather === 'blizzard')) rate *= 2;
  st.c = Math.max(0, st.c - rate * f);
  if (st.c <= 0) {
    const d = ITEM[st.id];
    feed(s, `Your ${d.name.toLowerCase()} gutters and goes out.`, 'bad');
    if (!d.repair) { remove(s, st.id, 1); }
    fixEquip(s);
    if (s.equip.light === st.id && !carriedLight(s)) delete s.equip.light;
  }
}

// -------------------------------------------------------------------- ailments
export function addAilment(s: GameState, id: string): void {
  const def = AILMENT[id];
  if (!def) return;
  if (s.ailments.some((a) => a.id === id)) return;
  s.ailments.push({ id, since: s.t, treated: false });
  if (!s.features.includes('health')) { s.features.push('health'); emit({ type: 'feature', k: 'health' }); }
  feed(s, `${def.name}. ${def.desc}`, 'bad');
}
export function cureAilment(s: GameState, id: string): boolean {
  const i = s.ailments.findIndex((a) => a.id === id);
  if (i < 0) return false;
  s.ailments.splice(i, 1);
  return true;
}
export function travelSlow(s: GameState): number {
  let m = 1;
  for (const a of s.ailments) m *= AILMENT[a.id]?.slow ?? 1;
  return m;
}

function hourly(s: GameState): void {
  // ailments
  const nurse = s.npcs['ilinca']?.status === 'home' ? 1.5 : 1;
  for (let i = s.ailments.length - 1; i >= 0; i--) {
    const a = s.ailments[i];
    const def = AILMENT[a.id];
    if (!def) { s.ailments.splice(i, 1); continue; }
    const scale = (a.treated ? 0.4 : 1) * (s.mode === 'forgiving' ? 0.75 : 1);
    for (const [k, d] of Object.entries(def.drain ?? {})) s.stats[k as StatKey] = clamp(s.stats[k as StatKey] + (d as number) * scale);
    const days = ((s.t - a.since) / DAY) * nurse;
    const need = a.treated ? Math.max(1, (def.days || 3) / 2) : def.days;
    if (need > 0 && days >= need) {
      s.ailments.splice(i, 1);
      feed(s, `The ${def.name.toLowerCase()} has mended.`, 'good');
    } else if (!a.treated && def.worsen && def.worsenDays && days >= def.worsenDays) {
      s.ailments.splice(i, 1);
      addAilment(s, def.worsen);
    }
  }
  // cold sickness
  if (s.stats.warmth < 12 && chance(s, s.mode === 'forgiving' ? 0.06 : 0.11)) addAilment(s, outsideTemp(s) < -6 && !s.equip.hands && !atCabin(s) ? 'frostnip' : 'chill');
  // storms wear the cabin
  const p = s.cabin.parts;
  if (['storm', 'gale', 'blizzard', 'downpour'].includes(s.weather)) {
    p.roof = clamp(p.roof - 0.7);
    if (!hasUp(s, 'shutters')) p.windows = clamp(p.windows - 0.3);
    p.chimney = clamp(p.chimney - (hasUp(s, 'chimney_cowl') ? 0.1 : 0.3));
  }
  if (isWet(s.weather)) s.vars['rain_hours'] = (s.vars['rain_hours'] ?? 0) + 1;
  if (isSnowing(s.weather)) s.vars['snow_hours'] = (s.vars['snow_hours'] ?? 0) + 1;
  // tension eases with time
  const d = s.director;
  d.tension = clamp(d.tension - (atCabin(s) && s.fire.heat >= 13 ? 0.9 : 0.4));
  // the ash line is swept by the day's coming and going
  if (Math.floor(hourOf(s)) === 12 && s.cabin.ashLine) { s.cabin.ashLine = false; delete s.flags['ash_line_laid']; }
  if (Math.floor(hourOf(s)) === 8 && s.cabin.barred) { s.cabin.barred = false; delete s.flags['door_barred']; }
  // smoke-back from a foul flue
  if (atCabin(s) && s.fire.soot > 88 && s.fire.heat > 30 && chance(s, 0.25)) {
    feed(s, 'Smoke rolls back out of the fireplace and hangs under the beams. The chimney is choking.', 'bad');
    s.stats.mind = clamp(s.stats.mind - 2);
    if (chance(s, 0.2)) addAilment(s, 'lungs');
  }
}

// ------------------------------------------------------------------------ dawn
const DAMP: [string, string][] = [['damp_branches', 'branches'], ['damp_log', 'birch_log']];
const WETTABLE: [string, string][] = [['branches', 'damp_branches'], ['birch_log', 'damp_log'], ['pine_log', 'damp_log']];

function stashCount(s: GameState, id: string): number {
  return s.stash.filter((x) => x.id === id).reduce((a, x) => a + x.n, 0);
}
function stashSwap(s: GameState, from: string, to: string, n: number): number {
  let moved = 0;
  for (let i = s.stash.length - 1; i >= 0 && moved < n; i--) {
    const st = s.stash[i];
    if (st.id !== from) continue;
    const k = Math.min(st.n, n - moved);
    st.n -= k; moved += k;
    if (st.n <= 0) s.stash.splice(i, 1);
  }
  if (moved > 0) {
    const ex = s.stash.find((x) => x.id === to);
    if (ex) ex.n += moved; else s.stash.push({ id: to, n: moved });
  }
  return moved;
}

function dawn(s: GameState): void {
  const day = dayOf(s);
  s.lastDay = day;
  const home = atCabin(s);
  feed(s, `Day ${day}`, 'h');
  fadeMarks(s);

  // spoilage
  const keep = 1 + bonus(s, 'foodKeep') + (seasonOf(s) === 'winter' ? 0.5 : seasonOf(s) === 'firstsnow' ? 0.25 : 0);
  const stone = s.stash.some((x) => x.id === 'warm_stone') ? 0 : 1;
  const lost: string[] = [];
  for (const list of [s.stash, s.pack]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const st = list[i];
      const sp = ITEM[st.id]?.food?.spoil;
      if (sp === undefined) continue;
      st.age = (st.age ?? 0) + (list === s.stash ? stone : 1);
      if (st.age > sp * (list === s.stash ? keep : 1) + 0.5) { lost.push(ITEM[st.id].name.toLowerCase()); list.splice(i, 1); }
    }
  }
  if (lost.length) feed(s, `Gone off overnight: ${lost.join(', ')}.`, 'bad');

  // a leaking roof wets the woodpile; shelter dries it
  const rain = s.vars['rain_hours'] ?? 0;
  if (rain >= 3 && s.cabin.parts.roof < 40 && !hasUp(s, 'woodshed_roof')) {
    let wet = 0;
    for (const [dry, damp] of WETTABLE) wet += stashSwap(s, dry, damp, 3);
    if (wet && home) feed(s, 'Rain came through in the night. Part of the woodpile is dark with it.', 'bad');
  } else {
    let dry = 2 + bonus(s, 'dry');
    for (const [damp, ok] of DAMP) { if (dry <= 0) break; dry -= stashSwap(s, damp, ok, dry); }
  }
  // rain barrels and snow
  const barrels = bonus(s, 'water');
  if (barrels > 0 && (rain >= 2 || (s.vars['snow_hours'] ?? 0) >= 3)) add(s, 'dirty_water', Math.min(6, barrels + Math.floor(rain / 3)), { quiet: true, to: 'stash' });
  s.vars['rain_hours'] = 0;
  s.vars['snow_hours'] = 0;

  // window lamp burns something each night
  if (s.cabin.windowLamp) {
    const used = removeTag(s, 'lampfuel', 1).length || (stashCount(s, 'tallow') > 0 && remove(s, 'tallow', 1)) || (stashCount(s, 'candle_stub') > 0 && remove(s, 'candle_stub', 1));
    if (!used) { s.cabin.windowLamp = false; delete s.flags['window_lamp_lit']; if (home) feed(s, 'The window lamp burned dry in the night.', 'q'); }
  }

  // small production
  if (hasUp(s, 'snare_line') && chance(s, 0.38)) { add(s, 'raw_meat', 1, { quiet: true, to: 'stash' }); if (chance(s, 0.4)) add(s, 'hide', 1, { quiet: true, to: 'stash' }); if (home) feed(s, 'A hare in the snare line, stiff with cold.', 'good'); }
  if (hasUp(s, 'fish_weir') && seasonOf(s) !== 'winter' && chance(s, 0.45)) { add(s, 'raw_fish', 1, { quiet: true, to: 'stash' }); if (home) feed(s, 'A trout turning in the trap.', 'good'); }
  if (hasUp(s, 'garden_beds') && (seasonOf(s) === 'autumn' || seasonOf(s) === 'thaw' || hasUp(s, 'cold_frame')) && day % 3 === 0) {
    const crop = ['potato', 'carrot', 'onion', 'beet', 'cabbage', 'nettle'][rint(s, 0, 5)];
    add(s, crop, rint(s, 1, 3), { quiet: true, to: 'stash' });
    if (home) feed(s, `The garden gives a little: ${ITEM[crop].name.toLowerCase()}.`, 'good');
  }
  if (hasUp(s, 'herb_beam') && day % 4 === 0) add(s, 'herbs', 1, { quiet: true, to: 'stash' });

  // slow decay
  s.cabin.parts.roof = clamp(s.cabin.parts.roof - 0.4);
  s.cabin.parts.walls = clamp(s.cabin.parts.walls - 0.15);
  s.fire.ash = Math.min(40, s.fire.ash);

  for (const k of Object.keys(s.flags)) if (k.endsWith('_today')) delete s.flags[k];
  npcDawn(s);
  emit({ type: 'dawn' });
}

// --------------------------------------------------------------------- advance
/** Move time forward. Everything that changes with time changes here. */
export function advance(s: GameState, minutes: number, act: Activity = 'idle'): void {
  let left = Math.max(0, Math.round(minutes));
  while (left > 0 && !s.flags['dead'] && !s.ended) {
    const step = Math.min(10, left);
    left -= step;
    const f = step / 10;
    const prev = s.t;
    s.t += step;
    tickFire(s, f);
    if (s.t >= s.weatherUntil) nextWeather(s);
    tickBody(s, f, act);
    tickLight(s, f);
    if (Math.floor(prev / 60) !== Math.floor(s.t / 60)) hourly(s);
    if (Math.floor((prev - 360) / DAY) !== Math.floor((s.t - 360) / DAY)) dawn(s);
    if (s.stats.health <= 0) {
      s.flags['dead'] = true;
      const st = s.stats;
      const cause = st.warmth <= 0 ? 'cold' : st.water <= 0 ? 'thirst' : st.food <= 0 ? 'hunger' : s.ailments.length ? 'sickness' : 'exhaustion';
      emit({ type: 'death', cause });
    }
  }
}

export function setWeather(s: GameState, w: Weather): void {
  s.weather = w;
  s.weatherUntil = s.t + (w === 'still' ? 90 : 240);
  const lines = WX_LINE[w];
  feed(s, lines[0], 'q');
}

export { count };
