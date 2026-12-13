// The cabin's own story choices: the opening, and the things the house reveals over time.
// Systemic actions (fire, food, sleep, gathering, crafting) live in game.ts; these are the authored ones.
import {
  any, bright, confirm, cue, mice, day, discover, feature, fire, flag, forecast, give, has, hasTag, inc, learn, note, phase, set, snd, st, stat, tense,
  unlock, unset, unsure, up, v, win, wx, noflag, season,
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
        { if: [wx('drizzle', 'rain', 'downpour', 'storm')], t: 'One room with log walls. A bed with no bedding, a cupboard, a table, the fireplace. The window has no glass, only rags stuffed in the frame, dark with rain. Over the bed the ceiling has a brown stain. None of it is yours.' },
        { t: 'One room with log walls. A bed with no bedding, a cupboard, a table, the fireplace. The window has no glass, only rags stuffed in the frame. Over the bed the ceiling has a brown stain. None of it is yours.' },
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
      label: 'Look out of the window', at: 'window', noRepeat: true, if: [feature('room')], time: 2,
      text: [
        { if: [win('boarded')], t: 'Boards over the window, nailed close. You cannot see out, and nothing outside can see in. You could pry one off, but the cold would come in with the view.' },
        { if: [win('open', 'rags'), phase('night', 'evening')], t: 'You pull a corner of the rags out of the empty frame. Cold air comes in at once, and the dark smells of wet firs. You can just make out the low shape of a woodshed leaning against the cabin.' },
        { if: [win('open', 'rags'), flag('found_workbench')], t: 'You look out through the empty frame, the cold on your face. A clearing ringed with firs. The woodshed leans to one side, and on the far wall the lean-to stands open over the workbench.' },
        { if: [win('open', 'rags')], t: 'You pull the rags aside and look out, the cold on your face. A clearing ringed with firs. The woodshed leans to one side, and on the far wall a lean-to hides under a tarp. A path goes in between the trees.' },
        { if: [phase('night', 'evening'), wx('rain', 'downpour', 'drizzle', 'storm')], t: 'Rain runs down the glass. Outside it is completely dark. You can just make out the first trees, and the low shape of a woodshed leaning against the cabin.' },
        { if: [phase('night', 'evening'), wx('still')], t: 'Nothing moves outside. Not a branch, not a needle. The trees at the edge of the clearing stand very straight, and the woodshed beside the cabin does not even creak.' },
        { if: [phase('night', 'evening'), stat('mind', '<', 35)], t: 'Your own face in the glass, lit by the fire, with the forest behind it. For a moment your reflection moves a little after you do.' },
        { if: [phase('night', 'evening')], t: 'Your own face in the glass, lit from below by the fire, and behind it the black firs. The clearing is very small. A woodshed hunches against the side of the cabin.' },
        { if: [wx('fog', 'mist')], t: 'Fog. The woodshed is a darker shape in the grey. The first row of trees comes and goes.' },
        { if: [wx('snow', 'blizzard')], t: 'Snow is falling straight down. It has already covered the path to the woodshed.' },
        { if: [phase('dawn'), flag('found_workbench')], t: 'Grey light is coming up between the trunks. The woodshed leans against the cabin, and on the far wall the lean-to stands open over the workbench.' },
        { if: [flag('found_workbench')], t: 'A clearing ringed with firs. The woodshed leans to one side, and on the far wall the lean-to stands open over the workbench. A path goes in between the trees, and you cannot see where it comes out.' },
        { if: [phase('dawn'), fire('>', 0)], t: 'Grey light on the trunks. The smoke from your chimney lies flat over the clearing, past the woodshed roof. Against the far wall a lean-to sits under a tarp.' },
        { if: [phase('dawn')], t: 'Grey light is coming up between the trunks. The clearing is empty except for the woodshed at the side of the cabin, and a lean-to on the other side with a tarp tied over it.' },
        { t: 'A clearing ringed with firs. The woodshed leans to one side, and on the far wall a lean-to hides under a tarp. A path goes in between the trees, and you cannot see where it comes out.' },
      ],
      fx: [unlock('weather'), unlock('time'), forecast(), set('saw_shed')],
    },
    {
      label: 'Go out to the woodshed', once: true, if: [feature('room'), flag('saw_shed')], time: 15,
      text: [
        { if: [season('winter', 'firstsnow')], t: 'It is bitterly cold outside. The woodshed roof is half gone and the pile is soaked, but a few split logs at the back are dry. You carry in what you can. Behind the cabin is a ring of mossy stones: an old well.' },
        { t: 'It is cold outside. The woodshed roof is half gone and the pile is soaked, but a few split logs at the back are dry. You carry in what you can. Behind the cabin is a ring of mossy stones: an old well.' },
      ],
      fx: [give('birch_log', 3), give('branches', 3), give('damp_branches', 4), give('birch_bark', 2), unlock('outside'), set('found_well'), st('warmth', -6)],
    },

    // ------------------------------------------------------------- early days
    {
      label: 'Search the woodshed properly', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 30,
      text: 'Behind the pile, hanging on two nails: a hatchet with its handle worn dark by use, and a whetstone hollowed out by years of sharpening. A coil of cord. Whoever lived here kept their tools sharp.',
      fx: [give('hatchet'), give('whetstone'), give('cord', 2)],
    },
    {
      label: 'Lift the tarp in the lean-to', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 20,
      text: 'You untie the tarp and fold it. Under it: a workbench, sound under the dust. A hammer, a jar of bent nails, and three boards put by for some job that was never started.',
      fx: [set('found_workbench'), give('tarp'), give('hammer'), give('nails', 10), give('board', 3), unlock('cabin'), unlock('build')],
    },
    // ------------------------------------------------- looking harder: what a light, a hammer or a hard hour turns up
    {
      label: 'Search the dark back of the woodshed with a light', once: true, if: [feature('outside'), day('>=', 3)], time: 30,
      needs: [bright(1)], hint: 'The back of the woodshed is pitch dark at any hour. You need a light you can carry.',
      text: 'Behind the stacked frames, wrapped in sacking and leaned against the back wall: a whole pane of window glass, and a second one broken in three. Whoever lived here meant to glaze the window again.',
      fx: [give('window_pane'), give('glass_shard', 3), st('mind', 3)],
    },
    {
      label: 'Pull apart the old cold frame behind the woodshed', once: true, if: [feature('outside'), day('>=', 3), phase('dawn', 'morning', 'afternoon')], time: 40,
      needs: [hasTag('hammer')], hint: 'The nails are rusted in. You need a hammer to draw them.',
      text: 'A rotten cold frame lies in the nettles. You claw it apart board by board. Two boards are still sound, the nails come out straight enough to use again, and one hinge still turns. The glass is in pieces in the grass.',
      fx: [give('board', 2), give('nails', 6), give('hinge'), give('glass_shard', 3), st('warmth', -4)],
    },
    {
      label: 'Shift the whole woodpile', once: true, if: [feature('outside'), day('>=', 4), phase('dawn', 'morning', 'afternoon')], time: 60,
      text: 'An hour of hauling. Under the bottom layer of logs: a roll of tar paper and two lengths of old gutter, flattened under the weight. And a mouse nest of chewed sacking, still warm. It is not far from the woodpile to your stores.',
      fx: [give('tar_paper'), give('rusted_gutter'), set('mouse_nest'), st('rest', -8), st('warmth', -4)],
    },
    {
      label: 'Burn out the mouse nest from the woodpile', once: true, if: [flag('mouse_nest'), feature('outside')], time: 15,
      text: 'You carry the nest out on a shovel, sacking and droppings and all, and burn it at the edge of the clearing. Something small runs out of it into the grass. There will be fewer of them now.',
      fx: [unset('mouse_nest'), mice(-15)],
    },
    {
      label: 'Search the far eaves of the attic with a light', once: true, if: [flag('attic_open')], time: 30,
      needs: [bright(1)], hint: 'The far end of the attic, where the roof comes down to the floor, is too dark to search without a light.',
      text: 'On your knees under the low end of the roof, with the light held close. Behind a beam: a roll of grey felt, a buckled square of roofing tin, and a jar of roofing nails, sorted by size.',
      fx: [give('felt', 2), give('sheet_metal'), give('nails', 8)],
    },
    {
      label: 'Look along the cellar walls with a light', once: true, if: [flag('basement_open')], time: 30,
      needs: [bright(1)], hint: 'The corners of the cellar are black. You need a light you can carry.',
      text: 'Along the foot of the stone wall, under old sacking: bricks stacked in rows, a sack of lime gone hard at the corners, and a crock of clay. Someone built the chimney with care and kept enough to mend it.',
      fx: [give('brick', 4), give('lime'), give('clay', 2)],
    },
    {
      label: 'Follow the path', once: true, if: [feature('outside'), hasTag('vessel'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 25,
      text: 'Forty paces through the firs, a stream runs over brown stones. The water is so cold it makes your teeth ache. You fill what you carry. On the far bank there are hoof prints in the mud where deer came down to drink.',
      fx: [give('dirty_water', 2), set('found_stream'), unlock('thirst')],
    },
    {
      label: 'Look into the old well', once: true, if: [feature('outside'), flag('found_well'), day('>=', 3)], time: 10,
      text: 'You lean over the ring of stones behind the cabin. The winch has rotted and the rope is gone. You drop a pebble and it falls for a long time. With rope, a bucket and a board it would give water again.',
      fx: [set('found_well'), unlock('cabin'), unlock('build')],
    },
    {
      label: 'Try the hatch above the bed', once: true, if: [feature('room'), day('>=', 3)], time: 30,
      text: 'It gives on the third shove. Dust, roof beams and a tin trunk. In the trunk: a sweater, a kettle, a forester\'s journal, and a map inked on the back of a seed catalogue. Nine small squares: eight in a ring, one in the middle.',
      fx: [set('attic_open'), unlock('attic'), give('wool_sweater'), give('kettle'), give('forester_journal'), give('map_forester'), note('attic_found'),
        unlock('map'), discover('blind'), discover('weir'), discover('tower'), discover('cemetery'), tense(-5)],
    },
    {
      label: 'Look at the boards by the fireplace', once: true, if: [feature('room'), day('>=', 6)], time: 10,
      text: [
        { if: [any(has('key_frag_a'), has('key_frag_b'), has('key_frag_c'))], t: 'A low iron-bound door, set flat in the floor by the fireplace. It is locked. The keyhole is shaped like a small flame. Your broken piece of key was made for a lock like this. The boards are warm: something below is kept warm.' },
        { t: 'A low iron-bound door, set flat in the floor by the fireplace. It is locked, and nothing you own fits the keyhole, which is shaped like a small flame. The boards are warm: something below is being kept warm. Somewhere there is a key.' },
      ],
      fx: [note('basement_door'), set('seen_basement_door'), tense(6), cue('shadow')],
    },
    {
      label: 'Unlock the door in the floor', once: true, if: [flag('seen_basement_door'), has('ninth_key')], time: 10,
      text: 'The key turns easily, as if the lock was oiled yesterday. The door lifts on a counterweight you cannot see. Iron rungs are set in the stone below it, going down into warm air that smells of old smoke.',
      fx: [set('basement_open'), unlock('basement'), snd('creak')], goto: 'story.basement',
    },
    { label: 'Go down under the cabin', if: [flag('basement_open')], time: 2, goto: 'story.basement' },

    // -------------------------------------------------------- the doorframe
    {
      id: 'notch', label: 'Cut a notch for the day', at: 'door', daily: true, if: [hasTag('blade'), feature('time'), any(flag('saw_marks'), v('notches', '>=', 1))], time: 2,
      text: [
        { if: [flag('deathmark')], t: `You cut today's notch beside the others. The deep one is there in the row. You don't remember cutting it, and you try not to look at it.` },
        { if: [v('notches', '==', 0)], t: `You cut your first notch beside the three old ones. Your knife slips into the same angle without trying. You don't know why you would have cut those three.` },
        { if: [v('notches', '==', 1)], t: `A second notch beside the first. Your wrist leans left on the cut, the same as in the old three. It feels like something you have done many times.` },
        { if: [v('notches', '==', 2)], t: `Three of yours now, next to the three you can't account for. You stand with the knife a while and wonder who was counting days before you woke here.` },
        { if: [v('notches', '==', 3)], t: `You were already reaching for the knife before you decided to. Cutting a notch in a stranger's doorframe should feel odd. It doesn't.` },
        { if: [v('notches', '==', 4)], t: `Four. You count them with a fingertip, then the three old ones, then Toma's tally lower down. The numbers don't add up to anything. Cutting the notch calms you anyway.` },
        { if: [v('notches', '==', 5)], t: `The notch comes out clean and deep. Whoever cut the first three cut them exactly like this. That doesn't surprise you as much as it should.` },
        { if: [v('notches', '==', 6)], t: `You cut today's notch and breathe out. You are sure you would notice if you ever skipped a day.` },
        { if: [v('notches', '==', 7)], t: `You set the new cut against the old three. Same angle, same depth. The same hand cut them.` },
        { if: [v('notches', '==', 8)], t: `You cut it while thinking about something else. When you look down, the notch is perfect. Your hands have done this more often than you remember.` },
        { if: [v('notches', '==', 9)], t: `The doorframe is starting to look like a calendar. You cut today's mark at the end of the row.` },
        { if: [v('notches', '==', 10)], t: `You try cutting today's notch with your other hand. It comes out ragged, and you go over it again with your right hand.` },
        { if: [v('notches', '==', 11)], t: `You cut the notch and run your thumb along the row. Eleven days of your own. Before them, three you can't remember, and a hand's width of bare wood between.` },
        { if: [v('notches', '==', 12)], t: `You say the number aloud as you cut, as children do when they count. You don't remember who taught you to do that.` },
        { if: [v('notches', '==', 13)], t: `The frame is rough under your thumb. You think about the three old notches again. Maybe you did mean to cut them.` },
        { if: [v('notches', '==', 14)], t: `You cut today's notch. It is a habit now, as fixed as feeding the fire.` },
        { if: [v('notches', '==', 15)], t: `A small neat cut, then you wipe the knife on your sleeve. Marking the days keeps your head clear.` },
        { t: `You cut today's notch at the end of the row, after the old three and Toma's older tally.` },
      ],
      fx: [st('mind', 2), inc('notches'), unset('deathmark')],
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
      text: 'Toma cut his notches small and straight. Yours are deeper and lean to the left. Right after his 14 X come three notches that lean left, then a gap, then your own row. You don\'t remember cutting those three.',
      fx: [set('saw_three'), note('notch_tally'), st('mind', -3), tense(5)],
    },

    // -------------------------------------------------------------- small acts
    {
      id: 'write', label: 'Write in the forester\'s journal', daily: true, if: [has('forester_journal')], time: 15,
      text: [
        { if: [unsure()], t: 'You go back over the pages you wrote when your head was bad. Some of it you cross out. The rest you write out again, clearly, so that you can trust it.' },
        { if: [day('>=', 9), v('writes', '>=', 2), noflag('know_handwriting')], t: 'You write down the weather, the wood you burned and what you heard in the night. Halfway down the page you stop. You cross your sevens the way the last pages of this journal do.' },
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
    {
      id: 'look_marks', label: 'Look at the marks on the doorframe', at: 'door', once: true, if: [feature('time')], time: 3,
      text: [
        { if: [hasTag('blade')], t: 'Marks are cut low on the doorframe: a small, neat tally, then three deeper notches that lean to the left. The wood inside them has gone grey. Your thumb fits the third. You want to cut a fourth, and you don\'t know why.' },
        { t: 'Marks are cut low on the doorframe: a small, neat tally, then three deeper notches that lean to the left. The wood inside them has gone grey. Your thumb fits the third. With a knife you would cut a fourth. You don\'t know why.' },
      ],
      fx: [set('saw_marks'), st('mind', -2), tense(3)],
    },
  ],
};
