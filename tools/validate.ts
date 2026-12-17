// Content validation: run with `npm run validate`. Exits non-zero on errors.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { AILMENT } from '../src/content/ailments';
import { ENDING } from '../src/content/endings';
import { HUB } from '../src/content/hub';
import { DUPLICATES, ENCOUNTER, ENCOUNTERS, JLINKS, JOURNAL, LOCATION, LOCATIONS, NPC, NPCS, SCENES } from '../src/content/index';
import { ITEM, ITEMS } from '../src/content/items';
import { LOOT } from '../src/content/loot';
import { PART_REPAIRS, RECIPE, RECIPES } from '../src/content/recipes';
import { UPGRADE, UPGRADES } from '../src/content/upgrades';
import type { Choice, Ing, Scene } from '../src/engine/types';
import { ERROR_RULES, runRules, SCHEDULED } from './rules';

const errors: string[] = [];
const warns: string[] = [];
const err = (m: string): void => { errors.push(m); };
const warn = (m: string): void => { warns.push(m); };

const FLAG_ONLY_RECIPES = new Set(['shutters_plan', 'bench_vise', 'bell_wire_make']);
const tags = new Set<string>();
for (const it of ITEMS) for (const t of it.tags ?? []) tags.add(t);
const uniqueGives: Record<string, string[]> = {};

function checkNode(o: any, where: string): void {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach((x) => checkNode(x, where)); return; }
  if (typeof o.t === 'string') {
    switch (o.t) {
      case 'give': if (!ITEM[o.id]) err(`${where}: give unknown item '${o.id}'`); else if (ITEM[o.id].unique) (uniqueGives[o.id] ??= []).push(where); break;
      case 'take': case 'item': if (!ITEM[o.id]) err(`${where}: unknown item '${o.id}'`); break;
      case 'takeTag': case 'tag': case 'wear': if (!tags.has(o.tag)) err(`${where}: no item carries tag '${o.tag}'`); break;
      case 'loot': if (!LOOT[o.table]) err(`${where}: unknown loot table '${o.table}'`); break;
      case 'injury': case 'cure': if (!AILMENT[o.id]) err(`${where}: unknown ailment '${o.id}'`); break;
      case 'injured': if (o.id && !AILMENT[o.id]) err(`${where}: unknown ailment '${o.id}'`); break;
      case 'bond': case 'npc': case 'remember': case 'talk': case 'trade': if (!NPC[o.id]) err(`${where}: unknown npc '${o.id}'`); break;
      case 'companion': if (o.id && !NPC[o.id]) err(`${where}: unknown npc '${o.id}'`); break;
      case 'journal': if (!JOURNAL[o.id]) err(`${where}: unknown journal entry '${o.id}'`); break;
      case 'discover': if (!LOCATION[o.loc]) err(`${where}: unknown location '${o.loc}'`); break;
      case 'schedule': if (!ENCOUNTER[o.id]) err(`${where}: schedules unknown encounter '${o.id}'`); break;
      case 'ending': if (!ENDING[o.id]) err(`${where}: unknown ending '${o.id}'`); break;
      case 'learn': if (!RECIPE[o.id] && !FLAG_ONLY_RECIPES.has(o.id)) err(`${where}: learns unknown recipe '${o.id}'`); break;
      case 'grant': case 'upgrade': if (!UPGRADE[o.id]) err(`${where}: unknown upgrade '${o.id}'`); break;
      case 'place': if (o.in) { for (const p of o.in) if (p !== 'cabin' && p !== 'travel' && !LOCATION[p]) err(`${where}: unknown place '${p}'`); } else if (o.id && !ITEM[o.id]) err(`${where}: places unknown item '${o.id}'`); break;
    }
  }
  for (const k of Object.keys(o)) if (k !== 'sub' && k !== 'scenes') checkNode(o[k], where);
}

function checkScene(sc: Scene, ctx: 'enc' | 'loc' | 'npc' | 'hub'): void {
  checkNode({ text: sc.text, onEnter: sc.onEnter }, sc.id);
  sc.choices.forEach((c: Choice, i) => {
    const w = `${sc.id}[${i}] "${c.label}"`;
    checkNode(c, w);
    const gotos = [c.goto, ...(c.outcomes ?? []).map((o) => o.goto)].filter(Boolean) as string[];
    for (const g of gotos) {
      if (g === 'end') continue;
      if (g === 'leave') { if (ctx !== 'loc') err(`${w}: 'leave' used outside a location`); continue; }
      if (!SCENES[g]) err(`${w}: goto unknown scene '${g}'`);
    }
    if (c.outcomes && !c.outcomes.length) err(`${w}: empty outcomes`);
    if (c.outcomes && c.outcomes.every((o) => o.if?.length)) warn(`${w}: every outcome is conditional`);
  });
  if (!sc.choices.length) err(`${sc.id}: scene has no choices`);
}

