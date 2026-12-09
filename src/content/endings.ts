import type { EndingDef } from '../engine/types';

export const ENDINGS: EndingDef[] = [
  {
    id: 'last_train', title: 'The Last Train',
    text: [
      'The carriage is warm and smells of dust and oranges. Your ticket is taken by a hand you do not look at.',
      'Through the window the valley goes by, dark, with one small light in it that might be a cabin. Then the tunnel.',
      'You do not know the name of the station you are going to. But the ticket did, and you are beginning to.',
    ],
  },
  {
    id: 'ninth_fire', title: 'The Ninth Fire',
    text: [
      'Nine fires in a ring, and the oldest custom in the valley kept again by one pair of hands.',
      'It is still out there. It always was. But it is outside the ring now, and the ring is warm.',
      'In spring, smoke will be seen from the ridge, and people who had nowhere to go will come down toward it. You will need more chairs.',
    ],
  },
  {
    id: 'the_walk', title: 'The Walk',
    text: [
      'The trees open and close. You are not cold. You are not anything in particular.',
      'After a while there are others walking beside you, unhurried, not speaking. They seem glad you came.',
      'Behind you, in a clearing, a door stands open on a dark room. By morning the snow has made the porch the same as everywhere else.',
    ],
  },
  {
    id: 'silent_bell', title: 'The Silent Bell',
    text: [
      'You ring until your arm is lead, and the thing below answers every stroke, and then at last it does not.',
      'Something that has been leaning against the whole valley, for longer than there has been a valley, stands up and goes.',
      'The masts fall over one by one. Birds come back before you have reached the gate. You never find out what you let loose, or where it went.',
    ],
  },
  {
    id: 'keepers_table', title: 'The Keeper\'s Table',
    text: [
      'You never did solve it. The forest stayed strange and the nights stayed long.',
      'But there were six of you, then eight, and a second house was roofed before the thaw. Somebody planted beans. Somebody was born.',
      'A fire was kept. That, it turns out, was the whole of the old religion.',
    ],
  },
  {
    id: 'what_came_back', title: 'What Came Back', secret: true,
    text: [
      'You stand where you stood before. This time you understand that you were not released. You were sent back, the way a word is sent back by an echo: a little changed.',
      'It asks nothing. It only listens, and you find you have a great deal to say.',
      'When you walk out of the clearing the grass stands up behind you. In the cabin the fire is burning, though no one has fed it. It will not need feeding again.',
    ],
  },
  {
    id: 'nothing_in_ash', title: 'Nothing in the Ash', secret: true,
    text: [
      'The flame leaves the match and does not go out. It hangs in the still air, and then it is taken, gently, as you would take a cup from a child.',
      'In the morning there are nine cold fireplaces in the valley, and no need of them. Snow falls on ordinary trees.',
      'In your own grate you find a spoonful of pale ash, and under it, where no one could have put it, the silver box, closed, with a single match inside.',
    ],
  },
];

export const ENDING: Record<string, EndingDef> = Object.fromEntries(ENDINGS.map((e) => [e.id, e]));

export const DEATHS: Record<string, string> = {
  cold: 'The cold stopped hurting a while ago. That was the warning, and you did not hear it.',
  hunger: 'You sit down to rest for a moment. There is nothing left in you to stand back up with.',
  thirst: 'Your tongue is a stone. The stream was forty paces from the door.',
  sickness: 'The fever takes the room apart plank by plank until there is nothing to lie on.',
  exhaustion: 'You have been tired for so long that stopping feels like kindness.',
};
