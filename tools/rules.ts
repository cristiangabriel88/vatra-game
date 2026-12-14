// The content rules that keep the game honest: every flag means something, every item has a use,
// every person greets you, every follow-up has its moment, and every line is true where and when it shows.
// validate.ts reports these; a rule listed in ERROR_RULES fails the run.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AILMENT } from '../src/content/ailments';
import { ENDING } from '../src/content/endings';
import { HUB } from '../src/content/hub';
import { ENCOUNTER, ENCOUNTERS, JLINKS, JOURNAL, LOCATIONS, NPC, NPCS, SCENES } from '../src/content/index';
import { ITEMS } from '../src/content/items';
import { LORE } from '../src/content/lore';
import { MARKS } from '../src/content/marks';
import { PART_REPAIRS, RECIPES } from '../src/content/recipes';
import { UPGRADES } from '../src/content/upgrades';
import type { Choice, Cond, Encounter, NpcDef, Scene, Text } from '../src/engine/types';

export interface Finding { rule: string; msg: string }
export const SCHEDULED = new Set<string>();
const out: Finding[] = [];
const find = (rule: string, msg: string): void => { out.push({ rule, msg }); };

/** Rules that fail the run. Every rule is an error now that the content is clean; a new rule starts as a warning until the content meets it. */
export const ERROR_RULES = new Set<string>([
  'arrival-movein', 'bye', 'ctx-object', 'ctx-time', 'ctx-weather', 'dup-key', 'flags-dead', 'flags-unset', 'food-unit', 'food-verb', 'greet', 'item-use', 'join-label', 'join-room', 'later-trig', 'long', 'lore', 'manual-orphan', 'repeat-cost', 'stat-only', 'style', 'vars-dead', 'vars-unset', 'was',
]);