// ---- duplicates
for (const d of DUPLICATES) err(`duplicate ${d}`);
const itemIds = new Set<string>();
for (const it of ITEMS) { if (itemIds.has(it.id)) err(`duplicate item '${it.id}'`); itemIds.add(it.id); }

// ---- items
for (const it of ITEMS) {
  if (it.read && !JOURNAL[it.read]) err(`item ${it.id}: read -> unknown journal '${it.read}'`);
  if (it.use && !SCENES[it.use.scene]) err(`item ${it.id}: use -> unknown scene '${it.use.scene}'`);
  if (it.food?.ill && !AILMENT[it.food.ill]) err(`item ${it.id}: unknown ailment '${it.food.ill}'`);
  if (it.food?.leaves && !ITEM[it.food.leaves]) err(`item ${it.id}: leaves unknown '${it.food.leaves}'`);
  if (it.food?.cools && !ITEM[it.food.cools]) err(`item ${it.id}: cools into unknown '${it.food.cools}'`);
  for (const c of it.med?.cures ?? []) if (!AILMENT[c]) err(`item ${it.id}: cures unknown '${c}'`);
  for (const r of it.teaches ?? []) if (!RECIPE[r] && !FLAG_ONLY_RECIPES.has(r)) err(`item ${it.id}: teaches unknown '${r}'`);
  if (it.repair && !['sharpen', 'file'].includes(it.repair) && !tags.has(it.repair)) err(`item ${it.id}: nothing carries repair tag '${it.repair}'`);
}
for (const [name, t] of Object.entries(LOOT)) for (const r of t.rows) if (!ITEM[r[0]]) err(`loot ${name}: unknown item '${r[0]}'`);
for (const a of Object.values(AILMENT)) {
  if (a.worsen && !AILMENT[a.worsen]) err(`ailment ${a.id}: worsens to unknown '${a.worsen}'`);
  for (const t of a.treat ?? []) if (!tags.has(t)) err(`ailment ${a.id}: nothing carries treat tag '${t}'`);
}

// ---- recipes and upgrades
const checkIng = (g: Ing, w: string): void => {
  if (g.id && !ITEM[g.id]) err(`${w}: unknown ingredient '${g.id}'`);
  if (g.tag && !tags.has(g.tag)) err(`${w}: no item carries tag '${g.tag}'`);
};
for (const r of RECIPES) {
  r.in.forEach((g) => checkIng(g, `recipe ${r.id}`));
  for (const t of r.tools ?? []) if (!tags.has(t)) err(`recipe ${r.id}: no tool carries '${t}'`);
  for (const [o] of r.out) if (!ITEM[o]) err(`recipe ${r.id}: unknown output '${o}'`);
  checkNode(r.if, `recipe ${r.id}`);
}
for (const u of UPGRADES) {
  u.cost.forEach((g) => checkIng(g, `upgrade ${u.id}`));
  for (const t of u.tools ?? []) if (!tags.has(t)) err(`upgrade ${u.id}: no tool carries '${t}'`);
  checkNode({ if: u.if, fx: u.fx }, `upgrade ${u.id}`);
}
for (const [p, def] of Object.entries(PART_REPAIRS)) for (const o of def.opts) { o.in.forEach((g) => checkIng(g, `repair ${p}`)); for (const t of o.tools ?? []) if (!tags.has(t)) err(`repair ${p}: no tool '${t}'`); }

// ---- scenes
checkScene(HUB, 'hub');
for (const e of ENCOUNTERS) {
  checkNode(e.when, e.id);
  checkScene(e, 'enc');
  for (const sub of e.sub ?? []) checkScene(sub, 'enc');
  if (!e.beats.length) err(`${e.id}: no beats`);
  if (e.trig !== 'manual' && e.w <= 0 && !e.once && !SCHEDULED.has(e.id)) warn(`${e.id}: weight 0 but not manual`);
}
const locSceneIds = new Set<string>();
for (const l of LOCATIONS) {
  if (!SCENES[l.start]) err(`location ${l.id}: start scene '${l.start}' missing`);
  if (!l.routes.length) err(`location ${l.id}: no routes`);
  checkNode({ if: l.if, routes: l.routes.map((r) => r.if) }, `location ${l.id}`);
  const ids = new Set(l.scenes.map((x) => x.id));
  for (const sc of l.scenes) { checkScene(sc, 'loc'); locSceneIds.add(sc.id); }
  // reachability within the location
  const seen = new Set<string>([l.start]);
  const stack = [l.start];
  let canLeave = false;
  while (stack.length) {
    const sc = SCENES[stack.pop()!];
    if (!sc) continue;
    for (const c of sc.choices) for (const g of [c.goto, ...(c.outcomes ?? []).map((o) => o.goto)]) {
      if (g === 'leave') canLeave = true;
      if (g && ids.has(g) && !seen.has(g)) { seen.add(g); stack.push(g); }
    }
  }
  for (const id of ids) if (!seen.has(id)) err(`location ${l.id}: scene '${id}' is unreachable`);
  if (!canLeave) err(`location ${l.id}: no way to leave`);
  for (const sc of l.scenes) if (!sc.choices.some((c) => !c.once && !c.needs?.length && (c.goto || (c.outcomes ?? []).some((o) => o.goto)))) warn(`location ${l.id}: scene '${sc.id}' may have no guaranteed exit`);
}
for (const n of NPCS) {
  if (n.keepsake && !ITEM[n.keepsake]) err(`npc ${n.id}: unknown keepsake '${n.keepsake}'`);
  for (const [it] of n.trader?.stock ?? []) if (!ITEM[it]) err(`npc ${n.id}: stocks unknown '${it}'`);
  checkNode(n.leaveIf, `npc ${n.id}`);
  checkScene({ id: `talk:${n.id}`, text: '', choices: [...n.topics, { label: 'x', goto: 'end' }] }, 'npc');
  for (const sc of n.scenes ?? []) checkScene(sc, 'npc');
}
for (const sc of Object.values(SCENES)) if (!ENCOUNTER[sc.id] && !locSceneIds.has(sc.id) && !ENCOUNTERS.some((e) => e.sub?.includes(sc)) && !NPCS.some((n) => n.scenes?.includes(sc))) checkScene(sc, 'enc');

