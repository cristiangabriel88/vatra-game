// Dawn encounters: what the player finds or feels on waking at first light.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  any, not, flag, noflag, v, has, hasTag, wx, season, day, fire, residents, feature, lowMind,
  give, takeTag, st, set, unset, hurt, note, tense, later, snd, cue, fireAdd, mark, unmark,
} from '../../engine/dsl';

export const encounters: Encounter[] = [
  // ==================================================================== THE ASH LINE, READ
  {
    id: 'dawn.ash_untouched', title: 'The Ash Line', trig: 'dawn', cat: 'quiet',
    beats: ['relief', 'comfort'], w: 8, cd: 2,
    when: [flag('ash_line_laid')],
    text: 'First thing, you look at the doorstep. The ash lies as you laid it, side to side, fine and grey and whole. Not a grain out of place.',
    choices: [
      { label: 'Step over it into the morning', text: 'You lift your foot high, like someone crossing a sleeping dog. Nothing came. Or nothing came in. Either will do.', fx: [st('mind', 5), tense(-8)] },
    ],
  },
  {
    id: 'dawn.ash_scuffed_out', title: 'The Ash Line', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 4, cd: 5,
    when: [flag('ash_line_laid'), day('>=', 3)],
    text: 'The ash line is scuffed on its outer edge, in one place, the width of a palm. Something pressed there from the porch side. The inner edge is knife-straight.',
    choices: [
      { label: 'Look closer', time: 5,
        outcomes: [
          { w: 5, text: 'No print you can read. Only a smear, and beyond it, on the porch boards, a faint grey dab, and another, going away down the steps.', fx: [st('mind', -2), note('dawn_ash')] },
          { w: 3, text: 'In the smear, four small dents and a pad. A fox, nosing at the door. You laugh at yourself and it mostly works.', fx: [st('mind', 2), tense(-3)] },
        ] },
      { label: 'Smooth it over and say nothing', text: 'You draw the edge straight with a finger. It held. That is what it is for, and you would rather not know how hard it was tried.', fx: [st('mind', 1), tense(-2), note('dawn_ash')] },
    ],
  },
  {
    id: 'dawn.ash_scuffed_in', title: 'The Ash Line', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'suspense'], w: 2, cd: 9,
    when: [flag('ash_line_laid'), day('>=', 6)],
    onEnter: [tense(8)],
    text: [
      { if: [lowMind()], t: 'The ash line is scuffed from the inside. Something in this room pressed against it, wanting out. You look at your own hands for a long time. They are clean. That proves nothing.' },
      { t: 'The ash line is scuffed, but from the wrong side. The inner edge is dragged outward toward the door. Something in this room went as far as the line in the night, and stopped.' },
    ],
    choices: [
      { label: 'Check the soles of your feet',
        outcomes: [
          { w: 4, text: 'Clean. You check them twice. You check the blanket. You find no ash anywhere on you, and you are not as comforted as you ought to be.', fx: [st('mind', -4), note('dawn_ash_inside')] },
          { w: 3, mods: [{ if: [flag('answered_voice')], mul: 2 }], text: 'Grey, both of them, to the instep. You have no memory of getting up. The line held you too, it seems. You are not sure whom to thank.', fx: [st('mind', -8), note('dawn_ash_inside')] },
        ] },
      { label: 'Ask the others', if: [residents('>=', 1)],
        text: 'Nobody got up. Nobody heard anything. One of them looks at the scuff, then at you, a moment longer than is comfortable, and goes to fetch the broom.',
        fx: [st('mind', -5), note('dawn_ash_inside')] },
      { label: 'Sweep it up and lay it fresh tonight', time: 5, text: 'Whatever else it means, it worked. You put the old ash on the fire, which seems the right place for it.', fx: [st('mind', -2), fireAdd(1), note('dawn_ash_inside')] },
    ],
  },
  {
    id: 'dawn.ash_small_feet', title: 'The Ash Line', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity', 'discovery'], w: 2, once: true,
    when: [flag('ash_line_laid'), day('>=', 9)],
    onEnter: [tense(8), mark('ash_prints')],
    text: 'The line is whole. But inside it, starting from nowhere, small bare footprints in ash cross the boards. A child\'s. They go to the fireplace and stop there, toes to the stone.',
    choices: [
      { label: 'Put your hand to the fireplace stone', text: 'Warm, as it should be. Where the prints end, a little warmer, in two small patches. They fade under your palm while you are still deciding.', fx: [st('mind', -4), note('dawn_small_feet')] },
      { label: 'Measure a print against your hand', text: 'Shorter than your palm. No prints lead back. Whoever it was came in from the cold, stood at your fire, and did not need to leave by the floor.', fx: [st('mind', -6), note('dawn_small_feet')] },
      { label: 'Leave them. Build up the fire', needs: [hasTag('log')], hint: 'You have no logs to hand.',
        text: 'You step round the prints and lay a log on. If something small wanted warming, it was welcome to it. By noon the cold air has taken them.', fx: [takeTag('log'), fireAdd(20), st('mind', 3), tense(-4), note('dawn_small_feet')] },
    ],
  },

  // ============================================================== DREAMS TOLD AT BREAKFAST
  {
    id: 'dawn.dream_bread', title: 'A Dream, Told', trig: 'dawn', cat: 'human',
    beats: ['comfort'], w: 6, cd: 6,
    when: [residents('>=', 1)],
    text: '"I dreamed of bread," someone says over the first cup. "My mother\'s. She slapped the loaf on the bottom to hear if it was done. I woke up before she cut it."',
    choices: [
      { label: 'Ask what it sounded like', text: '"Hollow. Like a little drum." They knock on the table to show you, twice, and stop before a third without seeming to notice. You both smile.', fx: [st('mind', 5), tense(-5)] },
      { label: 'Eat in company', text: 'Breakfast is what there is. But the dream sits at the table with you like a third person, and nobody minds it.', fx: [st('mind', 4), tense(-4)] },
    ],
  },
  {
    id: 'dawn.dream_walking', title: 'A Dream, Told', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, cd: 10,
    when: [residents('>=', 1), day('>=', 5), noflag('know_walked')],
    text: '"You were in my dream," someone says, not looking up. "We were all walking in the trees. You were ahead of me. I called and you wouldn\'t turn round."',
    choices: [
      { label: 'Ask what you were wearing', text: '"That coat. But not torn yet." They frown. "You knew the way. That was the worst of it. Everyone else was following and you just knew."', fx: [st('mind', -5), note('dawn_dream_walking')] },
      { label: 'Say it was only a dream', text: '"Yes," they say. They pass you the salt without being asked. Neither of you says that you have had the same one.', fx: [st('mind', -2)] },
    ],
  },
  {
    id: 'dawn.dream_scarf', title: 'A Dream, Told', trig: 'dawn', cat: 'chain',
    beats: ['curiosity', 'unease'], w: 3, once: true,
    when: [residents('>=', 1), day('>=', 4)],
    text: '"A woman came into the yard," someone says. "In my dream. She hung her headscarf on the woodshed nail, black with roses, and she was cross. Nobody had thanked her."',
    choices: [
      { label: 'Ask what for', text: '"She didn\'t say. For keeping something off, I think. She looked at the chimney smoke and counted on her fingers." They shrug. "It was very plain, for a dream."', fx: [note('dawn_dream_true'), later('dawn.dream_scarf_proof', 2)] },
      { label: 'Let it pass', text: 'You nod and go on eating. The woodshed nail holds a coil of twine, as it always has. You look, on your way out. Only twine.', fx: [note('dawn_dream_true'), later('dawn.dream_scarf_proof', 2)] },
    ],
  },
  {
    id: 'dawn.dream_scarf_proof', title: 'The Woodshed Nail', trig: 'manual', cat: 'chain',
    beats: ['discovery', 'unease'], w: 0,
    text: 'On the woodshed nail, over the coil of twine: a headscarf. Black, with roses. Dry, though the edge of the roof is dripping. It was not there yesterday.',
    choices: [
      { label: 'Say "Thank you" to the yard', text: 'You feel a fool. The scarf lifts once on no wind and hangs still. The morning seems to ease, as a room does when an argument is over.', fx: [st('mind', 4), tense(-6), set('dawn_scarf_thanked')] },
      { label: 'Take it in', text: 'It smells of woodsmoke and lavender, a clean cupboard. Somebody folded this many times. You fold it the same way without thinking.', fx: [give('headscarf'), st('mind', -3)] },
      { label: 'Leave it where it hangs', text: 'You fetch your wood from the far end of the stack. By dusk the nail holds only twine.', fx: [st('mind', -2)] },
    ],
  },
  {
    id: 'dawn.dream_same', title: 'The Same Dream', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 2, cd: 12,
    when: [residents('>=', 2), day('>=', 8)],
    text: 'Two of them start to tell a dream at the same moment, and stop. A door in a hillside. Stairs going down. A sound like someone breathing in, and never out.',
    choices: [
      { label: 'Ask who else was there', text: 'They answer together: "Nobody." Then, more quietly, one adds, "But it knew we\'d come." The porridge goes cold while you all look at it.', fx: [st('mind', -5), note('dawn_dream_same')] },
      { label: 'Change the subject', text: 'You talk about the woodpile, loudly. They let you. All morning the two of them avoid standing near each other, as if it might happen again.', fx: [st('mind', -2)] },
    ],
  },

  // ================================================================================ MORNINGS
  {
    id: 'dawn.frost_flowers', title: 'Frost Flowers', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 7, cd: 4,
    when: [any(wx('frost'), season('firstsnow', 'winter'))],
    text: 'The window has grown a garden overnight. Ferns and feathers of frost, curling from the corners, each pane different. The low sun comes through them the colour of weak tea.',
    choices: [
      { label: 'Breathe a hole and look out', text: 'A coin of clear glass, and through it the clearing, white and exact. The ferns begin closing over it again at once. You let them.', fx: [st('mind', 5), tense(-5)] },
      { label: 'Trace one with a finger', text: 'It melts under your fingertip and leaves a wet line. For a moment the line looks like a letter. Then it is only water.', fx: [st('mind', 3), tense(-3)] },
    ],
  },
  {
    id: 'dawn.fog', title: 'Fog', trig: 'dawn', cat: 'quiet',
    beats: ['unease', 'curiosity'], w: 6, cd: 4,
    when: [wx('fog', 'mist')],
    text: 'Fog so thick the woodshed is gone. The porch rail ends in white after an arm\'s length. Sound is close and wrong: your own breathing, a drip, and nothing behind them.',
    choices: [
      { label: 'Walk out to the woodshed', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 6, mods: [{ if: [hasTag('rope')], mul: 1.3 }], text: 'Twenty paces. It is where it always is, damp and solid, beaded with wet. You pat the wall as you would pat a horse.', fx: [st('mind', 2), tense(-3)] },
          { w: 2, text: 'Twenty paces, thirty, forty. No shed. You stop. You turn round carefully, and the cabin is also gone. It takes some minutes, and one bad moment, to find the porch again.', fx: [st('mind', -6), st('warmth', -4), tense(4)] },
        ] },
      { label: 'Stay on the porch until it lifts', time: 40, text: 'You stand with a blanket round you and watch nothing. Towards mid-morning a fir top appears, then the shed roof, as if the world were being remembered.', fx: [st('mind', 1), st('rest', 2)] },
    ],
  },
  {
    id: 'dawn.tracks', title: 'Tracks', trig: 'dawn', cat: 'wild',
    beats: ['unease', 'curiosity'], w: 4, cd: 7,
    when: [day('>=', 4)],
    text: 'Something has walked round the cabin in the night. Once, close under the walls, the whole way round, and then away. The trail is pressed deep in the wet ground.',
    choices: [
      { label: 'Read them', time: 10,
        outcomes: [
          { w: 5, text: 'Two-toed, the size of your hand. A boar, a big one, rooting along the foundation for worms. It has turned over half your kindling pile out of spite.', fx: [st('mind', 2), tense(-4)] },
          { w: 3, mods: [{ if: [flag('ash_line_laid')], mul: 0.6 }], text: 'Boots. A long stride, heel worn on the outside. They stop at each window, both feet together, facing in. At the door they stop longest.', fx: [st('mind', -5), tense(4), note('dawn_tracks')] },
          { w: 2, if: [day('>=', 8)], text: 'They begin as a deer\'s. Halfway round, without a break in the stride, they are bare human feet. By the door they are a deer\'s again.', fx: [st('mind', -8), tense(6), note('dawn_tracks')] },
        ] },
      { label: 'Rake them out', time: 10, text: 'You drag a branch over the lot. Whatever it was, it went away, and that is the part of the story you choose to keep.', fx: [st('mind', -1)] },
    ],
  },
  {
    id: 'dawn.sill_gift', title: 'On the Windowsill', trig: 'dawn', cat: 'chain',
    beats: ['curiosity', 'comfort'], w: 5, cd: 8,
    when: [day('>=', 3)],
    text: 'On the outer windowsill, placed rather than dropped: a dock leaf folded into a parcel and pinned with a thorn. No tracks under the window. The dew on the windowsill is unbroken.',
    choices: [
      { label: 'Open it', text: 'Hazelnuts, sound ones, each with the husk rubbed off. Somebody took trouble. You stand holding them and look at the trees, which give nothing away.', fx: [give('hazelnuts', 2), st('mind', 3)] },
      { label: 'Leave a pinch of salt in its place', if: [flag('know_custom_salt')], needs: [has('salt')], hint: 'You have no salt to leave.',
        text: 'You take the parcel and leave a little grey heap where it lay. Salt for neighbours you do not see. It seems you have some.', fx: [give('hazelnuts', 2), st('mind', 6), tense(-5), set('dawn_salt_left')] },
      { label: 'Leave it there', text: 'You do not take things from strangers. By noon a jay has had it, parcel and all, and is shouting about it from the fir.', fx: [st('mind', -1)] },
    ],
  },
  {
    id: 'dawn.missing', title: 'A Gap on the Shelf', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, cd: 9,
    when: [v('knocks', '>=', 1)],
    onEnter: [takeTag('thread'), mark('dust_ring')],
    text: 'The shelf by the door has a clean ring in its dust, the size of something small. You cannot think what stood there. Only that it did, last night.',
    choices: [
      { label: 'Search for it', time: 20,
        outcomes: [
          { w: 4, text: 'Under the bed, in corners, behind the wood box. Nothing. You know every object in this house, and you are one short.', fx: [st('mind', -3)] },
          { w: 3, text: 'You do not find it. Behind the wood box, lined up neatly along the skirting, you find three acorns. That is not the same thing at all.', fx: [st('mind', -4)] },
        ] },
      { label: 'Leave salt on the windowsill', if: [flag('know_custom_salt')], needs: [has('salt')], hint: 'You have no salt to leave.',
        text: 'A pinch on the windowsill, for whoever borrows. You do not ask for it back. That seems to be the manners of the thing.', fx: [st('mind', 2), tense(-3), set('dawn_salt_left')] },
      { label: 'Let it go', text: 'Things go missing in every house. You wipe the dust ring away with your sleeve so that it will stop looking at you.', fx: [st('mind', -1), unmark('dust_ring')] },
    ],
  },
  {
    id: 'dawn.hot_drink', title: 'Already Up', trig: 'dawn', cat: 'human',
    beats: ['comfort', 'relief'], w: 8, cd: 3,
    when: [residents('>=', 1), fire('>=', 15)],
    text: 'Someone is up before you. The fire is fed, the kettle has been on, and there is a cup waiting on the fireplace stone with a saucer over it to keep the heat in.',
    choices: [
      { label: 'Drink it by the fire', text: 'Hot, bitter, a little sweet. They do not ask how you slept and you do not say. The cup warms both hands at once.', fx: [st('water', 12), st('warmth', 8), st('mind', 7), tense(-8)] },
      { label: 'Take it out on the porch', text: 'Steam off the cup, steam off your breath, steam off the wet roof tiles in the first sun. Behind you, someone hums four notes and stops.', fx: [st('water', 12), st('warmth', 4), st('mind', 9), tense(-8)] },
    ],
  },
  {
    id: 'dawn.bird_inside', title: 'A Bird in the House', trig: 'dawn', cat: 'wild',
    beats: ['curiosity', 'relief'], w: 5, cd: 9,
    text: 'A wren is in the cabin. It goes from roof beam to shelf to window in short frantic bursts, hits the glass, sits stunned on the windowsill with its beak open. The door and windows are shut.',
    choices: [
      { label: 'Open the door and stand back', time: 10, text: 'It takes a while to find the light. Then it is out and over the clearing, low and whirring, scolding as it goes. The room is very quiet after.', fx: [st('mind', 4), st('warmth', -3), tense(-3)] },
      { label: 'Catch it in a cloth', time: 5,
        outcomes: [
          { w: 5, text: 'It weighs nothing. Its heart goes against your fingers like a watch. You open your hands on the porch and it sits a second, surprised, before it remembers flying.', fx: [st('mind', 6), tense(-4)] },
          { w: 2, text: 'It dodges you into the fireplace, of all places, and is gone up the chimney in a puff of soot. So that is how it came. You hope that is how.', fx: [st('mind', 1)] },
        ] },
    ],
  },
  {
    id: 'dawn.well_rope', title: 'The Well Rope', trig: 'dawn', cat: 'cabin',
    beats: ['unease', 'curiosity'], w: 5, cd: 5,
    when: [feature('well'), any(wx('frost', 'snow', 'blizzard'), season('winter'))],
    text: 'The well rope is frozen stiff as a rail, standing up out of the shaft at an angle. The bucket hangs somewhere below, locked in. Frost has coated the winch white.',
    choices: [
      { label: 'Work it loose bare-handed', risk: 'uncertain', time: 20,
        outcomes: [
          { w: 6, mods: [{ if: [fire('>=', 30)], mul: 1.3 }], text: 'You flex it a hand\'s width at a time, ice cracking off in sleeves. The bucket comes up with a skin on the water like a window.', fx: [st('warmth', -6), give('dirty_water', 1)] },
          { w: 2, text: 'It gives all at once. By then your fingertips are white and wooden, and stay so, however you hold them to the fire afterwards.', fx: [hurt('frostnip'), st('warmth', -10), give('dirty_water', 1)] },
        ] },
      { label: 'Thaw it with hot water from the fire', needs: [fire('>=', 30)], hint: 'The fire is too low to heat water.', time: 20,
        text: 'A kettleful down the rope, steam rolling off into the shaft. The winch turns. From far down comes the knock of the bucket finding water.', fx: [give('dirty_water', 1), st('mind', 2)] },
      { label: 'Leave it for the sun', text: 'It will soften by noon or it will not. You look down the shaft before you go. A round of dark, and your own head, very small.', fx: [st('mind', -1)] },
    ],
  },
  {
    id: 'dawn.sunrise', title: 'Sunrise', trig: 'dawn', cat: 'quiet',
    beats: ['relief', 'comfort'], w: 7, cd: 8,
    when: [day('>=', 5), wx('clear', 'mild')],
    text: 'Sun. Not a paler grey: the real thing, coming over the east ridge in one clean edge. It lays the fir shadows across the clearing and turns the chimney smoke to gold.',
    choices: [
      { label: 'Stand in it', time: 15, text: 'You stand on the porch with your face up and your eyes shut, red behind the lids. It has been days. You had started to think the grey was simply how things were now.', fx: [st('mind', 12), st('warmth', 6), tense(-12)] },
      { label: 'Wake the others for it', if: [residents('>=', 1)], time: 15, text: 'They come out grumbling and stop on the step. Nobody speaks. Someone laughs, once, for no reason, and nobody asks why.', fx: [st('mind', 14), st('warmth', 5), tense(-12)] },
    ],
  },
  {
    id: 'dawn.shoe', title: 'A Shoe', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, once: true,
    when: [day('>=', 5)],
    text: 'On the top step of the porch, one shoe. A child\'s, brown, buckled, the toe scuffed pale. Set down neatly, pointing at the door. It is dry. The step is wet.',
    choices: [
      { label: 'Bring it in', text: 'You stand it on the fireplace to air, as you would for anyone. All day you catch yourself listening for the other one.', fx: [st('mind', -4), note('dawn_shoe')] },
      { label: 'Turn it to face the trees', text: 'You turn it round with one finger, so it points the way it came. You could not say why this feels like the kind thing. In the morning it is gone.', fx: [st('mind', -2), tense(-2), note('dawn_shoe')] },
      { label: 'Do not touch it', text: 'You step over it going out and coming in. At dusk it is still there. At dawn it is not, and there is a small bare print in the dew where it stood.', fx: [st('mind', -5), note('dawn_shoe')] },
    ],
  },
  {
    id: 'dawn.breath', title: 'Still Air', trig: 'dawn', cat: 'chain',
    beats: ['unease'], w: 4, cd: 6,
    when: [wx('still')],
    onEnter: [snd('silence'), tense(5)],
    text: 'No wind at all. You breathe out on the porch and the breath hangs in front of you, a small grey shape, and does not thin. You count to ten. It is still there.',
    choices: [
      { label: 'Walk through it', text: 'It parts round your face, cool and faintly damp, and closes again behind you. When you look back there are two shapes hanging there. You only breathed once.', fx: [st('mind', -5)] },
      { label: 'Go back inside', text: 'You shut the door on it. Through the window you watch it hang over the step for most of an hour, about the height of a mouth.', fx: [st('mind', -3)] },
      { label: 'Hold your breath and wait', time: 5, text: 'With no more breath to join it, it drifts at last, slowly, against no wind, towards the treeline. Something out there is breathing in.', fx: [st('mind', -6), tense(4)] },
    ],
  },
  {
    id: 'dawn.birds_leave', title: 'The Birds Go', trig: 'dawn', cat: 'wild',
    beats: ['unease', 'suspense'], w: 3, cd: 8,
    when: [day('>=', 4), not(wx('still'))],
    onEnter: [snd('birds'), tense(6)],
    text: 'Every bird in the clearing goes up at once. Finches, jays, the crows from the dead fir: one roar of wings, and they are away south over the ridge. Not one calls.',
    choices: [
      { label: 'Look for what flushed them', time: 10,
        outcomes: [
          { w: 5, text: 'A goshawk, sliding along the treeline with its legs down. It lands in the dead fir and looks the clearing over like a landlord. Only a hawk.', fx: [st('mind', 2), tense(-5)] },
          { w: 3, text: 'Nothing. No hawk, no fox, no wind. The branches they left are still rocking. It is a long, attentive quiet, and you find you are holding your breath for it.', fx: [st('mind', -5), tense(4)] },
        ] },
      { label: 'Go in and shut the door', text: 'You do your morning\'s work indoors. Around noon a single robin comes back to the woodpile, and after it, cautiously, the rest.', fx: [st('mind', -2)] },
    ],
  },
  {
    id: 'dawn.embers', title: 'Embers', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 7, cd: 3,
    when: [fire('>=', 1), fire('<', 30)],
    text: 'The fireplace looks dead, a grey heap. You put your palm above it and feel the faint push of heat. You stir, and under the ash it is all orange, alive, waiting.',
    choices: [
      { label: 'Feed it', needs: [hasTag('log')], hint: 'You have no logs to hand.', time: 5, text: 'Kindling, then a log laid across. It catches on the first breath. The fire kept itself through the night, and now you keep it. That is the arrangement.', fx: [takeTag('log'), fireAdd(25), st('mind', 5), st('warmth', 4), tense(-6)] },
      { label: 'Warm your hands at it', text: 'You crouch with your hands spread over the glow, and for a minute do nothing else. One more night it did not go out.', fx: [st('mind', 3), st('warmth', 3), tense(-4)] },
    ],
  },
  {
    id: 'dawn.cobwebs', title: 'Webs', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 6, cd: 5,
    when: [season('autumn'), wx('mist', 'clear', 'mild', 'overcast', 'drizzle')],
    text: 'Dew has found every spider\'s web in the clearing. Hundreds, slung between grass stems and fence rails, each strung with beads. The whole yard is hung with grey lace.',
    choices: [
      { label: 'Walk round them', time: 10, text: 'You go to the woodshed the long way, so as not to break any. It costs you two minutes. It is the best two minutes of the week.', fx: [st('mind', 6), tense(-5)] },
      { label: 'Watch one spider mend', time: 10, text: 'She works round the tear from the outside in, unhurried, paying out line. Things can be put back, patiently, from the edge.', fx: [st('mind', 5), tense(-4)] },
    ],
  },
  {
    id: 'dawn.deer', title: 'Deer', trig: 'dawn', cat: 'wild',
    beats: ['comfort', 'curiosity'], w: 6, cd: 5,
    text: 'Three roe deer at the far edge of the clearing, brown and ordinary, grazing with their breath smoking. One lifts her head and looks at the cabin, ears turning, and goes on chewing.',
    choices: [
      { label: 'Stay still and watch', time: 10, text: 'They work along the treeline and step back into it one by one. The last flicks her white rump at you. Plain animals, unafraid. It is a good sign.', fx: [st('mind', 6), tense(-6)] },
      { label: 'Open the door quietly', text: 'The hinge gives you away. Three heads, three bounds, and the clearing is empty except for flattened grass and a few dark pellets.', fx: [st('mind', 2), tense(-2)] },
    ],
  },
  {
    id: 'dawn.clean_snow', title: 'Clean Snow', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 7, cd: 4,
    when: [any(wx('snow'), season('winter'))],
    text: 'New snow, a hand deep, from the porch to the trees. You look it over the way you now look at everything. Not a mark on it. Not a bird\'s foot. Nothing came.',
    choices: [
      { label: 'Make the first tracks', time: 5, text: 'Your boots squeak in it. From the woodshed you look back at your own trail: one line out, plain and human, with nothing beside it.', fx: [st('mind', 6), st('warmth', -2), tense(-7)] },
      { label: 'Leave it a little longer', text: 'You drink something hot at the window and let it lie. A whole clearing with nothing written on it.', fx: [st('mind', 5), tense(-6)] },
    ],
  },
  {
    id: 'dawn.robin', title: 'A Robin', trig: 'dawn', cat: 'quiet',
    beats: ['comfort'], w: 7, cd: 4,
    when: [not(wx('still', 'blizzard', 'storm'))],
    text: 'A robin is singing on the chopping block, chest out, as if it had bought the place. It stops when the door opens, looks you over, and starts again from the beginning.',
    choices: [
      { label: 'Listen to the end', time: 5, text: 'A thin, bright, complicated song. It finishes, bobs, and drops to the chips to look for grubs. You find you have been standing with the axe forgotten in your hand.', fx: [st('mind', 6), tense(-6)] },
    ],
  },
  {
    id: 'dawn.slept_well', title: 'Late', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 8, cd: 3,
    text: 'You wake slowly, from a long way down. The light is already on the far wall. No dream has come up with you. Your body is warm and heavy and for once entirely your own.',
    choices: [
      { label: 'Lie one minute more', time: 10, text: 'You watch the dust turn in the bar of light. Nothing needs you this minute. Then you get up, because the fire does.', fx: [st('rest', 6), st('mind', 6), tense(-8)] },
    ],
  },

  // ========================================================== MORNINGS AFTER (flag-driven)
  {
    id: 'dawn.north_wall_after', title: 'The North Wall', trig: 'dawn', cat: 'chain',
    beats: ['relief', 'curiosity'], w: 10, cd: 0,
    when: [flag('night_wall_leaned')],
    onEnter: [unset('night_wall_leaned')],
    text: 'You go round to the north wall at first light. Nothing is there. The grass is pressed flat in an oval longer than the cabin, and the logs are green with a rub of moss.',
    choices: [
      { label: 'Follow the flattened grass', time: 10, text: 'A strip wide as a cart track leads to the trees and in among them. There it ends, among boulders. You count the boulders. You do not know how many there were before.', fx: [st('mind', -3)] },
      { label: 'Scrape a little moss from the logs', text: 'It comes away in a cold wet pad that smells of deep shade. Good for filling gaps. You suppose it was left in payment for the lean.', fx: [give('moss', 2), st('mind', 1)] },
    ],
  },
  {
    id: 'dawn.under_window', title: 'Under the Window', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'relief'], w: 10, cd: 0,
    when: [flag('night_tall_close')],
    onEnter: [unset('night_tall_close'), cue('shadow')],
    text: 'Daylight, and birds again. Under the window the dew lies grey on everything except two patches of grass, side by side, quite dry, each a little longer than a foot.',
    choices: [
      { label: 'Stand in them', text: 'You fit your boots to the dry places and look in through your own window. From here the bed is very plain to see, and the chair, and where you sat.', fx: [st('mind', -5)] },
      { label: 'Scatter ash over them', needs: [has('ash')], hint: 'You have no ash gathered.', text: 'A handful of grey over each. It is all you know to do. The birds go on singing, which you take for agreement.', fx: [st('mind', 3), tense(-4)] },
      { label: 'Leave them to the sun', text: 'By mid-morning the whole yard is dry and you could not find the places again. You know roughly. You walk round them anyway.', fx: [st('mind', -2)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'dawn_ash', tab: 'fact', title: 'The ash line holds', text: 'The ash across my doorstep was pressed from the porch side in the night. The inner edge had not moved.' },
  { id: 'dawn_ash_inside', tab: 'question', title: 'Scuffed from inside', text: 'The ash line was dragged from the inside, toward the door. Something in my own house went as far as the line and stopped. I slept through it.' },
  { id: 'dawn_small_feet', tab: 'question', title: 'Small feet at the fireplace', text: 'A child\'s bare footprints in ash, starting from nowhere on my floor and stopping at the fireplace stone. None led away.' },
  { id: 'dawn_dream_walking', tab: 'question', title: 'Their dream of me', text: 'Someone at my table dreamed of everyone walking in the trees, with me in front. They said I knew the way.' },
  { id: 'dawn_dream_true', tab: 'question', title: 'The woman with the headscarf', text: 'A dream told at breakfast: a woman hanging a black, rose-patterned scarf on the woodshed nail, cross that nobody had thanked her. Worth watching the nail.' },
  { id: 'dawn_dream_same', tab: 'question', title: 'Two dreamers, one dream', text: 'Two people under my roof dreamed the same thing on the same night: a door in a hillside, stairs down, and something breathing in.' },
  { id: 'dawn_tracks', tab: 'question', title: 'Tracks round the cabin', text: 'Something walked a full circle close under my walls in the night, and stopped at every window.' },
  { id: 'dawn_shoe', tab: 'object', title: 'One shoe', text: 'A child\'s buckled shoe, left on my porch step, dry on a wet board, pointing at the door. Only the one.' },
];
