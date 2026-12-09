// The cabin's own story choices: the opening, and the things the house reveals over time.
// Systemic actions (fire, food, sleep, gathering, crafting) live in game.ts; these are the authored ones.
import {
  day, discover, feature, fire, flag, give, has, inc, learn, noflag, not, note, phase, season, set, st, tense, unlock, wx, cue, snd, any, stat,
} from '../engine/dsl';
import type { Scene } from '../engine/types';

export const HUB: Scene = {
  id: 'hub',
  text: '',
  choices: [
    // ------------------------------------------------------------ first night
    {
      label: 'Look around', once: true, if: [flag('stoked')], time: 5,
      text: 'One room. Log walls, a bed with no bedding, a cupboard, a table, a window black with rain. A door with an iron latch. Nothing here is yours, and all of it seems to have been waiting.',
      fx: [unlock('room'), unlock('sleep'), note('woke_here')],
    },
    {
      label: 'Go through your pockets', once: true, if: [feature('room')], time: 5,
      text: 'A folding knife. Four matches in a crushed box. On your wrist, a watch you do not remember owning. Its second hand is going the wrong way.',
      fx: [give('folding_knife'), give('matches', 4), give('backward_watch')],
    },
    {
      label: 'Search the cupboard', once: true, if: [feature('room')], time: 10,
      text: 'Mouse dirt and a smell of old flour. One tin, some hard biscuit, a black iron pot, a chipped cup. At the sight of the tin your stomach turns over like something waking.',
      fx: [give('canned_beans'), give('hardtack', 2), give('pot'), give('cup'), give('candle_stub', 2), unlock('hunger'), unlock('thirst')],
    },
    {
      label: 'Look under the bed', once: true, if: [feature('room')], time: 5,
      text: 'A canvas rucksack coated with dust, and a blanket folded inside it. A name is inked under the flap. Someone has scratched it out with the point of a knife.',
      fx: [give('rucksack'), give('blanket'), unlock('inventory')],
    },
    {
      label: 'Look out of the window', at: 'window', if: [feature('room')], time: 2,
      text: [
        { if: [phase('night', 'evening'), wx('rain', 'downpour', 'drizzle', 'storm')], t: 'Rain crawls down the glass. Beyond it, the dark has the weight of a standing crowd. That is only trees.' },
        { if: [phase('night', 'evening'), wx('still')], t: 'Nothing moves. Not a needle. The trees stand in the clearing\'s edge like people who have stopped talking because you came in.' },
        { if: [phase('night', 'evening'), stat('mind', '<', 35)], t: 'Your own face in the glass. Behind it the forest. For a moment the two do not move together.' },
        { if: [phase('night', 'evening')], t: 'Your own face, lit from below by the fire, and through it the black wall of firs. The clearing is very small.' },
        { if: [wx('fog', 'mist')], t: 'Fog. The woodshed is a darker place in the grey. The first row of trees comes and goes.' },
        { if: [wx('snow', 'blizzard')], t: 'Snow falling straight down, without hurry, filling your tracks from the woodshed.' },
        { if: [phase('dawn')], t: 'Grey light climbs the trunks. Frost on the chopping stump. A thread of your own smoke lying flat over the clearing.' },
        { t: 'A clearing ringed with firs. A woodshed leaning on its own shadow. A path that goes in between the trees and does not come out anywhere you can see.' },
      ],
      fx: [unlock('weather'), unlock('time')],
    },
    {
      label: 'Go out to the woodshed', once: true, if: [feature('room'), flag('stoked')], time: 15,
      text: 'The cold has hands. The woodshed roof is half gone and the pile under it is dark with wet, but at the back, under bark, a few splits are dry. You carry in what you can hold.',
      fx: [give('birch_log', 3), give('branches', 3), give('damp_branches', 4), give('birch_bark', 2), unlock('outside'), st('warmth', -6)],
    },

    // ------------------------------------------------------------- early days
    {
      label: 'Search the woodshed properly', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 30,
      text: 'Behind the pile, hung on two nails: a hatchet, the handle dark with other hands, and a sharpening stone dished from years of knives. Whoever lived here looked after their edges.',
      fx: [give('hatchet'), give('whetstone'), give('cord', 2)],
    },
    {
      label: 'Lift the tarp in the lean-to', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 20,
      text: 'A workbench, sound under its dust. A hammer. A jar of bent nails. Two boards put by for some job that was never begun. With a little work this could be a place to make things.',
      fx: [set('found_workbench'), give('hammer'), give('nails', 10), give('board', 3), unlock('cabin'), unlock('build')],
    },
    {
      label: 'Follow the path to the stream', once: true, if: [feature('outside'), day('>=', 2), phase('dawn', 'morning', 'afternoon')], time: 25,
      text: 'Forty paces through the firs, water over brown stones, so cold it aches in your teeth. You fill what you have. On the far bank, something has been drinking: the mud is cut with tracks.',
      fx: [give('dirty_water', 3), set('found_stream'), unlock('thirst')],
    },
    {
      label: 'Look at the old well', once: true, if: [feature('outside'), day('>=', 3)], time: 10,
      text: 'A stone ring behind the cabin, the winch rotted, the rope gone. You drop a pebble. It falls a long time. With rope, a bucket and a board, it would give water again.',
      fx: [set('found_well'), unlock('cabin'), unlock('build')],
    },
    {
      label: 'Try the hatch above the bed', once: true, if: [feature('room'), day('>=', 3)], time: 30,
      text: 'It gives on the third shove. Dust, roof beams, a tin trunk. Inside: a sweater, a kettle, a forester\'s journal, and a map inked by hand on the back of a seed catalogue. Paths. Marks. Nine small squares in a ring.',
      fx: [set('attic_open'), unlock('attic'), give('wool_sweater'), give('kettle'), give('forester_journal'), give('map_forester'), note('attic_found'),
        unlock('map'), discover('blind'), discover('weir'), discover('tower'), discover('cemetery'), tense(-5)],
    },
    {
      label: 'Look at the boards by the fireplace', once: true, if: [feature('room'), day('>=', 6)], time: 10,
      text: 'You have walked over it for days. A low door set flat in the floor, bound in iron, with a keyhole cut like a small flame. The boards around it are warm to the palm. There is no cold air from beneath.',
      fx: [note('basement_door'), set('seen_basement_door'), tense(6), cue('shadow')],
    },
    {
      label: 'Unlock the door in the floor', once: true, if: [flag('seen_basement_door'), has('ninth_key')], time: 10,
      text: 'The key turns as if oiled yesterday. The door lifts on a counterweight you cannot see. Nine stone steps go down into warmth and the smell of old smoke.',
      fx: [set('basement_open'), unlock('basement'), snd('creak')], goto: 'story.basement',
    },
    { label: 'Go down under the cabin', if: [flag('basement_open')], time: 2, goto: 'story.basement' },

    // -------------------------------------------------------------- small acts
    {
      label: 'Cut a notch for the day', at: 'door', if: [has('folding_knife'), noflag('notched_today'), feature('time')], time: 2,
      text: [
        { if: [flag('deathmark')], t: 'You cut today\'s notch in the doorframe beside the others. One of the others is deeper than you cut them.' },
        { t: 'You cut a notch in the doorframe. It is a small thing to do against a forest, but it is yours.' },
      ],
      fx: [set('notched_today'), st('mind', 2), inc('notches')],
    },
    {
      label: 'Write in the forester\'s journal', if: [has('forester_journal'), noflag('wrote_today')], time: 15,
      text: 'You write the weather, the wood burned, what you heard. It steadies you. Halfway down the page you notice you have copied his way of crossing a seven.',
      fx: [set('wrote_today'), st('mind', 4)],
    },
    {
      label: 'Learn the fire-carrying from the journal', once: true, if: [has('forester_journal'), day('>=', 7), noflag('know_ember')], time: 20,
      text: 'A page of small drawings: a clay pot, ash below, coals between, ash above. "For the other eight. A day at most." You read it three times.',
      fx: [set('know_ember'), learn('ember_pot'), set('know_hearth_houses'), note('nine_hearths'), note('ember_pot')],
    },

    {
      label: "Lay the surveyor's map over the forester's", once: true, if: [has('surveyor_map')], time: 15,
      text: 'The printed sheet and the inked one disagree about almost everything. But the printed one shows a round clearing, very near your own roof, where the forester drew only trees. He must have walked past it a thousand times.',
      fx: [discover('hollow'), tense(8)],
    },

    // ----------------------------------------------------------------- the pull
    {
      label: 'Open the door and walk into the trees', at: 'door', risk: 'desperate',
      if: [fire('==', 0), phase('night'), day('>=', 4), any(stat('mind', '<', 45), flag('know_walked'))],
      text: 'Your hand is on the latch. It is not cold. Out there the dark is not empty; it is patient.',
      goto: 'story.walk',
    },

    // -------------------------------------------------------------- reminders
    {
      label: 'Sit by the fire and do nothing', at: 'fire', if: [fire('>=', 30), phase('evening', 'night'), not(season('thaw'))], time: 30,
      text: [
        { if: [stat('mind', '<', 35)], t: 'You watch the flames until they are only flames again. It takes a while.' },
        { if: [wx('rain', 'downpour', 'storm')], t: 'Rain on the roof tiles, fire in the grate, and you between them. For half an hour that is the whole of the world, and it is enough.' },
        { if: [wx('snow', 'blizzard')], t: 'Snow against the glass makes no sound at all. The fire talks to itself. You let it.' },
        { t: 'The fire settles. A log shifts and sends up sparks. You find you have been thinking of nothing, which is a kind of rest.' },
      ],
      fx: [st('mind', 4), st('rest', 2), tense(-4)],
    },
  ],
};
