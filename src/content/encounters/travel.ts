// Things met on the way: a leg of a journey between the cabin and somewhere else.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  afterDark, any, cue, dark, daylight, die, fire, flag, give, has, hasTag, hurt, inc, loot, lowMind,
  noflag, note, phase, season, set, snd, st, take, takeTag, tense, time, v, wearTool, wx,
} from '../../engine/dsl';

/** Good outcomes are likelier with a carried light; bad ones likelier in the dark. */
const LIT = { if: [hasTag('light')], mul: 2 };
const BLIND = { if: [dark()], mul: 2 };
const STAFF = { if: [hasTag('staff')], mul: 1.5 };

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ set pieces
  {
    id: 'travel.suitcase_tree', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 3, cd: 5,
    when: [noflag('travel_suitcase_done')], route: ['forest', 'deep', 'road'], kind: 'forest',
    text: `A brown suitcase hangs from a beech branch, six metres up, on a cord tied off around the trunk. The knot has swollen hard as bone. Nothing else here says anyone ever passed.`,
    choices: [
      {
        label: 'Cut the cord', needs: [hasTag('blade')], hint: 'The knot will not give to fingers. It wants a blade.', time: 5,
        text: `The cord parts. The suitcase comes down through the twigs and lands flat on the leaves, quite gently, as though set down.`,
        fx: [wearTool('blade', 1)], goto: 'travel.suitcase_open',
      },
      {
        label: 'Climb for it', risk: 'uncertain', time: 20,
        outcomes: [
          { w: 75, mods: [LIT], text: `The bark is smooth and cold. You reach the branch, work the handle free and let the case drop. It does not burst.`, fx: [st('rest', -4)], goto: 'travel.suitcase_open' },
          { w: 25, mods: [BLIND], text: `A branch you trusted comes away in your hand. You land on one foot, wrongly. The suitcase lands beside you a moment later.`, fx: [hurt('sprain'), st('health', -5)], goto: 'travel.suitcase_open' },
        ],
      },
      { label: 'Leave it hanging', text: `You walk on. When you look back it is turning slightly on its cord, though there is no wind to turn it.`, fx: [tense(3)] },
    ],
    sub: [
      {
        id: 'travel.suitcase_open',
        text: `The clasps open at a touch. Shirts, wool socks, a wool coat, all folded with care. You hold the coat against your shoulders. It is your size. Everything in the case is your size.`,
        onEnter: [note('travel_suitcase')],
        choices: [
          {
            label: 'Put the coat on', once: true,
            text: `It settles on you like something returned. There is a name-tape in the collar and a railway ticket in the pocket, second class, single.`,
            fx: [give('named_coat'), give('passenger_ticket'), loot('luggage'), set('travel_suitcase_done'), st('mind', -3), st('warmth', 6)],
          },
          {
            label: 'Fold it into your pack without trying it', once: true,
            text: `You do not want to know how well it fits. Something stiff in the pocket: a railway ticket. You take the rest of what is useful and shut the lid.`,
            fx: [give('named_coat'), give('passenger_ticket'), loot('luggage'), set('travel_suitcase_done')],
          },
        ],
      },
    ],
  },
  {
    id: 'travel.warm_campfire', trig: 'travel', cat: 'human', beats: ['curiosity', 'suspense'], w: 4, cd: 9,
    kind: 'clearing',
    text: `A camp in a hollow. A ring of stones, embers still orange under the ash, a tin mug on its side. One blanket laid out. Nobody.`,
    choices: [
      {
        label: 'Search the camp', time: 15,
        outcomes: [
          { w: 50, text: `A heel of bread in a cloth, a few matches in a twist of paper. The mug is warm. You hold your hands over the embers before you go.`, fx: [give('bread'), give('matches', 3), st('warmth', 6)] },
          { w: 35, text: `Little worth carrying. You warm your hands. The blanket has been slept on by someone small.`, fx: [loot('junk', 1), st('warmth', 6)] },
          { w: 15, text: `Under the blanket, pressed into the earth, the shape of a sleeping body. The shape is still warm. You take your hand away.`, fx: [st('warmth', 3), st('mind', -4), tense(6)] },
        ],
      },
      {
        label: 'Wait, hidden, to see who comes back', time: 40,
        outcomes: [
          { w: 45, text: `Nobody comes. The embers go grey one by one. You are cold and none the wiser.`, fx: [st('warmth', -6)] },
          { w: 30, text: `As the last ember fails, grey moths come down out of the firs and settle on the stones. Each wing has one red spot. Nobody comes.`, fx: [cue('moths'), st('warmth', -6), st('mind', 2)] },
          { w: 25, mods: [BLIND], text: `Someone comes and sits by the fire with their back to you. They do not feed it. They do not turn. You leave on your hands and knees.`, fx: [cue('figure'), st('warmth', -6), st('mind', -5), tense(10)] },
        ],
      },
      {
        label: 'Call out', if: [daylight()],
        text: `"Is anyone there?" Your voice goes a little way into the trees and stops. A jay answers, rudely. That is all.`,
        fx: [st('mind', -1)],
      },
      {
        label: 'Call out', if: [afterDark()], risk: 'uncertain',
        text: `"Is anyone there?" Then, without meaning to, you call a name. It leaves your mouth whole, a name you did not know you had. The forest takes it in. The embers dim.`,
        fx: [set('named_outdoors'), tense(12), st('mind', -4), snd('silence')],
      },
      { label: 'Go on quietly', text: `You leave the camp as you found it. Whoever it belongs to is owed that much.` },
    ],
  },
  {
    id: 'travel.mossback', trig: 'travel', cat: 'wild', beats: ['unease', 'suspense'], w: 2, cd: 12,
    route: ['deep', 'forest'], kind: 'deepforest',
    text: [
      { if: [flag('travel_saw_mossback')], t: `A boulder across the path, coated with moss. You know this path. You know what you saw the last time a stone lay where no stone had been.` },
      { t: `A boulder sits square across the path, high as your chest, coated with moss. You walked this way before. There was no boulder. The ferns beneath it are still green, pressed flat.` },
    ],
    choices: [
      {
        label: 'Raise the blue lantern', if: [hasTag('bluelight')],
        text: `In the blue light the moss lifts and settles. Lifts and settles. Very slowly, the length of a long breath. Something under the moss is asleep.`,
        fx: [set('travel_saw_mossback'), note('travel_mossback'), snd('breath'), tense(8)], goto: 'travel.mossback_seen',
      },
      { label: 'Go round through the thicket', time: 35, text: `Thorn bushes and hazel, a wide slow circle. When you rejoin the path you do not look back along it.`, fx: [st('rest', -4)] },
      {
        label: 'Climb over it', risk: 'desperate', time: 5,
        outcomes: [
          { w: 35, mods: [LIT], text: `The moss is deep and oddly warm under your palms. You are over in three movements. Behind you, something settles with a sound like a sigh in a cellar.`, fx: [st('mind', -3), tense(6)] },
          { w: 40, mods: [BLIND], text: `It shifts under you. Not a rock shifting: a shoulder. You are thrown clear and land badly, and lie very still until the ground stops moving.`, fx: [hurt('sprain'), st('health', -8), st('mind', -8), set('travel_saw_mossback'), note('travel_mossback'), cue('shake'), tense(14)] },
          { w: 20, mods: [BLIND], text: `It rolls. You are flung against a trunk and the world goes white, then slowly returns. The path is clear. Whatever lay there has gone into the trees without breaking a twig.`, fx: [hurt('concussion'), st('health', -14), st('mind', -8), set('travel_saw_mossback'), note('travel_mossback'), cue('shake'), tense(14)] },
          { w: 5, mods: [BLIND], text: `It rolls, slowly, the way a sleeping person turns over. You are on the wrong side of it.`, fx: [cue('shake'), die('Crushed beneath the stone that lay across the path.')] },
        ],
      },
      {
        label: 'Wait and watch it', time: 45,
        outcomes: [
          { w: 60, text: `You sit on a root and watch a stone for most of an hour. It is a stone. When you stand, your legs are stiff and the path is no clearer.`, fx: [st('warmth', -5)] },
          { w: 40, text: `You look away to ease your neck. When you look back the path is empty and the ferns are slowly standing up again.`, fx: [st('warmth', -5), st('mind', -4), set('travel_saw_mossback'), note('travel_mossback'), tense(8)] },
        ],
      },
    ],
    sub: [
      {
        id: 'travel.mossback_seen',
        text: `It breathes. You stand in the path with the lantern raised, and it breathes.`,
        choices: [
          { label: 'Go round, softly, a long way round', time: 45, text: `You give it more room than you have ever given anything. Not one twig breaks under you. You make sure of that.`, fx: [st('rest', -4)] },
          { label: 'Turn the lantern down and wait', time: 60, text: `In the ordinary dark it is a boulder again. After an hour it is not there at all. You did not hear it go.`, fx: [st('warmth', -6), st('mind', -3)] },
        ],
      },
    ],
  },
  {
    id: 'travel.flooded_crossing', trig: 'travel', cat: 'wild', beats: ['danger', 'suspense'], w: 6, cd: 5,
    route: ['water'], kind: 'water', when: [wx('rain', 'downpour', 'storm', 'drizzle')],
    text: `The stream has come up over the stepping stones. Brown water, fast, carrying leaves and a fence post. The far bank is twelve metres away and looks further.`,
    choices: [
      {
        label: 'Wade across', risk: 'risky', time: 10,
        outcomes: [
          { w: 55, mods: [LIT, STAFF], text: `Thigh deep and so cold it feels like a grip. You lean into it, feel for each stone, and come out the other side shaking.`, fx: [st('warmth', -10)] },
          { w: 30, mods: [BLIND], text: `The bed drops away. You go under once, come up against a root and haul yourself out. Everything you wear is water.`, fx: [st('warmth', -20), st('health', -4), hurt('chill')] },
          { w: 15, mods: [BLIND], text: `A stone turns under your boot. Your ankle goes with it. You reach the far bank on three limbs.`, fx: [st('warmth', -14), hurt('sprain')] },
        ],
      },
      {
        label: 'Lay boards across the narrows', needs: [hasTag('plank', 2)], hint: 'Two good boards would span the narrow place.', time: 20,
        text: `Two boards from rock to rock, wedged with stones. They bow under you and hold. You leave them for the way back, or for whoever comes next.`,
        fx: [takeTag('plank', 2), st('mind', 2)],
      },
      {
        label: 'Drag fallen wood into a crossing', time: 60,
        text: `An hour of hauling wet branches. The thing you build is ugly and shifts when stepped on, but you cross it dry to the knee.`,
        fx: [st('rest', -8), st('warmth', -3)],
      },
      { label: 'Go the long way, up to the ford', time: 50, text: `Upstream, where the water spreads thin over gravel. It costs you the best part of an hour and wet boots.`, fx: [st('rest', -4), st('warmth', -3)] },
    ],
  },
  {
    id: 'travel.tall_quiet', trig: 'travel', cat: 'wild', beats: ['unease', 'suspense'], w: 3, cd: 8,
    when: [wx('still')], kind: 'deepforest',
    onEnter: [cue('figure'), snd('silence'), tense(6)],
    text: [
      { if: [lowMind()], t: `No wind. No birds. Between two trunks ahead, a figure, too tall, not moving. It has been there every time you looked. You have only just let yourself see it.` },
      { t: `No wind. No birds. Between two trunks ahead stands a figure, narrow and too tall. It does not shift its weight. It does not breathe out. It is simply there.` },
    ],
    choices: [
      {
        label: 'Hide and wait', time: 30,
        outcomes: [
          { w: 55, text: `You crouch in the ferns and count to a thousand. When you raise your head there are two trunks, and the space between them.`, fx: [st('mind', -3), set('travel_saw_tall'), note('travel_tall_quiet')] },
          { w: 45, mods: [BLIND], text: `You look again. It stands between two nearer trunks. You did not see it move. You did not hear it move. A leaf falls, somewhere, at last.`, fx: [st('mind', -8), tense(10), set('travel_saw_tall'), note('travel_tall_quiet')] },
        ],
      },
      { label: 'Go round, keeping it in sight', time: 40, text: `A long arc through the trees, never turning your back. From every angle it is seen exactly from the front.`, fx: [st('mind', -5), set('travel_saw_tall'), note('travel_tall_quiet')] },
      {
        label: 'Walk on without looking', risk: 'uncertain',
        outcomes: [
          { w: 70, mods: [LIT], text: `Eyes on your boots. Forty steps. Fifty. A coldness passes on your left, like an open cellar door. Then a blackbird starts up and the air moves again.`, fx: [st('mind', -3), tense(-4), set('travel_saw_tall'), note('travel_tall_quiet')] },
          { w: 30, mods: [BLIND], text: `Eyes on your boots. The path takes you between two trunks. Only afterwards do you understand which two. Your hands will not stop shaking.`, fx: [st('mind', -10), st('warmth', -6), tense(10), set('travel_saw_tall'), note('travel_tall_quiet')] },
        ],
      },
    ],
  },

  // ------------------------------------------------------- traces of people
  {
    id: 'travel.belongings_trail', trig: 'travel', cat: 'human', beats: ['unease', 'curiosity'], w: 4, cd: 14,
    text: `A glove on the path. Further on, a scarf. A shoe with its laces tied. The other shoe. A wristwatch laid on a flat stone. Then leaf litter, unmarked, in every direction.`,
    choices: [
      { label: 'Gather up what is useful', time: 10, text: `You pick them up in the order they were put down. It feels like undressing someone. The watch has stopped.`, fx: [give('gloves'), give('headscarf'), give('cloth'), st('mind', -3)] },
      {
        label: 'Look for where the trail goes on', time: 25,
        outcomes: [
          { w: 70, text: `You quarter the ground in widening circles. No print, no broken stem. Whoever it was stopped being someone who leaves marks.`, fx: [st('mind', -3), tense(4)] },
          { w: 30, text: `Thirty paces off the path, a coat hung neatly on a branch, buttoned to the neck. Nothing in it. You take what was in the pockets.`, fx: [loot('trade', 1), st('mind', -4), tense(5)] },
        ],
      },
      { label: 'Leave them as they were laid', text: `You step over each thing in turn. They were set down carefully. It seems right that they stay.`, fx: [st('mind', 2)] },
    ],
  },
  {
    id: 'travel.lit_cart', trig: 'travel', cat: 'human', beats: ['curiosity', 'unease'], w: 4, cd: 15,
    route: ['road', 'village'],
    text: [
      { if: [afterDark()], t: `A light on the road ahead. A hay cart in the ruts, shafts on the ground, no horse. The lantern on its hook is burning. The glass is clean.` },
      { t: `A hay cart stands in the ruts, shafts on the ground, no horse. The lantern on its hook is lit, a pale flame in daylight. The glass is clean and the oil is full.` },
    ],
    onEnter: [cue('lightfar')],
    choices: [
      { label: 'Search the cart', time: 15, text: `Hay gone black at the bottom. Under the seat, a few things wrapped in sacking, put by for a journey that stopped here.`, fx: [loot('farm', 1), loot('junk', 1)] },
      { label: 'Pour off the oil', time: 5, text: `You tip the reservoir into your flask. The flame shrinks, holds a moment on the wet wick, and goes out. The road is suddenly much longer.`, fx: [give('lamp_oil'), st('mind', -3), tense(5)] },
      { label: 'Leave it burning', text: `Somebody lit it for somebody. You walk on, and for a long time there is a small light behind you on the road.`, fx: [st('mind', 4), tense(-3)] },
    ],
  },
  {
    id: 'travel.notched_tree', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 5, cd: 4,
    when: [v('travel_notches', '<', 6)],
    text: [
      { if: [v('travel_notches', '>=', 2)], t: `Another one. A fir this time, cut at eye height: nine notches in a ring, sap long dried. One of the nine is cut deeper than the rest.` },
      { t: `An old beech by the path has been cut at eye height. Nine notches in a ring, each a thumb long, healed over grey. Someone took care to space them evenly.` },
    ],
    onEnter: [inc('travel_notches'), note('travel_nine_notches')],
    choices: [
      {
        label: 'Put your hand to it',
        text: [
          { if: [flag('know_hearth_houses')], t: `Nine. You think of nine houses and nine fires. The deep notch points downhill, the way a finger points.` },
          { t: `The cuts are smooth, old, deliberate. Your fingers find the ninth without your eyes. It is deeper than the others and points downhill.` },
        ],
        fx: [st('mind', 1)],
      },
      { label: 'Look for others nearby', time: 20, text: `None in sight. But the path here is worn deeper than a path this small should be, as if it had been walked every evening for a very long time.`, fx: [st('mind', -1)] },
      { label: 'Walk on', text: `A mark on a tree. Foresters mark trees. You tell yourself so for some way down the path.` },
    ],
  },
  {
    id: 'travel.bird_exodus', trig: 'travel', cat: 'wild', beats: ['unease', 'suspense'], w: 4, cd: 10,
    when: [daylight()], onEnter: [snd('birds'), tense(5)],
    text: `The whole forest lifts. Thrushes, jays, crows, finches, thousands together, pouring over your head towards the open valley. The noise is enormous. Then they are gone and there is no noise at all.`,
    choices: [
      { label: 'Stand and listen', time: 10, text: `Nothing. Not a wingbeat left behind. You can hear your own collar against your neck. After some minutes a single wren begins again, cautiously.`, fx: [st('mind', -3), snd('silence')] },
      { label: 'Look back the way they came from', text: `Trees. Only trees, close and patient. But every bird in the forest agreed about something, and you are walking with your back to it.`, fx: [st('mind', -4), tense(6)] },
      { label: 'Go the way the birds went, quickly', time: 5, text: `You walk fast and do not run. Running would be admitting something.`, fx: [st('rest', -3), tense(2)] },
    ],
  },
  {
    id: 'travel.music', trig: 'travel', cat: 'wild', beats: ['curiosity', 'unease'], w: 3, cd: 12,
    onEnter: [snd('whistle')],
    text: `A flute. A shepherd's fluier, playing a slow doina, quite close. It is coming from the rock slope above you, where there is no grass, no fold, and no way up.`,
    choices: [
      {
        label: 'Follow it', time: 30,
        outcomes: [
          { w: 55, text: `Each time you think you have it, it is further up. At the foot of the rock slope it stops in the middle of a phrase. The last note does not echo.`, fx: [st('mind', -3), tense(4), note('travel_music')] },
          { w: 45, if: [noflag('travel_flute_found')], text: `On a flat stone at the foot of the rock slope lies a fluier of elder wood. Nobody near. The mouthpiece is still warm.`, fx: [give('shepherd_flute'), set('travel_flute_found'), st('mind', -2), tense(5), note('travel_music')] },
        ],
      },
      { label: 'Stand and listen', time: 10, text: `It is a good tune, and well played. Something your grandmother might have known. You catch yourself breathing in time with it.`, fx: [st('mind', 4), note('travel_music')] },
      { label: 'Hum the tune back', risk: 'uncertain', text: `Three notes in, the flute stops. It stays stopped, in the way a person stops who has turned their head to listen.`, fx: [st('mind', -4), tense(8), note('travel_music')] },
    ],
  },
  {
    id: 'travel.rucksack', trig: 'travel', cat: 'human', beats: ['discovery', 'curiosity'], w: 3, cd: 6,
    when: [noflag('travel_rucksack_done')],
    text: `A canvas rucksack propped against a milestone, buckled, dry on top though the ground is wet. It has the look of a thing put down for a moment.`,
    choices: [
      {
        label: 'Open it', once: true, time: 10,
        text: `Bread, still soft, beside a tin rusted through. A man's razor. A girl's hair ribbon. A summer shirt and winter mittens. An identity card with the photograph cut neatly out.`,
        fx: [give('id_card'), give('bread'), give('mittens'), give('cloth'), set('travel_rucksack_done'), note('travel_rucksack'), st('mind', -2)],
      },
      { label: 'Wait a while for its owner', time: 30, text: `You sit on the milestone. Nobody comes up the path or down it. The rucksack waits beside you like a dog.`, fx: [st('warmth', -4)] },
      { label: 'Leave it', text: `Someone may come back for it. You would want yours left alone.` },
    ],
  },
  {
    id: 'travel.own_prints', trig: 'travel', cat: 'human', beats: ['unease', 'curiosity'], w: 3, cd: 14,
    when: [wx('rain', 'drizzle', 'mist', 'overcast', 'snow', 'frost', 'mild', 'clear')],
    text: `Boot prints in the soft ground, fresh, edges still sharp. They come towards you and pass you by. You set your foot in one. It fits to the nail.`,
    onEnter: [note('travel_own_prints'), set('travel_own_prints')],
    choices: [
      { label: 'Compare the sole', text: `The same worn heel. The same split at the welt, on the same side. You have not walked this stretch today. You are nearly certain.`, fx: [st('mind', -5), tense(5)] },
      {
        label: 'Follow them back the way they go', time: 30,
        outcomes: [
          { w: 60, text: `They keep to the path for a quarter of an hour, steady, unhurried. Then one print, and no next print. Clean ground beyond.`, fx: [st('mind', -5), tense(6)] },
          { w: 40, text: `They lead to a fallen trunk where someone sat. The moss is pressed. Beside it, a little heap of hazelnut shells, cracked the way you crack them.`, fx: [st('mind', -4), give('hazelnuts'), tense(4)] },
        ],
      },
      { label: 'Walk on, the other way', text: `You go on. Your prints run out behind you, and the others run out ahead, and for a while the path holds both.`, fx: [st('mind', -2)] },
    ],
  },
  {
    id: 'travel.hunter_cache', trig: 'travel', cat: 'human', beats: ['discovery', 'relief'], w: 3, cd: 16,
    route: ['forest', 'deep', 'ridge'],
    text: `Three stones stacked where no stones fall. Beneath the bottom one, a biscuit tin wrapped in oilcloth. A hunter's cache, laid in for a bad day.`,
    choices: [
      { label: 'Take what is in it', time: 5, text: `Dried meat, cartridges in a sock, matches sealed in wax. You put the empty tin back under its stones. It is somebody's bad day now.`, fx: [give('dried_meat', 2), give('cartridge', 2), give('matches', 4), loot('medicine', 1), st('mind', -2)] },
      { label: 'Take half, and leave the rest', time: 5, text: `Half the meat, half the matches. You wrap the tin as carefully as you found it. The forest keeps accounts; you would rather be in credit.`, fx: [give('dried_meat', 1), give('matches', 2), give('cartridge', 1), st('mind', 3)] },
      { label: 'Leave it sealed', text: `You set the top stone straight. It is good to know that someone thought ahead, and that the thought is still here.`, fx: [st('mind', 3)] },
    ],
  },
  {
    id: 'travel.snare', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 4, cd: 10,
    route: ['forest', 'deep'],
    text: `A wire snare on a hare run, pegged with a hazel stake freshly cut. Not yours. There is a hare in it, alive, lying very flat, one eye turned up at you.`,
    choices: [
      { label: 'Kill it and take it', time: 10, text: `Quick, at least. You reset the wire as you found it. Somebody walks this line, and will find a few hairs and know.`, fx: [give('raw_meat', 2), give('bone'), st('mind', -2), set('travel_robbed_snare')] },
      { label: 'Take the hare and the wire too', time: 10, text: `Meat and a good snare. You pull the stake and scuff the run with your boot, like a thief brushing a floor.`, fx: [give('raw_meat', 2), give('bone'), give('snare'), st('mind', -4), set('travel_robbed_snare')] },
      { label: 'Let it go and spring the snare empty', time: 5, text: `It kicks once in your hands, hard as a fist, and is gone. You close the loop on nothing. Someone will go hungry and wonder.`, fx: [st('mind', 4)] },
      { label: 'Leave it as it is', text: `Not your snare, not your hare. But someone set this within the last day, and that is worth knowing.`, fx: [st('mind', 1)] },
    ],
  },
  {
    id: 'travel.stranger_road', trig: 'travel', cat: 'human', beats: ['curiosity', 'unease'], w: 3, cd: 20,
    when: [daylight(), noflag('travel_road_warning')],
    text: `A woman in a black headscarf, leading a goat on a rope, stops ten paces off and keeps that distance. "You go by the forestry road? By day, go. By night you do not set one foot on it."`,
    choices: [
      { label: '"Why not?"', text: `"My husband asked why." She tugs the rope. "He heard his mother on that road. His mother is in the churchyard." The goat looks at you longer than she does.`, fx: [set('travel_road_warning'), note('travel_road_warning'), tense(3)] },
      { label: '"Where do you live?"', text: `"Where there is a fire." She will not say more. "Not at night. Not if it calls you kindly. Say you heard me." She goes on without turning her back until the bend.`, fx: [set('travel_road_warning'), note('travel_road_warning')] },
      { label: 'Nod and let her pass', text: `She passes on the far side of the path. The goat's bell has been stuffed with wool. You notice that only after they have gone.`, fx: [set('travel_road_warning'), note('travel_road_warning'), st('mind', 1)] },
    ],
  },
  {
    id: 'travel.night_road', trig: 'travel', cat: 'wild', beats: ['suspense', 'unease'], w: 4, cd: 7,
    route: ['road'], when: [phase('evening', 'night')], onEnter: [snd('steps'), tense(6)],
    text: [
      { if: [flag('travel_road_warning')], t: `Steps on the road behind you, keeping your pace. They stop when you stop. You were told about this road. You were told quite plainly.` },
      { t: `Steps on the road behind you, keeping your pace exactly. They stop when you stop. They start a half-beat after you start.` },
    ],
    choices: [
      { label: 'Do not turn. Keep walking.', text: `You walk. They walk. Where the road meets the trees there is one set of steps again. You do not know which set stopped.`, fx: [st('mind', -4), tense(4)] },
      {
        label: 'Step off into the ditch and wait', time: 20,
        outcomes: [
          { w: 60, mods: [LIT], text: `You crouch in wet ferns. The steps come level with you and go by. Nothing goes by with them. They fade uphill.`, fx: [st('warmth', -5), st('mind', -3)] },
          { w: 40, mods: [BLIND], text: `You crouch in wet ferns. The steps come level with you and stop. They stay stopped for a long time. You leave through the trees, not by the road.`, fx: [st('warmth', -8), st('mind', -7), tense(8)] },
        ],
      },
      {
        label: 'Turn round', risk: 'uncertain',
        outcomes: [
          { w: 70, mods: [LIT], text: `An empty road, pale between black trees. Nothing on it. You wait for the steps to start again and they do not.`, fx: [st('mind', -2), tense(-3)] },
          { w: 30, mods: [BLIND], text: `An empty road. Then, from the empty road, quite near, someone clears their throat as people do before they speak. You do not wait for the speaking.`, fx: [st('mind', -8), st('rest', -5), tense(10), snd('voice')] },
        ],
      },
    ],
  },
  {
    id: 'travel.dead_man', trig: 'travel', cat: 'human', beats: ['discovery', 'unease'], w: 2, once: true,
    route: ['forest', 'deep', 'ridge'],
    text: `A man sits against an oak with his legs out straight and his hat in his lap. He has been sitting there since before the leaves fell. A folded paper shows in his breast pocket.`,
    choices: [
      {
        label: 'Read the letter', time: 10,
        text: `Pencil, steady. "Kept my fire four nights. Wood is gone. On the fourth my brother called me from the trees, by name. My brother is buried at Brașov. I am not going to answer. I am going to sit."`,
        fx: [note('travel_dead_letter'), st('mind', -3)], goto: 'travel.dead_man_after',
      },
      { label: 'Walk on quickly', text: `You give him the width of the path and keep your eyes on the far trees. He does not mind. He has stopped minding.`, fx: [st('mind', -2)] },
    ],
    sub: [
      {
        id: 'travel.dead_man_after',
        text: `You put the letter back where it was. He kept faith with something, right to the end. His boots are better than yours.`,
        choices: [
          { label: 'Go through his pockets', time: 10, text: `A knife, a tobacco pouch, two matches in a tin. You say sorry aloud, quietly, and without using a name.`, fx: [give('folding_knife'), give('tobacco'), give('matches', 2), st('mind', -4)] },
          { label: 'Cover him with fir branches', time: 25, text: `It is not a grave. It is what you can do. You lay the last branch over his hat and stand a moment, as people used to.`, fx: [st('mind', 5), tense(-4)] },
          { label: 'Leave him as he chose to sit', text: `He chose the tree and the view. You leave him both.`, fx: [st('mind', 1)] },
        ],
      },
    ],
  },
  {
    id: 'travel.moth_jar', trig: 'travel', cat: 'quiet', beats: ['curiosity', 'discovery'], w: 2, cd: 8,
    when: [noflag('travel_moth_jar_taken')],
    text: `A preserving jar on a stump, its lid punched with nail holes. Inside, three grey moths, each wing marked with a red spot like a coal seen through ash. Someone set it down gently.`,
    onEnter: [cue('moths')],
    choices: [
      { label: 'Take the jar', once: true, text: `They do not flutter when you lift it. All three walk round the glass to the same side, the side that faces back towards your chimney.`, fx: [give('moth_jar'), set('travel_moth_jar_taken'), st('mind', 2)] },
      { label: 'Lift the lid and let them go', text: `You hold the jar open to the sky. They climb to the rim and stay there. After a while you put the lid back and set the jar down as you found it.`, fx: [st('mind', 1)] },
      { label: 'Leave it on the stump', text: `Someone meant to come back for it. Perhaps they still do.` },
    ],
  },
  {
    id: 'travel.troita', trig: 'travel', cat: 'human', beats: ['curiosity', 'comfort'], w: 4, cd: 10,
    route: ['road', 'village', 'forest'], when: [season('firstsnow', 'winter')],
    text: `A wooden troiță at the fork, its little wooden-tiled roof white with frost. In the jar at the foot of the cross: marigolds. Fresh. The stems are still wet.`,
    onEnter: [note('travel_troita')],
    choices: [
      { label: 'Leave a candle stub and light it', needs: [has('candle_stub'), hasTag('firestarter')], hint: 'You would need a candle stub and a way to light it.', time: 5, text: `The flame stands straight in the cold. For a moment the painted face under the roof looks less tired. You feel watched, and not unkindly.`, fx: [take('candle_stub'), st('mind', 7), tense(-6)] },
      { label: 'Stand a moment, then go on', text: `You take your hat off without deciding to. Somebody still tends this. Somebody walks here with flowers, in winter, from somewhere.`, fx: [st('mind', 4), tense(-2)] },
      { label: 'Look for the footprints of whoever came', time: 10, text: `Frost all round, unbroken, a day old at least. Your prints are the only ones. The water in the jar has not frozen.`, fx: [st('mind', -2), tense(3)] },
    ],
  },
  {
    id: 'travel.second_smoke', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 4, cd: 9,
    when: [daylight(), wx('clear', 'frost', 'mild', 'overcast', 'still')],
    text: [
      { if: [flag('know_hearth_houses')], t: `Across the valley, above the firs, a second column of smoke stands thin and straight. Not yours. You find you are counting on your fingers.` },
      { t: `Across the valley, above the firs, a column of smoke stands thin and straight. Chimney smoke, well fed. It is not yours. Somebody else has a fire.` },
    ],
    onEnter: [cue('lightfar'), note('travel_second_smoke')],
    choices: [
      {
        label: 'Watch it a while', time: 15,
        outcomes: [
          { w: 60, text: `It thickens, as when someone lays on a fresh log. A small domestic act, two hours' walk away. You are absurdly glad of it.`, fx: [st('mind', 6), tense(-4)] },
          { w: 40, text: `It thins as you watch, and stops. The sky closes over the place. You wait for it to rise again and it does not.`, fx: [st('mind', -3)] },
        ],
      },
      { label: 'Take a bearing on it', needs: [hasTag('compass')], hint: 'A compass would fix where it rises from.', time: 5, text: `You fix it against the far ridge and the needle. It is something to walk towards, on a day with more daylight in it.`, fx: [st('mind', 5), set('travel_smoke_bearing')] },
      { label: 'Go on', text: `You carry it with you all the same. A thin grey line at the edge of the eye.`, fx: [st('mind', 2)] },
    ],
  },
  {
    id: 'travel.sleepers_hum', trig: 'travel', cat: 'wild', beats: ['unease', 'curiosity'], w: 5, cd: 8,
    route: ['rail'], kind: 'rail',
    text: `The rail beams are humming. You feel it in your boot soles before you hear it: one long low note, as before a train. The rails are red with rust and the signal arm is down.`,
    choices: [
      {
        label: 'Put your ear to the rail',
        text: [
          { if: [flag('know_0309')], t: `Cold iron. Under the hum, very far off, wheels over points. You know which service this is. It is not due for hours, or it is always due.` },
          { t: `Cold iron. Under the hum, very far off, something regular: wheels over points, or a voice reading a list. It does not come nearer. It does not go away.` },
        ],
        fx: [st('mind', -4), tense(5), snd('train')],
      },
      { label: 'Step off the line and wait', time: 20, text: `You stand in the nettles below the embankment. The hum builds, passes, and fades up the line, as a train would. The weeds between the rails do not stir.`, fx: [st('mind', -2), snd('train')] },
      { label: 'Keep walking on the ballast', text: `You stay off the rail beams. The note follows under your feet as far as the next bend and then is simply not there.`, fx: [st('mind', -1)] },
    ],
  },

  // ---------------------------------------------------------------- animals
  {
    id: 'travel.wolves', trig: 'travel', cat: 'wild', beats: ['danger', 'suspense'], w: 4, cd: 7,
    route: ['forest', 'deep', 'ridge', 'marsh'], onEnter: [cue('eyes'), tense(8)],
    text: [
      { if: [dark()], t: `Something keeps pace with you, off to the left. Then the right as well. Three pairs of eyes, low, catching what light there is. They are in no hurry.` },
      { t: `Three wolves, grey against grey trunks, pacing you at fifty metres. They stop when you stop. The lead one sits down and watches, as if waiting to be told something.` },
    ],
    choices: [
      {
        label: 'Raise your light and stand your ground', needs: [hasTag('light')], hint: 'You carry nothing that burns.', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 80, mods: [{ if: [hasTag('flame')], mul: 2 }], text: `You hold the flame high and make yourself tall. They come to the edge of the light and no further. One by one they turn their heads away, and go.`, fx: [st('mind', 2), tense(-4)] },
          { w: 20, text: `The lead wolf walks into the light as if it were nothing, looks at you, and walks out again. The others follow. You have been inspected.`, fx: [st('mind', -5), tense(4)] },
        ],
      },
      {
        label: 'Shout and beat a stick on a trunk', risk: 'uncertain',
        outcomes: [
          { w: 70, text: `Your voice cracks through the wood. They flinch, wheel, and are gone between the trunks like water into sand. The echo takes a long time to finish.`, fx: [tense(3)] },
          { w: 30, mods: [BLIND], text: `They draw off, but not far. For the rest of the way there is a grey movement at the edge of sight, patient, keeping to your pace.`, fx: [st('mind', -6), st('rest', -4), tense(8)] },
        ],
      },
      {
        label: 'Back away slowly, facing them', risk: 'uncertain', time: 25,
        outcomes: [
          { w: 75, mods: [LIT], text: `Step by step, never turning. At some point there are two, then one, then only trees. You go on walking backwards a while longer.`, fx: [st('rest', -3)] },
          { w: 25, mods: [BLIND], text: `A root takes your heel. You go down hard and they are suddenly much nearer. You come up yelling with a branch in your fist and they scatter.`, fx: [hurt('sprain'), st('mind', -5), tense(8)] },
        ],
      },
      {
        label: 'Run', risk: 'risky',
        outcomes: [
          { w: 45, mods: [LIT], text: `You run until your lungs burn. Nothing follows. They were curious, and you have answered the question for them.`, fx: [st('rest', -10), st('mind', -3)] },
          { w: 35, text: `Running is what prey does. Teeth close on your forearm through the sleeve. You swing your pack, connect, and it lets go. They let you leave after that.`, fx: [hurt('bite'), st('health', -8), st('rest', -8), st('mind', -6), tense(10)] },
          { w: 20, mods: [BLIND], text: `You do not see the bank. You fall the height of a man into wet leaves, your ankle folded under you. Above, three heads look over the edge, and withdraw.`, fx: [hurt('sprain'), st('health', -6), st('rest', -6), st('mind', -5), tense(8)] },
        ],
      },
      {
        label: 'Fire into the air', if: [hasTag('gun')], needs: [has('cartridge')], hint: 'The rifle is empty.',
        text: `The shot goes out across the whole valley and comes back twice. The wolves are simply not there any more. Everything else in the forest now knows exactly where you are.`,
        fx: [take('cartridge'), snd('crack'), wearTool('gun', 1), tense(5)],
      },
    ],
  },
  {
    id: 'travel.boar', trig: 'travel', cat: 'wild', beats: ['danger'], w: 4, cd: 8,
    route: ['forest', 'deep', 'marsh'],
    text: `A boar stands across the path, black, bristled, steaming in the cold. The ground around it is ploughed up like a field. It lifts its head. It has not yet decided about you.`,
    choices: [
      {
        label: 'Stand quite still', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 75, mods: [LIT], text: `You become a tree. It huffs, tests the air, and goes back to rooting. After some minutes it wanders off, stiff-legged, as if it had dismissed you.`, fx: [st('mind', 1)] },
          { w: 25, mods: [BLIND], text: `It decides. You get most of the way behind a trunk. A tusk opens your trouser leg and the calf under it, and then it is past and gone.`, fx: [hurt('cut'), st('health', -8), tense(8)] },
        ],
      },
      {
        label: 'Shout and wave it off', risk: 'risky',
        outcomes: [
          { w: 55, text: `It starts, wheels, and crashes away through the hazel, a surprising weight moving at a surprising speed.`, fx: [tense(2)] },
          { w: 45, mods: [BLIND], text: `Wrong. It comes straight at the noise. You are knocked flat and trodden on, and it is gone before you have finished falling.`, fx: [hurt('cut'), st('health', -12), st('mind', -4), tense(10)] },
        ],
      },
      { label: 'Climb the nearest tree and wait', time: 40, text: `It roots beneath you for half an hour, unhurried, grunting to itself. You grow cold and stiff and learn a good deal about how a boar eats.`, fx: [st('warmth', -6), st('rest', -3)] },
      {
        label: 'Shoot it', if: [hasTag('gun')], needs: [has('cartridge')], hint: 'The rifle is empty.', risk: 'uncertain', time: 40,
        outcomes: [
          { w: 70, text: `One shot, behind the shoulder. It runs twenty metres and lies down. The butchering takes longer than the dying, and the echo longer than either.`, fx: [take('cartridge'), snd('crack'), give('raw_meat', 4), give('hide'), give('bone', 2), give('tallow'), wearTool('gun', 1), tense(5)] },
          { w: 30, mods: [BLIND], text: `The shot goes wide and takes bark off a beech. The boar is gone at once. The sound goes on travelling long after you lower the rifle.`, fx: [take('cartridge'), snd('crack'), wearTool('gun', 1), tense(6)] },
        ],
      },
    ],
  },
  {
    id: 'travel.hare', trig: 'travel', cat: 'wild', beats: ['curiosity', 'comfort'], w: 5, cd: 6,
    when: [daylight()],
    text: `A hare crouches in the open, ears flat, twenty paces from cover and not running. Then a shadow slides over the grass, and you see why. A hawk, circling, taking its time.`,
    choices: [
      {
        label: 'Throw a stone at the hare',
        outcomes: [
          { w: 30, text: `A lucky stone. The hawk screams once at the theft and slides off down the wind. You have dinner, and something up there does not.`, fx: [give('raw_meat', 2), give('bone'), st('mind', -1)] },
          { w: 70, text: `The stone skips past. The hare goes like a sprung trap, the hawk dives and misses, and all three of you are left with nothing.` },
        ],
      },
      { label: 'Clap your hands and send it to cover', text: `It bolts for the thorn bushes and is in. The hawk tilts, looks at you with open contempt, and drifts away along the ridge.`, fx: [st('mind', 4)] },
      { label: 'Stand and watch', time: 10, text: `The hawk dives. The hare swerves at the last instant and the claws close on grass. It is over in a breath, and nobody has died. You realise you were holding yours.`, fx: [st('mind', 3)] },
    ],
  },

  // -------------------------------------------------------------- obstacles
  {
    id: 'travel.deadfall', trig: 'travel', cat: 'wild', beats: ['curiosity', 'danger'], w: 6, cd: 5,
    route: ['forest', 'deep', 'ridge', 'road'],
    text: `A fir has come down across the path, roots in the air, a wall of wet branches higher than your head. The break in the trunk is pale and smells of resin.`,
    choices: [
      {
        label: 'Climb over', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 75, mods: [LIT, STAFF], text: `Hand over hand through the branches, needles down your collar. You drop to the path on the far side, sticky and scratched and across.`, fx: [st('rest', -3)] },
          { w: 25, mods: [BLIND], text: `A dead branch snaps under your boot and a live one rakes your forearm open as you go down through the rest.`, fx: [hurt('cut'), st('health', -5)] },
        ],
      },
      { label: 'Go round by the root plate', time: 25, text: `Through thorn bushes and over the torn earth where the roots stood. A long way round a short thing. The hole it left is already filling with water.`, fx: [st('rest', -3)] },
      {
        label: 'Cut firewood from it', needs: [hasTag('chop')], hint: 'Good dry limbs, if you had something to chop with.', time: 35,
        text: `You take the dead lower limbs, dry as bone inside. Then you walk through the gap you have made, carrying the price of your passage.`,
        fx: [give('branches', 4), give('resin'), wearTool('chop'), st('rest', -6)],
      },
    ],
  },
  {
    id: 'travel.fog_lost', trig: 'travel', cat: 'wild', beats: ['suspense', 'unease'], w: 7, cd: 4,
    when: [wx('fog', 'mist')],
    text: [
      { if: [lowMind()], t: `The fog closes. The path was a path, then a deer track, then nothing. Every trunk looks like the last one. You are no longer sure which way you were facing.` },
      { t: `The fog closes. The path you were on is a deer track, and then it is nothing. Trunks come out of the white at arm's length. Sound arrives from no direction.` },
    ],
    choices: [
      { label: 'Stop and wait for it to thin', time: 60, text: `You sit with your back to a fir and listen to water dripping. An hour, perhaps. Then a paleness on one side, and the shape of the slope returns.`, fx: [st('warmth', -8), st('mind', -2)] },
      {
        label: 'Trust your feet and keep going', risk: 'risky',
        outcomes: [
          { w: 50, mods: [LIT], text: `Your feet know more than you do. A hundred blind paces and there is hard-packed earth under them again.`, fx: [time(15), st('mind', 2)] },
          { w: 35, mods: [BLIND], text: `You walk for an hour. You find a stump you recognise, because you passed it at the start. Your own boot print is in the mud beside it.`, fx: [time(70), st('mind', -7), st('rest', -6), tense(5)] },
          { w: 15, mods: [BLIND], text: `The ground is not where you put your foot. A short drop, a bad landing, and the fog quite unmoved above you.`, fx: [time(40), hurt('sprain'), st('mind', -5)] },
        ],
      },
      { label: 'Go by the compass', needs: [hasTag('compass')], hint: 'Without a needle, one direction is as good as another.', time: 20, text: `You walk the needle, tree to tree, trusting brass over instinct. The path arrives underfoot like a stair you had forgotten.`, fx: [st('mind', 3)] },
      { label: 'Follow the sound of water downhill', time: 40, text: `Streams go to the valley and so do you. It is the long way and the wet way, but it is a way.`, fx: [st('warmth', -5), st('rest', -4)] },
    ],
  },
  {
    id: 'travel.black_ice', trig: 'travel', cat: 'wild', beats: ['danger'], w: 6, cd: 4,
    route: ['ridge'], when: [any(season('firstsnow', 'winter'), wx('frost', 'snow'))],
    text: `The ridge path has glazed over. Black ice on bare rock, forty metres of it, tilted towards the drop. It shines like a wet road and gives nothing back to the boot.`,
    choices: [
      {
        label: 'Walk it', risk: 'risky', time: 5,
        outcomes: [
          { w: 55, mods: [LIT, STAFF], text: `Flat feet, short steps, your breath held the whole way. The far end arrives. You let the breath go and it smokes.`, fx: [st('mind', 1)] },
          { w: 45, mods: [BLIND], text: `Your feet leave without you. You slide three metres, catch a juniper root, and find your ankle has turned right under.`, fx: [hurt('sprain'), st('health', -6), st('mind', -4)] },
        ],
      },
      { label: 'Cross on hands and knees', time: 30, text: `Undignified, slow, and bitterly cold through the trouser knees. You arrive on the far side with your ankles intact and your palms burning.`, fx: [st('warmth', -7)] },
      { label: 'Scatter ash for grip', needs: [hasTag('ash')], hint: 'A handful of fireplace ash would give the ice some tooth.', time: 10, text: `Grey ash across black ice, a line of it. Your boots bite. It occurs to you that people here have long put their trust in a line of ash.`, fx: [takeTag('ash'), st('mind', 2)] },
      { label: 'Drop below the ridge and go round', time: 45, text: `Down through the dwarf pine and up again beyond the ice. Twice the distance, on snow that at least admits to being snow.`, fx: [st('rest', -6)] },
    ],
  },
  {
    id: 'travel.footbridge', trig: 'travel', cat: 'wild', beats: ['danger', 'curiosity'], w: 5, cd: 9,
    route: ['water'], kind: 'water',
    text: `The footbridge is in the stream. Two cables still span the gap; six planks hang from them like teeth. The rest lies below among the rocks, green already.`,
    choices: [
      {
        label: 'Cross on the cables', risk: 'risky', time: 10,
        outcomes: [
          { w: 55, mods: [LIT, { if: [hasTag('rope')], mul: 1.5 }], text: `Feet on the low cable, hands on the high one, the whole thing swinging like a skipping rope. You cross it in the end, and do not enjoy it.`, fx: [st('rest', -4)] },
          { w: 30, mods: [BLIND], text: `A strand parts with a note like a plucked string. You drop waist deep into the stream and wade the rest, swearing through your teeth.`, fx: [st('warmth', -16), hurt('chill')] },
          { w: 15, mods: [BLIND], text: `The cable rolls. You hang by one arm for a long second, feel something tear in the shoulder, and let yourself fall into the shallows.`, fx: [st('warmth', -12), hurt('shoulder'), st('health', -4)] },
        ],
      },
      {
        label: 'Salvage the planks first', needs: [hasTag('pry')], hint: 'The planks are spiked to the cable. They want a bar.', time: 30,
        text: `You lever off what hangs within reach. Good oak, grey outside and sound within. Then you take the ford downstream with the boards across your shoulders.`,
        fx: [give('board', 2), give('nails', 3), wearTool('pry'), st('rest', -6), st('warmth', -3)],
      },
      { label: 'Find the ford downstream', time: 35, text: `Where the cattle used to cross. The water is shin deep and clear, and small trout scatter from your shadow.`, fx: [st('warmth', -4)] },
    ],
  },

  // ------------------------------------------------------ quiet and beautiful
  {
    id: 'travel.ridge_view', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 6, cd: 6,
    route: ['ridge'], when: [daylight(), wx('clear', 'frost', 'mild', 'overcast', 'wind')],
    text: `The trees fall away and the whole valley lies below: the river like a dropped thread, the village roofs, the railway's straight scratch. From up here it looks just asleep.`,
    choices: [
      { label: 'Sit and look', time: 15, text: `You eat nothing and think nothing and watch cloud shadow cross the forest. When you stand, the day weighs a little less.`, fx: [st('mind', 8), st('rest', 3), tense(-6)] },
      { label: 'Pick out the way you have come', time: 5, text: `There: the dark fold where the cabin sits. Further than you thought. You have walked all that, and you can walk it back.`, fx: [st('mind', 5), tense(-3)] },
    ],
  },
  {
    id: 'travel.deer_crossing', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 7, cd: 5,
    text: `Five roe deer cross the path ahead, one after another, unhurried. The last, a doe, stops and looks straight at you. Her ears turn. Then she steps into the hazel and is gone.`,
    choices: [
      { label: 'Stand still until they have gone', text: `You stay where you are long after the last twig has stopped moving. Ordinary animals, about their ordinary day. It is a great deal.`, fx: [st('mind', 6), tense(-4)] },
      { label: 'Look at their tracks', time: 5, text: `Neat split hearts in the mud, heading for the stream. Nothing follows them. You check that twice.`, fx: [st('mind', 4), tense(-2)] },
    ],
  },
  {
    id: 'travel.first_snow', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, once: true,
    when: [season('firstsnow'), wx('snow', 'overcast', 'still', 'frost')], onEnter: [snd('silence')],
    text: `It begins without any announcement. One flake on your sleeve, six-pointed, perfect. Then the air between the firs is full of them, falling straight down, making no sound at all.`,
    choices: [
      { label: 'Stand in it', time: 10, text: `The path whitens as you watch. Every branch takes its share. This silence is a different one, a kind you could live in.`, fx: [st('mind', 9), st('warmth', -3), tense(-8)] },
      { label: 'Catch one on your tongue', text: `It tastes of nothing and of every winter you cannot remember. You laugh, once, out loud, and the firs do not mind.`, fx: [st('mind', 8), tense(-6)] },
    ],
  },
  {
    id: 'travel.warm_spring', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 5, cd: 7,
    route: ['forest', 'deep', 'water', 'marsh'],
    text: [
      { if: [season('firstsnow', 'winter')], t: `A spring comes out of the bank under a beech root. Everything round it is iron with frost, but the water runs free and smokes faintly, and the cress in it is green.` },
      { t: `A spring comes out of the bank under a beech root, clear over white gravel. Someone, long ago, set a hollowed log to carry it. The log is still doing its work.` },
    ],
    choices: [
      { label: 'Drink', time: 5, text: `Cold enough to ache in the teeth, and clean, with a taste of stone. You drink until you are full of it.`, fx: [st('water', 25), st('mind', 4)] },
      { label: 'Rest here a while', time: 20, text: `You sit by the water and let it talk. It has been saying the same thing since before the village, and none of it is about you.`, fx: [st('water', 20), st('rest', 5), st('mind', 6), tense(-5)] },
    ],
  },
  {
    id: 'travel.sun_patch', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 5,
    when: [phase('morning', 'afternoon'), wx('clear', 'mild', 'frost')],
    text: `The canopy opens on a patch of sun the size of a room. Dry grass, a warm stone, midges turning in the light. It feels like walking into a house where someone is in.`,
    choices: [
      { label: 'Sit on the warm stone', time: 20, text: `Heat comes up through you from the rock. You close your eyes and the insides of your eyelids are red, and for twenty minutes nothing is wrong.`, fx: [st('warmth', 8), st('rest', 5), st('mind', 7), tense(-6)] },
      { label: 'Walk through it slowly', text: `Six paces of summer. You take them as slowly as you decently can.`, fx: [st('warmth', 3), st('mind', 4)] },
    ],
  },
  {
    id: 'travel.woodpecker', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 5,
    when: [daylight()], onEnter: [snd('crack')],
    text: `A woodpecker is at work on a dead spruce, black and white with a red cap, hammering as if paid by the hour. Chips fall on the path. It ignores you entirely.`,
    choices: [
      { label: 'Watch it work', time: 10, text: `Knock, knock, knock, and a pause to listen. It is the only knocking in this valley you have ever been glad to hear.`, fx: [st('mind', 6), tense(-4)] },
      { label: 'Gather the chips and bark it has thrown down', time: 5, text: `Dry punk and curls of bark, the best tinder there is, delivered free. The bird carries on over your head.`, fx: [give('twigs', 2), give('bark'), st('mind', 3)] },
    ],
  },
  {
    id: 'travel.dry_wood', trig: 'travel', cat: 'quiet', beats: ['relief', 'comfort'], w: 6, cd: 5,
    route: ['forest', 'deep', 'ridge'],
    text: `Under a rock overhang the wind has drifted a great heap of branches and kept the rain off them for years. They ring when you knock two together.`,
    choices: [
      { label: 'Load up with as much as you can carry', time: 15, text: `Silver-grey, light, dry to the heart. You bind an armful and feel, absurdly, rich.`, fx: [give('branches', 4), give('twigs', 3), st('mind', 4)] },
      { label: 'Take a few and remember the place', time: 5, text: `A handful for tonight. The rest will keep; it has kept this long. It is good to know of a thing that waits and wants nothing.`, fx: [give('branches', 2), st('mind', 5)] },
    ],
  },
  {
    id: 'travel.lake_dusk', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 6, cd: 7,
    route: ['water', 'marsh'], kind: 'water', when: [phase('dusk', 'afternoon'), wx('clear', 'mild', 'still', 'frost', 'overcast')],
    text: `A small mountain lake you did not know was here, held in the firs like water in cupped hands. Not a ripple. The whole sky lies in it, going from gold to green.`,
    choices: [
      { label: 'Wait for the first star', time: 20, text: `It comes out in the water before you find it in the sky. A fish rises and breaks it into rings, and the rings mend.`, fx: [st('mind', 9), tense(-7), st('warmth', -3)] },
      { label: 'Fill your hands and drink', time: 5, text: `Your reflection comes up to meet you and for once it is only a face, tired, your own. The water tastes of peat and snow.`, fx: [st('water', 15), st('mind', 5)] },
    ],
  },
  {
    id: 'travel.beech_gold', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 4,
    when: [season('autumn'), daylight()],
    text: `A stand of old beech, every leaf turned. Copper, brass, a yellow like lamplight. A small wind passes through, and a thousand leaves let go at once and come down around you, ticking.`,
    choices: [
      { label: 'Walk through with your head back', text: `They land on your shoulders and in your hair. The floor is ankle deep and loud as surf. You kick through it like a child.`, fx: [st('mind', 7), tense(-5)] },
      { label: 'Fill your pockets with beech nuts and dry leaves', time: 10, text: `The leaves will start a fire; the little three-sided nuts are sweet, if you have patience for them. The trees have plenty of both.`, fx: [give('dry_grass', 2), give('hazelnuts'), st('mind', 4)] },
    ],
  },
  {
    id: 'travel.fox_path', trig: 'travel', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 5, cd: 6,
    text: `A fox trots towards you down the middle of the path with a vole in its mouth, quite at home. It sees you, stops, considers, and steps aside into the ferns.`,
    choices: [
      { label: 'Step aside too, and let it by', text: `You stand off the path. After a moment it comes out, passes you at three metres without a glance, and trots on. Two travellers, each minding their own.`, fx: [st('mind', 6), tense(-3)] },
      { label: 'Walk on', text: `You pass the ferns. A bright eye watches you go, then the vole is carried on to wherever voles are wanted.`, fx: [st('mind', 3)] },
    ],
  },
  {
    id: 'travel.hoarfrost', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 5,
    when: [wx('frost'), phase('dawn', 'morning')],
    text: `Frost has grown on everything in the night. Each twig, each spider thread, each dead stem of grass wears white fur a finger long. The whole wood creaks faintly, like a ship.`,
    choices: [
      { label: 'Walk slowly and look', time: 10, text: `The sun comes over the ridge and for one minute the forest is made of light. Then it begins, very quietly, to drip.`, fx: [st('mind', 8), tense(-5), st('warmth', -2)] },
      { label: 'Breathe on a twig and watch it melt', text: `A small thaw, the size of a coin, made by you. The bark underneath is dark and wet and alive.`, fx: [st('mind', 5)] },
    ],
  },
  {
    id: 'travel.rain_fir', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 6, cd: 4,
    when: [wx('rain', 'downpour', 'drizzle')],
    text: `An old fir with skirts down to the ground. Under them it is dry as a room, floored with brown needles, and the rain is only a sound on a roof.`,
    choices: [
      { label: 'Sit it out a while', time: 25, text: `You lean on the trunk and listen. A robin is sheltering on a low branch, fluffed to a ball. It looks at you. You look at it. Neither of you says anything.`, fx: [st('rest', 6), st('mind', 6), st('warmth', 3), tense(-5)] },
      { label: 'Gather dry needles and twigs, then go on', time: 5, text: `Dry tinder on a wet day. You fill your pockets and duck back out into the weather with a slightly better opinion of it.`, fx: [give('twigs', 2), give('pinecone', 2), st('mind', 3)] },
    ],
  },
  {
    id: 'travel.star_gap', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 5, cd: 5,
    when: [phase('evening', 'night'), wx('clear', 'frost')],
    text: `The trees part overhead and the sky is suddenly there, all of it. No lamp for fifty kilometres. The Milky Way lies across the gap like spilled flour.`,
    choices: [
      { label: 'Stop and look up', time: 10, text: `You find the Plough, and the star it points to. That much, at least, is where it has always been. Your neck aches and you do not care.`, fx: [st('mind', 8), st('warmth', -3), tense(-6)] },
      { label: 'Keep walking by starlight', text: `Enough light to see the path as a paler dark. You walk under it quietly, like someone crossing a church.`, fx: [st('mind', 4), tense(-2)] },
    ],
  },
  {
    id: 'travel.owl', trig: 'travel', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 5, cd: 6,
    when: [phase('dusk', 'evening')], onEnter: [snd('owl')],
    text: `A tawny owl sits on a fence post beside the path, the colour of the post, and turns its whole head to watch you come. It does not fly.`,
    choices: [
      { label: 'Pass slowly, an arm\'s length away', text: `Close enough to see the fine barring on its breast. It blinks, one eye and then the other. You feel you have been let through a gate.`, fx: [st('mind', 6), tense(-3)] },
      { label: 'Stop and wait for it to call', time: 10, text: `It calls, at last, a long wavering note. From across the valley another answers. Something out here is still keeping in touch.`, fx: [st('mind', 7), tense(-4), snd('owl')] },
    ],
  },

  // ---------------------------------------------------------- the walk home
  {
    id: 'travel.own_window', trig: 'travel', cat: 'quiet', beats: ['relief', 'comfort'], w: 9, cd: 2,
    when: [flag('window_lamp_lit'), phase('dusk', 'evening', 'night')], onEnter: [cue('lightfar')],
    text: [
      { if: [lowMind()], t: `A light between the trunks. You stop dead. Then you understand: the window. Yours. The lamp you lit with your own hands, still burning where you left it.` },
      { t: `Through the black trunks, small and yellow and perfectly steady: a lit window. Yours. You set that lamp there yourself, for exactly this.` },
    ],
    choices: [
      { label: 'Stand a moment and look at it', time: 5, text: `One warm square in all that dark. Something in your chest lets go that has been clenched since morning. Whatever else is out here, it will not come near that.`, fx: [st('mind', 12), tense(-14)] },
      { label: 'Walk towards it', text: `The path is nothing now. You could walk it blind. You go towards the light like someone going downhill.`, fx: [st('mind', 10), st('rest', 2), tense(-12)] },
    ],
  },
  {
    id: 'travel.smoke_home', trig: 'travel', cat: 'quiet', beats: ['relief', 'comfort'], w: 6, cd: 3,
    when: [phase('dusk', 'evening'), fire('>', 12)],
    text: `You smell it before you see anything. Woodsmoke, birch and a little pine, lying low along the path in the cold air. Your own fire, still in.`,
    choices: [
      { label: 'Breathe it in', text: `It smells of a chair, a kettle, a door that shuts. Your legs find a little more in them than they had a minute ago.`, fx: [st('mind', 7), st('rest', 2), tense(-6)] },
    ],
  },
  {
    id: 'travel.heavy_pack', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 6, cd: 3,
    when: [phase('dusk', 'evening')],
    text: `The straps have found the two sore places on your shoulders. Your boots weigh what your pack weighs. There is a stump beside the path, exactly the height of a chair.`,
    choices: [
      { label: 'Sit down for five minutes', time: 15, text: `Five minutes become fifteen. A wren works along a log beside you, taking no notice. When you stand, the cold has got into your back, but your legs will carry you.`, fx: [st('rest', 7), st('mind', 3), st('warmth', -4)] },
      { label: 'Shift the load and keep on', text: `You hitch the pack higher and count your steps in hundreds. It is the oldest trick there is, and it still works.`, fx: [st('rest', -3), st('mind', 2)] },
    ],
  },
  {
    id: 'travel.last_light', trig: 'travel', cat: 'wild', beats: ['suspense', 'unease'], w: 6, cd: 3,
    when: [phase('dusk')],
    text: `The light is going faster than the path. Colour drains out of the leaves first, then the distance between the trunks. A blackbird gives its alarm and stops halfway.`,
    choices: [
      { label: 'Light your lamp now, before you need it', if: [hasTag('light')], time: 5, text: `A small circle of the known world opens round your feet. The dark draws back to the edge of it and waits there, as it always has, for lamps.`, fx: [st('mind', 4), tense(-4)] },
      {
        label: 'Hurry', risk: 'uncertain',
        outcomes: [
          { w: 75, mods: [LIT], text: `Long strides, eyes on the pale line of the path. You gain a quarter of an hour on the night, and arrive out of breath at the next landmark you know.`, fx: [st('rest', -6)] },
          { w: 25, mods: [BLIND], text: `A root you would have seen an hour ago. You go full length, and get up with your ankle already thickening in the boot.`, fx: [hurt('sprain'), st('mind', -3)] },
        ],
      },
      { label: 'Slow down and place each foot', time: 25, text: `You let the night come and walk into it carefully. Slower, but whole. Somewhere behind you the blackbird finishes its call.`, fx: [st('mind', -1), tense(2)] },
    ],
  },
];


