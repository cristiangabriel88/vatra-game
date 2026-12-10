import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, all, dark, daylight, die, discover, flag, give, has, hasTag, hurt, inc, loot, lowMind, noflag, not, note,
  npc, phase, season, set, snd, st, take, takeTag, talk, tense, v, wx,
} from '../../engine/dsl';

/** Low sun through the louvres of the belt loft: early or late in the day, under a clear sky. */
const LOW_SUN = [phase('dusk', 'dawn'), wx('clear', 'mild', 'still', 'frost')];

export const location: LocationDef = {
  id: 'sawmill',
  name: 'The Sawmill',
  blurb: 'A forestry sawmill gone grey, its great blade stopped halfway through a log.',
  kind: 'sawmill',
  ink: { x: 30, y: 76 },
  routes: [
    { id: 'logging_road_s', name: 'The logging road', desc: 'A rutted track south, wide enough for a timber lorry and long since given back to thorn bushes.', min: 130, risk: 1, tags: ['road'] },
    { id: 'through_cut', name: 'Through the old cut', desc: 'Straight across the clear-fell, stump to stump, where the young growth closes overhead.', min: 110, risk: 2, tags: ['deep'] },
  ],
  start: 'sawmill.yard',
  scenes: [
    // ----------------------------------------------------------------- yard
    {
      id: 'sawmill.yard',
      title: 'The log yard',
      text: [
        { if: [afterDark()], t: `The yard at night is all edges: stacked trunks, the long black roof of the saw shed, a crane hook against the sky. It smells of resin and old iron.` },
        { if: [season('winter', 'firstsnow')], t: `Snow has rounded the log stacks into long white mounds. The saw shed stands open-sided beyond them. The only tracks across the yard are a hare's, and now yours.` },
        { if: [wx('rain', 'drizzle', 'downpour')], t: `Rain runs off the stacked trunks and turns the sawdust underfoot to porridge. Beyond the stacks the saw shed stands open on one side, its roof drumming.` },
        { t: `Trunks stacked three men high, weathered to the grey of old cutlery. Bark has slid off them in whole sleeves. Beyond stand a long open-sided saw shed, a store, a house and a bunkhouse.` },
      ],
      choices: [
        { label: 'The saw shed', goto: 'sawmill.shed' },
        { label: 'The tool store', goto: 'sawmill.store' },
        { label: `The foreman's house`, goto: 'sawmill.house' },
        { label: 'The bunkhouse', goto: 'sawmill.bunkhouse' },
        { label: 'The log stacks', goto: 'sawmill.stacks' },
        { label: 'The stack of cross-pieces', goto: 'sawmill.crosses' },
        { label: 'The narrow-gauge branch line', goto: 'sawmill.spur' },
        { label: 'Head home', goto: 'leave' },
      ],
    },

    // ----------------------------------------------------------------- shed
    {
      id: 'sawmill.shed',
      title: 'The saw shed',
      text: [
        { if: [npc('costin', 'guest')], t: `The saw shed. Costin's camp by the engine is packed up under a tarpaulin. He is down at your cabin.` },
        { if: [npc('costin', 'met')], t: `The saw shed, and Costin's camp in the lee of the engine: a tarpaulin, a primus stove, parts laid out in rows on sacking. Each row was once a whole machine.` },
        { if: [npc('costin', 'home')], t: `The saw shed. Costin's old camp by the engine is cleared away. A few rows of parts are left on the sacking, covered against the damp.` },
        { if: [npc('costin', 'gone')], t: `The saw shed. Costin's old camp by the engine is cleared away, down to the last screw. Wherever he went, it wasn't back here.` },
        { if: [lowMind()], t: `The great blade stands in its log, halfway through. You keep watching it. You are sure it is still cutting, only too slowly to see.` },
        { t: `A circular blade taller than you stands stopped in the middle of a fir trunk, the cut clean as far as it goes. Belts hang slack from the shafting overhead. Sawdust lies in pale drifts against the walls.` },
      ],
      choices: [
        {
          label: 'Someone is here', if: [npc('costin', 'unknown')],
          text: `A clink behind the engine, then nothing. A thin man in an oil-black jacket straightens up with an adjustable wrench in his hand. He holds it low. He looks at your hands before he looks at your face.`,
          goto: 'costin.meet',
        },
        { label: 'Speak with Costin', if: [npc('costin', 'met'), not(npc('costin', 'guest'))], fx: [talk('costin')] },
        {
          label: 'Look at the blade', once: true, time: 10,
          text: `No one threw the lever. The belt is still on its pulley and the engine's valve is still open. Nobody stopped this saw. Everything stopped, halfway through one log.`,
          fx: [note('sawmill_blade'), tense(3)],
        },
        { label: 'Wade into the sawdust drifts', goto: 'sawmill.drifts' },
        {
          label: 'Climb to the catwalk', risk: 'risky', time: 15,
          outcomes: [
            {
              w: 5, mods: [{ if: [hasTag('light')], mul: 1.5 }, { if: [flag('sawmill_catwalk_known')], mul: 2 }, { if: [wx('rain', 'downpour', 'frost', 'snow')], mul: 0.7 }],
              text: `You keep your boots over the joists, where the nail heads are, and off the grey boards between. It holds.`,
              fx: [set('sawmill_catwalk_known')], goto: 'sawmill.loft',
            },
            {
              w: 3, mods: [{ if: [flag('sawmill_catwalk_known')], mul: 0.4 }],
              text: `A board gives under you like wet bread. One leg goes through to the thigh, splinters all the way up, before your arms catch the rail.`,
              fx: [hurt('cut'), st('health', -7), tense(6), snd('crack'), set('sawmill_catwalk_known')],
            },
            {
              w: 1, mods: [{ if: [flag('sawmill_catwalk_known')], mul: 0.4 }],
              text: `The whole span drops a hand's width and stops. You come down the ladder far faster than is sensible and jar your ankle on the last rung.`,
              fx: [hurt('sprain'), st('health', -5), tense(8), snd('creak'), set('sawmill_catwalk_known')],
            },
          ],
        },
        { label: 'Back to the yard', goto: 'sawmill.yard' },
      ],
    },
    {
      id: 'sawmill.loft',
      title: 'The belt loft',
      text: [
        { if: LOW_SUN, t: `Up among the line shafts. Low sun comes through the gable louvres in bars, and the dust hanging in the air turns each bar gold, from the floor to the roof beams.` },
        { t: `Up among the line shafts and pulleys, everything coated with pale dust. Old swallows' nests sit on the bearing brackets. Through the louvres you can see the whole yard and the edge of the forest.` },
      ],
      choices: [
        {
          label: 'Stand in the light a while', if: LOW_SUN, daily: true, time: 15,
          text: [
            { if: [lowMind()], t: `You stand in the gold with your eyes half shut and let it be warm on your face. For a quarter of an hour you think about nothing but the warmth.` },
            { t: `Dust turns slowly in the light, every grain of it lit. Nothing needs doing. The loft smells of resin and warm wood, as it must have every evening the mill worked.` },
          ],
          fx: [st('mind', 7), tense(-8)],
        },
        {
          label: 'Watch the yard from the louvres', if: [not(all(...LOW_SUN))], daily: true, time: 15,
          text: [
            { if: [afterDark()], t: `Dark shapes, darker gaps between them. Nothing moves in the yard. You watch long enough to be fairly sure.` },
            { t: `A jay works along the log stacks, burying something, forgetting it, burying it again. From up here the mill only looks closed for a holiday.` },
          ],
          fx: [st('mind', 3), tense(-4)],
        },
        { label: `Strip the millwright's bench`, once: true, time: 30, text: `Belt lacing, grease, and a drawer of everything that ever came loose.`, fx: [loot('workshop')] },
        { label: 'Cut down a length of drive belt', once: true, time: 20, needs: [hasTag('blade')], hint: 'Thick leather. You need a blade.', text: `Good oak-tanned leather, a hand wide. You cut three lengths off it.`, fx: [give('leather_scrap', 3)] },
        { label: 'Back down, carefully', goto: 'sawmill.shed' },
      ],
    },
    {
      id: 'sawmill.drifts',
      title: 'The sawdust drifts',
      text: [
        { if: [wx('wind', 'gale')], t: `Wind comes in at the open side and the sawdust moves, smoking off the crests of the drifts. Only along the back wall, out of the wind, the dust lies still. A line of bare footprints leads in there.` },
        { t: `Sawdust lies knee-deep against the back wall, pale and dry under its crust. It takes a footprint well. There are yours. There are a few that are not: bare feet, leading in.` },
      ],
      choices: [
        {
          label: 'Follow the bare footprints', once: true, time: 10,
          text: `Eleven prints, a long easy stride, toward the wall. At the wall they stop, toes against the boards. There is no door there. No prints come back.`,
          fx: [st('mind', -4), tense(6), note('sawmill_prints')],
        },
        {
          label: 'Dig along the wall', once: true, time: 30,
          text: `Under the drift you find a press, and a pallet of what it made: sawdust squeezed into bricks as hard as stone. Somebody was making good use of the waste.`,
          fx: [give('fuel_brick', 3)],
        },
        { label: 'Fill a sack with dry sawdust and offcuts', once: true, time: 15, text: `Shavings and offcuts, bone dry. Good kindling.`, fx: [give('twigs', 4), give('crate_wood', 2)] },
        { label: 'Back to the saw', goto: 'sawmill.shed' },
      ],
    },

    // ---------------------------------------------------------------- store
    {
      id: 'sawmill.store',
      title: 'The tool store',
      kind: 'cabin',
      text: [
        { if: [npc('costin', 'known')], t: `The tool store. Painted outlines on the wall show where each tool belongs. More of them are empty than the mill's closing would explain. You have a fair idea who took some of them.` },
        { t: `A brick store with a split door. Inside, a wall of painted outlines, each the shape of a tool: saws, cant hooks, axes. Some outlines still have their tools hanging in them.` },
      ],
      choices: [
        { label: 'Take the bow saw from its outline', once: true, text: `It leaves its white shape on the wall.`, fx: [give('saw')] },
        { label: 'Take the felling axe', once: true, text: `Long in the handle, with an honest head. Someone kept an edge on it.`, fx: [give('axe')] },
        { label: 'Go through the racks', once: true, time: 25, text: `What is left is what wasn't worth carrying far.`, fx: [loot('tools')] },
        { label: 'Empty the bench drawers', once: true, time: 25, text: `Drawer after drawer of the small things that hold a mill together.`, fx: [loot('workshop')] },
        { label: 'Search under the bench', once: true, time: 25, needs: [hasTag('light')], hint: 'Too dark under there to tell rust from anything useful.', text: `Boxes pushed to the back, thick with dust.`, fx: [loot('workshop')] },
        { label: 'Carry off sawn boards from the rack', once: true, time: 20, text: `Seasoned fir, straight as a rule. You take four.`, fx: [give('board', 4)] },
        { label: 'Take more boards', if: [v('visits_sawmill', '>=', 2)], once: true, time: 20, text: `The rack goes a long way back. You take four more.`, fx: [give('board', 4)] },
        { label: 'Take the short lengths by the door', once: true, time: 10, text: `Ends and offcuts, still good, and a few nails from the floor.`, fx: [give('board', 2), give('nails', 6)] },
        { label: 'Back to the yard', goto: 'sawmill.yard' },
      ],
    },

    // ---------------------------------------------------------------- house
    {
      id: 'sawmill.house',
      title: `The foreman's house`,
      kind: 'cabin',
      onEnter: [set('know_hearth_houses'), note('nine_hearths')],
      text: [
        { if: [flag('hearth_sawmill')], t: `The foreman's kitchen, warm. Fire crackles in the tiled stove, and the tiles give the heat back slowly. They are green and brown, each one pressed with a small fir tree.` },
        { t: `Two rooms and a kitchen with a tiled stove, cold, its ash raked level. A desk under the window. A line of grey ash still lies along the doorstep, unbroken until your boot.` },
      ],
      choices: [
        {
          label: 'Look up at the beam above the door', if: [noflag('sawmill_ring_taken')], once: true,
          text: `Over the door, on a hook, hangs a ring of nine hand-cut nails, bent round and welded. Eight are brown with rust. One is as bright as the day it was cut.`,
          fx: [set('sawmill_ring_seen')],
        },
        {
          label: 'Take the ring of nails down', if: [flag('sawmill_ring_seen')], once: true,
          text: `It is heavier than nine nails should be. The hook it hung on is worn half through, as if the ring had been swinging there a little for a very long time.`,
          fx: [give('nail_ring'), set('sawmill_ring_taken'), tense(3)],
        },
        {
          label: 'Relight the stove', if: [noflag('hearth_sawmill')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: `You tip the embers in on kindling and blow. The kindling catches, then the logs. One by one the pressed fir trees on the tiles grow warm under your palm.`,
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_sawmill'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Sit by the stove', if: [flag('hearth_sawmill')], daily: true, time: 30,
          text: [
            { if: [lowMind()], t: `You sit with your back to the tiles and your eyes shut. For half an hour you think about nothing but the heat.` },
            { t: `You put your back against the warm tiles. The heat goes into you slowly. Outside, the mill is quiet.` },
          ],
          fx: [st('warmth', 15), st('mind', 4), st('rest', 4), tense(-6)],
        },
        { label: 'Read the pay record book on the desk', goto: 'sawmill.ledger' },
        { label: 'Search the kitchen', once: true, time: 25, text: `A foreman ate better than his men, but not by much.`, fx: [loot('kitchen'), loot('pantry', 1)] },
        { label: 'Back to the yard', goto: 'sawmill.yard' },
      ],
    },
    {
      id: 'sawmill.ledger',
      title: 'The pay record book',
      kind: 'cabin',
      text: `A long green book. Names down the left, days across, a tick for each day worked, sums in the right-hand column. The foreman's figures are small and upright and never corrected.`,
      choices: [
        {
          label: 'Read the last weeks', once: true, time: 15,
          text: `From September the work column changes. No more planks or beams: every man, every day, "cross-pieces". On the last Friday they are all paid a month ahead, and the foreman has signed himself out with the rest.`,
          fx: [note('sawmill_ledger')],
        },
        {
          label: 'Read the order pinned inside the cover', once: true, time: 10,
          text: `A typed order with no letterhead. "Oak cross-pieces, 1.2 m, unfinished. Quantity: as many as can be cut before the fourteenth." No customer's name. Paid in advance, in cash.`,
          fx: [st('mind', -2), tense(3)],
        },
        {
          label: 'Look for a name you know', once: true, time: 10,
          text: [
            { if: [npc('costin', 'known')], t: `Albu, C., fitter: docked three days for "tools unaccounted for". Costin. Further down there is a line your eye keeps going back to, though the name on it won't come clear.` },
            { t: `Albu, C., fitter: docked three days for "tools unaccounted for". Further down there is a line your eye keeps going back to, though the name on it won't come clear.` },
          ],
          fx: [st('mind', -3), set('sawmill_saw_docked')],
        },
        { label: 'Close the book', goto: 'sawmill.house' },
      ],
    },

    // ------------------------------------------------------------ bunkhouse
    {
      id: 'sawmill.bunkhouse',
      title: 'The bunkhouse',
      kind: 'cabin',
      text: [
        { if: [dark()], t: `Too dark to see much: the shapes of bunks in two rows, a table between them. It smells of old tobacco and wet wool. Something on the table is laid out square.` },
        { if: [afterDark()], t: `Twelve bunks in two rows, a table between. Your light finds boots under every bunk, in pairs, and on the table four hands of cards lying face down.` },
        { t: `Twelve bunks, a plank table, a smell of old tobacco and wet wool. Boots stand in pairs under every bunk. On the table, cards have been dealt for four. Nobody has picked up a hand.` },
      ],
      choices: [
        { label: 'Go through the lockers', once: true, time: 30, text: `Working men's clothes, patched by the men themselves.`, fx: [loot('clothes'), loot('trade', 1)] },
        { label: 'Go through the bunks', once: true, time: 25, text: `Under the mattresses: what men keep under mattresses.`, fx: [loot('clothes'), loot('papers')] },
        {
          label: 'Turn over the four hands', once: true, time: 10,
          text: `Each hand is the same: nine cards, all hearts, ace to nine. No single deck has four of those. You turn them face down again, in order, squarely.`,
          fx: [note('sawmill_cards'), st('mind', -3), tense(5)],
        },
        {
          label: 'Take the rest of the deck', once: true,
          text: `The rest of the deck sits by the dealer's place. An ordinary deck, greasy, short of a few hearts.`,
          fx: [give('playing_cards')],
        },
        {
          label: 'Read the wall by the stove', once: true,
          text: `Someone pencilled his children's heights on the wall, copied from letters: Ionuț at five, at six, at seven. A harmonica lies on the shelf below. You blow one note. It is in tune.`,
          fx: [st('mind', 3)],
        },
        { label: 'Back to the yard', goto: 'sawmill.yard' },
      ],
    },

    // --------------------------------------------------------------- stacks
    {
      id: 'sawmill.stacks',
      title: 'The log stacks',
      text: [
        { if: [wx('rain', 'downpour', 'frost', 'snow')], t: `The stacks are slick and dark. The chocks have rotted out from under the nearest, and its whole face leans on one grey trunk at the bottom. On top, out of reach, lies a coil of rope.` },
        { t: `Close to, the stacks creak and settle. The chocks have rotted from under the nearest one, and its whole face rests on a single oak butt at the bottom. On top, out of reach, lies a coil of rope.` },
      ],
      choices: [
        {
          label: 'Climb the stack for the rope', once: true, risk: 'risky', time: 20,
          outcomes: [
            {
              w: 5, mods: [{ if: [wx('rain', 'downpour', 'frost', 'snow')], mul: 0.5 }, { if: [hasTag('staff')], mul: 1.3 }],
              text: `You go up the end, where the trunks are pinned by their own weight. Tarred hemp, dry inside the coil, and a timber chain with it.`,
              fx: [give('rope'), give('chain')],
            },
            {
              w: 3,
              text: `A trunk rolls a quarter turn under your foot, which is all it takes. You come down with it, not under it, and stand up with a wrenched shoulder and the rope.`,
              fx: [hurt('shoulder'), st('health', -7), give('rope'), tense(6), snd('crack')],
            },
            {
              w: 1,
              text: `The face of the stack shifts. You jump clear and land on your wrist among the bark. Behind you the logs settle into a new heap and go quiet.`,
              fx: [hurt('fracture'), st('health', -12), tense(10), snd('crack')],
            },
          ],
        },
        {
          label: 'Knock out the key log and take what rolls', once: true, risk: 'desperate', time: 40,
          needs: [hasTag('chop')], hint: 'You would need an axe to free the oak butt.',
          outcomes: [
            {
              w: 4, mods: [{ if: [hasTag('fell')], mul: 1.6 }, { if: [hasTag('rope')], mul: 1.4 }],
              text: `Three cuts, and you run. The stack comes down in a slow roll and stops short of your heels. Seasoned oak, more than you can carry. You take the best four.`,
              fx: [give('oak_log', 4), st('rest', -8), snd('crack')],
            },
            {
              w: 5,
              text: `It goes before you are ready. A butt end catches you across the back and puts you face down in the sawdust, winded, one leg pinned until you dig it out.`,
              fx: [hurt('sprain'), st('health', -16), st('rest', -8), give('oak_log', 2), tense(10), snd('crack')],
            },
            {
              w: 1,
              text: `The oak butt comes free cleanly. For a moment nothing happens. Then the whole grey hill of logs leans over you, slowly, with a sound like distant applause.`,
              fx: [die('was buried under the log stack at the sawmill')],
            },
          ],
        },
        { label: 'Peel bark from the fallen sleeves', once: true, time: 15, text: `It comes away in sheets as long as your arm, with a little resin on the underside.`, fx: [give('bark', 4), give('resin', 1)] },
        { label: 'Back across the yard', goto: 'sawmill.yard' },
      ],
    },

    // -------------------------------------------------------------- crosses
    {
      id: 'sawmill.crosses',
      title: 'The cross-pieces',
      text: [
        { if: [v('visits_sawmill', '>=', 2)], t: `The stack of cross-pieces under its tin roof. You counted them last time, roughly. You don't count them again. The top row looks freshly cut.` },
        { t: `Under a tin roof, a stack of oak pieces, each an upright and an arm, halved and pegged, not planed. Grave crosses, unfinished. Row on row of them, more than a village buries in a generation.` },
      ],
      choices: [
        {
          label: 'Count them', once: true, time: 20,
          text: `Nine rows of nine, and then you lose count, because the rows go on behind. None has a name cut in it. The joiner left a smooth square on each, ready.`,
          fx: [note('sawmill_crosses'), st('mind', -4), tense(5)],
        },
        {
          label: 'Take a few apart for the timber', once: true, time: 30,
          text: `The pegs knock out easily. It's only oak. You tell yourself so with each one, and carry the boards away without looking at the smooth squares.`,
          fx: [give('board', 3), st('mind', -3)],
        },
        {
          label: 'Look at the smallest ones', once: true,
          text: `At the end of the front row, a few are half the size of the rest. Someone has planed those, and only those, perfectly smooth.`,
          fx: [st('mind', -4)],
        },
        { label: 'Back to the yard', goto: 'sawmill.yard' },
      ],
    },

    // ----------------------------------------------------------------- spur
    {
      id: 'sawmill.spur',
      title: 'The narrow-gauge branch line',
      text: [
        { if: [season('autumn'), daylight()], t: `Narrow rails leave the yard and run west under beeches gone copper. Leaves have filled the track between the rails, so the line is a long gold strip running into the hill.` },
        { if: [season('winter', 'firstsnow')], t: `Two thin rails run west out of the yard, each with its own narrow ridge of snow. A tub wagon stands on them where it was left, heaped with white.` },
        { t: `Rails no wider apart than your stride leave the yard and run west into the trees, climbing. A tub wagon stands on them where it was left. A rowan seedling grows out of its load.` },
      ],
      choices: [
        {
          label: 'Walk a way along the branch line', once: true, time: 30,
          text: `The rails climb beside a stream stained orange. Lumps of ore lie in the ballast, then a rusted sign: MINA. INTRAREA OPRITĂ. The line goes on under it, toward a hole in the hill.`,
          fx: [discover('mine'), note('sawmill_spur')],
        },
        {
          label: 'Sit on the tub wagon', daily: true, time: 15,
          text: [
            { if: [season('autumn'), daylight()], t: `Leaves come down one at a time. One lands on your knee and you let it stay there.` },
            { t: `Cold iron under you. A woodpecker somewhere: three knocks and a pause. It is only a woodpecker.` },
          ],
          fx: [st('mind', 5), st('rest', 3), tense(-6)],
        },
        { label: 'Search the tub wagon', once: true, time: 15, text: `Under the leaf mould, whatever the last run brought down.`, fx: [loot('mine', 1), give('coal', 1)] },
        { label: 'Back to the yard', goto: 'sawmill.yard' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'sawmill_blade', tab: 'question', title: 'The saw that was not stopped', text: 'At the sawmill the blade stands halfway through a log, the belt on and the valve open. Nobody shut it down. What stops an engine in the middle of a cut?' },
  { id: 'sawmill_ledger', tab: 'fact', title: 'A month of cross-pieces', text: 'From September the sawmill cut nothing but oak cross-pieces, for an unsigned order due "before the fourteenth". On the last Friday every man was paid a month ahead.' },
  { id: 'sawmill_crosses', tab: 'question', title: 'Who ordered the crosses', text: 'Dozens of unfinished grave crosses are stacked at the sawmill, each with a smooth square left for a name. Somebody knew how many would be wanted. Or guessed high.' },
  { id: 'sawmill_cards', tab: 'fact', title: 'Four hands of hearts', text: 'In the sawmill bunkhouse four hands lie dealt and untouched. Each one is the ace to nine of hearts.' },
  { id: 'sawmill_prints', tab: 'question', title: 'Barefoot in the sawdust', text: 'Bare footprints cross the sawdust in the saw shed and stop at a blank wall. None come back.' },
  { id: 'sawmill_spur', tab: 'place', title: 'The branch line to the mine', text: 'A narrow-gauge line runs west from the sawmill, up an orange stream, to a mine entrance with a warning sign.' },
];
