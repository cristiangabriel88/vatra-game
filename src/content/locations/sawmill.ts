import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, daylight, die, discover, flag, give, has, hasTag, hurt, inc, loot, lowMind, noflag, not, note, npc,
  npcTo, phase, season, set, snd, st, take, takeTag, talk, tense, v, wx,
} from '../../engine/dsl';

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
        { if: [afterDark()], t: `The yard at night is all edges: stacked trunks, the long black roof of the saw shed, a crane hook against the sky. It smells of resin and of rain on old iron.` },
        { if: [season('winter', 'firstsnow')], t: `Snow has rounded the log stacks into barrows. The saw shed stands open-sided beyond them, and the only tracks across the yard are a hare's and, now, yours.` },
        { if: [wx('rain', 'drizzle', 'downpour')], t: `Rain runs off the stacked trunks and turns the sawdust underfoot to porridge. Beyond the stacks the saw shed stands open on one side, roof drumming.` },
        { t: `Trunks stacked three men high, weathered to the grey of old cutlery. Bark has slid from them in whole sleeves. Beyond stand a long open-sided saw shed, a store, a house, a bunkhouse.` },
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
        { if: [npc('costin', 'met')], t: `The shed, and Costin's camp in the shelter of the engine: a tarpaulin, a primus, parts laid out on sacking in rows, each row a machine that used to be whole.` },
        { if: [lowMind()], t: `The great blade stands in its log, halfway. You have the clear impression that it is still cutting, only very slowly, and that the log knows.` },
        { t: `A circular blade taller than you stands stopped in the middle of a fir trunk, the cut clean as far as it goes. Belts hang slack from the shafting overhead. Sawdust has drifted like snow.` },
      ],
      choices: [
        {
          label: 'Someone is here', if: [npc('costin', 'unknown')],
          text: `A clink stops. A lean man in an oil-black jacket straightens behind the engine, a spanner held low, not quite raised. He looks at your hands before your face. "Whatever it is," he says, "I found it first."`,
          fx: [npcTo('costin', 'meet'), talk('costin')],
        },
        { label: 'Speak with Costin', if: [npc('costin', 'met')], fx: [talk('costin')] },
        {
          label: 'Look at the blade', once: true, time: 10,
          text: `No one threw the lever. The belt is still on its pulley, the engine's valve still open. The saw was not stopped. Everything simply ceased halfway through one log.`,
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
              text: `A board goes soft under you like bread. One leg is through to the thigh, splinters all the way up, before your arms catch the rail.`,
              fx: [hurt('cut'), st('health', -7), tense(6), snd('crack'), set('sawmill_catwalk_known')],
            },
            {
              w: 1, mods: [{ if: [flag('sawmill_catwalk_known')], mul: 0.4 }],
              text: `The whole span drops a hand's width and stops. You come down the ladder much faster than is sensible and jar an ankle on the last rung.`,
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
        { if: [phase('dusk', 'dawn')], t: `Up among the line shafts. Through the gable louvres the low sun comes in bars, and the hanging sawdust turns each bar solid gold, floor to roof beams.` },
        { t: `Up among the line shafts and pulleys, everything coated with pale dust. Swallows have nested on the bearing brackets. Through the louvres you can see the whole yard, and the forest's edge beyond.` },
      ],
      choices: [
        {
          label: 'Stand in the light a while', if: [phase('dusk', 'dawn')], time: 15,
          text: `Dust turns in the gold, slowly, each grain lit. Nothing is asked of you. The mill smells of resin and warm wood, the way it must have every evening it worked.`,
          fx: [st('mind', 7), tense(-8)],
        },
        {
          label: 'Watch the yard from the louvres', if: [not(phase('dusk', 'dawn'))], time: 15,
          text: [
            { if: [afterDark()], t: `Dark shapes, darker gaps. Nothing moves in the yard. You watch long enough to be fairly sure.` },
            { t: `A jay works along the log stacks, burying something, forgetting, burying it again. From here the mill looks only closed for a holiday.` },
          ],
          fx: [st('mind', 3), tense(-4)],
        },
        { label: `Strip the millwright's bench`, once: true, time: 30, text: `Belt lacing, grease, a drawer of everything that ever came loose.`, fx: [loot('workshop')] },
        { label: 'Cut down a length of drive belt', once: true, time: 20, needs: [hasTag('blade')], hint: 'Thick leather. You need a blade.', text: `Good oak-tanned leather, a hand wide.`, fx: [give('leather_scrap', 3)] },
        { label: 'Back down, carefully', goto: 'sawmill.shed' },
      ],
    },
    {
      id: 'sawmill.drifts',
      title: 'The sawdust drifts',
      text: [
        { if: [wx('wind', 'gale')], t: `Wind comes through the open side and the sawdust walks. The drifts smoke at their crests and re-form a pace further on, covering and uncovering the floor.` },
        { t: `Sawdust lies knee-deep against the back wall, pale and dry beneath its crust. It takes a footprint beautifully. There are yours. There are a few that are not, barefoot, leading in.` },
      ],
      choices: [
        {
          label: 'Follow the bare footprints', once: true, time: 10,
          text: `Eleven prints, a long easy stride, towards the wall. At the wall they stop, toes against the boards. There is no door there. There are no prints coming back.`,
          fx: [st('mind', -4), tense(6), note('sawmill_prints')],
        },
        {
          label: 'Dig along the wall', once: true, time: 30,
          text: `Under the drift, a press and a pallet of its work: sawdust squeezed into bricks hard as stone. Somebody was making good use of the waste.`,
          fx: [give('fuel_brick', 3)],
        },
        { label: 'Fill a sack with dry sawdust and offcuts', once: true, time: 15, text: `Tinder for a month.`, fx: [give('twigs', 4), give('crate_wood', 2)] },
        { label: 'Back to the saw', goto: 'sawmill.shed' },
      ],
    },

    // ---------------------------------------------------------------- store
    {
      id: 'sawmill.store',
      title: 'The tool store',
      kind: 'cabin',
      text: [
        { if: [npc('costin', 'known')], t: `The tool store. Painted outlines on the wall show where each tool belongs. Rather more outlines are empty than the mill's closing would explain, and you know whose camp to look in.` },
        { t: `A brick store with a split door. Inside, a wall of painted outlines, each the shadow of a tool: saws, cant hooks, axes. Some shadows still have their tools hanging in them.` },
      ],
      choices: [
        { label: 'Take the bow saw from its outline', once: true, text: `It leaves its white shadow on the wall.`, fx: [give('saw')] },
        { label: 'Take the felling axe', once: true, text: `Long in the handle and honest in the head. Someone kept an edge on it.`, fx: [give('axe')] },
        { label: 'Go through the racks', once: true, time: 25, text: `What is left is what was not worth carrying far.`, fx: [loot('tools')] },
        { label: 'Empty the bench drawers', once: true, time: 25, text: `Drawer after drawer of the small stuff that holds a mill together.`, fx: [loot('workshop')] },
        { label: 'Search under the bench', once: true, time: 25, needs: [hasTag('light')], hint: 'Too dark under there to tell rust from treasure.', text: `Boxes pushed to the back, coated with dust.`, fx: [loot('workshop')] },
        { label: 'Carry off sawn boards from the rack', once: true, time: 20, text: `Seasoned fir, straight as a rule.`, fx: [give('board', 4)] },
        { label: 'Take more boards', if: [v('visits_sawmill', '>=', 2)], once: true, time: 20, text: `The rack is deep.`, fx: [give('board', 4)] },
        { label: 'Take the short lengths by the door', once: true, time: 10, text: `Ends and offcuts, still good.`, fx: [give('board', 2), give('nails', 6)] },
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
        { if: [flag('hearth_sawmill')], t: `The foreman's kitchen, warm. Fire talks in the tiled stove and the tiles give the heat back slowly, green and brown, each one pressed with a little fir tree.` },
        { t: `Two rooms and a kitchen with a tiled stove, cold, its ash raked level. A desk under the window. A line of grey ash still lies along the doorstep, unbroken until your boot.` },
      ],
      choices: [
        {
          label: 'Look up at the beam above the door', if: [noflag('sawmill_ring_taken')], once: true,
          text: `Over the door, on a hook, hangs a ring made of nine hand-cut nails bent round and welded. Eight are brown with rust. One is as bright as the day it was cut.`,
          fx: [set('sawmill_ring_seen')],
        },
        {
          label: 'Take the ring of nails down', if: [flag('sawmill_ring_seen')], once: true,
          text: `It is heavier than nine nails. The hook it hung on is worn half through, as if the ring had been swinging there, a little, for a very long time.`,
          fx: [give('nail_ring'), set('sawmill_ring_taken'), tense(3)],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_sawmill')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: `The stove takes the embers as if it had been keeping a place for them. Flame climbs. One by one the pressed fir trees on the tiles grow warm under your palm.`,
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_sawmill'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Sit by the stove', if: [flag('hearth_sawmill')], time: 30,
          text: `You put your back against the tiles. Heat goes into you like a long drink. Outside, the mill is only a mill.`,
          fx: [st('warmth', 15), st('mind', 4), st('rest', 4), tense(-6)],
        },
        { label: 'Read the pay record book on the desk', goto: 'sawmill.ledger' },
        { label: 'Search the kitchen', once: true, time: 25, text: `A foreman eats better than his men, but not by much.`, fx: [loot('kitchen'), loot('pantry', 1)] },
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
          text: `From September the work column changes. No more "planks" or "beams". Every man, every day: "cross-pieces". The last Friday, all are paid a month ahead, and the foreman has signed himself out with the rest.`,
          fx: [note('sawmill_ledger')],
        },
        {
          label: 'Read the order pinned inside the cover', once: true, time: 10,
          text: `A typed order, no letterhead. "Oak cross-pieces, 1.2 m, unfinished. Quantity: as many as can be cut before the fourteenth." No customer. Paid in advance, in cash.`,
          fx: [st('mind', -2), tense(3)],
        },
        {
          label: 'Look for a name you know', once: true, time: 10,
          text: `Albu, C., fitter: docked three days for "tools unaccounted for". And lower down, a name the page will not quite give you, though your eye keeps stopping at the same line.`,
          fx: [st('mind', -3)],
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
        { if: [afterDark()], t: `Twelve bunks in two rows, a table between. Your light finds boots under every bunk, paired, and on the table four hands of cards lying face down.` },
        { t: `Twelve bunks, a plank table, a smell of old tobacco and wet wool. Boots stand paired under every bunk. On the table, cards have been dealt for four. Nobody has picked up a hand.` },
      ],
      choices: [
        { label: 'Go through the lockers', once: true, time: 30, text: `Working men's clothes, patched by the men themselves.`, fx: [loot('clothes'), loot('trade', 1)] },
        { label: 'Go through the bunks', once: true, time: 25, text: `Under the mattresses: what men keep under mattresses.`, fx: [loot('clothes'), loot('papers')] },
        {
          label: 'Turn over the four hands', once: true, time: 10,
          text: `Each hand is the same: nine cards, all hearts, ace to nine. No deck has four of those. You turn them face down again, in order, squarely.`,
          fx: [note('sawmill_cards'), st('mind', -3), tense(5)],
        },
        {
          label: 'Take the rest of the deck', once: true,
          text: `The stock sits by the dealer's place. An ordinary deck, greasy, short of a few hearts.`,
          fx: [give('playing_cards')],
        },
        {
          label: 'Read the wall by the stove', once: true,
          text: `Pencilled heights of somebody's children, sent in letters and copied up: Ionuț at five, at six, at seven. A harmonica on the shelf below. You blow one note and it is in tune.`,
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
        { if: [wx('rain', 'downpour', 'frost', 'snow')], t: `The stacks are slick and dark. Chocks have rotted out from under the nearest, and the whole face of it leans on one grey trunk at the bottom like a hand on a stick.` },
        { t: `Close to, the stacks tick and settle. The chocks have rotted from under the nearest one. Its whole face rests on a single oak butt at the bottom. On top, out of reach, a coil of rope.` },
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
              text: `A trunk rolls a quarter turn under your foot, which is all a trunk needs. You come down with it, not under it, and stand up with a wrenched shoulder and the rope.`,
              fx: [hurt('shoulder'), st('health', -7), give('rope'), tense(6), snd('crack')],
            },
            {
              w: 1,
              text: `The face of the stack shrugs. You jump clear and land on your wrist among the bark. Behind you the logs find a new arrangement and go quiet.`,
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
              text: `Three cuts and you run. The stack comes down like a slow wave and stops short of your heels. Seasoned oak, more than you can carry. You take the best.`,
              fx: [give('oak_log', 4), st('rest', -8), snd('crack')],
            },
            {
              w: 5,
              text: `It goes before you are ready. A butt end catches you across the back and puts you face down in the sawdust, breath gone, one leg pinned until you dig it out.`,
              fx: [hurt('sprain'), st('health', -16), st('rest', -8), give('oak_log', 2), tense(10), snd('crack')],
            },
            {
              w: 1,
              text: `The oak butt comes free cleanly. For a moment nothing happens at all. Then the whole grey hill of it leans over you, unhurried, with a sound like distant applause.`,
              fx: [die('was buried under the log stack at the sawmill')],
            },
          ],
        },
        { label: 'Peel bark from the fallen sleeves', once: true, time: 15, text: `It comes away in sheets as long as your arm.`, fx: [give('bark', 4), give('resin', 1)] },
        { label: 'Back across the yard', goto: 'sawmill.yard' },
      ],
    },

    // -------------------------------------------------------------- crosses
    {
      id: 'sawmill.crosses',
      title: 'The cross-pieces',
      text: [
        { if: [v('visits_sawmill', '>=', 2)], t: `The stack of cross-pieces under its tin roof. You counted them last time, roughly. You do not count them again. The top row looks freshly cut.` },
        { t: `Under a tin roof, a stack of oak pieces, each an upright and an arm, halved and pegged, unplaned. Grave crosses, unfinished. Dozens. Row on row, more than any village buries in a generation.` },
      ],
      choices: [
        {
          label: 'Count them', once: true, time: 20,
          text: `Nine rows of nine and then you lose the thread, because the rows go on behind. None has a name cut in it. The joiner left a square of smooth wood on each, ready.`,
          fx: [note('sawmill_crosses'), st('mind', -4), tense(5)],
        },
        {
          label: 'Take a few apart for the timber', once: true, time: 30,
          text: `The pegs knock out easily. It is only oak. You tell yourself so with each one, and carry the boards without looking at the smooth squares.`,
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
        { if: [season('autumn'), daylight()], t: `Toy-sized rails leave the yard and run west under beeches gone copper. Leaves have filled the track between the rails level, so the line is a long ribbon of gold going into the hill.` },
        { if: [season('winter', 'firstsnow')], t: `Two thin rails run west out of the yard, each carrying its own narrow ridge of snow. A tub wagon stands on them where it was left, filled to the brim with white.` },
        { t: `Rails no wider apart than your stride leave the yard and run west into the trees, climbing. A tub wagon stands on them where it was left. A rowan seedling is growing out of its load.` },
      ],
      choices: [
        {
          label: 'Walk a way along the branch line', once: true, time: 30,
          text: `The rails climb beside a stream stained orange. Lumps of ore lie in the ballast, then a rusted sign: MINA — INTRAREA OPRITĂ. The line goes on under it, towards a hole in the hill.`,
          fx: [discover('mine'), note('sawmill_spur')],
        },
        {
          label: 'Sit on the tub wagon', time: 15,
          text: [
            { if: [season('autumn'), daylight()], t: `Leaves come down one at a time, each taking the whole width of the afternoon. One lands on your knee and you let it stay.` },
            { t: `Cold iron under you, the forest going about its quiet business. A woodpecker somewhere, three knocks and a pause. It is only a woodpecker.` },
          ],
          fx: [st('mind', 5), st('rest', 3), tense(-6)],
        },
        { label: 'Search the tub wagon', once: true, time: 15, text: `Under the leaf mould, what the last run brought down.`, fx: [loot('mine', 1), give('coal', 1)] },
        { label: 'Back to the yard', goto: 'sawmill.yard' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'sawmill_blade', tab: 'question', title: 'The saw that was not stopped', text: 'At the sawmill the blade stands halfway through a log with the belt on and the valve open. Nobody shut it down. What stops an engine in the middle of a cut?' },
  { id: 'sawmill_ledger', tab: 'fact', title: 'A month of cross-pieces', text: 'From September the mill cut nothing but oak cross-pieces, to an unsigned order due "before the fourteenth". On the last Friday every man was paid a month ahead.' },
  { id: 'sawmill_crosses', tab: 'question', title: 'Who ordered the crosses', text: 'Dozens of unfinished grave crosses are stacked at the sawmill, each with a smooth square left for a name. Somebody knew how many would be wanted. Or guessed high.' },
  { id: 'sawmill_cards', tab: 'fact', title: 'Four hands of hearts', text: 'In the bunkhouse four hands lie dealt and untouched. Each is ace to nine of hearts.' },
  { id: 'sawmill_prints', tab: 'question', title: 'Barefoot in the sawdust', text: 'Bare footprints cross the sawdust in the saw shed and stop at a blank wall. None come back.' },
  { id: 'sawmill_spur', tab: 'place', title: 'The branch line to the mine', text: 'A narrow-gauge line runs west from the sawmill, up an orange stream, to a mine entrance with a warning sign.' },
];
