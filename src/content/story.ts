// Authored spine: the basement, the endings that begin at the cabin, the unique-item scenes, and a few fixed beats.
import {
  all, any, at, cue, day, ending, feature, fire, flag, give, has, inc, learn, lowMind, noflag, not, note, npc, phase, residents,
  set, setWx, snd, st, stat, take, tense, v, wx, later, hasTag, bondUp, dmg, mark,
} from '../engine/dsl';
import type { Encounter, JournalEntry, Scene } from '../engine/types';

export const journal: JournalEntry[] = [
  { id: 'story_passage', tab: 'place', title: 'The keepers\' passage', text: 'Behind the fireplace stone a passage runs a short way into the hill. Niches. A tally of keepers scratched in the rock. The last scratch is fresh.' },
  { id: 'story_cassette_voice', tab: 'question', title: 'The voice on the tape', text: 'A child counting. Between the numbers, someone much older, counting with her, a half-beat behind.' },
  { id: 'story_notebook', tab: 'question', title: 'Tomorrow\'s entry', text: 'The red notebook said what the weather would do, and it did. It also said: "He looks out of the window at dusk." I had not meant to. I did.' },
  { id: 'story_feast', tab: 'fact', title: 'A full table', text: 'Five of us at one table in midwinter, and the fire high. Nobody said grace. Nobody needed to.' },
];

