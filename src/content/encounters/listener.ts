// What listens: the nights that answer a kept fire and a relit hearth (systems/listener.ts), and the voice that borrows
// the name of the last person you helped. Night encounters: every one reads true whether it woke you or found you up.
import type { Cond, Encounter, JournalEntry } from '../../engine/types';
import {
  all, any, day, dmg, fireAdd, flag, hurt, noflag, not, note, npc, set, sleepOn, snd, st, tense, unset, up, v, woke, awake,
} from '../../engine/dsl';

/** The people whose voice can be borrowed, in a fixed order: var `last_helped` is the index here, plus one. */
export const HELPED = ['petra', 'simion', 'radu', 'tudora', 'bogdan', 'lia', 'anca', 'costin', 'dorin', 'ilinca', 'vasile'];

const attention = (op: '>=' | '<', n: number): Cond => ({ t: 'attention', op, v: n });
const helped = (id: string): Cond => v('last_helped', '==', HELPED.indexOf(id) + 1);
/** Their voice can be borrowed only while they are not under your roof: then it is the other voice, the one in the yard. */
const away = (id: string): Cond => all(helped(id), not(npc(id, 'home')), not(npc(id, 'guest')));

/** What each borrowed voice says at the door. Who they are, and something they would say. */
const ASKS: [string, Cond[], string][] = [
  ['petra', [], 'Petra\'s voice: "It\'s Petra. I have brought the roll. Open the door, it is cold for an old woman."'],
  ['simion', [], 'Father Simion\'s voice: "It\'s Simion, child. Open. I have walked a long way from the church."'],
  ['radu', [], 'Radu\'s voice, exact as ever: "Timiș, signalman. It is past the hour. Open, please."'],
  ['tudora', [], 'Tudora\'s voice: "It\'s Tudora. I left the boy asleep. Open, quickly."'],
  ['bogdan', [], 'Bogdan\'s voice, low: "Bogdan. Open the door."'],
  ['lia', [flag('lia_named')], 'Lia\'s voice: "It\'s Lia. I came down from the station. Let me in."'],
  ['lia', [], 'The voice of the woman from the station: "It\'s Maria. I came down from the station. Let me in."'],
  ['anca', [], 'Anca\'s voice: "It\'s Anca. I have brought you a plate. Open, it is getting cold."'],
  ['costin', [], 'Costin\'s voice: "It\'s Costin. The lorry\'s stuck. Let me in, will you?"'],
  ['dorin', [], 'Dorin\'s voice: "Dorin. Open up. There is something out here."'],
  ['ilinca', [], 'Ilinca\'s voice: "It\'s Ilinca. Someone is hurt. Open the door."'],
  ['vasile', [], 'Vasile\'s voice: "Vasile. A customer at night is still a customer. Open."'],
];

