// Authored spine: the basement, the endings that begin at the cabin, the unique-item scenes, and a few fixed beats.
import {
  all, any, at, awake, cue, day, ending, feature, fire, flag, give, has, inc, learn, lowMind, noflag, not, note, npc, phase, residents,
  set, snd, st, take, takeTag, tense, v, wx, later, hasTag, bondUp, dmg, mark, nextWx, season, woke,
} from '../engine/dsl';
import type { Encounter, JournalEntry, Scene } from '../engine/types';

export const journal: JournalEntry[] = [
  { id: 'story_passage', tab: 'place', title: 'The keepers\' passage', text: 'Behind the basement wall a passage runs a short way into the hill. Niches, and a tally of keepers scratched in the rock. The last scratch is fresh.' },
  { id: 'story_cassette_voice', tab: 'question', title: 'The voice on the tape', text: 'A child counting slowly. Between the numbers, someone much older counts with her, half a beat behind.' },
  { id: 'story_notebook', tab: 'question', title: 'Tomorrow\'s entry', text: 'The red notebook has an entry for every day past today, in the same careful hand. It says what the weather will do.' },
  { id: 'story_feast', tab: 'fact', title: 'A full table', text: 'Six of us at one table in midwinter, with the fire high. Nobody said grace. Nobody watched the door.' },
];