export const scenes: Scene[] = [
  // ------------------------------------------------------------- the basement
  {
    id: 'story.basement', kind: 'cellar', title: 'Under the cabin',
    text: [
      { if: [v('hearths', '>=', 8)], t: 'The slab is hot as a loaf from the oven. Round it, eight cups in the stone are waiting, and in the dark of the room you can feel eight directions like eight held breaths.' },
      { if: [flag('know_ledger')], t: 'The ninth fireplace stone, dark and warm, with eight shallow cups cut round it. The record book\'s reading stand. The mouth of the passage.' },
      { t: 'A round room walled in river stone. In the centre, directly beneath your own fireplace, a slab of dark rock, warm as a sleeping animal. Eight shallow cups are cut round its edge. On a reading stand, a book.' },
    ],
    choices: [
      {
        label: 'Open the book on the reading stand', once: true, time: 40,
        text: 'A record book. Date, fuel, who kept watch. Two hundred years, hand after hand. The last line is a date in October with no name after it. Under the cover, in a silver box lined with red felt: one match.',
        fx: [give('keeper_ledger'), give('last_match'), set('know_ledger'), set('know_ember'), learn('ember_pot'), set('know_hearth_houses'), note('ledger_read'), note('ninth_stone'), note('nine_hearths'), st('mind', -3)],
      },
      {
        label: 'Lay your hand on the stone', time: 5,
        text: [
          { if: [v('hearths', '>=', 8)], t: 'It hums in your wrist bones. All eight are burning. It wants the ninth thing now, which is a decision.' },
          { if: [v('hearths', '>=', 4)], t: 'Warm, and under the warmth a slow pulse, steadier than it was. Each fireplace you have lit has added a beat to it.' },
          { if: [v('hearths', '>=', 1)], t: 'Warm, and faintly, as if far below, a pulse that was not there before you lit the first fireplace.' },
          { t: 'Warm. Only warm. But your hand does not want to come away.' },
        ],
        fx: [st('warmth', 8), st('mind', 2)],
      },
      { label: 'Go into the passage', if: [flag('know_ledger')], needs: [hasTag('light')], hint: 'It is black in there. You would need a light.', time: 10, goto: 'story.passage' },
      {
        label: 'Set a coal from your fire in each of the eight cups', if: [v('hearths', '>=', 8)], needs: [fire('>=', 30)], hint: 'Your own fire must be burning well.',
        time: 20, text: 'You carry them down one at a time on the fire shovel. Each cup takes its coal and holds it. When the eighth is set, the slab in the middle begins, very quietly, to glow.',
        goto: 'story.ninth_fire',
      },
      {
        label: 'Strike the Last Match on the cold stone', risk: 'desperate',
        if: [has('last_match'), flag('know_last_match')],
        needs: [fire('==', 0), wx('still')], hint: 'The record book says: only when your own fire is truly dead, and only in the Still.',
        text: 'Above you the fireplace is cold ash. Outside, nothing moves in the whole valley. You open the silver box.',
        goto: 'story.last_match',
      },
      { label: 'Climb back up', goto: 'end' },
    ],
  },
  {
    id: 'story.passage', kind: 'cellar',
    text: 'Twenty paces of cut rock. Niches on either side: a clay lamp, a stool, a jar of coal. On the wall, scratched tallies, one group for every keeper. The last group has a single stroke, and the rock dust under it is still pale.',
    onEnter: [note('story_passage')],
    choices: [
      { label: 'Take what the keepers left', once: true, time: 15, text: 'Coal, candles, a horn of lamp oil stoppered with wax. Left for whoever came next. You are whoever came next.', fx: [give('coal', 4), give('candle', 2), give('lamp_oil'), give('icon')] },
      { label: 'Count the tallies', once: true, time: 15, text: 'Thirty-one keepers. Some kept the fire for forty years. One for eleven days. Yours is the single stroke at the end. You do not remember making it.', fx: [st('mind', -4), tense(6)] },
      { label: 'Add a stroke beside your own', once: true, if: [hasTag('blade')], time: 5, text: 'Two strokes now. It is absurd how much better that feels.', fx: [st('mind', 6)] },
      { label: 'Go back to the stone', goto: 'story.basement' },
    ],
  },
  {
    id: 'story.ninth_fire', kind: 'cellar',
    text: 'The stone is alight without flame. You can feel it going out from here along eight lines, through root and rock, to eight fireplaces, and coming back. A ring. A wall made of being warm. Outside, for the first time since you woke, the forest makes a sound like something turning away.',
    choices: [
      { label: 'Write your name on the record book\'s last line', text: 'You write it. You find you know how to spell it after all.', fx: [st('mind', 30), ending('ninth_fire')] },
      { label: 'Not yet. Go back up.', text: 'The coals will hold in their cups. The line in the record book will wait. It has waited this long.', goto: 'end' },
    ],
  },
  {
    id: 'story.last_match', kind: 'cellar',
    text: 'One match. If it fails there is no fire in this house, in the Still, with the door unbarred and the ash line unlaid, because the record book says those must be open too. A fire given, not kept. Given to what, it does not say.',
    choices: [
      { label: 'Strike it', text: 'It catches. A flame the size of a fingernail, perfectly upright, in air that does not move. Something enormous leans close to look at it. You hold it out.', fx: [take('last_match'), ending('nothing_in_ash')] },
      { label: 'Close the box', text: 'Your thumb was already on the head. You close the lid on it and breathe.', fx: [st('mind', -4), tense(10)], goto: 'story.basement' },
    ],
  },

  // ---------------------------------------------------------------- the walk
  {
    id: 'story.walk', kind: 'deepforest',
    text: [
      { if: [flag('know_walked')], t: 'You know this. Your feet know it. You did it once with two hundred others and nobody spoke. The path is still there, the one that is not a path.' },
      { t: 'The fire is dead behind you. The cold is not unkind. Between the trunks there is a way to go, and it is very clear, the way a thing is clear in a dream.' },
    ],
    onEnter: [note('the_walk_pull'), cue('figure'), snd('silence')],
    choices: [
      { label: 'Go on between the trees', text: 'You step off the porch. The clearing closes behind you like water.', fx: [ending('the_walk')] },
      { label: 'Shut the door. Find a match. Find anything.', text: 'The latch is the hardest thing you have ever lifted. You shut the dark out and stand with your back against the door, shaking, alive.', fx: [st('mind', 8), tense(15)], goto: 'end' },
    ],
  },

  // ------------------------------------------------------- unique item scenes
  {
    id: 'use_cassette',
    text: [
      { if: [not(has('windup_radio'))], t: 'You turn it over in your hands. There is nothing here to play it on. The wind-up radio at the ranger tower had a tape slot, if the crank could be freed.' },
      { if: [flag('know_walked')], t: 'You crank the radio and push the tape home. Footsteps. Hundreds, on leaf litter, unhurried. Then one set stops. Turns. Comes back toward the microphone, getting louder, until the tape runs out.' },
      { if: [v('hearths', '>=', 4)], t: 'The tape has changed. A child counts: one, two, three, four. A pause after each, as if checking. After the last number she says, pleased: "Warm."' },
      { if: [flag('know_station')], t: 'A test tone. A tired man: "Reel nine, playback, take two." Nine minutes of nothing. You realise you are holding your breath, and that the tape is too.' },
      { t: 'You crank the radio and push the tape home. Hiss. A child, close to the microphone, counting slowly to nine. Under her, a half-beat behind, something counting along.' },
    ],
    onEnter: [note('story_cassette_voice')],
    choices: [
      { label: 'Listen to the end', if: [has('windup_radio')], time: 15, text: 'It ends in the middle of a breath.', fx: [st('mind', -3), tense(6), inc('radio')] },
      { label: 'Put it away', goto: 'end' },
    ],
  },
  {
    id: 'use_brass_compass',
    text: [
      { if: [v('hearths', '>=', 8)], t: 'The needle turns slowly round and round, like a dog settling. There is nowhere left for it to point.' },
      { if: [noflag('hearth_weir')], t: 'The needle swings past north and steadies south-east, downhill, toward the sound of water.' },
      { if: [noflag('hearth_tower')], t: 'The needle steadies north-west, uphill, toward the ridge where the old tower stands.' },
      { if: [noflag('hearth_cemetery')], t: 'The needle steadies east, toward the place of crosses.' },
      { if: [noflag('hearth_farm')], t: 'The needle steadies south-east and a long way off: past the dam, toward farmland.' },
      { if: [noflag('hearth_village')], t: 'The needle steadies east, beyond the graves, toward the village and its church.' },
      { if: [noflag('hearth_halt')], t: 'The needle steadies north, toward the railway.' },
      { if: [noflag('hearth_sawmill')], t: 'The needle steadies south-west, toward the old logging cut.' },
      { t: 'The needle steadies due west, into the deepest of the forest, and trembles there.' },
    ],
    choices: [{ label: 'Close the lid', text: [{ if: [flag('compass_understood')], t: 'It points at the nearest cold fireplace. You are sure of that now.' }, { t: 'Whatever it points at, it is not north.' }], goto: 'end' }],
  },
  {
    id: 'use_camera',
    text: 'You raise the Zorki. The viewfinder makes a small bright room of whatever it is aimed at.',
    choices: [
      {
        label: 'Photograph the treeline', if: [at('cabin'), noflag('photo_stag')], time: 5,
        outcomes: [
          { w: 3, if: [phase('dusk', 'evening', 'night')], text: 'As the shutter falls, something pale at the edge of the frame lifts its head. When you lower the camera there is nothing there. The film will know.', fx: [set('photo_stag'), inc('frames'), tense(8), cue('stag')] },
          { w: 2, text: 'Trees, a woodshed, grey sky. An honest picture of nothing in particular.', fx: [inc('frames')] },
        ],
      },
      { label: 'Photograph the room', if: [at('cabin')], once: true, time: 5, text: 'The fireplace, the chair, the window. Proof that for a while this was a place where someone lived.', fx: [inc('frames'), st('mind', 3)] },
      { label: 'Photograph what is in front of you', if: [not(at('cabin'))], time: 5, text: 'Click. Whatever is here, Anca will be able to tell you what you missed.', fx: [inc('frames'), set('photo_field')] },
      { label: 'Put it away', goto: 'end' },
    ],
  },
  {
    id: 'use_forester_journal',
    text: [
      { if: [flag('know_handwriting')], t: 'You know how it ends now. It ends with you beginning.' },
      { if: [day('>=', 9)], t: 'You read on to the last entries. "14 X. Covered the fire. Went out to the voices. God forgive..." Then a gap of three days. Then: "Woke. Fire nearly out." It is not his hand. You write a word beside it. It is yours.' },
      { if: [day('>=', 5)], t: '"The village thinks the station men are the trouble. The station men think the village is. Bogdan says it was always under us and all we did was shout." Further on: "Knocking again. Three. I did not open."' },
      { t: 'Rainfall. Board feet of fir. "Stag on the east salt lick, the pale one, third year." Dull, careful, the record of a man who trusted the world to stay as he found it.' },
    ],
    choices: [
      { label: 'Compare the two hands again', if: [day('>=', 9), noflag('know_handwriting')], time: 10, text: 'The loop of the g. The crossed seven. You did not copy his writing. The last pages were always yours.', fx: [set('know_handwriting'), note('handwriting'), st('mind', -6), tense(8)] },
      { label: 'Close it', goto: 'end' },
    ],
  },
  {
    id: 'use_envelope',
    text: 'The wax is stamped with nine small notches in a ring. Whatever is inside shifts like sand.',
    choices: [
      { label: 'Break the seal', once: true, text: 'Fine grey ash, a spoonful, and a slip of paper: "From the first fire. For the ninth, if it should ever go out." You fold it shut very carefully.', fx: [set('envelope_open'), give('ash', 2), st('mind', 3), set('know_hearth_houses'), note('nine_hearths')] },
      { label: 'Leave it sealed', goto: 'end' },
    ],
  },
  {
    id: 'use_music_box',
    text: [
      { if: [residents('>=', 1)], t: 'You lift the lid. The carol, slow as snow. Whoever else is in the room stops what they are doing and does not start again until it has finished.' },
      { t: 'You lift the lid. The carol comes out of it slowly, each note taking its time, and the last bar is not the one written down. It is better.' },
    ],
    onEnter: [snd('musicbox')],
    choices: [
      { label: 'Let it run down', time: 10, text: 'The comb plucks its last tooth and is still. The quiet afterwards is a kinder quiet.', fx: [st('mind', 5), tense(-6)], goto: 'end' },
      { label: 'Close the lid', goto: 'end' },
    ],
  },
  {
    id: 'use_silent_bell',
    text: 'The bell hangs from your hand, heavier than bronze should be. No clapper. You could swing it anyway.',
    choices: [
      {
        label: 'Ring it', time: 2,
        outcomes: [
          { w: 3, if: [at('cabin'), npc('tudora', 'home')], text: 'Nothing. But across the room the boy has both hands over his ears, and he is smiling.', fx: [bondUp('tudora', 1), tense(4)] },
          { w: 3, if: [at('cabin'), phase('dusk')], text: 'Nothing you can hear. But the clearing seems to stand a little further back from the house, the way a crowd makes room.', fx: [set('bell_rung_dusk'), st('mind', 3), tense(-5)] },
          { w: 2, if: [not(at('cabin'))], text: 'Nothing. Then, from somewhere under your feet, a long way down, the faintest sense of attention turning.', fx: [st('mind', -4), tense(10), cue('shake')] },
          { w: 2, text: 'You swing it. Your arm feels the stroke land. There is no sound at all. Somewhere far off, a dog starts barking.', fx: [tense(3)] },
        ],
      },
      { label: 'Put it down', goto: 'end' },
    ],
  },
  {
    id: 'use_red_notebook',
    text: 'A station diary in a careful hand. Instrument readings, shift changes. You turn to the first page past today.',
    onEnter: [note('story_notebook')],
    choices: [
      {
        label: 'Read tomorrow', if: [noflag('notebook_today')], time: 10,
        outcomes: [
          { w: 2, text: '"Wind from the north by noon. He stays in." You shut the book. You had been planning to go out.', fx: [set('notebook_today'), st('mind', -2)] },
          { w: 2, text: '"Fog. Do not take the stream path." Nothing else. The ink looks as dry as all the rest.', fx: [set('notebook_today'), st('mind', -2), later('story.fog_tomorrow', 1)] },
          { w: 1, text: '"Still. He should lay the ash." The entry is underlined twice.', fx: [set('notebook_today'), tense(8), later('story.still_tomorrow', 1)] },
          { w: 1, text: 'Tomorrow\'s page is blank. So is every page after it.', fx: [set('notebook_today'), st('mind', -5), tense(10)] },
        ],
      },
      { label: 'Close it', goto: 'end' },
    ],
  },
  {
    id: 'use_jar',
    text: 'The lid is waxed shut. A label in grease pencil: AER NEMIȘCAT. 14 X. 21:55.',
    choices: [
      { label: 'Open it', text: 'A sigh, and then every sound in the room is gone: the fire, your breath, your blood. Ten minutes of perfect nothing. When it ends you find you are not afraid of quiet any more. Not ordinary quiet.', fx: [take('jar_still_air'), give('glass_jar'), st('mind', 12), tense(-20), snd('silence'), set('opened_jar')] },
      { label: 'Leave it shut', goto: 'end' },
    ],
  },
];

