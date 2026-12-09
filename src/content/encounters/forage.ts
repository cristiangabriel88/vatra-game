// An hour's foraging in the woods around the cabin: something found, and a small moment.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  any, cue, dark, flag, give, hasTag, loot, lowMind, noflag, not, note, season, set, snd, st, tense,
  wearTool, wx,
} from '../../engine/dsl';

const LIT = { if: [hasTag('light')], mul: 2 };
const BLIND = { if: [dark()], mul: 2 };

export const encounters: Encounter[] = [
  // ----------------------------------------------------------------- autumn
  {
    id: 'forage.pale_ring', trig: 'forage', cat: 'wild', beats: ['unease', 'curiosity'], w: 3, cd: 8,
    when: [season('autumn', 'firstsnow')], kind: 'deepforest',
    text: `A ring of pale mushrooms, slender and white, four paces across. Inside the ring nothing grows: no moss, no seedling, not a fallen leaf. The earth there is bare and smooth as a swept floor.`,
    onEnter: [note('forage_pale_ring')],
    choices: [
      { label: 'Pick them, reaching in from outside', time: 5, text: `They come away with no resistance, cold and faintly damp. You take care that no part of you but your hand crosses the line.`, fx: [give('odd_mushroom', 3), st('mind', -2), tense(3)] },
      { label: 'Step into the ring to pick them', time: 5, text: `Inside, the birdsong is a little further off. That is all. You fill your hands and step out, and the sound comes back as if a door had opened.`, fx: [give('odd_mushroom', 5), st('mind', -5), tense(6), snd('silence')] },
      { label: 'Leave them and gather elsewhere', text: `You walk round it, not through, and find ordinary things under ordinary trees. Nothing has ever tasted so plainly of itself.`, fx: [loot('forage_autumn', 1), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.hribi', trig: 'forage', cat: 'quiet', beats: ['comfort', 'discovery'], w: 7, cd: 3,
    when: [season('autumn')],
    text: `Under the beeches, pushing up the leaf litter like small brown loaves: hribi. Fat-stemmed, firm, smelling of bread dough and rain. A slug has found only one of them.`,
    choices: [
      { label: 'Cut them carefully and leave the small ones', needs: [hasTag('blade')], hint: 'A blade would leave the roots to fruit again.', text: `You cut each at the base and leave the buttons to grow. Someone taught you that. You cannot think who.`, fx: [give('mushroom', 3), st('mind', 4)] },
      { label: 'Pull up every one', text: `A whole hatful, earth still on the stems. There will be none here next week, but next week can see to itself.`, fx: [give('mushroom', 5), st('mind', 1)] },
    ],
  },
  {
    id: 'forage.chanterelles', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 5, cd: 4,
    when: [season('autumn')],
    text: `A seam of yellow in the moss under the spruces. Chanterelles, dozens, frilled like little trumpets. They smell of apricots, which nothing in this forest has any right to do.`,
    choices: [
      { label: 'Gather them', text: `You follow the seam uphill on your knees, moss soaking your trousers, quite happy. They squeak faintly in the bag.`, fx: [give('chanterelle', 4), give('moss'), st('mind', 4)] },
      { label: 'Leave it', text: `You have enough to carry. You mark the place by a split stump and leave the gold in the ground.`, fx: [st('mind', 1)] },
    ],
  },
  {
    id: 'forage.bilberries', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 7, cd: 3,
    when: [season('autumn')],
    text: `A slope of blueberry bushes gone red at the leaf, still hung with late fruit. The berries are small, dusty-blue, and sweeter for the cold nights.`,
    choices: [
      { label: 'Pick into the bag', text: `A slow hour of small work. Your fingers go purple to the second knuckle. A blackbird works the far end of the slope and you leave it that end.`, fx: [give('berries', 4), st('mind', 3)] },
      { label: 'Eat as you pick', text: `One for the bag, two for you. Your tongue goes blue. For a little while you are simply an animal eating fruit on a hillside, and it is enough.`, fx: [give('berries', 2), st('food', 8), st('water', 4), st('mind', 6)] },
    ],
  },
  {
    id: 'forage.hazel', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 7, cd: 3,
    when: [season('autumn', 'firstsnow')],
    text: `A hazel thicket, the stems straight as fishing rods. Nuts lie in the leaves beneath, brown and ripe, slipping from their frilled cups at a touch.`,
    choices: [
      { label: 'Gather nuts', text: `You shake a stem and they patter down around you like slow hail. Half are hollow. The other half fill a pocket.`, fx: [give('hazelnuts', 3), st('mind', 3)] },
      { label: 'Cut straight rods as well', needs: [hasTag('blade')], hint: 'Hazel cuts clean, with a blade.', time: 15, text: `Good straight hazel, for pegs and handles and whatever else the winter asks for. And the nuts besides.`, fx: [give('hazelnuts', 2), give('branches', 2), wearTool('blade', 1), st('mind', 3)] },
    ],
  },
  {
    id: 'forage.rosehips_frost', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 6, cd: 3,
    when: [season('autumn', 'firstsnow'), wx('frost', 'clear', 'overcast', 'mild', 'still')],
    text: `A dog-rose has thrown its long canes over a fallen fence. The leaves are gone and the hips remain, hundreds, scarlet, each with a spot of frost-melt shining on it.`,
    choices: [
      { label: 'Pick the hips', text: `The frost has softened them and sweetened them. The thorns take a small toll on the back of each hand, as is only fair.`, fx: [give('rosehip', 5), st('mind', 3)] },
      { label: 'Leave it', text: `The fieldfares will have them by the week's end. You watch one land, eye you, and swallow a hip whole.`, fx: [st('mind', 2)] },
    ],
  },
  {
    id: 'forage.stream_greens', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 6, cd: 3,
    when: [season('autumn')], kind: 'water',
    text: `By the stream the ground is black and soft. Nettles stand in a bank, still green at the tips, and under the alders the last flat leaves of wild garlic give themselves away by smell.`,
    choices: [
      { label: 'Pick both', text: `Nettle tops with your sleeve pulled down, garlic by the handful. Your pack will smell of leurdă for a week. There are worse things to smell of.`, fx: [give('nettle', 3), give('wild_garlic', 2), st('mind', 3)] },
      { label: 'Strip nettle stems for fibre instead', time: 15, text: `The old stems, tall and woody. You strip the leaves and bundle the stalks. Your palms hum with stings for an hour.`, fx: [give('fibre', 3), give('nettle', 1), st('mind', 1)] },
    ],
  },
  {
    id: 'forage.yarrow_plantain', trig: 'forage', cat: 'quiet', beats: ['comfort', 'discovery'], w: 5, cd: 4,
    when: [season('autumn')], kind: 'clearing',
    text: `At the edge of the clearing, where the grass was once mown: yarrow gone to grey seed-heads, and the ribbed leaves of plantain pressed flat to the ground.`,
    choices: [
      { label: 'Gather both', text: `You know these. Your hands know them before you do: this one for bleeding, this one chewed for a sting. Somebody showed you, in some other meadow.`, fx: [give('yarrow', 2), give('plantain', 2), st('mind', 3)] },
      { label: 'Leave it', text: `Not today. But it is a comfort to know where the medicine grows.`, fx: [st('mind', 1)] },
    ],
  },
  {
    id: 'forage.wild_apples', trig: 'forage', cat: 'human', beats: ['comfort', 'curiosity'], w: 5, cd: 4,
    when: [season('autumn', 'firstsnow')],
    text: `Four apple trees in a row, deep in the wood, grey with lichen and far gone wild. Somebody planted them in a line, once. There are foundations under the thorn bushes, if you look.`,
    choices: [
      { label: 'Fill the bag with windfalls', text: `Small, scabbed and sharp as vinegar. The wasps have finished with them. You eat one on the spot and your whole face has an opinion.`, fx: [give('apple', 4), st('mind', 3)] },
      { label: 'Climb for the good ones at the top', risk: 'uncertain', time: 15,
        outcomes: [
          { w: 75, mods: [LIT], text: `The old limbs hold. Up in the crown the apples have had the sun, and are nearly sweet. You sit in the fork a minute like a child.`, fx: [give('apple', 6), st('mind', 5)] },
          { w: 25, mods: [BLIND], text: `Rotten at the heart. The limb goes and you go with it, flat on your back in the thorn bushes with apples thudding down round you.`, fx: [give('apple', 3), st('health', -5), st('mind', -2)] },
        ] },
      { label: 'Look at the foundations', time: 10, text: `One room. A fireplace stone, split by frost, with a birch growing through it. Whoever lived here planted fruit for people they would not meet.`, fx: [give('apple', 2), give('stone'), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.bees_nest', trig: 'forage', cat: 'wild', beats: ['discovery', 'danger'], w: 3, cd: 10,
    when: [season('autumn', 'firstsnow')],
    text: `A hollow limb has come down in the night and split. Comb spills out of it, dark gold, and the air above is slow with bees too cold and too bewildered to fly well.`,
    choices: [
      {
        label: 'Take the comb', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 75, mods: [{ if: [hasTag('flame')], mul: 2 }, { if: [season('firstsnow')], mul: 1.5 }], text: `You move as if under water. They crawl over your sleeves and let you be. Honey to the wrists, and a cake of dark wax besides.`, fx: [give('honey'), give('beeswax'), st('mind', 5)] },
          { w: 25, text: `They are not as cold as they looked. You come away with the comb, and a neck and two hands that will be fat and hot till morning.`, fx: [give('honey'), give('beeswax'), st('health', -5), st('mind', -3)] },
        ],
      },
      { label: 'Take only the empty wax', time: 5, text: `The old pale comb at the edge, long since robbed out. The bees do not grudge it. You leave them their winter.`, fx: [give('beeswax'), st('mind', 3)] },
      { label: 'Leave them be', text: `They are having a bad enough day. You gather what the fallen limb shook loose and go round.`, fx: [loot('forest', 1), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.squirrel_cache', trig: 'forage', cat: 'quiet', beats: ['discovery', 'comfort'], w: 5, cd: 5,
    text: `Your hand goes into a hole under a root and comes out full of nuts. Hazel, beech, a few walnuts carried from God knows where. A squirrel's whole winter, laid in by the mouthful.`,
    choices: [
      { label: 'Take all of it', text: `From above, a furious chattering. It follows you tree to tree for a hundred metres, telling the forest exactly what you are.`, fx: [give('hazelnuts', 3), give('walnuts', 2), st('mind', -2)] },
      { label: 'Take half', text: `You count out a share and push the rest back in. The chattering overhead drops to a mutter. It is a hard bargain, but it is a bargain.`, fx: [give('hazelnuts', 2), give('walnuts', 1), st('mind', 3)] },
      { label: 'Put them back', text: `You close the hole with the same leaf that hid it. Then you go and find your own dinner, as everybody else out here has to.`, fx: [loot('forest', 1), st('mind', 4)] },
    ],
  },

  // -------------------------------------------------------------- all seasons
  {
    id: 'forage.willow', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 5, cd: 4,
    kind: 'water',
    text: `A crack willow leans over the water with its feet in the stream. Its young shoots are yellow as butter. The bark is the old women's cure for every ache.`,
    choices: [
      { label: 'Peel bark from the young shoots', needs: [hasTag('blade')], hint: 'Peeling bark wants a blade.', text: `Long strips, green outside and pink within, bitter on the tongue. The stream goes on under you, saying its one word.`, fx: [give('willow_bark', 3), wearTool('blade', 1), st('mind', 3)] },
      { label: 'Break off what twigs you can', text: `The twigs snap clean at the joint, which is how the tree means to travel. You take a bundle and chew one as you go. It is vile, and it helps.`, fx: [give('willow_bark', 1), give('twigs', 2), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.pine_resin', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 5, cd: 4,
    text: `A pine has been scored by something: a falling neighbour, or antlers. It has wept amber down the trunk and the amber has set in beads. The whole place smells like a church.`,
    choices: [
      { label: 'Scrape the resin off', text: `It comes away in brittle lumps that soften in the hand. Your fingers will stick to everything for the rest of the day.`, fx: [give('resin', 3), give('bark'), st('mind', 2)] },
      { label: 'Leave it', text: `The tree is mending itself. You take the fallen cones from round its foot and leave the wound to close.`, fx: [give('pinecone', 3), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.birch_bark', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 6, cd: 3,
    text: `A stand of birches, white as candles among the dark firs. The outer bark is peeling of its own accord in curls as thin as paper.`,
    choices: [
      { label: 'Take the loose curls', text: `You take only what the trees are already letting go. Each strip comes away with a small dry sigh. It will light in rain.`, fx: [give('birch_bark', 4), st('mind', 3)] },
      { label: 'Gather fallen twigs beneath as well', time: 10, text: `Bark and a bundle of fine twigs, purple-brown and bendy. Between them you could start a fire in a river.`, fx: [give('birch_bark', 3), give('twigs', 3), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.dead_birch', trig: 'forage', cat: 'quiet', beats: ['relief', 'comfort'], w: 6, cd: 4,
    text: `A dead birch still standing, its top gone, the bark holding it together like a sleeve. You knock on it. It sounds hollow, and dry.`,
    choices: [
      { label: 'Push it over and break it up', time: 15, text: `It goes over with a crack at one shove and breaks into lengths where it lands. The wood inside is pale and light as cork.`, fx: [give('branches', 3), give('birch_bark', 2), give('rotten_wood'), st('mind', 2)] },
      { label: 'Chop the sound part into logs', needs: [hasTag('chop')], hint: 'The lower trunk is still sound, if you had something to chop with.', time: 30, text: `The lower trunk is solid. You take it in three lengths, white chips flying, and are warm for the first time today.`, fx: [give('birch_log', 3), give('birch_bark', 2), wearTool('chop'), st('warmth', 5), st('rest', -5), st('mind', 3)] },
    ],
  },
  {
    id: 'forage.fox', trig: 'forage', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 5, cd: 5,
    text: `You have been gathering for some time before you notice the fox. It sits on a stump thirty paces off with its tail round its feet, watching you work, like a foreman.`,
    choices: [
      { label: 'Carry on, and let it watch', text: `You work. It watches. When your bag is full it yawns, shows you every tooth it has, and steps down off the stump. An inspection, passed.`, fx: [loot('forest'), st('mind', 6), tense(-4)] },
      { label: 'Talk to it', text: `You tell it about the weather and the price of matches. It tilts its head at the sound. It has been a long while since you heard yourself talk kindly.`, fx: [loot('forest', 1), st('mind', 8), tense(-4)] },
    ],
  },
  {
    id: 'forage.antler', trig: 'forage', cat: 'quiet', beats: ['discovery'], w: 3, cd: 12,
    text: [
      { if: [flag('photo_stag')], t: `A shed antler in the ferns. Brown. You look at the colour for some time before you pick it up. Brown, ordinary, six points, gnawed at the base by mice.` },
      { t: `A shed antler lies in the ferns as if set down a moment ago. Six points, brown and heavy, polished at the tips, gnawed a little at the base by mice.` },
    ],
    choices: [
      { label: 'Take it', text: `It is heavier than it looks and fits the hand like a tool. Somewhere a stag is walking about lighter on one side.`, fx: [give('antler'), st('mind', 3)] },
      { label: 'Look for the other one', time: 20, text: `They are rarely dropped together. You quarter the ferns and come back with the one you first saw, a bone, and your pockets full of other things.`, fx: [give('antler'), give('bone'), loot('forest', 1), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.plucking_post', trig: 'forage', cat: 'wild', beats: ['curiosity', 'unease'], w: 4, cd: 6,
    text: `A stump ringed with feathers. Jay, mostly: blue-barred, black, a drift of grey down. A hawk's plucking post. Among the rest lies one long feather that is white from root to tip.`,
    choices: [
      { label: 'Gather the feathers', text: `Good for fletching, for stuffing, for a hat. The white one you turn over twice. No bird you know of in this forest wears that.`, fx: [give('feather', 4), st('mind', 1)] },
      { label: 'Leave it', text: `Someone's dining table. You gather your wood elsewhere and feel a sharp yellow eye on your back the whole time.`, fx: [loot('forest', 1), tense(2)] },
    ],
  },
  {
    id: 'forage.clay_bank', trig: 'forage', cat: 'quiet', beats: ['discovery', 'comfort'], w: 4, cd: 6,
    when: [not(season('winter'))], kind: 'water',
    text: `The stream has cut under its bank and laid bare a seam of blue-grey clay, smooth as soap. There are badger prints pressed in it, each claw as sharp as the day it was made.`,
    choices: [
      { label: 'Dig out clay', time: 15, text: `It comes out in cold wet handfuls and sucks at your fingers. You roll it into loaves. You leave the badger's prints where they are.`, fx: [give('clay', 3), st('warmth', -3), st('mind', 2)] },
      { label: 'Dig deep, with a tool', needs: [hasTag('dig')], hint: 'With something to dig with you could reach the clean clay.', time: 25, text: `Below the leaf mould the clay is clean and dense, the kind a potter would want. You turn up worms too, and a river cobble.`, fx: [give('clay', 5), give('worm', 2), give('stone'), wearTool('dig', 2), st('warmth', -3), st('mind', 3)] },
    ],
  },
  {
    id: 'forage.deer_carcass', trig: 'forage', cat: 'wild', beats: ['unease', 'discovery'], w: 3, cd: 9,
    onEnter: [tense(4)],
    text: `A roe deer, lying where it was pulled down. The wolves have opened it and eaten what they like best, and gone. The back legs are untouched. Ravens lift off and settle in the firs to wait.`,
    choices: [
      {
        label: 'Cut what is left', needs: [hasTag('blade')], hint: 'Fingers will not butcher a deer.', risk: 'uncertain', time: 30,
        outcomes: [
          { w: 70, mods: [LIT], text: `Cold work, quickly done. Meat, a square of hide, a clean leg bone. The ravens discuss you in low voices and are back on it before you reach the trees.`, fx: [give('raw_meat', 3), give('hide'), give('bone', 2), give('sinew'), wearTool('blade'), st('mind', -1)] },
          { w: 30, mods: [BLIND], text: `Halfway through, the ravens all go silent together. You look up. Nothing. You take what you have cut and go, and the back of your neck stays cold until your door is shut.`, fx: [give('raw_meat', 2), give('bone'), wearTool('blade'), st('mind', -5), tense(8), cue('eyes')] },
        ],
      },
      { label: 'Take the loose bones only', time: 5, text: `A few bones dragged clear and cleaned by the birds. You do not stay. A kill belongs to whoever made it, and they have not gone far.`, fx: [give('bone', 2), tense(2)] },
      { label: 'Leave it', text: `You go round, upwind, and gather wood further off. The ravens come down again behind you like a curtain closing.`, fx: [loot('forest', 1)] },
    ],
  },
  {
    id: 'forage.hollow_tin', trig: 'forage', cat: 'human', beats: ['discovery', 'curiosity'], w: 3, cd: 5,
    when: [noflag('forage_tin_taken')],
    text: `A hollow in an old lime, at about the height of a child's reach. Inside, wedged behind a plug of moss, a tobacco tin tied round with string. The knot is a bow.`,
    choices: [
      { label: 'Open it', once: true, text: `Somebody's treasure, saved for and hidden well. A child's, you would say, but for what is in it. You take the things. You leave the tin and tie the bow again.`, fx: [loot('trade'), give('old_coin', 2), set('forage_tin_taken'), note('forage_tin'), st('mind', -2)] },
      { label: 'Put it back behind the moss', text: `A secret that has kept this long can keep. You gather your kindling and do not look at the lime again, in case someone is watching to see whether you tell.`, fx: [loot('forest', 1), st('mind', 3)] },
    ],
  },
  {
    id: 'forage.strange_tracks', trig: 'forage', cat: 'wild', beats: ['unease', 'curiosity'], w: 3, cd: 9,
    onEnter: [note('forage_tracks')],
    text: [
      { if: [lowMind()], t: `Tracks cross your gathering ground. You crouch over them a long time. Not deer. Not boar. Not anything. Each print is a hand's length across and you cannot tell which end is the front.` },
      { t: `Tracks cross your gathering ground. Not deer, not boar, not a man. Round, deep, a hand's length across, set down in a single line like stitches. The stride is far too long.` },
    ],
    choices: [
      { label: 'Follow them a little way', time: 15, text: `They run straight for sixty paces, through a thicket rather than round it, and stop at the foot of a big fir. You do not look up the fir. You gather what is to hand and go.`, fx: [loot('forest', 1), st('mind', -4), tense(6)] },
      { label: 'Measure one against your hand and get on', text: `You note the size, the depth, the spacing. Facts. Then you gather wood with your back to a trunk, and the facts stand behind you while you work.`, fx: [loot('forest'), st('mind', -2), tense(3)] },
      { label: 'Gather somewhere else', text: `Other side of the cabin. Thinner pickings, and nothing written on the ground.`, fx: [loot('forest', 1), st('mind', 1)] },
    ],
  },
  {
    id: 'forage.quiet_patch', trig: 'forage', cat: 'wild', beats: ['unease'], w: 3, cd: 8,
    onEnter: [snd('silence')],
    text: `Good ground: fallen wood everywhere, dry and unpicked. It takes you a minute to see why nobody has been at it. Not you; the birds. There is not one in this part of the wood.`,
    choices: [
      { label: 'Gather quickly and quietly', text: `You fill your arms without snapping a stick. It seems important. At the edge of the quiet a wren scolds you, and you could kiss it.`, fx: [loot('forest', 3), st('mind', -3), tense(5)] },
      { label: 'Leave it', text: `There is other wood. You back out the way you came, and the first bird you hear is a crow, and it is beautiful.`, fx: [loot('forest', 1), st('mind', 1), tense(-2)] },
    ],
  },

  // ----------------------------------------------------------------- winter
  {
    id: 'forage.snow_rosehips', trig: 'forage', cat: 'quiet', beats: ['comfort', 'relief'], w: 7, cd: 3,
    when: [season('firstsnow', 'winter')],
    text: `The dog-rose is a white mound now. But where a cane sticks out of the drift there is a red bead on it, and where there is one there are more underneath.`,
    choices: [
      { label: 'Dig under the snow for them', time: 10, text: `You burrow to the elbow and pick by feel. Wrinkled, frozen, sweet as jam. Your fingers stop reporting to you after the first dozen.`, fx: [give('rosehip', 4), st('warmth', -5), st('mind', 3)] },
      { label: 'Take only what shows', text: `A scant handful from the canes above the snow. Red on white. It is the only colour for a kilometre, and you carry it home.`, fx: [give('rosehip', 2), st('mind', 3)] },
    ],
  },
  {
    id: 'forage.pine_needles', trig: 'forage', cat: 'quiet', beats: ['comfort'], w: 7, cd: 3,
    when: [season('firstsnow', 'winter')],
    text: `Nothing to pick but the trees themselves. A young pine holds its needles out, green, in bundles of two, the one thing in the wood that has not given up for the year.`,
    choices: [
      { label: 'Strip needles for tea, and resin where it weeps', text: `A pocketful of green, and beads of resin thumbed off the bark. Crushed, the needles smell sharp and clean, like a cupboard somebody loved.`, fx: [give('resin', 2), give('rosehip', 1), give('pinecone', 2), st('mind', 3)] },
      { label: 'Shake the snow off and look underneath', time: 10, text: `Under the skirts of the tree the ground is bare and dry. Cones, twigs, a drift of brown needles. A wren's winter roost, by the droppings.`, fx: [loot('forage_winter'), give('twigs', 2), st('mind', 2)] },
    ],
  },
  {
    id: 'forage.frozen_spring', trig: 'forage', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 5, cd: 5,
    when: [any(season('winter'), wx('frost'))], kind: 'water',
    text: `The little spring above the cabin has frozen as it fell. A beard of ice a metre long hangs off the rock, blue inside, and behind it you can hear the water still running, very small.`,
    choices: [
      { label: 'Break off ice to melt', time: 5, text: `It snaps off clean and rings on the stones like glass. Old water, come up from somewhere warm. You fill the bag and lick your cold fingers.`, fx: [give('dirty_water', 2), st('mind', 3), st('warmth', -2)] },
      { label: 'Gather along the bank instead', text: `Willow shoots stand out of the snow by the frozen trickle, and the moss on the rock is green under its glaze. You take a little of each.`, fx: [loot('forage_winter'), give('moss'), st('mind', 2)] },
      { label: 'Put your ear to the ice', text: `Water, ticking along under the cold. Nothing else. You had half expected something else, and you are a little ashamed of how glad you are.`, fx: [loot('forage_winter'), st('mind', 4), tense(-3), snd('drip')] },
    ],
  },
  {
    id: 'forage.winter_larder', trig: 'forage', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 5, cd: 5,
    when: [season('firstsnow', 'winter')],
    text: `The snow has kept a diary. Mouse stitches between two grass clumps. A hare's long gallop. The fan of a wing where an owl came down, and no mouse stitches leading away.`,
    choices: [
      { label: 'Follow the hare to where it feeds', time: 15, text: `It leads to a bank of thorn bushes scraped clear of snow. The hare has left you the hips and the hazel. You leave the hare its bark.`, fx: [loot('forage_winter', 2), st('mind', 4)] },
      { label: 'Gather under the firs, where the ground is bare', text: `Cones, needles, a few dry sticks. You read the snow as you go, the way you might read a newspaper, glad of any news that is only this.`, fx: [loot('forage_winter'), give('twigs', 2), st('mind', 3)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'forage_pale_ring', tab: 'question', title: 'The pale ring', text: 'White mushrooms grow in a ring near the cabin. Nothing grows inside it, and no leaf lies there. The birds sound further off from within.' },
  { id: 'forage_tracks', tab: 'question', title: 'Tracks I cannot name', text: 'Round prints a hand across, in a single line, with a stride no animal here should have. They ended at the foot of a fir.' },
  { id: 'forage_tin', tab: 'object', title: 'The tin in the lime tree', text: 'Someone hid a tobacco tin in a hollow lime at a child\'s height and tied it with a bow. I took what was in it.' },
];
