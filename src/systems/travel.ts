// Expeditions: setting out, walking a route leg by leg, arriving, and coming home.
import { LOCATION, LOCATIONS } from '../content/index';
import { emit } from '../engine/bus';
import { isDark, testAll } from '../engine/cond';
import { chance, clamp, feed, phaseOf, seasonOf } from '../engine/state';
import type { GameState, LocationDef, RouteDef } from '../engine/types';
import { hasUp } from './cabin';
import { darkStage, tellFedBy } from './dark';
import { capacity, packWeight } from './inv';
import { shortOf } from './npc';
import { lightOdds, needLight } from './odds';
import { enterScene, trigger } from './scenes';
import { advance, isSnowing, isWet, setMark, sunOut, travelSlow } from './world';

export function knownLocations(s: GameState): LocationDef[] {
  return LOCATIONS.filter((l) => s.discovered.includes(l.id) && testAll(s, l.if));
}
export const routesOf = (s: GameState, l: LocationDef): RouteDef[] => l.routes.filter((r) => testAll(s, r.if));

export function travelFactor(s: GameState): number {
  const wx: Record<string, number> = { drizzle: 1.05, rain: 1.15, downpour: 1.3, storm: 1.4, fog: 1.2, snow: 1.3, blizzard: 1.8, gale: 1.25, frost: 1.05 };
  let m = wx[s.weather] ?? 1;
  m *= travelSlow(s);
  const over = packWeight(s) - capacity(s);
  if (over > 0) m *= 1 + over * 0.06;
  if (isDark(s)) m *= 1.3;
  if (s.equip.hand === 'walking_staff') m *= 0.95;
  return m;
}
export const routeMinutes = (s: GameState, r: RouteDef): number => Math.round((r.min * travelFactor(s)) / 5) * 5;

/** The cabin on the forester's map (0..100 map units). */
export const HOME = { x: 28, y: 52 };
/** Where a place truly is: the walk goes there, whatever the ink says. */
const placeOf = (l: LocationDef): { x: number; y: number } => l.real ?? l.ink;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot((a.x - b.x) * 1.25, a.y - b.y);
/** Straight across the forest from one place to another, scaled from the destination's route by distance.
 *  Never shorter than 20 minutes, never longer than going round by the cabin. */
export function crossMinutes(fromId: string, toId: string, r: RouteDef): number {
  const a = LOCATION[fromId], b = LOCATION[toId];
  const viaHome = (a.routes[0]?.min ?? r.min) + r.min;
  const m = r.min * dist(placeOf(a), placeOf(b)) / Math.max(1, dist(HOME, placeOf(b)));
  return Math.round(clamp(m, 20, viaHome));
}
export const crossRouteMinutes = (s: GameState, fromId: string, toId: string, r: RouteDef): number =>
  Math.round((crossMinutes(fromId, toId, r) * travelFactor(s)) / 5) * 5;
/** Under the trees: everything but open roads and the rail line. Untagged routes are forest paths. */
export const underTrees = (r: RouteDef): boolean => !r.tags?.length || r.tags.some((t) => t !== 'road' && t !== 'rail');

/** A way this long or longer is closed by the drifts after a deep-winter blizzard. */
export const LONG_WAY = 120;
/** Why this way cannot be walked now, or null: the drifts after a blizzard in the deep winter close the long ways. */
export function closedWay(s: GameState, min: number): string | null {
  if ((s.vars['drifts_until'] ?? 0) <= s.t || min < LONG_WAY) return null;
  return 'Since the blizzard the snow on the long ways lies in drifts deeper than your waist. Not for a day or two.';
}

