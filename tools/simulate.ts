// Plays many seeded games with simple bots and reports deaths, pacing and anything that breaks.
// usage: npm run sim [-- runs days]
import { LOCATION } from '../src/content/index';
import { ITEM } from '../src/content/items';
import { on } from '../src/engine/bus';
import { atCabin, dayOf, hasFeature, newGame, phaseOf } from '../src/engine/state';
import type { GameState, Mode } from '../src/engine/types';
import * as game from '../src/game';
import { PART_REPAIRS } from '../src/content/recipes';
import { canPay, hasTools } from '../src/systems/cabin';
import { count, reach } from '../src/systems/inv';
import { choicesOf, choose, closeTalk, enterScene } from '../src/systems/scenes';
import { beginReturn, depart, knownLocations, routesOf, walkOn } from '../src/systems/travel';
import { fireMinutes } from '../src/systems/world';
import { bedWet, VESSEL } from '../src/systems/parts';
import { wornStack } from '../src/systems/wet';

/** `shack` lives like a homebody but never mends or improves the house, and lets the drips fall where they fall. */
type Bot = 'homebody' | 'explorer' | 'reckless' | 'neglect' | 'shack';
/** The neglect bot lives like a homebody but, from day 5, lets the fire go for three days in every six. */
const neglecting = (s: GameState, bot: Bot): boolean => bot === 'neglect' && dayOf(s) >= 5 && dayOf(s) % 6 >= 3;
let cause = '';
on((e) => { if (e.type === 'death') cause = e.cause; });

function pickChoice(s: GameState, id: string, bot: Bot, r: () => number): boolean {
  const rows = choicesOf(s, id).filter((x) => x.ok);
  if (!rows.length) return false;
  const wt = (risk?: string): number => (risk === 'desperate' ? (bot === 'reckless' ? 0.25 : 0.01) : risk === 'risky' ? (bot === 'reckless' ? 1 : 0.3) : risk === 'uncertain' ? 0.8 : 1);
  let tot = 0;
  for (const x of rows) tot += wt(x.c.risk);
  let k = r() * tot;
  for (const x of rows) { k -= wt(x.c.risk); if (k <= 0) { choose(s, id, x.i); return true; } }
  choose(s, id, rows[0].i);
  return true;
}

