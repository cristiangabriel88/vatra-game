// The simulation: time, fire, weather, body, mind, ailments, and what happens at each dawn.
import { AILMENT } from '../content/ailments';
import { MARKS } from '../content/marks';
import { isPluralName, ITEM, plural } from '../content/items';
import { emit } from '../engine/bus';
import { addJournal, unlockFeature } from '../engine/fx';
import { isDark, residentsOf } from '../engine/cond';
import { atCabin, chance, clamp, DAY, dayOf, DEEP_FROM, deepWinter, feed, hasFeature, hourOf, phaseOf, pickW, rint, rnd, seasonOf, stretchOf, toldThisStretch, whileTimePasses } from '../engine/state';
import type { Feature, GameState, ItemDef, Part, Season, Slot, Stack, StatKey, Weather } from '../engine/types';
import { bonus, comfort, hasUp, HOME_RANKS, homeRank, type HomeRank } from './cabin';
import { bedWet, boarded, dailyWear, decayMul, glass, hasGutter, leakHour, roomLit, settleWindow, stormMul, tightness } from './parts';
import { add, feedGained, carriedLight, clothingWarmth, count, countTag, fixEquip, remove, removeTag } from './inv';
import { darkHourly, darkStage, DARK_DRAIN, onFireDied, residentsTend, streakDawn, tickDark } from './dark';
import { duskHook } from './dusk';
import { tickClothes } from './garb';
import { hearthDawn } from './hearths';
import { listenerDawn } from './listener';
import { npcDawn, setNpc, shortOf } from './npc';
import { pestDawn, pestSleep } from './pests';
import { anyFrozen, canWet, exposed, fireHere, MAT, WET_SLOTS, wetness, wornStack } from './wet';

/** `heavy` is hard labour outdoors: felling and hauling wood. */
export type Activity = 'idle' | 'work' | 'heavy' | 'sleep' | 'travel';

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
  clear: ['The cloud breaks up and the sky clears.', 'The last of the cloud moves off. The sky is clear.'],
  overcast: ['Grey cloud settles over the ridges.', 'Cloud covers the sky from one ridge to the other.'],
  drizzle: ['A fine rain begins, too light to hear.', 'A thin, cold drizzle starts to fall.'],
  rain: ['It starts to rain steadily.', 'Rain is falling hard enough to hear it on everything.'],
  downpour: ['The rain gets heavier until you can hardly see the trees.', 'The rain comes down in sheets.'],
  storm: ['Thunder rolls along the ridge.', 'A storm breaks: thunder first, then rain all at once.'],
  mist: ['Mist rises from the stream and settles between the trees.', 'A low mist comes up. The far trees turn grey.'],
  fog: ['Fog comes down. You cannot see further than a few trees.', 'Thick fog settles in. Nothing past twenty paces can be seen.'],
  wind: ['The wind gets up. The firs start to sway.', 'A cold wind starts to blow.'],
  gale: ['A gale blows up. The trees roar with it.', 'The wind rises to a gale. Somewhere in the forest a branch cracks.'],
  frost: ['A hard frost sets in. Frost is forming on everything.', 'It turns bitterly cold.'],
  snow: ['Snow begins to fall, slow and quiet.', 'Snow is falling, thick and quiet.'],
  blizzard: ['A blizzard comes in. You can see nothing but driving snow.', 'Snow drives sideways on the wind. You can hardly see.'],
  mild: ['The air turns mild, almost warm.', 'It turns warm for the time of year.'],
  still: ['The wind drops. Then the birds stop. Nothing moves at all.', 'Everything goes still. Even the stream sounds quieter.'],
};
/** Fixed order for keeping the coming weather in `vars` (wx_q1, wx_q2 hold indexes into it). */
const WXS = Object.keys(WX_LINE) as Weather[];

/** Pick what follows `after`, as it would be picked at time `at`. */
function rollWeather(s: GameState, after: Weather, at: number): Weather {
  const tab = TABLE[seasonOf(s)];
  const fam = FAMILY.find((f) => f.includes(after)) ?? [];
  const rows = (Object.keys(tab) as Weather[]).filter((w) => w !== after);
  const h = ((at % DAY) + DAY) % DAY / 60;
  const darkish = h < 7 || h >= 23;
  return pickW(s, rows, (k) => {
    let x = tab[k] ?? 0;
    if (fam.includes(k)) x *= 2.4;
    if ((k === 'mist' || k === 'fog') && darkish) x *= 2;
    if (k === 'still') x *= dayOf(s) < 4 ? 0 : s.director.tension < 35 ? 1.6 : 0.5;
    if (k === 'storm' || k === 'blizzard') x *= s.mode === 'forgiving' ? 0.7 : 1;
    // the deep winter: more snow, more blizzards, hard frost, less clear sky
    if (deepWinter(s)) x *= k === 'blizzard' ? 1.4 : k === 'snow' ? 1.2 : k === 'frost' ? 1.3 : k === 'clear' ? 0.8 : 1;
    return x;
  }) ?? 'overcast';
}
const rollLen = (s: GameState, w: Weather): number => (w === 'still' ? rint(s, 50, 130) : w === 'storm' || w === 'blizzard' ? rint(s, 90, 240) : rint(s, 150, 420));
const allowed = (s: GameState, w: Weather | undefined, after: Weather): w is Weather => !!w && w !== after && (TABLE[seasonOf(s)][w] ?? 0) > 0;

/** The next two changes of weather are decided ahead, so that the sky can be read honestly from the window. */
function planWeather(s: GameState): void {
  const q1 = WXS[s.vars['wx_q1'] ?? -1];
  if (!allowed(s, q1, s.weather)) { const w = rollWeather(s, s.weather, s.weatherUntil); s.vars['wx_q1'] = WXS.indexOf(w); s.vars['wx_q1_len'] = rollLen(s, w); }
  const n1 = WXS[s.vars['wx_q1']];
  const q2 = WXS[s.vars['wx_q2'] ?? -1];
  if (!allowed(s, q2, n1)) { const w = rollWeather(s, n1, s.weatherUntil + (s.vars['wx_q1_len'] ?? 240)); s.vars['wx_q2'] = WXS.indexOf(w); s.vars['wx_q2_len'] = rollLen(s, w); }
}

/** Set what the weather will turn to next (a forecast that comes true). */
export function planNext(s: GameState, w: Weather): void {
  s.vars['wx_q1'] = WXS.indexOf(w); s.vars['wx_q1_len'] = rollLen(s, w);
  delete s.vars['wx_q2'];
  planWeather(s);
}

