// What the state of the house brings on: the drip on the bed at night, a blizzard through an empty window, mice and
// what follows them, a chimney fire, a rotten log giving way, a carpenter who judges the place, the thaw on the roof.
// Each of these comes only from neglect; a house kept sound never sees most of them.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  any, bedAside, catchAt, day, dmg, fire, fireAdd, flag, give, has, hasTag, hurt, leaking, mark, mendWorst, mice, noflag, not,
  note, part, pests, phase, rank, season, set, setWindow, sleepOn, snd, soot, sootTo, st, stamp, stopLeaks, take, takeTag, tense, unset,
  up, win, woke, wx,
} from '../../engine/dsl';
import type { Choice } from '../../engine/types';

const WET = wx('drizzle', 'rain', 'downpour', 'storm');

/** Feeding the stray: in a sound house it stays; in a poor one it eats, hunts a night and goes. */
/** Two forms of the same choice: a sound house keeps the cat, a poor one only feeds it. */
const feedCat = (tag: string, label: string): Choice[] => {
  const has = tag === 'fish' ? [hasTag('fish'), not(hasTag('meat'))] : [hasTag('meat')];
  return [
    { label, if: [...has, rank('>=', 2)], time: 10,
      text: 'It eats with its eyes on you, then makes a slow tour of the room, the walls, the shelves, the warm stones. It lies down by the fire. By evening there is a dead mouse by the door. It is staying.',
      fx: [takeTag(tag), set('cat'), mice(-10), st('mind', 5), note('house_cat')] },
    { label, if: [...has, rank('<', 2)], time: 10,
      text: 'It eats, catches two mice before dark and sleeps by the fire. In the morning it looks at the drip, the draught, the rags, and goes out of the door and does not come back. A cat knows a poor house.',
      fx: [takeTag(tag), mice(-8), st('mind', 2)] },
  ];
};

export const journal: JournalEntry[] = [
  { id: 'house_cat', tab: 'object', title: 'The cat', text: 'A grey cat with a torn ear came for the mice and stayed for the fire. It sleeps on the warm stones and does not answer to any name I give it.' },
  { id: 'house_carpenter', tab: 'person', title: 'The carpenter', text: 'A carpenter passing through looked my house over the way they do, and worked a day on it for a meal. He said a house tells you who lives in it.' },
];

