// Interprets Effect data against the game state.
import { JOURNAL, LOCATION } from '../content/index';
import { ITEM } from '../content/items';
import { LOOT } from '../content/loot';
import { UPGRADE } from '../content/upgrades';
import { add, feedGained, listItems, remove, removeTag, wearTag } from '../systems/inv';
import { feedHearth, onHearthLit, supplyKeeper } from '../systems/hearths';
import { onRelit } from '../systems/listener';
import { beginTalk, bondAdd, keepAt, newSeason, remember, restock, setNpc } from '../systems/npc';
import { canSeeSky, dripVessel, mendWorstPart, openLeak, setWindowState, settleWindow, stopLeaks } from '../systems/parts';
import { addAilment, advance, cureAilment, forecast, nudgeFire, planNext, setMark, setWeather } from '../systems/world';
import { emit } from './bus';
import { clamp, dayOf, feed, hourOf, pickW, rint } from './state';
import type { Effect, Feature, GameState } from './types';

export function unlockFeature(s: GameState, k: Feature): void {
  if (s.features.includes(k)) return;
  s.features.push(k);
  emit({ type: 'feature', k });
}

export function addJournal(s: GameState, id: string): void {
  if (!JOURNAL[id]) return;
  if (s.journal.some((j) => j.id === id)) return;
  s.journal.push({ id, day: dayOf(s), unsure: s.stats.mind < 30 || undefined });
  unlockFeature(s, 'journal');
  s.director.lastDiscovery = dayOf(s);
  emit({ type: 'journal', id });
}

export function discover(s: GameState, loc: string): void {
  if (!LOCATION[loc] || s.discovered.includes(loc)) return;
  s.discovered.push(loc);
  s.director.lastDiscovery = dayOf(s);
  if (s.features.includes('map')) feed(s, `Marked on the map: ${LOCATION[loc].name}.`, 'good');
}

export function rollLoot(s: GameState, table: string, rolls?: number): [string, number][] {
  const t = LOOT[table];
  const out: [string, number][] = [];
  if (!t) return out;
  const n = rolls ?? t.rolls;
  for (let i = 0; i < n; i++) {
    const row = pickW(s, t.rows, (r) => r[1]);
    if (!row) continue;
    const q = rint(s, row[2], row[3]);
    const ex = out.find((o) => o[0] === row[0]);
    if (ex) ex[1] += q; else out.push([row[0], q]);
  }
  return out;
}


