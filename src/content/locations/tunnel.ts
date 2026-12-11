import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, bright, canLight, cue, daylight, die, discover, flag, give, hasTag, hurt, loot, lowMind, noflag, not, note,
  season, set, since, snd, st, stamp, takeTag, tense, unset, v, wx,
} from '../../engine/dsl';

/** On a dangerous outcome: a candle or no light makes it likelier, a storm or carbide lamp less likely. */
const LIGHT_MODS = [{ if: [not(bright(2))], mul: 1.6 }, { if: [bright(3)], mul: 0.6 }];

export const location: LocationDef = {
  id: 'tunnel',
  name: 'Tunnel No. 4',
  blurb: 'Nine hundred metres of brick dark on a curve, so that you never see both ends at once.',
  kind: 'tunnel',
  ink: { x: 70, y: 18 },
  routes: [
    { id: 'along_line', name: 'Along the line', desc: 'Beam to beam east from the halt, through cuttings where the sun does not reach.', min: 170, risk: 2, tags: ['rail'] },
  ],
  start: 'tunnel.mouth',
  scenes: [
    // ---------------------------------------------------------------- mouth
    {
      id: 'tunnel.mouth',
      title: 'The west mouth',
      text: [
        { if: [flag('tunnel_through'), v('visits_tunnel', '>=', 2)], t: `The brick mouth again. You know now how long it is, and what lies halfway along it. The dark at the back of the arch looks no different for knowing.` },
        { if: [afterDark()], t: `After dark the tunnel mouth is a rounder patch of black in the hillside. Cold air comes out of it steadily, smelling of wet stone.` },
        { if: [season('winter')], t: `Icicles as thick as your wrist hang across the arch. Behind them the rails run into the hill, and the light from outside reaches thirty paces in, no more.` },
        { t: `A horseshoe arch of sooted brick set into the hillside, ferns growing from the mortar. The rails go in. A cold breeze comes out, smelling of wet stone and old smoke.` },
      ],
      choices: [
        {
          label: 'Read the date stone', once: true, time: 5,
          text: `Above the keystone: TUNEL Nr. 4, 1896, 900 m. Below, smaller, cut by a different hand: nine crosses in a row. Men who did not come out, perhaps. Or something else that was counted.`,
          fx: [note('tunnel_date')],
        },
        {
          label: 'Go in', needs: [hasTag('light')], hint: 'Nine hundred metres on a curve. You want a light for this.',
          time: 10,
          text: [
            { if: [afterDark()], t: `Your light makes a small room and you carry it in with you. Ten paces. Thirty. Behind you the mouth is a paler patch of night, then nothing.` },
            { t: `Your light makes a small room and you carry it in with you. Ten paces. Thirty. The bright arch behind you shrinks to a coin.` },
          ],
          fx: [tense(4), snd('drip')], goto: 'tunnel.first',
        },
        {
          label: 'Feel your way in without a light', if: [not(hasTag('light'))], risk: 'risky', time: 20,
          outcomes: [
            {
              w: 4,
              text: `One hand on the wet brick, feet finding rail beams. The dark is total by the fiftieth pace. You keep going. Going back would mean turning round in it.`,
              fx: [st('mind', -5), tense(8), snd('drip')], goto: 'tunnel.first',
            },
            {
              w: 3,
              text: `Your boot finds a drainage sump instead of a rail beam. You go down full length on the ballast and come back out into the light on hands and knees, bleeding from one of them.`,
              fx: [hurt('cut'), st('health', -6), st('mind', -4)],
            },
            {
              w: 2,
              text: `Forty paces in, the brick under your hand is suddenly not there. A refuge, only a refuge. You stand very still, then walk out backwards, facing the dark.`,
              fx: [st('mind', -8), tense(10)],
            },
          ],
        },
        {
          label: 'Sit on the parapet', if: [daylight(), not(wx('rain', 'downpour', 'storm', 'blizzard', 'snow', 'fog'))], time: 20, daily: true,
          text: `The brick holds what warmth the day has given it. A lizard shares it with you. From here the line runs back west, shining a little, towards everything you know.`,
          fx: [st('mind', 4), st('warmth', 3), tense(-5)],
        },
        { label: 'Head home', goto: 'leave' },
      ],
    },

    // ------------------------------------------------------ first stretch
    {
      id: 'tunnel.first',
      title: 'The first hundred paces',
      onEnter: [snd('drip')],
      text: [
        { if: [not(hasTag('light'))], t: `Total dark. Water drips somewhere ahead at a slow, even beat. Your hand follows the wall: brick, brick, then a gap the height of a man.` },
        { t: `Soot-coated brick curving overhead. Water drops from the crown into the four-foot at a slow, even beat. Every fifty paces a refuge is cut into the wall, man-high.` },
      ],
      choices: [
        { label: 'Look into the first refuge', goto: 'tunnel.refuge' },
        { label: 'Go deeper', time: 10, goto: 'tunnel.curve' },
        { label: 'Back to the mouth', time: 10, fx: [tense(-3)], goto: 'tunnel.mouth' },
      ],
    },
    {
      id: 'tunnel.refuge',
      title: `The lineman's refuge`,
      text: `An alcove just deep enough to stand in while a train goes by. An iron hook, a shelf of slate. Somebody's initials in candle smoke on the ceiling, and a year too blurred to read.`,
      choices: [
        {
          label: `Take down the lineman's kit`, once: true, time: 20,
          text: `A canvas satchel on the hook, stiff as bark. Whoever hung it expected to be back before the damp got in.`,
          fx: [loot('rail'), loot('tools')],
        },
        {
          label: 'Stand in it the way he would have', once: true,
          text: `Back to the brick, arms in. The gap between your chest and the rails is about a forearm. You start to imagine the noise of a train going by, and stop.`,
          fx: [st('mind', -1)],
        },
        { label: 'Back to the track', goto: 'tunnel.first' },
      ],
    },

    // ---------------------------------------------------------------- curve
    {
      id: 'tunnel.curve',
      title: 'The curve',
      text: [
        { if: [lowMind()], t: `The mouth behind has gone. No mouth ahead. Only the curve, brick after brick at walking pace. You start to believe the tunnel is being built just ahead of your light.` },
        { t: `The line bends and the mouth behind you slides out of sight. No light ahead yet. Your flame leans, steadies, leans again, though you feel no cold air on your face.` },
      ],
      choices: [
        {
          label: 'Walk twenty paces and count them', once: true,
          text: `You count twenty and stop. The echo takes one more step. Clear, unhurried, on ballast. You try again, slower. Twenty. Twenty-one.`,
          fx: [st('mind', -4), tense(8), snd('steps'), note('tunnel_echo')],
        },
        {
          label: 'Call out to hear how long it is', once: true,
          text: `"Hello." It goes away down the curve and comes back in pieces, late. Underneath it, further in, you hear a long, slow breath, and then a quicker one.`,
          fx: [set('tunnel_loud'), st('mind', -3), tense(8), snd('breath')],
        },
        { label: 'The refuge with a curtain across it', goto: 'tunnel.lived' },
        { label: 'Go on round the curve', time: 10, goto: 'tunnel.tally' },
        { label: 'Back towards the mouth', time: 10, goto: 'tunnel.first' },
      ],
    },
    {
      id: 'tunnel.lived',
      title: 'The lived-in refuge',
      text: [
        { if: [flag('tunnel_salt_left'), since('tunnel_salt', '>=', 1)], t: `The sacking curtain, the bed of ferns, changed since you were last here. The salt is gone from the slate. In its place lies a stub of candle, set upright.` },
        { if: [v('visits_tunnel', '>=', 2)], t: `The sacking curtain, the bed of ferns. The ferns have been changed since you were last here. They are still green.` },
        { t: `Behind a sacking curtain: fern bedding, a tin for a stove, a shelf with one spoon. On the wall, in chalk, a window has been drawn, with curtains, and a yellow circle in it with rays round it.` },
      ],
      choices: [
        {
          label: 'Search the shelf and bedding', once: true, time: 20,
          text: `You are careful to put the spoon back where it was.`,
          fx: [loot('junk'), loot('pantry', 1)],
        },
        {
          label: 'Sit on the ferns a moment', time: 15, daily: true,
          text: `It is dry here, and the drip is far off. Someone looked at this chalk window every night and drew rays round the circle. You are grateful to them for it.`,
          fx: [st('mind', 5), st('rest', 3), tense(-6)],
        },
        {
          label: 'Leave something on the shelf', once: true, needs: [hasTag('salt')], hint: 'Salt is what you leave for neighbours you do not see.',
          text: `A pinch of salt on the slate, beside the spoon. Salt for a neighbour you do not see.`,
          fx: [takeTag('salt'), st('mind', 3), set('tunnel_salt_left'), stamp('tunnel_salt')],
        },
        {
          label: 'Take the candle stub', if: [flag('tunnel_salt_left'), since('tunnel_salt', '>=', 1)], once: true,
          text: `Tallow, burnt down to a thumb's length, the wick trimmed. Whoever lives here paid you back.`,
          fx: [give('candle'), st('mind', 2)],
        },
        { label: 'Back to the track', goto: 'tunnel.curve' },
      ],
    },
    {
      id: 'tunnel.tally',
      title: 'The tally',
      onEnter: [snd('drip')],
      text: `Deep in the curve. A refuge here is scratched from floor to crown with tally marks, four strokes and a bar. But they are not fives. Each bundle is eight strokes and a bar. Nines, hundreds of them.`,
      choices: [
        {
          label: 'Look at the marks closely', once: true, time: 10,
          text: `The oldest are coated with soot. The newest show clean orange brick, and there is brick dust on the floor beneath them that the damp has not yet darkened.`,
          fx: [note('tunnel_tally'), tense(5)],
        },
        {
          label: 'Count the last bundle', once: true,
          text: `Seven strokes. No bar. Whoever keeps this is two short of something.`,
          fx: [st('mind', -3)],
        },
        { label: 'Go on', time: 5, goto: 'tunnel.wall' },
        { label: 'Back round the curve', time: 10, goto: 'tunnel.curve' },
      ],
    },

    // ----------------------------------------------------------------- wall
    {
      id: 'tunnel.wall',
      title: 'Where the wall is not brick',
      onEnter: [tense(8), cue('shadow')],
      text: [
        { if: [hasTag('bluelight')], t: `In the blue light the left wall is plainly not a wall. Ten paces of moss over something that fills the tunnel's flank, rising, falling. You can see exactly where it ends, and where its edge lies across the rail beams.` },
        { if: [flag('tunnel_loud')], t: `For ten paces the left wall is moss, not brick, and warm, and it rises and falls. Faster than it should, you think. Since you shouted, the dripping has stopped.` },
        { t: `For about ten paces the left wall is not brick. Moss, deep and dry, warm on your cheek from a metre away. Watch long enough and it rises. Longer, and it falls. Your flame bends towards it.` },
      ],
      choices: [
        {
          label: 'Walk past by the blue light', if: [hasTag('bluelight')], time: 10,
          text: `You see where not to tread: a grey ridge across the ballast, like a root. You step over it, wide, and keep to the right-hand rail. The rise and fall does not change.`,
          fx: [st('mind', 3), unset('tunnel_loud'), note('tunnel_wall')], goto: 'tunnel.beyond',
        },
        {
          label: 'Edge past along the far wall', if: [not(hasTag('bluelight'))], needs: [hasTag('light')], hint: 'Not without a light.',
          risk: 'risky', time: 15,
          outcomes: [
            {
              w: 5, mods: [{ if: [hasTag('stormproof')], mul: 1.8 }, { if: [flag('tunnel_loud')], mul: 0.5 }],
              text: `Shoulder to the right-hand brick, mouth shut, boots placed on rail beams, not ballast. Ten paces take a long time. Then the wall beside you is a wall again.`,
              fx: [st('mind', -2), unset('tunnel_loud'), note('tunnel_wall')], goto: 'tunnel.beyond',
            },
            {
              w: 3, mods: [{ if: [hasTag('stormproof')], mul: 0.4 }, { if: [not(bright(2))], mul: 1.6 }],
              text: [
                { if: [canLight()], t: `Midway, the warm air breathes out and your flame goes with it. Black. You stand in it and do not move, then relight with hands that will not hold still, and go back the way you came.` },
                { t: `Midway, the warm air breathes out and your flame goes with it. Black. You have nothing to relight it with. You feel your way back along the brick to the tally marks.` },
              ],
              fx: [st('mind', -9), tense(10), snd('breath')], goto: 'tunnel.tally',
            },
            {
              w: 2, mods: [{ if: [flag('tunnel_loud')], mul: 2 }, ...LIGHT_MODS],
              text: `Ballast slides under your heel, loud as a shout. The moss stops moving. Something heavy shifts across the rail beams and sweeps your legs away. It is slow, not rough. It is turning over in its sleep.`,
              fx: [hurt('sprain'), st('health', -8), st('mind', -6), tense(10), cue('shake')],
            },
          ],
        },
        {
          label: 'Go past blind, fast', if: [not(hasTag('light'))], risk: 'desperate', time: 10,
          outcomes: [
            {
              w: 4,
              text: `You go by the feel of the right-hand rail under your instep and do not breathe. Warmth on your left side, like standing beside a cow in a byre. Then cold again. You are past.`,
              fx: [st('mind', -6), unset('tunnel_loud')], goto: 'tunnel.beyond',
            },
            {
              w: 5,
              text: `Your hand, reaching for brick, goes into moss to the wrist. It is warm underneath. Everything moves at once. You are thrown against the far wall and crawl back west with your ears ringing.`,
              fx: [hurt('concussion'), st('health', -14), st('mind', -8), tense(12), cue('shake')],
            },
            {
              w: 1, mods: [{ if: [flag('tunnel_loud')], mul: 2 }],
              text: `You trip on something that is not a rail beam and fall across it, and it wakes. It is not angry. It only turns over, slowly, with all of its weight, as anything would.`,
              fx: [die('lay down in Tunnel No. 4 beside something that was sleeping')],
            },
          ],
        },
        {
          label: 'Stand still and wait for it to settle', if: [flag('tunnel_loud')], time: 40,
          text: `You stand until your legs shake. The rise and fall slows, by degrees, to the old long rhythm. Somewhere the drip starts again.`,
          fx: [unset('tunnel_loud'), st('rest', -4), tense(-4), snd('drip')],
        },
        { label: 'Go back', time: 5, fx: [tense(-3)], goto: 'tunnel.tally' },
      ],
    },

    // --------------------------------------------------------------- beyond
    {
      id: 'tunnel.beyond',
      title: 'The far stretch',
      text: [
        { if: [not(hasTag('light'))], t: `Past it. Warm air at your back, cold on your face. Ahead, so faint you doubt it, the dark has a grey place in it the shape of an arch.` },
        { t: `Past it. Your flame stands up straight again. The brick here is cleaner, and ahead the curve opens: a grey smear, then an arch, then a leaf moving in it.` },
      ],
      choices: [
        { label: 'Walk out of the east mouth', time: 10, goto: 'tunnel.farmouth' },
        {
          label: 'Go back past it', risk: 'uncertain', time: 15,
          outcomes: [
            {
              w: 3, mods: [{ if: [hasTag('bluelight')], mul: 4 }, { if: [hasTag('stormproof')], mul: 1.5 }, { if: [not(hasTag('light'))], mul: 0.4 }],
              text: `The same ten paces, mouth shut, eyes on the rail. It is no easier the second time, but it is done.`,
              goto: 'tunnel.tally',
            },
            {
              w: 1, mods: LIGHT_MODS,
              text: `A stone turns under you. The moss pauses mid-rise. You run the rest, graceless, and bark your shin bloody on a rail chair. Behind you, slowly, the breathing resumes.`,
              fx: [hurt('cut'), st('health', -5), st('mind', -4), tense(8)], goto: 'tunnel.tally',
            },
          ],
        },
      ],
    },
    {
      id: 'tunnel.farmouth',
      title: 'The east mouth',
      onEnter: [set('tunnel_through'), discover('train'), tense(-12)],
      text: [
        { if: [afterDark()], t: `You come out into the open. The air is cold and wide and smells of grass. Along the embankment ahead, a row of long dark shapes stands on the rails, and none of them shows a light.` },
        { if: [wx('rain', 'drizzle', 'downpour', 'snow')], t: `Out. Cold and wet on your face. You stand in it with your eyes shut. Ahead the line runs onto an embankment, and on it, stopped, stands a train.` },
        { t: `Open sky, loud with birds. You stand blinking with wet eyes. Ahead the line runs out along an embankment above a hay meadow, and on the embankment, stopped, stands a train.` },
      ],
      choices: [
        {
          label: 'Sit down on the rail and breathe', once: true, time: 15,
          text: `You sit until your hands stop shaking. Grass grows between the rail beams on this side, and the tunnel is behind you. For a while in there you had doubted it had an end.`,
          fx: [st('mind', 8), st('rest', 4), snd('birds'), note('tunnel_through_note')],
        },
        {
          label: 'Look back into the tunnel',
          text: [
            { if: [noflag('tunnel_loud')], t: `Black, and a cold breeze, and the drip. From this end the date stone has no crosses under it.` },
            { t: `Black, and a breeze that comes and goes, comes and goes. From this end the date stone has no crosses under it.` },
          ],
        },
        { label: 'Back into the tunnel', needs: [hasTag('light')], hint: 'Not without a light. Not again.', time: 10, goto: 'tunnel.beyond' },
        {
          label: 'Head home, back through the dark', time: 40,
          text: `You go back through with your eyes on the right-hand rail and your mouth shut. It lets you.`,
          fx: [st('mind', -3)], goto: 'leave',
        },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'tunnel_date', tab: 'fact', title: 'Tunnel No. 4', text: 'Built 1896, nine hundred metres, on a curve. Someone has cut nine crosses under the date stone at the west end. There are none at the east end.' },
  { id: 'tunnel_echo', tab: 'question', title: 'One step more', text: 'In the tunnel I took twenty steps and heard twenty-one. An echo should give back what it is given.' },
  { id: 'tunnel_tally', tab: 'question', title: 'Bundles of nine', text: 'A refuge in Tunnel No. 4 is covered in tally marks grouped in nines, and the newest are fresh. The last bundle has seven. Who is counting, and what?' },
  { id: 'tunnel_wall', tab: 'question', title: 'The warm wall', text: 'Midway through the tunnel, ten paces of the wall are moss, warm, and breathing very slowly. I went past quietly. I do not think it is a wall.' },
  { id: 'tunnel_through_note', tab: 'place', title: 'Beyond the tunnel', text: 'The east mouth opens on an embankment above a meadow. A train is standing there on the line, with its doors open.' },
];