function cabinStep(s: GameState, bot: Bot, r: () => number): void {
  const st = s.stats;
  if (!s.flags['stoked']) { const t = reach(s).find((x) => ITEM[x.id]?.fuel?.tinder); if (t) game.stoke(s, t.id); else game.gatherWood(s, 1); return; }
  // story choices in the room
  // one-time story choices, and the window until it has shown you the woodshed (it stays offered for the forecast)
  const hub = choicesOf(s, 'hub').filter((x) => x.ok && (x.c.once || (!s.flags['saw_shed'] && x.c.label === 'Look out of the window')) && x.c.risk !== 'desperate');
  if (hub.length && r() < 0.6) { choose(s, 'hub', hub[0].i); return; }
  const fuels = game.fuelsHere(s);
  const ph = phaseOf(s);
  // build the fire as a person would: tinder on embers, kindling on a small flame, logs once it is going,
  // and enough on it to see out the next hour's work
  const want = (): boolean => s.fire.fuel.length < 4 && (s.fire.heat < 30 || fireMinutes(s) < 30);
  if (want() && !neglecting(s, bot)) {
    const before = s.fire.fuel.length;
    for (let k = 0; k < 3 && want(); k++) {
      const dry = game.fuelsHere(s).filter((f) => !ITEM[f.id].tags?.includes('damp') && !ITEM[f.id].tags?.includes('book'));
      const longest = (xs: typeof dry) => xs.sort((a, b) => ITEM[b.id].fuel!.burn - ITEM[a.id].fuel!.burn)[0];
      const tinder = dry.filter((f) => ITEM[f.id].fuel!.tinder), mid = dry.filter((f) => !ITEM[f.id].fuel!.tinder && ITEM[f.id].fuel!.catch < 10), big = dry.filter((f) => ITEM[f.id].fuel!.catch >= 10);
      const flame = s.fire.fuel.some((p) => (p.lit ?? 1) >= 1);
      const pickF = (!flame ? longest(tinder) : s.fire.heat < 30 ? longest(mid) ?? longest(tinder) : longest(big) ?? longest(mid)) ?? longest(dry) ?? game.fuelsHere(s)[0];
      const n0 = s.fire.fuel.length;
      if (!pickF) break;
      game.stoke(s, pickF.id);
      if (s.fire.fuel.length === n0) break;
    }
    if (s.fire.fuel.length > before) return;
    if (s.fire.heat < 13 && hasFeature(s, 'outside') && ph !== 'night') { game.gatherWood(s, 1); return; }
  }
  if (st.water < 45) {
    const drink = reach(s).filter((x) => (ITEM[x.id].food?.water ?? 0) > 0 && !(ITEM[x.id].food?.risk)).sort((a, b) => ITEM[b.id].food!.water! - ITEM[a.id].food!.water!)[0];
    if (drink) { game.eat(s, drink.id); return; }
    const boil = game.recipesKnown(s).find((x) => x.out.some(([o]) => o === 'clean_water' || o === 'hot_water') && game.canCraft(s, x));
    if (boil) { game.craft(s, boil.id, Math.min(3, game.maxCraft(s, boil))); return; }
    if (count(s, 'dirty_water') > 0 && st.water < 25) { game.eat(s, 'dirty_water'); return; }
    if (s.flags['found_stream'] && ph !== 'night') { game.fetchWater(s, 'stream'); return; }
    if (hasFeature(s, 'well')) { game.fetchWater(s, 'well'); return; }
  }
  if (st.food < 45) {
    const cook = game.recipesKnown(s).find((x) => x.kind === 'cook' && game.canCraft(s, x) && x.out.some(([o]) => (ITEM[o].food?.food ?? 0) > 0));
    if (cook && r() < 0.7) { game.craft(s, cook.id, 1); return; }
    const food = reach(s).filter((x) => (ITEM[x.id].food?.food ?? 0) > 0 && (ITEM[x.id].food?.risk ?? 0) < 0.2).sort((a, b) => ITEM[b.id].food!.food! - ITEM[a.id].food!.food!)[0];
    if (food) { game.eat(s, food.id); return; }
    if (hasFeature(s, 'outside') && ph !== 'night' && ph !== 'evening' && dayOf(s) >= 2) { game.forage(s); return; }
  }
  // try each medicine until one does something for what ails you (some only treat certain things)
  if (s.ailments.some((a) => !a.treated)) for (const m of reach(s).filter((x) => ITEM[x.id].med)) { const t = s.t; game.useMed(s, m.id); if (s.t !== t) return; }
  if ((ph === 'night' || (ph === 'evening' && st.rest < 60) || st.rest < 22) && hasFeature(s, 'sleep')) {
    // logs on for the night, then bank it
    if (s.fire.heat >= 30 && !s.fire.banked && !neglecting(s, bot)) for (let k = 0; k < 2; k++) { const log = fuels.filter((f) => ITEM[f.id].fuel!.catch >= 10 && !ITEM[f.id].tags?.includes('damp')).sort((a, b) => ITEM[b.id].fuel!.burn - ITEM[a.id].fuel!.burn)[0]; if (log && count(s, log.id) > 0) game.stoke(s, log.id); }
    if (s.fire.heat >= 13 && !s.fire.banked && s.fire.fuel.length) game.bank(s);
    if (!s.cabin.barred && dayOf(s) >= 2) game.toggleBar(s);
    game.sleep(s);
    return;
  }
  // the drips: something under each, emptied when full; wet bedding dried by the fire
  if (bot !== 'shack') {
    for (const l of s.cabin.leaks) {
      if ((!l.under || l.under === 'floor') && game.dripVessel(s)) { game.catchDrip(s, l.spot); return; }
      if (l.under && (l.got ?? 0) >= (VESSEL[l.under] ?? 1)) { game.emptyDrip(s, l.spot); return; }
    }
    if (bedWet(s) && s.fire.heat >= 25 && ph !== 'night') { game.dryBedding(s); return; }
  }
  if (!hasFeature(s, 'outside') || ph === 'night') { game.wait(s, 60); return; }
  // a woodpile of a couple of days' burning: an open fireplace eats thirty kilos a day in winter
  const wood = fuels.reduce((a, f) => a + ITEM[f.id].w * f.n, 0);
  if (wood < 70) { game.gatherWood(s, 2); return; }
  if (count(s, 'dirty_water') + count(s, 'clean_water') < 4 && s.flags['found_stream']) { game.fetchWater(s, 'stream'); return; }
  const foodStock = reach(s).reduce((a, x) => a + (ITEM[x.id].food?.food ?? 0) * x.n, 0);
  if (foodStock < 90 && dayOf(s) >= 2 && ph !== 'evening') { game.forage(s); return; }
  if (bot !== 'shack') {
    for (const p of ['roof', 'walls', 'door', 'windows', 'chimney'] as const) {
      const glassless = p === 'windows' && !['glazed', 'pane'].includes(s.cabin.window);
      if (s.cabin.parts[p] >= 55 && !glassless) continue;
      // a proper repair first; a patch only on something in a bad way
      const opts = PART_REPAIRS[p].opts.map((o, i) => ({ o, i })).filter(({ o, i }) => canPay(s, o.in) && hasTools(s, o.tools) && game.repairUseful(s, p, i)
        && (o.q === 'proper' || s.cabin.parts[p] < 40) && !(glassless && s.cabin.parts[p] >= 55 && o.q === 'patch'));
      const pick = opts.find(({ o }) => o.q === 'proper') ?? opts[0];
      if (pick) { game.repairPart(s, p, pick.i); return; }
    }
    // clothes worn thin are mended with whatever they take
    for (const slot of ['body', 'feet', 'hands', 'head'] as const) {
      const st = wornStack(s, slot);
      if (st && st.c !== undefined && st.c < 50 && game.mendCost(s, st).ok) { game.mend(s, st); return; }
    }
  }
  const up = game.upgradesOpen(s).find((u) => game.canBuild(s, u) && (bot !== 'shack' || u.area !== 'house'));
  if (up && r() < 0.5) { game.build(s, up.id); return; }
  const goP = bot === 'homebody' || bot === 'neglect' || bot === 'shack' ? 0.04 : bot === 'explorer' ? 0.5 : 0.7;
  if (hasFeature(s, 'map') && (ph === 'morning' || ph === 'dawn' || (bot === 'reckless' && ph === 'afternoon')) && st.food > 40 && st.water > 40 && st.health > 45 && r() < goP) {
    const locs = knownLocations(s);
    if (locs.length) {
      const l = locs[Math.floor(r() * locs.length)];
      const routes = routesOf(s, l);
      if (routes.length) {
        for (const x of [...s.stash]) if (ITEM[x.id].food && (ITEM[x.id].food!.food ?? 0) > 10 && count(s, x.id) > 0 && s.pack.length < 14) { /* carry some food */ const i = s.stash.indexOf(x); if (i >= 0) { const { move } = invMod; move(s, 'stash', i, Math.min(2, x.n)); } break; }
        // a log on and the fire covered with ash, as the window tells you, so there is something to come back to
        const log = game.fuelsHere(s).filter((f) => ITEM[f.id].fuel!.catch >= 10 && !ITEM[f.id].tags?.includes('damp'))[0];
        if (log && s.fire.heat >= 30) game.stoke(s, log.id);
        if (s.fire.heat >= 13 && !s.fire.banked) game.bank(s);
        depart(s, l.id, routes[Math.floor(r() * routes.length)].id);
        return;
      }
    }
  }
  if (r() < 0.5 && ph !== 'evening') game.forage(s); else game.wait(s, 60);
}
import * as invMod from '../src/systems/inv';