const SIGN_DAY: Record<Weather, string> = {
  clear: 'The cloud is breaking up to the west. It will clear', mild: 'The wind has gone round to the south and the air is softening. It will turn mild',
  overcast: 'Cloud is spreading over the ridge. It will turn grey', drizzle: 'The cloud over the ridge is low and wet. A fine rain is coming',
  rain: 'Dark cloud is building over the ridge. Rain is coming', downpour: 'The cloud over the ridge is black and low. Heavy rain is coming',
  storm: 'The air is heavy and the cloud over the ridge is piling up. A storm is coming', mist: 'The air is damp and the wind has dropped. Mist will come up from the stream',
  fog: 'The air is damp and dead calm. Fog is coming', wind: 'The tops of the firs on the ridge are starting to sway. Wind is coming',
  gale: 'The cloud is racing and the firs on the ridge are bending. A gale is coming', frost: 'The sky is clearing and the cold is getting sharper. There will be frost',
  snow: 'The sky to the north is low and yellow-grey. Snow is coming', blizzard: 'The cloud to the north is a solid grey wall. A blizzard is coming',
  still: 'The birds have stopped singing and the smoke from the chimney hangs without moving. The air is going very still',
};
const SIGN_DARK: Record<Weather, string> = {
  clear: 'Stars are showing between the clouds. It will clear', mild: 'The air coming in under the door is soft. It will turn mild',
  overcast: 'The stars are going out one by one behind cloud. It will turn grey', drizzle: 'The air smells wet. A fine rain is coming',
  rain: 'The air smells of rain. Rain is coming', downpour: 'The air smells of rain and the wind is gusting. Heavy rain is coming',
  storm: 'Far off over the ridge, the sky flickers. A storm is coming', mist: 'The air is damp and the wind has dropped. Mist is coming',
  fog: 'The air is damp and dead calm. Fog is coming', wind: 'You can hear the firs starting to move. Wind is coming',
  gale: 'The wind is gusting harder in the firs. A gale is coming', frost: 'The sky is clear and the cold is getting sharper. There will be frost',
  snow: 'The air has the dry, quiet cold that comes before snow. Snow is coming', blizzard: 'The wind is rising and the air is full of a fine, dry snow. A blizzard is coming',
  still: 'The night has gone very quiet. The air is going still',
};
const AFTER: Record<Weather, string> = {
  clear: 'it will clear', mild: 'it will turn mild', overcast: 'it will cloud over', drizzle: 'a fine rain', rain: 'rain', downpour: 'heavy rain', storm: 'a storm',
  mist: 'mist', fog: 'fog', wind: 'wind', gale: 'a gale', frost: 'frost', snow: 'snow', blizzard: 'a blizzard', still: 'a dead calm',
};
const WET_RANK: Partial<Record<Weather, number>> = { drizzle: 1, rain: 2, downpour: 3, storm: 4 };
const SNOW_RANK: Partial<Record<Weather, number>> = { snow: 1, blizzard: 2 };
/** The sign for a change that starts from weather already falling: never "rain is coming" while it rains. Null when the ordinary sign reads true. */
function signFrom(cur: Weather, next: Weather, dark: boolean): string | null {
  const fall = WET_RANK[cur] ? 'rain' : SNOW_RANK[cur] ? 'snow' : '';
  if (!fall) return null;
  const rank = fall === 'rain' ? WET_RANK : SNOW_RANK;
  const c = rank[cur]!, n = rank[next];
  if (n !== undefined) {
    if (n > c) return fall === 'rain'
      ? (next === 'storm' ? (dark ? 'Far off over the ridge, the sky flickers. The rain will turn to a storm' : 'The air is heavy and the cloud over the ridge is piling up. The rain will turn to a storm') : (dark ? 'The wind is gusting and the rain is getting heavier. It will come down harder' : 'The cloud over the ridge is blackening. The rain will come down harder'))
      : (dark ? 'The wind is rising and the snow is getting finer and drier. It will turn to a blizzard' : 'The cloud to the north is a solid grey wall. The snow will turn to a blizzard');
    return fall === 'rain' ? 'The rain is thinning. It will ease to ' + (next === 'drizzle' ? 'a fine rain' : 'steady rain') : 'The snow is thinning. It will ease to light snow';
  }
  const after = AFTER[next];
  return `The ${fall} is thinning at the edges. ${after.startsWith('it will') ? after[0].toUpperCase() + after.slice(1) : `${after[0].toUpperCase()}${after.slice(1)} will follow`}`;
}
/** What you can read in the sky from the window: the next change and roughly when; with Petra's weather signs, the one after too. */
export function forecast(s: GameState): string {
  planWeather(s);
  const n1 = WXS[s.vars['wx_q1']], n2 = WXS[s.vars['wx_q2']];
  const left = s.weatherUntil - s.t;
  const dark = ['evening', 'night'].includes(phaseOf(s));
  const when = left <= 60 ? 'soon' : left <= 180 ? 'within a few hours' : 'later on';
  let line = `${signFrom(s.weather, n1, dark) ?? (dark ? SIGN_DARK : SIGN_DAY)[n1]}, ${when}.`;
  if (s.flags['petra_weather_signs'] && n2) line += ` By Petra's signs, after that comes ${AFTER[n2]}.`;
  return line;
}

