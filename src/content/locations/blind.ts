import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, all, any, cue, daylight, flag, give, has, hasTag, hurt, loot, lowMind, noflag, not, note, npc, phase, set,
  since, snd, st, stamp, stat, takeTag, talk, tense, time, unset, wx,
} from '../../engine/dsl';

const RAIN = wx('drizzle', 'rain', 'downpour', 'storm');
const SNOWFALL = wx('snow', 'blizzard');
const WET = wx('drizzle', 'rain', 'downpour', 'storm', 'frost', 'snow', 'blizzard');
/** Bogdan no longer lives at the blind. */
const EMPTY = any(npc('bogdan', 'home'), npc('bogdan', 'dead'), npc('bogdan', 'gone'));
/** He still lives here, and you have met him. */
const HOME = npc('bogdan', 'met');
/** You left him a gift, a day has passed, and he has put something back under the stone. */
const REFILLED = all(flag('blind_left_gift'), since('blind_gift', '>=', 1), HOME);

export const location: LocationDef = {
  id: 'blind',
  name: "The Hunter's Blind",
  blurb: 'A plank hide in an old beech, a snare line, and a fire ring somebody keeps swept.',
  kind: 'forest',
  ink: { x: 30, y: 40 },
  routes: [
    { id: 'deer_path', name: 'The deer path', desc: 'A narrow trod through beech and hazel, kept open by hooves.', min: 35, risk: 0, tags: ['forest'] },
  ],
  start: 'blind.start',
  scenes: [
    {
      id: 'blind.start',
      title: "The Hunter's Blind",
      text: [
        { if: [npc('bogdan', 'dead')], t: 'The hide sits in its beech as before. Leaves have filled the kettle and drifted over the fire ring. Nobody has swept them out, and nobody will.' },
        { if: [npc('bogdan', 'home'), npc('bogdan', 'companion')], t: 'Moș Bogdan stops at the edge of his old fire ring and looks it over. He kicks a leaf out of it. "Still mine," he says.' },
        { if: [npc('bogdan', 'home')], t: 'The hide sits empty in its beech. The fire ring is swept and cold, the bedroll gone, the kettle hung upside down on a branch to keep it dry.' },
        { if: [npc('bogdan', 'keep')], t: 'The hide sits empty in its beech. The fire ring is swept and cold, and the kettle is gone from its branch. Moș Bogdan is keeping a hearth fire now.' },
        { if: [npc('bogdan', 'gone')], t: 'The hide sits empty in its beech. The fire ring is cold. Wherever Moș Bogdan went, it was not back here.' },
        { if: [npc('bogdan', 'unknown'), RAIN], t: 'A hide of grey planks sits in the fork of a great beech, dripping. Below it a fire ring sends up a thread of smoke under a tarp. Somebody lives here.' },
        { if: [npc('bogdan', 'unknown')], t: 'A hide of grey planks sits in the fork of a great beech. Below it are a fire ring with a thread of smoke, a black kettle, and a bedroll under a tarp. Somebody lives here.' },
        { if: [npc('bogdan', 'guest'), since('bogdan_guest', '<', 1)], t: 'Moș Bogdan is banking his fire with ash and rolling his bedroll tight. He doesn\'t hurry. He looks round the blind as if fixing it in his head.' },
        { if: [npc('bogdan', 'guest')], t: 'The fire ring is banked under ash and the bedroll is gone. Moș Bogdan is down at your cabin. The kettle hangs upside down on its branch.' },
        { if: [afterDark()], t: 'Moș Bogdan\'s fire is a red eye under the beech. He sits with his back to the trunk, a shape in a lambskin hat, and doesn\'t get up.' },
        { if: [RAIN], t: 'Rain drips from the hide in the beech. Moș Bogdan sits under his tarp with his knees up, the fire hissing at the edge of it.' },
        { if: [SNOWFALL], t: 'Snow lies on the hide\'s roof and along every branch of the beech. Moș Bogdan has dug his fire out and sits close over it.' },
        { t: 'A hide of grey planks sits in the fork of the great beech. Moș Bogdan sits on a log against the trunk, mending wire, with the kettle on the coals.' },
      ],
      choices: [
        { label: 'Go closer to the fire', if: [npc('bogdan', 'unknown')], goto: 'bogdan.meet' },
        { label: 'Speak with Moș Bogdan', if: [HOME, not(npc('bogdan', 'guest'))], fx: [talk('bogdan')] },
        {
          label: 'Climb to the hide', if: [npc('bogdan', 'known')], risk: 'uncertain', time: 5,
          outcomes: [
            {
              w: 80, mods: [{ if: [WET], mul: 0.6 }],
              text: 'Nine rungs are nailed to the trunk, each worn hollow in the middle. You go up them slowly, testing each one.',
              goto: 'blind.hide',
            },
            {
              w: 20, mods: [{ if: [stat('rest', '<', 30)], mul: 1.6 }],
              text: 'The sixth rung turns under your boot. You come down the trunk faster than you went up, and land with your ankle folded under you.',
              fx: [hurt('sprain'), st('health', -5), tense(4)],
            },
          ],
        },
        { label: 'Walk the snare line', if: [npc('bogdan', 'known')], time: 10, goto: 'blind.snares' },
        { label: 'Follow the trod to the salt lick', if: [npc('bogdan', 'known')], time: 5, goto: 'blind.lick' },
        { label: 'Look under the beech roots', if: [npc('bogdan', 'known')], goto: 'blind.cache' },
        { label: 'Study the old tracks', if: [npc('bogdan', 'known')], goto: 'blind.tracks' },
        {
          label: 'Gather what the beech has dropped', if: [npc('bogdan', 'known')], time: 30,
          text: 'You work round the trunk on your knees. Dead twigs, fallen sticks, strips of bark, whatever the old tree has let go of. Your arms fill.',
          fx: [loot('forest')],
        },
        { label: 'Head home', goto: 'leave' },
      ],
    },
    {
      id: 'blind.hide',
      title: 'The hide',
      text: [
        { if: [EMPTY], t: 'A box of planks, a bench, a slot at eye height. Dust lies on the bench now. A spider has strung the slot from corner to corner.' },
        { if: [afterDark()], t: 'A box of planks, a bench, a slot at eye height. Through it the salt lick is a paler patch in the dusk. The planks smell of tobacco and wet wool.' },
        { t: 'A box of planks, a bench polished by one man sitting, a slot at eye height. Through it you can see the salt lick and forty paces of leaf. It smells of tobacco.' },
      ],
      choices: [
        {
          label: 'Sit and watch the wood', if: [daylight()], daily: true, time: 30,
          text: [
            { if: [wx('rain', 'drizzle', 'downpour')], t: 'Rain ticks on the planks an inch above your head and never reaches you. A wren works the bark below, unhurried. For half an hour nothing is asked of you.' },
            { t: 'A jay crosses. Beech leaves come down one at a time. A roe doe steps to the lick, tastes the air, and stays. For half an hour nothing is asked of you.' },
          ],
          fx: [st('mind', 6), st('rest', 3), tense(-8)],
        },
        {
          label: 'Watch the salt lick', if: [phase('dusk')], daily: true, time: 30,
          text: [
            { if: [lowMind()], t: 'A pale shape stands at the salt lick. It doesn\'t lower its head to the salt. It is looking at the slot, and it has been looking at the slot the whole time.' },
            { t: 'The light goes blue. A pale shape is standing at the salt lick; you didn\'t see it arrive. It is tall at the shoulder, and it doesn\'t lower its head to the salt.' },
          ],
          fx: [cue('stag'), tense(8), st('mind', -3), note('blind_stag_lick')],
        },
        {
          label: 'Search the hide', once: true, time: 15,
          text: [
            { if: [HOME], t: 'Under the bench are a coil of cord and a tin of dry twigs and bark, kept for a wet day. "Take what you need," he calls up. "Leave the tin."' },
            { t: 'Under the bench are a coil of cord and a tin of dry twigs and bark, kept for a wet day. Above the slot, knife tallies run in rows of nine.' },
          ],
          fx: [give('cord', 2), give('twigs', 3), give('birch_bark', 2)],
        },
        {
          label: 'Count the tallies', once: true,
          text: [
            { if: [HOME], t: 'Rows of nine, year on year, the cuts gone grey. The newest row has eight, with the knife still standing in the plank. "Take it," he calls up. "I\'ve stopped counting."' },
            { t: 'Rows of nine, year on year, the cuts gone grey. The newest row has eight. The ninth has been started and left, with the knife point still standing in the plank.' },
          ],
          fx: [give('folding_knife'), note('blind_tally')],
        },
        { label: 'Climb down', goto: 'blind.start' },
      ],
    },
    {
      id: 'blind.snares',
      title: 'The snare line',
      text: [
        { if: [EMPTY], t: 'Pegs stand along a hare run, one every twenty paces. The loops have been lifted and the pegs left in. The line is closed, not abandoned.' },
        { t: 'Wire loops run along a hare run, one every twenty paces, each set a fist above the ground and brushed in with fern. A careful hand. The last is behind a fallen hornbeam.' },
      ],
      choices: [
        {
          label: 'Free the fox in the last snare', if: [not(EMPTY)], once: true, risk: 'uncertain', time: 15,
          outcomes: [
            {
              w: 75, mods: [{ if: [has('gloves')], mul: 1.6 }, { if: [hasTag('blade')], mul: 1.3 }],
              text: 'A young fox is caught by the hind leg, flat to the earth with fear. You work the wire loose. It bolts, stops once at the hazels, and looks back.',
              fx: [st('mind', 6), tense(-4), give('snare')],
            },
            {
              w: 25,
              text: 'You get the wire loose and the fox gets your hand. Four punctures, quick as a sewing machine. Then it is gone and you are holding your wrist.',
              fx: [hurt('bite'), st('health', -6), give('snare')],
            },
          ],
        },
        {
          label: 'Take the hare from the third snare', if: [not(EMPTY)], once: true, time: 10,
          text: 'A hare lies cold and clean in the loop, taken some time in the night. You reset the wire as you found it. It is the least you can do.',
          fx: [give('raw_meat', 2), give('hide')],
        },
        {
          label: 'Take the spare snares', once: true,
          text: 'Two wire loops and a twist of cord hang from a nail in the hornbeam, at hand height. They have been left for whoever comes next.',
          fx: [give('snare', 2), give('cord')],
        },
        { label: 'Back to the beech', goto: 'blind.start' },
      ],
    },
    {
      id: 'blind.lick',
      title: 'The salt lick',
      text: [
        { if: [wx('frost', 'snow', 'blizzard')], t: 'A grey block of salt sits on a stump, tongue-hollowed and frosted white. The ground round it is stamped hard, every print filled with a coin of ice.' },
        { if: [afterDark()], t: 'A grey block of salt sits on a stump, tongue-hollowed. The ground round it is stamped bare. One print near the stump is as long as your forearm, and fresh.' },
        { t: 'A grey block of salt sits on a stump, hollowed by tongues. The ground round it is stamped bare by small sharp hooves. The whole wood comes here, one at a time.' },
      ],
      choices: [
        {
          label: 'Break off some salt', once: true, needs: [any(hasTag('chop'), hasTag('hammer'), hasTag('blade'), has('stone'))],
          hint: 'It is as hard as the stump. You need something to strike it with.',
          text: 'You knock a corner from the block and leave the rest. Half for the house and half for the wood: somebody cut that into the stump long ago, in letters as deep as a thumb.',
          fx: [give('salt', 2), note('blind_salt_half')],
        },
        {
          label: 'Wait downwind', if: [phase('dawn', 'morning')], daily: true, time: 40,
          text: [
            { if: [wx('mist', 'fog')], t: 'Mist stands in the hollow. Three roe deer come out of it without a sound, lick, lift their heads, lick. One looks straight at you and decides you are a stump.' },
            { t: 'Three roe deer come down the trod without a sound, lick, lift their heads, lick. One looks straight at you for a long time and decides you are a stump.' },
          ],
          fx: [st('mind', 7), tense(-8)],
        },
        {
          label: 'Measure the long print', if: [afterDark()], once: true,
          text: 'Two-toed. Your hand, spread, doesn\'t span it. A little behind it is a second print exactly like the first, facing the same way.',
          fx: [tense(6), note('blind_stag_lick')],
        },
        { label: 'Back to the beech', goto: 'blind.start' },
      ],
    },
    {
      id: 'blind.cache',
      title: 'Under the roots',
      text: [
        { if: [REFILLED], t: 'The beech stands on its roots like a hand on its fingertips. Under the flat stone the oilcloth bundle is fat again, and retied with a tighter knot than yours.' },
        { if: [flag('blind_left_gift')], t: 'The beech stands on its roots like a hand on its fingertips. Your gift is still under the flat stone, tied in with your own knot.' },
        { if: [HOME], t: 'The beech stands on its roots like a hand on its fingertips. Under a flat stone is a bundle of oilcloth tied with bootlace. From his log, Moș Bogdan watches you find it.' },
        { t: 'The beech stands on its roots like a hand on its fingertips. In the dry hollow beneath, a flat stone has been set, and under the stone a bundle of oilcloth tied with bootlace.' },
      ],
      choices: [
        {
          label: 'Open the bundle', once: true, time: 10,
          text: 'Strips of pastramă, dark and hard, wrapped in a page of Scînteia. A coil of cord. A pencil note: *Take half. Tie it again.*',
          fx: [give('dried_meat', 2), give('cord', 2), give('newspaper')],
        },
        {
          label: 'Open the bundle again', if: [REFILLED], time: 5,
          text: 'Your gift is gone. In its place are two strips of pastramă and a length of good cord. There is no note this time. There doesn\'t need to be.',
          fx: [give('dried_meat', 1), give('cord', 1), unset('blind_left_gift'), st('mind', 3)],
        },
        {
          label: 'Take the hatchet', if: [not(hasTag('chop'))], once: true,
          text: [
            { if: [HOME], t: 'A short hatchet lies behind the bundle, oiled and wrapped in sacking. "Take it," he says from his log. "I\'ve another. Keep it sharp."' },
            { t: 'A short hatchet lies behind the bundle, oiled and wrapped in sacking. The handle is dark with years of one hand. It fits yours well enough.' },
          ],
          fx: [give('hatchet')],
        },
        {
          label: 'Leave tobacco under the stone', if: [HOME, noflag('blind_left_gift'), hasTag('tobacco')],
          text: 'You tie a pinch of tobacco into the bundle, your knot beside the old one, and set the stone back. It is a small thing. It feels like signing your name somewhere safe.',
          fx: [takeTag('tobacco', 1), set('blind_left_gift'), stamp('blind_gift'), st('mind', 3)],
        },
        {
          label: 'Leave salt under the stone', if: [HOME, noflag('blind_left_gift'), hasTag('salt')],
          text: 'You tie a twist of salt into the bundle, your knot beside the old one, and set the stone back. Half for the house, half for the wood.',
          fx: [takeTag('salt', 1), set('blind_left_gift'), stamp('blind_gift'), st('mind', 3)],
        },
        {
          label: 'Leave something under the stone', if: [HOME, noflag('blind_left_gift'), not(hasTag('tobacco')), not(hasTag('salt'))],
          needs: [any(hasTag('tobacco'), hasTag('salt'))], hint: 'Tobacco or salt would be the right sort of thing.',
          text: 'You have nothing he would want.',
        },
        { label: 'Back to the beech', goto: 'blind.start' },
      ],
    },
    {
      id: 'blind.tracks',
      title: 'The old tracks',
      text: [
        { if: [wx('snow', 'blizzard')], t: 'Under the hide the ground dips where many feet once pressed it. Snow has filled the prints and kept their shapes, a pale road going north between the trunks.' },
        { t: 'Below the hide the leaf mould is pressed into a road of footprints, weeks old and hardened. Boots, shoes, a child\'s sandals, bare feet. All going north, all at a walk.' },
      ],
      choices: [
        {
          label: 'Look more closely', once: true, time: 10,
          text: [
            { if: [HOME], t: 'No one ran. No one turned to look behind. The strides are as even as a clock. One line of prints comes back the other way. Behind you, Moș Bogdan has stopped working to watch.' },
            { t: 'No one ran. No one turned to look behind. The strides are as even as a clock. And at the edge, alone, one line of prints comes back the other way.' },
          ],
          fx: [tense(5), note('blind_tracks')],
        },
        {
          label: 'Follow the tracks north', risk: 'risky', time: 40, if: [not(flag('blind_tracks_end'))],
          outcomes: [
            {
              w: 55, mods: [{ if: [hasTag('compass')], mul: 1.8 }, { if: [daylight()], mul: 1.3 }],
              text: 'Two hundred paces on, the road of prints stops. All of them, mid-stride, at a hazel thicket and nothing else. The nuts have fallen and nobody has gathered them.',
              fx: [give('hazelnuts', 3), set('blind_tracks_end'), tense(6), st('mind', -3), note('blind_tracks_end'), snd('silence')],
            },
            {
              w: 45, mods: [{ if: [afterDark()], mul: 1.6 }, { if: [wx('fog', 'mist', 'snow', 'blizzard')], mul: 1.5 }],
              text: 'The prints thin out among the firs, and then every hollow looks like a print. When you think to turn round, the beech is not behind you. It takes an hour to find it.',
              fx: [time(60), st('mind', -6), st('rest', -8), st('warmth', -6), tense(6)],
            },
          ],
        },
        { label: 'Back to the beech', goto: 'blind.start' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'blind_tracks', tab: 'question', title: 'The road of footprints', text: 'Below the hunter\'s blind, dozens of people walked north through the wood, calmly, all at once. One line of prints comes back. Whose?' },
  { id: 'blind_tracks_end', tab: 'fact', title: 'Where the prints stop', text: 'I followed the footprints north from the blind. They end together, mid-stride, at a hazel thicket. There is nothing there.' },
  { id: 'blind_stag_lick', tab: 'question', title: 'The pale shape at the lick', text: 'Something tall and pale comes to the salt lick at dusk and does not touch the salt. The prints are two-toed and come in pairs, one behind the other.' },
  { id: 'blind_salt_half', tab: 'fact', title: 'Half for the wood', text: 'Cut into the stump at the salt lick: half for the house, half for the wood. They fed salt to the forest here as a rule, not a kindness.' },
  { id: 'blind_tally', tab: 'question', title: 'Rows of nine', text: 'Someone kept a tally in the hide, always in nines. The last row stops at eight, with the knife left in the plank.' },
];
