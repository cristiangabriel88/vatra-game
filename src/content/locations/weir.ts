import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  all, any, dark, flag, give, has, hasTag, hurt, inc, loot, noflag, not, note, phase, set, setv, snd,
  st, take, takeTag, tense, unset, v, wearTool, wx, afterDark, daylight, lowMind,
} from '../../engine/dsl';

/** The pool is skinned with ice. */
const ICE = wx('frost', 'snow', 'blizzard');
const CAN_CARRY_WATER = any(hasTag('container'), hasTag('flask'));
/** The set trap has soaked since an earlier visit. */
const TRAP_READY = any(
  all(v('weir_trap_at', '==', 1), v('visits_weir', '>=', 2)),
  all(v('weir_trap_at', '==', 2), v('visits_weir', '>=', 3)),
  all(v('weir_trap_at', '==', 3), v('visits_weir', '>=', 4)),
  all(v('weir_trap_at', '==', 4), v('visits_weir', '>=', 5)),
  all(v('weir_trap_at', '==', 5), v('visits_weir', '>=', 6)),
  all(v('weir_trap_at', '==', 6), v('visits_weir', '>=', 7)),
  all(v('weir_trap_at', '==', 7), noflag('weir_trap_fresh')),
);
const TRAP_SET_TEXT = 'You wade the funnel in under the alder roots, mouth to the current, and weight it with two cobbles. Now it is the trap\'s work, and time\'s.';

