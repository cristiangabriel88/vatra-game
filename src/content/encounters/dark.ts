// The cold hearth: what comes to the cabin once its fire has died and stayed dead. Every one of these needs the fire
// out (fire('<=', 0)) and a stage of the dark clock (v('dark_stage', '>=', n), see src/systems/dark.ts): stage 1 from
// two hours of dark, 2 from twelve, 3 from a day, 4 from two days. Lighting the fire again ends the clock, so most
// scenes offer it as the way out for anyone with a flame and a log.
//
// The things that come: the Lodger (lies down behind you in bed), the Cold Guest (sits by the dead hearth and asks
// for your hands), the Ash-Mother (grey hands out of the cold grate), the Rime-Writer (writes a name on the inside
// of the glass), and the Knockers and the Borrowed, who come closer to a house with no fire.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  flag, noflag, v, has, hasTag, fire, woke, canLight, armed,
  take, takeTag, st, set, unset, hurt, note, tense, snd, cue, fireAdd, mark, sleepOn, dmg, die,
} from '../../engine/dsl';

const cold = fire('<=', 0);
const stage = (n: number) => v('dark_stage', '>=', n);
const below = (n: number) => v('dark_stage', '<', n);

/** The way out of most of them: a flame and a log, and the fire is alive again. */
const relight = (text: string, extra: Parameters<typeof st>[] = []) => ({
  label: 'Get the fire going again', needs: [canLight(), hasTag('log')], hint: 'You need a flame and a log.', time: 10,
  text,
  fx: [takeTag('log'), fireAdd(15), tense(-6), ...extra.map(([k, d]) => st(k, d))],
});

export const journal: JournalEntry[] = [
  { id: 'dark_cold_house', tab: 'fact', title: 'When the fire is out', text: 'When the fire goes out and stays out, the cabin changes. The longer it stays dark, the more comes into it. Lighting it again is the only thing that stops it.' },
  { id: 'dark_flue', tab: 'question', title: 'A voice down the chimney', text: 'A voice said my name down the cold chimney. It sounded like someone I have spoken to in this valley, and it wanted an answer.' },
  { id: 'dark_knock_inside', tab: 'question', title: 'Knocking from inside', text: 'Three knocks came from inside the cupboard, polite, as if something wanted to be let out into my house.' },
  { id: 'dark_rime', tab: 'question', title: 'The Rime-Writer', text: 'When the fire is out, something writes on the inside of the window with a fingertip. It is writing a name, a few letters at a time. I think the name is mine.' },
  { id: 'dark_lodger', tab: 'question', title: 'The Lodger', text: 'When the fire is out, something lies down in bed at my back while I sleep on my side. It is colder than the room and it does not breathe. It always stays behind me.' },
  { id: 'dark_guest', tab: 'question', title: 'The Cold Guest', text: 'A thin grey guest sits by my dead hearth and asks to warm its hands at mine. It does not argue when I refuse. It waits.' },
  { id: 'dark_kindred', tab: 'question', title: 'The ones who walked', text: 'People stood in the clearing in the clothes they wore in October, facing my dark cabin. They wanted to sit by a fire. I think they are the ones who walked during the Hush.' },
  { id: 'dark_hunted', tab: 'fact', title: 'The second night', text: 'After two days without a fire, something comes every night and listens for breathing. Blood on the threshold, or burning something I love, buys one night at a time. Only the fire ends it.' },
  { id: 'dark_ashmother', tab: 'question', title: 'Hands in the ash', text: 'Long grey hands come up out of the cold ash and feel along the hearthstone for wood, or for anything warm. Whatever lives in a dead hearth is hungry.' },
];