export function depart(s: GameState, locId: string, routeId: string): void {
  const l = LOCATION[locId];
  const r = l?.routes.find((x) => x.id === routeId);
  if (!l || !r) return;
  const shut = closedWay(s, s.where.at === 'loc' ? crossMinutes(s.where.loc, locId, r) : r.min);
  if (shut) { feed(s, shut, 'q'); return; }
  if (s.where.at === 'loc') {
    const from = s.where.loc;
    if (from === locId) return;
    const min = crossMinutes(from, locId, r);
    s.where = { at: 'travel', to: locId, route: routeId, leg: 0, legs: legsFor(min), back: false, from, min };
    s.scene = null; s.node = null; s.talk = null;
    const named = (n: string): string => n.replace(/^The /, 'the ');
    feed(s, `You leave ${named(LOCATION[from].name)} behind and strike out across the forest for ${named(l.name)}, keeping off the paths.`);
    if (needLight(s)) feed(s, lightOdds(s), 'q');
    emit({ type: 'sound', id: 'walk' });
    if (s.companion) feed(s, `${shortOf(s, s.companion)} walks a few paces behind.`, 'q');
    return;
  }
  const legs = legsFor(r.min);
  s.where = { at: 'travel', to: locId, route: routeId, leg: 0, legs, back: false };
  s.scene = null; s.node = null;
  s.cabin.barred = false; delete s.flags['door_barred'];
  emit({ type: 'sound', id: 'door' });
  feed(s, `You pull the door to and take ${r.name.toLowerCase()}. ${r.desc}`);
  if (needLight(s)) feed(s, lightOdds(s), 'q');
  if (underTrees(r)) emit({ type: 'sound', id: 'walk' });
  if (s.companion) feed(s, `${shortOf(s, s.companion)} walks a few paces behind.`, 'q');
}

export function beginReturn(s: GameState): void {
  if (s.where.at !== 'loc') return;
  const l = LOCATION[s.where.loc];
  const routeId = (s.vars[`route:${l.id}`] !== undefined ? l.routes[s.vars[`route:${l.id}`]]?.id : null) ?? l.routes[0].id;
  const r = l.routes.find((x) => x.id === routeId)!;
  s.where = { at: 'travel', to: l.id, route: r.id, leg: 0, legs: legsFor(r.min), back: true };
  s.scene = null; s.node = null;
  feed(s, 'You turn for home.', 'q');
}

/** Turn back mid-journey: walk the legs already covered in reverse. */
export function turnBack(s: GameState): void {
  if (s.where.at !== 'travel' || s.where.back) return;
  const w = s.where;
  if (w.leg === 0 && w.from) {
    const l = LOCATION[w.from];
    s.where = { at: 'loc', loc: l.id };
    feed(s, 'You think better of it and stay where you are.', 'q');
    enterScene(s, l.start); s.node = l.start;
    return;
  }
  if (w.leg === 0) { s.where = { at: 'cabin' }; feed(s, 'You think better of it and go back in.', 'q'); emit({ type: 'home' }); return; }
  s.where = { ...w, back: true, legs: w.leg, leg: 0 };
  feed(s, 'You turn back the way you came.', 'q');
}

function arriveHome(s: GameState): void {
  emit({ type: 'sound', id: 'door' });
  s.where = { at: 'cabin' };
  s.scene = null; s.node = null;
  // a lamp on the bracket (or the porch lantern) shows through the trees after dusk; one on the sill does not
  const seen = s.cabin.windowLamp && (hasUp(s, 'window_lamp') || hasUp(s, 'porch_lantern')) && ['dusk', 'evening', 'night'].includes(phaseOf(s));
  if (seen) feed(s, hasUp(s, 'window_lamp') ? 'You see your own window lit through the trees long before you reach the door.' : 'You see the lantern on your porch through the trees long before you reach the door.', 'good');
  if (s.fire.heat >= 13) feed(s, 'Smoke is coming from your chimney. You lift the latch. The fire is still going and the room is warm.', 'good');
  else if (s.fire.heat > 0) feed(s, 'The cabin is dim and cool. A few coals are still red in the fireplace.');
  else feed(s, 'The cabin is dark and as cold inside as out. The fire has gone out.', 'bad');
  s.stats.mind = clamp(s.stats.mind + (s.fire.heat >= 13 ? 6 : 1) + (seen ? 3 : 0));
  s.director.tension = clamp(s.director.tension - 12);
  if (s.companion) s.companion = null;
  if (isWet(s.weather) || isSnowing(s.weather)) setMark(s, 'mud'); // what got into your clothes on the road dries in its own time (tickWet)
  tellFedBy(s);
  // the ninth fire went dark while you were gone: something has been in the house, and it may still be here
  if (darkStage(s) >= 1) trigger(s, 'home');
  emit({ type: 'home' });
}

