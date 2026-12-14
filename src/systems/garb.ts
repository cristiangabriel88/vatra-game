// Clothes wear out. Hours outdoors wear what you have on, hard work wears it faster (gloves and coat on the woodpile,
// boots on the road), and wet or frozen cloth tears more easily. A worn garment keeps less of your heat (inv's
// clothingWarmth scales warmth with condition), so mending stays a real use of leather, cloth and wool all winter.
// Nothing wears out of existence: the worst a garment gets is rags that still keep a little heat.
import { isPluralName, ITEM } from '../content/items';
import { atCabin, feed } from '../engine/state';
import type { GameState, Slot } from '../engine/types';
import type { Activity } from './world';
import { exposed, wornStack } from './wet';

/** Condition lost every ten minutes outdoors in ordinary going, by where it is worn. */
const RATE: Partial<Record<Slot, number>> = { body: 0.02, feet: 0.028, hands: 0.018, head: 0.01 };
/** The floor: rags, not nothing. */
export const RAGS = 5;
const SLOTS: Slot[] = ['body', 'feet', 'hands', 'head'];

const lower = (name: string): string => name.replace(/^The /, 'the ').toLowerCase();

/** Every ten minutes of the clock (f = the fraction of ten minutes). */
export function tickClothes(s: GameState, f: number, act: Activity): void {
  if (act === 'sleep') return;
  const outside = exposed(s) || !atCabin(s);
  // indoors only real work wears what you have on, and only a little
  if (!outside && act !== 'work' && act !== 'heavy') return;
  for (const slot of SLOTS) {
    const st = wornStack(s, slot);
    const d = st && ITEM[st.id];
    if (!st || !d?.wear || st.c === undefined || !d.repair) continue;
    let r = RATE[slot] ?? 0;
    if (!outside) r *= 0.3;
    if (act === 'heavy') r *= slot === 'hands' ? 3 : slot === 'body' ? 1.8 : 1.2;
    else if (act === 'travel') r *= slot === 'feet' ? 1.6 : 1;
    if ((st.wet ?? 0) > 40) r *= 1.5;
    if (st.frozen) r *= 1.5;
    if (s.mode === 'forgiving') r *= 0.75;
    const before = st.c;
    st.c = Math.max(RAGS, st.c - r * f);
    // say so once as it wears thin, and once as it comes apart; mending above the mark lets it be said again
    const pl = isPluralName(d.name);
    if (before >= 50 && st.c < 50) feed(s, `Your ${lower(d.name)} ${pl ? 'are' : 'is'} wearing thin. ${pl ? 'They keep' : 'It keeps'} less of the cold out than ${pl ? 'they' : 'it'} did.`, 'q');
    else if (before >= 25 && st.c < 25) feed(s, `Your ${lower(d.name)} ${pl ? 'are' : 'is'} coming apart. Mend ${pl ? 'them' : 'it'} before the cold finds every hole.`, 'bad');
  }
}
