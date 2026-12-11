import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, all, any, bondUp, cue, daylight, flag, give, has, hasTag, hurt, inc, loot, lowMind, noflag, not, note,
  npc, npcTo, remember, season, set, since, snd, st, stamp, take, takeTag, talk, tense, v, wearTool, wx,
} from '../../engine/dsl';

/** Anca is living at the farm: alive, not moved in at the cabin and not staying there as a guest. */
const ANCA_IN = all(npc('anca', 'alive'), not(npc('anca', 'home')), not(npc('anca', 'guest')));
/** She is here today: up in her attic, or walking with you. */
const ANCA_HERE = any(all(ANCA_IN, npc('anca', 'known')), npc('anca', 'companion'));
/** She has not been met yet: the first climb to the attic is the meeting. */
const MEETING = npc('anca', 'unknown');
/** She sent you back down her ladder once. */
const SENT_AWAY = since('anca_sent_away', '<', 9999);
/** Weather that keeps you off the grass and the bench. */
const WET = wx('rain', 'downpour', 'storm', 'snow', 'blizzard');

export const location: LocationDef = {
  id: 'farm',
  name: 'Farmhouse Dobre',
  blurb: 'A long white farmhouse among plum trees, with a goat, some bees and one photographer still living there.',
  kind: 'farm',
  ink: { x: 70, y: 76 },
  routes: [
    { id: 'lane', name: 'The farm lane', desc: 'A rutted cart lane between hazel hedges. Easy walking, open to the sky.', min: 100, risk: 1, tags: ['road'] },
    { id: 'farm_stream', name: 'Along the stream', desc: 'Down the stream bank from the dam, through alders and wet meadow. Longer, but there is water all the way.', min: 115, risk: 1, tags: ['water'] },
  ],
  start: 'farm.yard',
  scenes: [
    // ------------------------------------------------------------------ yard
    {
      id: 'farm.yard',
      title: 'The yard',
      text: [
        { if: [afterDark(), ANCA_IN, npc('anca', 'known')], t: 'The farmhouse stands in the dark with a lamp lit in every window, more lamps than one person needs. Plum trees creak behind it. Near the kennel a chain moves on stone, once.' },
        { if: [afterDark()], t: 'The farmhouse is a dark shape against the sky. Plum trees creak behind it. Near the kennel a chain moves on stone, once.' },
        { if: [wx('fog', 'mist')], t: 'In the fog you see the house one wall at a time. You smell the barn before you see it. A chain runs from a post into the kennel.' },
        { if: [v('visits_farm', '>=', 2)], t: 'The Dobre yard. The gate is latched the way you left it. Feathers in the mud, the barn door open a crack, the chain still pulled tight into the kennel.' },
        { if: [ANCA_IN, npc('anca', 'known')], t: 'A long white house under sagging tiles, a barn to one side, plum trees behind. A lamp burns in one window under the roof. A chain runs from an iron post into the kennel.' },
        { t: 'A long white house under sagging tiles, a barn to one side, plum trees behind. Hen feathers in the mud, but no hens. A chain runs from an iron post into the kennel.' },
      ],
      choices: [
        { label: 'Go into the house', goto: 'farm.house' },
        { label: 'Cross to the barn', goto: 'farm.barn' },
        { label: 'Look at the kennel', goto: 'farm.kennel' },
        { label: 'Walk into the orchard', goto: 'farm.orchard' },
        { label: 'The kitchen garden', goto: 'farm.garden' },
        { label: 'The well', goto: 'farm.well' },
        {
          label: 'Sit on the bench under the edge of the roof', if: [daylight(), not(WET)], once: true, time: 20,
          text: 'The wall behind you is still warm from the sun. Sparrows squabble on the barn roof. For a while it is just a farm on an ordinary day.',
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
        { if: [season('winter')], t: 'Hay dust, and warmer in here than outside. A goat has made herself a bed in the loose hay. She watches you from it with yellow eyes, her breath steaming.' },
        { t: 'Hay dust and the smell of animals. A nanny goat watches you from a broken stall with yellow eyes. A split grain sack lies beside her, and she is fat on it.' },
      ],
      choices: [
        {
          label: 'Search the stalls and feed bins', once: true, time: 30,
          text: 'Stiff old harness, a nest box, feed bins with chewed lids. You take what is worth carrying.',
          fx: [loot('farm')],
        },
        {
          label: 'Milk the goat', time: 20,
          outcomes: [
            { w: 4, text: 'She stands still for it and chews. The milk rings in the empty bucket, then goes quiet as it fills. Your hands seem to know how to do this.', fx: [give('milk'), st('mind', 1)] },
            { w: 1, text: 'She waits until the bucket is half full, then puts a hoof in it. You drink the cupful that is left. She stares at you.', fx: [st('water', 6)] },
          ],
        },
        {
          label: 'Give the goat an apple', once: true, needs: [has('apple')], hint: 'She is looking at your pockets. You have nothing she wants.', time: 5,
          text: 'She takes it whole and crunches it with her eyes shut. Afterwards she leans against your leg for a moment.',
          fx: [take('apple'), st('mind', 5), tense(-4)],
        },
        {
          label: 'Climb to the hayloft', once: true, risk: 'uncertain', time: 25,
          outcomes: [
            {
              w: 3, mods: [{ if: [hasTag('light')], mul: 2 }],
              text: 'The ladder holds. Up under the roof a hen has been laying where nobody could find her eggs, and someone stored things up here to keep them dry.',
              fx: [give('egg', 2), loot('farm')],
            },
            {
              w: 1,
              text: 'One rung is missing. You fall the last two metres and land on your ankle.',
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
        { if: [flag('farm_dog_fed')], t: 'The chain still runs into the kennel, but it lies slack on the ground now. The kennel is empty right to the back wall.' },
        { t: 'The chain runs from the post into the kennel and is pulled tight, as if something on the end were pulling away from you. The kennel is a metre deep. You can see its back wall.' },
      ],
      choices: [
        {
          label: 'Pull on the chain', once: true, risk: 'uncertain', time: 5,
          outcomes: [
            {
              w: 3,
              text: 'It gives a little. Then it is pulled back, slowly, link by link, until it is tight again. Nothing in the kennel moves.',
              fx: [st('mind', -4), tense(8), note('farm_chain')],
            },
            {
              w: 1,
              text: 'It gives a little, then jerks back so hard the post shakes. A rusty link cuts your palm open.',
              fx: [hurt('cut'), st('health', -4), st('mind', -5), tense(10), note('farm_chain')],
            },
          ],
        },
        {
          label: 'Leave meat at the kennel mouth', once: true, needs: [hasTag('meat')], hint: 'You have nothing a dog would want.', time: 5,
          text: 'You put it down and step back. Link by link, the chain goes slack. You don\'t stay to watch what happens to the meat.',
          fx: [takeTag('meat'), set('farm_dog_fed'), st('mind', 3), tense(-3), note('farm_chain')],
        },
        {
          label: 'Read the name on the kennel', once: true,
          text: 'Someone once painted a name over the opening in a child\'s capital letters. Someone else has scraped it off with a knife, right down to clean wood.',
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
        { if: [season('winter')], t: 'Plum and apple trees, black against the snow, every twig white. A few brown apples still hang on. Beyond the last tree stands a row of blue hives.' },
        { if: [afterDark()], t: 'The orchard in the dark: rows of trunks, grey grass, a smell of rotting fruit. Beyond the last tree the hives are a row of pale boxes.' },
        { t: 'Plum and apple trees, unpruned, the grass up to your knees. Fallen fruit rots in it. Beyond the last tree stands a row of blue hives.' },
      ],
      choices: [
        {
          label: 'Gather windfall apples', if: [season('autumn', 'firstsnow')], once: true, time: 20,
          text: 'Most are soft. You feel for the firm, heavy ones in the grass and fill your pockets.',
          fx: [give('apple', 4)],
        },
        {
          label: 'Look over the drying racks', once: true, time: 10,
          text: 'Wicker trays under a lean-to, over a cold smoke pit. The plums on them dried with nobody to turn them. They are black and wrinkled, and still good to eat.',
          fx: [give('plum_dried', 3)],
        },
        {
          label: 'Lie down in the grass', if: [daylight(), season('autumn', 'thaw'), not(WET)], once: true, time: 30,
          text: 'Branches overhead, and sky between them. You lie there and think about nothing much. It is very good.',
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
        { if: [flag('farm_veil_taken')], t: 'Six hives painted blue. One lies tipped on its side, silent. The other five hum, low and steady. The fence post where the veil hung is bare.' },
        { t: 'Six hives painted blue. One lies tipped on its side, silent. The other five hum, low and steady. A hat with a veil hangs on the fence post.' },
      ],
      choices: [
        {
          label: 'Take the veil from the post', once: true,
          text: 'A straw brim and black net, smelling of smoke and wax. You hold it up and look at the orchard. Through the net, the edges of things stop moving.',
          fx: [give('beekeeper_veil'), set('farm_veil_taken')],
        },
        {
          label: 'Put your ear to a hive', once: true, time: 10,
          text: [
            { if: [season('winter')], t: 'Snow on the lid. Under the wood, a steady hum: thousands of bees packed together, keeping each other warm.' },
            { t: 'The wood is warm. Inside, thousands of bees make one long, steady note. Whatever happened in this valley, it has not bothered the bees.' },
          ],
          fx: [st('mind', 5), tense(-5)],
        },
        {
          label: 'Rob a hive for honey', if: [v('farm_honey', '<', 3)], risk: 'uncertain', time: 30,
          outcomes: [
            {
              w: 4, mods: [{ if: [has('beekeeper_veil')], mul: 2 }, { if: [hasTag('flame')], mul: 1.5 }, { if: [season('winter')], mul: 1.5 }],
              text: 'You lift the lid slowly and cut one comb from the edge. The hum gets louder, then settles. Dark honey runs down your wrist.',
              fx: [give('honey'), give('beeswax'), inc('farm_honey')],
            },
            {
              w: 1,
              text: 'You get the comb. They sting your hands, your neck and one eyelid. You walk away fast. Running would be worse.',
              fx: [give('honey'), st('health', -6), st('mind', -3), inc('farm_honey')],
            },
            {
              w: 0.5, if: [not(has('beekeeper_veil'))],
              text: 'The hum changes before the lid is off. You drop it and run, and they chase you as far as the plum trees.',
              fx: [st('health', -12), st('mind', -4), tense(6)],
            },
          ],
        },
        {
          label: 'Right the fallen hive', once: true, time: 15,
          text: 'It is empty and light. Moths have eaten the comb. Under it the grass is yellow and pressed flat, in a shape much wider than the hive.',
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
        { if: [season('winter')], t: 'Beds under snow inside a fence of woven sticks. Cabbage stalks poke up through the white. A scarecrow in a good hat stands guard.' },
        { t: 'Raised beds gone to seed inside a fence of woven sticks. Split cabbages, onion tops lying flat, dill as high as your chest. A scarecrow in a good hat stands guard.' },
      ],
      choices: [
        {
          label: 'Pull what is left in the beds', once: true, time: 30,
          text: [
            { if: [season('winter')], t: 'Nobody dug up the crop. You scrape the snow off the rows and dig out what is still good underneath.' },
            { t: 'Nobody dug up the crop. You work along the rows on your knees and take what the slugs left.' },
          ],
          fx: [loot('garden')],
        },
        {
          label: 'Dig the potato rows properly', once: true, needs: [hasTag('dig')], hint: 'The ground is heavy. It wants a spade or a trowel.', time: 45,
          text: 'The stalks have rotted away, but the potatoes are still there under the soil, a few at every spadeful. Someone planted these rows very straight.',
          fx: [loot('garden'), give('potato', 3), wearTool('dig')],
        },
        {
          label: 'Take the scarecrow\'s hat', once: true,
          text: 'A wool cap, almost new. Under it the head is a flour sack with a kind face drawn on in charcoal. You say sorry to it before you can stop yourself.',
          fx: [give('wool_hat'), st('mind', -1)],
        },
        {
          label: 'Look in the seed drawer of the potting bench', once: true, time: 10,
          text: 'Twists of paper, each labelled in pencil with the crop and the year, and a little drawing of the leaf for anyone who could not read.',
          fx: [give('seeds', 2)],
        },
        { label: 'Back to the yard', goto: 'farm.yard' },
      ],
    },

    // ------------------------------------------------------------------ well
    {
      id: 'farm.well',
      title: 'The sweep well',
      text: 'A sweep well: a long pole with half a millstone on the end for a weight. The water is far down and black, with a small round of sky in it. The bucket is wet.',
      choices: [
        {
          label: 'Draw water', time: 10,
          text: 'The pole dips, the stone rises, and the bucket comes up full and very cold. It should be boiled before you drink it.',
          fx: [give('dirty_water', 2)],
        },
        {
          label: 'Drop a pebble', once: true,
          outcomes: [
            { w: 3, text: 'You count to three, then hear a small splash. Just a well. You feel a bit silly, and that feels good.', fx: [tense(-2)] },
            { w: 1, text: 'You count to three. No splash. You wait a long time, then tell yourself you missed it.', fx: [tense(4), st('mind', -2)] },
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
        { if: [flag('hearth_farm'), MEETING], t: 'The low white room is warm with firelight from the big fireplace. Photographs pinned along the beams stir in the warm air. Overhead, someone walks across the attic floor.' },
        { if: [flag('hearth_farm'), ANCA_HERE], t: 'The low white room is warm with firelight from the big fireplace. Photographs pinned along the beams stir in the warm air. Anca is up in the attic with her trays.' },
        { if: [flag('hearth_farm')], t: 'The low white room is warm with firelight from the big fireplace. Photographs pinned along the beams stir in the warm air.' },
        { if: [MEETING], t: 'A low whitewashed room with a cold fireplace big enough to stand in. Photographs are pinned along every beam, and the air smells of vinegar. Overhead, someone walks across the attic floor.' },
        { if: [ANCA_HERE], t: 'The low whitewashed room. The big fireplace is cold. Anca\'s photographs are pinned to every beam, and the air smells of her chemicals. She is up in the attic.' },
        { t: 'The low whitewashed room. The big fireplace is cold. Photographs are pinned along every beam, and the air smells of old vinegar.' },
      ],
      choices: [
        {
          label: 'Look at the great fireplace', once: true, if: [noflag('hearth_farm')], time: 5,
          text: 'The hearth is one slab of dark stone, worn hollow by years of fire. The ash in it is fine as flour, with no ember anywhere. This fire was never meant to go out.',
          fx: [set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_farm')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: [
            { if: [ANCA_HERE], t: 'You tip the coals onto the dark stone and build over them. The flame stands up at once, tall and steady. Feet hurry down the attic ladder behind you, and stop.' },
            { t: 'You tip the coals onto the dark stone and build over them. The flame stands up at once, tall and steady. The photographs on the beams stir in the new heat.' },
          ],
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_farm'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit'), stamp('farm_relit')],
        },
        {
          label: 'Warm yourself at the fireplace', if: [flag('hearth_farm')], time: 20,
          text: 'You sit on the fireplace bench with your boots off. The stone gives its heat back slowly.',
          fx: [st('warmth', 14), st('mind', 2), tense(-4)],
        },
        {
          label: 'Search the kitchen shelves', once: true, time: 25,
          text: 'Enamel pots, tins, a row of jars with rotten rubber seals. A drawer full of short bits of string.',
          fx: [loot('kitchen')],
        },
        {
          label: 'Go down to the cellar', if: [hasTag('light')],
          text: 'A trapdoor under the rag rug, and a ladder of nine rungs. Your light shines on rows of glass jars below.',
          goto: 'farm.cellar',
        },
        {
          label: 'Feel your way down to the cellar', if: [not(hasTag('light'))], risk: 'risky', time: 10,
          outcomes: [
            { w: 55, text: 'A trapdoor, a ladder, and no light at all. You count nine rungs and feel the earth floor with your foot.', goto: 'farm.cellar' },
            { w: 45, text: 'The fourth rung turns under your boot. You land badly on the earth floor and lie there until the pain in your ankle eases.', fx: [hurt('sprain'), st('health', -8), tense(6)], goto: 'farm.cellar' },
          ],
        },
        { label: 'The bedroom', goto: 'farm.bedroom' },
        { label: 'The good room', goto: 'farm.parlour' },
        {
          label: 'Climb the ladder to the attic', needs: [since('anca_sent_away', '>=', 1)],
          hint: 'Something heavy has been dragged over the hatch from above. Not today.',
          goto: 'farm.attic',
        },
        { label: 'Back out to the yard', goto: 'farm.yard' },
      ],
    },

    // ---------------------------------------------------------------- cellar
    {
      id: 'farm.cellar',
      title: 'The cellar',
      kind: 'cellar',
      text: [
        { if: [not(hasTag('light'))], t: 'No light at all. Cold earth underfoot, a damp brick wall under your hand. It smells of dill and apples. Glass clinks when your sleeve touches a shelf.' },
        { t: 'An earth floor under a damp brick roof. Shelves of jars shine amber in your light. It smells of dill and apples.' },
      ],
      choices: [
        {
          label: 'Take plum jam from the top shelf', once: true, needs: [hasTag('light')], hint: 'You cannot tell one jar from another without a light.',
          text: 'Plum jam, black as tar, each lid tied down with cloth and dated. You take two from the back.',
          fx: [give('jam', 2)],
        },
        {
          label: 'Take pickles', once: true, needs: [hasTag('light')], hint: 'You cannot tell one jar from another without a light.',
          text: 'Gherkins packed upright in cloudy brine, with a horseradish leaf pressed against the glass.',
          fx: [give('pickles', 2)],
        },
        {
          label: 'Open the cabbage barrel', once: true, needs: [hasTag('light')], hint: 'Something big and round stands in the corner. You want to see it before you reach in.', time: 10,
          text: 'A river stone holds the lid down. Underneath, whole cabbages in brine, gone yellow and sour. The smell makes your eyes water.',
          fx: [give('sauerkraut', 3)],
        },
        {
          label: 'Tap the demijohn', once: true, needs: [hasTag('light')], hint: 'You cannot tell one jar from another without a light.', time: 10,
          text: 'A big glass jar in a wicker case, as tall as your knee. You fill a bottle from it. Plum brandy, clear as water.',
          fx: [give('tuica')],
        },
        {
          label: 'Look behind the barrels', once: true, needs: [hasTag('light')], hint: 'There is a gap behind the barrels, and you cannot see into it.', time: 10,
          text: 'A nest of blankets, a candle burned down to its saucer, a jar of water. Someone spent a night down here with their back to the wall, facing the ladder.',
          fx: [give('blanket'), give('candle_stub', 2), note('farm_cellar_nest')],
        },
        {
          label: 'Grope along the nearest shelf', if: [not(hasTag('light'))], once: true, risk: 'uncertain', time: 10,
          outcomes: [
            { w: 3, text: 'Cold glass, a cloth lid, a wire clasp. You take the one jar you can get a grip on.', fx: [give('pickles')] },
            { w: 1, text: 'A jar falls, then the one beside it. You cut your hand on the broken glass.', fx: [hurt('cut'), st('health', -5), snd('crack'), tense(4)] },
          ],
        },
        { label: 'Climb back up', goto: 'farm.house' },
      ],
    },

    // --------------------------------------------------------------- bedroom
    {
      id: 'farm.bedroom',
      title: 'The bedroom',
      text: 'A high bed under a feather quilt, pillows piled three deep. An icon in the corner with a dry sprig of basil. A cupboard with its mirror turned to face the wall.',
      choices: [
        {
          label: 'Look at what stands on the cupboard', once: true,
          text: 'A comb, a saucer of hairpins, and a little walnut box. You lift the lid. Inside is a music box, but it makes no sound. Something in it is jammed.',
          fx: [give('music_box_broken')],
        },
        {
          label: 'Open the cupboard drawer', once: true, time: 5,
          text: 'Ironed handkerchiefs. Under them is a letter, sealed and stamped but never posted. It is addressed in a quick, slanting hand to a street in a town.',
          fx: [give('letter_unsent')],
        },
        {
          label: 'Go through the wardrobe', once: true, time: 20,
          text: 'Lavender bags and mothballs. Sunday clothes on one side, work clothes on the other, and three empty hangers in between.',
          fx: [loot('clothes')],
        },
        {
          label: 'Turn the mirror round', once: true,
          text: [
            { if: [lowMind()], t: 'You, thinner than you thought. You raise a hand. For a moment you are sure the hand in the glass moved first.' },
            { t: 'Just you, thinner than you expected and older around the eyes. You turn it back to the wall.' },
          ],
          fx: [st('mind', -2), tense(2)],
        },
        {
          label: 'Lie down for an hour', daily: true, time: 60,
          text: 'You sink into the feather quilt. You don\'t quite sleep. The house creaks and settles around you.',
          fx: [st('rest', 10), st('warmth', 6), tense(-3)],
        },
        { label: 'Back to the main room', goto: 'farm.house' },
      ],
    },

    // --------------------------------------------------------------- parlour
    {
      id: 'farm.parlour',
      title: 'The good room',
      text: 'The good room, kept for guests and funerals. Chairs under dust sheets, a table with a lace cloth. One wall is covered with framed photographs: four generations of Dobres, all standing in front of this house.',
      choices: [
        {
          label: 'Look along the family photographs', once: true, time: 10,
          text: 'Weddings, a christening, a coffin carried out through the gate. Summer and winter. In every photograph, smoke rises from the chimney behind them.',
          fx: [note('farm_always_smoke'), st('mind', 2)],
        },
        {
          label: 'Go through the bookshelf', once: true, time: 20,
          text: 'A shelf and a half of books: prayer books, school prizes, cheap novels read until they fell apart.',
          fx: [loot('books')],
        },
        {
          label: 'Open the sideboard', once: true, time: 10,
          text: 'Six good glasses, and a bottle saved for a name day. A white enamel cup with a child\'s initial scratched on the bottom.',
          fx: [give('wine'), give('cup')],
        },
        {
          label: 'Something pale beyond the orchard', if: [afterDark()], once: true,
          text: 'Through the window, where the plum trees end, something pale stands about as tall as a stag. It is facing the house. It does not come closer, and it does not go.',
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
        { if: [MEETING, SENT_AWAY], t: 'Red light, a smell of vinegar, a white lamp hung by the hatch. The woman is behind her camera again. "You again," she says. "Stand in the light this time."' },
        { if: [MEETING], t: 'Red light, a smell of vinegar, a white lamp hung by the hatch. A woman swings a big camera on three legs round to face you. "Stop there. Stand in the light," she says. "I want to see if you show up."' },
        { if: [ANCA_HERE], t: 'Under the tiles, with a blanket for a door and the windows papered black. Red light, trays, brown bottles. Anca is at her trays. Prints hang pegged on a line to dry.' },
        { if: [not(hasTag('light'))], t: 'Under the tiles, behind a hung blanket, it is dark and smells of vinegar and metal. Something stiff brushes your face: paper, pegged in a row.' },
        { t: 'Under the tiles, with a blanket for a door and the windows papered black. Trays, brown bottles, a lantern with red glass. Prints hang pegged on a line to dry.' },
      ],
      choices: [
        // ---- the first meeting: she will not let you up until she has a photograph
        { label: 'Step into the lamplight', if: [MEETING], goto: 'anca.meet_flash' },
        {
          label: 'Ask who she is', if: [MEETING], once: true,
          text: '"Anca Dobre. This is my grandmother\'s house." She doesn\'t move from the camera. "Stand in the light, please."',
        },
        { label: 'Climb up into the attic', if: [MEETING], goto: 'anca.meet_acid' },
        {
          label: 'Keep your face out of the light', if: [MEETING],
          text: 'You stay in the shadow below the lamp. She looks at you for a long moment, then lets go of the camera. "Fine. Come up, then. But you stay over there."',
          fx: [npcTo('anca', 'meet'), set('anca_no_photo'), bondUp('anca', -3),
            remember('anca', 'You climbed her ladder and kept your face out of her light.'), talk('anca')],
        },
        { label: 'Speak with Anca', if: [ANCA_HERE], fx: [talk('anca')] },

        // ---- the darkroom itself, once she has let you in
        {
          label: 'Look along the line of prints', once: true, if: [not(MEETING)], needs: [any(hasTag('light'), ANCA_HERE)],
          hint: 'Too dark to tell one grey from another.', time: 15,
          text: 'The dam. The ridge. The village from above. Each view is there twice, taken weeks apart from the same spot, and the two do not agree about where the hills are.',
          fx: [note('farm_prints'), tense(4)],
        },
        {
          label: 'Unpeg the print of the dam', once: true, if: [not(MEETING)], needs: [any(hasTag('light'), ANCA_HERE)],
          hint: 'Too dark to tell one grey from another.',
          text: [
            { if: [ANCA_HERE], t: 'The dam pool, every stone sharp. Behind it stands a wooded hill. There is no hill behind the dam. "Take it," Anca says. "I have the negative."' },
            { t: 'The dam pool, every stone sharp. Behind it stands a wooded hill. You have stood on that bank. There is no hill behind the dam.' },
          ],
          fx: [give('print_a')],
        },
        {
          label: 'Go through the workbench', once: true, if: [not(MEETING)], time: 15,
          text: 'Tongs, a thermometer, squares of black cloth. Most of the bottles have a skull drawn on the label in pencil. You take the things you understand.',
          fx: [give('lamp_oil'), give('glass_jar', 2), give('cloth')],
        },
        {
          label: 'Peel back a corner of the window paper', if: [daylight(), not(MEETING)], once: true, time: 10,
          text: 'A bar of daylight falls across the floor, full of slow dust. Through the gap: the orchard, the hives, the stream shining, and the whole valley lying quiet.',
          fx: [st('mind', 5), tense(-4)],
        },
        { label: 'Back down the ladder', goto: 'farm.house' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'farm_chain', tab: 'question', title: 'The dog chain at Dobre', text: 'The kennel chain at the Dobre farm is pulled tight, and there is nothing on the end that I can see. What is holding it? And who scraped the name off the kennel?' },
  { id: 'farm_always_smoke', tab: 'fact', title: 'Smoke in every photograph', text: 'Four generations of Dobres photographed in front of their house, and in every picture the chimney is smoking, even in summer. They never let that fire go out.' },
  { id: 'farm_cellar_nest', tab: 'question', title: 'The nest in the cellar', text: 'Someone spent a night behind the barrels in the Dobre cellar, facing the ladder. Was it the night of the quiet? Why did they stay when the others left?' },
  { id: 'farm_prints', tab: 'question', title: 'Prints that disagree', text: 'In the attic darkroom the same views are photographed twice, weeks apart, and the hills are in different places. Is the camera wrong, or the valley?' },
];