interface Result { maxDark: number; darkH: number; bot: Bot; seed: number; day: number; dead: boolean; cause: string; ended: string | null; seen: number; stall: boolean; err: string; residents: number; visited: number; ups: number; journal: number; minMind: number; warmth: number; rest: number; wetBedH: number; chills: number; tight: number }

function run(seed: number, bot: Bot, days: number): Result {
  let rs = (seed * 2654435761) >>> 0;
  const r = (): number => ((rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0) / 4294967296);
  const s = newGame(seed, MODE);
  game.begin(s);
  cause = '';
  let err = '', stallN = 0, stall = false, minMind = 100, locSteps = 0, maxDark = 0, darkMin = 0, warmSum = 0, restSum = 0, home = 0, wetBed = 0, chills = 0;
  for (let step = 0; step < 20000 && dayOf(s) <= days && !s.flags['dead'] && !s.ended; step++) {
    const t0 = s.t;
    const before = `${s.scene}|${s.where.at}`;
    try {
      if (s.scene && s.scene !== 'hub') {
        locSteps++;
        if (s.where.at === 'loc' && locSteps > 60) { s.scene = null; s.talk = null; beginReturn(s); locSteps = 0; }
        else if (!pickChoice(s, s.scene, bot, r)) { if (s.talk) closeTalk(s); else if (s.where.at === 'loc') { s.scene = null; beginReturn(s); } else s.scene = null; }
      } else if (atCabin(s)) { locSteps = 0; cabinStep(s, bot, r); if (!s.flags['dead']) game.afterCabin(s, s.t - t0); }
      else if (s.where.at === 'travel') {
        const st = s.stats;
        if (st.food < 30) { const f = s.pack.find((x) => (ITEM[x.id].food?.food ?? 0) > 0); if (f) game.eat(s, f.id); }
        walkOn(s);
      } else if (s.where.at === 'loc') enterScene(s, s.node ?? LOCATION[s.where.loc].start);
    } catch (e) { err = `${before}: ${(e as Error).message}`; break; }
    minMind = Math.min(minMind, s.stats.mind);
    maxDark = Math.max(maxDark, s.vars['dark_stage'] ?? 0);
    if (s.vars['dark_since'] !== undefined) darkMin += s.t - t0;
    if (atCabin(s)) { const dt = s.t - t0; warmSum += s.stats.warmth * dt; restSum += s.stats.rest * dt; home += dt; if (bedWet(s)) wetBed += dt; }
    if (s.ailments.some((a) => (a.id === 'chill' || a.id === 'lungs') && a.since > t0 - 1 && a.since <= s.t)) chills++;
    if (s.t === t0 && before === `${s.scene}|${s.where.at}`) { if (++stallN > 400) { stall = true; err = `stall at ${before}`; break; } } else stallN = 0;
  }
  return { maxDark, darkH: darkMin / 60, bot, seed, day: dayOf(s), dead: !!s.flags['dead'], cause, ended: s.ended, seen: Object.keys(s.seen).length, stall, err, residents: Object.values(s.npcs).filter((n) => n.status === 'home').length, visited: Object.keys(s.visited).length, ups: s.cabin.upgrades.length, journal: s.journal.length, minMind, warmth: warmSum / Math.max(1, home), rest: restSum / Math.max(1, home), wetBedH: wetBed / 60, chills, tight: (s.cabin.parts.roof + s.cabin.parts.walls + s.cabin.parts.windows + s.cabin.parts.door) / 4 };
}