export const encounters: Encounter[] = [
  // ============================================================ THE NIGHT AFTER A RELIGHTING
  {
    id: 'night.relit_answer', title: 'Round the House', trig: 'night', cat: 'chain', visit: 'door',
    beats: ['suspense', 'danger'], w: 40, cd: 1,
    when: [flag('relit_night')],
    onEnter: [unset('relit_night'), snd('steps'), tense(12)],
    text: [
      { if: [woke()], t: 'You wake to footsteps going round the house, slow and sunwise, the way the ring runs. At each corner they stop. You relit a fire of the ring, and something has come to see whose it was.' },
      { t: 'Footsteps go round the house, slow and sunwise, the way the ring runs. At each corner they stop. You relit a fire of the ring, and something has come to see whose it was.' },
    ],
    door: 'Through the spy-hole: nothing at the door. The steps are at the corner of the house, going on round.',
    choices: [
      {
        label: 'Build up the fire and sit with your back to it', risk: 'uncertain', time: 30,
        outcomes: [
          { w: 5, mods: [{ if: [flag('door_barred')], mul: 1.5 }],
            text: 'Three times round, and at the door it stops. Then it goes back the way it came, toward the fire you lit, and the night lets go of the house.',
            fx: [fireAdd(6), st('mind', -4), st('rest', -6), tense(-4)] },
          { w: 2,
            text: 'Round once more, and at the window it stops. There is a small sharp sound. In the morning there is a crack across the pane where it stood.',
            fx: [fireAdd(6), dmg('windows', -6), st('mind', -6), st('rest', -6)] },
        ],
      },
      {
        label: 'Keep still in the dark and let it pass', risk: 'risky',
        outcomes: [
          { w: 4,
            text: 'You do not move. The steps stop, start, stop, and then go off among the trees, toward the fire you lit.',
            fx: [st('mind', -3), st('rest', -4)] },
          { w: 3, mods: [{ if: [up('door_bar')], mul: 0.5 }],
            text: 'It finds the door by the warmth that comes under it. The latch lifts and drops, lifts and drops, until the window goes grey.',
            fx: [dmg('door', -5), st('mind', -9), st('rest', -10), tense(6)] },
        ],
      },
      { label: 'Lie down again', if: [woke()], text: 'You lie with your eyes open until the steps have gone. Sleep comes back late and thin.', fx: [st('mind', -5), st('rest', -6), sleepOn(0.6)] },
    ],
  },

  // ============================================================ THE BORROWED NAME
  {
    id: 'night.borrowed_name', title: 'A Name at the Door', trig: 'night', cat: 'chain', visit: 'door',
    beats: ['suspense', 'danger'], w: 4, cd: 8,
    when: [day('>=', 8), attention('>=', 1), any(...HELPED.map(away)), noflag('bell_rung_dusk')],
    onEnter: [snd('knock'), tense(10)],
    text: [
      ...ASKS.flatMap(([id, cs, line]) => [
        { if: [woke(), away(id), ...cs], t: `You wake to a knock, and to ${line}` },
        { if: [away(id), ...cs], t: `A knock, and then ${line}` },
      ]),
    ],
    door: 'Through the spy-hole: the step, dark and empty. The voice goes on, close to the boards, at the height of a face.',
    choices: [
      {
        label: 'Open the door', risk: 'risky',
        outcomes: [
          { w: 3,
            text: 'Nobody is on the step. The cold comes in at the height of a face and goes past you into the room. Behind you, in the voice you know, your own name is said once.',
            fx: [hurt('marked'), st('mind', -10), fireAdd(-8), tense(10), note('listener_name')] },
          { w: 2,
            text: 'Nobody is on the step, and nothing has walked to it. The voice does not come again. You stand there a long time with the door open, getting cold.',
            fx: [st('mind', -5), st('warmth', -6), note('listener_name')] },
        ],
      },
      {
        label: 'Ask something only they would know', risk: 'uncertain',
        outcomes: [
          { w: 4,
            text: 'You ask. A pause. Then the voice gives you back your own question, word for word, in the voice you know. It has their voice and the shape of their words. It does not have anything they know.',
            fx: [st('mind', -6), tense(6), note('listener_name')] },
          { w: 2,
            text: 'You ask. The voice asks it back, and goes on asking it, quieter and quieter, until the window goes grey.',
            fx: [st('mind', -7), st('rest', -8), note('listener_name')] },
        ],
      },
      {
        label: 'Keep the door shut and say nothing', risk: 'safe',
        text: [
          { if: [woke()], t: 'It asks four more times, each time alike, with the same small catch on the name. Then it says your name, once, and stops. You lie awake a long while after.' },
          { t: 'It asks four more times, each time alike, with the same small catch on the name. Then it says your name, once, and stops.' },
        ],
        fx: [st('mind', -4), st('rest', -5), set('door_barred'), note('listener_name'), sleepOn(0.7)],
      },
    ],
  },

  // ============================================================ A QUIET NIGHT, NOTICED
  {
    id: 'night.watched', title: 'Watched', trig: 'night', cat: 'wild', visit: 'yard',
    beats: ['unease', 'suspense'], w: 3, cd: 5,
    when: [attention('>=', 1.5), noflag('bell_rung_dusk')],
    text: [
      { if: [woke()], t: 'You wake with the sure feeling of being looked at. Out past the edge of the firelight, between two trees, something stands as still as a post, and the light from your window lies at its feet.' },
      { t: 'Out past the edge of the firelight, between two trees, something stands as still as a post. The light from your window lies at its feet. It has been there a while.' },
    ],
    choices: [
      { label: 'Look back at it', risk: 'uncertain', outcomes: [
        { w: 4, text: 'You look at it, and it looks at the fire behind you. When you blink it is further back among the trees. When you blink again it is gone.', fx: [st('mind', -5), tense(4)] },
        { w: 1, text: 'You look at it for a long time. It does not look away first. In the end you do, and the cold has got into the room while you stood there.', fx: [st('mind', -8), st('warmth', -5), tense(6)] },
      ] },
      { label: 'Turn your back to the window', if: [awake()], time: 20, text: 'You sit with your back to it and feed the fire. You do not look again. Some time later the feeling of being watched lets go.', fx: [st('mind', -3), fireAdd(4)] },
      { label: 'Pull the blanket over your head', if: [woke()], text: 'Like a child. It works, more or less, the way it did then. Sleep comes back eventually.', fx: [st('mind', -3), st('rest', -4), sleepOn(0.8)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'listener_name', tab: 'question', title: 'A name I gave away', text: 'A voice at night used the name of someone I had helped. It had their voice and the shape of their words. It did not know a single thing they know.' },
  { id: 'fires_seen', tab: 'fact', title: 'Fires are seen', text: 'A fire kept day after day, and every hearth of the ring relit, is seen from far off, and not only by people. The night after a relighting is the worst. A fire someone keeps, and that I keep supplied, stops drawing it.' },
  { id: 'deep_winter', tab: 'fact', title: 'The deep winter', text: 'From about the thirtieth day the blizzards come one after another and the hard frosts with them. After a blizzard the long ways close under drifts for a day or two, and while fresh snow falls there is little to find under it. It lasts ten days or so.' },
];
