// Keepers: what every hearth fire and every person with a `keeper` entry shares, built here once so the eight
// hearth-houses and the ten people stay alike. The content index calls `keeperContent` after loading the files.
//  - the talk topic "Ask her to keep one of the hearth fires", offered late (few topics left, some trust);
//  - the scene `keep.<id>`, where you name the hearth (the stubborn reach it through their own argument scene);
//  - in each hearth room: put a log on the fire, fill a clay pot with embers, speak with whoever keeps it;
//  - in each hearth room: leave food and wood for whoever keeps it (a kept, supplied fire draws nothing in the dark);
//  - at each hearth-house's first scene: speak with whoever keeps it.
import {
  all, any, bond, bondUp, canSupply, feedHearth, flag, give, has, hasTag, hdays, keepAt, keeps, not, note, npc, remember,
  since, spent, supply, take, takeTag, talk, talks,
} from '../engine/dsl';
import type { Choice, Cond, LocationDef, NpcDef, Scene } from '../engine/types';
import { HEARTH_AT, MAX_DAYS, RING } from './hearths';

/** Conversations before the question can come up, and the trust it needs. */
const MIN_TALKS = 4;
const MIN_BOND = 10;

/** The name used in a label: Lia keeps a hearth only once she has told you her real name. */
const callOf = (n: NpcDef): string => (n.id === 'lia' ? 'Lia' : n.short);

/** The hearths this person could go to now: their own, or any lit one nobody keeps. */
const targets = (n: NpcDef): typeof RING => (n.keeper?.own ? RING.filter((h) => h.loc === n.keeper!.own) : RING);
const free = (loc: string): Cond[] => [flag(HEARTH_AT[loc].flag), not(keeps(undefined, loc))];

function askTopic(n: NpcDef): Choice {
  const k = n.keeper!;
  const where = targets(n);
  const open: Cond = where.length === 1 ? all(...free(where[0].loc)) : any(...where.map((h) => all(...free(h.loc))));
  return {
    id: 'keep_ask',
    label: k.own ? `Ask ${k.pro} to keep the fire at ${HEARTH_AT[k.own].place}` : `Ask ${k.pro} to keep one of the hearth fires`,
    if: [
      not(keeps(n.id)), any(npc(n.id, 'met'), npc(n.id, 'home')), talks(n.id, '>=', MIN_TALKS), bond(n.id, '>=', MIN_BOND),
      spent(n.id, 1), open, ...(k.argue ? [since(`keep_shut:${n.id}`, '>=', 2)] : []), ...(k.if ?? []),
    ],
    goto: k.argue ?? `keep.${n.id}`,
  };
}

function pickScene(n: NpcDef): Scene {
  const k = n.keeper!;
  return {
    id: `keep.${n.id}`,
    text: k.ask,
    choices: [
      ...targets(n).map((h): Choice => ({
        id: `keep_${h.loc}`,
        label: `Ask ${k.pro} to keep the fire at ${h.place}`,
        if: free(h.loc),
        text: k.agree,
        fx: [...(k.fx ?? []), keepAt(n.id, h.loc), remember(n.id, `You asked ${k.pro} to keep the fire at ${h.place}.`)],
        goto: 'end',
      })),
      // always there: the question can be put off as often as you like
      { id: 'keep_not', label: 'Say you will think about it', if: [not(keeps(n.id))], repeat: true,
        text: 'You let it drop for now. The question can wait.', again: 'You let it drop again.' },
    ],
  };
}

/** What anyone can do at a burning hearth they do not keep themselves. */
function roomChoices(loc: string): Choice[] {
  const h = HEARTH_AT[loc];
  return [
    {
      id: 'hearth_feed', label: 'Put a log on the fire', if: [flag(h.flag), not(keeps(undefined, loc)), hdays(loc, '<', MAX_DAYS)],
      needs: [hasTag('log', 1)], hint: 'You have no log to put on it.', time: 10, repeat: true,
      text: 'You rake the coals together and lay a log across them. It catches slowly, then well. That is another day of fire.',
      again: 'Another log across the coals. Another day of fire.',
      fx: [takeTag('log', 1), feedHearth(loc)],
    },
    {
      id: 'hearth_embers', label: 'Fill the clay pot with embers', if: [flag(h.flag), not(has('ember_pot'))],
      needs: [has('clay_pot')], hint: 'You need an empty clay pot to carry embers in.', time: 15, repeat: true,
      text: 'Ash in the bottom, live coals from this fire, ash on top, and the lid on. The pot is warm in your hands. It will keep about a day.',
      again: 'Ash, live coals, ash, and the lid on. It will keep about a day.',
      fx: [take('clay_pot'), give('ember_pot')],
    },
  ];
}

/** Leave supplies for the person who keeps this hearth: a choice for each keeper who could be keeping it. */
function supplyChoices(loc: string, keepers: NpcDef[]): Choice[] {
  return keepers.filter((n) => !n.keeper!.own || n.keeper!.own === loc).map((n) => ({
    id: `hearth_supply_${n.id}`, label: `Leave food and wood for ${callOf(n)}`, if: [keeps(n.id, loc), since(`supplied:${n.id}`, '>=', 3)],
    needs: [canSupply()], hint: 'You need two logs and a good meal\'s worth of food to leave.', time: 10,
    text: `You stack two logs by the hearth and set the food on the shelf where ${callOf(n)} will find it. ${callOf(n)} looks at it a long while before saying thank you. A fire kept and fed like this is a fire held.`,
    fx: [supply(n.id), bondUp(n.id, 2), note('fires_seen'), remember(n.id, `You brought ${n.keeper!.pro} food and wood for the fire.`)],
  }));
}

/** Adds the keeper topics and room choices to the loaded content, and returns the new scenes to register. */
export function keeperContent(npcs: NpcDef[], locations: LocationDef[]): Scene[] {
  const out: Scene[] = [];
  const keepers = npcs.filter((n) => n.keeper);
  // people who go to someone else's hearth need a way to be spoken to there
  const away = keepers.filter((n) => !n.keeper!.own);
  const speak = (loc: string): Choice[] => away.map((n) => ({ label: `Speak with ${callOf(n)}`, if: [keeps(n.id, loc)], fx: [talk(n.id)] }));
  for (const n of keepers) {
    n.topics.push(askTopic(n));
    const sc = pickScene(n);
    (n.scenes ??= []).push(sc);
    out.push(sc);
  }
  for (const l of locations) {
    const h = HEARTH_AT[l.id];
    if (!h) continue;
    const room = l.scenes.find((x) => x.id === h.room);
    const start = l.scenes.find((x) => x.id === l.start);
    if (room) {
      // after the relighting choice, so the fire's own choices sit together
      const at = room.choices.findIndex((c) => c.fx?.some((e) => e.t === 'flag' && e.k === h.flag && e.v));
      room.choices.splice(at + 1, 0, ...roomChoices(l.id), ...supplyChoices(l.id, keepers));
      room.choices.unshift(...speak(l.id));
    }
    if (start && start !== room) start.choices.unshift(...speak(l.id));
  }
  return out;
}
