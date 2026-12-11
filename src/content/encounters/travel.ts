// Things met on the way: a leg of a journey between the cabin and somewhere else.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  afterDark, all, any, armed, canLight, cue, dark, daylight, die, fire, flag, give, has, hasTag,
  hurt, inc, leg, loot, lowMind, nearHome, noflag, note, phase, season, set, shortcut, snd, st, take, takeTag, tense, time, up, v,
  wearTool, wx,
} from '../../engine/dsl';

/** Good outcomes are likelier with a carried light after dark (it does nothing at noon); bad ones likelier in the dark. */
const LIT = { if: [afterDark(), hasTag('light')], mul: 2 };
const BLIND = { if: [dark()], mul: 2 };
const STAFF = { if: [hasTag('staff')], mul: 1.5 };
/** In a stand-off, something you can hit with makes the good outcome likelier. */
const ARMED = { if: [armed(2)], mul: 1.5 };

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ set pieces
  {
    id: 'travel.suitcase_tree', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 3, cd: 5,
    when: [noflag('travel_suitcase_done')], route: ['forest', 'deep', 'road'], kind: 'forest',
    text: `A brown suitcase hangs from a beech branch, six metres up, on a cord tied off around the trunk. The knot has swollen hard. There is no other sign that anyone came this way.`,
    choices: [
      {
        label: 'Cut the cord', needs: [hasTag('blade')], hint: 'The knot will not give to fingers. It wants a blade.', time: 5,
        text: `The cord parts. The suitcase drops through the twigs and lands flat on the leaves without bursting.`,
        fx: [wearTool('blade', 1)], goto: 'travel.suitcase_open',
      },
      {
        label: 'Climb for it', risk: 'uncertain', time: 20,
        outcomes: [
          { w: 75, mods: [LIT], text: `The bark is smooth and cold. You reach the branch, work the handle free and let the case drop. It lands flat and holds.`, fx: [st('rest', -4)], goto: 'travel.suitcase_open' },
          { w: 25, mods: [BLIND], text: `A branch comes away in your hand. You land on one foot and turn the ankle. The suitcase lands beside you a moment later.`, fx: [hurt('sprain'), st('health', -5)], goto: 'travel.suitcase_open' },
        ],
      },
      {
        label: 'Leave it hanging',
        text: [
          { if: [wx('still')], t: `You walk on. When you look back, the suitcase is turning slowly on its cord, though the air is quite still.` },
          { t: `You walk on. When you look back, the suitcase is turning slowly on its cord.` },
        ],
        fx: [tense(3)],
      },
    ],
    sub: [
      {
        id: 'travel.suitcase_open',
        text: `The clasps open at a touch. Shirts, wool socks, a wool coat, all folded with care. You hold the coat against your shoulders. It is your size. Everything in the case is your size.`,
        onEnter: [note('travel_suitcase')],
        choices: [
          {
            label: 'Put the coat on', once: true,
            text: `It fits as if it were made for you. There is a name-tape in the collar and a railway ticket in the pocket: second class, single.`,
            fx: [give('named_coat'), give('passenger_ticket'), loot('luggage'), set('travel_suitcase_done'), st('mind', -3), st('warmth', 6)],
          },
          {
            label: 'Fold it into your pack without trying it', once: true,
            text: `You do not want to know how well it fits. There is something stiff in the pocket: a railway ticket. You take the rest of what is useful and shut the lid.`,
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
          { w: 50, text: `A heel of bread in a cloth, a few matches in a twist of paper. The mug is still warm. You hold your hands over the embers before you go.`, fx: [give('bread'), give('matches', 3), st('warmth', 6)] },
          { w: 35, text: `Little worth carrying. You warm your hands. The blanket has been slept on by someone small.`, fx: [loot('junk', 1), st('warmth', 6)] },
          { w: 15, text: `Under the blanket, pressed into the earth, is the shape of a sleeping body. The ground there is still warm. You take your hand away.`, fx: [st('warmth', 3), st('mind', -4), tense(6)] },
        ],
      },
      {
        label: 'Wait, hidden, to see who comes back', time: 40,
        outcomes: [
          { w: 45, text: `Nobody comes. The embers go grey one by one. You are cold, and you know no more than before.`, fx: [st('warmth', -6)] },
          { w: 30, text: `As the last ember goes dark, grey moths come down out of the firs and settle on the stones. Each wing has one red spot. Nobody comes.`, fx: [cue('moths'), st('warmth', -6), st('mind', 2)] },
          { w: 25, mods: [BLIND], text: `Someone comes and sits by the fire with their back to you. They do not feed it and they do not turn round. You crawl away on your hands and knees.`, fx: [cue('figure'), st('warmth', -6), st('mind', -5), tense(10)] },
        ],
      },
      {
        label: 'Call out', if: [daylight()],
        text: `"Is anyone there?" Your voice carries a little way into the trees. A jay screeches back. Nobody else answers.`,
        fx: [st('mind', -1)],
      },
      {
        label: 'Call out', if: [afterDark()], risk: 'uncertain',
        text: `"Is anyone there?" Then a name comes out of your mouth after it, whole, a name you did not know you knew. The embers dim. All round you the trees have gone silent.`,
        fx: [set('named_outdoors'), tense(12), st('mind', -4), snd('silence')],
      },
      { label: 'Go on quietly', text: `You leave the camp as you found it. It belongs to someone.` },
    ],
  },
  {
    id: 'travel.mossback', trig: 'travel', cat: 'wild', beats: ['unease', 'suspense'], w: 2, cd: 12,
    route: ['deep', 'forest'], kind: 'deepforest',
    text: [
      { if: [flag('travel_saw_mossback')], t: `A boulder across the path, coated with moss. You know this path. You remember what you saw the last time a stone lay where no stone had been.` },
      { t: `A boulder sits square across the path, high as your chest, coated with moss. You have walked this way before. There was no boulder. The ferns beneath it are still green, pressed flat.` },
    ],
    choices: [
      {
        label: 'Raise the blue lantern', if: [hasTag('bluelight')],
        text: `In the blue light the moss lifts and settles, very slowly, the length of a long breath. Something under the moss is asleep.`,
        fx: [set('travel_saw_mossback'), note('travel_mossback'), snd('breath'), tense(8)], goto: 'travel.mossback_seen',
      },
      { label: 'Go round through the thicket', time: 35, text: `Thorn bushes and hazel, a wide slow circle. When you rejoin the path you do not look back along it.`, fx: [st('rest', -4)] },
      {
        label: 'Climb over it', risk: 'desperate', time: 5,
        outcomes: [
          { w: 35, mods: [LIT], text: `The moss is deep and warm under your palms. You are over in three moves. Behind you comes a long, low sound, like air let out of a bellows.`, fx: [st('mind', -3), tense(6)] },
          { w: 40, mods: [BLIND], text: `It moves under you. Not a rock shifting: a shoulder. You are thrown clear and land badly, and you lie still until the ground stops moving.`, fx: [hurt('sprain'), st('health', -8), st('mind', -8), set('travel_saw_mossback'), note('travel_mossback'), cue('shake'), tense(14)] },
          { w: 20, mods: [BLIND], text: `It rolls. You are thrown against a trunk and everything goes white. When you can see again, the path is clear. Whatever lay there has gone into the trees without breaking a twig.`, fx: [hurt('concussion'), st('health', -14), st('mind', -8), set('travel_saw_mossback'), note('travel_mossback'), cue('shake'), tense(14)] },
          { w: 5, mods: [BLIND], text: `It rolls over slowly, like a sleeper turning in bed. You are on the wrong side of it.`, fx: [cue('shake'), die('Crushed beneath the stone that lay across the path.')] },
        ],
      },
      {
        label: 'Wait and watch it', time: 45,
        outcomes: [
          { w: 60, text: `You sit on a root and watch the stone for most of an hour. It stays a stone. When you stand, your legs are stiff, and you climb round it by the bank.`, fx: [st('warmth', -5)] },
          { w: 40, text: `You look away to ease your neck. When you look back the path is empty, and the flattened ferns are slowly standing up again.`, fx: [st('warmth', -5), st('mind', -4), set('travel_saw_mossback'), note('travel_mossback'), tense(8)] },
        ],
      },
    ],
    sub: [
      {
        id: 'travel.mossback_seen',
        text: `It breathes. You stand in the path with the lantern raised, and it breathes.`,
        choices: [
          { label: 'Go a long way round, quietly', time: 45, text: `You give it more room than you have ever given anything, and you do not break a single twig.`, fx: [st('rest', -4)] },
          { label: 'Turn the lantern down and wait', time: 60, text: `In the ordinary dark it looks like a boulder again. After an hour it is gone. You did not hear it go.`, fx: [st('warmth', -6), st('mind', -3)] },
        ],
      },
    ],
  },
  {
    id: 'travel.flooded_crossing', trig: 'travel', cat: 'wild', beats: ['danger', 'suspense'], w: 6, cd: 5,
    route: ['water'], kind: 'water', when: [wx('rain', 'downpour', 'storm', 'drizzle')],
    text: `The stream has come up over the stepping stones. Brown water, fast, carrying leaves and a fence post. The far bank is twelve metres away.`,
    choices: [
      {
        label: 'Wade across', risk: 'risky', time: 10,
        outcomes: [
          { w: 55, mods: [LIT, STAFF], text: `Thigh deep and so cold your legs go numb. You lean into the current, feel for each stone, and come out the other side shaking.`, fx: [st('warmth', -10)] },
          { w: 30, mods: [BLIND], text: `The bed drops away. You go under once, come up against a root and haul yourself out. Everything you wear is soaked.`, fx: [st('warmth', -20), st('health', -4), hurt('chill')] },
          { w: 15, mods: [BLIND], text: `A stone turns under your boot and your ankle turns with it. You reach the far bank on three limbs.`, fx: [st('warmth', -14), hurt('sprain')] },
        ],
      },
      {
        label: 'Lay boards across the narrows', needs: [hasTag('plank', 2)], hint: 'Two good boards would span the narrow place.', time: 20,
        text: `Two boards from rock to rock, wedged with stones. They bow under you and hold. You leave them for the way back, or for whoever comes next.`,
        fx: [takeTag('plank', 2), st('mind', 2)],
      },
      {
        label: 'Drag fallen wood into a crossing', time: 60,
        text: `An hour of hauling wet branches. What you build is ugly and shifts underfoot, but you cross with only your boots wet.`,
        fx: [st('rest', -8), st('warmth', -3)],
      },
      { label: 'Go the long way, up to the ford', time: 50, text: `Upstream, where the water spreads thin over gravel. It costs you most of an hour and wet boots.`, fx: [st('rest', -4), st('warmth', -3)] },
    ],
  },
  {
    id: 'travel.tall_quiet', trig: 'travel', cat: 'wild', beats: ['unease', 'suspense'], w: 3, cd: 8,
    when: [wx('still')], kind: 'deepforest',
    onEnter: [cue('figure'), snd('silence'), tense(6)],
    text: [
      { if: [flag('travel_saw_tall')], t: `No wind. No birds. Between two trunks ahead stands the tall figure again. Last time it was off to one side. This time it stands square across your path, facing you.` },
      { if: [lowMind()], t: `No wind. No birds. Between two trunks ahead, a figure, too tall, not moving. You realise it has been there each time you looked up.` },
      { t: `No wind. No birds. Between two trunks ahead stands a figure, narrow and too tall. It does not shift its weight. You cannot see it breathe.` },
    ],
    choices: [
      {
        label: 'Hide and wait', time: 30,
        outcomes: [
          { w: 55, text: `You crouch in the ferns and count to a thousand. When you raise your head there are the two trunks, and nothing between them.`, fx: [st('mind', -3), set('travel_saw_tall'), note('travel_tall_quiet')] },
          { w: 45, mods: [BLIND], text: `You look again. It stands between two nearer trunks. You did not see it move or hear it move. Somewhere a leaf falls.`, fx: [st('mind', -8), tense(10), set('travel_saw_tall'), note('travel_tall_quiet')] },
        ],
      },
      { label: 'Go round, keeping it in sight', time: 40, text: `You walk a long arc through the trees, never turning your back on it. From every side, you see it from the front.`, fx: [st('mind', -5), set('travel_saw_tall'), note('travel_tall_quiet')] },
      {
        label: 'Walk on without looking', risk: 'uncertain',
        outcomes: [
          { w: 70, mods: [LIT], text: `Eyes on your boots. Forty steps. Fifty. On your left the air turns cold, like the air from an open cellar. Then a blackbird starts up and the cold is gone.`, fx: [st('mind', -3), tense(-4), set('travel_saw_tall'), note('travel_tall_quiet')] },
          { w: 30, mods: [BLIND], text: `Eyes on your boots. The path takes you between two trunks. Only afterwards do you realise which two. Your hands will not stop shaking.`, fx: [st('mind', -10), st('warmth', -6), tense(10), set('travel_saw_tall'), note('travel_tall_quiet')] },
        ],
      },
    ],
  },

  // ------------------------------------------------------- traces of people
  {
    id: 'travel.belongings_trail', trig: 'travel', cat: 'human', beats: ['unease', 'curiosity'], w: 4, once: true,
    text: `A glove on the path. Further on, a scarf. A shoe with its laces tied. The other shoe. A wristwatch laid on a flat stone. Then leaf litter, unmarked, in every direction.`,
    choices: [
      { label: 'Gather up what is useful', time: 10, text: `You pick them up in the order they were put down. It feels like undressing someone. The watch has stopped.`, fx: [give('gloves'), give('headscarf'), give('cloth'), st('mind', -3)] },
      {
        label: 'Look for where the trail goes on', time: 25,
        outcomes: [
          { w: 70, text: `You search the ground in widening circles. No print, no broken stem. The trail just ends.`, fx: [st('mind', -3), tense(4)] },
          { w: 30, text: `Thirty paces off the path, a coat hangs neatly on a branch, buttoned to the neck. Nobody in it. You take what was in the pockets.`, fx: [loot('trade', 1), st('mind', -4), tense(5)] },
        ],
      },
      { label: 'Leave them as they were laid', text: `You step over each thing in turn. Someone set them down carefully, and you leave them that way.`, fx: [st('mind', 2)] },
    ],
  },
  {
    id: 'travel.lit_cart', trig: 'travel', cat: 'human', beats: ['curiosity', 'unease'], w: 4, cd: 15,
    route: ['road', 'village'],
    text: [
      { if: [afterDark()], t: `A light on the road ahead. A hay cart in the ruts, shafts on the ground, no horse. The lantern on its hook is burning. The glass is clean.` },
      { t: `A hay cart stands in the ruts, shafts on the ground, no horse. The lantern on its hook is lit, its flame pale against the grey of the day. The glass is clean and the oil is full.` },
    ],
    onEnter: [cue('lightfar')],
    choices: [
      { label: 'Search the cart', time: 15, text: `The hay has gone black at the bottom. Under the seat are a few things wrapped in sacking, packed for a journey that stopped here.`, fx: [loot('farm', 1), loot('junk', 1)] },
      { label: 'Pour off the oil', time: 5, text: `You tip the oil into your flask. The flame shrinks on the wet wick, holds a moment, and goes out.`, fx: [give('lamp_oil'), st('mind', -3), tense(5)] },
      { label: 'Leave it burning', text: `Someone lit it for someone. You walk on, and for a long time you can see the small light behind you on the road.`, fx: [st('mind', 4), tense(-3)] },
    ],
  },
  {
    id: 'travel.notched_tree', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 5, cd: 4,
    // the first six trees are a mystery; once you know the hearth-houses, the trees on the way home are a road
    when: [any(v('travel_notches', '<', 6), all(flag('know_hearth_houses'), leg('home')))],
    text: [
      { if: [flag('travel_keepers_path')], t: `Another ringed tree: nine notches, one cut deeper than the rest. You know what the deep one is for now. It points towards your cabin.` },
      { if: [v('travel_notches', '>=', 2)], t: `Another one. A fir this time, cut at eye height: nine notches in a ring, the sap long dried. One of the nine is cut deeper than the rest.` },
      { t: `An old beech by the path has been cut at eye height. Nine notches in a ring, each a thumb long, healed over grey. Someone took care to space them evenly.` },
    ],
    onEnter: [inc('travel_notches'), note('travel_nine_notches')],
    choices: [
      {
        label: 'Put your hand to it',
        text: [
          { if: [flag('know_hearth_houses')], t: `Nine. Nine houses, nine fires. The deep notch is the ninth, and it points downhill like a finger.` },
          { t: `The cuts are smooth, old and deliberate. Your fingers find the ninth without looking. It is deeper than the others and points downhill.` },
        ],
        fx: [st('mind', 1)],
      },
      {
        label: 'Follow where the deep notch points', if: [flag('know_hearth_houses'), leg('home')], time: 20,
        text: `Twenty paces on there is another ringed tree, then another, each deep notch aimed at the next. The path between them is worn smooth and runs straight over the ridges. It cuts off most of the long way round.`,
        fx: [set('travel_keepers_path'), note('travel_keepers_path'), st('mind', 3), tense(-4), shortcut()],
      },
      { label: 'Look for others nearby', time: 20, text: `None in sight. But the path here is worn deeper than a path this small should be, as if someone walked it every evening for years.`, fx: [st('mind', -1)] },
      { label: 'Walk on', text: `A mark on a tree. Foresters mark trees. You tell yourself that for some way down the path.` },
    ],
  },
  {
    id: 'travel.bird_exodus', trig: 'travel', cat: 'wild', beats: ['unease', 'suspense'], w: 4, cd: 10,
    when: [daylight()], onEnter: [snd('birds'), tense(5)],
    text: `The whole forest lifts at once. Thrushes, jays, crows, finches, thousands of them, pour over your head towards the open valley. The noise is enormous. Then they are gone, and there is no sound at all.`,
    choices: [
      { label: 'Stand and listen', time: 10, text: `Nothing. Not one wingbeat. You can hear your collar rub against your neck. After some minutes a single wren starts singing again.`, fx: [st('mind', -3), snd('silence')] },
      { label: 'Look back the way they came from', text: `Only trees, standing close. Every bird in the forest left from that direction, and you are walking with your back to it.`, fx: [st('mind', -4), tense(6)] },
      { label: 'Go the way the birds went, quickly', time: 5, text: `You walk fast, but you do not run.`, fx: [st('rest', -3), tense(2)] },
    ],
  },
  {
    id: 'travel.music', trig: 'travel', cat: 'wild', beats: ['curiosity', 'unease'], w: 3, cd: 12,
    onEnter: [snd('whistle')],
    text: `A flute: a shepherd's fluier, playing a slow doina close by. It comes from the rock slope above you, where there is no grass, no sheepfold, and no way up.`,
    choices: [
      {
        label: 'Follow it', time: 30,
        outcomes: [
          { w: 55, text: `Each time you think you are close, it is further up. At the foot of the rock slope it stops in the middle of a phrase. The last note does not echo.`, fx: [st('mind', -3), tense(4), note('travel_music')] },
          { w: 45, if: [noflag('travel_flute_found')], text: `On a flat stone at the foot of the rock slope lies a fluier of elder wood. Nobody is near. The mouthpiece is still warm.`, fx: [give('shepherd_flute'), set('travel_flute_found'), st('mind', -2), tense(5), note('travel_music')] },
        ],
      },
      { label: 'Stand and listen', time: 10, text: `It is a good tune, well played, one an old woman in the village might hum. You notice you are breathing in time with it.`, fx: [st('mind', 4), note('travel_music')] },
      { label: 'Hum the tune back', risk: 'uncertain', text: `Three notes in, the flute stops. You stop too. Nothing plays again, and the slope stays silent for as long as you stand there.`, fx: [st('mind', -4), tense(8), note('travel_music')] },
    ],
  },
  {
    id: 'travel.rucksack', trig: 'travel', cat: 'human', beats: ['discovery', 'curiosity'], w: 3, cd: 6,
    when: [daylight(), noflag('travel_rucksack_done')],
    text: `A canvas rucksack is propped against a milestone, buckled shut, dry and clean. It looks as if someone put it down a moment ago.`,
    choices: [
      {
        label: 'Open it', once: true, time: 10,
        text: `Bread, still soft, beside a tin rusted through. A man's razor. A girl's hair ribbon. A summer shirt and winter mittens. An identity card with the photograph cut neatly out.`,
        fx: [give('id_card'), give('bread'), give('mittens'), give('cloth'), set('travel_rucksack_done'), note('travel_rucksack'), st('mind', -2)],
      },
      { label: 'Wait a while for its owner', time: 30, text: `You sit on the milestone for half an hour. Nobody comes up the path or down it.`, fx: [st('warmth', -4)] },
      { label: 'Leave it', text: `Someone may come back for it. You would want yours left alone.` },
    ],
  },
  {
    id: 'travel.own_prints', trig: 'travel', cat: 'human', beats: ['unease', 'curiosity'], w: 3, cd: 14,
    when: [daylight(), wx('rain', 'drizzle', 'mist', 'overcast', 'snow', 'mild', 'clear')],
    text: [
      { if: [wx('snow'), noflag('travel_own_prints')], t: `Boot prints in the new snow, fresh, the edges still sharp. They come towards you and pass you by. You set your foot in one. It fits exactly.` },
      { if: [flag('travel_own_prints')], t: `Boot prints again, fresh, coming towards you and passing by. You do not need to set your foot in one. You already know it will fit.` },
      { t: `Boot prints in the soft ground, fresh, the edges still sharp. They come towards you and pass you by. You set your foot in one. It fits exactly.` },
    ],
    onEnter: [note('travel_own_prints'), set('travel_own_prints')],
    choices: [
      { label: 'Compare the sole', text: `The same worn heel. The same split at the welt, on the same side. You have not walked this stretch today. You are nearly sure.`, fx: [st('mind', -5), tense(5)] },
      {
        label: 'Follow them back the way they go', time: 30,
        outcomes: [
          { w: 60, text: `They keep to the path for a quarter of an hour, steady and unhurried. Then there is one last print, and clean ground beyond it.`, fx: [st('mind', -5), tense(6)] },
          { w: 40, text: `They lead to a fallen trunk where someone sat. The moss is pressed flat. Beside it lie a few whole hazelnuts and a heap of shells, cracked the way you crack them.`, fx: [st('mind', -4), give('hazelnuts'), tense(4)] },
        ],
      },
      { label: 'Walk on, the other way', text: `You go on. For a while the path holds both sets of prints, yours going one way and the others going back.`, fx: [st('mind', -2)] },
    ],
  },
  {
    id: 'travel.hunter_cache', trig: 'travel', cat: 'human', beats: ['discovery', 'relief'], w: 3, once: true,
    when: [daylight()],
    route: ['forest', 'deep', 'ridge'],
    text: `Three stones stacked where no stones fall. Beneath the bottom one, a biscuit tin wrapped in oilcloth. A hunter's cache, laid in for a bad day.`,
    choices: [
      { label: 'Take what is in it', time: 5, text: `Dried meat, cartridges in a sock, matches sealed in wax, a twist of medicine. You put the empty tin back under its stones. Whoever laid it in will have a worse day for this.`, fx: [give('dried_meat', 2), give('cartridge', 2), give('matches', 4), loot('medicine', 1), st('mind', -2)] },
      { label: 'Take half, and leave the rest', time: 5, text: `Half the meat, half the matches, one cartridge. You wrap the tin as carefully as you found it and set the stones back.`, fx: [give('dried_meat', 1), give('matches', 2), give('cartridge', 1), st('mind', 3)] },
      { label: 'Leave it sealed', text: `You set the top stone straight. Someone planned ahead here, and you leave their plan alone.`, fx: [st('mind', 3)] },
    ],
  },
  {
    id: 'travel.snare', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 4, cd: 10,
    route: ['forest', 'deep'],
    text: [
      { if: [flag('travel_robbed_snare')], t: `Another wire snare on a hare run, and a hare in it, alive. This time a strip of red rag is tied to the stake. Whoever walks this line found the last one robbed.` },
      { t: `A wire snare on a hare run, pegged with a freshly cut hazel stake. Not yours. There is a hare in it, alive, lying very flat, one eye turned up at you.` },
    ],
    choices: [
      { label: 'Kill it and take it', time: 10, text: `It is quick, at least. You reset the wire as you found it. Whoever walks this line will find a few hairs and know.`, fx: [give('raw_meat', 2), give('bone'), st('mind', -2), set('travel_robbed_snare')] },
      { label: 'Take the hare and the wire too', time: 10, text: `Meat and a good snare. You pull the stake and scuff the run with your boot to hide what you did.`, fx: [give('raw_meat', 2), give('bone'), give('snare'), st('mind', -4), set('travel_robbed_snare')] },
      { label: 'Let it go and spring the snare empty', time: 5, text: `It kicks once in your hands, hard, and is gone. You close the loop on nothing. Whoever set it will come to check and find it empty.`, fx: [st('mind', 4)] },
      { label: 'Leave it as it is', text: `Not your snare, not your hare. But someone set it within the last day, and that is worth knowing.`, fx: [st('mind', 1)] },
    ],
  },
  {
    id: 'travel.stranger_road', trig: 'travel', cat: 'human', beats: ['curiosity', 'unease'], w: 3, cd: 20,
    when: [daylight(), noflag('travel_road_warning')],
    text: `A woman in a black headscarf, leading a goat on a rope, stops ten paces off and keeps that distance. "You go by the forestry road? By day, go. By night you do not set one foot on it."`,
    choices: [
      { label: '"Why not?"', text: `"My husband asked why." She tugs the rope. "He heard his mother on that road. His mother is in the churchyard." The goat looks at you longer than she does.`, fx: [set('travel_road_warning'), note('travel_road_warning'), tense(3)] },
      { label: '"Where do you live?"', text: `"Where there is a fire." She will say no more about it. "Not at night. Not even if it calls you kindly. Say you heard me." She backs away up the path and does not turn round until the bend.`, fx: [set('travel_road_warning'), note('travel_road_warning')] },
      { label: 'Nod and let her pass', text: `She passes on the far side of the path. The goat's bell has been stuffed with wool. You only notice after they have gone.`, fx: [set('travel_road_warning'), note('travel_road_warning'), st('mind', 1)] },
    ],
  },
  {
    id: 'travel.night_road', trig: 'travel', cat: 'wild', beats: ['suspense', 'unease'], w: 4, cd: 7,
    route: ['road'], when: [phase('evening', 'night')], onEnter: [snd('steps'), tense(6)],
    text: [
      { if: [flag('travel_road_warning')], t: `Steps on the road behind you, keeping your pace. They stop when you stop. The woman with the goat warned you about this road.` },
      { t: `Steps on the road behind you, keeping your pace exactly. They stop when you stop. They start a half-beat after you start.` },
    ],
    choices: [
      { label: 'Do not turn. Keep walking.', text: `You walk. They walk. Where the road meets the trees there is only one set of steps again. You do not know which set stopped.`, fx: [st('mind', -4), tense(4)] },
      {
        label: 'Step off into the ditch and wait', time: 20,
        outcomes: [
          { w: 60, mods: [LIT], text: `You crouch in cold ferns. The steps come level with you and go by. Nobody goes by with them. They fade uphill.`, fx: [st('warmth', -5), st('mind', -3)] },
          { w: 40, mods: [BLIND], text: `You crouch in cold ferns. The steps come level with you and stop. They stay stopped for a long time. You leave through the trees, not by the road.`, fx: [st('warmth', -8), st('mind', -7), tense(8)] },
        ],
      },
      {
        label: 'Turn round', risk: 'uncertain',
        outcomes: [
          { w: 70, mods: [LIT], text: `An empty road, pale between black trees. You wait for the steps to start again. They do not.`, fx: [st('mind', -2), tense(-3)] },
          { w: 30, mods: [BLIND], text: `An empty road. Then, from the empty road, quite near, someone clears their throat, as people do before they speak. You do not wait to hear what they say.`, fx: [st('mind', -8), st('rest', -5), tense(10), snd('voice')] },
        ],
      },
    ],
  },
  {
    id: 'travel.dead_man', trig: 'travel', cat: 'human', beats: ['discovery', 'unease'], w: 2, once: true,
    when: [daylight()],
    route: ['forest', 'deep', 'ridge'],
    text: `A man sits against an oak with his legs out straight and his hat in his lap. He has been dead for weeks. A folded paper shows in his breast pocket.`,
    choices: [
      {
        label: 'Read the letter', time: 10,
        text: `Pencil, steady. "Kept my fire four nights. Wood is gone. On the fourth my brother called me from the trees, by name. My brother is buried at Brașov. I am not going to answer. I am going to sit."`,
        fx: [note('travel_dead_letter'), st('mind', -3)], goto: 'travel.dead_man_after',
      },
      { label: 'Walk on quickly', text: `You give him the width of the path and keep your eyes on the far trees.`, fx: [st('mind', -2)] },
    ],
    sub: [
      {
        id: 'travel.dead_man_after',
        text: `You put the letter back where it was. He kept his fire as long as he could, and he did not answer. His boots are better than yours.`,
        choices: [
          { label: 'Go through his pockets', time: 10, text: `A knife, a tobacco pouch, two matches in a tin. You say sorry aloud, quietly, and without using a name.`, fx: [give('folding_knife'), give('tobacco'), give('matches', 2), st('mind', -4)] },
          { label: 'Cover him with fir branches', time: 25, text: `It is not a grave, but it is what you can do. You lay the last branch over his hat and stand a moment with your head bowed.`, fx: [st('mind', 5), tense(-4)] },
          { label: 'Leave him as he chose to sit', text: `He chose the tree and the view. You leave him both.`, fx: [st('mind', 1)] },
        ],
      },
    ],
  },
  {
    id: 'travel.moth_jar', trig: 'travel', cat: 'quiet', beats: ['curiosity', 'discovery'], w: 2, cd: 8,
    when: [noflag('travel_moth_jar_taken')],
    text: `A preserving jar on a stump, its lid punched with nail holes. Inside are three grey moths, each wing marked with a red spot like a coal seen through ash. Someone set it down gently.`,
    onEnter: [cue('moths')],
    choices: [
      { label: 'Take the jar', once: true, text: `They do not flutter when you lift it. All three walk round the glass to the same side, the side that faces your cabin.`, fx: [give('moth_jar'), set('travel_moth_jar_taken'), st('mind', 2)] },
      { label: 'Lift the lid and let them go', text: `You hold the jar open. They climb to the rim and stay there. After a while you put the lid back on and set the jar down where it was.`, fx: [st('mind', 1)] },
      { label: 'Leave it on the stump', text: `Someone meant to come back for it.` },
    ],
  },
  {
    id: 'travel.troita', trig: 'travel', cat: 'human', beats: ['curiosity', 'comfort'], w: 4, cd: 10,
    route: ['road', 'village', 'forest'], when: [season('firstsnow', 'winter'), wx('frost', 'clear', 'still')],
    text: `A wooden troiță at the fork, its little shingled roof white with frost. In the jar at the foot of the cross: marigolds. Fresh. The stems are still wet.`,
    onEnter: [note('travel_troita')],
    choices: [
      { label: 'Leave a candle stub and light it', needs: [has('candle_stub'), canLight()], hint: 'You would need a candle stub and a way to light it.', time: 5, text: `The flame stands straight in the cold. In its light the painted face under the roof looks less tired.`, fx: [take('candle_stub'), st('mind', 7), tense(-6)] },
      { label: 'Stand a moment, then go on', text: `You take your hat off without thinking. Somebody still tends this. Somebody walks here with flowers, in winter, from somewhere.`, fx: [st('mind', 4), tense(-2)] },
      { label: 'Look for the footprints of whoever came', time: 10, text: `Frost all round, unbroken, a day old at least. Your prints are the only ones. The water in the jar has not frozen.`, fx: [st('mind', -2), tense(3)] },
    ],
  },
  {
    id: 'travel.second_smoke', trig: 'travel', cat: 'human', beats: ['curiosity', 'discovery'], w: 4, cd: 9,
    when: [daylight(), wx('clear', 'frost', 'mild', 'overcast', 'still')],
    text: [
      { if: [flag('travel_smoke_bearing')], t: `Across the valley the thin column of smoke stands again, on the bearing you took last time. Whoever it is, they are still keeping their fire.` },
      { if: [flag('know_hearth_houses')], t: `Across the valley, above the firs, a second column of smoke stands thin and straight. Not yours. You count the hearth-houses on your fingers.` },
      { t: `Across the valley, above the firs, a column of smoke stands thin and straight. Chimney smoke, well fed. It is not yours. Somebody else has a fire.` },
    ],
    onEnter: [cue('lightfar'), note('travel_second_smoke')],
    choices: [
      {
        label: 'Watch it a while', time: 15,
        outcomes: [
          { w: 60, text: `It thickens, as if someone laid on a fresh log. Two hours' walk away, someone is looking after a fire. It cheers you more than you expected.`, fx: [st('mind', 6), tense(-4)] },
          { w: 40, text: `It thins as you watch, and stops. You wait for it to rise again. It does not.`, fx: [st('mind', -3)] },
        ],
      },
      { label: 'Take a bearing on it', if: [noflag('travel_smoke_bearing')], needs: [hasTag('compass')], hint: 'A compass would fix where it rises from.', time: 5, text: `You line it up with the far ridge and read the needle. Now you could find it again from here.`, fx: [st('mind', 5), set('travel_smoke_bearing')] },
      { label: 'Go on', text: `You walk on. Now and then you look back at the thin grey line.`, fx: [st('mind', 2)] },
    ],
  },
  {
    id: 'travel.sleepers_hum', trig: 'travel', cat: 'wild', beats: ['unease', 'curiosity'], w: 5, cd: 8,
    route: ['rail'], kind: 'rail',
    text: `The rails are humming. You feel it through your boots before you hear it: one long low note, as before a train. The rails are red with rust and the signal arm is down.`,
    choices: [
      {
        label: 'Put your ear to the rail',
        text: [
          { if: [flag('know_0309')], t: `Cold iron. Under the hum, very far off, wheels go over points. You know which train this is. It is not due for hours.` },
          { t: `Cold iron. Under the hum, very far off, something regular: wheels over points, or a voice reading a list. It comes no nearer, and it does not fade.` },
        ],
        fx: [st('mind', -4), tense(5), snd('train')],
      },
      { label: 'Step off the line and wait', time: 20, text: `You stand in the nettles below the embankment. The hum builds, passes, and fades up the line, as a train would. The weeds between the rails do not stir.`, fx: [st('mind', -2), snd('train')] },
      { label: 'Keep walking on the ballast', text: `You stay off the rails. The note follows under your feet as far as the next bend, and then it is gone.`, fx: [st('mind', -1)] },
    ],
  },

  // ---------------------------------------------------------------- animals
  {
    id: 'travel.wolves', trig: 'travel', cat: 'wild', beats: ['danger', 'suspense'], w: 4, cd: 7,
    route: ['forest', 'deep', 'ridge', 'marsh'], onEnter: [cue('eyes'), tense(8)],
    text: [
      { if: [dark()], t: `Something keeps pace with you, off to the left. Then on the right as well. Three pairs of eyes, low, catching what light there is. They are in no hurry.` },
      { t: `Three wolves, grey against grey trunks, keep pace with you fifty metres off. They stop when you stop. The lead wolf sits down and watches you.` },
    ],
    choices: [
      {
        label: 'Raise your light and stand your ground', needs: [hasTag('light')], hint: 'You carry no light.', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 80, mods: [{ if: [hasTag('flame')], mul: 2 }, ARMED], text: `You hold the light high and make yourself tall. They come to the edge of it and no further. One by one they turn their heads away and go.`, fx: [st('mind', 2), tense(-4)] },
          { w: 20, text: `The lead wolf walks into the light, looks at you, and walks out again. The others follow it. They were only looking you over.`, fx: [st('mind', -5), tense(4)] },
        ],
      },
      {
        label: 'Hold your weapon out and stand firm', if: [armed(2)], risk: 'uncertain', time: 10,
        outcomes: [
          { w: 80, mods: [{ if: [armed(3)], mul: 1.5 }], text: `You hold it out in front of you and do not step back. The lead wolf looks at what you hold, then at you. It gets up and leads the others away between the trunks.`, fx: [st('mind', 2), tense(-4)] },
          { w: 20, mods: [BLIND], text: `They spread out, and one tests your left side. You swing hard and catch it across the shoulder. It yelps, and they all fall back into the trees.`, fx: [st('mind', -3), st('rest', -4), tense(6)] },
        ],
      },
      {
        label: 'Shout and beat a stick on a trunk', risk: 'uncertain',
        outcomes: [
          { w: 70, mods: [ARMED], text: `Your voice cracks through the wood. They flinch, wheel, and are gone between the trunks. The echo takes a long time to die.`, fx: [tense(3)] },
          { w: 30, mods: [BLIND], text: `They draw off, but not far. For the rest of the way you see grey movement at the edge of sight, keeping pace with you.`, fx: [st('mind', -6), st('rest', -4), tense(8)] },
        ],
      },
      {
        label: 'Back away slowly, facing them', risk: 'uncertain', time: 25,
        outcomes: [
          { w: 75, mods: [LIT, ARMED], text: `Step by step, never turning. After a while there are two, then one, then only trees. You go on walking backwards a little longer.`, fx: [st('rest', -3)] },
          { w: 25, mods: [BLIND], text: `A root takes your heel. You go down hard and they are suddenly much nearer. You come up shouting with a branch in your fist and they scatter.`, fx: [hurt('sprain'), st('mind', -5), tense(8)] },
        ],
      },
      {
        label: 'Run', risk: 'risky',
        outcomes: [
          { w: 45, mods: [LIT], text: `You run until your lungs burn. Nothing follows. They were only curious.`, fx: [st('rest', -10), st('mind', -3)] },
          { w: 35, text: `Running is what prey does. Teeth close on your forearm through the sleeve. You swing your pack, hit it, and it lets go. They let you leave after that.`, fx: [hurt('bite'), st('health', -8), st('rest', -8), st('mind', -6), tense(10)] },
          { w: 20, mods: [BLIND], text: `You do not see the bank. You fall the height of a man into wet leaves, your ankle folded under you. Above, three heads look over the edge, and pull back.`, fx: [hurt('sprain'), st('health', -6), st('rest', -6), st('mind', -5), tense(8)] },
        ],
      },
      {
        label: 'Fire into the air', if: [hasTag('gun')], needs: [has('cartridge')], hint: 'The rifle is empty.',
        text: `The shot goes out across the whole valley and comes back twice. The wolves are gone. Everything else in the forest now knows exactly where you are.`,
        fx: [take('cartridge'), snd('crack'), wearTool('gun', 1), tense(5)],
      },
    ],
  },
  {
    id: 'travel.boar', trig: 'travel', cat: 'wild', beats: ['danger'], w: 4, cd: 8,
    route: ['forest', 'deep', 'marsh'],
    text: `A boar stands across the path, black and bristled, its breath steaming. The ground around it is ploughed up like a field. It lifts its head and looks at you.`,
    choices: [
      {
        label: 'Stand quite still', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 75, mods: [LIT], text: `You keep still. It snorts, sniffs the air, and goes back to rooting. After some minutes it wanders off, stiff-legged.`, fx: [st('mind', 1)] },
          { w: 25, mods: [BLIND], text: `It charges. You get most of the way behind a trunk. A tusk opens your trouser leg and the calf under it, and then it is past and gone.`, fx: [hurt('cut'), st('health', -8), tense(8)] },
        ],
      },
      {
        label: 'Hold your weapon out and stand firm', if: [armed(2)], risk: 'uncertain', time: 5,
        outcomes: [
          { w: 70, mods: [{ if: [armed(3)], mul: 1.5 }], text: `You plant your feet and hold the point towards it. It huffs and lowers its head, then turns and crashes off into the hazel.`, fx: [st('mind', 2), tense(-2)] },
          { w: 30, mods: [BLIND], text: `It comes anyway. You catch it on the shoulder as it passes and are spun round. It does not come back, but your arm aches to the elbow.`, fx: [st('health', -3), st('rest', -3), tense(6)] },
        ],
      },
      {
        label: 'Shout and wave it off', risk: 'risky',
        outcomes: [
          { w: 55, mods: [ARMED], text: `It starts, wheels, and crashes away through the hazel, a great weight moving surprisingly fast.`, fx: [tense(2)] },
          { w: 45, mods: [BLIND], text: `It comes straight at the noise. You are knocked flat and trodden on, and it is gone before you finish falling.`, fx: [hurt('cut'), st('health', -12), st('mind', -4), tense(10)] },
        ],
      },
      { label: 'Climb the nearest tree and wait', time: 40, text: `It roots beneath you for half an hour, grunting to itself. You get cold and stiff, and learn a good deal about how a boar eats.`, fx: [st('warmth', -6), st('rest', -3)] },
      {
        label: 'Shoot it', if: [hasTag('gun')], needs: [has('cartridge')], hint: 'The rifle is empty.', risk: 'uncertain', time: 40,
        outcomes: [
          { w: 70, text: `One shot, behind the shoulder. It runs twenty metres and lies down. The butchering takes longer than the dying, and the echo longer than either.`, fx: [take('cartridge'), snd('crack'), give('raw_meat', 4), give('hide'), give('bone', 2), give('tallow'), wearTool('gun', 1), tense(5)] },
          { w: 30, mods: [BLIND], text: `The shot goes wide and takes bark off a beech. The boar is gone at once. The echo goes on long after you lower the rifle.`, fx: [take('cartridge'), snd('crack'), wearTool('gun', 1), tense(6)] },
        ],
      },
    ],
  },
  {
    id: 'travel.hare', trig: 'travel', cat: 'wild', beats: ['curiosity', 'comfort'], w: 5, cd: 6,
    when: [daylight()],
    text: `A hare crouches in the open, ears flat, twenty paces from cover, and does not run. Then a shadow slides over the grass and you see why: a hawk, circling.`,
    choices: [
      {
        label: 'Throw a stone at the hare',
        outcomes: [
          { w: 30, text: `A lucky throw. The hawk screams once and slides away over the trees. You have dinner, and the hawk does not.`, fx: [give('raw_meat', 2), give('bone'), st('mind', -1)] },
          { w: 70, text: `The stone skips past. The hare bolts, the hawk dives and misses, and none of you gets anything.` },
        ],
      },
      { label: 'Clap your hands and send it to cover', text: `It bolts for the thorn bushes and gets in. The hawk tilts and drifts away along the ridge.`, fx: [st('mind', 4)] },
      { label: 'Stand and watch', time: 10, text: `The hawk dives. The hare swerves at the last instant and the talons close on grass. It is over in a second, and nothing has died.`, fx: [st('mind', 3)] },
    ],
  },

  // -------------------------------------------------------------- obstacles
  {
    id: 'travel.deadfall', trig: 'travel', cat: 'wild', beats: ['curiosity', 'danger'], w: 6, cd: 5,
    route: ['forest', 'deep', 'ridge', 'road'],
    text: `A fir has come down across the path, roots in the air, a wall of branches higher than your head. The break in the trunk is pale and smells of resin.`,
    choices: [
      {
        label: 'Climb over', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 75, mods: [LIT, STAFF], text: `Hand over hand through the branches, needles down your collar. You drop to the path on the far side, sticky with resin and scratched, but across.`, fx: [st('rest', -3)] },
          { w: 25, mods: [BLIND], text: `A dead branch snaps under your boot, and a live one rakes your forearm open as you fall through the rest.`, fx: [hurt('cut'), st('health', -5)] },
        ],
      },
      { label: 'Go round by the root plate', time: 25, text: `Through thorn bushes and over the torn earth where the roots stood. The hole they left has water in the bottom.`, fx: [st('rest', -3)] },
      {
        label: 'Cut firewood from it', needs: [hasTag('chop')], hint: 'Good dry limbs, if you had something to chop with.', time: 35,
        text: `You take the dead lower limbs, dry inside. Then you walk through the gap you have cut, with a bundle of firewood on your back.`,
        fx: [give('branches', 4), give('resin'), wearTool('chop'), st('rest', -6)],
      },
    ],
  },
  {
    id: 'travel.fog_lost', trig: 'travel', cat: 'wild', beats: ['suspense', 'unease'], w: 7, cd: 4,
    when: [wx('fog', 'mist')],
    text: [
      { if: [lowMind()], t: `The fog closes in. The path was a path, then a deer track, then nothing. Every trunk looks like the last one. You are no longer sure which way you were facing.` },
      { t: `The fog closes in. The path you were on turns into a deer track, and then into nothing. Trunks come out of the white at arm's length. Sounds come from no direction.` },
    ],
    choices: [
      { label: 'Stop and wait for it to thin', time: 60, text: `You sit with your back to a fir and listen to water dripping. After about an hour the white thins on one side, and you can see the slope again.`, fx: [st('warmth', -8), st('mind', -2)] },
      {
        label: 'Trust your feet and keep going', risk: 'risky',
        outcomes: [
          { w: 50, mods: [LIT], text: `Your feet keep to the hard ground. A hundred paces, and you are on the path again.`, fx: [time(15), st('mind', 2)] },
          { w: 35, mods: [BLIND], text: `You walk for an hour and come to a stump you recognise, because you passed it at the start. Your own boot print is in the mud beside it.`, fx: [time(60), st('mind', -7), st('rest', -6), tense(5)] },
          { w: 15, mods: [BLIND], text: `The ground is not where you put your foot. A short drop, a bad landing, and the fog still thick above you.`, fx: [time(40), hurt('sprain'), st('mind', -5)] },
        ],
      },
      { label: 'Go by the compass', needs: [hasTag('compass')], hint: 'Without a needle, one direction is as good as another.', time: 20, text: `You walk on the needle, tree to tree. The path comes back under your feet sooner than you expected.`, fx: [st('mind', 3)] },
      { label: 'Follow the sound of water downhill', time: 40, text: `Streams run down to the valley, and so do you. It is the long, wet way, but it brings you somewhere you know.`, fx: [st('warmth', -5), st('rest', -4)] },
    ],
  },
  {
    id: 'travel.black_ice', trig: 'travel', cat: 'wild', beats: ['danger'], w: 6, cd: 4,
    route: ['ridge'], when: [any(season('firstsnow', 'winter'), wx('frost', 'snow'))],
    text: `The ridge path has glazed over. Black ice on bare rock, forty metres of it, tilted towards the drop. It shines like a wet road and gives nothing to the boot.`,
    choices: [
      {
        label: 'Walk it', risk: 'risky', time: 5,
        outcomes: [
          { w: 55, mods: [LIT, STAFF], text: `Flat feet, short steps, holding your breath the whole way. When you reach the far end you let it out in a cloud.`, fx: [st('mind', 1)] },
          { w: 45, mods: [BLIND], text: `Your feet go out from under you. You slide three metres, catch a juniper root, and feel your ankle turn under you.`, fx: [hurt('sprain'), st('health', -6), st('mind', -4)] },
        ],
      },
      { label: 'Cross on hands and knees', time: 30, text: `Slow, undignified, and bitterly cold through the knees of your trousers. You reach the far side with your ankles whole and your palms burning.`, fx: [st('warmth', -7)] },
      { label: 'Scatter ash for grip', needs: [hasTag('ash')], hint: 'A handful of fireplace ash would give the ice some grip.', time: 10, text: `You throw a line of grey ash across the black ice, and your boots bite. People here have trusted a line of ash for a long time. Here, at least, it works.`, fx: [takeTag('ash'), st('mind', 2)] },
      { label: 'Drop below the ridge and go round', time: 45, text: `Down through the dwarf pine and up again beyond the ice. Twice the distance, but on snow that holds your boots.`, fx: [st('rest', -6)] },
    ],
  },
  {
    id: 'travel.footbridge', trig: 'travel', cat: 'wild', beats: ['danger', 'curiosity'], w: 5, cd: 9,
    route: ['water'], kind: 'water',
    text: `The footbridge has fallen into the stream. Two cables still span the gap, with six planks hanging from them. The rest lie below among the rocks, already green.`,
    choices: [
      {
        label: 'Cross on the cables', risk: 'risky', time: 10,
        outcomes: [
          { w: 55, mods: [LIT, { if: [hasTag('rope')], mul: 1.5 }], text: `Feet on the low cable, hands on the high one, the whole thing swinging under you. You get across in the end.`, fx: [st('rest', -4)] },
          { w: 30, mods: [BLIND], text: `A strand parts with a twang. You drop waist deep into the stream and wade the rest, swearing through your teeth.`, fx: [st('warmth', -16), hurt('chill')] },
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
    text: `The trees fall away and the whole valley lies below: the river like a dropped thread, the village roofs, the straight line of the railway. It looks quiet from up here.`,
    choices: [
      { label: 'Sit and look', time: 15, text: `You eat nothing, think of nothing, and watch cloud shadows cross the forest. When you stand, you feel lighter.`, fx: [st('mind', 8), st('rest', 3), tense(-6)] },
      {
        label: 'Pick out the way you have come', time: 5,
        text: [
          { if: [leg('home')], t: `There: the dark fold where the cabin sits. Further than you thought. You walked all that to get here, and now you are walking it back.` },
          { t: `There: the dark fold where the cabin sits. Further than you thought. You have walked all that, and you can walk it back.` },
        ],
        fx: [st('mind', 5), tense(-3)],
      },
    ],
  },
  {
    id: 'travel.deer_crossing', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 7, cd: 5,
    when: [daylight()],
    text: `Five roe deer cross the path ahead, one after another, unhurried. The last, a doe, stops and looks straight at you. Her ears turn. Then she steps into the hazel and is gone.`,
    choices: [
      { label: 'Stand still until they have gone', text: `You stay where you are long after the last twig has stopped moving. Only deer, crossing a path. It does you good to see.`, fx: [st('mind', 6), tense(-4)] },
      { label: 'Look at their tracks', time: 5, text: `Neat split hearts in the mud, heading for the stream. Nothing follows them. You check twice.`, fx: [st('mind', 4), tense(-2)] },
    ],
  },
  {
    id: 'travel.first_snow', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, once: true,
    when: [season('firstsnow'), wx('snow')], onEnter: [snd('silence')],
    text: `It begins quietly. One flake on your sleeve, six-pointed, perfect. Then the air between the firs is full of them, falling straight down without a sound.`,
    choices: [
      { label: 'Stand in it', time: 10, text: `The path whitens as you watch. Every branch takes its share. It is a quiet you could live in.`, fx: [st('mind', 9), st('warmth', -3), tense(-8)] },
      { label: 'Catch one on your tongue', text: `It tastes of nothing, and of winters you cannot remember. You laugh out loud, once.`, fx: [st('mind', 8), tense(-6)] },
    ],
  },
  {
    id: 'travel.warm_spring', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 5, cd: 7,
    route: ['forest', 'deep', 'water', 'marsh'],
    text: [
      { if: [season('firstsnow', 'winter')], t: `A spring comes out of the bank under a beech root. Everything round it is hard with frost, but the water runs free and steams a little, and the cress in it is green.` },
      { t: `A spring comes out of the bank under a beech root, clear over white gravel. Long ago someone set a hollowed log to carry it. The log still carries the water.` },
    ],
    choices: [
      { label: 'Drink', time: 5, text: `Cold enough to ache in your teeth, and clean, with a taste of stone. You drink until you are full.`, fx: [st('water', 25), st('mind', 4)] },
      { label: 'Rest here a while', time: 20, text: `You sit by the water and listen to it run over the gravel. For twenty minutes nothing needs you.`, fx: [st('water', 20), st('rest', 5), st('mind', 6), tense(-5)] },
    ],
  },
  {
    id: 'travel.sun_patch', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 5,
    when: [phase('morning', 'afternoon'), wx('clear', 'mild', 'frost')],
    text: `The canopy opens on a patch of sun the size of a room. Dry grass, a warm stone, midges turning in the light.`,
    choices: [
      { label: 'Sit on the warm stone', time: 20, text: `Heat comes up through you from the rock. You close your eyes and see red through the lids. For twenty minutes you think about nothing.`, fx: [st('warmth', 8), st('rest', 5), st('mind', 7), tense(-6)] },
      { label: 'Walk through it slowly', text: `Six paces of warmth. You take them as slowly as you can.`, fx: [st('warmth', 3), st('mind', 4)] },
    ],
  },
  {
    id: 'travel.woodpecker', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 5,
    when: [daylight()], onEnter: [snd('crack')],
    text: `A woodpecker is at work on a dead spruce, black and white with a red cap, hammering in fast bursts. Chips fall on the path. It takes no notice of you.`,
    choices: [
      { label: 'Watch it work', time: 10, text: `Knock, knock, knock, and a pause to listen. It is the one knocking in this valley you are glad to hear.`, fx: [st('mind', 6), tense(-4)] },
      { label: 'Gather the chips and bark it has thrown down', time: 5, text: `Dry rotten wood and curls of bark, the best tinder there is. The bird carries on above your head.`, fx: [give('twigs', 2), give('bark'), st('mind', 3)] },
    ],
  },
  {
    id: 'travel.dry_wood', trig: 'travel', cat: 'quiet', beats: ['relief', 'comfort'], w: 6, cd: 5,
    route: ['forest', 'deep', 'ridge'],
    text: `Under a rock overhang lies a great heap of fallen branches, kept dry for years. They ring when you knock two together.`,
    choices: [
      { label: 'Load up with as much as you can carry', time: 15, text: `Silver-grey, light, dry to the heart. You bind up an armful and feel rich.`, fx: [give('branches', 4), give('twigs', 3), st('mind', 4)] },
      { label: 'Take a few and leave the rest', time: 5, text: `A few for the fire. The rest will keep here, as it has for years.`, fx: [give('branches', 2), st('mind', 5)] },
    ],
  },
  {
    id: 'travel.lake_dusk', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 6, cd: 7,
    route: ['water', 'marsh'], kind: 'water', when: [phase('dusk', 'afternoon'), wx('clear', 'mild', 'still', 'frost', 'overcast')],
    text: [
      { if: [phase('dusk'), wx('clear', 'mild', 'still', 'frost')], t: `A small mountain lake you did not know was here, ringed by firs. Not a ripple. The whole sky lies in it, going from gold to green.` },
      { t: `A small mountain lake you did not know was here, ringed by firs. Not a ripple. The sky and the trees lie upside down in it.` },
    ],
    choices: [
      { label: 'Wait for the first star', if: [phase('dusk')], time: 20, text: `It comes out in the water before you find it in the sky. A fish rises and breaks it into rings, and the rings smooth out.`, fx: [st('mind', 9), tense(-7), st('warmth', -3)] },
      { label: 'Sit by the water a while', if: [phase('afternoon')], time: 15, text: `A heron stands in the shallows at the far end and does not move. Neither do you. After a while it lifts off, slowly, and you get up too.`, fx: [st('mind', 8), tense(-6), st('warmth', -2)] },
      { label: 'Fill your hands and drink', time: 5, text: `Your reflection comes up to meet you. For once it is only a face: tired, and your own. The water tastes of peat.`, fx: [st('water', 15), st('mind', 5)] },
    ],
  },
  {
    id: 'travel.beech_gold', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 4,
    when: [season('autumn'), daylight()],
    text: `A stand of old beech, every leaf turned. Copper, brass, a yellow like lamplight. A small wind passes through, and a thousand leaves let go at once and come down around you, ticking.`,
    choices: [
      { label: 'Walk through with your head back', text: `They land on your shoulders and in your hair. The leaves are ankle deep and loud as surf. You kick through them like a child.`, fx: [st('mind', 7), tense(-5)] },
      { label: 'Fill your pockets with beech nuts and dry leaves', time: 10, text: `The leaves will start a fire, and the little three-sided nuts are sweet if you have the patience to shell them.`, fx: [give('dry_grass', 2), give('hazelnuts'), st('mind', 4)] },
    ],
  },
  {
    id: 'travel.fox_path', trig: 'travel', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 5, cd: 6,
    when: [daylight()],
    text: `A fox trots towards you down the middle of the path with a vole in its mouth. It sees you, stops, and steps aside into the ferns.`,
    choices: [
      { label: 'Step aside too, and let it by', text: `You stand off the path. After a moment it comes out, passes you at three metres without a glance, and trots on.`, fx: [st('mind', 6), tense(-3)] },
      { label: 'Walk on', text: `You pass the ferns. A bright eye watches you go.`, fx: [st('mind', 3)] },
    ],
  },
  {
    id: 'travel.hoarfrost', trig: 'travel', cat: 'quiet', beats: ['comfort'], w: 6, cd: 5,
    when: [wx('frost'), phase('dawn', 'morning')],
    text: `Frost has grown on everything in the night. Every twig, every spider thread, every dead stem of grass wears white fur a finger long. The whole wood creaks faintly, like a ship.`,
    choices: [
      { label: 'Walk slowly and look', time: 10, text: `The sun comes over the ridge, and for one minute every twig shines. Then, very quietly, it all starts to drip.`, fx: [st('mind', 8), tense(-5), st('warmth', -2)] },
      { label: 'Breathe on a twig and watch it melt', text: `The frost melts in a patch the size of a coin. The bark underneath is dark and wet.`, fx: [st('mind', 5)] },
    ],
  },
  {
    id: 'travel.rain_fir', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 6, cd: 4,
    when: [wx('rain', 'downpour', 'drizzle')],
    text: `An old fir with branches sweeping down to the ground. Under them it is dry as a room, floored with brown needles, and the rain is only a sound overhead.`,
    choices: [
      { label: 'Sit it out a while', time: 25, text: `You lean on the trunk and listen. A robin is sheltering on a low branch, fluffed into a ball. It looks at you. You look at it.`, fx: [st('rest', 6), st('mind', 6), st('warmth', 3), tense(-5)] },
      { label: 'Gather dry twigs and cones, then go on', time: 5, text: `Dry tinder on a wet day. You fill your pockets and duck back out into the rain.`, fx: [give('twigs', 2), give('pinecone', 2), st('mind', 3)] },
    ],
  },
  {
    id: 'travel.star_gap', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 5, cd: 5,
    when: [phase('evening', 'night'), wx('clear', 'frost')],
    text: `The trees part overhead and the whole sky is there. No lamp for fifty kilometres. The Milky Way lies across the gap like spilled flour.`,
    choices: [
      { label: 'Stop and look up', time: 10, text: `You find the Plough, and the star it points to. That much is where it has always been. Your neck aches and you do not care.`, fx: [st('mind', 8), st('warmth', -3), tense(-6)] },
      { label: 'Keep walking by starlight', text: `There is enough light to see the path as a paler dark. You walk on under it, quietly.`, fx: [st('mind', 4), tense(-2)] },
    ],
  },
  {
    id: 'travel.owl', trig: 'travel', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 5, cd: 6,
    when: [phase('dusk', 'evening')], onEnter: [snd('owl')],
    text: `A tawny owl sits on a fence post beside the path, the same colour as the post, and turns its whole head to watch you come. It does not fly.`,
    choices: [
      { label: 'Pass slowly, an arm\'s length away', text: `Close enough to see the fine barring on its breast. It blinks, one eye and then the other, and lets you pass.`, fx: [st('mind', 6), tense(-3)] },
      { label: 'Stop and wait for it to call', time: 10, text: `At last it calls, a long wavering note. From across the valley another owl answers.`, fx: [st('mind', 7), tense(-4), snd('owl')] },
    ],
  },

  // ---------------------------------------------------------- the walk home
  {
    id: 'travel.own_window', trig: 'travel', cat: 'quiet', beats: ['relief', 'comfort'], w: 9, cd: 2,
    // only a lamp on the bracket (or the porch lantern) shows through the trees, as on arrival
    when: [nearHome(), flag('window_lamp_lit'), any(up('window_lamp'), up('porch_lantern')), phase('dusk', 'evening', 'night')],
    onEnter: [cue('lightfar')],
    text: [
      { if: [lowMind()], t: `A light between the trunks. You stop dead. Then you understand: it is yours. The lamp you lit with your own hands, still burning where you left it.` },
      { if: [up('window_lamp')], t: `Through the black trunks, small and yellow and steady: a lit window. Yours. You hung that lamp there yourself, for exactly this.` },
      { t: `Through the black trunks, small and yellow and steady: the lantern on your porch. You hung it there yourself, for exactly this.` },
    ],
    choices: [
      { label: 'Stand a moment and look at it', time: 5, text: `One warm square of light in all that dark. Your shoulders drop for the first time since you set out. Whatever else is out here keeps away from a lit window.`, fx: [st('mind', 12), tense(-14)] },
      { label: 'Walk towards it', text: `You hardly need the path now. You walk towards the light and your steps get quicker.`, fx: [st('mind', 10), st('rest', 2), tense(-12)] },
    ],
  },
  {
    id: 'travel.smoke_home', trig: 'travel', cat: 'quiet', beats: ['relief', 'comfort'], w: 6, cd: 3,
    when: [nearHome(), phase('dusk', 'evening'), fire('>', 12)],
    text: `You smell it before you see anything. Woodsmoke, lying low along the path in the cold air. Your own fire, still in.`,
    choices: [
      { label: 'Breathe it in', text: `It smells of a warm room and a door that shuts behind you. Your legs find a little more strength than they had a minute ago.`, fx: [st('mind', 7), st('rest', 2), tense(-6)] },
    ],
  },
  {
    id: 'travel.heavy_pack', trig: 'travel', cat: 'quiet', beats: ['comfort', 'relief'], w: 6, cd: 3,
    when: [phase('dusk', 'evening')],
    text: `The straps have found the two sore places on your shoulders. Your boots feel as heavy as your pack. There is a stump beside the path, exactly the height of a chair.`,
    choices: [
      { label: 'Sit down for five minutes', time: 15, text: `Five minutes become fifteen. A wren works along a log beside you. When you stand, the cold has got into your back, but your legs will carry you.`, fx: [st('rest', 7), st('mind', 3), st('warmth', -4)] },
      { label: 'Shift the load and keep on', text: `You hitch the pack higher and count your steps in hundreds. It is an old trick, and it still works.`, fx: [st('rest', -3), st('mind', 2)] },
    ],
  },
  {
    id: 'travel.last_light', trig: 'travel', cat: 'wild', beats: ['suspense', 'unease'], w: 6, cd: 3,
    when: [phase('dusk')],
    text: `The light is going faster than you are. The colour goes out of the leaves first, then you lose the spaces between the trunks. A blackbird starts its alarm call and stops halfway.`,
    choices: [
      { label: 'Light your lamp now, before you need it', if: [hasTag('light'), canLight()], time: 5, text: `A small circle of light opens round your feet. Beyond it the trees are black, but the path ahead is plain.`, fx: [st('mind', 4), tense(-4)] },
      {
        label: 'Hurry', risk: 'uncertain',
        outcomes: [
          { w: 75, mods: [LIT], text: `Long strides, eyes on the pale line of the path. You reach the next landmark you know before full dark, out of breath.`, fx: [st('rest', -6)] },
          { w: 25, mods: [BLIND], text: `A root you would have seen an hour ago. You go full length, and get up with your ankle already swelling in the boot.`, fx: [hurt('sprain'), st('mind', -3)] },
        ],
      },
      { label: 'Slow down and place each foot', time: 25, text: `You let the dark come and walk on carefully. Slower, but whole. Behind you the blackbird finishes its call.`, fx: [st('mind', -1), tense(2)] },
    ],
  },
];


export const journal: JournalEntry[] = [
  { id: 'travel_suitcase', tab: 'question', title: 'The suitcase in the beech', text: 'A suitcase hung six metres up a tree, packed with clothes in my size. Who packs for me, and for what journey?' },
  { id: 'travel_nine_notches', tab: 'question', title: 'Nine notches in a ring', text: 'Trees along the paths are cut with nine notches in a ring, one deeper than the rest. The deep one always points somewhere. Who cuts them?' },
  { id: 'travel_keepers_path', tab: 'fact', title: 'The keepers\' path', text: 'The ringed trees mark the hearth-keepers\' own path. The ninth notch, cut deep, points to the ninth house: my cabin. Followed tree to tree, it is the shortest way home.' },
  { id: 'travel_mossback', tab: 'question', title: 'The stone on the path', text: 'A mossy boulder lay where there had been none, and later was not there. I think it breathed. I will not climb on stones I do not remember.' },
  { id: 'travel_tall_quiet', tab: 'question', title: 'The one that stands', text: 'On a day with no wind and no birds, a tall figure stood between two trunks. I never saw it move. It was nearer when I looked again.' },
  { id: 'travel_own_prints', tab: 'question', title: 'My own boot prints', text: 'Fresh prints on the path, my size, my worn heel, my split welt, going the other way. I had not walked there.' },
  { id: 'travel_rucksack', tab: 'question', title: 'The rucksack at the milestone', text: 'Soft bread and a rusted tin, a razor and a ribbon, summer and winter in one bag. And an identity card with the face cut out.' },
  { id: 'travel_dead_letter', tab: 'fact', title: 'The man under the oak', text: 'He kept a fire four nights. On the fourth, his dead brother called him by name from the trees. He chose to sit down rather than answer.' },
  { id: 'travel_road_warning', tab: 'fact', title: 'The forestry road', text: 'A woman with a goat told me never to walk the forestry road at night, not even if someone calls kindly from it. Her goat\'s bell was stuffed with wool.' },
  { id: 'travel_second_smoke', tab: 'question', title: 'A second smoke', text: 'Chimney smoke across the valley that is not mine. Someone else is keeping a fire. Who, and for how long?' },
  { id: 'travel_troita', tab: 'question', title: 'Flowers at the troiță', text: 'Fresh marigolds at the roadside cross, in hard frost, with no footprints but mine. The water in the jar had not frozen.' },
  { id: 'travel_music', tab: 'question', title: 'The fluier on the rock slope', text: 'A shepherd\'s flute playing from a bare rock slope where nobody could stand. It stopped when I answered it.' },
];
