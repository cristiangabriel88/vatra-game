// What the valley remembers: every run kept, the endings found, what became of each person, and the records.
// Opened from the title and from the menu; it lays itself over whatever is showing and goes back to it.
import { ENDINGS } from '../content/endings';
import { NPCS } from '../content/index';
import { type Fate, FATE_RANK, fatesSeen, loadHistory, type RunRecord } from '../engine/history';
import { loadEndings } from '../engine/save';
import { h, modal } from './core';

const FATE_WORD: Record<Fate, string> = { kept: 'kept a hearth fire', lived: 'lived with you', met: 'met', left: 'left', died: 'died' };
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const say = (n: number): string => NUM[n] ?? String(n);
const plural = (n: number, one: string, many: string): string => `${say(n)} ${n === 1 ? one : many}`;
const title = (id: string): string => ENDINGS.find((e) => e.id === id)?.title ?? id;

function runLine(r: RunRecord): string {
  const bits = [`Day ${r.day}`, r.mode];
  if (r.hearths) bits.push(`${plural(r.hearths, 'fire', 'fires')} of the ring at once`);
  if (r.deaths) bits.push(plural(r.deaths, 'death', 'deaths'));
  const end = r.endings.length ? r.endings.map(title).join(', then ') : r.over ? `died${r.cause ? `: ${r.cause}` : ''}` : 'not finished';
  return `${bits.join(' · ')}. ${end[0].toUpperCase()}${end.slice(1)}.`;
}

/** Show the history over the screen; `back` puts back what was there. */
export function showHistory(back: () => void): void {
  const rs = loadHistory();
  const found = loadEndings();
  const most = (f: (r: RunRecord) => number): number => rs.reduce((a, r) => Math.max(a, f(r)), 0);
  const deaths = rs.reduce((a, r) => a + r.deaths, 0);
  const seen = fatesSeen(rs);
  const names: Record<string, string> = {};
  for (const r of rs) Object.assign(names, r.names ?? {});

  const sum = rs.length
    ? `You have woken in the cabin ${rs.length === 1 ? 'once' : `${say(rs.length)} times`}. The longest you have kept the fire is ${plural(most((r) => r.day), 'day', 'days')}; the most fires of the ring burning at once, ${say(most((r) => r.hearths))} of eight; the most notches by the door, ${say(most((r) => r.notches))}.${deaths ? ` You have woken from ${plural(deaths, 'death', 'deaths')}.` : ''}`
    : 'Nothing yet. The valley has not had you long enough to remember you.';

  const people = NPCS.filter((n) => seen[n.id]).map((n) =>
    h('li', null, h('b', null, names[n.id] ?? n.name), ` ${FATE_RANK.filter((f) => seen[n.id].has(f)).map((f) => FATE_WORD[f]).join(', ')}`));
  const unmet = NPCS.length - people.length;

  const box = modal(
    h('h2', null, 'What the valley remembers'),
    h('p', null, sum),
    h('h3', null, `Endings · ${found.length} of ${ENDINGS.length}`),
    h('ul', null, ...ENDINGS.map((e) => found.includes(e.id) ? h('li', null, h('b', null, e.title)) : h('li', { class: 'dim' }, e.secret ? 'An ending you have not found. It is well hidden.' : 'An ending you have not found.'))),
    people.length ? h('h3', null, 'People') : null,
    people.length ? h('ul', null, ...people) : null,
    unmet ? h('p', { class: 'dim' }, unmet === NPCS.length ? 'You have met no one yet.' : `${plural(unmet, 'person', 'people')} in the valley you have never met.`) : null,
    rs.length ? h('h3', null, 'Each time') : null,
    rs.length ? h('ul', null, ...[...rs].reverse().slice(0, 10).map((r) => h('li', null, runLine(r)))) : null,
    h('div', { class: 'choices' }, h('button', { onclick: back }, 'Back')),
  );
  box.querySelector('.box')?.classList.add('hist');
}
