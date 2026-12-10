// The cabin's own story choices: the opening, and the things the house reveals over time.
// Systemic actions (fire, food, sleep, gathering, crafting) live in game.ts; these are the authored ones.
import {
  any, confirm, cue, day, discover, feature, fire, flag, forecast, give, has, hasTag, inc, learn, note, phase, set, snd, st, stat, tense,
  unlock, unsure, up, v, wx, noflag, season,
} from '../engine/dsl';
import type { Scene } from '../engine/types';

export const HUB: Scene = {
  id: 'hub',
  text: '',
  choices: [
    // ------------------------------------------------------------ first night
    {
      label: 'Look around', once: true, if: [flag('stoked')], time: 5,
      text: [
        { if: [wx('drizzle', 'rain', 'downpour', 'storm')], t: 'One room with log walls. A bed with no bedding, a cupboard, a table, the fireplace. Rain runs down the black window. The door has an iron latch. None of it is yours.' },
        { t: 'One room with log walls. A bed with no bedding, a cupboard, a table, the fireplace. The window is black. The door has an iron latch. None of it is yours.' },
      ],
      fx: [unlock('room'), unlock('sleep'), note('woke_here')],
    },
    {
      label: 'Go through your pockets', once: true, if: [feature('room')], time: 5,
      text: 'A folding knife. Four matches in a crushed box. On your wrist, a watch you do not remember owning. Its second hand is going the wrong way.',
      fx: [give('folding_knife'), give('matches', 4), give('backward_watch')],
    },
    {
      label: 'Search the cupboard', once: true, if: [feature('room')], time: 10,
      text: 'Mouse droppings and a smell of old flour. One tin of beans, some hard biscuit, a black iron pot, a chipped cup and two candle ends. Seeing the tin, you realise how hungry you are.',
      fx: [give('canned_beans'), give('hardtack', 2), give('pot'), give('cup'), give('candle_stub', 2), unlock('hunger'), unlock('thirst')],
    },
    {
      label: 'Look under the bed', once: true, if: [feature('room')], time: 5,
      text: 'A canvas rucksack covered in dust, with a blanket folded inside. A name is written in ink under the flap. Someone has scratched it out with the point of a knife.',
      fx: [give('rucksack'), give('blanket'), unlock('inventory')],
    },
    {
      label: 'Look out of the window', at: 'window', if: [feature('room')], time: 2,
      text: [
        { if: [phase('night', 'evening'), wx('rain', 'downpour', 'drizzle', 'storm')], t: 'Rain runs down the glass. Outside it is completely dark. You can just make out the first trees.' },
        { if: [phase('night', 'evening'), wx('still')], t: 'Nothing moves outside. Not a branch, not a needle. The trees at the edge of the clearing stand very straight.' },
        { if: [phase('night', 'evening'), stat('mind', '<', 35)], t: 'Your own face in the glass, lit by the fire, with the forest behind it. For a moment your reflection moves a little after you do.' },
        { if: [phase('night', 'evening')], t: 'Your own face in the glass, lit from below by the fire, and behind it the black firs. The clearing is very small.' },
        { if: [wx('fog', 'mist')], t: 'Fog. The woodshed is a darker shape in the grey. The first row of trees comes and goes.' },
        { if: [wx('snow', 'blizzard')], t: 'Snow is falling straight down. It has already covered the path to the woodshed.' },
        { if: [phase('dawn'), fire('>', 0)], t: 'Grey light on the trunks. The smoke from your chimney lies flat over the clearing.' },
        { if: [phase('dawn')], t: 'Grey light is coming up between the trunks. The clearing is empty.' },
        { t: 'A clearing ringed with firs. The woodshed leans to one side. A path goes in between the trees, and you cannot see where it comes out.' },
      ],
      fx: [unlock('weather'), unlock('time'), forecast()],
    },
    {
      label: 'Go out to the woodshed', once: true, if: [feature('room'), flag('stoked')], time: 15,
      text: 'It is bitterly cold outside. The woodshed roof is half gone and the pile under it is soaked, but at the back, under some bark, a few split logs are dry. You carry in as much as you can hold.',
      fx: [give('birch_log', 3), give('branches', 3), give('damp_branches', 4), give('birch_bark', 2), unlock('outside'), st('warmth', -6)],
    },

    // ------------------------------------------------------------- early days
    {
      label: 'Search the woodshed properly', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 30,
      text: 'Behind the pile, hanging on two nails: a hatchet with its handle worn dark by use, and a whetstone hollowed out by years of sharpening. A coil of cord. Whoever lived here kept their tools sharp.',
      fx: [give('hatchet'), give('whetstone'), give('cord', 2)],
    },
    {
      label: 'Lift the tarp in the lean-to', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 20,
      text: 'Under the tarp: a workbench, sound under the dust. A hammer, a jar of bent nails, and three boards put by for some job that was never started. With a little work you could make things here.',
      fx: [set('found_workbench'), give('hammer'), give('nails', 10), give('board', 3), unlock('cabin'), unlock('build')],
    },
    {
      label: 'Follow the path to the stream', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 25,
      text: 'Forty paces through the firs, a stream runs over brown stones, so cold it makes your teeth ache. You fill what you have. On the far bank the mud is cut with the tracks of something that came to drink.',
      fx: [give('dirty_water', 3), set('found_stream'), unlock('thirst')],
    },
    {
      label: 'Look at the old well', once: true, if: [feature('outside'), day('>=', 3)], time: 10,
      text: 'Behind the cabin there is a ring of stones around an old well. The winch has rotted and the rope is gone. You drop a pebble and it falls for a long time. With rope, a bucket and a board it would give water again.',
      fx: [set('found_well'), unlock('cabin'), unlock('build')],
    },
    {
      label: 'Try the hatch above the bed', once: true, if: [feature('room'), day('>=', 3)], time: 30,
      text: 'It gives on the third shove. Dust, roof beams and a tin trunk. In the trunk: a sweater, a kettle, a forester\'s journal, and a map drawn by hand on the back of a seed catalogue. Paths, marks, and nine small squares in a ring.',
      fx: [set('attic_open'), unlock('attic'), give('wool_sweater'), give('kettle'), give('forester_journal'), give('map_forester'), note('attic_found'),
        unlock('map'), discover('blind'), discover('weir'), discover('tower'), discover('cemetery'), tense(-5)],
    },
    {
      label: 'Look at the boards by the fireplace', once: true, if: [feature('room'), day('>=', 6)], time: 10,
      text: 'You have walked over it for days: a low door set flat in the floor by the fireplace, bound in iron, with a keyhole shaped like a small flame. The boards around it are warm under your hand. No cold air comes up from below.',
      fx: [note('basement_door'), set('seen_basement_door'), tense(6), cue('shadow')],
    },
    {
      label: 'Unlock the door in the floor', once: true, if: [flag('seen_basement_door'), has('ninth_key')], time: 10,
      text: 'The key turns easily, as if the lock was oiled yesterday. The door lifts on a counterweight you cannot see. Nine stone steps go down into warm air that smells of old smoke.',
      fx: [set('basement_open'), unlock('basement'), snd('creak')], goto: 'story.basement',
    },
    { label: 'Go down under the cabin', if: [flag('basement_open')], time: 2, goto: 'story.basement' },

    // -------------------------------------------------------- the doorframe
    {
      id: 'notch', label: 'Cut a notch for the day', at: 'door', daily: true, if: [hasTag('blade'), feature('time')], time: 2,
      text: [
        { if: [v('notches', '==', 0)], t: 'You cut a notch in the doorframe for today. If you keep count, the days will not run together.' },
        { if: [flag('deathmark')], t: 'You cut today\'s notch beside the others. The deep one is still there among them. You try not to look at it.' },
        { t: 'You cut today\'s notch in the doorframe beside the others.' },
      ],
      fx: [st('mind', 2), inc('notches')],
    },
    {
      id: 'count', label: 'Count the notches', at: 'door', if: [v('notches', '>=', 3)],
      text: [
        { if: [flag('saw_three'), v('deathmarks', '>=', 1)], t: 'You count {w:notches} notches for your days here, {w:deathmarks} of them deeper than the rest. Below them Toma\'s tally ends at 14 X, and right after it come the three notches you don\'t remember cutting.' },
        { if: [flag('saw_three')], t: 'You count {w:notches} notches for your days here. Below them Toma\'s tally ends at 14 X, and right after it come the three notches you don\'t remember cutting.' },
        { if: [v('deathmarks', '>=', 1)], t: 'You count {w:notches} notches for your days here, {w:deathmarks} of them deeper than the rest. You don\'t remember cutting the deep ones. Lower down there is an older tally, small and neat, that ends at 14 X.' },
        { t: 'You count {w:notches} notches, one for each day you have marked. Lower down the frame there is an older tally, small and neat, that ends at 14 X.' },
      ],
    },
    {
      label: 'Look closely at the old tally', at: 'door', once: true, if: [v('notches', '>=', 7), day('>=', 9)], time: 5,
      text: 'Toma cut his notches small and straight. Yours are deeper and lean to the left. Right after his 14 X there are three notches that lean to the left, then a gap, then your own row. You don\'t remember cutting those three.',
      fx: [set('saw_three'), note('notch_tally'), st('mind', -3), tense(5)],
    },

    // -------------------------------------------------------------- small acts
    {
      id: 'write', label: 'Write in the forester\'s journal', daily: true, if: [has('forester_journal')], time: 15,
      text: [
        { if: [unsure()], t: 'You go back over the pages you wrote when your head was bad. Some of it you cross out. The rest you write out again, clearly, so that you can trust it.' },
        { if: [day('>=', 9), v('writes', '>=', 2), noflag('know_handwriting')], t: 'You write down the weather, the wood you burned and what you heard in the night. Halfway down the page you notice that you cross your sevens the way he did.' },
        { t: 'You write down the weather, the wood you burned and what you heard in the night. Putting it in order helps.' },
      ],
      fx: [confirm(), inc('writes'), st('mind', 4)],
    },
    {
      label: 'Learn the fire-carrying from the journal', once: true, if: [has('forester_journal'), day('>=', 7), noflag('know_ember')], time: 20,
      text: 'A page of small drawings: a clay pot with ash at the bottom, live coals in the middle, ash on top. Under it: "For the other eight. A day at most." You read it three times.',
      fx: [set('know_ember'), learn('ember_pot'), set('know_hearth_houses'), note('nine_hearths'), note('ember_pot')],
    },
    {
      label: "Lay the surveyor's map over the forester's", once: true, if: [has('surveyor_map')], time: 15,
      text: 'The printed map and the hand-drawn one disagree about almost everything. But the printed one shows a round clearing very near your own roof, where the forester drew only trees. He must have walked past it a thousand times.',
      fx: [discover('hollow'), tense(8)],
    },
    {
      id: 'wash', label: 'Wash at the washstand', daily: true, if: [up('washstand')], time: 10,
      text: [
        { if: [season('winter'), fire('<', 13)], t: 'There is ice on the water in the jug. You break it and wash your face and hands anyway. You feel awake and clean, and clean hands make a bad stomach less likely today.' },
        { t: 'You wash your face and hands in cold water with the sliver of soap. You feel more like a person, and clean hands make a bad stomach less likely today.' },
      ],
      fx: [st('mind', 3), set('washed_today')],
    },

    // ----------------------------------------------------------------- the pull
    {
      label: 'Open the door and walk into the trees', at: 'door', risk: 'desperate',
      if: [fire('==', 0), phase('night'), day('>=', 4), any(stat('mind', '<', 45), flag('know_walked'))],
      text: 'Your hand is on the latch. The iron is warm, though the fire is out. You want very badly to walk out into the trees.',
      goto: 'story.walk',
    },

    // -------------------------------------------------------------- rest
    {
      id: 'sit', label: 'Sit by the fire and do nothing', at: 'fire', daily: true, if: [fire('>=', 30), phase('evening', 'night')], time: 30,
      text: [
        { if: [stat('mind', '<', 35)], t: 'You watch the flames for half an hour and think about nothing. Your head is quieter afterwards.' },
        { if: [wx('rain', 'downpour', 'storm')], t: 'Rain on the roof and the fire in the grate. You sit between them for half an hour and do nothing at all.' },
        { if: [wx('snow', 'blizzard')], t: 'Snow falls past the window without a sound. You sit by the fire for half an hour and let yourself rest.' },
        { t: 'You sit by the fire for half an hour. A log shifts and sends up sparks. You think about nothing much, and it rests you.' },
      ],
      fx: [st('mind', 4), st('rest', 2), tense(-4)],
    },
  ],
};
