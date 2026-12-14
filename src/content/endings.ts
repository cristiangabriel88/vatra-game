import { any, flag, npc, residents, v } from '../engine/dsl';
import type { EndingDef } from '../engine/types';

const KEEP = { label: 'Go on keeping the fire', desc: 'The valley continues. Nothing is undone.' };
const STAY = { label: 'Stay in the valley', desc: 'Winter is still winter. You will still want a fire.' };
const ALONE = residents('==', 0);
const WALKED = flag('know_walked');

export const ENDINGS: EndingDef[] = [
  {
    id: 'last_train', title: 'The Last Train',
    text: [
      'The carriage is warm and smells of dust and oranges. Your ticket is taken by a hand you do not look at.',
      [
        { if: [residents('>=', 2)], t: 'Through the window the valley goes by, dark, with one lit window in it: your cabin. The people under that roof will keep the fire without you, or they will not. Then the tunnel.' },
        { if: [residents('==', 1)], t: 'Through the window the valley goes by, dark, with one lit window in it: your cabin. Whoever keeps the fire now keeps it alone. Then the tunnel.' },
        { t: 'Through the window the valley goes by, dark, with one small light in it that might be a cabin. Then the tunnel.' },
      ],
      [
        { if: [WALKED], t: 'You left this valley once before, on foot, with the others. This time you are sitting down, and you know where you got on.' },
        { t: 'You do not know the name of the station you are going to. But the ticket did, and you are beginning to.' },
      ],
    ],
  },
  {
    id: 'ninth_fire', title: 'The Ninth Fire', stay: KEEP,
    text: [
      [
        { if: [ALONE], t: 'Nine fires burning, eight on the ring and one in the middle, and the oldest custom in the valley kept again by one pair of hands.' },
        { t: 'Nine fires burning, eight on the ring and one in the middle, and the oldest custom in the valley kept again, by you and the people under your roof.' },
      ],
      [
        { if: [flag('turned_twice')], t: 'It is still out there. Twice it let you walk away from it. It is outside the ring now, and the ring is warm.' },
        { t: 'It is still out there. It always was. But it is outside the ring now, and the ring is warm.' },
      ],
      [
        { if: [WALKED], t: 'You walked into those trees once and came back. In spring, smoke will be seen from the ridge, and others who come back will find a fire lit for them.' },
        { t: 'In spring, smoke will be seen from the ridge, and people who had nowhere to go will come down toward it. You will need more chairs.' },
      ],
    ],
  },
  {
    id: 'the_walk', title: 'The Walk',
    text: [
      'You walk between the trees. You are not cold, and you are not afraid.',
      [
        { if: [flag('turned_twice')], t: 'After a while there are others walking beside you, unhurried, not speaking. Twice you turned back from them. This time you keep walking, and they seem glad.' },
        { t: 'After a while there are others walking beside you, unhurried, not speaking. They seem glad you came.' },
      ],
      [
        { if: [residents('>=', 1)], t: 'Behind you, in a clearing, a door stands open. Someone in the doorway starts to say your name, and stops. By morning, dead leaves have blown in across the floor.' },
        { t: 'Behind you, in a clearing, a door stands open on a dark room. By morning, dead leaves have blown in across the floor.' },
      ],
    ],
  },
  {
    id: 'silent_bell', title: 'The Silent Bell', stay: { label: 'Stay in the valley', desc: 'Nothing is listening now. Winter is still winter.' },
    text: [
      'You ring until your arm aches. Something below answers every stroke, and then at last it does not.',
      'Something that has been under the valley for longer than there has been a valley stops listening, and goes.',
      [
        { if: [any(npc('simion', 'met'), npc('simion', 'home'), npc('simion', 'keep'))], t: 'The masts fall over one by one. Birds come back before you have reached the gate. Down in the village Simion sits on the church step and listens to them.' },
        { t: 'The masts fall over one by one. Birds come back before you have reached the gate. You never find out what you let loose, or where it went.' },
      ],
    ],
  },
  {
    id: 'keepers_table', title: 'The Keeper\'s Table', stay: KEEP,
    text: [
      [
        { if: [WALKED], t: 'You found out what happened to you that night. It changed less than you expected. The forest stayed strange and the nights stayed long.' },
        { t: 'You never did solve it. The forest stayed strange and the nights stayed long.' },
      ],
      [
        { if: [v('hearths', '>=', 4)], t: 'But there were six of you, then eight, and a second house was roofed before the thaw. Out in the valley, {w:hearths} other fires were kept burning. Somebody planted beans.' },
        { t: 'But there were six of you, then eight, and a second house was roofed before the thaw. Somebody planted beans. Somebody was born.' },
      ],
      'A fire was kept. That, it turns out, was the whole of the old religion.',
    ],
  },
  {
    id: 'what_came_back', title: 'What Came Back', secret: true, stay: { label: 'Walk home to the cabin', desc: 'The valley continues.' },
    text: [
      'You stand where you stood before. This time you understand that you were not let go. You were sent back, like an echo, a little changed.',
      'It asks nothing. It only listens. You talk to it for a long time.',
      [
        { if: [residents('>=', 1)], t: 'When you walk out of the clearing the grass stands up behind you. At the cabin they have kept the fire high all day, waiting for you. It will not need feeding again. They feed it anyway.' },
        { t: 'When you walk out of the clearing the grass stands up behind you. In the cabin the fire is burning, though no one has fed it. It will not need feeding again.' },
      ],
    ],
  },
  {
    id: 'nothing_in_ash', title: 'Nothing in the Ash', secret: true, stay: STAY,
    text: [
      'The flame leaves the match and does not go out. It hangs in the still air, and then it is taken, gently, as you would take a cup from a child.',
      'In the morning there are nine cold fireplaces in the valley, and no need of them. Snow falls on ordinary trees.',
      'In your own grate you find a spoonful of pale ash, and under it, where no one could have put it, the silver box, closed, with a single match inside.',
    ],
  },
];

export const ENDING: Record<string, EndingDef> = Object.fromEntries(ENDINGS.map((e) => [e.id, e]));

export const DEATHS: Record<string, string> = {
  cold: 'The cold stopped hurting a while ago. That was the warning, and you missed it.',
  hunger: 'You sit down to rest for a moment. You are too weak from hunger to stand up again.',
  thirst: 'Your tongue is dry and swollen and you cannot swallow. You lie down and do not get up.',
  sickness: 'The fever climbs all night. By morning you no longer know where you are, and then nothing.',
  exhaustion: 'You lie down for a minute because you are so tired. You do not wake up.',
  taken: 'You open the door and walk out into the trees, and you do not feel the cold. Behind you the cabin stands dark, with no fire in it.',
  listened: 'It heard you breathe. Then nothing more was heard from the cabin, and the snow filled in the path to the door.',
  guest: 'You give it your hands, and then the rest. In the morning there are two figures by the cold hearth, and neither of them is warm.',
  ash: 'The grey hands draw you down into the cold grate. The ash closes over you, soft and dry, and the ninth fire stays out.',
};
