// The author's statistics (stats.html): asks for the passphrase, gets the playthroughs, and shows what they came to.
// Every value here comes from strangers' browsers, so it is only ever put on the page as text.
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/bona-nova/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-ext-400.css';
import '@fontsource/bona-nova/latin-ext-400-italic.css';
import './page.css';
import type { Play } from '../stats-shape';

type Run = Play & { seen: number };
type Row = [name: string, n: number, note?: string];
const DAY = 864e5;
const KEY = 'vatra:stats-key', MINE = 'vatra:mine';
const STEPS: [string, string][] = [['fire', 'Fed the fire'], ['day2', 'Reached the second day'], ['out', 'Reached another place'], ['met', 'Met someone'], ['home', 'Someone moved in'], ['book', 'Read the record book'], ['hearth1', 'Relit a hearth'], ['hearth4', 'Four hearths at once'], ['hearth8', 'All eight hearths'], ['ending', 'Reached an ending']];
const FATES: Record<string, string> = { kept: 'kept a fire', lived: 'lived with you', met: 'met', left: 'left', died: 'died' };
const NEEDS: ['warmth' | 'food' | 'water' | 'rest' | 'mind' | 'health', string][] = [['warmth', 'Cold'], ['food', 'Hungry'], ['water', 'Thirsty'], ['rest', 'Exhausted'], ['mind', 'Low in mind'], ['health', 'Badly hurt or ill']];

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
function el(tag: string, cls = '', ...kids: (Node | string | null)[]): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k !== null) e.append(k);
  return e;
}
const words = (id: string): string => { const s = id.replace(/[_.:]+/g, ' ').trim(); return s ? s[0].toUpperCase() + s.slice(1) : 'Not known'; };
const place = (at: string): string => (at.startsWith('to:') ? `On the way to the ${words(at.slice(3)).toLowerCase()}` : at === 'cabin' ? 'The cabin' : words(at));
const time = (m: number): string => (m < 60 ? `${Math.round(m)} min` : m < 6000 ? `${(m / 60).toFixed(1)} h` : `${Math.round(m / 60)} h`);
const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b), i = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
const pct = (n: number, of: number): string => `${of ? Math.round((100 * n) / of) : 0}%`;
const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
const tally = (xs: string[]): Row[] => { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
const date = (t: number): string => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
const most = (xs: number[]): number => xs.reduce((a, b) => Math.max(a, b), 0);

function hover(e: HTMLElement, text: string): void {
  const tip = $('tip');
  e.addEventListener('pointermove', (v) => {
    tip.textContent = text; tip.style.display = 'block';
    tip.style.left = `${Math.max(8, Math.min(v.clientX + 12, innerWidth - tip.offsetWidth - 8))}px`;
    tip.style.top = `${Math.max(8, v.clientY - tip.offsetHeight - 10)}px`;
  });
  e.addEventListener('pointerleave', () => { tip.style.display = 'none'; });
}
const part = (title: string, sub: string, ...kids: HTMLElement[]): HTMLElement => el('section', '', el('h2', '', title), el('p', 'quiet', sub), ...kids);

/** One line each: the name, the count and its share of `of`, over a gauge measured against the whole. */
function bars(rows: Row[], of: number, show = 10): HTMLElement {
  if (!of || !rows.length) return el('p', 'quiet', 'Nothing yet.');
  const box = el('div');
  for (const [name, n, note] of rows.slice(0, show)) {
    const lit = el('b'); lit.style.width = `${(100 * n) / of}%`;
    const row = el('div', n ? 'bar' : 'bar none', el('div', '', el('span', 'n', name), el('span', 'v', String(n)), el('span', 'p', pct(n, of))), el('i', '', n ? lit : null));
    hover(row, `${name}: ${n} of ${of}${note ? `. ${note}` : ''}`);
    box.append(row);
  }
  if (rows.length > show) box.append(el('p', 'quiet', `and ${rows.length - show} more`));
  return box;
}

const BUCKETS = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Days 6 to 10', 'Days 11 to 20', 'Days 21 to 40', 'After day 40'];
function byDay(days: number[]): Row[] {
  const n = BUCKETS.map(() => 0);
  for (const d of days) n[d <= 5 ? Math.max(1, d) - 1 : d <= 10 ? 5 : d <= 20 ? 6 : d <= 40 ? 7 : 8]++;
  return BUCKETS.map((b, i) => [b, n[i]]);
}

function daily(runs: Run[], from: number): HTMLElement {
  const midnight = (t: number): Date => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
  const n = new Map<string, number>();
  for (const r of runs) { const k = midnight(r.began).toDateString(); n.set(k, (n.get(k) ?? 0) + 1); }
  const d = midnight(from), end = midnight(Date.now());
  const weekly = +end - +d > 100 * DAY;
  const list: [number, number][] = [];
  while (d <= end) {
    const start = +d; let c = 0;
    for (let i = 0; i < (weekly ? 7 : 1); i++) { c += n.get(d.toDateString()) ?? 0; d.setDate(d.getDate() + 1); }
    list.push([start, c]);
  }
  const top = Math.max(1, most(list.map((x) => x[1]))), box = el('div', 'days');
  for (const [t, c] of list) {
    const b = el('span'); b.style.height = `${(100 * c) / top}%`;
    const col = el('div', '', c ? b : null); hover(col, `${weekly ? 'The week of ' : ''}${date(t)}: ${c}`);
    box.append(col);
  }
  return part(weekly ? 'Begun each week' : 'Begun each day', `At most ${top} in a ${weekly ? 'week' : 'day'}`, box, el('div', 'ends quiet', el('span', '', date(list[0][0])), el('span', '', 'today')));
}

// ---- the choices above the numbers
const pick = { range: '30', mode: '', who: '' };
const FILTERS: [keyof typeof pick, string, [string, string][]][] = [
  ['range', 'Begun in', [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['0', 'all time']]],
  ['mode', 'Mode', [['', 'all modes'], ['forgiving', 'forgiving'], ['hard', 'hard'], ['permadeath', 'one life']]],
  ['who', 'Players', [['', 'everyone'], ['new', 'new'], ['again', 'returning']]],
];
function drawFilters(): void {
  $('filters').replaceChildren(...FILTERS.map(([k, name, opts]) => {
    const g = el('div', 'chips', ...opts.map(([v, label]) => {
      const b = el('button', '', label);
      b.setAttribute('type', 'button'); b.setAttribute('aria-pressed', String(pick[k] === v));
      b.addEventListener('click', () => { pick[k] = v; drawFilters(); if (k === 'range') void load(); else draw(); });
      return b;
    }));
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', name);
    return g;
  }));
}

let all: Run[] = [], left = 0, total = 0;
function draw(): void {
  const since = +pick.range ? Date.now() - +pick.range * DAY : 0;
  const runs = all.filter((r) => r.began >= since && (!pick.mode || r.mode === pick.mode) && (!pick.who || r.again === (pick.who === 'again')));
  const N = runs.length, body = $('body');
  if (!N) {
    const p = part('No one yet', total ? 'No playthrough fits these choices. Try a longer time.' : 'Playthroughs appear here a minute or so after someone begins or continues a game.');
    p.style.marginTop = '2.6rem'; body.replaceChildren(p); return;
  }
  const fresh = runs.filter((r) => !r.again).length, mins = runs.map((r) => r.mins);
  // someone has stopped when nothing has come from the playthrough for two days and it is not finished
  const stopped = runs.filter((r) => Date.now() - r.seen > 2 * DAY && !r.endings.length && !r.over);
  const S = stopped.length, same = `The same ${S}: `;
  const causes = runs.flatMap((r) => r.causes);
  const people = new Map<string, Map<string, number>>();
  for (const r of runs) for (const [id, f] of Object.entries(r.fates)) { const m = people.get(id) ?? new Map<string, number>(); m.set(f, (m.get(f) ?? 0) + 1); people.set(id, m); }
  const peopleRows = [...people].map(([id, m]): Row => [words(id), sum([...m.values()]), [...m].map(([f, n]) => `${FATES[f] ?? f} ${n}`).join(', ')]).sort((a, b) => b[1] - a[1]);
  const total1 = (v: string, name: string, note: string): HTMLElement => el('div', '', el('b', '', v), el('span', '', name), el('p', 'quiet', note));

  const tb = el('tbody');
  for (const r of [...runs].sort((a, b) => b.seen - a.seen).slice(0, 40)) {
    const cells = [new Date(r.seen).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), (r.again ? 'returning' : 'new') + (r.touch ? ', touch' : ''), r.mode === 'permadeath' ? 'one life' : r.mode, time(r.mins), r.sits, r.day, r.deaths, r.hearths, place(r.stop.at), r.endings.map(words).join(', ') || (r.over ? 'Died' : '')];
    tb.append(el('tr', '', ...cells.map((c) => el('td', '', String(c)))));
  }
  const head = el('tr', '', ...['Last played', 'Player', 'Mode', 'Played', 'Sittings', 'Day', 'Deaths', 'Hearths', 'Is at', 'Ending'].map((t) => el('th', '', t)));

  body.replaceChildren(
    el('div', 'sums',
      total1(String(N), N === 1 ? 'playthrough' : 'playthroughs', `${runs.filter((r) => Date.now() - r.seen < DAY).length} played in the last day`),
      total1(String(fresh), fresh === 1 ? 'new player' : 'new players', `${N - fresh} begun by someone returning`),
      total1(time(median(mins)), 'typical time played', `${time(sum(mins))} in all, the longest ${time(most(mins))}`),
      total1(String(Math.round(median(runs.map((r) => r.day)))), 'typical day reached', `the furthest, day ${most(runs.map((r) => r.day))}`),
      total1(pct(runs.filter((r) => r.sits > 1).length, N), 'came back to it', 'played in more than one sitting'),
      total1(pct(runs.filter((r) => r.endings.length).length, N), 'reached an ending', `${count(sum(runs.map((r) => r.deaths)), 'death')} in all`)),
    daily(runs, since || runs.reduce((a, r) => Math.min(a, r.began), Date.now())),
    el('div', 'grid',
      part('How far into the story', `Of ${count(N, 'playthrough')}, how many got to each step`, bars(STEPS.map(([k, name]) => [name, runs.filter((r) => r.steps.includes(k)).length]), N)),
      part('The furthest day', 'How long they kept going', bars(byDay(runs.map((r) => r.day)), N)),
      part('The day they stopped', `${count(S, 'unfinished playthrough')}, with nothing new for two days`, bars(byDay(stopped.map((r) => r.stop.day)), S)),
      part('How they were when they stopped', `${same}a need below a quarter`, bars(NEEDS.map(([k, name]): Row => [name, stopped.filter((r) => r.stop[k] < 25).length]).sort((a, b) => b[1] - a[1]), S)),
      part('Where they stopped', `${same}the last place they were in`, bars(tally(stopped.map((r) => place(r.stop.at))), S)),
      part('What was happening', `${same}the scene left open`, bars(tally(stopped.filter((r) => r.stop.scene && r.stop.scene !== 'hub').map((r) => words(r.stop.scene))), S)),
      part('What killed them', `Of ${count(causes.length, 'death')} with a known cause`, bars(tally(causes.map(words)), causes.length)),
      part('Endings', 'How many reached each one', bars(tally(runs.flatMap((r) => r.endings.map(words))), N)),
      part('People met', 'Point at a name to see what became of them', bars(peopleRows, N, 20)),
      part('Places reached', 'How many got there at least once', bars(tally(runs.flatMap((r) => r.places.map(words))), N, 20)),
      part('The way they chose to wake', 'The mode of each playthrough', bars(tally(runs.map((r) => (r.mode === 'permadeath' ? 'One life' : words(r.mode)))), N)),
      part('How they play', 'Screen and sound', bars([['On a touch screen', runs.filter((r) => r.touch).length], ['With the sound on', runs.filter((r) => r.sound).length]], N))),
    part('The latest', N > 40 ? `The last 40 of ${N}` : `All ${N}`, el('div', 'scroll', el('table', '', el('thead', '', head), tb))),
  );
  if (left) body.append(el('p', 'quiet', `${left} older playthroughs are not shown: there are too many to load at once.`));
}