export const location: LocationDef = {
  id: 'weir',
  name: 'The Dam and the Mill House',
  blurb: 'A stone dam, a deep green pool, and a mill whose wheel has stopped mid-turn.',
  kind: 'water',
  ink: { x: 60, y: 70 },
  routes: [
    { id: 'stream_path', name: 'The stream path', desc: 'Down along the water, crossing it twice on stones. Impassable when the stream is up.', min: 50, risk: 1, tags: ['water'], if: [not(wx('downpour', 'storm'))] },
    { id: 'weir_ridge', name: 'Over the ridge', desc: 'The long dry way round, over the beech ridge and down through the miller\'s orchard.', min: 75, risk: 0, tags: ['ridge'] },
  ],
  start: 'weir.bank',
  scenes: [
    {
      id: 'weir.bank',
      title: 'The Dam',
      text: [
        { if: [ICE], t: 'The stream comes over a stone dam in a fringe of icicles and goes quiet under a skin of ice. Beyond the pool: a mill with a still wheel, and a whitewashed house.' },
        { if: [wx('rain', 'downpour', 'storm')], t: 'The stream comes over the stone dam brown and loud, shouldering at the banks. Beyond the pool: a mill with a still wheel, and a whitewashed house with its door ajar.' },
        { if: [flag('hearth_weir')], t: 'The stream comes over the stone dam in one smooth green fold. Beyond the pool stands the mill, its wheel still, and the mill house with smoke at its chimney.' },
        { t: 'The stream comes over a stone dam in one smooth green fold and widens into a pool. Beyond it: a mill with a still wheel, and a whitewashed house with its door ajar.' },
      ],
      choices: [
        { label: 'Go down to the pool', goto: 'weir.pool' },
        { label: 'Walk out along the dam to the water gate', goto: 'weir.sluice' },
        { label: 'Push through to the reed bed', goto: 'weir.reeds' },
        { label: 'Enter the mill', goto: 'weir.mill' },
        { label: 'Go into the mill house', goto: 'weir.house' },
        { label: 'Head home', fx: [unset('weir_trap_fresh')], goto: 'leave' },
      ],
    },
    {
      id: 'weir.pool',
      title: 'The dam pool',
      text: [
        { if: [ICE], t: 'Ice has skinned the pool from bank to bank, clear as a window near the edge, grey further out. Under it, slow shapes of trout hang over the gravel. Mid-pool, something dark is frozen in.' },
        { if: [phase('dusk')], t: 'The pool is the colour of pewter. Trout dimple the shallows, every one of them, crowded in a hand\'s depth of water. The deep green place under the dam is perfectly smooth.' },
        { t: 'A wide pool, green and slow, gravel showing gold in the shallows. Trout hold in the current below the dam, noses upstream. Alder roots, a flat stone worn by kneeling.' },
      ],
      choices: [
        {
          label: 'Fish the pool', if: [not(ICE)], needs: [hasTag('fishing')], hint: 'You need a rod and line.', time: 60,
          outcomes: [
            {
              w: 3, mods: [{ if: [phase('dusk')], mul: 4 }, { if: [wx('downpour', 'storm', 'gale')], mul: 2 }],
              text: [
                { if: [phase('dusk')], t: 'Nothing. The trout will not leave the shallows, and the deep water under the dam will not take your line; the current hands it back each time, politely.' },
                { t: 'An hour of watching the line draw a slow vee on the water. A dipper bobs on the dam and does better than you.' },
              ],
              fx: [wearTool('fishing'), st('mind', 2)],
            },
            {
              w: 4, mods: [{ if: [has('worm')], mul: 1.5 }],
              text: 'The line straightens and the rod bows. A trout, speckled red and black, cold as the stream that made it. You knock it once on the kneeling stone.',
              fx: [give('raw_fish'), wearTool('fishing'), st('mind', 3)],
            },
            {
              w: 2, mods: [{ if: [phase('dawn', 'morning')], mul: 1.6 }, { if: [has('worm')], mul: 1.5 }],
              text: 'They are taking. One, and before your hands are dry, another. You thread them on a willow twig through the gills, the way somebody once showed you.',
              fx: [give('raw_fish', 2), wearTool('fishing'), st('mind', 5)],
            },
          ],
        },
        {
          label: 'Fish through the ice', if: [ICE], time: 75,
          needs: [hasTag('fishing'), any(hasTag('chop'), hasTag('hammer'), hasTag('pry'))],
          hint: 'You need a rod, and something to break a hole.',
          outcomes: [
            {
              w: 5,
              text: 'You break a hole by the bank and sit over it on your heels. The water in it is black. Your line goes down and nothing comes to it but cold.',
              fx: [wearTool('fishing'), st('warmth', -8)],
            },
            {
              w: 5, mods: [{ if: [has('worm')], mul: 1.5 }],
              text: 'A slow, heavy pull. The trout comes up through the hole stiff with cold and barely fights. It freezes to the ice where you lay it.',
              fx: [give('raw_fish'), wearTool('fishing'), st('warmth', -8), st('mind', 3)],
            },
          ],
        },
        {
          label: 'Walk out to the thing in the ice', if: [ICE, noflag('weir_ice_bottle')], risk: 'risky', time: 10,
          outcomes: [
            {
              w: 55, mods: [{ if: [hasTag('staff')], mul: 1.5 }, { if: [hasTag('rope')], mul: 1.3 }, { if: [wx('frost')], mul: 0.8 }],
              text: 'The ice talks under you in long low notes. Frozen in neck-up is a stoppered bottle, clear as water. You chip it free on your knees and slide back on your belly.',
              fx: [give('tuica'), set('weir_ice_bottle'), st('warmth', -4), tense(4)],
            },
            {
              w: 45,
              text: 'One note is higher than the rest. Then you are in to the chest, and the cold is a fist. You break your way back to the bank with your elbows.',
              fx: [st('warmth', -28), st('health', -6), hurt('chill'), tense(8), snd('crack')],
            },
          ],
        },
        {
          label: 'Fill your containers', needs: [CAN_CARRY_WATER], hint: 'You have nothing to carry water in.', time: 10,
          text: [
            { if: [ICE], t: 'You break the clear ice at the edge with your heel and fill up from the hole. The water is so cold it makes the glass ring.' },
            { t: 'You fill up at the kneeling stone, upstream of the mud. The water looks clean. It wants boiling all the same.' },
          ],
          fx: [give('dirty_water', 3)],
        },
        {
          label: 'Set the fish trap', if: [noflag('weir_trap_set')], needs: [has('fish_trap')], hint: 'You need a fish trap to set.', time: 20,
          outcomes: [
            { w: 1, if: [v('visits_weir', '<=', 1)], text: TRAP_SET_TEXT, fx: [take('fish_trap'), set('weir_trap_set'), setv('weir_trap_at', 1)] },
            { w: 1, if: [v('visits_weir', '==', 2)], text: TRAP_SET_TEXT, fx: [take('fish_trap'), set('weir_trap_set'), setv('weir_trap_at', 2)] },
            { w: 1, if: [v('visits_weir', '==', 3)], text: TRAP_SET_TEXT, fx: [take('fish_trap'), set('weir_trap_set'), setv('weir_trap_at', 3)] },
            { w: 1, if: [v('visits_weir', '==', 4)], text: TRAP_SET_TEXT, fx: [take('fish_trap'), set('weir_trap_set'), setv('weir_trap_at', 4)] },
            { w: 1, if: [v('visits_weir', '==', 5)], text: TRAP_SET_TEXT, fx: [take('fish_trap'), set('weir_trap_set'), setv('weir_trap_at', 5)] },
            { w: 1, if: [v('visits_weir', '==', 6)], text: TRAP_SET_TEXT, fx: [take('fish_trap'), set('weir_trap_set'), setv('weir_trap_at', 6)] },
            { w: 1, if: [v('visits_weir', '>=', 7)], text: TRAP_SET_TEXT, fx: [take('fish_trap'), set('weir_trap_set'), setv('weir_trap_at', 7), set('weir_trap_fresh')] },
          ],
        },
        {
          label: 'Look at your trap', if: [flag('weir_trap_set'), not(TRAP_READY)],
          text: 'The funnel sits where you set it, a darker shape under the roots. A trout noses the mouth and thinks better of it. Give it a night at least.',
        },
        {
          label: 'Lift the fish trap', if: [flag('weir_trap_set'), TRAP_READY], time: 15,
          outcomes: [
            {
              w: 2,
              text: 'The trap comes up heavy with nothing but water and one indignant crayfish, which you let go. You shake the reeds dry and take the trap back.',
              fx: [give('fish_trap'), unset('weir_trap_set')],
            },
            {
              w: 4,
              text: 'A flicker of silver inside the reeds. One trout, well grown, that found the way in and forgot the way out.',
              fx: [give('fish_trap'), give('raw_fish'), unset('weir_trap_set'), st('mind', 3)],
            },
            {
              w: 3,
              text: 'The trap kicks in your hands as you lift it. Two trout, and a third so small you tip it back over the dam with your apologies.',
              fx: [give('fish_trap'), give('raw_fish', 2), unset('weir_trap_set'), st('mind', 4)],
            },
            {
              w: 1,
              text: 'Three good fish, packed in like sprats. You sit back on the kneeling stone with wet sleeves, absurdly pleased with yourself.',
              fx: [give('fish_trap'), give('raw_fish', 3), unset('weir_trap_set'), st('mind', 6)],
            },
            {
              w: 1,
              text: 'The trap is gone from the roots. You find it on the bank, unwoven, every reed laid side by side in a row and sorted by length. Nothing has been taken.',
              fx: [give('reed', 4), unset('weir_trap_set'), tense(5), note('weir_trap_unpicked')],
            },
          ],
        },
        {
          label: 'Look into the deep water', if: [phase('dusk', 'evening'), not(ICE)], time: 5,
          text: [
            { if: [lowMind()], t: 'Something long and pale lies on the bottom under the dam, where the current ought to move it. The current does not move it. You think it has turned a little, to keep you in view.' },
            { t: 'Something long and pale lies on the bottom under the dam, where the current ought to move it. The current does not move it. No fish swims over that place.' },
          ],
          fx: [tense(7), st('mind', -2), note('weir_deep')],
        },
        {
          label: 'Wade in for a closer look', if: [phase('dusk', 'evening'), not(ICE), noflag('weir_waded')], risk: 'risky', time: 15,
          outcomes: [
            {
              w: 55, mods: [{ if: [hasTag('light')], mul: 1.6 }, { if: [hasTag('staff')], mul: 1.3 }],
              text: 'Thigh deep, your light on the water. A drowned birch trunk, stripped white. You laugh, out loud. At your feet, coins: dozens, thrown here over years, the way you pay a toll.',
              fx: [give('old_coin', 4), set('weir_waded'), st('warmth', -10), tense(-4), note('weir_deep')],
            },
            {
              w: 45,
              text: 'The gravel shelves off and you go in to the waist. Something closes round your ankle and lets go when you wrench. Weed. You tell yourself weed, all the way to the bank.',
              fx: [hurt('sprain'), st('warmth', -18), st('mind', -8), tense(10)],
            },
          ],
        },
        { label: 'Back up the bank', goto: 'weir.bank' },
      ],
    },
    {
      id: 'weir.sluice',
      title: 'The water gate',
      text: [
        { if: [ICE], t: 'The dam top is a raised path of capped stone, glazed. At its end the water gate stands shut in its oak frame, icicles on the rack. From the ironwork comes a thin, steady note.' },
        { t: 'The dam top is a raised path of capped stone, water sliding a finger deep over your boots. At its end the water gate stands shut in its oak frame. From the ironwork comes a thin, steady note.' },
      ],
      choices: [
        {
          label: 'Find what is humming', once: true, time: 5,
          text: 'A steel tuning fork, wedged by its stem into the gate\'s ratchet, singing to itself. It goes quiet in your fist. Hold it out over the water and it starts again, a little higher.',
          fx: [give('tuning_fork'), tense(3)],
        },
        {
          label: 'Read the marks on the gate post', once: true,
          text: 'Flood marks, cut and dated, a century of high water. Above them all, in a different hand and far above any flood: a line, and one word. *Liniște*.',
          fx: [note('weir_gate_mark')],
        },
        {
          label: 'Sit on the gate beam', if: [daylight(), not(wx('downpour', 'storm', 'blizzard', 'gale'))], time: 20,
          text: [
            { if: [ICE], t: 'The fall is frozen into organ pipes, and behind them the water still runs, lit green. You sit in the sun and listen to a river playing itself very quietly.' },
            { t: 'The water goes over beside you in a sheet so smooth you can see the stones through it. A kingfisher goes downstream like a struck match. Your shoulders come down from your ears.' },
          ],
          fx: [st('mind', 7), st('rest', 3), tense(-8)],
        },
        { label: 'Back along the dam', goto: 'weir.bank' },
      ],
    },
    {
      id: 'weir.reeds',
      title: 'The reed bed',
      text: [
        { if: [ICE], t: 'Reeds stand locked in ice at the pool\'s tail, their plumes coated with frost. Pollard willows lean over a bank of blue-grey clay, frozen hard as a doorstep.' },
        { t: 'At the tail of the pool the reeds stand taller than you, hissing against each other. Pollard willows lean over a slumped bank where the clay shows blue-grey, cut in old spade steps.' },
      ],
      choices: [
        {
          label: 'Cut reeds', needs: [hasTag('blade')], hint: 'You need a blade.', time: 20,
          text: [
            { if: [ICE], t: 'The stems snap clean in the cold. You cut an armful above the ice and they rattle like bones all the way back to the bank.' },
            { t: 'You cut low, a handful at a time, the way thatchers do. A reed warbler scolds you from three stems away and does not move.' },
          ],
          fx: [give('reed', 3), wearTool('blade', 2)],
        },
        {
          label: 'Dig clay', if: [not(ICE)], needs: [hasTag('dig')], hint: 'You need a spade or trowel.', time: 30,
          text: 'The clay comes away in cold, clean slabs, each keeping the print of the blade. The potter\'s steps go down six deep. Somebody dug here for generations.',
          fx: [give('clay', 3), wearTool('dig', 2)],
        },
        {
          label: 'Claw out clay by hand', if: [not(ICE), not(hasTag('dig'))], time: 30,
          text: 'You work a lump loose with your fingers. It is cold as meat and gets under every nail. One lump is all your hands will stand.',
          fx: [give('clay'), st('warmth', -3)],
        },
        {
          label: 'Try the frozen clay', if: [ICE], once: true,
          text: 'The bank rings under your heel. Nothing short of a pick will shift it until the thaw. You leave the clay to its winter.',
        },
        {
          label: 'Peel willow bark', needs: [hasTag('blade')], hint: 'You need a blade.', time: 15,
          text: 'You slit a young rod and the bark comes off in one wet strip, pink inside, bitter on the air. The old women chewed this for their teeth.',
          fx: [give('willow_bark', 2), wearTool('blade', 1)],
        },
        {
          label: 'Look in the boat', once: true, time: 10,
          text: 'A flat boat lies half sunk in the reeds, a pole still standing in the mud beside it. Under the seat: a tin of worms gone to earth, a coil of gut line, a cork float painted red.',
          fx: [give('cord', 2), give('worm', 2), give('tin_can')],
        },
        { label: 'Back to the bank', goto: 'weir.bank' },
      ],
    },
    {
      id: 'weir.mill',
      title: 'The mill',
      text: [
        { if: [v('visits_weir', '>=', 2)], t: 'Flour dust lies on every beam like first snow. Your old footprints cross it. So does a newer line, small and bare, from the door to the hopper. It does not come back.' },
        { t: 'Everything is white. Flour dust on beams, stones, cobwebs, on the miller\'s cap hung on its peg. The great stones are stopped with grain still in the eye. Fox prints cross the floor.' },
      ],
      choices: [
        {
          label: 'Scoop flour from the bin', once: true, time: 10,
          text: 'The meal bin is half full, the scoop standing in it. The top is crusted, but beneath, the flour is dry and sweet. You fill what you can.',
          fx: [give('flour', 2), give('cloth')],
        },
        { label: 'Climb to the grain loft', needs: [not(dark())], hint: 'The loft stair is black as a chimney. You need a light.', goto: 'weir.loft' },
        { label: 'Go down to the wheel pit', goto: 'weir.wheel' },
        {
          label: 'Follow the small footprints', if: [v('visits_weir', '>=', 2)], once: true,
          text: 'They end at the hopper. Inside, on the grain, there is a hollow the size of a curled child, and in the hollow a wooden spoon, a button and a blue marble, set out in a row.',
          fx: [tense(5), note('weir_small_prints')],
        },
        { label: 'Out into the air', goto: 'weir.bank' },
      ],
    },
    {
      id: 'weir.loft',
      title: 'The grain loft',
      text: 'Sacks under the roof beams, stencilled with farm names: Dobre, Munteanu, Pop, Ilieș, Vlad. A desk under the one window, and on it a record book, a pen laid across the page, a saucer of dried ink.',
      choices: [
        {
          label: 'Take cornmeal from a split sack', once: true, time: 10,
          text: 'Mice have opened one sack for you. The meal has run out in a yellow fan. You take from the clean heart of it and leave the mice their share.',
          fx: [give('cornmeal', 2), give('cloth')],
        },
        {
          label: 'Read the miller\'s record book', once: true, time: 15,
          text: 'Weights and tolls, a tenth for the mill. The last line: "14 X. Ground for five households. None came to collect. Fork sang from nine o\'clock. Shut the gate. Went in to the fire."',
          fx: [note('weir_ledger')],
        },
        {
          label: 'Turn back a page', once: true, time: 5,
          text: 'In the margin, years of the same small note beside certain dates: "Fork sang. Gate shut. All in by the fire." Eleven times in twenty years. Each time, the next day\'s milling as usual.',
          fx: [note('weir_ledger'), tense(3)],
        },
        { label: 'Back down the stair', goto: 'weir.mill' },
      ],
    },
    {
      id: 'weir.wheel',
      title: 'The wheel pit',
      text: [
        { if: [ICE], t: 'The wheel stands in its stone slot, twice your height, every bucket hung with ice. Water still whispers under it. It should be turning. Something below is holding it.' },
        { t: 'The wheel stands in its stone slot, twice your height, green and dripping. The race pushes at its paddles and it leans and does not turn. Something down in the pit is holding it.' },
      ],
      choices: [
        {
          label: 'Climb down into the pit', if: [noflag('weir_wheel_seen')], risk: 'risky', time: 25,
          outcomes: [
            {
              w: 55, mods: [{ if: [hasTag('light')], mul: 1.8 }, { if: [hasTag('rope')], mul: 1.4 }, { if: [ICE], mul: 0.7 }],
              text: 'An oak beam, thrust through the spokes and chained to a ring in the wall. Not an accident. Somebody stopped this wheel on purpose, in a hurry, and padlocked it stopped.',
              fx: [give('chain'), give('iron_bar'), set('weir_wheel_seen'), note('weir_wheel'), tense(3)],
            },
            {
              w: 45, mods: [{ if: [afterDark()], mul: 1.5 }],
              text: 'The stones are slimed like a fish. Your feet go and a paddle edge opens your forearm on the way down. You climb out bleeding and none the wiser.',
              fx: [hurt('cut'), st('health', -8), st('warmth', -6), tense(6)],
            },
          ],
        },
        {
          label: 'Lay your hand on the wheel',
          text: [
            { if: [flag('weir_wheel_seen')], t: 'The whole wheel strains against its chain, a slow, living pressure, like a horse leaning on a gate. It has been pushing since October. It is not tired.' },
            { t: 'The wood trembles under your palm. The stream is still trying. All that weight of water, arriving and arriving, and the wheel refusing it.' },
          ],
        },
        { label: 'Back up into the mill', goto: 'weir.mill' },
      ],
    },
    {
      id: 'weir.house',
      title: 'The mill house',
      text: [
        { if: [flag('hearth_weir')], t: 'Firelight moves on the whitewash. The table is still laid for five, the bowls still crusted, but the room has stopped waiting. The chair by the fireplace is warm on one side.' },
        { if: [v('visits_weir', '>=', 2)], t: 'The table laid for five, soup dried to a skin in each bowl. The chair that lay on its back has been set upright and pushed in, square to its place.' },
        { t: 'A table laid for five. Soup dried to a skin in each bowl, bread gone to green stone. Four chairs pushed back, one on its back. A sixth chair faces the cold fireplace, a blanket folded on it.' },
      ],
      choices: [
        {
          label: 'Look at the fireplace', if: [noflag('know_hearth_houses'), noflag('hearth_weir')], once: true,
          text: 'A fireplace you could stand in, the stone at its back worn glassy. A numeral cut in the beam above the door: VI. A row of nails for each child\'s wet boots. The ash is grey, deep, and stone cold.',
          fx: [set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_weir')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: 'You lay your coals in the deep ash and feed them. Light climbs the whitewash and finds the five bowls, the six chairs. Outside, the dam sounds, for the first time, like nothing but water.',
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_weir'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Sit in the sixth chair', if: [flag('hearth_weir')], time: 30,
          text: 'You take the blanket over your knees. The fire settles. Water goes over the dam outside, on and on, the sound a house is built beside so that nobody has to be alone in it.',
          fx: [st('warmth', 12), st('mind', 6), st('rest', 4), tense(-8)],
        },
        {
          label: 'Count the places', once: true,
          text: 'Five spoons dropped where they were held. The sixth chair, at the fire, was not pushed back at all. Whoever sat there got up in their own time. The blanket is folded.',
          fx: [note('weir_table_five'), tense(4)],
        },
        {
          label: 'Search the kitchen', once: true, time: 30,
          text: 'A cupboard of blue-rimmed plates, a drawer of string and corks, a salt box by the stove with its lid worn by one thumb. You take what a kitchen can spare.',
          fx: [loot('kitchen'), give('blanket')],
        },
        { label: 'Go upstairs', needs: [not(dark())], hint: 'No light reaches the stair. You need one of your own.', goto: 'weir.upstairs' },
        { label: 'Back outside', goto: 'weir.bank' },
      ],
    },
    {
      id: 'weir.upstairs',
      title: 'Under the edge of the roof',
      text: 'Two rooms under the slope of the roof. A big bed with the quilt turned down for the night, three small beds in a row like loaves. The sound of the dam fills the rooms like a held note.',
      choices: [
        {
          label: 'Open the wardrobe', once: true, time: 25,
          text: 'Sunday clothes on one side, working clothes on the other, lavender in a cloth bag gone to dust. Everything is folded as though it would be wanted in the morning.',
          fx: [loot('clothes'), loot('clothes')],
        },
        {
          label: 'Look at the small beds', once: true,
          text: 'On each pillow, a nightshirt laid out. On the middle bed, a rag doll tucked in to the chin with great care. You do not untuck her.',
          fx: [st('mind', -2), give('wool')],
        },
        {
          label: 'Stand at the window', if: [daylight()], time: 10,
          text: 'From here the pool is a green coin and the dam a white thread. Swallows\' nests under the edge of the roof, empty for the winter, one for each year. They will be back. That much is certain.',
          fx: [st('mind', 5), tense(-5)],
        },
        { label: 'Back down', goto: 'weir.house' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'weir_table_five', tab: 'question', title: 'Five places and a sixth chair', text: 'At the mill house five people left the table mid-meal. A sixth sat by the fire and got up later, calmly, and folded the blanket. Where did the sixth go?' },
  { id: 'weir_ledger', tab: 'fact', title: 'The miller\'s rule', text: 'The miller kept a tuning fork on the water gate. When it sang he shut the gate and brought everyone in to the fire. It had happened before, many times, and passed.' },
  { id: 'weir_wheel', tab: 'fact', title: 'The wheel was chained', text: 'The mill wheel did not seize. Someone ran a beam through it and chained it still, on purpose, so that it would make no noise.' },
  { id: 'weir_deep', tab: 'question', title: 'Under the dam', text: 'At dusk the trout crowd into the shallows and will not cross the deep water under the dam. Something pale lies there that the current does not move.' },
  { id: 'weir_gate_mark', tab: 'question', title: 'A mark above the flood marks', text: 'On the water gate post, far above the highest flood, someone cut a line and the word for silence. What rose that high?' },
  { id: 'weir_small_prints', tab: 'question', title: 'Bare prints in the flour', text: 'A child has been sleeping in the mill hopper, and keeps three treasures there. The footprints go in. I have not found the ones that come out.' },
  { id: 'weir_trap_unpicked', tab: 'question', title: 'The unwoven trap', text: 'Something took my fish trap apart reed by reed and sorted the reeds by length on the bank. It took no fish. It seemed to want to know how it was made.' },
];