export const encounters: Encounter[] = [
  // ------------------------------------------------------------------ the wet night
  {
    id: 'house.wet_night', title: 'Water on Your Face', trig: 'night', cat: 'cabin', beats: ['unease'], w: 6, cd: 3,
    when: [leaking('bed'), WET],
    onEnter: [snd('drip'), tense(4)],
    text: [
      { if: [woke()], t: 'You wake with water on your face. The drip has found the pillow, and the bedding under your hand is soaked through. Somewhere above the bed the roof is giving up.' },
      { t: 'The drip over the bed has grown to a steady thread. The bedding is soaking it up. If you lie down there tonight you will lie down in water.' },
    ],
    choices: [
      { label: 'Drag the bed out from under it', time: 15,
        text: 'You drag the frame across the boards until the drip lands on the floor instead. It is colder by the wall, but it is dry. The drip ticks on the boards all night.',
        fx: [bedAside(), mark('puddle'), st('rest', -3), sleepOn(0.85)] },
      { label: 'Set something under the drip', if: [hasTag('vessel')], time: 5,
        text: 'Whatever will hold water goes under it. Each drop lands with a hollow note. You turn the pillow to the dry side and lie down again, listening to it fill.',
        fx: [catchAt('bed'), sleepOn(0.9)] },
      { label: 'Go up on the roof with the tarp', risk: 'risky', needs: [has('tarp'), hasTag('cordage', 2)], hint: 'You need a tarp and something to tie it down with.', time: 40,
        outcomes: [
          { w: 5, mods: [{ if: [hasTag('light')], mul: 1.4 }],
            text: 'In the dark and the wet you find the soft place by feel and lash the tarp over it. You come down soaked to the skin. Inside, the drip has stopped.',
            fx: [take('tarp'), takeTag('cordage', 2), dmg('roof', 15), stopLeaks(), st('warmth', -12), st('rest', -6)] },
          { w: 3, mods: [{ if: [hasTag('light')], mul: 0.6 }],
            text: 'The wet boards go out from under you. You slide, catch the edge, and drop into the mud. The tarp is somewhere in the dark. Your ankle is not right.',
            fx: [hurt('sprain'), st('warmth', -14), st('health', -4), st('rest', -6)] },
        ] },
    ],
  },

  // -------------------------------------------------------- blizzard at the window
  {
    id: 'house.blizzard_window', title: 'Snow Through the Window', trig: 'cabin', cat: 'cabin', beats: ['danger'], w: 8, cd: 2,
    when: [wx('blizzard'), win('open', 'rags')],
    onEnter: [tense(8)],
    text: 'The blizzard finds the window. Snow drives through the frame in a white tongue across the floor, and the fire leans away from the cold. The room is losing its heat as fast as the fire can make it.',
    choices: [
      { label: 'Nail boards over it', needs: [has('board', 2), has('nails', 4), hasTag('hammer')], hint: 'Two boards, four nails and a hammer.', time: 25,
        text: 'You nail the boards across the frame with the snow in your face. The room goes dim, and quiet. The fire stands up straight again.',
        fx: [take('board', 2), take('nails', 4), setWindow('boarded'), st('warmth', -4)] },
      { label: 'Stuff the blanket into the frame', needs: [has('blanket')], hint: 'You have no blanket to spare.', time: 10,
        text: 'You ram the blanket into the frame and wedge it with a stick. The snow stops. The bed will be colder without it.',
        fx: [take('blanket'), setWindow('rags'), st('warmth', -3)] },
      { label: 'Pile what you can against it and keep the fire up', time: 60,
        text: 'A chair, the rucksack, an armful of branches against the gap. Snow still sifts through and settles on the foot of the bed. You sit close to the fire and feed it until the wind drops.',
        fx: [st('warmth', -10), st('rest', -8), mark('snow_bed')] },
    ],
  },

  // --------------------------------------------------------------- the mice
  {
    id: 'house.stray_cat', title: 'A Cat on the Woodpile', trig: 'cabin', cat: 'wild', beats: ['comfort', 'curiosity'], w: 5, cd: 6,
    when: [pests('>=', 25), noflag('cat'), rank('>=', 1), phase('dawn', 'morning', 'afternoon', 'dusk')],
    text: 'A cat is sitting on the woodpile by the door: grey, thin as a rake, one ear torn. It is watching the gap under the wall where the mice come and go, and it has not moved for an hour.',
    choices: [
      ...feedCat('meat', 'Let it in and give it some meat'),
      ...feedCat('fish', 'Let it in and give it some fish'),
      { label: 'Leave it be', text: 'You leave it to its watching. When you look again the woodpile is empty.' },
    ],
  },
  {
    id: 'house.mouse_fox', title: 'Nose Down Along the Wall', trig: 'night', cat: 'wild', visit: 'yard', beats: ['unease', 'curiosity'], w: 4, cd: 8,
    when: [pests('>=', 45)],
    onEnter: [tense(4)],
    text: [
      { if: [woke()], t: 'You wake to scratching at the bottom logs, outside. Something is going round the house nose down, digging at the gaps where the mice come and go. A fox, by the smell. It has come for your mice.' },
      { t: 'Scratching at the bottom logs, outside. Something is going round the house nose down, digging at the gaps where the mice come and go. A fox, by the smell. It has come for your mice.' },
    ],
    choices: [
      { label: 'Let it hunt', if: [up('meat_safe')], time: 30,
        text: 'It hunts along the wall half the night, and in the morning the mice are fewer. It found a way into the stores as well, and scratched at the meat safe until it gave up.',
        fx: [mice(-15), sleepOn(0.85)] },
      { label: 'Let it hunt', if: [not(up('meat_safe'))], time: 30,
        text: 'It hunts along the wall half the night, and in the morning the mice are fewer. So is the meat: the fox came in through the same gaps the mice use, and found the stores.',
        fx: [mice(-15), takeTag('meat'), sleepOn(0.85)] },
      { label: 'Bang on the wall and drive it off',
        text: 'Your fist on the logs. The scratching stops. A long while later it starts again, further along.',
        fx: [st('rest', -3), sleepOn(0.9)] },
    ],
  },

  // -------------------------------------------------------- the chimney fire
  {
    id: 'house.chimney_fire', title: 'The Chimney Roars', trig: 'cabin', cat: 'cabin', beats: ['danger', 'suspense'], w: 7, cd: 6,
    when: [soot('>=', 75), fire('>=', 40)],
    onEnter: [snd('crack'), tense(12)],
    text: 'A roar starts in the chimney, low and rising, like a train in a tunnel. The stack ticks with heat. Outside, sparks are pouring out of the top: the soot in the flue has caught.',
    choices: [
      { label: 'Throw water on the fire', needs: [hasTag('water', 2)], hint: 'You need two measures of water.', time: 5,
        text: 'You throw the water in. Steam bursts out of the fireplace with a scream, ash everywhere. The roar in the flue chokes and dies. So does the fire.',
        fx: [takeTag('water', 2), fireAdd(-100), sootTo(45), dmg('chimney', -4), mark('soot')] },
      { label: 'Let it burn itself out', risk: 'risky', time: 30,
        outcomes: [
          { w: 3, mods: [{ if: [part('chimney', '>=', 60)], mul: 2 }, { if: [up('lime_mortar')], mul: 2 }],
            text: 'You stand outside and watch the sparks go up. The stack holds. After half an hour the roar drops to a mutter and stops. The flue is burned clean, and the stones are cracked a little more.',
            fx: [sootTo(5), dmg('chimney', -6), st('mind', -2)] },
          { w: 2, mods: [{ if: [part('chimney', '<', 40)], mul: 2 }, { if: [up('shingle_roof')], mul: 0.5 }],
            text: 'Sparks come down on the roof and catch in the old boards. You beat them out with a wet sack, burned on both hands. The flue is clean. There is a black hole in the roof, and the stack is split.',
            fx: [sootTo(5), dmg('chimney', -15), dmg('roof', -15), mark('burn'), hurt('burn'), st('mind', -6), tense(6)] },
        ] },
      { label: 'Go up with a wet sack over the top', risk: 'risky', needs: [hasTag('fabric'), hasTag('water')], hint: 'Something to wet and something to wet it with.', time: 20,
        outcomes: [
          { w: 3,
            text: 'Up the ladder in the smoke, the wet sack over the top of the stack. It steams, then the roar dies to nothing. The fire below goes on burning quietly.',
            fx: [takeTag('fabric'), takeTag('water'), sootTo(30), st('warmth', -6)] },
          { w: 2,
            text: 'The sack goes over the top and a gout of flame comes out round the edge, across your hands. You hold it there anyway until the roar dies.',
            fx: [takeTag('fabric'), takeTag('water'), sootTo(30), hurt('burn'), st('health', -4)] },
        ] },
    ],
  },

  // ----------------------------------------------------------- rot spreads
  {
    id: 'house.rot_gives', title: 'The Bottom Log', trig: 'cabin', cat: 'cabin', beats: ['danger'], w: 6, cd: 10,
    when: [part('roof', '<', 30), part('walls', '<', 50), noflag('wall_hole'), wx('gale', 'storm', 'downpour')],
    onEnter: [snd('crack'), dmg('walls', -12), set('wall_hole'), tense(8)],
    text: 'A low crack from the north wall. The bottom log, rotten from years of rain running off the roof, has given way. There is a gap under the wall you could put your arm through, and the wind is coming in.',
    choices: [
      { label: 'Board it over now', needs: [has('board', 2), has('nails', 4), hasTag('hammer')], hint: 'Two boards, four nails and a hammer.', time: 40,
        text: 'You nail two boards over the gap from inside, in the wind. It is ugly and it will hold. The wall needs proper work, and so does the roof that rotted it.',
        fx: [take('board', 2), take('nails', 4), dmg('walls', 8), unset('wall_hole')] },
      { label: 'Pack it with moss and stones', needs: [has('moss', 3)], hint: 'Three handfuls of moss at least.', time: 30,
        text: 'You pack the gap with moss and wedge stones into it. The wind stops. Anything that wanted to could still dig it out.',
        fx: [take('moss', 3), unset('wall_hole')] },
      { label: 'Leave it for now',
        text: 'You push the rucksack against it. Anything could come in through that gap at night.' },
    ],
  },

  // ------------------------------------------------- the carpenter who judges
  {
    id: 'house.carpenter', title: 'A Carpenter Passing', trig: 'cabin', cat: 'human', beats: ['curiosity', 'relief'], w: 4, cd: 12,
    when: [day('>=', 6), phase('morning', 'afternoon'), not(wx('blizzard', 'storm', 'gale'))],
    text: [
      { if: [rank('>=', 2)], t: 'A man with a carpenter\'s bag stops at the edge of the clearing and looks the house over, roof to sill. He runs his thumb along the doorframe. "Somebody here knows what they are doing. I\'ll work a day for a meal."' },
      { t: 'A man with a carpenter\'s bag stops at the edge of the clearing and looks the house over, roof to sill. He comes no closer. "That roof is going," he calls. "And the window. Who lets a house get like that?"' },
    ],
    choices: [
      { label: 'Share your meal and let him work', if: [rank('>=', 2)], time: 240,
        text: 'You eat together, and then he works until the light goes, quick and quiet. Where the house was worst it is sound now. He leaves you a handful of good nails. "A house tells you who lives in it," he says, and goes.',
        fx: [st('food', -15), mendWorst(30), give('nails', 6), st('mind', 5), note('house_carpenter'), tense(-6)] },
      { label: 'Ask him to stay and help', if: [rank('<', 2)],
        text: '"In that?" He laughs, not kindly. "Mend the roof and I might come by again." He goes on down the path. In the valley people will hear how you keep house.',
        fx: [stamp('bad_word'), st('mind', -3)] },
      { label: 'Let him go on his way', text: 'He nods and goes on down the path, looking back once at the roof.' },
    ],
  },

  // ---------------------------------------------------------------- the thaw
  {
    id: 'house.thaw_drips', title: 'The Thaw on the Roof', trig: 'dawn', cat: 'cabin', beats: ['unease'], w: 60, cd: 0, once: true,
    when: [flag('thaw'), part('roof', '<', 60)],
    text: [
      { if: [woke()], t: 'You wake to dripping everywhere. The thaw has reached the roof, and snowmelt is coming through every weak place at once: over the bed, along the shelf, onto the hearth. It will go on for days.' },
      { t: 'The thaw has reached the roof. Snowmelt is coming through every weak place at once: over the bed, along the shelf, onto the hearth. It will go on for days.' },
    ],
    choices: [
      { label: 'Set out every pot you have', time: 10,
        text: 'Pot, cup, anything that holds water goes under a drip. The room rings with it. You will be emptying them all day.',
        fx: [catchAt('bed'), catchAt('shelves'), catchAt('hearth')] },
      { label: 'Get up and let it drip', text: 'You step round the wet patches on the boards. The roof will want boards before next winter, and the bedding will want drying before you sleep.' },
    ],
  },
];