function nextWeather(s: GameState): void {
  planWeather(s);
  const w = WXS[s.vars['wx_q1']];
  const len = s.vars['wx_q1_len'] ?? rollLen(s, w);
  // the queue moves up one, and a new change is decided at the end of it
  s.vars['wx_q1'] = s.vars['wx_q2']; s.vars['wx_q1_len'] = s.vars['wx_q2_len'];
  delete s.vars['wx_q2']; delete s.vars['wx_q2_len'];
  s.weather = w;
  s.weatherUntil = s.t + len;
  planWeather(s);
  // a second change to the same weather in one day or night takes the line not yet used
  const all = WX_LINE[w], fresh = all.filter((t) => !toldThisStretch(s, t)), lines = fresh.length ? fresh : all;
  feed(s, lines[Math.floor(rnd(s) * lines.length)], 'q');
  if (w === 'storm') emit({ type: 'sound', id: 'thunder' });
  if (w === 'still') emit({ type: 'sound', id: 'silence' });
  // a deep-winter blizzard leaves the long ways drifted shut for a day or two after it
  if (w === 'blizzard' && deepWinter(s)) s.vars['drifts_until'] = Math.max(s.vars['drifts_until'] ?? 0, s.weatherUntil + rint(s, 1, 2) * DAY);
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
/** Insulation that holds: moss in the gaps does little while the walls are falling apart, and sealed panes need glass in them. */
export function insul(s: GameState): number {
  let x = bonus(s, 'insul');
  if (hasUp(s, 'chinking') && s.cabin.parts.walls < 60) x -= 2;
  if (hasUp(s, 'window_seal') && !glass(s)) x -= 1;
  return x;
}
export function roomTemp(s: GameState): number {
  // a tight house keeps the fire's heat; a draughty one, with the glass gone and gaps in the walls, loses it
  const tt = tightness(s);
  return outsideTemp(s) + 5 + insul(s) * 1.2 + 2.4 + (tt - 60) * 0.08 + s.fire.heat * 0.36 * (0.6 + 0.4 * (tt / 100));
}
/** The cold as your skin meets it: the air where you are, what you wear, rain or snow on you, a little shelter. */
export function feltTemp(s: GameState): number {
  const cw = clothingWarmth(s);
  const inside = atCabin(s) && !s.flags['outdoors'];
  let t = (inside ? roomTemp(s) : outsideTemp(s)) + cw.warm * 0.55;
  // rain or snow on face and neck; what soaks into your clothes is counted below
  if (!inside && (isWet(s.weather) || isSnowing(s.weather))) t -= Math.max(0, 3 - cw.rain * 0.4);
  t -= wetness(s) * 6 + (anyFrozen(s) ? 2 : 0); // wet clothes draw the heat out of you as they dry
  if (!atCabin(s) && s.where.at === 'loc') t += 2; // some shelter among walls
  return t;
}

// ------------------------------------------------------------------ body heat
// Warmth comes from the fire. Away from a burning hearth the body gives its heat away, faster the colder it is;
// hard work makes some of it back. Asleep, the bed keeps what you have.

/** How well the bed holds your own heat: the old bedstead a little, each kind of bedding more. About 0.3 to 1.5. */
const BEDDING: Record<string, number> = { blanket: 0.35, quilt: 0.6, mattress: 0.3 };
export function bedWarmth(s: GameState): number {
  let b = 0.3 + (hasUp(s, 'straw_tick') ? 0.4 : 0) + (hasUp(s, 'bed_frame') ? 0.1 : 0);
  // bedding in the stores or set out in the room both go on the bed
  for (const [id, v] of Object.entries(BEDDING)) b += Math.min(id === 'blanket' ? 2 : 1, count(s, id) + s.cabin.placed.filter((x) => x === id).length) * v;
  // bedding soaked by the roof keeps half the heat
  return Math.min(1.5, b) * (bedWet(s) ? 0.5 : 1);
}
/** How warm a burning fire can make you: the size of the fire above all, then the room, the night outside and your clothes. */
export function fireCeiling(s: GameState, act: Activity): number {
  const c = 20 + s.fire.heat * 1.05 + insul(s) * 3 + (tightness(s) - 60) * 0.22 + Math.min(0, outsideTemp(s)) * 0.7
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
  return -chill(felt) * hard * (act === 'heavy' ? 0.4 : act === 'work' ? 0.45 : act === 'travel' ? 0.65 : 1);
}

// ----------------------------------------------------------------- wet clothes
// Values per ten minutes, in points of wetness (0..100). See systems/wet.ts for the stuff things are made of.
const SOAK: Partial<Record<Weather, number>> = { drizzle: 5, rain: 14, downpour: 25, storm: 28, snow: 2, blizzard: 4 };
const SLOT_SOAK: Partial<Record<Slot, number>> = { body: 1, head: 1.1, hands: 0.8, feet: 0.6 };
/** How much rain a garment lets through: an oiled coat almost none, town cloth nearly all. */
const shed = (d: ItemDef): number => Math.max(0.08, 1 - (d.wear?.rain ?? 0) / 10);
const sinceRain = (s: GameState): number => s.t - (s.vars['last_rain_t'] ?? -1e9);
const lower = (d: ItemDef): string => d.name.replace(/^The /, 'the ').toLowerCase();
const isAre = (d: ItemDef): string => (isPluralName(d.name) ? 'are' : 'is');

/** Water in, water out: rain and wet ground soak what you wear; body heat, air and above all a fire dry it. */
export function tickWet(s: GameState, f: number, act: Activity): void {
  if (isWet(s.weather)) s.vars['last_rain_t'] = s.t;
  const out = exposed(s);
  const fire = fireHere(s);
  const inside = atCabin(s) && !s.flags['outdoors'];
  const outT = outsideTemp(s);
  const air = inside ? roomTemp(s) : outT;
  let soak = out ? SOAK[s.weather] ?? 0 : 0;
  if (soak && isSnowing(s.weather) && outT > -1) soak *= 2; // wet snow melts into you
  // grass and mud after rain, slush in a thaw: the feet take it
  const wetGround = out && !soak && (sinceRain(s) < 360 || ((isSnowing(s.weather) || seasonOf(s) === 'winter' || dayOf(s) - (s.vars['last_snow'] ?? -99) <= 2) && outT > 0));

  // the air: warm and moving air takes water fast, cold or damp air hardly at all
  let A = Math.min(1.2, Math.max(0.1, (air + 5) / 20));
  if (!inside && !fire) {
    if (s.weather === 'mist' || s.weather === 'fog' || sinceRain(s) < 180) A *= 0.5;
    if (s.weather === 'wind') A *= 1.4;
    if (s.weather === 'gale') A *= 1.6;
    if (sunOut(s)) A *= 1.3;
  } else if (!fire) A *= 0.8;
  const F = fire > 0 ? 1.5 + fire * 0.07 : 0;
  // your own heat: a warm body dries what it wears, a cold one barely
  const w = s.stats.warmth;
  const B = (w >= 58 ? 1.2 : w >= 40 ? 0.8 : w >= 22 ? 0.35 : 0.12) * (act === 'work' || act === 'heavy' || act === 'travel' ? 1.3 : 1);
  const freezing = air < -2 && !fire;
  const thawing = fire > 0 || air > 2;

  const dry = (st: Stack, d: ItemDef, rate: number): void => {
    st.wet = (st.wet ?? 0) - rate * MAT[d.wear!.mat!].dry * (st.frozen ? 0.1 : 1) * f;
    if (st.wet < 0.5) { delete st.wet; delete st.frozen; }
  };
  const ice = (st: Stack, d: ItemDef, worn: boolean): void => {
    if (st.frozen && thawing) { delete st.frozen; if (worn) feed(s, `Your ${lower(d)} ${isAre(d)} thawing. ${isPluralName(d.name) ? 'They steam' : 'It steams'} in the warmth.`, 'q'); }
    else if (!st.frozen && freezing && (st.wet ?? 0) >= 25) { st.frozen = true; if (worn) { feed(s, `Your ${lower(d)} ${isPluralName(d.name) ? 'have' : 'has'} frozen stiff.`, 'q'); addJournal(s, 'clothes_frozen'); } }
  };

  const worn = new Set<Stack>();
  for (const [slot] of WET_SLOTS) {
    const st = wornStack(s, slot);
    const d = st && ITEM[st.id];
    if (!st || !d || !canWet(d)) continue;
    worn.add(st);
    const before = st.wet ?? 0;
    let gain = soak * shed(d) * (SLOT_SOAK[slot] ?? 1);
    if (slot === 'feet' && wetGround) gain += 3 * shed(d);
    if (gain > 0) st.wet = Math.min(100, before + gain * f);
    else if (before > 0) dry(st, d, (B + A * 0.5 + F) * (slot === 'feet' ? 0.35 : 1)); // boots on your feet: no air gets in, they stay wet for days
    ice(st, d, true);
    const now = st.wet ?? 0;
    if (slot === 'body' && before < 50 && now >= 50) addJournal(s, 'wet_through'); // the first soaking: a note to dry things by the fire
    if (slot === 'body' && before < 50 && now >= 50) feed(s, isSnowing(s.weather) ? `The snow has melted into your ${lower(d)}. It hangs on you, cold and heavy.` : `The rain has come through your ${lower(d)}. It hangs on you, cold and heavy.`, 'q');
    if (slot === 'feet' && before < 50 && now >= 50) feed(s, `Your ${lower(d)} ${isAre(d)} full of water.`, 'q');
    if (slot === 'body' && before > 0 && now === 0) feed(s, `Your ${lower(d)} ${isAre(d)} dry again.`, 'q');
  }
  // things not worn: hung up by a fire, carried in the pack, lying about the cabin
  // on the road, whatever was hung up to dry is on your back again
  if (s.where.at === 'travel' && s.pack.some((st) => st.hung)) {
    for (const st of s.pack) delete st.hung;
    feed(s, 'You took your things down from by the fire when you left. They are in your pack.', 'q');
  }
  const line = atCabin(s) && hasUp(s, 'drying_line') ? 1.3 : 1;
  for (const st of s.pack) {
    const d = ITEM[st.id];
    if (!st.wet || worn.has(st) || !canWet(d)) continue;
    dry(st, d, st.hung ? (A * 0.8 + F * 2.2) * line : A * 0.4);
    ice(st, d, false);
  }
  if (atCabin(s)) for (const st of s.stash) {
    const d = ITEM[st.id];
    if (!st.wet || !canWet(d)) continue;
    dry(st, d, A * 0.6 + F * 0.6);
    ice(st, d, false);
  }
}

// ------------------------------------------------------------------------ fire
// Everything in the grate burns at once, as in a real fireplace. The heat is what the burning pieces give together,
// plus the glow of the coal bed under them. Tinder catches at once and is gone in minutes; a log needs a working fire
// under it before it catches, and then burns for hours. A lone log only smoulders: wood burns best in company.
// Burnt wood leaves coals, which glow on long after the flames are gone, and far longer banked under ash.
type Piece = GameState['fire']['fuel'][number];
type FuelDef = NonNullable<ItemDef['fuel']>;
const SOME_WOOD: FuelDef = { kw: 4, burn: 30, catch: 5, coal: 10 };
export const fuelOf = (id: string): FuelDef => ITEM[id]?.fuel ?? SOME_WOOD;
/** How far a piece has caught, 0..1. Pieces from older saves have no mark and are alight. */
export const litOf = (p: Piece): number => p.lit ?? 1;
/** Kilograms a fireplace grate holds. */
export const GRATE_KG = 9;
/** Kilograms of fuel in the grate not yet burnt. */
export function grateLoad(s: GameState): number {
  return s.fire.fuel.reduce((a, p) => a + (ITEM[p.id]?.w ?? 1) * (p.left / Math.max(1, p.total)), 0);
}
/** Heat the coal bed gives on its own, in kW. */
const coalKw = (coals: number): number => Math.min(2.5, coals / 50);
/** How fast the pieces burn: banked under ash they creep; the fire irons keep the wood stacked tight. */
const burnRate = (s: GameState): number => (s.fire.banked ? 0.35 : 1) * (hasUp(s, 'fire_irons') ? 0.88 : 1);
/** kW of everything alight, and a little from what is still catching. */
function flameKw(fi: GameState['fire']): number {
  let kw = 0;
  for (const p of fi.fuel) { const l = litOf(p); kw += fuelOf(p.id).kw * (l >= 1 ? 1 : 0.25 * l); }
  return kw;
}
/** A single piece alight on its own, with little coal under it, smoulders: less heat, slower burning. */
function loneFactor(fi: GameState['fire']): number {
  const alight = fi.fuel.filter((p) => litOf(p) >= 1);
  if (alight.length !== 1 || fuelOf(alight[0].id).tinder) return 1;
  return 0.75 + 0.25 * Math.min(1, fi.coals / 120);
}

/** Minutes of burning left in the grate: the pieces burn together, so it is the last of them to finish. */
export function fireMinutes(s: GameState): number {
  const rate = burnRate(s);
  let most = 0;
  for (const p of s.fire.fuel) most = Math.max(most, (1 - litOf(p)) * fuelOf(p.id).catch * 1.5 + p.left / rate);
  return most;
}

/** What is in the grate, in words: what burns, what is still catching. */
export function grateWords(s: GameState): { burning: number; catching: number } {
  let burning = 0, catching = 0;
  for (const p of s.fire.fuel) if (litOf(p) >= 1) burning++; else catching++;
  return { burning, catching };
}

/** Change the fire from outside the grate: a log someone else laid on it, water, a draught. */
export function nudgeFire(s: GameState, d: number): void {
  const fi = s.fire;
  if (d > 0) {
    // the encounters that feed the fire take a log or a handful of wood from you: that much wood goes in, alight
    const id = d >= 15 ? 'birch_log' : 'branches', m = Math.min(fuelOf(id).burn, d * 4);
    fi.fuel.push({ id, left: m, total: m, lit: 1 });
    fi.coals = Math.max(fi.coals, 30);
    fi.heat = clamp(Math.max(fi.heat, 13) + d);
    fi.banked = false;
    return;
  }
  fi.heat = clamp(fi.heat + d);
  fi.coals *= Math.max(0, 1 + d / 60);
  if (fi.heat <= 0) {
    // drowned or stamped out: nothing glows, and what was in the grate has to catch all over again
    fi.coals = 0; fi.banked = false;
    fi.fuel = fi.fuel.filter((p) => !fuelOf(p.id).tinder);
    for (const p of fi.fuel) p.lit = 0;
  }
}

function tickFire(s: GameState, f: number): void {
  const fi = s.fire;
  if (fi.color !== 'none' && s.t > fi.colorUntil) fi.color = 'none';
  const n = Math.max(1, Math.round(10 * f)), dt = (10 * f) / n;
  const cowl = hasUp(s, 'chimney_cowl') ? 0.6 : 1;
  const draw = 0.75 + 0.25 * (s.cabin.parts.chimney / 100) - (fi.soot > 70 ? (fi.soot - 70) / 100 : 0);
  const wasAlight = fi.fuel.some((p) => litOf(p) >= 1), wasWarm = fi.heat > 0;
  for (let i = 0; i < n; i++) {
    const rate = burnRate(s), lone = loneFactor(fi), kwNow = flameKw(fi);
    // what is not yet alight catches from the heat around it: fast on a blaze, slowly on bare coals, not at all in a cold grate
    let ign = Math.max(0.05, Math.min(2, (kwNow + coalKw(fi.coals)) / 4)) * (hasUp(s, 'fire_irons') ? 1.2 : 1) * (fi.banked ? 0.4 : 1);
    if (kwNow <= 0 && fi.coals < 1 && fi.heat < 1) ign = 0;
    let smoke = 0;
    for (const p of fi.fuel) {
      const d = fuelOf(p.id), l = litOf(p);
      if (l < 1) {
        p.lit = Math.min(1, l + (dt * ign) / Math.max(0.5, d.catch));
        if (ign > 0) smoke += (d.smoke ?? 0.3) * 0.004 * dt; // wood that has not caught yet steams and smokes
        continue;
      }
      const used = Math.min(p.left, dt * rate * (lone < 1 ? 0.85 : 1));
      p.left -= used;
      const part = used / Math.max(1, p.total);
      fi.coals += d.coal * part;
      const kg = (ITEM[p.id]?.w ?? 1) * part;
      fi.ash += kg * (d.glow ? 0.6 : 0.25);
      // soot comes from the wood burnt, by the kilo: resinous, damp and rotten wood foul the flue fastest
      smoke += (d.smoke ?? 0.3) * kg * 0.4;
    }
    fi.soot = Math.min(100, fi.soot + smoke * cowl);
    fi.fuel = fi.fuel.filter((p) => p.left > 0);
    // the coal bed burns down on its own: slowly under ash, more slowly still on good hearth stones
    const tau = (fi.banked ? 300 : 120) * (hasUp(s, 'hearth_stones') ? 1.4 : 1);
    fi.coals = Math.min(300, fi.coals * Math.exp(-dt / tau));
    if (fi.coals < 0.5) fi.coals = 0;
    // the fire's heat follows what is burning: it flares up in a minute or two and sinks more slowly
    const alight = fi.fuel.some((p) => litOf(p) >= 1);
    let target: number;
    if (alight) {
      const kw = flameKw(fi) * lone * draw * (fi.banked ? 0.35 : 1) + coalKw(fi.coals) * (fi.banked ? 0.5 : 1);
      target = Math.max(13, 100 * (1 - Math.exp(-kw / 6)));
      if (fi.banked) target = Math.min(target, 30);
    } else {
      target = Math.min(12, fi.coals / 5);
    }
    fi.heat += Math.max(-1.5 * dt, Math.min(3 * dt, target - fi.heat));
    if (alight && fi.heat < 13) fi.heat = 13;
  }
  fi.heat = clamp(fi.heat);
  const alight = fi.fuel.some((p) => litOf(p) >= 1);
  // the ember-moths crowd the side of their jar that faces a fire with less than an hour left in it
  if (fi.fuel.length) {
    const left = fireMinutes(s);
    if (left < 60 && !s.flags['moth_warned'] && atCabin(s) && (s.stash.some((x) => x.id === 'moth_jar') || s.pack.some((x) => x.id === 'moth_jar') || s.cabin.placed.includes('moth_jar'))) {
      s.flags['moth_warned'] = true;
      feed(s, 'The moths in the jar have all crowded to the side facing the fireplace. The fire has less than an hour left in it.', 'q');
    }
    if (left >= 90) delete s.flags['moth_warned'];
  }
  if (wasAlight && !alight && atCabin(s)) {
    feed(s, fi.fuel.length ? 'The flames die back. What is left in the grate has not caught; it only steams on the coals.' : 'The last of the wood settles into coals.', 'q');
  }
  if (!alight && fi.coals <= 0 && fi.heat < 0.5) {
    fi.heat = 0;
    fi.banked = false;
    if (wasWarm) {
      s.flags['fire_died'] = true;
      if (atCabin(s)) feed(s, 'The fire has gone out. The room is getting cold.', 'bad');
    }
    // a fire drowned or stamped out between ticks was never warm at the start of one: it is just as dead,
    // and the dark clock (and the end of the streak) must start all the same. onFireDied runs once per dark spell.
    onFireDied(s);
  }
}

// ------------------------------------------------------------------------ body
const WARN: [StatKey, number, string][] = [
  ['food', 22, 'Your hands are shaking and your stomach has gone hollow. You need to eat.'],
  ['water', 22, 'Your tongue is thick. You need to drink.'],
  ['warmth', 22, 'You cannot feel your fingers properly. You need heat.'],
  ['rest', 15, 'You are so tired the edges of things have begun to crawl.'],
  ['mind', 22, 'Your thoughts keep arriving a little late, in the wrong order.'],
  ['health', 30, 'You are in a bad way. One more hard thing could finish you.'],
];

/** Health lost per ten minutes by a need at empty, and the level below which it starts to tell. Thirst is the worst. */
const WEAR: Partial<Record<StatKey, [number, number]>> = {
  water: [1.0, 35],
  warmth: [0.7, 30],
  food: [0.45, 30],
  rest: [0.25, 25],
};
const WEAR_KEYS = Object.keys(WEAR) as StatKey[];

/** Health a need takes per ten minutes at this level: nothing above its threshold, rising on a curve to the full rate at empty. */
export function wear(k: StatKey, v: number): number {
  const w = WEAR[k];
  if (!w || v >= w[1]) return 0;
  const d = 1 - Math.max(0, v) / w[1];
  return w[0] * d * d;
}

/** Health mended per ten minutes when nothing wears on the body: about 3.6 an hour asleep, 1.5 sitting in, little while working. */
const MEND: Record<Activity, number> = { sleep: 0.6, idle: 0.25, work: 0.08, travel: 0.05, heavy: 0 };

/** Rest spent in ten waking minutes: about 3.3 an hour sitting in, 4.8 at chores, 5.7 on the road, 8.4 hauling wood. */
const RESTCOST: Record<Activity, number> = { idle: 0.55, work: 0.8, travel: 0.95, heavy: 1.4, sleep: 0 };

/** Health gained (or lost, below zero) in ten minutes from the needs and from mending; ailments bleed it hourly on top. */
function bodyStep(s: GameState, act: Activity): number {
  const st = s.stats;
  const hurt = s.mode === 'forgiving' ? 0.7 : 1;
  // an ailment that bleeds health slows the mending in proportion; a bad one (half a point an hour or more) stops it
  const bleed = s.ailments.reduce((t, a) => t - Math.min(0, AILMENT[a.id]?.drain?.health ?? 0) * (a.treated ? 0.4 : 1), 0);
  const mend = Math.max(0, 1 - bleed / 0.5);
  // it mends only while no need is wearing on it: best asleep, then sitting still, and barely on the move
  const worn = WEAR_KEYS.some((k) => wear(k, st[k]) > 0);
  let d = !worn && mend > 0 ? MEND[act] * mend : 0;
  // a need running low wears the body down, gently at first and harder the closer it gets to empty
  for (const k of WEAR_KEYS) d -= wear(k, st[k]) * hurt;
  return d;
}

/** Where the body is heading, per hour, sitting as you are now, and what is pulling it down. */
export function bodyTrend(s: GameState, act: Activity = 'idle'): { perHour: number; why: string[] } {
  const st = s.stats;
  const hurt = s.mode === 'forgiving' ? 0.7 : 1;
  let perHour = bodyStep(s, act) * 6;
  const why: string[] = [];
  const NAME: Partial<Record<StatKey, string>> = { water: 'thirst', warmth: 'cold', food: 'hunger', rest: 'exhaustion' };
  for (const k of WEAR_KEYS) if (wear(k, st[k]) * hurt * 6 >= 0.05) why.push(NAME[k]!);
  for (const a of s.ailments) {
    const def = AILMENT[a.id];
    const d = def?.drain?.health ?? 0;
    if (d >= 0) continue;
    perHour += d * (a.treated ? 0.4 : 1) * (s.mode === 'forgiving' ? 0.75 : 1);
    why.push(def!.name.toLowerCase());
  }
  return { perHour, why };
}

/** The sun is up and nothing covers it. */
export const sunOut = (s: GameState): boolean => (s.weather === 'clear' || s.weather === 'mild') && ['morning', 'afternoon'].includes(phaseOf(s));

function tickBody(s: GameState, f: number, act: Activity): void {
  const st = s.stats;
  const hard = s.mode === 'forgiving' ? 0.85 : 1.12;
  const effort = act === 'heavy' ? 1.5 : act === 'work' || act === 'travel' ? 1.3 : act === 'sleep' ? 0.6 : 1;
  st.food -= 0.4 * f * hard * effort;
  st.water -= 0.48 * f * hard * effort;
  if (act === 'sleep') {
    let q = atCabin(s) ? 0.8 : 0.5;
    if (hasUp(s, 'bed_frame')) q += 0.15;
    if (hasUp(s, 'straw_tick')) q += 0.15;
    q += st.warmth > 40 ? 0.1 : -0.25;
    if (atCabin(s) && bedWet(s)) q -= 0.25; // a wet bed: you wake and turn and wake
    if (wetness(s) > 0.3) q -= 0.2; // asleep in wet clothes
    if (atCabin(s)) q += RANK_SLEEP[homeRank(s)] - pestSleep(s); // a sound house sleeps better than a shelter; mice in the walls wake you
    // a dark house gives bad dreams: half the good of the sleep
    if (atCabin(s) && darkStage(s) >= 1) q *= darkStage(s) >= 3 ? 0.35 : 0.5;
    st.rest += 2 * f * q * (s.vars['rest_rate'] ?? 100) / 100;
  } else {
    // a waking day: rested at dawn, worn out by 22:00 to midnight on an ordinary mix of chores and walking, sooner after hard labour
    const h = hourOf(s);
    const late = h >= 21 ? 0.6 : h < 5 ? 0.9 : 0; // the night itself weighs on you once you should be asleep
    st.rest -= f * (RESTCOST[act] + late) * (s.mode === 'forgiving' ? 0.9 : 1);
  }

  st.warmth += warmthStep(s, act) * f;

  st.health += bodyStep(s, act) * f;
  // the body bar appears the first time it slips, and stays
  if (st.health < 60) unlockFeature(s, 'health');
  if (st.rest <= 0) st.mind -= 0.25 * f;

  // mind
  let dm = 0;
  const n = residentsOf(s).length;
  if (atCabin(s)) {
    if (s.fire.heat >= 13) dm += 0.1 + Math.min(0.24, comfort(s) * 0.006) + RANK_MIND[homeRank(s)];
    else if (isDark(s)) dm -= 0.3;
    // the longer the ninth fire stays dark, the more the house wears on you, by day as well
    dm -= DARK_DRAIN[darkStage(s)];
    dm += Math.min(3, n) * 0.04;
    // the window: boards keep the day out, and a room with no daylight wears on you; sun through glass lifts you
    if (boarded(s) && ['dawn', 'morning', 'afternoon'].includes(phaseOf(s))) dm -= roomLit(s) ? 0.012 : 0.025;
    else if (glass(s) && sunOut(s)) dm += 0.017;
    if (n === 0 && dayOf(s) > 6) dm -= 0.03;
  } else {
    if (isDark(s)) dm -= 0.45;
    else if (phaseOf(s) === 'night' || phaseOf(s) === 'evening') dm -= 0.12;
    if (s.companion) dm += 0.06;
    if (s.weather === 'still') dm -= 0.25;
    if (s.weather === 'fog') dm -= 0.05;
    // walking under a clear sky in full daylight lifts you a little on the way
    if (act === 'travel' && sunOut(s)) dm += 0.2;
  }
  if (st.food < 20) dm -= 0.08;
  if (st.rest < 15) dm -= 0.1;
  if (s.director.tension > 70) dm -= 0.05;
  if (act === 'sleep' && st.warmth > 40) dm += 0.1;
  if (dm < 0 && s.mode === 'forgiving') dm *= 0.8;
  st.mind += dm * f;

  for (const k of Object.keys(st) as StatKey[]) st[k] = clamp(st[k]);
  // hollowed: something took part of you, and only a night by a living fire gives it back
  if (st.mind > 50 && s.ailments.some((a) => a.id === 'hollowed')) st.mind = 50;

  // losing yourself comes at most once in a day or night; after that the mind stays on the floor until the next
  if (st.mind <= 0 && s.vars['mind_broke_at'] === stretchOf(s)) st.mind = 0;
  else if (st.mind <= 0) {
    s.vars['mind_broke_at'] = stretchOf(s);
    st.mind = 18;
    st.health = clamp(st.health - 6);
    feed(s, 'You lose track of yourself for a while. When you come to, you are standing at the door with your hand on the latch, and you do not know for how long.', 'bad');
    emit({ type: 'cue', id: 'shadow' });
  }

  for (const [k, lim, line] of WARN) {
    const key = `warn_${k}`;
    if (st[k] < lim && !s.flags[key]) { s.flags[key] = true; feed(s, line, 'bad'); }
    else if (st[k] > lim + 12 && s.flags[key]) delete s.flags[key];
  }
}

// ---------------------------------------------------------------------- lights
const BURN: Record<string, number> = { candle: 1.6, torch: 7, tallow_lamp: 0.5, oil_lamp: 0.25, storm_lamp: 0.2, carbide_lamp: 2, blue_lantern: 0.3 }; // per 10 minutes: a resin torch lasts two or three hours, a lump of carbide three to five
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
    // a candle in a tin wall holder: the reflector gives the same light from half the flame
    const sconce = id.includes('candle') && hasUp(s, 'candle_sconces') ? 0.5 : 1;
    st.c = Math.max(0, st.c - (BURN[id] ?? 0.4) * sconce * f);
    if (st.c <= 0) {
      delete lit[id];
      const d = ITEM[id];
      if (atCabin(s)) feed(s, `The ${d.name.toLowerCase()} ${plural(id) ? 'gutter and go' : 'gutters and goes'} out.`, 'q');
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
    feed(s, `Your ${d.name.toLowerCase()} ${plural(st.id) ? 'gutter and go' : 'gutters and goes'} out.`, 'bad');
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

/** Hot water and tea stand about an hour, then go cold. */
function coolDown(s: GameState): void {
  const since = s.vars['hot_since'];
  if (since === undefined || s.t - since < 60) return;
  delete s.vars['hot_since'];
  let any = false;
  for (const list of [s.pack, s.stash]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const to = ITEM[list[i].id]?.food?.cools;
      if (!to) continue;
      any = true;
      const ex = list.find((x, j) => j !== i && x.id === to);
      if (ex) { ex.n += list[i].n; list.splice(i, 1); }
      else { list[i].id = to; if (ITEM[to].food?.spoil !== undefined) list[i].age = 0; else delete list[i].age; }
    }
  }
  if (any) feed(s, 'What you heated has gone cold.', 'q');
}

function hourly(s: GameState, act: Activity = 'idle'): void {
  // ailments
  const nurse = s.npcs['ilinca']?.status === 'home' ? 1.5 : 1;
  for (let i = s.ailments.length - 1; i >= 0; i--) {
    const a = s.ailments[i];
    const def = AILMENT[a.id];
    if (!def) { s.ailments.splice(i, 1); continue; }
    const scale = (a.treated ? 0.4 : 1) * (s.mode === 'forgiving' ? 0.75 : 1);
    for (const [k, d] of Object.entries(def.drain ?? {})) s.stats[k as StatKey] = clamp(s.stats[k as StatKey] + (d as number) * scale);
    // a nurse in the house speeds the mending; she does not make a wound go bad sooner
    const days = (s.t - a.since) / DAY;
    const need = a.treated ? Math.max(1, (def.days || 3) / 2) : def.days;
    if (need > 0 && days * nurse >= need) {
      s.ailments.splice(i, 1);
      feed(s, `The ${def.name.toLowerCase()} ${isPluralName(def.name) ? 'have' : 'has'} mended.`, 'good');
    } else if (!a.treated && def.worsen && def.worsenDays && days >= def.worsenDays && (def.worsenCold === undefined || s.stats.warmth < def.worsenCold)) {
      s.ailments.splice(i, 1);
      addAilment(s, def.worsen);
    }
  }
  coolDown(s);
  // cold sickness
  // wet and cold together is how a chill takes hold; asleep in wet clothes, twice as likely
  const wet = wetness(s), wetMul = (wet > 0.35 ? 1.5 : 1) * (wet > 0.3 && act === 'sleep' ? 2 : 1);
  if (s.stats.warmth < 12 && chance(s, (s.mode === 'forgiving' ? 0.06 : 0.11) * wetMul)) addAilment(s, outsideTemp(s) < -6 && !s.equip.hands && !atCabin(s) ? 'frostnip' : 'chill');
  else if (wet > 0.35 && s.stats.warmth < 30 && chance(s, (s.mode === 'forgiving' ? 0.04 : 0.07) * wetMul)) addAilment(s, 'chill');
  // storms wear the cabin
  const p = s.cabin.parts;
  if (['storm', 'gale', 'blizzard', 'downpour'].includes(s.weather)) {
    p.roof = clamp(p.roof - 0.7 * stormMul(s, 'roof'));
    // closed shutters take half the battering off the glass; storm shutters take all of it
    if (!hasUp(s, 'storm_shutters')) p.windows = clamp(p.windows - (hasUp(s, 'shutters') ? 0.15 : 0.3) * stormMul(s, 'windows'));
    p.chimney = clamp(p.chimney - (hasUp(s, 'chimney_cowl') ? 0.1 : 0.3) * stormMul(s, 'chimney'));
    // the wind works the door on its hinges; a storm door takes all of it
    if (s.weather !== 'downpour') p.door = clamp(p.door - 0.2 * stormMul(s, 'door'));
    settleWindow(s);
  }
  // a hard frost on a hot chimney: the mortar cracks between the cold outside and the fire within
  if (outsideTemp(s) < -8 && s.fire.heat > 30) p.chimney = clamp(p.chimney - 0.04 * decayMul(s, 'chimney'));
  if (isWet(s.weather)) s.vars['rain_hours'] = (s.vars['rain_hours'] ?? 0) + 1;
  if (isSnowing(s.weather)) { s.vars['snow_hours'] = (s.vars['snow_hours'] ?? 0) + 1; s.vars['last_snow'] = dayOf(s); }
  leakHour(s);
  fabricHour(s);
  // as the light goes: one thought you cannot put down, or one thing in the sky
  if (Math.floor(hourOf(s)) === 17) duskHook(s);
  // tension eases with time
  const d = s.director;
  d.tension = clamp(d.tension - (atCabin(s) && s.fire.heat >= 13 ? 0.9 : 0.4));
  // the ash line is swept by the day's coming and going
  if (Math.floor(hourOf(s)) === 12 && s.cabin.ashLine) { s.cabin.ashLine = false; delete s.flags['ash_line_laid']; }
  if (Math.floor(hourOf(s)) === 8 && s.cabin.barred) { s.cabin.barred = false; delete s.flags['door_barred']; }
  // at dusk the ash line is laid fresh from the ash box: by you, or by whoever lives here while you are away
  if (Math.floor(hourOf(s)) === 18 && hasUp(s, 'ash_box') && !s.cabin.ashLine && (atCabin(s) || residentsOf(s).length > 0) && stashTake(s, 'ash', 1)) {
    s.cabin.ashLine = true; s.flags['ash_line_laid'] = true;
    if (atCabin(s)) feed(s, 'You take a handful of ash from the box by the door and lay a fresh line across the doorstep.', 'q');
  }
  // an ember pot keeps its coals about a day
  if ((s.pack.some((x) => x.id === 'ember_pot') || s.stash.some((x) => x.id === 'ember_pot')) && s.t - (s.vars['ember_made'] ?? s.t) > DAY) {
    for (const list of [s.pack, s.stash]) { const i = list.findIndex((x) => x.id === 'ember_pot'); if (i >= 0) list.splice(i, 1); }
    delete s.flags['got:ember_pot'];
    add(s, 'clay_pot', 1, { quiet: true });
    fixEquip(s);
    feed(s, 'The ember pot has gone cold. The coals inside are grey ash. It is only a clay pot now.', 'bad');
  }
  // people who live here keep a low fire in; the dark house shows its signs
  residentsTend(s);
  darkHourly(s);
  // smoke-back from a foul flue
  if (atCabin(s) && s.fire.soot > 88 && s.fire.heat > 30 && chance(s, 0.25)) {
    feed(s, 'Smoke rolls back out of the fireplace and hangs under the beams. The chimney is choking.', 'bad');
    s.stats.mind = clamp(s.stats.mind - 2);
    if (chance(s, 0.2)) addAilment(s, 'lungs');
  }
}

/** What the state of the house does to you each hour: snow through an empty window, a door the gale throws open,
 *  smoke from a cracked chimney, glass split by the frost. */
function fabricHour(s: GameState): void {
  const home = atCabin(s), p = s.cabin.parts, w = s.weather, win = s.cabin.window;
  // an empty frame in a snowstorm: snow drives in across the floor and onto the bed
  if (win === 'open' && isSnowing(w) && home) {
    s.stats.warmth = clamp(s.stats.warmth - (w === 'blizzard' ? 3 : 1));
    s.fire.coals = Math.max(0, s.fire.coals - 2);
    setMark(s, 'snow_bed');
    feed(s, 'Snow is blowing in through the empty window, across the floor and onto the foot of the bed.', 'bad');
  }
  // glass set from shards with pine glue splits in a hard frost; a double window keeps the cold off it
  if (win === 'glazed' && outsideTemp(s) < -6 && !hasUp(s, 'double_window') && chance(s, 0.03)) {
    p.windows = clamp(p.windows - 8);
    setMark(s, 'pane_crack');
    if (home) feed(s, 'A sharp crack from the window. The frost has split one of the pieced panes, corner to corner.', 'bad');
    settleWindow(s);
  }
  // a door hanging loose is thrown open by the wind
  if (home && p.door < 40 && ['gale', 'storm', 'blizzard'].includes(w) && !hasUp(s, 'storm_door') && chance(s, 0.2)) {
    s.fire.coals = Math.max(0, s.fire.coals - 8);
    s.stats.warmth = clamp(s.stats.warmth - 3);
    setMark(s, w === 'blizzard' ? 'snow_bed' : 'mud');
    feed(s, 'A gust throws the door open against the wall. The fire flattens and the cold comes straight in before you can get it shut and wedged.', 'bad');
  }
  // a cracked chimney leaks smoke into the room whenever the fire is high
  if (home && p.chimney < 40 && s.fire.heat > 30 && !hasUp(s, 'lime_mortar') && chance(s, 0.3)) {
    s.stats.mind = clamp(s.stats.mind - 1);
    s.fire.soot = Math.min(100, s.fire.soot + 2);
    feed(s, 'Smoke seeps out through the cracks in the chimney breast and hangs under the beams. Your eyes sting.', 'bad');
    if (chance(s, 0.05)) addAilment(s, 'lungs');
  }
}

// ------------------------------------------------------------- the house as a whole
const RANK_SLEEP: Record<HomeRank, number> = { shelter: -0.05, hut: 0, cabin: 0.05, home: 0.1 };
/** Per ten minutes by a lit fire: a real home steadies you, a shelter wears on you. */
const RANK_MIND: Record<HomeRank, number> = { shelter: -0.02, hut: 0, cabin: 0.01, home: 0.025 };
const RANK_UP: Record<HomeRank, string> = {
  shelter: '',
  hut: 'You look round the room in the morning light. It keeps most of the weather out now. It is not much, but it is more than a shelter.',
  cabin: 'The roof is sound, the window has glass in it, the walls hold the heat. Someone could live here through a winter.',
  home: 'Every part of the house has been through your hands. You catch yourself thinking of it as home.',
};
const RANK_DOWN: Record<HomeRank, string> = {
  shelter: 'The house is letting the weather in from every side. It is a shelter now, and barely that.',
  hut: 'The house is slipping. What you mended is working loose again.',
  cabin: 'Something has gone out of the house. It needs work again before it is a home.',
  home: '',
};
/** Each dawn: say so when the house has got better or worse; and the people who live here notice a shelter. */
function houseDawn(s: GameState): void {
  const r = homeRank(s), i = HOME_RANKS.indexOf(r);
  const was = s.vars['home_rank'] ?? 0;
  s.vars['home_rank'] = i;
  if (i > was) {
    if (atCabin(s)) feed(s, RANK_UP[r], 'good');
    if (!s.flags[`rank_${r}`]) { s.flags[`rank_${r}`] = true; s.stats.mind = clamp(s.stats.mind + 5); addJournal(s, `house_${r}`); }
  } else if (i < was && atCabin(s)) feed(s, RANK_DOWN[r], 'bad');
  // people put up with a shelter for a few days, then stop working for it, then go
  const res = residentsOf(s);
  if (r !== 'shelter' || !res.length) { s.vars['shelter_days'] = 0; return; }
  const d = (s.vars['shelter_days'] = (s.vars['shelter_days'] ?? 0) + 1);
  const who = res[rint(s, 0, res.length - 1)];
  if (d <= 2) { if (atCabin(s)) feed(s, `${shortOf(s, who)} wakes stiff with cold and looks up at the roof without a word. The house is wearing on everyone.`, 'q'); }
  else if (d >= 6) {
    const leaver = [...res].sort((a, b) => s.npcs[a].bond - s.npcs[b].bond)[0];
    setNpc(s, leaver, 'leave');
    s.vars['shelter_days'] = 3;
    feed(s, `${shortOf(s, leaver)} has gone. "I cannot winter in a place that lets the weather in," they said at the door. The bed is stripped.`, 'bad');
  }
}
export const residentsIdle = (s: GameState): boolean => (s.vars['shelter_days'] ?? 0) >= 3;

// ------------------------------------------------------------------------ dawn
const DAMP: [string, string][] = [['damp_branches', 'branches'], ['damp_log', 'birch_log'], ['damp_pine_log', 'pine_log']];
const WETTABLE: [string, string][] = [['branches', 'damp_branches'], ['birch_log', 'damp_log'], ['pine_log', 'damp_pine_log']];

function stashCount(s: GameState, id: string): number {
  return s.stash.filter((x) => x.id === id).reduce((a, x) => a + x.n, 0);
}
/** Take from the cabin's stores only (they are used up there whether or not you are home). */
function stashTake(s: GameState, id: string, n: number): boolean {
  if (stashCount(s, id) < n) return false;
  let left = n;
  for (let i = s.stash.length - 1; i >= 0 && left > 0; i--) {
    const st = s.stash[i];
    if (st.id !== id) continue;
    const k = Math.min(st.n, left);
    st.n -= k; left -= k;
    if (st.n <= 0) s.stash.splice(i, 1);
  }
  return true;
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

const BODY_FEATURES: Feature[] = ['warmth', 'hunger', 'thirst', 'rest', 'mind', 'health'];

function dawn(s: GameState): void {
  const day = dayOf(s);
  s.lastDay = day;
  const home = atCabin(s);
  feed(s, `Day ${day}`, 'h');
  // by the third morning every bar of the body is showing, whatever has or has not happened yet, and none ever leaves
  if (day >= 3) for (const k of BODY_FEATURES) unlockFeature(s, k);
  fadeMarks(s);
  // the thaw comes on day 45, or the morning after you choose to go on past an ending in winter
  if (!s.flags['thaw'] && (day >= 45 || s.flags['thaw_next'])) {
    s.flags['thaw'] = true;
    s.vars['thaw_day'] = day;
    delete s.flags['thaw_next'];
    if (home) feed(s, 'The thaw has come. Water runs off the roof all morning, and the snow in the clearing sinks into grey slush.');
  }

  // spoilage
  const keep = 1 + bonus(s, 'foodKeep') + (seasonOf(s) === 'winter' ? 0.5 : seasonOf(s) === 'firstsnow' ? 0.25 : 0);
  const stone = s.stash.some((x) => x.id === 'warm_stone') ? 0.5 : 1; // the hearth chip slows spoilage, it does not stop it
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
  // rain barrels and snow: without gutters a barrel catches only what runs off above it; with them, the whole roof
  const barrels = bonus(s, 'water');
  const gutter = hasGutter(s);
  if (barrels > 0 && (rain >= 2 || (s.vars['snow_hours'] ?? 0) >= 3)) {
    const n = Math.round((barrels + Math.floor(rain / 3)) * (gutter ? 1.6 : 0.6));
    add(s, rain >= 2 ? 'rain_water' : 'dirty_water', Math.min(gutter ? 10 : 4, Math.max(1, n)), { quiet: true, to: 'stash' });
  }
  // rain off a roof with no gutters runs down the walls and rots the bottom logs
  if (rain >= 3 && !gutter) s.cabin.parts.walls = clamp(s.cabin.parts.walls - (s.cabin.parts.roof < 40 ? 0.6 : 0.2));
  s.vars['rain_hours'] = 0;
  s.vars['snow_hours'] = 0;

  // window lamp burns something each night
  if (s.cabin.windowLamp) {
    // from what you carry if you are home, otherwise from the stores
    const take = (id: string): boolean => (home ? remove(s, id, 1) > 0 : stashTake(s, id, 1));
    const oil = (home ? [...s.pack, ...s.stash] : s.stash).find((x) => ITEM[x.id]?.tags?.includes('lampfuel') && !ITEM[x.id].unique)?.id;
    const used = (oil && take(oil)) || take('tallow') || take('candle_stub');
    if (!used) { s.cabin.windowLamp = false; delete s.flags['window_lamp_lit']; if (home) feed(s, 'The window lamp burned dry in the night.', 'q'); }
  }

  // small production
  if (hasUp(s, 'snare_line') && chance(s, 0.38)) {
    const got: [string, number][] = [['raw_meat', 1]];
    if (chance(s, 0.4)) got.push(['hide', 1]);
    for (const [id, n] of got) add(s, id, n, { quiet: true, to: 'stash' });
    if (home) { feed(s, 'A hare in the snare line, stiff with cold.', 'q'); feedGained(s, got); }
  }
  if (hasUp(s, 'fish_weir') && seasonOf(s) !== 'winter' && chance(s, 0.45)) { add(s, 'raw_fish', 1, { quiet: true, to: 'stash' }); if (home) { feed(s, 'A trout turning in the trap.', 'q'); feedGained(s, [['raw_fish', 1]]); } }
  if (hasUp(s, 'garden_beds') && (seasonOf(s) === 'autumn' || seasonOf(s) === 'thaw' || hasUp(s, 'cold_frame')) && day % 3 === 0) {
    const crop = ['potato', 'carrot', 'onion', 'beet', 'cabbage', 'nettle'][rint(s, 0, 5)];
    const n = rint(s, 1, 3);
    add(s, crop, n, { quiet: true, to: 'stash' });
    if (home) { feed(s, 'The garden gives a little.', 'q'); feedGained(s, [[crop, n]]); }
  }
  if (hasUp(s, 'herb_beam') && day % 4 === 0) { add(s, 'herbs', 1, { quiet: true, to: 'stash' }); if (home) feedGained(s, [['herbs', 1]]); }

  // slow decay: patches work loose fast; improvements slow the wear
  for (const pt of ['roof', 'walls', 'door', 'windows', 'chimney'] as Part[]) s.cabin.parts[pt] = clamp(s.cabin.parts[pt] - dailyWear(s, pt));
  settleWindow(s);
  s.fire.ash = Math.min(40, s.fire.ash);

  streakDawn(s);
  for (const k of Object.keys(s.flags)) if (k.endsWith('_today')) delete s.flags[k];
  // on a hard winter morning the well freezes over, unless it has a lid; in the deep winter, most mornings
  if (hasFeature(s, 'well') && !hasUp(s, 'well_cover') && (seasonOf(s) === 'winter' || (seasonOf(s) === 'firstsnow' && outsideTemp(s) < -4)) && chance(s, deepWinter(s) ? 0.75 : 0.4)) s.flags['well_frozen_today'] = true;
  deepWinterDawn(s);
  listenerDawn(s);
  delete s.flags['bell_rung_dusk'];
  hearthDawn(s);
  pestDawn(s);
  houseDawn(s);
  npcDawn(s);
  emit({ type: 'dawn' });
}

/** The deep winter comes in on day 30 and breaks after day 40: each said once, on the morning it happens, and a few
 *  mornings before it comes the signs say it is on the way, time enough to lay in wood and food. */
function deepWinterDawn(s: GameState): void {
  const home = atCabin(s);
  if (dayOf(s) === DEEP_FROM - 3 && !s.flags['thaw'] && home) feed(s, 'The sky has gone hard and pale, and the birds that stayed have left the ridge. A deeper cold is coming, and soon: under it, little will be found in the woods. Lay in wood and food while you can.', 'q');
  if (deepWinter(s) && !s.flags['deep_winter']) {
    s.flags['deep_winter'] = true;
    addJournal(s, 'deep_winter');
    if (home) feed(s, 'The frost in the night was the hardest yet. The nails in the walls crack like shots, the snow squeaks underfoot, and your breath freezes on the blanket. This is the deep winter.', 'bad');
  } else if (s.flags['deep_winter'] && !deepWinter(s)) {
    delete s.flags['deep_winter'];
    delete s.vars['drifts_until'];
    if (home && !s.flags['thaw']) feed(s, 'The worst of the cold has broken. The air still bites, but the nails have stopped cracking in the walls, and at midday water drips from the eaves.', 'good');
  }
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
    // sleep still planned shrinks while you are up: "Go back to bed" lasts only until you would have woken
    if (act !== 'sleep' && s.sleepDebt > 0) s.sleepDebt = Math.max(0, s.sleepDebt - step);
    whileTimePasses(() => {
      tickFire(s, f);
      tickDark(s);
      if (s.t >= s.weatherUntil) nextWeather(s);
      tickWet(s, f, act);
      tickClothes(s, f, act);
      tickBody(s, f, act);
      tickLight(s, f);
      if (Math.floor(prev / 60) !== Math.floor(s.t / 60)) hourly(s, act);
      if (Math.floor((prev - 360) / DAY) !== Math.floor((s.t - 360) / DAY)) dawn(s);
    });
    if (s.stats.health <= 0) {
      s.flags['dead'] = true;
      const st = s.stats;
      // whatever was wearing the body down hardest at the end
      const names: Partial<Record<StatKey, string>> = { warmth: 'cold', water: 'thirst', food: 'hunger', rest: 'exhaustion' };
      let cause = s.ailments.length ? 'sickness' : 'exhaustion', worst = 0;
      for (const k of WEAR_KEYS) { const w = wear(k, st[k]); if (w > worst) { worst = w; cause = names[k]!; } }
      emit({ type: 'death', cause });
    }
  }
}

export function setWeather(s: GameState, w: Weather): void {
  s.weather = w;
  s.weatherUntil = s.t + (w === 'still' ? 90 : 240);
  planWeather(s);
  const lines = WX_LINE[w];
  feed(s, lines[0], 'q');
}

export { count };