function arrive(s: GameState, l: LocationDef): void {
  s.where = { at: 'loc', loc: l.id };
  s.visited[l.id] = (s.visited[l.id] ?? 0) + 1;
  s.vars[`visits_${l.id}`] = s.visited[l.id];
  if (l.real && s.visited[l.id] === 1) feed(s, 'This is not where the map puts it. You strike out the forester\'s mark and ink in a truer one.', 'q');
  enterScene(s, l.start);
  s.node = l.start;
  // underground, how far you can see is how safe you are
  if (l.kind === 'tunnel' || l.kind === 'mine') feed(s, lightOdds(s), 'q');
}

/** Legs of about 40 minutes, and never fewer than two, so even a short walk has one point where something can happen on the way. */
export const legsFor = (min: number): number => Math.max(2, Math.round(min / 40));

/** Walk one leg. May start an encounter; arrives when the last leg is done. */
export function walkOn(s: GameState): void {
  if (s.where.at !== 'travel' || s.scene) return;
  const w = s.where;
  const l = LOCATION[w.to];
  const r = l.routes.find((x) => x.id === w.route) ?? l.routes[0];
  s.vars[`route:${l.id}`] = l.routes.indexOf(r);
  const total = w.min ?? r.min;
  const per = (total / legsFor(total)) * travelFactor(s);
  if (underTrees(r)) emit({ type: 'sound', id: 'walk' });
  advance(s, per, 'travel');
  if (s.flags['dead'] || s.ended) return;
  w.leg += 1;
  w.rests = 0;
  if (w.leg >= w.legs) {
    if (w.back && w.from) arrive(s, LOCATION[w.from]);
    else if (w.back) arriveHome(s);
    else arrive(s, l);
    return;
  }
  const p = 0.42 + r.risk * 0.08 - (s.mode === 'forgiving' ? 0.04 : 0);
  if (chance(s, p) && trigger(s, 'travel', r.tags ?? ['forest'])) return;
  const left = w.legs - w.leg;
  const lines = fillerLines(s, r);
  feed(s, lines[(s.t / 10 + w.leg) % lines.length | 0] + (left === 1 ? ' Not far now.' : ''), 'q');
}

export function restOnRoad(s: GameState): void {
  if (s.where.at !== 'travel') return;
  const w = s.where;
  // a sit against a tree eases the legs; it is no bed, and twice a stretch is all the cold allows
  if ((w.rests ?? 0) >= 2) { feed(s, 'You have sat long enough. The cold is getting into you; better to walk on.', 'q'); return; }
  w.rests = (w.rests ?? 0) + 1;
  advance(s, 20, 'idle');
  s.stats.rest = clamp(s.stats.rest + 5);
  feed(s, 'You sit on your heels against a trunk and let your breathing slow.', 'q');
}

/** A line between legs that fits the way, the hour and the ground underfoot. */
function fillerLines(s: GameState, r: RouteDef): string[] {
  const lines = ['Your boots find the rhythm of it.', 'The ground climbs, then eases.'];
  const night = ['evening', 'night'].includes(phaseOf(s));
  const snowy = isSnowing(s.weather) || ['firstsnow', 'winter'].includes(seasonOf(s));
  if (night) lines.push(isDark(s) ? 'You keep your eyes on the ground just ahead of your feet.' : 'Your light swings, and the shadows swing with it.', 'Something small moves off in the dark and goes still.');
  if (snowy) lines.push('Snow creaks under your boots.', 'Your breath smokes in front of you.');
  if (sunOut(s)) lines.push(underTrees(r) ? 'Sun comes down through the branches in long bars. It is good to be out in it.' : 'The sun is on your face. For a while you think about nothing at all.');
  if (underTrees(r)) {
    lines.push('The path goes on between the trunks.');
    if (!snowy) lines.push('Fir needles, roots, the smell of cold earth.');
    if (!night) lines.push('Somewhere a woodpecker works, stops, works.', 'A jay scolds you from a long way off.');
  } else {
    lines.push(r.tags?.includes('rail') ? 'Sleeper after sleeper, never quite a stride apart.' : 'The way runs on ahead, open to the sky.');
  }
  return lines;
}