export function apply(s: GameState, fx: Effect[] | undefined): void {
  if (!fx) return;
  const gained: [string, number][] = [];
  const lost: [string, number][] = [];
  for (const e of fx) {
    switch (e.t) {
      case 'give':
        if (ITEM[e.id]) {
          const had = !!s.flags[`got:${e.id}`];
          add(s, e.id, e.n);
          if (!(ITEM[e.id].unique && had)) gained.push([e.id, e.n]);
          if (ITEM[e.id].read) addJournal(s, ITEM[e.id].read!);
          unlockFeature(s, 'inventory');
        }
        break;
      case 'take': { const k = remove(s, e.id, e.n); if (k) lost.push([e.id, k]); break; }
      case 'takeTag': for (const id of removeTag(s, e.tag, e.n)) lost.push([id, 1]); break;
      case 'loot':
        for (const [id, n] of rollLoot(s, e.table, e.rolls)) { add(s, id, n); gained.push([id, n]); }
        unlockFeature(s, 'inventory');
        break;
      case 'stat':
        s.stats[e.k] = clamp(s.stats[e.k] + (e.d < 0 && s.mode === 'forgiving' ? e.d * 0.8 : e.d));
        if (e.k === 'mind' && e.d <= -4) unlockFeature(s, 'mind');
        if (e.k === 'health' && e.d < 0) unlockFeature(s, 'health');
        break;
      case 'flag':
        // three flags mirror the cabin's own state, both ways
        if (e.k === 'ash_line_laid') s.cabin.ashLine = e.v;
        if (e.k === 'door_barred') s.cabin.barred = e.v;
        if (e.k === 'window_lamp_lit') s.cabin.windowLamp = e.v;
        {
          const was = !!s.flags[e.k];
          if (e.v) s.flags[e.k] = true; else delete s.flags[e.k];
          // a relit hearth has wood for a few days, and the night after it is answered
          if (e.v && e.k.startsWith('hearth_') && onHearthLit(s, e.k) && !was) onRelit(s);
        }
        break;
      case 'var': s.vars[e.k] = (s.vars[e.k] ?? 0) + e.d; break;
      case 'setvar': s.vars[e.k] = e.v; break;
      case 'time': advance(s, e.min, s.where.at === 'cabin' ? 'idle' : 'travel'); break;
      case 'injury': addAilment(s, e.id); break;
      case 'cure': if (cureAilment(s, e.id)) feed(s, 'It eases.', 'good'); break;
      case 'bond': bondAdd(s, e.id, e.d); break;
      case 'npc':
        if (e.to === 'guest') {
          setNpc(s, e.id, 'meet');
          // a keeper stays with their fire
          if (s.npcs[e.id]?.status === 'met' && !s.vars[`keep:${e.id}`]) s.vars[`stay:${e.id}`] = dayOf(s) + (e.days ?? 1);
        } else if (e.to === 'keep') { if (e.loc) keepAt(s, e.id, e.loc); } else setNpc(s, e.id, e.to);
        break;
      case 'stamp': s.vars[e.k] = dayOf(s); break;
      case 'sleepOn': if ((s.sleepDebt ?? 0) > 0 && s.flags['woke']) s.vars['sleep_on'] = Math.round(e.rate * 100); break;
      case 'waitUntil': {
        // awake until the next e.h o'clock (any sleep still planned shrinks by the same time)
        let d = e.h - hourOf(s);
        if (d <= 0) d += 24;
        advance(s, Math.round(d * 60), s.where.at === 'cabin' ? 'idle' : 'travel');
        break;
      }
      case 'remember': remember(s, e.id, e.text); break;
      case 'talk': beginTalk(s, e.id); break;
      case 'trade': setNpc(s, e.id, 'meet'); if (s.npcs[e.id]?.status !== 'home' && (!s.vars[`restock:${e.id}`] || dayOf(s) - s.vars[`restock:${e.id}`] >= 5 || newSeason(s, e.id))) { restock(s, e.id); s.vars[`restock:${e.id}`] = dayOf(s); } s.trade = e.id; break;
      case 'journal': addJournal(s, e.id); break;
      case 'forget': {
        const facts = s.journal.filter((j) => JOURNAL[j.id]?.tab === 'fact' || JOURNAL[j.id]?.tab === 'question');
        if (facts.length) {
          const j = facts[rint(s, 0, facts.length - 1)];
          s.journal.splice(s.journal.indexOf(j), 1);
          s.vars['forgotten'] = (s.vars['forgotten'] ?? 0) + 1;
          s.flags[`forgot:${j.id}`] = true;
          feed(s, 'There is a gap in your journal where a page used to be. You cannot think what was on it.', 'bad');
        }
        break;
      }
      case 'unforget': {
        const k = Object.keys(s.flags).filter((f) => f.startsWith('forgot:')).pop();
        if (!k) break;
        delete s.flags[k];
        s.vars['forgotten'] = Math.max(0, (s.vars['forgotten'] ?? 1) - 1);
        addJournal(s, k.slice(7));
        feed(s, 'The page is back in your journal, in your own hand. You remember writing it.', 'good');
        break;
      }
      case 'forecast': feed(s, canSeeSky(s) ? forecast(s) : 'Through the boards over the window there is no sky to read.', 'q'); break;
      case 'leak': openLeak(s, e.spot, e.under); break;
      case 'catch': { const id = dripVessel(s); if (id) openLeak(s, e.spot, id); break; }
      case 'window': setWindowState(s, e.to); break;
      case 'pests': s.cabin.pests = clamp((s.cabin.pests ?? 0) + e.d); break;
      case 'soot': s.fire.soot = e.to; break;
      case 'mendWorst': mendWorstPart(s, e.gain); break;
      case 'stopLeaks': stopLeaks(s); break;
      case 'bedAside': { const l = openLeak(s, 'bed'); if (!l.under) { l.under = 'floor'; l.got = 0; } break; }
      case 'confirm': {
        const n = s.journal.filter((j) => j.unsure).length;
        for (const j of s.journal) delete j.unsure;
        if (n) feed(s, n === 1 ? 'One entry you wrote when your head was bad is clear to you now. You can trust it.' : `${n} entries you wrote when your head was bad are clear to you now. You can trust them.`, 'good');
        break;
      }
      case 'nextWx': planNext(s, e.to); break;
      case 'discover': discover(s, e.loc); break;
      case 'unlock': unlockFeature(s, e.k); break;
      case 'log': feed(s, e.text); break;
      case 'tension':
        s.director.tension = clamp(s.director.tension + e.d);
        if (e.d >= 10) s.director.lastDanger = dayOf(s);
        break;
      case 'damage': s.cabin.parts[e.part] = clamp(s.cabin.parts[e.part] + e.d); if (e.part === 'windows') settleWindow(s); unlockFeature(s, 'cabin'); break;
      case 'mark': setMark(s, e.id, e.on); break;
      case 'wear': { const msg = wearTag(s, e.tag, e.d); if (msg) feed(s, msg, 'bad'); break; }
      case 'schedule': s.sched.push({ id: e.id, day: dayOf(s) + e.days }); break;
      case 'ending': s.ended = e.id; if (!s.endings.includes(e.id)) s.endings.push(e.id); emit({ type: 'ending', id: e.id }); break;
      case 'die': s.flags['dead'] = true; emit({ type: 'death', cause: e.cause }); break;
      case 'sound': emit({ type: 'sound', id: e.id }); break;
      case 'cue': emit({ type: 'cue', id: e.id }); break;
      case 'learn':
        if (!s.recipes.includes(e.id)) { s.recipes.push(e.id); s.flags[`learned:${e.id}`] = true; feed(s, 'You have learned something you can make.', 'good'); }
        break;
      case 'grant':
        if (UPGRADE[e.id] && !s.cabin.upgrades.includes(e.id)) { s.cabin.upgrades.push(e.id); apply(s, UPGRADE[e.id].fx); }
        break;
      case 'place': if (!s.cabin.placed.includes(e.id)) s.cabin.placed.push(e.id); break;
      case 'fire': nudgeFire(s, e.d); break;
      case 'feedHearth': feedHearth(s, e.loc); break;
      case 'supply': supplyKeeper(s, e.id); break;
      case 'firecolor': s.fire.color = e.c; s.fire.colorUntil = s.t + 60; break;
      case 'weather': setWeather(s, e.to); break;
      case 'home': s.where = { at: 'cabin' }; s.node = null; emit({ type: 'home' }); break;
      case 'shortcut': {
        const w = s.where;
        if (w.at === 'travel' && w.back && !w.from && w.legs - w.leg > 1) w.legs = w.leg + 1;
        break;
      }
      case 'companion': s.companion = e.id; break;
    }
  }
  feedGained(s, gained);
  if (lost.length) feed(s, `Lost: ${listItems(lost)}.`, 'q');
}