// ---- journal links
for (const l of JLINKS) { if (!JOURNAL[l.a] || !JOURNAL[l.b]) err(`journal link ${l.a}+${l.b}: unknown entry`); checkNode(l.fx, `link ${l.a}+${l.b}`); }

// ---- unique items: sources
for (const it of ITEMS.filter((x) => x.unique)) {
  const src = uniqueGives[it.id] ?? [];
  const crafted = RECIPES.some((r) => r.out.some(([o]) => o === it.id));
  const keepsake = NPCS.some((n) => n.keepsake === it.id);
  if (!src.length && !crafted && !keepsake) err(`unique '${it.id}' has no source`);
}
// ---- locations: discoverable
const discovered = new Set<string>();
const scan = (o: any): void => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(scan); return; } if (o.t === 'discover') discovered.add(o.loc); Object.values(o).forEach(scan); };
scan(HUB); scan(ENCOUNTERS); scan(LOCATIONS); scan(NPCS); scan(JLINKS); scan(Object.values(SCENES));
for (const l of LOCATIONS) if (!discovered.has(l.id)) err(`location '${l.id}' can never be discovered`);
for (const e of Object.values(ENDING)) checkNode(e.text, `ending ${e.id}`);
for (const e of Object.keys(ENDING)) { let found = false; const f = (o: any): void => { if (!o || typeof o !== 'object' || found) return; if (o.t === 'ending' && o.id === e) { found = true; return; } Object.values(o).forEach(f); }; f(Object.values(SCENES)); f(HUB); if (!found) err(`ending '${e}' is never fired`); }

// house style: no em dashes anywhere in the project, in text, code, comments or docs
{
  const DASH = '\u2014';
  const root = join(import.meta.dirname, '..');
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? (['node_modules', 'dist', 'dist-single', 'netlify-upload', '.netlify', '.git', 'sounds'].includes(d.name) ? [] : files(join(dir, d.name))) : /\.(ts|js|mjs|cjs|css|html|md|json)$/.test(d.name) ? [join(dir, d.name)] : []);
  for (const f of files(root)) readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (line.includes(DASH)) err(`${relative(root, f)}:${i + 1}: em dash; use a comma, colon, full stop, or an ellipsis for broken-off speech`);
  });
}

// the content rules (tools/rules.ts): errors for the rules that are enforced, warnings for the rest
const byRule: Record<string, number> = {};
for (const f of runRules()) {
  byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
  if (ERROR_RULES.has(f.rule)) err(`[${f.rule}] ${f.msg}`); else warn(`[${f.rule}] ${f.msg}`);
}
const only = process.argv.find((a) => a.startsWith('--rule='))?.slice(7);

console.log(`items ${ITEMS.length} (unique ${ITEMS.filter((x) => x.unique).length}) · recipes ${RECIPES.length} · upgrades ${UPGRADES.length} · locations ${LOCATIONS.length} · scenes ${Object.keys(SCENES).length} · encounters ${ENCOUNTERS.length} · npcs ${NPCS.length} · journal ${Object.keys(JOURNAL).length} · links ${JLINKS.length}`);
const byTrig: Record<string, number> = {};
for (const e of ENCOUNTERS) byTrig[e.trig] = (byTrig[e.trig] ?? 0) + 1;
console.log('encounters by trigger:', JSON.stringify(byTrig));
if (process.argv.includes('--warn') || only) for (const w of warns) if (!only || w.startsWith(`[${only}]`)) console.log('warn  ' + w);
for (const e of errors) if (!only || e.startsWith(`[${only}]`)) console.log('ERROR ' + e);
if (Object.keys(byRule).length) console.log('rules:', Object.entries(byRule).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${n}`).join(' · '));
console.log(`${errors.length} errors, ${warns.length} warnings`);
process.exit(errors.length ? 1 : 0);