// ------------------------------------------------------------------ helpers
const ROOT = join(import.meta.dirname, '..');
function srcFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? srcFiles(join(dir, d.name)) : /\.ts$/.test(d.name) ? [join(dir, d.name)] : []);
}
/** Engine and interface code (not content, not the dev panel). */
const CODE = srcFiles(join(ROOT, 'src')).filter((f) => !/[\\/](content|dev)[\\/]/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');

/** Every object in a tree, depth first. */
function walk(o: unknown, f: (x: Record<string, unknown>) => void): void {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { for (const x of o) walk(x, f); return; }
  f(o as Record<string, unknown>);
  for (const v of Object.values(o)) walk(v, f);
}

const ALL_CONTENT: unknown[] = [HUB, ENCOUNTERS, LOCATIONS, NPCS, JLINKS, RECIPES, UPGRADES, Object.values(SCENES), Object.values(JOURNAL), Object.values(ENDING), Object.values(AILMENT), Object.values(MARKS)];

/** Conditions in scope, nested ones included. */
function flat(cs: Cond[]): Cond[] { return cs.flatMap((c) => (c.t === 'not' ? flat([c.c]) : c.t === 'any' || c.t === 'all' ? flat(c.cs) : [c])); }
const words = (t: string): number => t.trim().split(/\s+/).filter(Boolean).length;
const variants = (t: Text | undefined): { t: string; if?: Cond[] }[] => (!t ? [] : typeof t === 'string' ? [{ t }] : t);

// ------------------------------------------------------------ flags and vars
{
  const setF = new Set<string>(), readF = new Set<string>(), setV = new Set<string>(), readV = new Set<string>();
  const whereSet: Record<string, string> = {};
  walk(ALL_CONTENT, (o) => {
    if (o.t === 'flag' && typeof o.k === 'string') { if ('v' in o) { if (o.v) setF.add(o.k); else readF.add(o.k); } else readF.add(o.k); }
    if ((o.t === 'var' && 'd' in o) || (o.t === 'setvar') || o.t === 'stamp') setV.add(String(o.k));
    if ((o.t === 'var' && 'op' in o) || o.t === 'since') readV.add(String(o.k));
  });
  // said:<npc>:<id> is set by the engine for topics (and a person's own scene choices) with an id
  for (const n of NPCS) for (const c of [...n.topics, ...(n.scenes ?? []).flatMap((s) => s.choices)]) if (c.id) setF.add(`said:${n.id}:${c.id}`);
  // the code reads and writes its own: flags['x'], vars['x']
  const codeF = new Set<string>(), codeV = new Set<string>(), prefixes: string[] = [];
  for (const m of CODE.matchAll(/flags\[['"]([\w:.-]+)['"]\]/g)) codeF.add(m[1]);
  for (const m of CODE.matchAll(/vars\[['"]([\w:.-]+)['"]\]/g)) codeV.add(m[1]);
  for (const m of CODE.matchAll(/(?:flags|vars)\[`([\w:.-]*)\$\{/g)) prefixes.push(m[1]);
  for (const m of CODE.matchAll(/k === '([\w:.-]+)'/g)) codeF.add(m[1]);
  // engine-made names, and names that are kept for the dev panel or the journal
  const SYSTEM = /^(o:|d:|got:|learned:|read:|said:|warn_|hearth_|deathmark|dead$|outdoors$|stoked$|woke$|endless$)|_today$/;
  const sys = (k: string): boolean => SYSTEM.test(k) || prefixes.some((p) => p && k.startsWith(p));
  for (const k of setF) if (!readF.has(k) && !codeF.has(k) && !sys(k)) find('flags-dead', `flag '${k}' is set but nothing reads it`);
  for (const k of readF) if (!setF.has(k) && !codeF.has(k) && !sys(k)) find('flags-unset', `flag '${k}' is read but nothing sets it`);
  for (const k of setV) if (!readV.has(k) && !codeV.has(k) && !sys(k)) find('vars-dead', `var '${k}' is set but nothing reads it`);
  for (const k of readV) if (!setV.has(k) && !codeV.has(k) && !sys(k)) find('vars-unset', `var '${k}' is read but nothing sets it`);
  void whereSet;
}

// -------------------------------------------------------------- item uses
{
  const neededTags = new Set<string>(), neededIds = new Set<string>();
  for (const r of RECIPES) { for (const g of r.in) { if (g.id) neededIds.add(g.id); if (g.tag) neededTags.add(g.tag); } for (const t of r.tools ?? []) neededTags.add(t); }
  for (const u of UPGRADES) { for (const g of u.cost) { if (g.id) neededIds.add(g.id); if (g.tag) neededTags.add(g.tag); } for (const t of u.tools ?? []) neededTags.add(t); }
  for (const d of Object.values(PART_REPAIRS)) for (const o of d.opts) { for (const g of o.in) { if (g.id) neededIds.add(g.id); if (g.tag) neededTags.add(g.tag); } for (const t of o.tools ?? []) neededTags.add(t); }
  for (const it of ITEMS) if (it.repair) neededTags.add(it.repair);
  for (const a of Object.values(AILMENT)) for (const t of a.treat ?? []) neededTags.add(t);
  walk(ALL_CONTENT, (o) => {
    if ((o.t === 'item' || o.t === 'take') && typeof o.id === 'string') neededIds.add(o.id);
    if ((o.t === 'tag' || o.t === 'takeTag' || o.t === 'wear' || o.t === 'worn') && typeof o.tag === 'string') neededTags.add(o.tag);
  });
  for (const n of NPCS) { for (const l of [...n.likes, ...(n.trader?.wants ?? [])]) { neededIds.add(l); neededTags.add(l); } }
  for (const m of CODE.matchAll(/(?:countTag|removeTag|bestTool|wearTag|hasTag)\(s, '([\w-]+)'/g)) neededTags.add(m[1]);
  for (const m of CODE.matchAll(/'([a-z][a-z0-9_]+)'/g)) neededIds.add(m[1]);
  for (const it of ITEMS) {
    if (it.cat === 'trade') continue; // barter is what trade goods are for
    const used = it.food || it.med || it.fuel || it.light || it.read || it.teaches?.length || it.use || it.comfort || it.wear || it.weapon
      || neededIds.has(it.id) || (it.tags ?? []).some((t) => neededTags.has(t));
    if (!used) find('item-use', `item '${it.id}' (${it.name}) has no use besides barter`);
    if (it.food && it.cat !== 'food' && it.cat !== 'drink' && !it.food.verb) find('food-verb', `item '${it.id}' is taken as food but says no verb (eat, drink, smoke)`);
    if (it.food && !it.food.unit && /s$/.test(it.name)) find('food-unit', `item '${it.id}' (${it.name}) needs a unit: "You eat the ${it.name.toLowerCase()}" eats them all`);
  }
}

// ------------------------------------------------------------- people
const asked: Record<string, string> = {}; // npc id -> scene that asks the move-in question
{
  const ARRIVALS_EXEMPT: Record<string, string> = {
    nobody: 'the visitor never moves in',
    vasile: 'the pedlar comes back on his round, by schedule',
  };
  // who can be found away from the cabin: a location scene opens a talk or a trade with them
  const placed = new Set<string>();
  for (const l of LOCATIONS) walk(l.scenes, (o) => { if ((o.t === 'talk' || o.t === 'trade') && typeof o.id === 'string') placed.add(o.id); });
  const hasJoinAndGuest = (sc: Scene | undefined): boolean => {
    if (!sc) return false;
    let join = false, guest = false;
    walk(sc.choices, (o) => { if (o.t === 'npc' && o.to === 'join') join = true; if (o.t === 'npc' && o.to === 'guest') guest = true; });
    return join && guest;
  };
  for (const n of NPCS) {
    const g = variants(n.greet);
    if (!g.length) find('greet', `person '${n.id}' has no greeting`);
    else {
      if (!g.some((x) => !x.if?.length)) find('greet', `person '${n.id}': greeting has no default (unconditional) line`);
      if (!g.some((x) => JSON.stringify(x.if ?? []).includes(`talks:${n.id}`))) find('greet', `person '${n.id}': greeting has no first-meeting line (a variant with firstTalk('${n.id}'))`);
    }
    const moveIn = (n.bye ?? []).find((b) => b.goto && hasJoinAndGuest(SCENES[b.goto]));
    if (moveIn) asked[n.id] = moveIn.goto!;
    if (!placed.has(n.id) && !ARRIVALS_EXEMPT[n.id] && !moveIn) find('arrival-movein', `person '${n.id}' has no place of their own, and closing their talk never leads to the move-in question (stay tonight / live here / not now)`);
    for (const b of n.bye ?? []) if (b.goto && !SCENES[b.goto]) find('bye', `person '${n.id}': bye goes to unknown scene '${b.goto}'`);
  }
}

// ------------------------------------------------------------- choices
const JOIN_WORDS = /\b(live here|move in|moving in|for good|stay for good|live with|make (it|this) (your|their|his|her) home|stay on|come and live|stay and live)\b/i;
type Ctx = { where: string; conds: Cond[]; trig?: string; cabin: boolean; talk: boolean };

function eachChoice(sc: Scene, base: Ctx, f: (c: Choice, w: string, ctx: Ctx) => void): void {
  sc.choices.forEach((c, i) => f(c, `${sc.id}[${i}] "${c.label}"`, { ...base, conds: [...base.conds, ...(c.if ?? []), ...(c.needs ?? [])] }));
}

/** Every scene with its context: where it can happen and what is already known to be true. */
function scenesWithCtx(): { sc: Scene; ctx: Ctx }[] {
  const res: { sc: Scene; ctx: Ctx }[] = [];
  res.push({ sc: HUB, ctx: { where: 'hub', conds: [], cabin: true, talk: false } });
  const cabinTrig = (e: Encounter): boolean => e.trig === 'cabin' || e.trig === 'night' || e.trig === 'dawn' || e.trig === 'radio';
  for (const e of ENCOUNTERS) {
    const ctx: Ctx = { where: e.id, conds: [...(e.when ?? [])], trig: e.trig, cabin: cabinTrig(e), talk: false };
    res.push({ sc: e, ctx });
    for (const sub of e.sub ?? []) res.push({ sc: sub, ctx: { ...ctx, where: sub.id } });
  }
  for (const l of LOCATIONS) for (const sc of l.scenes) res.push({ sc, ctx: { where: sc.id, conds: [...(l.if ?? [])], cabin: false, talk: false } });
  for (const n of NPCS) {
    res.push({ sc: { id: `talk:${n.id}`, text: '', choices: n.topics }, ctx: { where: `talk:${n.id}`, conds: [], cabin: false, talk: true } });
    for (const sc of n.scenes ?? []) res.push({ sc, ctx: { where: sc.id, conds: [], cabin: false, talk: true } });
  }
  return res;
}
const ALL = scenesWithCtx();

/** True when the choice costs something: time, a requirement, goods, or a condition such as an injury. */
const costs = (c: Choice): boolean => !!(c.time || c.needs?.length || c.if?.length || JSON.stringify(c.fx ?? []).match(/"t":"(take|takeTag|time|wear)"/));

{
  // later() targets and orphaned manual encounters (SCHEDULED is declared near the top)
  const scheduled = new Set<string>(), gotoTargets = new Set<string>();
  walk(ALL_CONTENT, (o) => { if (o.t === 'schedule' && typeof o.id === 'string') scheduled.add(o.id); });
  for (const sc of Object.values(SCENES)) for (const c of sc.choices) for (const g of [c.goto, ...(c.outcomes ?? []).map((o) => o.goto)]) if (g) gotoTargets.add(g);
  for (const n of NPCS) for (const b of n.bye ?? []) if (b.goto) gotoTargets.add(b.goto);
  for (const m of CODE.matchAll(/(?:enterScene|startEncounter)\([^,]+, '([\w.]+)'/g)) gotoTargets.add(m[1]);
  for (const id of scheduled) {
    SCHEDULED.add(id);
    const e = ENCOUNTER[id];
    if (!e) continue;
    if (e.trig === 'manual') find('later-trig', `'${id}' is a follow-up but has trig 'manual': give it the trigger of the moment it belongs to (cabin, night, dawn, travel)`);
    else if (e.w > 0) find('later-trig', `'${id}' is a follow-up but can also come at random (w ${e.w}); follow-ups use w: 0`);
  }
  for (const e of ENCOUNTERS) if (e.trig === 'manual' && !scheduled.has(e.id) && !gotoTargets.has(e.id)) find('manual-orphan', `'${e.id}' has trig 'manual' and nothing opens it`);

  for (const { sc, ctx } of ALL) {
    const keys = new Map<string, number>();
    for (const c of sc.choices) if (c.once || c.daily || c.id) keys.set(c.id ?? c.label, (keys.get(c.id ?? c.label) ?? 0) + 1);
    for (const [k, n] of keys) if (n > 1) find('dup-key', `${sc.id}: ${n} choices remembered by the same key "${k}" (give each an id)`);
    eachChoice(sc, ctx, (c, w) => {
      if (c.repeat && !c.again) find('repeat-cost', `${w}: repeat without an 'again' text`);
      if (c.repeat && !costs(c)) find('repeat-cost', `${w}: repeat costs nothing (add time, needs, a take, or a condition)`);
      if (c.was && !c.once) find('was', `${w}: 'was' only matters on a once choice`);
      let joins = false;
      walk([c.fx, c.outcomes], (o) => { if (o.t === 'npc' && o.to === 'join') joins = true; });
      if (joins && !JOIN_WORDS.test(c.label)) find('join-label', `${w}: makes someone move in, but the label does not say so`);
      if (joins && !flat([...(c.if ?? []), ...(c.needs ?? [])]).some((x) => x.t === 'room')) find('join-room', `${w}: makes someone move in without checking there is a bed (roomFor())`);
      // a choice in a place you stay in (the room, a location) that only moves stats, offered again and again;
      // an encounter closes after one choice, so its choices cannot be farmed
      if (!ctx.talk && (sc.id === 'hub' || !ENCOUNTER[ctx.where] && !ENCOUNTERS.some((e) => e.sub?.includes(sc))) && !c.once && !c.daily && !c.repeat && !c.goto && !c.outcomes?.length && c.fx?.length && c.fx.every((e) => e.t === 'stat' || e.t === 'tension') && !c.if?.some((x) => x.t === 'flag' || x.t === 'not'))
        find('stat-only', `${w}: only gives stats and can be picked again and again (mark it once, daily or repeat)`);
    });
  }
}

// ----------------------------------------------- context lint and house style
const TIME = /\b(sun|sunlight|sunrise|sunset|sunlit|morning|noon|midday|afternoon|dusk|twilight|tonight|midnight|first light|starlight|stars|moon|moonlight|daylight|dawn)\b/i;
const WEATHER = /\b(snow|snowing|snowfall|snowflakes?|frost|frosty|rain|raining|rainwater|drizzle|dew|fog|foggy|mist|misty|wind|windy|gale|sleet|hail|still air|wet grass|wet ground|puddles?)\b/i;
const OBJECT = /\b(chopping block|the well(?!-)|well rope|well bucket|shutters?|thorn fence|door bar|window lamp|herb beam|poker|frying pan|pan|broom|blanket|kettle|stove|stairs?|staircase|bedroom|upstairs)\b/i;
const STYLE: [RegExp, string][] = [
  [/held breath/i, '"held breath"'],
  [/nothing in particular/i, '"nothing in particular"'],
  [/(goes|going) about (its|his|her|their) business/i, '"going about its business"'],
  [/\ba kind of\b/i, '"a kind of"'],
  [/\bthe way a\b/i, '"the way a ..." simile'],
  [/\blike a (man|woman|person) (who|saving|trying)\b/i, '"like a man who ..." simile'],
  [/\bsomehow\b/i, '"somehow"'],
  [/\byou find (you|yourself)\b/i, '"you find you ..."'],
  [/nothing owed/i, '"nothing owed"'],
  [/for a moment nothing is wrong/i, '"for a moment nothing is wrong"'],
  [/is a rumou?r\b/i, '"... is a rumour"'],
  [/being put away/i, '"the world is being put away"'],
  [/feels borrowed/i, '"feels borrowed"'],
  [/scuffs nothing/i, '"scuffs nothing"'],
  [/lets it take a long time/i, '"lets it take a long time"'],
  [/something in (his|her|their|its) face/i, '"something in her face": say what she feels'],
  [/\b(looks|stares|is looking) at (his|her|their) hands\b/i, '"looks at his hands" (a repeated habit)'],
  [/\bthe (fire|wind|rain|snow|dark|night|forest|house|cabin|room|valley|silence|cold) (thinks|knows|wants|listens|waits|remembers|minds|forgives|decides|sulks|considers|approves|disapproves|holds its breath)\b/i, 'weather, fire or house acting like a person'],
];

const timeKnown = (ctx: Ctx, cs: Cond[]): boolean => ctx.trig === 'night' || ctx.trig === 'dawn' || flat(cs).some((c) => c.t === 'phase' || c.t === 'hour' || c.t === 'dark');
const weatherKnown = (cs: Cond[]): boolean => flat(cs).some((c) => c.t === 'weather' || c.t === 'season');
const objectKnown = (cs: Cond[]): boolean => flat(cs).some((c) => c.t === 'upgrade' || c.t === 'item' || c.t === 'tag' || c.t === 'fire');

function lintText(text: string, ctx: Ctx, cs: Cond[], w: string): void {
  const n = words(text);
  if (n > 45) find('long', `${w}: ${n} words (split it)`);
  for (const [re, what] of STYLE) if (re.test(text)) find('style', `${w}: ${what}: "${text.slice(0, 90)}${text.length > 90 ? '...' : ''}"`);
  const m1 = TIME.exec(text);
  if (m1 && !timeKnown(ctx, cs)) find('ctx-time', `${w}: says "${m1[0]}" with no time condition`);
  const m2 = WEATHER.exec(text);
  if (m2 && !weatherKnown(cs)) find('ctx-weather', `${w}: says "${m2[0]}" with no weather or season condition`);
  const m3 = ctx.cabin ? OBJECT.exec(text) : null;
  if (m3 && !objectKnown(cs)) find('ctx-object', `${w}: mentions "${m3[0]}" at the cabin with no upgrade or item condition`);
}
function lintVariants(t: Text | undefined, ctx: Ctx, cs: Cond[], w: string): void {
  for (const v of variants(t)) lintText(v.t, ctx, [...cs, ...(v.if ?? [])], w);
}
for (const { sc, ctx } of ALL) {
  lintVariants(sc.text, ctx, ctx.conds, sc.id);
  eachChoice(sc, ctx, (c, w, cc0) => {
    // a choice that gives an object makes it real: finding the kettle may name the kettle
    const cc = (c.fx ?? []).some((e) => e.t === 'give') ? { ...cc0, conds: [...cc0.conds, { t: 'item', id: '' } as Cond] } : cc0;
    lintVariants(c.text, cc, cc.conds, w);
    lintVariants(c.again, cc, cc.conds, `${w} (again)`);
    for (const o of c.outcomes ?? []) lintVariants(o.text, cc, [...cc.conds, ...(o.if ?? [])], w);
  });
}
for (const n of NPCS as NpcDef[]) {
  const ctx: Ctx = { where: `greet:${n.id}`, conds: [], cabin: false, talk: true };
  lintVariants(n.greet, ctx, [], `npc ${n.id} greet`);
  lintText(n.desc, ctx, [], `npc ${n.id} desc`);
  for (const b of n.bye ?? []) lintVariants(b.text, ctx, b.if ?? [], `npc ${n.id} bye "${b.label}"`);
}
for (const it of ITEMS) for (const [re, what] of STYLE) if (re.test(it.desc)) find('style', `item ${it.id}: ${what}: "${it.desc}"`);
// item lore: every line belongs to a real item, keeps the house style, and stays short enough to read in the pack
for (const [id, text] of Object.entries(LORE)) {
  if (!ITEMS.some((it) => it.id === id)) find('lore', `lore for '${id}', which is no item`);
  if (words(text) > 45) find('long', `lore ${id}: ${words(text)} words (split it)`);
  for (const [re, what] of STYLE) if (re.test(text)) find('style', `lore ${id}: ${what}: "${text.slice(0, 90)}"`);
}

export function runRules(): Finding[] { return out; }
export { asked as MOVE_IN_SCENES };
