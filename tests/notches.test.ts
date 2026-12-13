// The doorframe tally: one notch a day, counted right, and the text never names the wrong number.
import { describe, expect, it } from 'vitest';
import { DAY, newGame } from '../src/engine/state';
import * as game from '../src/game';
import { add } from '../src/systems/inv';
import { choicesOf, choose } from '../src/systems/scenes';
import { advance } from '../src/systems/world';

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'];
const last = (s: ReturnType<typeof newGame>): string => s.feed[s.feed.length - 1]?.s ?? '';
const pick = (s: ReturnType<typeof newGame>, label: string): boolean => {
  s.scene = 'hub';
  const c = choicesOf(s, 'hub').find((x) => x.c.label === label);
  if (c) choose(s, 'hub', c.i);
  return !!c;
};

describe('notches on the doorframe', () => {
  it('one a day, counted right, and the cut names its own number', () => {
    const s = newGame(3, 'forgiving'); game.begin(s); s.flags['stoked'] = true; s.flags['saw_marks'] = true;
    s.features.push('time'); add(s, 'folding_knife', 1, { quiet: true });
    for (let d = 1; d <= 18; d++) {
      for (const k of ['food', 'water', 'warmth', 'health', 'mind', 'rest'] as const) s.stats[k] = 95;
      expect(pick(s, 'Cut a notch for the day')).toBe(true);
      expect(s.vars['notches']).toBe(d);
      // a number at the start of a sentence, or "N days of your own", is the count after this cut
      const m = /(?:^|\. )([A-Z][a-z]+)\.|([A-Z][a-z]+) days of your own/.exec(last(s));
      const said = (m?.[1] ?? m?.[2])?.toLowerCase();
      if (said && WORDS.includes(said)) expect(said).toBe(WORDS[d]);
      expect(pick(s, 'Cut a notch for the day')).toBe(false); // only once a day
      if (d >= 3) { pick(s, 'Count the notches'); expect(last(s)).toContain(`You count ${WORDS[d]} notches`); }
      s.scene = null; advance(s, DAY);
    }
  });
});