const runs = Number(process.argv[2] ?? 200), days = Number(process.argv[3] ?? 40);
// npm run sim -- 200 40 hard; BOTS=homebody,explorer limits the bots
const MODE = (process.argv[4] ?? 'forgiving') as Mode;
const bots: Bot[] = (process.env.BOTS ? process.env.BOTS.split(',') : ['homebody', 'explorer', 'reckless', 'neglect', 'shack']) as Bot[];
const all: Result[] = [];
const t0 = Date.now();
for (let i = 0; i < runs; i++) all.push(run(1000 + i * 7919, bots[i % bots.length], days));
const avg = (xs: number[]): string => (xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)).toFixed(1);
console.log(`${runs} runs of ${days} days, ${MODE} mode, in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
for (const b of bots) {
  const rs = all.filter((x) => x.bot === b);
  const dead = rs.filter((x) => x.dead);
  const by: Record<string, number> = {};
  for (const d of dead) { const k = d.cause.length > 40 ? d.cause.slice(0, 40) : d.cause; by[k] = (by[k] ?? 0) + 1; }
  console.log(`\n${b}: ${rs.length} runs · died ${dead.length} (${Math.round((dead.length / rs.length) * 100)}%) · died by day 30: ${dead.filter((x) => x.day <= 30).length} · by day 10: ${dead.filter((x) => x.day <= 10).length} · endings ${rs.filter((x) => x.ended).length}`);
  console.log(`  avg day reached ${avg(rs.map((x) => x.day))} · encounters seen ${avg(rs.map((x) => x.seen))} · places ${avg(rs.map((x) => x.visited))} · residents ${avg(rs.map((x) => x.residents))} · upgrades ${avg(rs.map((x) => x.ups))} · journal ${avg(rs.map((x) => x.journal))} · lowest mind ${avg(rs.map((x) => x.minMind))}`);
  console.log(`  at home: avg warmth ${avg(rs.map((x) => x.warmth))} · avg rest ${avg(rs.map((x) => x.rest))} · hours on a wet bed ${avg(rs.map((x) => x.wetBedH))} · chills and bad lungs ${avg(rs.map((x) => x.chills))} · house at the end ${avg(rs.map((x) => x.tight))}`);
  console.log(`  dark: avg hours ${avg(rs.map((x) => x.darkH))} · worst stage reached ${avg(rs.map((x) => x.maxDark))} · reached stage 4 in ${rs.filter((x) => x.maxDark >= 4).length} runs`);
  console.log(`  causes: ${Object.entries(by).sort((a, c) => c[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
  const ends: Record<string, number> = {};
  for (const x of rs) if (x.ended) ends[x.ended] = (ends[x.ended] ?? 0) + 1;
  if (Object.keys(ends).length) console.log(`  endings: ${JSON.stringify(ends)}`);
}
const errs = all.filter((x) => x.err);
console.log(`\nerrors/stalls: ${errs.length}`);
const uniq: Record<string, number> = {};
for (const e of errs) uniq[e.err] = (uniq[e.err] ?? 0) + 1;
for (const [k, n] of Object.entries(uniq).sort((a, c) => c[1] - a[1]).slice(0, 25)) console.log(`  ${n}× ${k}`);
