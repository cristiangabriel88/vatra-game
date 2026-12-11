import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, any, bright, canLight, cue, die, flag, give, has, hasTag, hurt, loot, noflag, not, note, set, snd, st,
  stat, take, tense, v, wx,
} from '../../engine/dsl';

/** Dim light (a candle or worse) raises the odds of a bad turn underground; a strong lamp lowers them. */
const DIM = { if: [not(bright(2))], mul: 1.6 };
const STRONG = { if: [bright(3)], mul: 0.6 };

export const location: LocationDef = {
  id: 'mine',
  name: 'The Flooded Mine',
  blurb: 'A coal mine under the west ridge, its wheel stopped and its lower levels under black water.',
  kind: 'mine',
  ink: { x: 16, y: 80 },
  routes: [
    {
      id: 'ore_track', name: 'The ore track', min: 180, risk: 2, tags: ['road', 'deep'],
      desc: 'The old tub road under the west ridge. Easy underfoot and long, with the firs grown close over the rails.',
    },
  ],
  start: 'mine.headframe',
  scenes: [
    // ------------------------------------------------------------ surface
    {
      id: 'mine.headframe',
      title: 'The mine tower',
      text: [
        { if: [wx('fog', 'mist')], t: 'The mine tower comes out of the mist a girder at a time, and the wheel last. Below it: a winding house, a brick lamp room, and the black mouth of the adit with rails running in.' },
        { if: [afterDark()], t: 'The mine tower is a black frame against a dark sky. Below it, the winding house, the lamp room and the adit. Nothing here is lit, and nothing has been for a long time.' },
        { t: 'A steel tower stands over the firs with a great wheel at the top. The wheel does not turn. Below it: a winding house, a brick lamp room, and the black mouth of the adit with rails running in.' },
      ],
      choices: [
        { label: 'The winding house', goto: 'mine.winding' },
        { label: 'The lamp room', goto: 'mine.lamproom' },
        { label: 'The adit mouth', goto: 'mine.adit' },
        {
          label: 'Pick over the spoil heap', once: true, time: 40,
          text: 'Shale, slack, a boot sole, a bent tub axle. The heap has been cold a long while. Blueberry has started up the south side.',
          fx: [loot('mine')],
        },
        {
          label: 'Fill a sack at the coal bunker', once: true, time: 30,
          text: 'The bunker chute is rusted open. What is left in the bottom is small stuff, but it is dry, and it is coal.',
          fx: [give('coal', 4)],
        },
        {
          label: 'Stand under the wheel', once: true, time: 5,
          text: [
            { if: [wx('wind', 'gale')], t: 'The wind goes through the lattice and the whole frame hums, low, like a wet finger round a glass. The winding rope hangs dead straight into the shaft. It is the only thing that does not move.' },
            { t: 'The winding rope hangs dead straight from the wheel into the shaft cover. You put your palm on it. It is taut. Something is still on the other end, or it was never let off.' },
          ],
          fx: [tense(4)],
        },
        { label: 'Head home', goto: 'leave' },
      ],
    },
    {
      id: 'mine.winding',
      title: 'The winding house',
      text: 'The winding engine sits in old grease, the drum as tall as a door. On the wall a depth dial with a brass pointer. It stands at the very bottom of its scale: the cage is down.',
      choices: [
        {
          label: 'Read the winder\'s slate', once: true, time: 5,
          text: '*Night shift. Cage down 21:50, no men riding.* Then, the chalk pressed harder: *02:14, three rings from pit bottom. Raised. Empty.* Then: *02:31, three rings.* The slate ends there.',
          fx: [note('mine_slate'), st('mind', -3), tense(5)],
        },
        {
          label: 'Search the benches', once: true, time: 30,
          text: 'Oil cans, a rack of spanners gone orange, shackles on a nail. The winder\'s mug still has a brown ring in it.',
          fx: [loot('mine'), loot('workshop', 1)],
        },
        {
          label: 'Try the brake lever', risk: 'uncertain', once: true, time: 5,
          outcomes: [
            {
              w: 3, mods: [{ if: [stat('rest', '>=', 50)], mul: 2 }],
              text: 'The lever gives a hand\'s width. Far below, the cage shifts, and the rope takes up one long low note that takes a full minute to fade. You set the lever back very gently.',
              fx: [snd('creak'), st('mind', -3), tense(6)],
            },
            {
              w: 1,
              text: 'The lever gives, then kicks back hard. It wrenches your arm up and back, further than an arm should go.',
              fx: [hurt('shoulder'), st('health', -6)],
            },
          ],
        },
        { label: 'Back outside', goto: 'mine.headframe' },
      ],
    },
    {
      id: 'mine.lamproom',
      title: 'The lamp room',
      text: [
        { if: [flag('mine_took_lamp')], t: 'Racks of lamps, a filling bench, a board of numbered hooks. Every hook holds its brass tag, as before. The tag on hook 17 is dark and beaded, and it drips.' },
        { t: 'Racks of lamps, a filling bench, a board of numbered hooks. Every hook holds its brass tag. Either nobody was underground that night, or everybody came up.' },
      ],
      choices: [
        {
          label: 'Count the tags', once: true, time: 10,
          text: 'Sixty-four hooks, sixty-four tags. You count again from the far end, as a lampman does at the end of a shift. Sixty-four. By this board, nobody is still down there.',
          fx: [note('mine_tags'), st('mind', -2)],
        },
        {
          label: 'Go along the lamp racks', once: true, time: 15,
          text: 'Most are seized or cracked. One carbide lamp unscrews easily, its reflector still bright, its jet clear when you blow through it. Stamped on the base: 31.',
          fx: [give('carbide_lamp')],
        },
        {
          label: 'Open the tins on the filling bench', once: true, time: 10,
          text: 'Three are grey sludge that smells of garlic. The fourth was soldered shut and never opened. The lumps inside are dry and ring like pottery.',
          fx: [give('carbide', 3)],
        },
        {
          label: 'The signal lamp on the windowsill', once: true, time: 5,
          text: 'A shaft signal lamp, its lenses knocked out. One shard of the cobalt lens is left, thick and full of bubbles. You hold it to your eye and the whole room turns deep blue.',
          fx: [give('blue_glass'), st('mind', 3)],
        },
        {
          label: 'Touch the tag on hook 17', if: [flag('mine_took_lamp')], once: true,
          text: 'Cold, and wet as a stone from a stream. A drop falls from it while you watch. The floorboards beneath are dry, and stay dry.',
          fx: [snd('drip'), st('mind', -5), tense(6), note('mine_tag17')],
        },
        { label: 'Back outside', goto: 'mine.headframe' },
      ],
    },
    {
      id: 'mine.adit',
      title: 'The adit',
      text: 'The adit runs level into the hill, rails down the middle. A slow draught comes out of it, smelling of wet stone and old powder. Ten steps in, the light from outside runs out.',
      choices: [
        {
          label: 'Go in', needs: [hasTag('light')], hint: 'Not without a light.', time: 10,
          text: [
            { if: [not(bright(2))], t: 'Your small flame shows the next rail beam and not much more. The opening behind you shrinks to a coin, then a pinhole. You walk slowly.' },
            { t: 'Your light goes ahead of you along the rails. The opening behind you shrinks to a coin, then a pinhole, and then you stop turning to look for it.' },
          ],
          goto: 'mine.level1',
        },
        {
          label: 'Go in blind, one hand on the wall', if: [not(hasTag('light'))], risk: 'risky', time: 25,
          outcomes: [
            {
              w: 2,
              text: 'Thirty paces of wet rock under your palm. Then the wall is not there, and you stand at the edge of a space you cannot judge. You go back along the rail, counting rail beams.',
              fx: [st('mind', -4), tense(6)],
            },
            {
              w: 2,
              text: 'The end of a rail beam, a rail, your own feet. You go down hard between the rails and your ankle twists under you.',
              fx: [hurt('sprain'), st('health', -5)],
            },
            {
              w: 1,
              text: 'A low timber hits your forehead before your hand finds it. You sit down on the rail and wait for your head to stop spinning.',
              fx: [hurt('concussion'), st('health', -8)],
            },
          ],
        },
        {
          label: 'Listen at the mouth', time: 5,
          text: 'Dripping. Under the dripping, further in, the timber ticks: small, dry, evenly spaced, like a house cooling after its fire has gone out.',
          fx: [snd('drip')],
        },
        { label: 'Back to the mine tower', goto: 'mine.headframe' },
      ],
    },

    // -------------------------------------------------------- first level
    {
      id: 'mine.level1',
      title: 'First level',
      text: 'The first level is dry. Props stand every two paces, and they tick: here, then further in, then behind you. The rails fork. A draught comes up from an incline on the left.',
      choices: [
        {
          label: 'Listen to the timber', once: true, time: 10,
          text: 'Old miners said timber talks before it moves. This is not that. The ticks come evenly and travel inward, prop by prop, as if someone were tapping each one with a fingernail.',
          fx: [st('mind', -3), tense(4), note('mine_ticking')],
        },
        {
          label: 'Work the seam for coal', needs: [any(hasTag('hammer'), hasTag('pry'))],
          hint: 'It wants a hammer or a bar.', time: 60,
          text: 'The face comes away in bright black cubes that ring on the rail. An hour fills what you can carry. The ticking keeps time with you and stops when you stop.',
          fx: [give('coal', 4), st('rest', -10)],
        },
        { label: 'The deputy\'s cabin', goto: 'mine.cabin' },
        { label: 'The staple shaft', goto: 'mine.shaft' },
        { label: 'Down the incline', time: 10, goto: 'mine.level2' },
        { label: 'Back to the adit mouth', time: 10, goto: 'mine.adit' },
      ],
    },
    {
      id: 'mine.cabin',
      title: 'The deputy\'s cabin',
      text: [
        { if: [flag('mine_saint_lit')], t: 'A plank cabin built into a crosscut: desk, bench, a nail for a coat. In her niche over the door Saint Varvara stands in her tin frame, and the stub you lit for her is still burning.' },
        { t: 'A plank cabin built into a crosscut: desk, bench, a nail for a coat. In a niche over the door, Saint Varvara in a tin frame, with a candle burned down to a grey coin.' },
      ],
      choices: [
        {
          label: 'Read the report book', once: true, time: 10,
          text: '*Second level making water. Pumps holding.* Later: *Men in No. 4 report a lamp ahead of them in the heading. No man is set there. Told them to work.* The last line: *Going in to see for myself.*',
          fx: [note('mine_report'), st('mind', -3)],
        },
        {
          label: 'Search the cabin', once: true, time: 20,
          text: 'A drawer of chalk and detonator tins, empty. A coil of shot-firing cable. Behind the saint, where a miner would keep them, two candle ends.',
          fx: [loot('mine'), give('candle_stub', 2)],
        },
        {
          label: 'Light a candle for the saint', once: true,
          needs: [has('candle_stub'), canLight()], hint: 'A candle end, and something to light it.',
          text: 'The flame stands up straight in the dead air. The tin frame throws it back gold across the planks. For a while you forget how much rock is over your head.',
          fx: [take('candle_stub'), set('mine_saint_lit'), st('mind', 6), tense(-8)],
        },
        { label: 'Back to the level', goto: 'mine.level1' },
      ],
    },
    {
      id: 'mine.shaft',
      title: 'The staple shaft',
      text: [
        { if: [bright(3)], t: 'A staple shaft between the levels, fenced with two rails. Your lamp shows a dozen rings of brickwork going down, then nothing. Cold air stands in it without moving.' },
        { t: 'A staple shaft between the levels, fenced with two rails. Your light shows four rings of brickwork, then nothing. Cold air stands in it without moving.' },
      ],
      choices: [
        {
          label: 'Drop a stone', once: true, time: 5,
          text: 'You let it go and count. At ten you stop counting. At thirty you breathe. No strike, no splash, no rattle off the brick. You never hear it land.',
          fx: [snd('silence'), set('mine_stone'), st('mind', -4), tense(5), note('mine_shaft')],
        },
        {
          label: 'Drop another', if: [flag('mine_stone')], once: true, time: 5,
          text: 'You drop a second and lean out to listen. Something small lands beside your boot. A stone. You could not swear it is the first one. It is quite dry.',
          fx: [st('mind', -7), tense(8)],
        },
        {
          label: 'Lower your light on the rope', once: true, risk: 'uncertain', time: 15,
          needs: [hasTag('rope'), hasTag('light')], hint: 'It wants a rope and a light.',
          outcomes: [
            {
              w: 3, mods: [{ if: [hasTag('stormproof')], mul: 1.5 }],
              text: 'Ten metres down, a ledge. On it, set out in a neat row: a thimble, a pipe bowl, a child\'s buckle, some coins. You fish up the coins and leave the rest where it is.',
              fx: [give('old_coin', 3), st('mind', -2)],
            },
            {
              w: 2,
              text: 'The rope goes slack, as if the light had been lifted off. Then heavy again. You haul it up fast. The lamp is burning. The knot holding it is not your knot.',
              fx: [st('mind', -8), tense(10)],
            },
          ],
        },
        { label: 'Back to the level', goto: 'mine.level1' },
      ],
    },

    // ------------------------------------------------------- second level
    {
      id: 'mine.level2',
      title: 'Second level',
      text: 'The incline ends in water. The second level is flooded to the knee, black and perfectly still, cold enough to ache through your boots. The rails go on under it.',
      choices: [
        {
          label: 'Hold your light still and look', once: true, time: 5,
          text: 'The wet roof is seamed with quartz and the water doubles it: small cold points of light above you and below. Your lamp\'s reflection sits among them. A little behind it sits another.',
          fx: [set('mine_saw_lamp'), st('mind', 2), tense(6), note('mine_second_lamp')],
        },
        {
          label: 'Turn round', if: [flag('mine_saw_lamp')], once: true,
          text: 'Wet props, the incline, your own breath hanging. Nobody. When you look down again there is one lamp in the water. You watch until your ripples have gone, and a while after.',
          fx: [st('mind', -4)],
        },
        {
          label: 'Reach for the brass under the water', once: true, time: 10,
          text: 'By the rail, an arm\'s depth down: a miner\'s lamp, stamped 17. Water runs out of it, and goes on running. Inside the glass it stays wet.',
          fx: [give('drowned_lamp'), set('mine_took_lamp'), st('warmth', -8), note('mine_lamp17')],
        },
        {
          label: 'Wade on, where it deepens', risk: 'risky', time: 20,
          outcomes: [
            {
              w: 5,
              mods: [{ if: [stat('rest', '>=', 50)], mul: 1.5 }, { if: [hasTag('stormproof')], mul: 1.5 }],
              text: 'Knee, thigh, waist. The cold squeezes your chest and you breathe in sips. You keep your light high and your boots on the rail, and the floor levels out.',
              fx: [st('warmth', -20)],
              goto: 'mine.waist',
            },
            {
              w: 2, mods: [DIM, STRONG],
              text: 'A rail beam you did not see turns under your boot and you go in to the neck. You come up gasping. It is a long minute before you can think.',
              fx: [st('warmth', -30), st('rest', -8), hurt('chill')],
              goto: 'mine.waist',
            },
            {
              w: 2, mods: [{ if: [hasTag('stormproof')], mul: 0.6 }, DIM],
              text: 'Your leg finds the gap between two rail beams and the rest of you keeps going. You drag yourself back to the shallows, one ankle already hot and swelling.',
              fx: [st('warmth', -20), st('health', -6), hurt('sprain')],
            },
          ],
        },
        { label: 'Back up the incline', time: 10, goto: 'mine.level1' },
      ],
    },
    {
      id: 'mine.waist',
      title: 'Deep water',
      text: 'Water to the waist. Every step sends a slow ring ahead of you into the dark. Somewhere far along it meets a wall and does not come back. Ahead, the roof begins to lower.',
      choices: [
        {
          label: 'Stand until the water settles', if: [flag('mine_saw_lamp')], once: true, time: 10,
          text: 'It takes a long time. Then the surface is glass. It holds your lamp, and the other, nearer than it was at the knee. Neither of them flickers.',
          fx: [st('warmth', -5), st('mind', -6), tense(8)],
        },
        { label: 'On, into the low heading', time: 10, goto: 'mine.badair' },
        {
          label: 'Wade back to the shallows', time: 15,
          text: 'The rings you made coming in are still crossing the water. You walk back through them.',
          fx: [st('warmth', -6)],
          goto: 'mine.level2',
        },
      ],
    },
    {
      id: 'mine.badair',
      title: 'The low heading',
      text: 'The floor rises just clear of the water and the roof drops to meet it. The air is warm, which is wrong, and tastes of pennies. Your flame has shrunk and gone blue at the edge.',
      choices: [
        {
          label: 'Watch the flame', once: true, time: 5,
          text: 'Bad air lies low and puts out a flame before it puts out a man. Held high, yours steadies. Held at the knee, it nearly goes out. There is a margin, and it is not a wide one.',
          fx: [set('mine_read_flame')],
        },
        {
          label: 'Go through, fast, breathing shallow', risk: 'risky', time: 10,
          outcomes: [
            {
              w: 5,
              mods: [
                { if: [hasTag('stormproof')], mul: 1.6 },
                { if: [stat('rest', '>=', 50)], mul: 1.4 },
                { if: [flag('mine_read_flame')], mul: 1.3 },
              ],
              text: 'Forty paces with your chest locked. The flame shrinks to a bead, holds, and then stands up white again in clean cold air.',
              fx: [st('rest', -5)],
              goto: 'mine.fall',
            },
            {
              w: 3, mods: [DIM, STRONG],
              text: 'Halfway, your knees go soft and the walls seem to lean in. You turn while you still know which way is back, and sit in the water until your head clears.',
              fx: [st('health', -8), st('rest', -12), st('mind', -4), st('warmth', -6)],
              goto: 'mine.waist',
            },
            {
              w: 2, if: [not(hasTag('stormproof'))], mods: [DIM],
              text: [
                { if: [canLight()], t: 'Your light dies. You go on with one hand on the rail and come out the far side retching, your head ringing. It takes six tries to get a flame again.' },
                { t: 'Your light dies. You go on with one hand on the rail and come out the far side retching, your head ringing. You blow on the wick until the last spark in it catches.' },
              ],
              fx: [st('health', -10), st('mind', -6), hurt('concussion')],
              goto: 'mine.fall',
            },
          ],
        },
        { label: 'Back to the deep water', goto: 'mine.waist' },
      ],
    },
    {
      id: 'mine.fall',
      title: 'The roof fall',
      text: 'A roof fall fills the heading to within a forearm of the top: slabs, snapped props, a tub crushed flat. Air moves through the gap. The timber here ticks faster than anywhere else.',
      choices: [
        {
          label: 'Tie a line to the last sound prop', once: true, needs: [hasTag('rope')], hint: 'It wants a rope.', time: 10,
          text: 'You knot the rope round good timber and pay it out behind you. Whatever shifts in there, there will be something to haul on, and a way to follow back.',
          fx: [set('mine_line'), st('mind', 2)],
        },
        {
          label: 'Crawl over the fall', risk: 'risky', time: 25,
          outcomes: [
            {
              w: 5,
              mods: [
                { if: [flag('mine_line')], mul: 1.8 },
                { if: [stat('rest', '>=', 50)], mul: 1.4 },
                { if: [flag('mine_saint_lit')], mul: 1.2 },
              ],
              text: 'You go over on your belly, light pushed ahead, the roof scraping your back. Nothing shifts. On the far side the heading opens and you can stand.',
              fx: [st('rest', -6)],
              goto: 'mine.heading',
            },
            {
              w: 2, mods: [DIM, STRONG],
              text: 'A slab you did not see settles as it takes your weight and pins your hand for a moment. You pull free and slide back the way you came, bleeding onto the stone.',
              fx: [hurt('cut'), st('health', -8)],
            },
            {
              w: 2, mods: [{ if: [flag('mine_line')], mul: 0.5 }, DIM, STRONG],
              text: 'The roof lets go a bucketful of stone. Something clips your skull and your light rolls away. You come to with your cheek on the rail, still on the near side.',
              fx: [snd('crack'), hurt('concussion'), st('health', -12), tense(8)],
            },
          ],
        },
        {
          label: 'Back through the bad air', time: 10,
          text: 'You know the distance now. Forty paces, chest locked, flame held high.',
          fx: [st('rest', -4)],
          goto: 'mine.badair',
        },
      ],
    },
    {
      id: 'mine.heading',
      title: 'Number 4 heading',
      text: [
        { if: [flag('mine_got_key')], t: 'The deepest heading. The coal face, the pick in its cut, the deputy\'s jacket on its nail with the pockets turned out. The floor slopes to a sump of black water at the far wall.' },
        { t: 'The deepest heading. A coal face, a pick left standing in its cut, a jacket on a nail. The floor slopes to a sump of black water at the far wall, where the roof goes down into it.' },
      ],
      choices: [
        {
          label: 'Go through the jacket', once: true, time: 5,
          text: 'A deputy\'s snap tin, the bread gone to green dust. Under the paper, wrapped in a pay slip: the toothed end of an old iron key, its wards cut like a small flame.',
          fx: [give('key_frag_c'), set('mine_got_key'), note('mine_deputy')],
        },
        {
          label: 'Look at the pick', once: true,
          text: 'The cut is half made. He stopped mid-stroke, set the point back in the seam, and hung up his jacket. Nobody running does that. He was not running.',
          fx: [st('mind', -3)],
        },
        {
          label: 'Take the coal already cut', once: true, time: 15,
          text: 'A shift\'s worth lies loose at the foot of the face, hard and bright. You take the best of it. Nobody came back for it.',
          fx: [give('coal', 5)],
        },
        {
          label: 'Dive the sump', if: [noflag('mine_dived')], risk: 'desperate', time: 15,
          outcomes: [
            {
              w: 3,
              mods: [{ if: [stat('rest', '>=', 60)], mul: 1.5 }, { if: [hasTag('rope')], mul: 1.5 }],
              text: 'Three breaths, and under the lip. Rock, rock, rock beneath your palms. Then nothing above your hands, and you come up into still, stale air.',
              fx: [set('mine_dived'), st('warmth', -25)],
              goto: 'mine.beyond',
            },
            {
              w: 3,
              text: 'The roof does not rise. You turn in a place too narrow for turning, lungs hammering, and claw back out the way you went in.',
              fx: [st('warmth', -25), st('health', -10), st('rest', -15), hurt('chill')],
            },
            {
              w: 2,
              text: 'Your shoulder jams under a rib of rock. You tear it loose and come out backwards, coughing water, one arm hanging and your heart pounding.',
              fx: [st('warmth', -25), st('health', -15), st('mind', -8), hurt('shoulder')],
            },
            {
              w: 1, mods: [{ if: [hasTag('rope')], mul: 0.4 }],
              text: 'The roof does not rise, and then you no longer know which way you came. The water in the sump settles, and is perfectly still again.',
              fx: [die('Drowned in the sump at the bottom of the flooded mine.')],
            },
          ],
        },
        {
          label: 'Back over the fall', time: 20,
          text: 'The gap is where you left it. You go through it breathing as little as you can.',
          fx: [st('rest', -4)],
          goto: 'mine.fall',
        },
      ],
    },
    {
      id: 'mine.beyond',
      title: 'Beyond the sump',
      text: [
        { if: [flag('mine_called')], t: 'Air, and a chamber whose size you cannot see. Your own light is out. Far ahead, at the height of a man\'s cap, the white flame burns where it did. It dipped to you once, when you called.' },
        { t: 'Air, and a chamber whose size you cannot see. Your own light is out. Far ahead, at the height of a man\'s cap, a single flame burns white and steady. It does not come nearer. It does not go away.' },
      ],
      choices: [
        {
          label: 'Watch it a while', once: true, time: 40,
          text: 'It is the only light in the hill, and it does not flicker. After a while you notice you are not cold, and that you have been standing here a long time without minding.',
          fx: [cue('lightfar'), st('mind', 5), st('warmth', 8), tense(-6)],
        },
        {
          label: 'Feel along the rock beside you', once: true, time: 10,
          text: 'A dry shelf, and things laid on it in a row: a tin of carbide, a watch. The watch is going. You know the sound. You have been hearing it since the first level.',
          fx: [give('carbide', 2), give('pocket_watch'), note('mine_watch'), tense(6)],
        },
        {
          label: 'Call to it', once: true,
          text: 'Your voice goes out and does not come back. The flame dips once, like a nod, and is steady again.',
          fx: [set('mine_called'), st('mind', -8), tense(10)],
        },
        {
          label: 'Dive back', time: 10,
          text: [
            { if: [v('visits_mine', '>=', 2)], t: 'Going back is easier. It was easier last time, too. The rock slides over your back and you come up in the heading.' },
            { t: 'Going back is easier. The rock slides over your back and lets you up into the heading, where your light, when you get it going, is yellow and ordinary.' },
          ],
          fx: [st('warmth', -15)],
          goto: 'mine.heading',
        },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'mine_tags', tab: 'fact', title: 'Sixty-four tags', text: 'Every brass tag in the mine\'s lamp room is on its hook. Nobody was underground that night, or everybody came up.' },
  { id: 'mine_slate', tab: 'fact', title: 'Three rings from pit bottom', text: 'The winder sent the cage down empty and was rung to raise it, three rings, at 02:14. It came up empty. He was rung again.' },
  { id: 'mine_report', tab: 'fact', title: 'A lamp in No. 4', text: 'The deputy\'s book: men saw a lamp ahead of them in a heading where no man was set. He went in to see for himself.' },
  { id: 'mine_ticking', tab: 'question', title: 'The timber ticks', text: 'The props in the mine tick evenly, travelling inward. It stops when I stop. Is it the timber?' },
  { id: 'mine_shaft', tab: 'question', title: 'The staple shaft', text: 'A stone dropped down the staple shaft makes no sound at all. Where does a thing go that never lands?' },
  { id: 'mine_second_lamp', tab: 'question', title: 'The second lamp', text: 'The flooded level shows my light in the water and, a little behind it, another. There is nobody behind me. It is nearer in the deep part.' },
  { id: 'mine_lamp17', tab: 'object', title: 'Lamp 17', text: 'I took a miner\'s lamp, stamped 17, out of the flooded level. It will not dry.' },
  { id: 'mine_tag17', tab: 'question', title: 'Tag 17', text: 'Since I took the drowned lamp, the tag on hook 17 in the lamp room is wet. Have I brought someone up, or only told the board that I did?' },
  { id: 'mine_deputy', tab: 'fact', title: 'The deputy\'s snap tin', text: 'In the deepest heading: a jacket on a nail, a pick set down gently, and a piece of an old key in a snap tin. His tag is on its hook all the same.' },
  { id: 'mine_watch', tab: 'question', title: 'What was ticking', text: 'Beyond the sump someone keeps a lamp lit and a watch wound. The watch was laid where my hand would find it.' },
];