export const encounters: Encounter[] = [
  {
    id: 'story.first_dawn', trig: 'dawn', cat: 'quiet', beats: ['relief'], w: 100, once: true, when: [day('==', 2)],
    text: 'Grey light at the window. You are alive, in a cabin, in a forest, and you kept a fire through the night. Outside, the clearing is only a clearing. The woodshed needs seeing to, and the roof, and you.',
    onEnter: [st('mind', 6), { t: 'unlock', k: 'time' }, { t: 'unlock', k: 'weather' }, { t: 'unlock', k: 'cabin' }],
    choices: [{ label: 'Get up', text: 'There is work to do. That is the good news.' }],
  },
  {
    id: 'story.roof_drip', trig: 'cabin', cat: 'cabin', beats: ['curiosity'], w: 40, once: true,
    when: [day('<=', 3), wx('rain', 'downpour', 'storm', 'drizzle'), feature('room')],
    text: 'A drop lands on the back of your hand. Then another. Somewhere above the bed the roof is letting the rain through, one patient bead at a time.',
    onEnter: [{ t: 'unlock', k: 'cabin' }, { t: 'unlock', k: 'build' }, dmg('roof', -4)],
    choices: [
      { label: 'Put the cup under it', needs: [has('cup')], hint: 'You have nothing to catch it in.', text: 'Tick. Tick. Tick. By morning there will be a mouthful of water in it. The roof will want boards and nails, or bark and pitch.', fx: [give('dirty_water', 1)] },
      { label: 'Move the bed', text: 'You drag the frame a hand\'s width. The drip lands on the floorboards instead and begins to make a dark coin there.' },
    ],
  },
  {
    id: 'story.deathmark', trig: 'dawn', cat: 'cabin', beats: ['unease'], w: 100, cd: 0, when: [flag('deathmark_pending')],
    text: [
      { if: [hasTag('blade')], t: "You wake with the taste of iron in your mouth, sure that you have lived this morning before. On the doorframe there is a new notch, deeper than the others. You don't remember cutting it, but your knife is in your hand." },
      { t: "You wake with the taste of iron in your mouth, sure that you have lived this morning before. On the doorframe there is a new notch, deeper than the others. You have nothing to cut with, and you don't remember cutting it." },
    ],
    onEnter: [{ t: 'flag', k: 'deathmark_pending', v: false }, set('deathmark'), note('death_mark'), st('mind', -4), mark('deathmark'), inc('deathmarks')],
    choices: [
      { label: 'Put the knife down', if: [hasTag('blade')], text: 'You put it on the table. Something small in the room is different, but you cannot find what it is. After a while you stop looking.' },
      { label: 'Get up', if: [not(hasTag('blade'))], text: 'Something small in the room is different, but you cannot find what it is. After a while you stop looking.' },
    ],
  },
  {
    id: 'story.keepers_table', trig: 'dawn', cat: 'quiet', beats: ['comfort', 'relief'], w: 60, cd: 5,
    when: [residents('>=', 5), day('>=', 30), fire('>=', 20)],
    text: 'Midwinter. Six of you in a house built for one. Someone has laid the table with every cup in the place. There is bread. There is a pot. The fire is high and nobody is looking at the door.',
    onEnter: [note('story_feast')],
    choices: [
      { label: 'Sit down at the head of the table', text: 'You sit. Somebody passes you the bread. Outside the forest is exactly as it was, and in here it does not matter.', fx: [st('mind', 30), ending('keepers_table')] },
      { label: 'Eat, and keep an eye on the dark', text: 'A good meal. A real one. But there is still something out there you mean to settle.', fx: [st('mind', 12), st('food', 30), tense(-15)] },
    ],
  },
  {
    id: 'story.fog_tomorrow', trig: 'manual', cat: 'cabin', beats: ['unease'], w: 0, cd: 0,
    text: 'You open the door on a wall of grey. The notebook said fog.', onEnter: [setWx('fog'), st('mind', -2)],
    choices: [{ label: 'Close the door', text: 'It is only weather. Weather can be predicted.' }],
  },
  {
    id: 'story.still_tomorrow', trig: 'manual', cat: 'cabin', beats: ['suspense'], w: 0, cd: 0,
    text: 'The wind drops in the middle of a gust. The notebook said this, too.', onEnter: [setWx('still'), tense(8)],
    choices: [{ label: 'Check the ash box', text: 'You stand at the doorstep a while, listening to nothing.' }],
  },
  {
    id: 'story.low_mind', trig: 'cabin', cat: 'cabin', beats: ['unease', 'suspense'], w: 6, cd: 3, when: [lowMind(), day('>=', 3)],
    text: 'There is someone sitting in the other corner of the room. You know there is not. You go on knowing it, carefully, without turning your head.',
    onEnter: [cue('shadow')],
    choices: [
      { label: 'Look', outcomes: [{ w: 3, text: 'A coat on a peg. It was always a coat on a peg.', fx: [st('mind', 2)] }, { w: 1, text: 'An empty corner. But the dust on the floor there has been sat in.', fx: [st('mind', -4), tense(8), mark('sat_in')] }] },
      { label: 'Build up the fire instead', needs: [hasTag('wood')], hint: 'There is nothing to burn.', text: 'Light pushes the corners back. Whatever was or was not there has no place left to be.', fx: [st('mind', 4), { t: 'fire', d: 10 }] },
    ],
  },
  {
    id: 'story.all_but_one', trig: 'dawn', cat: 'chain', beats: ['discovery'], w: 80, once: true, when: [v('hearths', '>=', 8), all(flag('basement_open'))],
    text: 'You wake knowing it before you open your eyes: all eight are burning. The cabin floor is warm under your bare feet. Below, the stone is waiting for its coals.',
    choices: [{ label: 'Get up', text: 'There is one more thing to do, under the house.' }],
  },
  {
    id: 'story.eight_no_key', trig: 'dawn', cat: 'chain', beats: ['discovery'], w: 80, once: true, when: [v('hearths', '>=', 8), noflag('basement_open')],
    text: 'All eight are burning; you can feel them like points on a compass. The door in your own floor is hot to the touch. You still need its key: three pieces, broken and carried far apart.',
    choices: [{ label: 'Get up', text: 'A grave, a house, a flooded place. You have heard as much.' }],
  },
  {
    id: 'story.stillness_hint', trig: 'cabin', cat: 'cabin', beats: ['unease'], w: 8, once: true, when: [wx('still'), phase('dusk', 'evening', 'night'), any(day('>=', 5))],
    text: 'The Still. No wind, no bird, no drip from the edge of the roof. You notice you are moving quietly, setting things down without a sound, as you would in a house where someone is ill.',
    onEnter: [snd('silence'), tense(6)],
    choices: [
      { label: 'Stay in and keep the fire up', text: 'You feed the fire and keep your back to the wall. After a long time, a single needle falls on the roof, and the world starts again.', fx: [st('mind', -2)] },
      { label: 'Say something aloud, to hear a voice', risk: 'uncertain', outcomes: [{ w: 3, text: 'Your voice goes out and does not come back. You do not try it twice.', fx: [st('mind', -4), tense(6)] }, { w: 1, text: 'Your voice goes out. A moment later, from the trees, very softly, it comes back. It has the words slightly wrong.', fx: [st('mind', -8), tense(14), cue('figure')] }] },
    ],
  },
];
