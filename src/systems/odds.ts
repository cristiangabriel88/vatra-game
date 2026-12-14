// The odds, hinted in the words: what your light reaches, what stands between you and the door, what you could fight
// with. Each line says something that really changes the outcome (defenceFactor at the cabin by night, the light you
// carry in the dark and underground), so reading it is learning the game.
import { ITEM } from '../content/items';
import { armedWith, lightPower } from '../engine/cond';
import { atCabin, phaseOf } from '../engine/state';
import type { GameState } from '../engine/types';
import { carriedLight } from './inv';
import { encounterOf, defenceFactor } from './scenes';

/** What stands between you and whatever is outside, and how well it will hold: said before you choose at night. */
export function houseOdds(s: GameState): string {
  const c = s.cabin, have: string[] = [], lack: string[] = [];
  if (c.barred) have.push('the door is barred');
  if (c.ashLine) have.push('the ash line is unbroken');
  if (c.windowLamp) have.push('the lamp burns in the window');
  if (c.window === 'open') lack.push('the window is an empty hole');
  if (c.parts.door < 40) lack.push('the door hangs loose');
  const f = defenceFactor(s);
  const verdict = f <= 0.5 ? 'Whatever it is will find the house hard to get into.'
    : f <= 0.75 ? 'The house will hold against most things.'
      : f < 1 ? 'The house might hold.'
        : 'Little here would keep anything out.';
  const list = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]);
  const said = [have.length ? list(have) : '', lack.length ? list(lack) : ''].filter(Boolean).join(', but ');
  const lead = said ? `${said[0].toUpperCase()}${said.slice(1)}.` : 'Only the latch stands between you and it.';
  return `${lead} ${verdict}`;
}

/** How far your light reaches, and so how much can come at you unseen: said when you set out or go in after dark. */
export function lightOdds(s: GameState): string {
  const p = lightPower(s);
  const id = carriedLight(s)?.id;
  const name = id ? ITEM[id].name.toLowerCase() : '';
  if (p <= 0) return 'You carry no light. The dark begins a step from your face, and anything in it will see you before you see it.';
  if (p === 1) return `Your ${name} shows you three steps of ground, no more.`;
  if (id === 'torch') return 'Your torch lights the trees a good way ahead, and shows you to anything watching.';
  if (p === 2) return `Your ${name} throws its light a good way ahead.`;
  return `The ${name} lights the ground well ahead of you. Little can come at you unseen.`;
}

/** Dark enough that the light you carry matters. */
export const needLight = (s: GameState): boolean =>
  ['dusk', 'evening', 'night'].includes(phaseOf(s)) || (s.where.at === 'loc' && ['tunnel', 'mine'].includes(s.where.loc));

/** The hover on a risky choice: the one thing that most tilts it here. */
export function riskTip(s: GameState, sceneId: string): string {
  const e = encounterOf(sceneId);
  if (e?.trig === 'night' && atCabin(s)) return houseOdds(s);
  if (!atCabin(s) && needLight(s)) return lightOdds(s);
  if (s.stats.health < 35) return 'You are in no state for anything hard.';
  if (armedWith(s) >= 2) return 'You have something to fight with in reach.';
  if (armedWith(s) <= 0 && !atCabin(s)) return 'You have nothing to fight with.';
  return '';
}
