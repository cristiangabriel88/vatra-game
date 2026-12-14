// At dusk, once a day: either one question from the journal you still cannot answer, or one thing in the sky as the
// light goes. A small hook at the hour the day turns toward night, so the evening starts with something to think about.
import { RING } from '../content/hearths';
import { JLINKS, JOURNAL } from '../content/index';
import { atCabin, chance, dayOf, deepWinter, feed, rint } from '../engine/state';
import type { GameState } from '../engine/types';
import { attention } from './listener';

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const ASK = [
  (t: string): string => `The light goes out of the sky, and your thoughts go back to the place they go most evenings: *${t}*.`,
  (t: string): string => `As the dusk comes down you catch yourself turning one thing over again: *${t}*.`,
  (t: string): string => `Dusk, the hour for questions with no answer yet. This evening's is *${t}*.`,
];

/** Questions in the journal that nothing you have joined yet answers, oldest first. */
export function openQuestions(s: GameState): string[] {
  const joined = new Set(s.links.flatMap((k) => k.split('+')));
  return s.journal.filter((j) => JOURNAL[j.id]?.tab === 'question' && !j.unsure && !joined.has(j.id)).map((j) => j.id)
    // a question that could be joined to something is worth more thought than one nothing will answer
    .sort((a, b) => Number(JLINKS.some((l) => l.a === b || l.b === b)) - Number(JLINKS.some((l) => l.a === a || l.b === a)));
}

/** One thing in the sky as the light goes: the smoke of the ring, the birds, or the weather itself. */
function skyLine(s: GameState): string {
  const w = s.weather;
  const seeSky = ['clear', 'frost', 'mild', 'still', 'overcast', 'wind'].includes(w);
  const lit = RING.filter((h) => s.flags[h.flag]).length;
  if (atCabin(s) && s.flags['know_hearth_houses'] && lit > 0 && seeSky && chance(s, 0.5))
    return lit === 1 ? 'From the doorstep you can see one thin thread of smoke standing up from the ring before the dusk takes it. One fire of yours, out there.'
      : `From the doorstep you count ${NUM[lit]} thin threads of smoke standing up from the ring before the dusk takes them.`;
  if (attention(s) >= 1 && chance(s, 0.4)) return 'The rooks come over toward the ridge in the dusk, very low, and not one of them calls.';
  if (deepWinter(s) && (w === 'clear' || w === 'frost')) return 'The sun goes down red behind the ridge, and the cold comes down at once, like a lid.';
  switch (w) {
    case 'clear': case 'frost': return 'The sky over the ridge goes green, then iron grey. The first star comes out where it always does.';
    case 'overcast': case 'fog': case 'mist': return 'Under the cloud the dusk comes early. The trees at the edge of the clearing go first.';
    case 'drizzle': case 'rain': case 'downpour': case 'storm': return 'The rain goes on into the dark. The light simply drains out of it.';
    case 'wind': case 'gale': return 'The wind gets up with the dark, as it does here, and the firs begin to roar.';
    case 'snow': case 'blizzard': return 'The snow goes blue, then grey, and then there is only the sound of it falling.';
    case 'still': return 'Dusk, and nothing moves. Not a bird, not a branch. Your own breath is the loudest thing for a mile.';
    default: return 'The air stays soft as the light goes. For a while it could almost be spring.';
  }
}

/** Once a day as dusk begins (world.ts calls it at 17:00), awake and somewhere you can see the sky. */
export function duskHook(s: GameState): void {
  if (s.vars['dusk_day'] === dayOf(s) || !s.flags['stoked'] || s.vars['rest_rate'] !== undefined) return;
  if (atCabin(s) && s.cabin.window === 'boarded' && !s.flags['outdoors']) return; // no sky through boards
  s.vars['dusk_day'] = dayOf(s);
  const qs = openQuestions(s);
  if (qs.length && chance(s, 0.5)) {
    // round the open questions in turn, so the same one does not come back evening after evening
    const n = (s.vars['dusk_q'] ?? 0) % qs.length;
    s.vars['dusk_q'] = n + 1;
    feed(s, ASK[rint(s, 0, ASK.length - 1)](JOURNAL[qs[n]].title), 'q');
    return;
  }
  feed(s, skyLine(s), 'q');
}