export const journal: JournalEntry[] = [
  { id: 'travel_suitcase', tab: 'question', title: 'The suitcase in the beech', text: 'A suitcase hung six metres up a tree, packed with clothes in my size. Who packs for me, and for what journey?' },
  { id: 'travel_nine_notches', tab: 'question', title: 'Nine notches in a ring', text: 'Trees along the paths are cut with nine notches in a ring, one deeper than the rest. The deep one always points somewhere. Who cuts them?' },
  { id: 'travel_mossback', tab: 'question', title: 'The stone on the path', text: 'A mossy boulder lay where there had been none, and later was not there. I think it breathed. I will not climb on stones I do not remember.' },
  { id: 'travel_tall_quiet', tab: 'question', title: 'The one that stands', text: 'On a day with no wind and no birds, a tall figure stood between two trunks. I never saw it move. It was nearer when I looked again.' },
  { id: 'travel_own_prints', tab: 'question', title: 'My own boot prints', text: 'Fresh prints on the path, my size, my worn heel, my split welt, going the other way. I had not walked there.' },
  { id: 'travel_rucksack', tab: 'question', title: 'The rucksack at the milestone', text: 'Soft bread and a rusted tin, a razor and a ribbon, summer and winter in one bag. And an identity card with the face cut out.' },
  { id: 'travel_dead_letter', tab: 'fact', title: 'The man under the oak', text: 'He kept a fire four nights. On the fourth, his dead brother called him by name from the trees. He chose to sit down rather than answer.' },
  { id: 'travel_road_warning', tab: 'fact', title: 'The forestry road', text: 'A woman with a goat told me never to walk the forestry road at night, not even if someone calls kindly from it. Her goat\'s bell was stuffed with wool.' },
  { id: 'travel_second_smoke', tab: 'question', title: 'A second smoke', text: 'Chimney smoke across the valley that is not mine. Someone else is keeping a fire. Who, and for how long?' },
  { id: 'travel_troita', tab: 'question', title: 'Flowers at the troiță', text: 'Fresh marigolds at the roadside cross, in hard frost, with no footprints but mine. The water in the jar had not frozen.' },
  { id: 'travel_music', tab: 'question', title: 'The fluier on the rock slope', text: 'A shepherd\'s flute playing from bare rock slope where nobody could stand. It stopped when I answered it.' },
];