export const scenes: Scene[] = [
  // ------------------------------------------------------------- the basement
  {
    id: 'story.basement', kind: 'cellar', title: 'Under the cabin',
    text: [
      { if: [v('hearths', '>=', 8)], t: 'The slab is as hot as a loaf just out of the oven. The eight cups round it are empty. Out across the valley, eight fires are burning.' },
      { if: [flag('know_ledger')], t: 'The ninth fireplace stone, dark and warm, with eight shallow cups cut round it. The record book\'s reading stand. The mouth of the passage.' },
      { t: 'A round room walled in river stone. In the centre, right under your own fireplace, is a slab of dark rock, warm as a sleeping animal. Eight shallow cups are cut round its edge. On a reading stand lies a book.' },
    ],
    choices: [
      {
        label: 'Open the book on the reading stand', once: true, time: 40,
        text: 'A record book: date, fuel, who kept watch. Two hundred years of it, hand after hand. The last line is a date in October with no name after it. Inside the cover is a silver box lined with red felt, holding one match.',
        fx: [give('keeper_ledger'), give('last_match'), set('know_ledger'), set('know_ember'), learn('ember_pot'), set('know_hearth_houses'), note('ledger_read'), note('ninth_stone'), note('nine_hearths'), st('mind', -3)],
      },
      {
        label: 'Lay your hand on the stone', daily: true, time: 5,
        text: [
          { if: [v('hearths', '>=', 8)], t: 'It hums in the bones of your wrist. All eight are burning. Only this one is left.' },
          { if: [v('hearths', '>=', 4)], t: 'Warm, and under the warmth a slow pulse, steadier than before. Each fireplace you have lit has added a beat to it.' },
          { if: [v('hearths', '>=', 1)], t: 'Warm, and very faintly, far below, a pulse that was not there before you lit the first fireplace.' },
          { t: 'Warm, and nothing more. You keep your hand on it longer than you meant to.' },
        ],
        fx: [st('warmth', 8), st('mind', 2)],
      },
      { label: 'Go into the passage', if: [flag('know_ledger')], needs: [hasTag('light')], hint: 'It is black in there. You would need a light.', time: 10, goto: 'story.passage' },
      {
        label: 'Set a coal from your fire in each of the eight cups', if: [v('hearths', '>=', 8)], needs: [fire('>=', 30)], hint: 'Your own fire must be burning well.',
        time: 20, text: 'You carry the coals down through the hatch one at a time on a slab of bark. Each one settles into its cup and stays red. When the eighth is set, the slab in the middle starts, very quietly, to glow.',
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
    text: 'Twenty paces of cut rock. Niches on either side hold a clay lamp, a stool, a jar of coal. On the wall are scratched tallies, one group for every keeper. The last group is a single stroke, and the rock dust under it is still pale.',
    onEnter: [note('story_passage')],
    choices: [
      { label: 'Take what the keepers left', once: true, time: 15, text: 'Coal, candles, a horn of lamp oil stoppered with wax, and a small painted icon. They were left for whoever came next. That is you.', fx: [give('coal', 4), give('candle', 2), give('lamp_oil'), give('icon')] },
      { label: 'Count the tallies', once: true, time: 15, text: 'Thirty-one keepers. Some kept the fire for forty years, one for eleven days. Yours is the single stroke at the end. You do not remember making it.', fx: [st('mind', -4), tense(6)] },
      { label: 'Add a stroke beside your own', once: true, if: [hasTag('blade')], time: 5, text: 'You scratch a second stroke beside the first. It is a small thing, and you feel much better for it.', fx: [st('mind', 6)] },
      { label: 'Go back to the stone', goto: 'story.basement' },
    ],
  },
  {
    id: 'story.ninth_fire', kind: 'cellar',
    text: 'The stone glows without a flame, and heat fills the room. You can feel the warmth running out along eight lines, through rock and root, to eight fireplaces, and coming back. Above you, for the first time since you woke here, the forest is full of small ordinary sounds.',
    choices: [
      { label: 'Write your name on the record book\'s last line', text: 'You pick up the pen and write. Your hand knows how to spell your name, and as you read it back, so do you.', fx: [st('mind', 30), ending('ninth_fire')] },
      { label: 'Not yet. Go back up.', text: 'The coals will stay in their cups. The last line in the record book can stay empty a while longer.', goto: 'end' },
    ],
  },
  {
    id: 'story.last_match',
    kind: 'cellar',
    text: 'One match. If it fails, there will be no fire in this house, in the Still. The record book says that on this night the fire must be given, not kept. It does not say to what.',
    choices: [
      { label: 'Strike it', text: 'It catches. A flame the size of a fingernail stands perfectly upright in the dead air. You feel something very large come close in the dark. You hold the match out to it.', fx: [take('last_match'), ending('nothing_in_ash')] },
      { label: 'Close the box', text: 'Your thumb was already on the head of the match. You close the lid on it and breathe out.', fx: [st('mind', -4), tense(10)], goto: 'story.basement' },
    ],
  },

  // ---------------------------------------------------------------- the walk
  {
    id: 'story.walk', kind: 'deepforest',
    text: [
      { if: [flag('know_walked')], t: 'You know this way. Your feet know it. You walked it once with two hundred and nine others and nobody spoke. It is still there between the trees, though it is not a path.' },
      { t: 'The fire is dead behind you. You do not feel the cold. Between the trunks there is a way to go, and you can see it clearly though there is no light to see by.' },
    ],
    onEnter: [note('the_walk_pull'), cue('figure'), snd('silence')],
    choices: [
      { label: 'Go on between the trees', text: 'You step off the doorstep and walk into the trees. You do not look back at the house.', fx: [ending('the_walk')] },
      { label: 'Shut the door. Find a match. Find anything.', text: 'The latch is the hardest thing you have ever lifted. You shut out the dark and stand with your back against the door, shaking, alive.', fx: [st('mind', 8), tense(15)], goto: 'end' },
    ],
  },

  // ------------------------------------------------------- unique item scenes
  {
    id: 'use_cassette',
    text: [
      { if: [not(has('windup_radio'))], t: 'You turn it over in your hands. There is nothing here to play it on. A radio with a tape slot would do.' },
      { if: [flag('know_walked')], t: 'You crank the radio and push the tape in. Footsteps: hundreds of them, on dead leaves, slow. Then one set stops, turns, and comes back toward the microphone, louder and louder, until the tape runs out.' },
      { if: [v('hearths', '>=', 4)], t: 'The tape has changed. A child counts: one, two, three, four. She pauses after each number, as if checking. After the last one she says, pleased: "Warm."' },
      { if: [flag('know_station')], t: 'A test tone. A tired man says: "Reel nine, playback, take two." Then nine minutes of hiss. You hold your breath through most of it.' },
      { t: 'You crank the radio and push the tape in. Hiss. A child, close to the microphone, counts slowly to nine. Under her voice, half a beat behind, something counts along.' },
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
      { if: [v('hearths', '>=', 8)], t: 'The needle turns slowly round and round, like a dog settling down. There is nowhere left for it to point.' },
      { if: [noflag('hearth_weir')], t: 'The needle swings past north and steadies south-east, downhill, toward the sound of water.' },
      { if: [noflag('hearth_tower')], t: 'The needle steadies north, uphill, toward the ridge where the old tower stands.' },
      { if: [noflag('hearth_cemetery')], t: 'The needle steadies east and a little north, toward the graveyard.' },
      { if: [noflag('hearth_farm')], t: 'The needle steadies east and a little south, a long way off, toward farmland.' },
      { if: [noflag('hearth_village')], t: 'The needle steadies due east, the far side of the valley, toward the village and its church.' },
      { if: [noflag('hearth_halt')], t: 'The needle steadies north-east, toward the railway.' },
      { if: [noflag('hearth_sawmill')], t: 'The needle steadies south, toward the old logging cut.' },
      { t: 'The needle steadies east, into the middle of the ring where the forest is oldest, and trembles there.' },
    ],
    choices: [{ label: 'Close the lid', text: [{ if: [flag('compass_understood')], t: 'It points at the nearest cold fireplace. You are sure of that now.' }, { t: 'Whatever it points at, it is not north.' }], goto: 'end' }],
  },
  {
    id: 'use_camera',
    text: [
      { if: [v('frames', '>=', 11)], t: 'The counter on the Zorki reads 11. The film is used up. Anca can develop it.' },
      { t: 'You raise the Zorki and look through the viewfinder. The counter shows {v:frames} of 11 frames used.' },
    ],
    choices: [
      {
        label: 'Photograph the treeline', if: [at('cabin'), noflag('photo_stag'), v('frames', '<', 11)], time: 5,
        outcomes: [
          { w: 3, if: [phase('dusk', 'evening', 'night')], text: 'As the shutter clicks, something pale at the edge of the frame lifts its head. When you lower the camera there is nothing there. The film will show it.', fx: [set('photo_stag'), inc('frames'), tense(8), cue('stag')] },
          { w: 2, text: 'Trees and the woodshed. Nothing else in the frame.', fx: [inc('frames')] },
        ],
      },
      { label: 'Photograph the room', if: [at('cabin'), v('frames', '<', 11)], once: true, time: 5, text: 'The fireplace, the bed, the table, the window. Proof that someone lives here.', fx: [inc('frames'), st('mind', 3)] },
      { label: 'Photograph what is in front of you', if: [not(at('cabin')), v('frames', '<', 11)], time: 5, text: 'Click. Anca can develop it and tell you if there was anything here you missed.', fx: [inc('frames'), set('photo_field')] },
      { label: 'Put it away', goto: 'end' },
    ],
  },
  {
    id: 'use_forester_journal',
    text: [
      { if: [flag('know_handwriting')], t: 'You know whose hand wrote the last pages now. Yours.' },
      { if: [day('>=', 9)], t: 'You read on to the last entries. "14 X. Covered the fire. Went out to the voices. God forgive..." Then a gap of three days. Then: "Woke. Fire nearly out." It is not his hand. The letters look familiar, and you cannot think why.' },
      { if: [day('>=', 5)], t: '"The village thinks the station men are the trouble. The station men think the village is. Bogdan says it was always under us and all we did was shout." Further on: "Knocking again. Three. I did not open."' },
      { t: 'Rainfall. Board feet of fir. "Stag on the east salt lick, the pale one, third year." Dull and careful. He wrote down everything he saw.' },
    ],
    choices: [
      { label: 'Write a line beside the last entry and compare', if: [day('>=', 9), noflag('know_handwriting')], time: 10, text: 'You write a line under his. The loop of the g. The crossed seven. The same hand. The crossed seven. You did not copy his writing. The last pages were always yours.', fx: [set('know_handwriting'), note('handwriting'), st('mind', -6), tense(8)] },
      { label: 'Close it', goto: 'end' },
    ],
  },
  {
    id: 'use_nail_ring',
    text: [
      { if: [v('hearths', '==', 0)], t: 'One nail is bright, the one welded closest to the join. The other eight are rusted through. One hearth burns: yours.' },
      { if: [v('hearths', '==', 1)], t: 'Two nails are bright now. Seven are still rust. Your hearth, and one more.' },
      { if: [v('hearths', '==', 2)], t: 'Three bright nails, six rusted. Three hearths are burning in the valley.' },
      { if: [v('hearths', '==', 3)], t: 'Four bright nails, five rusted. Four hearths are burning.' },
      { if: [v('hearths', '==', 4)], t: 'Five bright nails and four rusted. More than half the hearths are burning now.' },
      { if: [v('hearths', '==', 5)], t: 'Six bright nails. Only three are still rust.' },
      { if: [v('hearths', '==', 6)], t: 'Seven bright nails. Two rusted ones left.' },
      { if: [v('hearths', '==', 7)], t: 'Eight bright nails. One rusted nail is left.' },
      { t: 'All nine nails are bright, as if they were cut this morning. Every hearth is burning.' },
    ],
    choices: [{ label: 'Put it away', goto: 'end' }],
  },
  {
    id: 'use_wooden_bird',
    text: [
      { if: [flag('bird_finished')], t: 'The bird is finished: both wings, the beak, a notch for each eye. It would make a good present for a child.' },
      { t: 'One wing is carved feather by feather. The other is still a rough block of lime wood. You can see where the knife should go.' },
    ],
    choices: [
      {
        label: 'Carve the other wing', if: [noflag('bird_finished')], needs: [hasTag('blade')], hint: 'You need a blade.', time: 60,
        text: 'You work slowly, copying the finished wing cut for cut. When you blow the shavings off, the two wings match. It looks like a bird a child would want.',
        fx: [set('bird_finished'), st('mind', 4)],
      },
      { label: 'Put it away', goto: 'end' },
    ],
  },
  {
    id: 'use_envelope',
    text: [
      { if: [flag('envelope_open')], t: 'The seal is broken. Inside is the slip of paper, grey with ash: "From the first fire. For the ninth, if it should ever go out."' },
      { t: 'The wax is stamped with nine small notches in a ring. Something inside shifts like sand when you tilt it.' },
    ],
    choices: [
      { label: 'Break the seal', once: true, text: 'Inside are a spoonful of fine grey ash and a slip of paper: "From the first fire. For the ninth, if it should ever go out." You tip the ash into your own and fold the paper away carefully.', fx: [set('envelope_open'), give('ash', 2), st('mind', 3), set('know_hearth_houses'), note('nine_hearths')] },
      { label: 'Leave it sealed', if: [noflag('envelope_open')], goto: 'end' },
      { label: 'Put it away', if: [flag('envelope_open')], goto: 'end' },
    ],
  },
  {
    id: 'use_music_box',
    text: [
      { if: [residents('>=', 1)], t: 'You lift the lid. The carol plays, very slowly. Everyone else in the room stops what they are doing and listens until it has finished.' },
      { t: 'You lift the lid. The carol plays very slowly, and the last bar is not the one written on the sheet. It is better.' },
    ],
    onEnter: [snd('musicbox')],
    choices: [
      { label: 'Let it run down', daily: true, time: 10, text: 'The comb plucks its last tooth and stops. The room is quiet, and you feel calmer than you did.', fx: [st('mind', 5), tense(-6)], goto: 'end' },
      { label: 'Close the lid', goto: 'end' },
    ],
  },
  {
    id: 'use_silent_bell',
    text: 'The bell hangs from your hand, heavier than bronze should be. It has no clapper. You could swing it anyway.',
    choices: [
      {
        label: 'Ring it', time: 2,
        outcomes: [
          { w: 3, if: [at('cabin'), npc('tudora', 'home')], text: 'You hear nothing. But across the room the boy has both hands over his ears, and he is smiling.', fx: [bondUp('tudora', 1), tense(4)] },
          { w: 3, if: [at('cabin'), phase('dusk')], text: 'You hear nothing. The old custom says a bell with no clapper, rung at dusk, keeps the night quieter. You hope it does.', fx: [set('bell_rung_dusk'), st('mind', 3), tense(-5)] },
          { w: 2, if: [not(at('cabin'))], text: 'You hear nothing. Then the ground under your feet trembles, very faintly, as if something far below has turned toward you.', fx: [st('mind', -4), tense(10), cue('shake')] },
          { w: 2, text: 'You swing it. Your arm feels the stroke land, but there is no sound at all. Somewhere far off, a dog starts barking.', fx: [tense(3)] },
        ],
      },
      { label: 'Put it down', goto: 'end' },
    ],
  },
  {
    id: 'use_red_notebook',
    text: 'A station diary in a careful hand: instrument readings, shift changes. You turn to the first page after today.',
    onEnter: [note('story_notebook')],
    choices: [
      {
        label: 'Read tomorrow', if: [noflag('notebook_today')], time: 10,
        outcomes: [
          { w: 2, text: '"Wind from the north by noon. He stays in." You shut the book.', fx: [set('notebook_today'), st('mind', -2), nextWx('wind'), later('story.wind_tomorrow', 1)] },
          { w: 2, text: '"Fog. Do not take the stream path." Nothing else. The ink is as old and dry as the rest of the page.', fx: [set('notebook_today'), st('mind', -2), nextWx('fog'), later('story.fog_tomorrow', 1)] },
          { w: 1, text: '"Still. He should lay the ash." The entry is underlined twice.', fx: [set('notebook_today'), tense(8), nextWx('still'), later('story.still_tomorrow', 1)] },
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
      { label: 'Open it', text: 'A small sigh of air, and then every sound in the room is gone, even your own breathing. For ten minutes there is no sound at all. When it ends, ordinary quiet does not frighten you any more.', fx: [take('jar_still_air'), give('glass_jar'), st('mind', 12), tense(-20), snd('silence'), set('opened_jar')] },
      { label: 'Leave it shut', goto: 'end' },
    ],
  },
];

export const encounters: Encounter[] = [
  {
    id: 'story.first_dawn', trig: 'dawn', cat: 'quiet', beats: ['relief'], w: 100, once: true, awake: true, when: [day('==', 2)],
    text: [
      { if: [woke(), fire('>', 0)], t: 'You wake to grey light at the window. You are alive, in a cabin in a forest, and the fire is still going. Outside there is a clearing. The woodshed needs seeing to, and the roof.' },
      { if: [woke()], t: 'You wake to grey light at the window and a cold grate. You are alive, in a cabin in a forest. Outside there is a clearing. The woodshed needs seeing to, and the roof.' },
      { t: 'Grey light comes in at the window. You sat up through the night, and you are still alive, in a cabin in a forest. Outside there is a clearing. The woodshed needs seeing to, and the roof.' },
    ],
    onEnter: [st('mind', 6), { t: 'unlock', k: 'time' }, { t: 'unlock', k: 'weather' }, { t: 'unlock', k: 'cabin' }],
    choices: [
      { label: 'Get up', if: [woke()], text: 'There is work to do. That is the good news.' },
      { label: 'Start the day', if: [awake()], text: 'There is work to do. That is the good news.' },
    ],
  },
  {
    id: 'story.roof_drip', trig: 'cabin', cat: 'cabin', beats: ['curiosity'], w: 40, once: true,
    when: [day('<=', 3), wx('rain', 'downpour', 'storm', 'drizzle'), feature('room')],
    text: 'A drop lands on the back of your hand. Then another. Somewhere above the bed the roof is letting the rain through, one drop at a time.',
    onEnter: [{ t: 'unlock', k: 'cabin' }, { t: 'unlock', k: 'build' }, dmg('roof', -4)],
    choices: [
      { label: 'Put the cup under it', needs: [has('cup')], hint: 'You have nothing to catch it in.', text: 'Tick. Tick. Tick. By tomorrow there will be some water in it. The roof needs boards and nails, or bark and pitch.', fx: [later('story.drip_cup', 1)] },
      { label: 'Move the bed', text: 'You drag the frame a hand\'s width. The drip lands on the floorboards instead and starts a dark wet patch there.', fx: [mark('puddle')] },
    ],
  },
  {
    id: 'story.drip_cup', trig: 'dawn', cat: 'cabin', beats: ['relief'], w: 0, cd: 0, once: true, awake: true, when: [has('cup')],
    text: [
      { if: [woke()], t: 'You wake and look first at the cup you left under the drip. There is a good mouthful of water in it.' },
      { t: 'The cup you left under the drip has a good mouthful of water in it.' },
    ],
    choices: [{ label: 'Keep the water', text: 'It is roof water, with bits of moss in it. You keep it anyway, to boil.', fx: [give('dirty_water', 1)] }],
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
    when: [residents('>=', 5), day('>=', 30), season('winter'), fire('>=', 20)],
    text: [
      { if: [npc('petra', 'home'), flag('petra_on_short_list'), flag('petra_roll_welcome')], t: 'Voices and the smell of bread wake you. Six or more of you in a house built for one. Petra reads the short list aloud: your place, and her own name at the bottom. The fire is high and nobody watches the door.' },
      { if: [npc('petra', 'home'), flag('petra_on_short_list')], t: 'You wake to voices and the smell of bread. Six of you or more in a house built for one. Petra reads out the short list of the living, her own name included. The fire is high and nobody is watching the door.' },
      { t: 'You wake to voices and the smell of bread. Six of you or more in a house built for one. Someone has laid the table with every cup in the place. The fire is high and nobody is watching the door.' },
    ],
    onEnter: [note('story_feast')],
    choices: [
      { label: 'Sit down at the head of the table', text: 'You sit. Somebody passes you the bread. Outside, the forest is exactly as it was. In here, that does not matter.', fx: [st('mind', 30), ending('keepers_table')] },
      { label: 'Eat with them, but leave the head of the table empty', text: 'A good meal, a real one. But there is still something out there you mean to settle first.', fx: [st('mind', 12), st('food', 30), tense(-15)] },
    ],
  },
  {
    id: 'story.fog_tomorrow', trig: 'dawn', cat: 'cabin', beats: ['unease'], w: 0, cd: 0, awake: true, when: [wx('fog')],
    text: [
      { if: [woke()], t: 'You wake to a grey window. Outside, you cannot see the woodshed. The notebook said fog.' },
      { t: 'The window has gone grey. Outside, you cannot see the woodshed. The notebook said fog.' },
    ],
    onEnter: [st('mind', -2)],
    choices: [{ label: 'Think about the rest of the line', text: 'Do not take the stream path, it said. It is only weather. Somebody predicted it, that is all.' }],
  },
  {
    id: 'story.wind_tomorrow', trig: 'dawn', cat: 'cabin', beats: ['unease'], w: 0, cd: 0, awake: true, when: [wx('wind')],
    text: [
      { if: [woke()], t: 'You wake to the wind pushing at the door and whistling in the chimney. The notebook said wind from the north.' },
      { t: 'The wind has got up. It pushes at the door and whistles in the chimney. The notebook said wind from the north.' },
    ],
    onEnter: [st('mind', -2)],
    choices: [{ label: 'Think about going out', text: '"He stays in," it said. You think for a long time about whether to go out at all.' }],
  },
  {
    id: 'story.still_tomorrow', trig: 'dawn', cat: 'cabin', beats: ['suspense'], w: 0, cd: 0, awake: true, when: [wx('still')],
    text: [
      { if: [woke()], t: 'You wake to no sound at all. No wind, no birds, no drip from the eaves. The notebook said still.' },
      { t: 'The sounds outside have stopped. No wind, no birds, no drip from the eaves. The notebook said still.' },
    ],
    onEnter: [tense(8)],
    choices: [
      { label: 'Lay an ash line across the doorstep', needs: [has('ash')], hint: 'You have no ash.', time: 10, text: 'You lay a thin grey line across the doorstep, as the notebook said he should.', fx: [take('ash'), set('ash_line_laid')] },
      { label: 'Stand at the door and listen', text: 'You stand at the door a while, listening to nothing.' },
    ],
  },
  {
    id: 'story.low_mind', trig: 'cabin', cat: 'cabin', beats: ['unease', 'suspense'], w: 6, cd: 3, when: [lowMind(), day('>=', 3)],
    text: 'There is someone sitting in the far corner of the room. You know there is not. You keep knowing it, and you do not turn your head.',
    onEnter: [cue('shadow')],
    choices: [
      { label: 'Look', outcomes: [{ w: 3, text: 'A coat on a peg. It was always a coat on a peg.', fx: [st('mind', 2)] }, { w: 1, text: 'An empty corner. But the dust on the floor there has been sat in.', fx: [st('mind', -4), tense(8), mark('sat_in')] }] },
      { label: 'Put more wood on the fire instead', if: [fire('>', 0)], needs: [hasTag('wood')], hint: 'There is nothing to burn.', text: 'The fire flares up and lights the corners. The far corner is empty.', fx: [takeTag('wood', 1), st('mind', 4), { t: 'fire', d: 10 }] },
    ],
  },
  {
    id: 'story.all_but_one', trig: 'dawn', cat: 'chain', beats: ['discovery'], w: 80, once: true, when: [v('hearths', '>=', 8), all(flag('basement_open'))],
    text: 'You wake knowing it before you open your eyes: all eight are burning. The floorboards are warm. Below them, the stone needs its eight coals.',
    choices: [{ label: 'Get up', text: 'There is one more thing to do, under the house.' }],
  },
  {
    id: 'story.eight_no_key', trig: 'dawn', cat: 'chain', beats: ['discovery'], w: 80, once: true, when: [v('hearths', '>=', 8), noflag('basement_open'), flag('seen_basement_door')],
    text: 'You wake knowing that all eight are burning; you can feel them like points on a compass. The door in your floor is hot to the touch. It still needs its key.',
    choices: [{ label: 'Get up', text: [{ if: [has('ninth_key')], t: 'The key is with your things. You only have to use it.' }, { if: [any(has('key_frag_a'), has('key_frag_b'), has('key_frag_c'))], t: 'The key was broken in three and the pieces carried far apart. You will have to find them.' }, { t: 'There must be a key somewhere. Nobody locks a door with no key.' }] }],
  },
  {
    id: 'story.stillness_hint', trig: 'cabin', cat: 'cabin', beats: ['unease'], w: 8, once: true, when: [wx('still'), phase('dusk', 'evening', 'night'), any(day('>=', 5))],
    text: [
      { if: [flag('opened_jar')], t: 'The Still. No wind, no bird, no drip from the edge of the roof. You remember the ten minutes of silence from the jar. This is not as bad as that.' },
      { t: 'The Still. No wind, no bird, no drip from the edge of the roof. You notice you are moving quietly, setting things down without a sound, as you would in a house where someone is ill.' },
    ],
    onEnter: [snd('silence'), tense(6)],
    choices: [
      { id: 'still_wait', label: 'Stay in and wait it out', if: [noflag('opened_jar')], time: 60, text: 'You sit with your back to the wall and wait. After a long time a single pine needle falls on the roof, and you breathe out.', fx: [st('mind', -2)] },
      { id: 'still_wait_jar', label: 'Stay in and wait it out', if: [flag('opened_jar')], time: 60, text: 'You sit with your back to the wall and wait. The quiet does not bother you much. After a long time a pine needle falls on the roof.', fx: [st('mind', -1)] },
      { label: 'Say something aloud, to hear a voice', risk: 'uncertain', outcomes: [{ w: 3, text: 'Your voice goes out into the room and nothing answers. You do not try it twice.', fx: [st('mind', -4), tense(6)] }, { w: 1, text: 'Your voice goes out. A moment later, from the trees, very softly, it comes back. It has the words slightly wrong.', fx: [st('mind', -8), tense(14), cue('figure')] }] },
    ],
  },
];