export const encounters: Encounter[] = [
  // =================================================================== STAGE 1: THE HOUSE NOTICES
  {
    id: 'dark.ash_words', title: 'Words in the Ash', trig: 'cabin', cat: 'dark', beats: ['unease'], w: 4, cd: 4,
    when: [cold, stage(1), below(3)],
    onEnter: [tense(4)],
    text: 'In the cold grate the ash has been drawn in with a fingertip. Three words, in handwriting you almost know: *why did you*. The rest is smudged.',
    choices: [
      {
        label: 'Read the smudged part', risk: 'uncertain',
        outcomes: [
          { w: 4, text: 'You bend close. *...let it go out.* The letters are in your own hand. You sit back on your heels and do not touch the ash again.', fx: [st('mind', -6), tense(5), note('dark_cold_house')] },
          { w: 2, text: 'The smudge is a name. For a moment you know it is yours, and then it is gone again, and you are kneeling at a cold hearth with grey fingers.', fx: [st('mind', -9), st('rest', -3), note('dark_cold_house')] },
        ],
      },
      { label: 'Sweep the ash flat', text: 'You sweep it flat with the side of your hand. The ash is colder than the room. When you look back later, the words are there again, fainter.', fx: [st('mind', -3), mark('ash_circle'), note('dark_cold_house')] },
      relight('You lay wood over the words and get a flame going. The ash curls and blackens. Whatever was written there is burning now.', [['mind', 3]]),
    ],
  },
  {
    id: 'dark.flue_voice', title: 'Down the Chimney', trig: 'night', cat: 'dark', beats: ['unease', 'suspense'], w: 4, cd: 5,
    when: [cold, stage(1)],
    onEnter: [snd('voice'), tense(6)],
    text: [
      { if: [woke()], t: 'A voice wakes you. It comes down the cold chimney, close, as if someone were leaning into the flue. "Are you there?" It is the voice of someone you have spoken to in this valley.' },
      { t: 'A voice comes down the cold chimney, close, as if someone were leaning into the flue. "Are you there?" It is the voice of someone you have spoken to in this valley.' },
    ],
    choices: [
      {
        label: 'Answer it', risk: 'risky',
        outcomes: [
          { w: 3, text: '"I\'m here," you say. The voice says it back in your own voice, and goes on saying it, further and further up the flue, until it is outside.', fx: [hurt('marked'), st('mind', -8), note('dark_flue'), sleepOn(0.5)] },
          { w: 2, text: 'You answer. Nothing. Then, from inside the room, very close to your ear: "Thank you."', fx: [hurt('marked'), st('mind', -10), tense(8), note('dark_flue')] },
          { w: 3, text: 'You answer, and it stops. A little soot falls into the grate. That is all.', fx: [st('mind', -3), note('dark_flue'), sleepOn(0.7)] },
        ],
      },
      { label: 'Keep still and say nothing', text: 'You keep still. The voice asks four more times, patiently, each time a little lower down the chimney. Then soot falls into the dead grate, and nothing more.', fx: [st('mind', -4), tense(4), note('dark_flue'), sleepOn(0.6)] },
      { label: 'Throw salt up the flue', needs: [hasTag('salt')], hint: 'You have no salt.', text: 'Salt rattles against the bricks. Something up there goes quiet, then scrabbles away upwards, fast.', fx: [takeTag('salt'), st('mind', -1), tense(-4), note('dark_flue'), sleepOn(0.8)] },
    ],
  },
  {
    id: 'dark.inside_knock', title: 'Knocking from Inside', trig: 'night', cat: 'dark', beats: ['unease'], w: 4, cd: 5,
    when: [cold, stage(1)],
    onEnter: [snd('knock3'), tense(5)],
    text: [
      { if: [woke()], t: 'Three knocks wake you. Not at the door: from inside the cupboard, gentle and polite. Then a pause, as if whoever knocked is waiting to be let out.' },
      { t: 'Three knocks. Not at the door: from inside the cupboard, gentle and polite. Then a pause, as if whoever knocked is waiting to be let out.' },
    ],
    choices: [
      {
        label: 'Open the cupboard', risk: 'uncertain',
        outcomes: [
          { w: 4, text: 'Empty. Only your own things, and every one of them has been turned to face the back.', fx: [mark('jars_turned'), st('mind', -4), note('dark_knock_inside')] },
          { w: 2, text: 'Empty, and very cold. On the inside of the door there are small knuckle marks in the dust. They were made from in here.', fx: [st('mind', -7), note('dark_knock_inside')] },
          { w: 1, text: 'As the door swings open, something small and cold brushes past your ankle and out into the dark room.', fx: [st('mind', -6), tense(6), note('dark_knock_inside')] },
        ],
      },
      { label: 'Knock back three times', text: 'You knock three times on the cupboard door. Silence. Then three knocks answer from the cabin door, and steps go away across the clearing.', fx: [st('mind', -5), tense(3), note('dark_knock_inside'), sleepOn(0.7)] },
      { label: 'Leave it shut', text: 'You leave it shut and do not look at it. Much later it knocks once more, softer, and then stops.', fx: [st('mind', -3), st('rest', -4), sleepOn(0.6)] },
    ],
  },
  {
    id: 'dark.half_name', title: 'Writing on the Glass', trig: 'night', cat: 'dark', beats: ['unease', 'curiosity'], w: 3, cd: 6,
    when: [cold, stage(1), noflag('dark_rime_begun')],
    onEnter: [tense(4)],
    text: [
      { if: [woke()], t: 'You wake cold. The window has iced over on the inside, and someone has written in the ice with a fingertip: half a word, in neat old-fashioned letters. The start of a name.' },
      { t: 'The window has iced over on the inside, and someone has written in the ice with a fingertip: half a word, in neat old-fashioned letters. The start of a name.' },
    ],
    choices: [
      {
        label: 'Wipe it away', risk: 'uncertain',
        outcomes: [
          { w: 5, text: 'You wipe it off with your sleeve. The ice grows back as you watch, smooth this time, without letters.', fx: [set('dark_rime_begun'), st('mind', -3), note('dark_rime')] },
          { w: 2, text: 'You wipe it with your palm. The ice holds your skin a moment before it lets go, and your hand is numb to the wrist.', fx: [set('dark_rime_begun'), st('mind', -4), st('warmth', -6), hurt('frostnip'), note('dark_rime')] },
        ],
      },
      { label: 'Read what is there', text: 'Four letters. They make no name you know, but your mouth starts to shape the rest of it before you can stop it.', fx: [set('dark_rime_begun'), st('mind', -6), note('dark_rime')] },
      { label: 'Lay ash along the sill', needs: [has('ash')], hint: 'You have no ash put by.', text: 'You lay a grey line along the sill under the glass. Before you have finished, the letters have started to blur and run.', fx: [take('ash'), st('mind', -1), tense(-3), note('dark_rime')] },
    ],
  },
  {
    id: 'dark.warm_chair', title: 'The Warm Chair', trig: 'cabin', cat: 'dark', beats: ['unease'], w: 3, cd: 6,
    when: [cold, stage(1)],
    text: 'The chair by the dead hearth is warm. The seat is dented, and the warmth is going out of it even as you touch it. Nobody has been here but you.',
    choices: [
      {
        label: 'Sit in it', risk: 'uncertain',
        outcomes: [
          { w: 4, text: 'You sit. For a moment you are almost comfortable. Then you see your hands have gone grey with cold, and you get up quickly.', fx: [st('warmth', -8), st('mind', -4), set('dark_chair_warm')] },
          { w: 2, text: 'You sit, and feel the shape of someone much thinner already sitting there, under you. You are on your feet before you have thought about it.', fx: [st('mind', -8), tense(6), set('dark_chair_warm')] },
        ],
      },
      { label: 'Turn the chair to the wall', text: 'You turn it to face the wall. Later you find it turned back towards the hearth, as if someone wanted to watch a fire that is not there.', fx: [mark('chair_turned'), st('mind', -3), set('dark_chair_warm')] },
      relight('You get a fire going. When you look round, the chair is only a chair, cold as the rest of the room was.', [['mind', 2]]),
    ],
  },

  // =================================================================== STAGE 2: IT IS INSIDE
  {
    id: 'dark.lodger', title: 'The Lodger', trig: 'night', cat: 'dark', beats: ['danger', 'suspense'], w: 5, cd: 4,
    when: [cold, stage(2), woke()],
    onEnter: [snd('breath'), tense(10)],
    text: 'You are lying on your side, facing the wall, and you wake because the mattress has sunk behind you. Something has lain down at your back, between you and the room, and fitted itself to the shape of you: shoulders, spine, the backs of your knees. It did it very carefully. It is colder than the room, and it is not breathing.',
    choices: [
      {
        label: 'Lie still until it goes', risk: 'risky',
        outcomes: [
          { w: 4, text: 'It stays until grey light. When it gets up, the bed rises slowly, and the cold goes with it. You have not slept at all.', fx: [st('rest', -12), st('mind', -8), note('dark_lodger')] },
          { w: 3, text: 'Late in the night it lays an arm over you. It has too many fingers. When it is gone, something of you has gone with it.', fx: [hurt('hollowed'), st('mind', -6), st('rest', -6), note('dark_lodger')] },
          { w: 2, text: 'It shifts closer, and you feel something rake slowly down your back, as if testing what you are made of.', fx: [hurt('claw'), st('health', -6), st('mind', -8), note('dark_lodger')] },
        ],
      },
      {
        label: 'Turn over and face it', risk: 'risky',
        outcomes: [
          { w: 3, text: 'Nothing there. Only a long dent in the bedding, stiff with cold where it lay.', fx: [st('mind', -6), tense(5), note('dark_lodger'), sleepOn(0.5)] },
          { w: 3, text: 'You turn. It turns too, so that it stays behind you. Whichever way you turn, it stays behind you, until you get out of the bed.', fx: [st('mind', -10), st('rest', -6), note('dark_lodger')] },
          { w: 2, text: 'For an instant there is a face very close to yours, eyes shut. Then the bed is empty, and four lines across your arm are bleeding.', fx: [hurt('claw'), st('health', -5), st('mind', -10), note('dark_lodger')] },
        ],
      },
      {
        label: 'Reach for a light', needs: [hasTag('light')], hint: 'You have nothing to light.', risk: 'uncertain',
        outcomes: [
          { w: 5, text: 'You find the light and get it going. The bed behind you is empty and still cold. You keep the light close until it is day.', fx: [st('mind', -3), tense(-4), note('dark_lodger'), sleepOn(0.5)] },
          { w: 2, text: 'The light takes three tries. When it catches, the bed is empty, and long wet marks run across the boards and under it.', fx: [st('mind', -7), mark('puddle'), note('dark_lodger'), sleepOn(0.4)] },
        ],
      },
      relight('You get out of bed without looking back and get a fire going. When the flames are up, the bed is empty, and the dent in it is slowly filling in.', [['mind', -2]]),
    ],
  },
  {
    id: 'dark.cold_guest', title: 'The Cold Guest', trig: 'night', cat: 'dark', beats: ['danger', 'suspense'], w: 5, cd: 4,
    when: [cold, stage(2)],
    onEnter: [cue('figure'), tense(9)],
    text: [
      { if: [flag('dark_guest_hands')], t: 'The guest is back in the chair by the dead hearth. It holds up its hands to show you: two of the fingers are pink and warm now, and they are yours. "More," it says, pleasantly.' },
      { if: [flag('dark_chair_warm')], t: 'The chair by the hearth is not empty tonight. Someone thin and grey sits in it, coat buttoned wrong, hands held out to the cold grate. "It has gone out," it says. "Would you warm my hands?"' },
      { t: 'Someone is sitting in the chair by the dead hearth: thin, grey, a coat buttoned wrong, hands held out to the cold grate. "It has gone out," it says. "Would you warm my hands? Yours are warm."' },
    ],
    choices: [
      {
        label: 'Give it your hands', risk: 'risky',
        outcomes: [
          { w: 4, text: 'Its fingers close over yours. The cold goes into your hands and up to the elbows. "Thank you," it says, and the chair is empty. Your fingers stay white.', fx: [hurt('frostbite'), set('dark_guest_hands'), st('warmth', -15), st('mind', -6), note('dark_guest')] },
          { w: 2, text: 'It holds your hands a long time. When it lets go you cannot feel them, and you cannot remember its face, or your mother\'s.', fx: [hurt('frostbite'), hurt('hollowed'), set('dark_guest_hands'), st('warmth', -20), note('dark_guest')] },
        ],
      },
      { label: 'Refuse it', text: '"No." It nods, as if it expected that, and stays in the chair with its hands to the grate until the window goes grey. You do not sleep.', fx: [st('rest', -12), st('mind', -6), note('dark_guest')] },
      {
        label: 'Burn a book in the grate for it', needs: [hasTag('book'), canLight()], hint: 'You need a book and a flame.', time: 10,
        text: 'You tear out the pages and light them in the grate. The guest watches the little fire very closely. Then it stands, buttons its coat right, and goes out through the shut door.',
        fx: [takeTag('book'), st('mind', -3), tense(-6), note('dark_guest')],
      },
      relight('You lay a fire under its outstretched hands. When the flames come up, the chair is empty, and the seat is grey with ash.', [['mind', -1]]),
    ],
  },
  {
    id: 'dark.rime_name', title: 'The Whole Name', trig: 'night', cat: 'dark', beats: ['danger', 'suspense'], w: 5, cd: 3,
    when: [cold, stage(2), flag('dark_rime_begun')],
    onEnter: [tense(8)],
    text: [
      { if: [woke()], t: 'You wake facing the window. The writing in the ice on the inside of the glass is finished: a whole name, in neat old letters. You know it is yours the way you know your own hand.' },
      { t: 'The writing in the ice on the inside of the window is finished: a whole name, in neat old letters. You know it is yours the way you know your own hand.' },
    ],
    choices: [
      {
        label: 'Say it aloud', risk: 'risky',
        outcomes: [
          { w: 3, text: 'You say it. It fits your mouth exactly. Far off outside, something says it after you, slowly, learning it.', fx: [hurt('marked'), st('mind', -10), unset('dark_rime_begun'), note('dark_rime')] },
          { w: 2, text: 'You say it, and for a moment you remember a house, a door, and a walk into the trees. Then it is gone, and the glass is clear.', fx: [st('mind', -6), st('rest', -4), unset('dark_rime_begun'), note('dark_rime')] },
        ],
      },
      {
        label: 'Wipe it off with your hand', risk: 'uncertain',
        outcomes: [
          { w: 3, text: 'The ice comes away under your palm, and the name comes with it, onto your skin. It burns there for an hour before it fades.', fx: [st('warmth', -8), st('mind', -4), unset('dark_rime_begun'), note('dark_rime')] },
          { w: 2, text: 'Your palm sticks to the glass. When you tear it free, two fingertips stay behind white and dead.', fx: [hurt('frostbite'), st('mind', -5), unset('dark_rime_begun'), note('dark_rime')] },
        ],
      },
      { label: 'Rub ash over the glass', needs: [has('ash')], hint: 'You have no ash put by.', text: 'You rub a handful of ash over the letters until the glass is grey. Under the ash, the name is gone.', fx: [take('ash'), st('mind', -1), tense(-4), unset('dark_rime_begun'), note('dark_rime')] },
      { label: 'Scatter salt along the sill', needs: [hasTag('salt')], hint: 'You have no salt.', text: 'The letters nearest the salt run first, then the rest, until there is only water running down the glass.', fx: [takeTag('salt'), st('mind', -1), tense(-4), unset('dark_rime_begun'), note('dark_rime')] },
      { label: 'Turn your back on it', text: 'You turn your back on the window. All night you can feel the name there behind you. When it is light, it is still there, and so are you.', fx: [st('mind', -7), st('rest', -5)] },
    ],
  },
  {
    id: 'dark.ash_hands', title: 'Hands in the Ash', trig: 'night', cat: 'dark', beats: ['danger', 'suspense'], w: 4, cd: 4,
    when: [cold, stage(2)],
    onEnter: [snd('scratch'), tense(9)],
    text: [
      { if: [woke()], t: 'A sound wakes you, like someone sifting flour. The cold ash in the grate is moving. Two long grey hands rise out of it and feel along the hearthstone, towards the wood stacked by the hearth, and towards you.' },
      { t: 'A sound from the grate, like someone sifting flour. The cold ash is moving. Two long grey hands rise out of it and feel along the hearthstone, towards the wood stacked by the hearth, and towards you.' },
    ],
    choices: [
      {
        label: 'Pull the wood out of reach', risk: 'risky',
        outcomes: [
          { w: 3, text: 'You get the wood clear. The hands feel over the empty stone for a while, patiently. Then they fold together and sink.', fx: [st('mind', -4), note('dark_ashmother')] },
          { w: 4, text: 'You drag the logs away. The fingers find your wrist instead, very cold, and squeeze once, hard, before they sink back into the ash.', fx: [hurt('frostbite'), st('health', -5), st('mind', -6), note('dark_ashmother')] },
          { w: 2, text: 'The hands are quicker. They take two logs down into the ash with them, and the ash closes flat over them.', fx: [takeTag('log', 2), st('mind', -5), note('dark_ashmother')] },
        ],
      },
      { label: 'Let them take what they want', text: 'They take two logs from the stack and draw them down into the ash, which closes over them without a sound. It is only wood, you tell yourself.', fx: [takeTag('log', 2), st('mind', -5), note('dark_ashmother')] },
      {
        label: 'Strike a light over them', needs: [canLight()], hint: 'You have nothing to make a flame with.', risk: 'uncertain',
        outcomes: [
          { w: 4, text: 'In the flare of light the hands draw back into the ash, quick as eels. They do not come up again tonight.', fx: [st('mind', -2), tense(-4), note('dark_ashmother')] },
          { w: 2, text: 'They flinch back, then come again, slower. One brushes your knuckles. Where it touched, the skin has gone grey and numb.', fx: [hurt('frostnip'), st('mind', -6), note('dark_ashmother')] },
        ],
      },
      relight('You lay wood straight onto the moving ash and get it going. Under the grate something lets out a long sigh, and the ash lies still.', [['mind', -3]]),
    ],
  },
  {
    id: 'dark.ajar', title: 'The Open Door', trig: 'cabin', cat: 'dark', beats: ['suspense', 'unease'], w: 4, cd: 5,
    when: [cold, stage(2)],
    onEnter: [snd('creak'), tense(6)],
    text: 'The door is standing open a hand\'s width. You shut it; you remember shutting it. Wet bare footprints, long and narrow, come in over the threshold and across the boards. None go back out.',
    choices: [
      {
        label: 'Follow the prints', risk: 'risky',
        outcomes: [
          { w: 3, text: 'They go to the bed and stop. You lift the bedding. Nothing. But the boards under the bed are wet, in the shape of someone lying curled up.', fx: [st('mind', -7), mark('puddle'), note('dark_lodger')] },
          { w: 2, text: 'They go under the bed. You crouch to look. Something in the dark under there pulls back, slowly, out of sight.', fx: [st('mind', -10), tense(8), note('dark_lodger')] },
          { w: 2, text: 'They end at the cold hearth, where a whole hand is pressed deep into the ash. Your stores have been gone through, and food is missing.', fx: [takeTag('preserved'), st('mind', -6), note('dark_ashmother')] },
        ],
      },
      { label: 'Wipe up the prints and shut the door', time: 15, text: 'You wipe up the prints and shut the door and wedge it. When you have finished, the boards are wet again in one place, beside the bed.', fx: [mark('puddle'), st('mind', -4)] },
      { label: 'Leave the door open', text: 'You leave it as it is. The cold comes in steadily, and for a long while you cannot shake the feeling that someone is staying with you.', fx: [st('warmth', -10), st('mind', -5)] },
    ],
  },
  // =================================================================== STAGE 3: THE CABIN TURNS ON YOU
  {
    id: 'dark.wake_outside', title: 'Outside', trig: 'night', cat: 'dark', beats: ['danger'], w: 5, cd: 4,
    when: [cold, stage(3), woke()],
    onEnter: [cue('figure'), tense(12)],
    text: 'You wake standing up. You are outside, barefoot, at the edge of the clearing. The cabin is dark behind you and the trees are very close in front. You do not remember the door.',
    choices: [
      {
        label: 'Walk back to the cabin', risk: 'risky',
        outcomes: [
          { w: 3, text: 'You walk back steadily without looking behind you. Your feet ache with cold for an hour, but you get the door shut.', fx: [st('warmth', -18), st('mind', -5), note('dark_cold_house')] },
          { w: 4, text: 'The cabin takes a long time to get nearer. When you reach the door your feet have no feeling in them at all.', fx: [st('warmth', -25), hurt('frostbite'), st('mind', -6), note('dark_cold_house')] },
          { w: 2, text: 'Halfway back you hear steps in the trees keeping pace with yours. You run, and fall at the door, and split your knee open on the step.', fx: [st('warmth', -20), hurt('cut'), st('mind', -8), note('dark_cold_house')] },
        ],
      },
      {
        label: 'Look into the trees first', risk: 'risky',
        outcomes: [
          { w: 3, text: 'Between the trunks, rows of people stand facing the cabin, very still, as if waiting for a train. You walk backwards all the way to the door.', fx: [st('warmth', -22), st('mind', -12), tense(8), note('dark_kindred')] },
          { w: 2, text: 'Nothing there. Then you see your own bare footprints going into the trees, a long way, and none coming back.', fx: [st('warmth', -20), st('mind', -10), hurt('hollowed'), note('dark_cold_house')] },
          { w: 2, text: 'Only trees. You look until your teeth are chattering, then go in.', fx: [st('warmth', -16), st('mind', -4)] },
        ],
      },
      {
        label: 'Run for the door', risk: 'uncertain',
        outcomes: [
          { w: 4, text: 'You run and slam the door behind you. Your feet are cut and numb, but you are inside.', fx: [st('warmth', -14), hurt('cut'), st('mind', -5)] },
          { w: 2, text: 'You run, and fall hard on the frozen ruts. Your shoulder takes your weight, badly.', fx: [st('warmth', -16), hurt('shoulder'), st('mind', -5)] },
        ],
      },
    ],
  },
  {
    id: 'dark.mossback', title: 'The North Wall Gives', trig: 'night', cat: 'dark', beats: ['danger'], w: 4, cd: 5,
    when: [cold, stage(3)],
    onEnter: [cue('shake'), snd('creak'), tense(12)],
    text: [
      { if: [woke()], t: 'A deep grinding wakes you. The logs of the north wall are bowing inward. Moss sifts down between them, and through the gap comes a smell of cold stone. Something enormous is leaning on your house.' },
      { t: 'A deep grinding from the north wall. The logs are bowing inward. Moss sifts down between them, and through the gap comes a smell of cold stone. Something enormous is leaning on your house.' },
    ],
    choices: [
      {
        label: 'Brace the wall with your back', risk: 'risky',
        outcomes: [
          { w: 2, text: 'It holds, and so do you. In the end the weight eases off, as if whatever it is has fallen asleep against the logs.', fx: [st('rest', -10), dmg('walls', -4), mark('moss'), note('night_wall')] },
          { w: 3, text: 'You push back. The logs grind against your spine for an hour. Then the weight goes, and you sit down shaking, and your shoulder will not lift.', fx: [st('rest', -12), st('health', -6), hurt('shoulder'), dmg('walls', -6), mark('moss'), note('night_wall')] },
          { w: 3, text: 'It leans harder. A log splits with a crack like a shot, and the broken end catches you across the ribs.', fx: [st('health', -12), st('mind', -6), dmg('walls', -10), mark('moss'), note('night_wall')] },
        ],
      },
      {
        label: 'Strike at it through the gap', needs: [armed(1)], hint: 'You have nothing to strike with.', risk: 'risky',
        outcomes: [
          { w: 3, text: 'You hit something like cold rock under fur. It shifts away with a long sound like a landslide, and is gone into the trees.', fx: [dmg('walls', -5), st('mind', -4), note('night_wall')] },
          { w: 3, text: 'It wakes. A long arm comes through the gap and drags its claws across you before you can pull back.', fx: [hurt('claw'), st('health', -10), dmg('walls', -12), st('mind', -8), note('night_wall')] },
        ],
      },
      { label: 'Stand on the table away from the wall and keep still', text: 'You keep still on the table until the grinding stops. In the morning there is a bulge in the north wall that was not there before.', fx: [dmg('walls', -10), mark('moss'), st('mind', -6), st('rest', -8), note('night_wall')] },
      relight('You get a fire going. At the first flames the grinding stops, and something very heavy moves off the wall and away, slowly, into the trees.', [['mind', -2]]),
    ],
  },
  {
    id: 'dark.kindred', title: 'The Ones Who Walked', trig: 'night', cat: 'dark', beats: ['danger', 'suspense'], w: 4, cd: 6, visit: 'door',
    when: [cold, stage(3)],
    onEnter: [cue('figure'), tense(10)],
    text: [
      { if: [woke()], t: 'A soft knock wakes you. Through the window: people standing in the clearing, dozens, in October clothes, all facing your cabin. A woman stands at the door. "It has gone out here too," she says. "Can we sit with you?"' },
      { t: 'Through the window: people standing in the clearing, dozens, in October clothes, all facing your cabin. A woman knocks softly. "It has gone out here too," she says through the wood. "Can we sit with you?"' },
    ],
    choices: [
      {
        label: 'Let her in', risk: 'risky',
        outcomes: [
          { w: 3, text: 'She sits on the floor by the cold hearth, and the others come in behind her until the room smells of dead leaves. When it is light they are gone, and so is your food.', fx: [hurt('hollowed'), takeTag('preserved', 2), st('mind', -10), note('dark_kindred')] },
          { w: 2, text: 'She holds your face in her cold hands, looking hard at you. "Not you," she says, disappointed, and they all go back into the trees.', fx: [st('mind', -8), st('warmth', -10), note('dark_kindred')] },
        ],
      },
      { label: 'Tell them there is no fire', text: '"There is no fire," you say. Outside, every head turns to the treeline at once, and they walk back into the trees together.', fx: [st('mind', -6), tense(4), note('dark_kindred')] },
      { label: 'Say nothing until they go', text: 'You say nothing. She asks twice more. When the clearing is empty at last, every pane of the window has a breath-mark on it, at head height.', fx: [st('mind', -5), st('rest', -8), note('dark_kindred')] },
      relight('As the flames come up, the people in the clearing shield their eyes, all at once, and go back into the trees as if they had remembered something.', [['mind', -2]]),
    ],
  },
  {
    id: 'dark.reflection', title: 'The Other Room', trig: 'night', cat: 'dark', beats: ['suspense', 'unease'], w: 3, cd: 6,
    when: [cold, stage(3)],
    onEnter: [tense(8)],
    text: 'In the black window you see the room reflected, and in the reflection the fire is lit. Your reflection sits beside it, warm, and looks up at you before you have moved.',
    choices: [
      {
        label: 'Go closer to the glass', risk: 'risky',
        outcomes: [
          { w: 3, text: 'Your reflection comes to the glass too and lays its hand flat on it. The glass is warm. When you pull your hand away, it leaves its own hand there.', fx: [hurt('hollowed'), st('mind', -8), note('dark_cold_house')] },
          { w: 2, text: 'It mouths a name at you, slowly, so you can learn it.', fx: [hurt('marked'), st('mind', -8), note('dark_cold_house')] },
          { w: 2, text: 'It turns back to its fire and ignores you. You stand in the cold a long time, wishing you were it.', fx: [st('mind', -6), st('warmth', -6)] },
        ],
      },
      { label: 'Turn your back on the window', text: 'You turn away. Behind you, quite clearly, comes the crackle of a fire that is not there.', fx: [st('mind', -5)] },
      relight('You light your own fire. In the window the two rooms match again, and your reflection moves only when you do.', [['mind', 2]]),
    ],
  },
  {
    id: 'dark.ash_mother', title: 'The Ash-Mother', trig: 'night', cat: 'dark', beats: ['danger'], w: 4, cd: 5,
    when: [cold, stage(3)],
    onEnter: [snd('scratch'), tense(12)],
    text: 'The cold ash in the grate heaves and parts, and she climbs out: tall, stooping under the lintel, grey ash in the shape of a woman. She looks round your dark house as if it were already hers.',
    choices: [
      { label: 'Give her your food', needs: [hasTag('preserved')], hint: 'You have no stored food to give.', text: 'She takes it in her grey hands and it crumbles to ash. She nods once, steps back into the grate, and folds down out of sight.', fx: [takeTag('preserved', 2), st('mind', -4), note('dark_ashmother')] },
      {
        label: 'Stand in her way', risk: 'risky',
        outcomes: [
          { w: 2, text: 'She stops, looks down at you for a long time, then turns and folds herself back into the grate.', fx: [st('mind', -6), note('dark_ashmother')] },
          { w: 3, text: 'She walks through you. For an instant your mouth and lungs are full of cold ash, and you are on your knees choking as she goes up the chimney.', fx: [st('health', -15), hurt('bones'), st('mind', -8), note('dark_ashmother')] },
          { w: 2, text: 'She reaches into your chest as if into a cupboard and takes something warm out of it.', fx: [st('health', -12), hurt('hollowed'), st('mind', -8), note('dark_ashmother')] },
        ],
      },
      { label: 'Let her look round', text: 'She walks the room touching things: the bed, the shelf, your coat. Everything she touches stays grey and cold. She takes some of your food with her.', fx: [takeTag('preserved'), mark('ash_prints'), st('warmth', -10), st('mind', -6), note('dark_ashmother')] },
      relight('You set a flame to the ash at her feet. She steps back into the fire as it catches and is gone, and for a moment the flames burn blue.', [['mind', -2]]),
    ],
  },

  // =================================================================== STAGE 4: THE LISTENER COMES
  // Every visit has a desperate choice that can kill, and a costly way through: blood, a book, a board off the door,
  // your food. Only lighting the fire ends the nights.
  {
    id: 'dark.listener_door', title: 'Listening', trig: 'night', cat: 'dark', beats: ['danger'], w: 6, cd: 2,
    when: [cold, stage(4)],
    onEnter: [snd('silence'), tense(15)],
    text: 'There is no sound at all, not even your own heart. Then you feel it through the door: something on the other side, very large, pressed close to the wood, listening for you to breathe.',
    choices: [
      {
        label: 'Hold your breath and wait', risk: 'desperate',
        outcomes: [
          { w: 3, text: 'You hold it until your sight goes red at the edges. At the last moment, the thing at the door moves on.', fx: [st('mind', -12), st('health', -8), note('dark_hunted')] },
          { w: 2, text: 'Your lungs give out and you gasp aloud, and nothing happens. The silence goes on until it is light, and some of you goes with it.', fx: [st('mind', -15), st('rest', -10), hurt('hollowed'), note('dark_hunted')] },
          { w: 2, text: 'You last a long time. Not long enough. The breath goes out of you with a sound, and the door bows inward.', fx: [die('listened')] },
        ],
      },
      { label: 'Cut your palm and bleed on the threshold', needs: [hasTag('blade')], hint: 'You have nothing to cut with.', text: 'You cut your palm and let it drip along the threshold, the old way. The weight against the door eases, slowly, and goes.', fx: [hurt('cut'), st('health', -10), st('mind', -6), note('dark_hunted')] },
      { label: 'Burn a book page by page at the door', needs: [hasTag('book'), canLight()], hint: 'You need a book and a flame.', time: 30, text: 'You light the pages one at a time and hold them to the crack under the door. With each page the silence lifts a little. By the last one it is gone.', fx: [takeTag('book'), st('mind', -5), note('dark_hunted')] },
      { label: 'Break a board off the door and burn it', needs: [canLight()], hint: 'You have nothing to make a flame with.', time: 20, text: 'You wrench a board off the inside of the door and get it burning in the grate. As it takes, sound comes back all at once: your heart, the creak of the roof.', fx: [dmg('door', -12), fireAdd(12), st('mind', -3), note('dark_hunted')] },
      relight('You get a fire going with shaking hands. The silence breaks like ice on a pond, and the thing at the door is gone.', [['mind', -3]]),
    ],
  },
  {
    id: 'dark.listener_room', title: 'The Corner', trig: 'night', cat: 'dark', beats: ['danger'], w: 6, cd: 2,
    when: [cold, stage(4)],
    onEnter: [snd('silence'), cue('shadow'), tense(15)],
    text: 'The silence is inside now. In the far corner, past the end of the bed, the dark is thicker than it should be, and it is turned towards you.',
    choices: [
      {
        label: 'Keep perfectly still', risk: 'desperate',
        outcomes: [
          { w: 3, text: 'You do not move until the window turns grey. The corner thins out, and is only a corner.', fx: [st('rest', -15), st('mind', -12), note('dark_hunted')] },
          { w: 2, text: 'You keep still, but it comes closer anyway, near enough that you feel cold on your face. Then it turns aside.', fx: [hurt('hollowed'), st('mind', -12), note('dark_hunted')] },
          { w: 2, text: 'Your foot moves on the boards with the smallest scrape. The corner comes for you.', fx: [die('listened')] },
        ],
      },
      { label: 'Push your food across the floor to it', needs: [hasTag('preserved')], hint: 'You have no stored food.', text: 'You slide your food across the boards into the corner. It goes into the dark and does not come back. The silence eases enough for you to hear yourself swallow.', fx: [takeTag('preserved', 2), st('mind', -5), note('dark_hunted')] },
      { label: 'Cut your palm and bleed for it', needs: [hasTag('blade')], hint: 'You have nothing to cut with.', text: 'You cut your palm and hold it out towards the corner, dripping. The dark leans in, as if smelling it. Then it thins, and is gone.', fx: [hurt('cut'), st('health', -10), st('mind', -6), note('dark_hunted')] },
      relight('You get a fire going without taking your eyes off the corner. The light reaches it, and there is nothing there but the wall.', [['mind', -3]]),
    ],
  },
  {
    id: 'dark.latch', title: 'The Latch', trig: 'night', cat: 'dark', beats: ['danger'], w: 5, cd: 2,
    when: [cold, stage(4)],
    onEnter: [snd('voice'), tense(15)],
    text: 'You are standing at the door with your hand on the latch, and you do not remember getting up. Outside, very softly, many voices are saying that it is warm in the trees, and that everyone is there.',
    choices: [
      {
        label: 'Open the door and go to them', risk: 'desperate',
        outcomes: [
          { w: 3, text: 'You lift the latch.', fx: [die('taken')] },
          { w: 3, text: 'You step out, and the cold hits you hard enough to wake you. You are on the step on your knees. You crawl back in and shut the door.', fx: [st('warmth', -25), hurt('frostbite'), st('mind', -10), note('dark_hunted')] },
        ],
      },
      {
        label: 'Take your hand off the latch', risk: 'risky',
        outcomes: [
          { w: 3, text: 'It takes everything you have. Your fingers come away one at a time. You sit with your back to the door until it is light.', fx: [st('mind', -12), st('rest', -10), note('dark_hunted')] },
          { w: 2, text: 'You let go, and your hand goes back to the latch by itself, twice, before the voices give up.', fx: [st('mind', -15), hurt('hollowed'), note('dark_hunted')] },
        ],
      },
      { label: 'Cut your palm and press it to the latch', needs: [hasTag('blade')], hint: 'You have nothing to cut with.', text: 'The pain wakes you all the way. The voices outside stop, offended, and you hear them walk away.', fx: [hurt('cut'), st('health', -8), st('mind', -6), note('dark_hunted')] },
      relight('You turn from the door and get a fire going. Outside, the voices stop in the middle of a word.', [['mind', -3]]),
    ],
  },
  {
    id: 'dark.guest_returns', title: 'The Guest Stays', trig: 'night', cat: 'dark', beats: ['danger'], w: 6, cd: 3,
    when: [cold, stage(4), flag('dark_guest_hands')],
    onEnter: [tense(14)],
    text: 'The Cold Guest is lying on your bed, very still, warm pink hands folded on its chest. Your hands. "It is my house now," it says, without opening its eyes. "You can stay if you are quiet."',
    choices: [
      {
        label: 'Drag it out of the bed', risk: 'desperate',
        outcomes: [
          { w: 3, text: 'It weighs no more than paper. You throw it at the door and it is gone, and your arms ache with cold to the shoulder.', fx: [hurt('frostbite'), st('health', -10), unset('dark_guest_hands'), note('dark_guest')] },
          { w: 2, text: 'It sits up and lays its hands on your face, and the warmth goes out of you like water down a drain.', fx: [st('health', -20), st('warmth', -25), hurt('bones'), note('dark_guest')] },
          { w: 2, text: 'It takes hold of your wrists with your own warm fingers, and it does not let go.', fx: [die('guest')] },
        ],
      },
      {
        label: 'Lie down on the floor beside it', risk: 'risky',
        outcomes: [
          { w: 3, text: 'All night it breathes slow and warm, and you shake on the boards. When it is light it is gone, and so is the feeling in your feet.', fx: [hurt('frostbite'), st('warmth', -20), st('rest', -6), note('dark_guest')] },
          { w: 2, text: 'When you wake it is gone, and you cannot remember what your own hands used to look like.', fx: [hurt('hollowed'), st('mind', -10), note('dark_guest')] },
        ],
      },
      {
        label: 'Light the fire for it', needs: [canLight(), hasTag('log')], hint: 'You need a flame and a log.', time: 10,
        text: 'You get a fire going. The guest sits up at once, staring at the flames. It goes and sits by them, and by the time the logs are burning well it is only a heap of ash in the chair.',
        fx: [takeTag('log'), fireAdd(15), tense(-6), unset('dark_guest_hands'), note('dark_guest')],
      },
    ],
  },
  {
    id: 'dark.ninth_dark', title: 'Walking the Ring', trig: 'night', cat: 'dark', beats: ['danger'], w: 5, cd: 3,
    when: [cold, stage(4), v('hearths', '>=', 1)],
    onEnter: [snd('silence'), tense(14)],
    text: 'In the silence you see them as clearly as on the map: your fires round the ring, small and far. Something is walking from one to the next, the long way round, towards here.',
    choices: [
      { label: 'Let it have one of the far fires', text: 'You think of one of the fires, and let it go. Far off, it goes out. The walking stops for tonight.', fx: [set('dark_ring_give'), st('mind', -8), note('dark_hunted')] },
      {
        label: 'Make it come here instead', risk: 'desperate',
        outcomes: [
          { w: 3, text: 'It comes. All night it walks round the cabin, and you walk round inside with it, wall to wall. When it is light, it goes.', fx: [st('rest', -20), st('mind', -15), st('health', -8), note('dark_hunted')] },
          { w: 2, text: 'It comes as far as the clearing and stops. When it is light, all your stacked logs have gone to grey ash.', fx: [takeTag('log', 6), st('mind', -10), note('dark_hunted')] },
          { w: 2, text: 'It comes, and it finds a way in.', fx: [die('listened')] },
        ],
      },
      relight('You get the ninth fire going. Far off round the ring, the walking stops, and turns, and goes back the way it came.', [['mind', 2]]),
    ],
  },

  // =================================================================== HOMECOMINGS: the fire went dark while you were away
  {
    id: 'dark.home_moved', title: 'Things Moved', trig: 'home', cat: 'dark', beats: ['unease'], w: 5, cd: 1,
    when: [cold, stage(1), below(2)],
    text: 'Nothing is where you left it. Every chair is a hand\'s width from its place. The bed has been made, neatly, the way someone else makes a bed.',
    choices: [
      { label: 'Put everything back', time: 10, text: 'You put every chair back where it belongs and pull the bed apart. Your hands will not stop shaking.', fx: [st('mind', -3), note('dark_cold_house')] },
      { label: 'Leave it as it is', text: 'You leave it. All evening you keep catching sight of the room, and every time it looks like someone else\'s.', fx: [st('mind', -5), note('dark_cold_house')] },
    ],
  },
  {
    id: 'dark.home_frost', title: 'Colder Inside', trig: 'home', cat: 'dark', beats: ['unease', 'suspense'], w: 5, cd: 1,
    when: [cold, stage(2), below(3)],
    onEnter: [tense(6)],
    text: 'The cabin is colder inside than out. There is ice on the inside of the window, and a row of small grey handprints runs along the wall at the height of a child.',
    choices: [
      { label: 'Check your stores', text: 'Some of the food is gone, and what is left has gone soft and grey.', fx: [takeTag('preserved'), mark('frost_inside'), st('mind', -5), note('dark_cold_house')] },
      relight('You get the fire going before you take your coat off. The handprints fade as the room warms, the nearest ones first.', [['mind', 1]]),
    ],
  },
  {
    id: 'dark.home_occupant', title: 'Someone Home', trig: 'home', cat: 'dark', beats: ['danger', 'suspense'], w: 5, cd: 1,
    when: [cold, stage(3), below(4)],
    onEnter: [cue('figure'), tense(10)],
    text: 'Before the door is fully open you know the cabin is not empty. Something is sitting on your bed in the dark, facing the door. It has been waiting for you.',
    choices: [
      {
        label: 'Go in anyway', risk: 'risky',
        outcomes: [
          { w: 3, text: 'It stands as you come in, walks past you and out of the door, and is gone. Where it sat, the bed is grey with ash.', fx: [st('mind', -8), mark('ash_prints'), note('dark_lodger')] },
          { w: 2, text: 'It does not move until you are close. Then it reaches out and draws its nails down your arm, slowly, and leaves.', fx: [hurt('claw'), st('health', -6), st('mind', -10), note('dark_lodger')] },
        ],
      },
      { label: 'Wait on the step until it goes', time: 60, text: 'You wait an hour on the step in the cold. When you look again, the bed is empty.', fx: [st('warmth', -12), st('mind', -6), note('dark_lodger')] },
      { label: 'Throw salt in ahead of you', needs: [hasTag('salt')], hint: 'You have no salt.', text: 'Something hisses in the dark. When you look again, the bed is empty and the salt on the boards has gone grey.', fx: [takeTag('salt'), st('mind', -2), note('dark_lodger')] },
    ],
  },
  {
    id: 'dark.home_taken', title: 'It Does Not Know You', trig: 'home', cat: 'dark', beats: ['danger'], w: 5, cd: 1,
    when: [cold, stage(4)],
    onEnter: [snd('silence'), tense(14)],
    text: 'The door will not open. It is not locked: it is held. From inside comes slow breathing, and the cabin smells of cold ash and dead leaves. Your house does not know you any more.',
    choices: [
      { label: 'Burn a log on the doorstep', needs: [canLight(), hasTag('log')], hint: 'You need a flame and a log.', time: 20, text: 'You get a small fire going on the step. When it is burning well, the door swings open by itself, and the breathing inside stops.', fx: [takeTag('log'), st('mind', -5), note('dark_hunted')] },
      { label: 'Cut your palm and press it to the door', needs: [hasTag('blade')], hint: 'You have nothing to cut with.', text: 'You press your bleeding palm flat to the wood. The door gives under it, as if it has remembered whose it is.', fx: [hurt('cut'), st('health', -10), st('mind', -6), note('dark_hunted')] },
      { label: 'Wait on the step until it lets you in', time: 120, text: 'You wait two hours on the step, shaking. At last the breathing stops, and the latch lifts by itself.', fx: [st('warmth', -25), st('mind', -10), note('dark_hunted')] },
      {
        label: 'Force your way in', risk: 'desperate',
        outcomes: [
          { w: 3, text: 'You put your shoulder to it and the door gives all at once. The room is empty, and colder than anywhere you have ever been.', fx: [st('mind', -12), hurt('bones'), note('dark_hunted')] },
          { w: 2, text: 'The door does not give. Your shoulder does. In the end it opens on its own, when it is ready.', fx: [hurt('shoulder'), st('mind', -10), note('dark_hunted')] },
          { w: 2, text: 'The door gives, and something takes you by both wrists and pulls you in, into a dark that goes back much further than your cabin does.', fx: [die('taken')] },
        ],
      },
    ],
  },
];