// ---- the passphrase
const ask = (msg = ''): void => { $('page').hidden = true; $('login').hidden = false; $('msg').textContent = msg; $('key').focus(); };
async function load(): Promise<void> {
  const key = localStorage.getItem(KEY);
  if (!key) { ask(); return; }
  const from = +pick.range ? new Date(Date.now() - +pick.range * DAY).toISOString().slice(0, 7) : '';
  try {
    const res = await fetch(`/api/stats?from=${from}`, { headers: { 'x-stats-key': encodeURIComponent(key) } });
    const data = await res.json().catch(() => ({})) as { runs?: Run[]; left?: number; total?: number; error?: string };
    if (res.status === 401) localStorage.removeItem(KEY);
    if (!res.ok || !data.runs) {
      ask(data.error ?? (res.status === 404 ? 'The part of the site that keeps the statistics was not uploaded.' : res.status === 429 ? 'Too many tries. Wait a minute.' : `The server answered ${res.status}. Try again.`));
      return;
    }
    all = data.runs; left = data.left ?? 0; total = data.total ?? 0;
    $('login').hidden = true; $('page').hidden = false;
    draw();
  } catch { ask('The statistics could not be reached. Try again.'); }
}
$('login').addEventListener('submit', (e) => { e.preventDefault(); const k = $<HTMLInputElement>('key'); localStorage.setItem(KEY, k.value); k.value = ''; void load(); });
const mine = $<HTMLInputElement>('mine');
mine.checked = localStorage.getItem(MINE) === '1';
mine.addEventListener('change', () => { if (mine.checked) localStorage.setItem(MINE, '1'); else localStorage.removeItem(MINE); });
$('out').addEventListener('click', () => { localStorage.removeItem(KEY); ask(); });
drawFilters();
void load();
