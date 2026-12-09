import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, cue, daylight, flag, give, has, hasTag, hurt, inc, loot, lowMind, noflag, not, note, npc, npcTo,
  phase, season, set, snd, st, take, takeTag, talk, tense, v, wearTool, wx,
} from '../../engine/dsl';

export const location: LocationDef = {
  id: 'farm',
  name: 'Farmhouse Dobre',
  blurb: 'A long white farmhouse among plum trees, where a goat, some bees and one photographer have gone on without anyone.',
  kind: 'farm',
  ink: { x: 70, y: 76 },
  routes: [
    { id: 'lane', name: 'The farm lane', desc: 'A rutted cart lane between hazel hedges, easy underfoot and open to the sky.', min: 100, risk: 1, tags: ['road'] },
    { id: 'farm_stream', name: 'Along the stream', desc: 'The stream bank down from the dam, through alder and wet meadow. Longer, with water to hand.', min: 115, risk: 1, tags: ['water'] },
  ],
  start: 'farm.yard',
  scenes: [
    // ------------------------------------------------------------------ yard
    {
      id: 'farm.yard',
      title: 'The yard',
      text: [
        { if: [phase('evening', 'night')], t: 'The farmhouse is a darker square against the dark. Plum trees creak behind it. Somewhere near the kennel a chain shifts on stone, once.' },
        { if: [wx('fog', 'mist')], t: 'The house comes out of the mist a wall at a time. The barn is only a smell of hay. A chain runs from a post into the kennel and into the white.' },
        { if: [v('visits_farm', '>=', 2)], t: 'The Dobre yard again. The gate you latched is still latched. Feathers in the mud, the barn door ajar, the chain still drawn taut into the kennel.' },
        { t: 'A long white house under sagging tiles, a barn to one side, plum trees behind. Hen feathers in the mud and no hens. A chain runs from an iron post into the kennel.' },
      ],
      choices: [
        { label: 'Go into the house', goto: 'farm.house' },
        { label: 'Cross to the barn', goto: 'farm.barn' },
        { label: 'Look at the kennel', goto: 'farm.kennel' },
        { label: 'Walk into the orchard', goto: 'farm.orchard' },
        { label: 'The kitchen garden', goto: 'farm.garden' },
        { label: 'The well', goto: 'farm.well' },
        {
          label: 'Sit on the bench under the edge of the roof', if: [daylight(), not(wx('rain', 'downpour', 'storm', 'blizzard'))], once: true, time: 20,
          text: 'The wall behind you has kept a little of the sun. Sparrows quarrel in the thatch of the barn. For a while it is only a farm in the afternoon, between one chore and the next.',
          fx: [st('mind', 5), st('rest', 3), tense(-6)],
        },
        { label: 'Head home', goto: 'leave' },
      ],
    },

    // ------------------------------------------------------------------ barn
    {
      id: 'farm.barn',
      title: 'The barn',
      kind: 'farm',
      text: [
        { if: [season('winter')], t: 'Hay dust and held warmth. The goat has trodden herself a nest in the loose hay and watches you from it, yellow-eyed, breath smoking. She has been managing.' },
        { t: 'Hay dust and old warmth. A nanny goat regards you from a broken stall, yellow-eyed, fat on spilled grain. A split sack beside her explains it. She has been managing.' },
      ],
      choices: [
        {
          label: 'Search the stalls and feed bins', once: true, time: 30,
          text: 'Harness gone stiff, a nest box, bins with the lids chewed. You take what a farm leaves lying when it expects to be back by supper.',
          fx: [loot('farm')],
        },
        {
          label: 'Milk the goat', time: 20,
          outcomes: [
            { w: 4, text: 'She stands for it, chewing, bored. The milk rings in the bucket and then hushes as it deepens. Your hands remember more of this than you do.', fx: [give('milk'), st('mind', 1)] },
            { w: 1, text: 'She waits until the bucket is half full and puts a hoof in it, precisely. You get a cupful and a long yellow look.', fx: [st('water', 6)] },
          ],
        },
        {
          label: 'Give the goat an apple', once: true, needs: [has('apple')], hint: 'She is looking at your pockets. You have nothing she wants.', time: 5,
          text: 'She takes it whole and crunches with her eyes shut. Afterwards she leans her weight against your leg, briefly, as if by accident.',
          fx: [take('apple'), st('mind', 5), tense(-4)],
        },
        {
          label: 'Climb to the hayloft', once: true, risk: 'uncertain', time: 25,
          outcomes: [
            {
              w: 3, mods: [{ if: [hasTag('light')], mul: 2 }],
              text: 'The ladder holds. Up under the roof beams a hen has been laying in secret for weeks, and somebody stored things in the dry.',
              fx: [give('egg', 2), loot('farm')],
            },
            {
              w: 1,
              text: 'A rung you did not see was not there. You come down the last two metres all at once and your ankle takes the argument.',
              fx: [hurt('sprain'), st('health', -6), tense(4)],
            },
          ],
        },
        { label: 'Back to the yard', goto: 'farm.yard' },
      ],
    },

    // ---------------------------------------------------------------- kennel
    {
      id: 'farm.kennel',
      title: 'The kennel',
      text: [
        { if: [flag('farm_dog_fed')], t: 'The chain still runs into the kennel, but it lies lower now, the way a chain lies when a dog is down with its chin on its paws. The kennel is empty to the back wall.' },
        { t: 'The chain runs from the post into the kennel mouth and is pulled tight, as if something at the far end were leaning away from you. The kennel is a metre deep. You can see its back wall.' },
      ],
      choices: [
        {
          label: 'Pull on the chain', once: true, risk: 'uncertain', time: 5,
          outcomes: [
            {
              w: 3,
              text: 'It gives a hand\'s width. Then it is taken back, gently, link by link, until it is taut again. Nothing in the kennel has moved.',
              fx: [st('mind', -4), tense(8), note('farm_chain')],
            },
            {
              w: 1,
              text: 'It gives a hand\'s width and is snatched back so hard the post shudders. Your palm opens along a rusted link.',
              fx: [hurt('cut'), st('health', -4), st('mind', -5), tense(10), note('farm_chain')],
            },
          ],
        },
        {
          label: 'Leave meat at the kennel mouth', once: true, needs: [hasTag('meat')], hint: 'You have nothing a dog would thank you for.', time: 5,
          text: 'You set it down and step back. The chain eases, a link at a time. You find you do not need to watch the rest.',
          fx: [takeTag('meat'), set('farm_dog_fed'), st('mind', 3), tense(-3), note('farm_chain')],
        },
        {
          label: 'Read the name on the kennel', once: true,
          text: 'A name was painted over the opening in a child\'s capitals. Somebody has scraped it off with a knife, carefully, down to clean wood.',
          fx: [tense(2)],
        },
        { label: 'Back to the yard', goto: 'farm.yard' },
      ],
    },

    // --------------------------------------------------------------- orchard
    {
      id: 'farm.orchard',
      title: 'The orchard',
      text: [
        { if: [season('winter')], t: 'Plum and apple, black against the snow, every twig coated white. A few apples hang on, brown and bright as lamps. Beyond the last tree stands a row of blue hives.' },
        { if: [afterDark()], t: 'The orchard after sundown: rows of trunks, the grass grey, the smell of fruit turning to wine. The hives beyond the last tree are a line of small pale houses.' },
        { t: 'Plum and apple, unpruned, the grass knee-high. Windfalls ferment in it and the last wasps are drunk on them. Beyond the final tree stands a row of blue hives.' },
      ],
      choices: [
        {
          label: 'Gather windfall apples', if: [season('autumn', 'firstsnow')], once: true, time: 20,
          text: 'Most are soft. You find the sound ones by weight, cold and heavy in the grass, and fill your pockets.',
          fx: [give('apple', 4)],
        },
        {
          label: 'Look over the drying racks', once: true, time: 10,
          text: 'Wicker trays under a lean-to, set over a cold smoke pit. The plums on them finished drying with nobody to turn them. They are black, wrinkled and perfectly good.',
          fx: [give('plum_dried', 3)],
        },
        {
          label: 'Lie down in the grass', if: [daylight(), not(wx('rain', 'downpour', 'storm', 'snow', 'blizzard'))], once: true, time: 30,
          text: 'Branches, and sky through them. A plum drops somewhere with a small soft sound. You could not say afterwards what you thought about. Nothing, possibly. It was very good.',
          fx: [st('mind', 7), st('rest', 5), tense(-8)],
        },
        { label: 'Go on to the hives', goto: 'farm.hives' },
        { label: 'Back to the yard', goto: 'farm.yard' },
      ],
    },

    // ----------------------------------------------------------------- hives
    {
      id: 'farm.hives',
      title: 'The beehives',
      text: [
        { if: [flag('farm_veil_taken')], t: 'Six hives painted blue, one tipped on its side and silent. The other five hum, low and even. The fence post where the veil hung is bare.' },
        { t: 'Six hives painted blue, one tipped on its side and silent. The other five hum, low and even, a sound with warmth in it. A veiled hat hangs on the fence post.' },
      ],
      choices: [
        {
          label: 'Take the veil from the post', once: true,
          text: 'Straw brim, black net, a smell of smoke and wax. You hold it up to the orchard. Through the net the leaves stop flickering. Everything is exactly where it is.',
          fx: [give('beekeeper_veil'), set('farm_veil_taken')],
        },
        {
          label: 'Put your ear to a hive', once: true, time: 10,
          text: [
            { if: [season('winter')], t: 'Snow on the lid, and under the wood a steady murmur: thousands of bodies shivering on purpose around one small warmth. They have kept their fire in too.' },
            { t: 'The wood is warm. Inside, one long note made of thousands, unhurried, unbothered. Whatever happened in this valley, nobody told the bees.' },
          ],
          fx: [st('mind', 5), tense(-5)],
        },
        {
          label: 'Rob a hive for honey', if: [v('farm_honey', '<', 3)], risk: 'uncertain', time: 30,
          outcomes: [
            {
              w: 4, mods: [{ if: [has('beekeeper_veil')], mul: 2 }, { if: [hasTag('flame')], mul: 1.5 }, { if: [season('winter')], mul: 1.5 }],
              text: 'You lift the lid slowly and cut one comb from the edge. The note of the hive rises and settles. Honey runs down your wrist, dark as tea.',
              fx: [give('honey'), give('beeswax'), inc('farm_honey')],
            },
            {
              w: 1,
              text: 'You get the comb. They get your hands, your neck and one eyelid. You walk away fast, not running, because running is worse.',
              fx: [give('honey'), st('health', -6), st('mind', -3), inc('farm_honey')],
            },
            {
              w: 0.5, if: [not(has('beekeeper_veil'))],
              text: 'The note of the hive changes before the lid is off. You drop it and go, and they come with you as far as the plum trees.',
              fx: [st('health', -12), st('mind', -4), tense(6)],
            },
          ],
        },
        {
          label: 'Right the fallen hive', once: true, time: 15,
          text: 'Empty, light as a drawer. Wax moth has been through the comb. Under it the grass is yellow, and pressed flat in a shape much wider than the hive.',
          fx: [give('beeswax'), tense(3)],
        },
        { label: 'Back through the orchard', goto: 'farm.orchard' },
      ],
    },

    // ---------------------------------------------------------------- garden
    {
      id: 'farm.garden',
      title: 'The kitchen garden',
      text: [
        { if: [season('winter')], t: 'Beds under snow inside a fence of woven sticks, each a long white loaf. Cabbage stalks stand up through it. A scarecrow in a good hat keeps its post.' },
        { t: 'Raised beds gone to seed inside a fence of woven sticks. Cabbages split by frost, onion tops lying down, dill as high as your chest. A scarecrow in a good hat keeps its post.' },
      ],
      choices: [
        {
          label: 'Pull what is left in the beds', once: true, time: 30,
          text: 'Nobody lifted the crop. You work along the rows on your knees, taking what the slugs and the frost left sound.',
          fx: [loot('garden')],
        },
        {
          label: 'Dig the potato rows properly', once: true, needs: [hasTag('dig')], hint: 'The ground is heavy. It wants a spade or a trowel.', time: 45,
          text: 'The stalks have rotted away but the rows are still there under the soil, a clutch at every spade\'s length. Somebody planted these straight.',
          fx: [loot('garden'), give('potato', 3), wearTool('dig')],
        },
        {
          label: 'Take the scarecrow\'s hat', once: true,
          text: 'A wool cap, hardly weathered. Under it the head is a flour sack, and someone has drawn it a face in charcoal. A kind one. You apologise before you can stop yourself.',
          fx: [give('wool_hat'), st('mind', -1)],
        },
        {
          label: 'Look in the seed drawer of the potting bench', once: true, time: 10,
          text: 'Paper twists, each labelled in pencil with the crop and the year, and a small drawing of the leaf for whoever could not read.',
          fx: [give('seeds', 2)],
        },
        { label: 'Back to the yard', goto: 'farm.yard' },
      ],
    },

    // ------------------------------------------------------------------ well
    {
      id: 'farm.well',
      title: 'The sweep well',
      text: 'A sweep well, its long pole counterweighted with half a millstone. The water is far down and black, and holds one coin of sky. The bucket is wet.',
      choices: [
        {
          label: 'Draw water', time: 10,
          text: 'The pole dips, the stone rises, the bucket comes up brimming and very cold. It should be boiled. It looks as if it would forgive you.',
          fx: [give('dirty_water', 2)],
        },
        {
          label: 'Drop a pebble', once: true,
          outcomes: [
            { w: 3, text: 'A count of three, and a small round splash. A well. You feel slightly foolish, which is a pleasant change.', fx: [tense(-2)] },
            { w: 1, text: 'A count of three. No splash. You wait a good while, then decide you blinked and missed it.', fx: [tense(4), st('mind', -2)] },
          ],
        },
        { label: 'Back to the yard', goto: 'farm.yard' },
      ],
    },

    // ----------------------------------------------------------------- house
    {
      id: 'farm.house',
      title: 'The farmhouse',
      text: [
        { if: [flag('hearth_farm')], t: 'The low white room is gold with firelight. The great fireplace draws quietly, as if it had only been waiting. Photographs pinned along the beams lift and settle in the warm air.' },
        { if: [npc('anca', 'met')], t: 'The low whitewashed room. The great fireplace stands cold. Anca\'s photographs are pinned to every beam, and the air has the sour tang of her chemicals.' },
        { t: 'A low whitewashed room. A fireplace big enough to stand in, cold, its stone darker than the rest. Photographs are pinned along every beam, and the air smells sharply of vinegar.' },
      ],
      choices: [
        {
          label: 'Someone is here', if: [npc('anca', 'unknown')],
          text: 'A woman comes down the attic ladder backwards, sleeves rolled, fingers stained brown. She looks at you for some time, head tilted, the way one looks through a viewfinder. "Stand in the light," she says. "I want to see if you show up."',
          fx: [npcTo('anca', 'meet'), talk('anca')],
        },
        { label: 'Speak with Anca', if: [npc('anca', 'met')], fx: [talk('anca')] },
        {
          label: 'Look at the great fireplace', once: true, if: [noflag('hearth_farm')], time: 5,
          text: 'A single slab of dark stone, dished by centuries of fire. The ash in it is fine as flour and has no ember anywhere. This was not a fire that was meant to go out.',
          fx: [set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_farm')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: 'You tip the coals onto the dark stone and build over them. The flame stands up at once, tall and steady. Along the beams, every photograph turns a little toward it.',
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_farm'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Warm yourself at the fireplace', if: [flag('hearth_farm')], time: 20,
          text: 'You sit on the fireplace bench with your boots off. The stone gives its heat back slowly, like something remembered.',
          fx: [st('warmth', 14), st('mind', 2), tense(-4)],
        },
        {
          label: 'Search the kitchen shelves', once: true, time: 25,
          text: 'Enamel, tin, a row of jars with their rubber rings rotted. A drawer of string too short to use and too good to throw away.',
          fx: [loot('kitchen')],
        },
        {
          label: 'Go down to the cellar', if: [hasTag('light')],
          text: 'A trapdoor under the rag rug, a ladder of nine rungs. Your light goes down ahead of you and finds glass.',
          goto: 'farm.cellar',
        },
        {
          label: 'Feel your way down to the cellar', if: [not(hasTag('light'))], risk: 'risky', time: 10,
          outcomes: [
            { w: 55, text: 'A trapdoor, a ladder, a dark like a hand over your face. You count nine rungs and find the earth floor with your toe.', goto: 'farm.cellar' },
            { w: 45, text: 'The fourth rung turns under your boot. You land badly on packed earth, in the dark, and lie there until the ankle stops shouting.', fx: [hurt('sprain'), st('health', -8), tense(6)], goto: 'farm.cellar' },
          ],
        },
        { label: 'The bedroom', goto: 'farm.bedroom' },
        { label: 'The good room', goto: 'farm.parlour' },
        { label: 'Climb the ladder to the attic', goto: 'farm.attic' },
        { label: 'Back out to the yard', goto: 'farm.yard' },
      ],
    },

    // ---------------------------------------------------------------- cellar
    {
      id: 'farm.cellar',
      title: 'The cellar',
      kind: 'cellar',
      text: [
        { if: [not(hasTag('light'))], t: 'Black. Cold earth underfoot, a brick wall that sweats under your palm. It smells of dill, apples and stone. Glass clinks when your sleeve finds a shelf.' },
        { t: 'An earth floor, a vault of brick beaded with wet. Shelves of jars hand your light back in a hundred small ambers. It smells of dill and apples and cold.' },
      ],
      choices: [
        {
          label: 'Take plum jam from the top shelf', once: true, needs: [hasTag('light')], hint: 'You cannot tell jar from jar in the dark.',
          text: 'Magiun, black as tar, each lid tied down with cloth and dated. You take two from the back, where they will be missed last.',
          fx: [give('jam', 2)],
        },
        {
          label: 'Take pickles', once: true, needs: [hasTag('light')], hint: 'You cannot tell jar from jar in the dark.',
          text: 'Gherkins standing to attention in cloudy brine, a horseradish leaf pressed against the glass like a hand.',
          fx: [give('pickles', 2)],
        },
        {
          label: 'Open the cabbage barrel', once: true, needs: [hasTag('light')], hint: 'Something large and round stands in the corner. You would rather see what before reaching in.', time: 10,
          text: 'A river stone holds the lid down. Underneath, whole heads in brine, gone gold and sour. The smell clears your head like a slap.',
          fx: [give('sauerkraut', 3)],
        },
        {
          label: 'Tap the demijohn', once: true, needs: [hasTag('light')], hint: 'You cannot tell jar from jar in the dark.', time: 10,
          text: 'Wicker-wrapped glass as tall as your knee. You fill a bottle from it. Plum, twice through the still, clear as rain.',
          fx: [give('tuica')],
        },
        {
          label: 'Look behind the barrels', once: true, needs: [hasTag('light')], hint: 'There is a gap behind the barrels. It is very dark in there.', time: 10,
          text: 'A nest of blankets, a candle burned flat to its saucer, a jar of water. Someone sat a night out down here with their back to the wall, facing the ladder.',
          fx: [give('blanket'), give('candle_stub', 2), note('farm_cellar_nest')],
        },
        {
          label: 'Grope along the nearest shelf', if: [not(hasTag('light'))], once: true, risk: 'uncertain', time: 10,
          outcomes: [
            { w: 3, text: 'Cold glass, a cloth lid, a wire clasp. You take the one jar you are sure of and hold it against your chest.', fx: [give('pickles')] },
            { w: 1, text: 'A jar goes over, then the one beside it. You find the broken edge with the heel of your hand.', fx: [hurt('cut'), st('health', -5), snd('crack'), tense(4)] },
          ],
        },
        { label: 'Climb back up', goto: 'farm.house' },
      ],
    },

    // --------------------------------------------------------------- bedroom
    {
      id: 'farm.bedroom',
      title: 'The bedroom',
      text: 'A high bed under a feather quilt, pillows stacked three deep. An icon corner with a dry sprig of basil. A cupboard, its mirror turned to face the wall.',
      choices: [
        {
          label: 'Look at what stands on the cupboard', once: true,
          text: 'A comb, a saucer of hairpins, a walnut box inlaid with a paler wood. You lift the lid. A brass comb, a pinned cylinder, and no sound at all: something inside is jammed.',
          fx: [give('music_box_broken')],
        },
        {
          label: 'Open the cupboard drawer', once: true, time: 5,
          text: 'Handkerchiefs, ironed. Under them a letter, sealed and stamped and never posted. The envelope is addressed to a street in a town with trams.',
          fx: [give('letter_unsent')],
        },
        {
          label: 'Go through the wardrobe', once: true, time: 20,
          text: 'Lavender bags and mothballs. Sunday clothes on one side, working clothes on the other, and a gap on the rail where three hangers swing empty.',
          fx: [loot('clothes')],
        },
        {
          label: 'Turn the mirror round', once: true,
          text: [
            { if: [lowMind()], t: 'You, thinner than you thought. You raise a hand. The glass is old and slow, and for a moment you are sure the hand in it rose first.' },
            { t: 'Only you. Thinner than you expected, and older about the eyes. You turn it back to the wall without quite deciding to.' },
          ],
          fx: [st('mind', -2), tense(2)],
        },
        {
          label: 'Lie down for an hour', time: 60,
          text: 'The quilt takes your weight like deep snow. You do not sleep, exactly. The house ticks and settles round you the way houses do when someone is home.',
          fx: [st('rest', 10), st('warmth', 6), tense(-3)],
        },
        { label: 'Back to the main room', goto: 'farm.house' },
      ],
    },

    // --------------------------------------------------------------- parlour
    {
      id: 'farm.parlour',
      title: 'The good room',
      text: 'The room kept for guests and the dead. Chairs under dust sheets, a table with a lace cloth. One wall is all framed Dobres, four generations, every one of them standing in front of this house.',
      choices: [
        {
          label: 'Look along the family photographs', once: true, time: 10,
          text: 'Weddings, a christening, a coffin carried out through the gate. Summer and snow. In every single frame, smoke is standing from the chimney behind them.',
          fx: [note('farm_always_smoke'), st('mind', 2)],
        },
        {
          label: 'Go through the bookshelf', once: true, time: 20,
          text: 'A shelf and a half: prayer books, school prizes, things bought from traders and read to pieces.',
          fx: [loot('books')],
        },
        {
          label: 'Open the sideboard', once: true, time: 10,
          text: 'The good glasses, six, and a bottle put by for a name day. A white enamel cup with a child\'s initial scratched on the base.',
          fx: [give('wine'), give('cup')],
        },
        {
          label: 'Something pale beyond the orchard', if: [afterDark()], once: true,
          text: 'Through the front room window: where the plum trees stop, a paleness of the right height for a stag. It is facing the house. It comes no nearer, and it does not go.',
          fx: [cue('stag'), tense(6), st('mind', -2)],
        },
        { label: 'Back to the main room', goto: 'farm.house' },
      ],
    },

    // ----------------------------------------------------------------- attic
    {
      id: 'farm.attic',
      title: 'The attic darkroom',
      text: [
        { if: [not(hasTag('light'))], t: 'Under the tiles, behind a hung blanket, a dark that smells of vinegar and metal. Something like stiff leaves brushes your face: paper, pegged in a row.' },
        { t: 'Under the tiles, a blanket for a door and the windows papered black. Trays, brown bottles, a lantern with red glass. Prints hang pegged on a line like washing, curling as they dry.' },
      ],
      choices: [
        {
          label: 'Look along the line of prints', once: true, needs: [hasTag('light')], hint: 'Too dark to tell one grey from another.', time: 15,
          text: 'The dam. The ridge. The village from above. Each view is there twice, taken weeks apart from the same spot, and the two do not agree about where the hills are.',
          fx: [note('farm_prints'), tense(4)],
        },
        {
          label: 'Unpeg the print of the dam', once: true, needs: [hasTag('light')], hint: 'Too dark to tell one grey from another.',
          text: 'The dam pool, sharp enough to count the stones. Behind it stands a wooded hill. You have stood on that bank. There is no hill behind the dam.',
          fx: [give('print_a')],
        },
        {
          label: 'Go through the workbench', once: true, time: 15,
          text: 'Tongs, a thermometer, squares of black cloth. Most of the bottles are labelled with a skull drawn in pencil. You take the things you understand.',
          fx: [give('lamp_oil'), give('glass_jar', 2), give('cloth')],
        },
        {
          label: 'Peel back a corner of the window paper', if: [daylight()], once: true, time: 10,
          text: 'A bar of daylight falls across the floor, full of slow dust. Through the gap: the orchard, the hives, the stream shining, and the whole valley lying quiet as a held breath.',
          fx: [st('mind', 5), tense(-4)],
        },
        { label: 'Back down the ladder', goto: 'farm.house' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'farm_chain', tab: 'question', title: 'The dog chain at Dobre', text: 'The kennel chain is pulled taut and there is nothing on the end that I can see. What is holding it? And who scraped the name off the kennel?' },
  { id: 'farm_always_smoke', tab: 'fact', title: 'Smoke in every photograph', text: 'Four generations of Dobres photographed in front of their house, and in every picture the chimney is smoking. Summer included. They never let that fire go out.' },
  { id: 'farm_cellar_nest', tab: 'question', title: 'The nest in the cellar', text: 'Someone sat out a night behind the barrels in the Dobre cellar, facing the ladder. Was that the night of the quiet? Why did they stay when the others went?' },
  { id: 'farm_prints', tab: 'question', title: 'Prints that disagree', text: 'In the attic darkroom the same views are photographed twice, weeks apart, and the hills are in different places. Is the camera wrong, or is the valley?' },
];
