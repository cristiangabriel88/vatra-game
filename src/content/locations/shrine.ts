import type { Encounter, JournalEntry, LocationDef } from '../../engine/types';
import {
  daylight, flag, give, has, hasTag, hurt, inc, later, loot, noflag, not, note, phase, season, set, sleepOn,
  snd, st, take, takeTag, tense, unset, woke, wx,
} from '../../engine/dsl';

export const location: LocationDef = {
  id: 'shrine',
  name: 'The Forest Shrine',
  blurb: 'A roofed wooden cross older than the church, in a ring of nine posts, where the birds still sing.',
  kind: 'shrine',
  ink: { x: 24, y: 56 },
  routes: [
    { id: 'deep_path', name: 'The deep path', desc: 'A narrow way under old fir and beech, marked by piles of stones no higher than a boot. The trees stand close and the light is green.', min: 120, risk: 2, tags: ['deep'] },
  ],
  start: 'shrine.ring',
  scenes: [
    // ------------------------------------------------------------------ ring
    {
      id: 'shrine.ring',
      title: 'The ring of posts',
      text: [
        { if: [flag('shrine_took')], t: 'The ring of posts, the roofed cross. The birds stop as you step inside the ring, and start again behind you when you step out. They did not do that before.' },
        { if: [phase('dusk')], t: 'Low sun comes level through the trunks and lays long shadows across the grass, post by post. A thrush is still singing. You count the shadows, and come up one short.' },
        { if: [phase('evening', 'night')], t: 'The roofed cross is a dark shape against the stars. The grass inside the ring is short and dry. It is very quiet here, but it does not frighten you.' },
        { if: [season('winter')], t: 'Snow lies everywhere but inside the ring, where the grass is just frosted. Nine posts, a small roofed cross, and a robin on the roof of it, singing at nothing.' },
        { t: 'A clearing of short grass. In it, a ring of nine posts round a small roofed cross. Eight posts are weather-grey; one is pale and new. Birds are singing here, as nowhere else.' },
      ],
      choices: [
        {
          label: 'Sit in the grass a while', if: [daylight(), noflag('shrine_took')], daily: true, time: 30,
          text: [
            { if: [wx('rain', 'drizzle', 'downpour')], t: 'You sit under the edge of the little roof with your knees drawn up. Rain ticks on the roof tiles. Nothing here wants anything from you.' },
            { t: 'You sit with your back to a grey post. A wren hops about in the grass a metre away, picking at seeds. Your shoulders drop and you breathe out.' },
          ],
          fx: [st('mind', 5), st('rest', 3), tense(-8)],
        },
        { label: 'Go up to the cross', goto: 'shrine.troita' },
        { label: 'Look at the offerings', goto: 'shrine.offerings' },
        { label: 'Walk round the posts', goto: 'shrine.posts' },
        { label: 'Count the shadows', if: [phase('dusk')], goto: 'shrine.dusk' },
        { label: 'The door in the bank', goto: 'shrine.cell' },
        { label: 'Follow the sound of water', goto: 'shrine.spring' },
        { label: 'Climb the bank', goto: 'shrine.bank' },
        { label: 'Head home', goto: 'leave' },
      ],
    },

    // ---------------------------------------------------------------- troiță
    {
      id: 'shrine.troita',
      title: 'The troiță',
      text: 'A crucifix under a wooden-tiled roof no bigger than a hat, every surface carved: ropes, rosettes, wolves\' teeth. The Christ is very small. The carving round him is far older than he is.',
      choices: [
        {
          label: 'Trace the carvings', once: true, time: 10,
          text: 'Rosettes worn nearly flat by other thumbs. You follow one round with yours, adding a little to the wearing. The wood is smooth as a spoon.',
          fx: [st('mind', 4), tense(-3)],
        },
        {
          label: 'Read the inscription at the foot', once: true, needs: [hasTag('light')],
          hint: 'The letters are shallow, low down and full of lichen. It wants a light held close, and an hour of patience.',
          time: 60,
          text: 'You clean each letter with a thumbnail. *Here fire is kept against Cel-ce-Ascultă. Nine keep it. Say no name. Where the fire fails, He hears.* You read it three times. It says the same thing each time.',
          fx: [set('know_listener'), note('the_listener'), st('mind', -3), tense(6)],
        },
        {
          label: 'Look under the little roof', once: true,
          text: 'Swallows have nested against the crossbeam, year on year, one cup of mud built on the last. Nobody ever knocked them down. There is a saucer nailed below to catch the droppings.',
          fx: [st('mind', 3)],
        },
        { label: 'Step back into the ring', goto: 'shrine.ring' },
      ],
    },

    // ------------------------------------------------------------- offerings
    {
      id: 'shrine.offerings',
      title: 'The offering stone',
      text: [
        { if: [flag('shrine_took')], t: 'The flat stone at the foot of the cross. Bread gone to stone, the crusted salt, the child\'s shoe set very straight. The clay dish is empty and you know where its coins are.' },
        { t: 'A flat stone at the foot of the cross. Bread gone to stone. Coins green in a clay dish. A saucer of salt, rained to a crust. A child\'s shoe, left foot, buttoned, set very straight.' },
      ],
      choices: [
        {
          label: 'Leave a pinch of salt', once: true, needs: [has('salt')], hint: 'You have no salt to leave.', time: 5,
          text: 'You break the old crust with a finger and lay new salt on it, white on grey. It is a small thing to do, and you feel lighter for it.',
          fx: [take('salt'), set('shrine_offering'), st('mind', 6), tense(-8)],
        },
        {
          label: 'Leave bread', once: true, needs: [hasTag('bread')], hint: 'You have no bread to leave.', time: 5,
          text: 'You set it beside the stone loaf. New bread next to old. Before you reach the edge of the ring a nuthatch is already on it, and that seems to be the idea.',
          fx: [takeTag('bread'), set('shrine_offering'), st('mind', 6), tense(-6)],
        },
        {
          label: 'Leave a coin', once: true, needs: [has('old_coin')], hint: 'You have no coin to leave.', time: 5,
          text: 'It rings once in the clay dish among the green ones. A king nobody remembers, face up. The thrush carries on over the top of it.',
          fx: [take('old_coin'), set('shrine_offering'), st('mind', 5), tense(-6)],
        },
        {
          label: 'Take the coins and the salt', if: [noflag('shrine_took')], once: true, risk: 'uncertain', time: 5,
          text: 'Green coins, cold as the stone, and the salt in its crust. As you straighten, the birdsong stops, one voice after another, until the clearing is silent.',
          fx: [give('old_coin', 4), give('salt'), set('shrine_took'), st('mind', -5), tense(8), later('shrine.debt', 2), note('shrine_took')],
        },
        {
          label: 'Put the coins back', if: [flag('shrine_took')], needs: [has('old_coin', 4)], hint: 'Four coins were taken. Four go back.', time: 5,
          text: 'Four coins into the dish, one at a time. Nothing happens. You are at the edge of the ring before the first bird tries a note, and then the rest.',
          fx: [take('old_coin', 4), unset('shrine_took'), set('shrine_offering'), st('mind', 5), tense(-8)],
        },
        {
          label: 'Pick up the child\'s shoe', once: true,
          text: 'It weighs nothing. The leather is soft and the inside is dry, though it has plainly stood out here for years. You put it back exactly as straight as you found it.',
          fx: [st('mind', -1), tense(2)],
        },
        { label: 'Step back into the ring', goto: 'shrine.ring' },
      ],
    },

    // ----------------------------------------------------------------- posts
    {
      id: 'shrine.posts',
      title: 'The nine posts',
      text: 'Nine oak posts, shoulder high, in a true circle. Each has a notch cut in its top. Eight are silvered and split with age. The ninth is pale, the adze marks sharp, sap beading at its foot.',
      choices: [
        {
          label: 'Lay a hand on the new post', once: true,
          text: 'Warm to the touch, warmer than the grey posts beside it. The earth round its foot is dark and freshly pressed down, and the turf has been laid back over it with great care.',
          fx: [note('shrine_ninth_post'), tense(2)],
        },
        {
          label: 'Sight along the notches', once: true, time: 15,
          text: 'From the cross, eight of the notches each frame a gap in the trees. Down one gap, far off, you can make out a chimney. You turn. Eight gaps, eight houses. The notch on the new post faces inward, at the cross.',
          fx: [set('know_hearth_houses'), note('nine_hearths'), st('mind', 2)],
        },
        {
          label: 'Search the edge of the clearing', once: true, time: 20,
          text: 'Fallen wood lies thick just outside the ring, as if nobody ever gathered here. You gather a little, and only from outside.',
          fx: [loot('forest')],
        },
        { label: 'Step back into the ring', goto: 'shrine.ring' },
      ],
    },

    // ------------------------------------------------------------------ dusk
    {
      id: 'shrine.dusk',
      title: 'The ninth shadow',
      text: [
        { if: [phase('dusk')], t: 'The sun is level with the grass. Eight posts lay eight shadows across the ring, long as roads. The ninth stands in the same light, pale and plain, and lays nothing at all.' },
        { t: 'Eight posts lay eight shadows across the ring. The ninth stands in the same light, pale and plain, and lays nothing at all.' },
      ],
      choices: [
        {
          label: 'Stand where its shadow should fall', once: true, risk: 'uncertain',
          outcomes: [
            {
              w: 3, mods: [{ if: [flag('shrine_offering')], mul: 2 }],
              text: 'Your own shadow falls from your feet, ordinary and long. You feel looked after, as if someone kind were in the next room. It is not unpleasant.',
              fx: [st('mind', 3), tense(3)],
            },
            {
              w: 1, mods: [{ if: [flag('shrine_took')], mul: 3 }],
              text: 'You look down. Yours does not fall either. You step sideways, quickly, and it is back at your feet, long and ordinary.',
              fx: [st('mind', -6), tense(10)],
            },
          ],
        },
        {
          label: 'Watch until the sun is gone', if: [phase('dusk')], once: true, time: 30,
          text: 'The light goes amber, then rose. The eight shadows thin and join the dusk. The pale post is the last thing you can see, holding the light a little after it has gone.',
          fx: [note('shrine_no_shadow'), st('mind', 4), tense(2)],
        },
        { label: 'Step back into the ring', goto: 'shrine.ring' },
      ],
    },

    // ------------------------------------------------------------------ cell
    {
      id: 'shrine.cell',
      title: 'The keeper\'s cell',
      kind: 'cellar',
      text: [
        { if: [flag('hearth_shrine')], t: 'The cell is warm and red, clay walls sweating gently. The fire sits small and steady on its black stone. Bed-shelf, stool, a hide hung across the back.' },
        { if: [not(hasTag('light')), daylight()], t: 'A room cut into the clay bank, an oak door, a turf roof. Daylight from the door reaches a bed-shelf, a stool, a cold fireplace with a black stone. Past them it is black.' },
        { if: [not(hasTag('light'))], t: 'A room cut into the clay bank, an oak door, a turf roof. Inside it is dark. You can make out the edge of a bed-shelf and a stool, and nothing past them.' },
        { t: 'A room cut into the clay bank. A bed-shelf, a stool, a cold fireplace with a black stone, bundles of herbs gone to dust. A hide hangs across the back.' },
      ],
      choices: [
        {
          label: 'Look at the fireplace', once: true, if: [noflag('hearth_shrine')], time: 5,
          text: 'A black stone the size of a loaf, set in the clay, with a single stroke cut in it: I. The ash on it is cold, heaped and patted to a dome, the way you cover a fire you mean to come back to.',
          fx: [set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_shrine')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: 'The coals wake on the black stone and the cell turns red and close. Outside, in the ring, every bird in the clearing starts up at once, and then settles.',
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_shrine'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Sit by the keeper\'s fire', if: [flag('hearth_shrine')], daily: true, time: 20,
          text: 'The stool is the right height for feeding a small fire. The clay walls hold the heat. You could keep this fire. Someone did, for a lifetime.',
          fx: [st('warmth', 14), st('mind', 3), tense(-5)],
        },
        {
          label: 'Take the blanket from the bed-shelf', once: true,
          text: 'One blanket, folded square, on straw with the hollow of a single sleeping body in it, years deep. The blanket is dry and smells of thyme.',
          fx: [give('blanket')],
        },
        {
          label: 'Read the wall by the door', once: true, needs: [hasTag('light')], hint: 'There are scratches in the clay. You cannot make them out without a light.', time: 10,
          text: 'A tally in fives, scratched from floor to roof and round the corner. Years of it. The last group has four strokes and no fifth.',
          fx: [note('shrine_keeper'), tense(3)],
        },
        {
          label: 'Take down what is left of the herbs', once: true, needs: [hasTag('light')], hint: 'Things hang from the roof. Without a light you would only be guessing.', time: 10,
          text: 'Most crumble as you touch them. A bunch of thyme has kept, and a knot of root that smells of old socks and sleep.',
          fx: [give('herbs'), give('valerian')],
        },
        {
          label: 'Lift the hide at the back', needs: [hasTag('light')], hint: 'The back of the cell is black as a well. You will not put your hand in there blind.',
          goto: 'shrine.niche',
        },
        { label: 'Back out into the ring', goto: 'shrine.ring' },
      ],
    },
    {
      id: 'shrine.niche',
      title: 'The niche',
      kind: 'cellar',
      text: 'Behind the hide, a niche the size of a bread oven, its clay hardened by old fire. A stoppered cow\'s horn hangs from a peg. Beneath it a cloth is folded, and on the cloth lies something small.',
      choices: [
        {
          label: 'Take down the horn', once: true,
          text: 'Heavy for its size, sealed with wax. You ease the stopper. Salt, black as soot and fine as flour. It smells of cold fireplaces.',
          fx: [give('black_salt')],
        },
        {
          label: 'Unfold the cloth', once: true,
          text: 'One glove, the left. The seams are white and crusted and rasp like a cat\'s tongue. The cloth was folded for one. There was never a right.',
          fx: [give('salt_glove')],
        },
        {
          label: 'Feel along the back of the niche', once: true, risk: 'uncertain', time: 5,
          outcomes: [
            {
              w: 3,
              text: 'Baked clay, and a ledge with three candle ends on it, stood in their own wax. The keeper read in here, or prayed, or simply sat in the dark and saved them.',
              fx: [give('candle_stub', 3)],
            },
            {
              w: 1,
              text: 'Baked clay, and then nothing: your arm goes in to the shoulder and finds no back. Air moves on your fingers, cool, steady, upward. You take the arm out.',
              fx: [st('mind', -4), tense(7), snd('breath')],
            },
          ],
        },
        { label: 'Let the hide fall', goto: 'shrine.cell' },
      ],
    },

    // ---------------------------------------------------------------- spring
    {
      id: 'shrine.spring',
      title: 'The spring',
      text: [
        { if: [season('winter', 'firstsnow')], t: 'Snow everywhere but here. The spring steams faintly in its stone basin, and the ferns round it are still green. A tin cup hangs from a chain, frosted on the outside only.' },
        { t: 'Water wells up through white sand in a stone basin and runs away under ferns. The sand grains turn over in a slow, endless boil. A tin cup hangs from a chain.' },
      ],
      choices: [
        {
          label: 'Fill up with spring water', time: 10,
          text: 'So clear the basin looks empty until your hand breaks it. Water this cold, straight up out of the sand, needs no boiling.',
          fx: [give('clean_water', 2)],
        },
        {
          label: 'Drink from the tin cup', repeat: true, time: 5,
          text: 'Cold enough to ache in the teeth, with a taste of stone and nothing else. The cup has a dent where every thumb has gone.',
          again: 'Another cup, cold and tasting of stone.',
          fx: [st('water', 25), st('mind', 1)],
        },
        {
          label: 'Wash your face and hands', once: true, time: 10,
          text: 'Soot and sap come off in the outflow and go away under the ferns. You dry your face on your sleeve. For a minute you feel clean and wide awake.',
          fx: [st('mind', 5), tense(-5)],
        },
        { label: 'Back to the ring', goto: 'shrine.ring' },
      ],
    },

    // ------------------------------------------------------------------ bank
    {
      id: 'shrine.bank',
      title: 'The bank above',
      text: 'Above the cell the bank rises to a shelf of beech. From here the ring is a clock face without hands. A grey boulder coated with moss sits where it has plainly always sat.',
      choices: [
        {
          label: 'Forage along the shelf', id: 'forage_autumn', if: [season('autumn')], once: true, time: 40,
          text: 'Nobody has picked here this year. The beech mast is thick underfoot and the good things are standing about in plain sight.',
          fx: [loot('forage_autumn')],
        },
        {
          label: 'Forage along the shelf', id: 'forage_late', if: [not(season('autumn'))], once: true, time: 40,
          text: 'Slim pickings this late in the year. You take what there is: hips from a thorn bush, bark from the sheltered side of a willow.',
          fx: [loot('forage_winter')],
        },
        {
          label: 'Sit with your back to the boulder', if: [daylight()], once: true, time: 20,
          outcomes: [
            {
              w: 4,
              text: 'The moss is deep and the stone under it has the day\'s warmth. Below, the clearing lies in its ring of trees like a coin in a palm. You stay longer than you meant to.',
              fx: [st('mind', 6), st('rest', 4), tense(-6)],
            },
            {
              w: 1,
              text: 'The moss is deep and the stone is warm. After a while, under your shoulder blades, very slowly, it lets a breath go. You get up without hurry. It is only a boulder.',
              fx: [st('mind', 2), tense(5)],
            },
          ],
        },
        {
          label: 'Climb the boulder for the view', once: true, risk: 'risky', time: 15,
          outcomes: [
            {
              w: 55, mods: [{ if: [hasTag('staff')], mul: 1.4 }, { if: [daylight()], mul: 1.3 }],
              text: 'From the top you see over the beech: the valley folded in its hills, a silver bend of stream, and the ring below you, exact as a compass drawn in the grass.',
              fx: [st('mind', 5)],
            },
            {
              w: 45,
              text: 'Halfway up, the whole grey shoulder of it shifts, a hand\'s width, like a sleeping person turning. You come off backwards and the ground comes up hard.',
              fx: [hurt('sprain'), st('health', -8), st('mind', -3), tense(10)],
            },
          ],
        },
        { label: 'Back down to the ring', goto: 'shrine.ring' },
      ],
    },
  ],
};

// A consequence of taking from the offering stone. Never picked at random; queued by `later`.
export const encounters: Encounter[] = [
  {
    id: 'shrine.debt',
    trig: 'night',
    cat: 'quiet',
    beats: ['unease'],
    w: 0,
    when: [flag('shrine_took')],
    text: [
      { if: [woke()], t: 'You wake to a smell of wet stone. On the windowsill, inside the glass, set down very straight: a child\'s shoe. Left foot, buttoned. The window is shut. The latch is on.' },
      { t: 'A smell of wet stone. You look up. On the windowsill, inside the glass, set down very straight: a child\'s shoe. Left foot, buttoned. The window is shut. The latch is on.' },
    ],
    choices: [
      {
        label: 'Put salt beside it', needs: [hasTag('salt')], hint: 'You have no salt.',
        text: [
          { if: [woke()], t: 'You pour a small heap by the toe and lie down facing it. You sleep badly. When you next open your eyes the windowsill is bare, and the salt has been levelled flat.' },
          { t: 'You pour a small heap by the toe and sit watching it. You must doze, because when you next look the windowsill is bare, and the salt has been levelled flat.' },
        ],
        fx: [takeTag('salt'), st('mind', -2), tense(5), sleepOn(0.5), later('shrine.debt', 4)],
      },
      {
        label: 'Say aloud that you will take the coins back',
        text: 'Your voice sounds foolish in the quiet room. Nothing answers. But when you look again there is only the windowsill, and four small wet marks, drying.',
        fx: [st('mind', -3), tense(6), later('shrine.debt', 5)],
      },
      {
        label: 'Leave it where it is',
        text: [
          { if: [woke()], t: 'You lie with your face to the wall. Much later there is one soft sound, like a foot going into a shoe. When you turn over, the windowsill is bare.' },
          { t: 'You sit with your back to the window. Much later there is one soft sound, like a foot going into a shoe. When you look round, the windowsill is bare.' },
        ],
        fx: [st('mind', -6), st('rest', -4), tense(10), sleepOn(0.5), later('shrine.debt', 3)],
      },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'shrine_ninth_post', tab: 'question', title: 'The new post', text: 'Eight posts at the shrine are grey with a century of weather. The ninth was cut this year, and the turf laid back neatly round it. Who set it, with the valley empty?' },
  { id: 'shrine_no_shadow', tab: 'question', title: 'No shadow', text: 'At dusk eight posts throw shadows across the ring. The ninth stands in the same light and throws none. I watched until the sun went. I was not mistaken.' },
  { id: 'shrine_keeper', tab: 'question', title: 'The keeper\'s tally', text: 'Someone lived in the cell in the bank and kept a count on the wall in fives, for years. The last five is not finished. Where did the keeper go on the fifth day?' },
  { id: 'shrine_took', tab: 'question', title: 'What I took from the stone', text: 'I took four coins and the salt from the offering stone. The birds stopped. I do not know what I owe, or to whom, only that the coins could go back.' },
];
