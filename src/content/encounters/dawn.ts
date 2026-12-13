// Dawn encounters: what the player finds on waking. Each starts in bed, just woken; the first choice gets you up.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  any, not, flag, noflag, v, has, hasTag, wx, season, day, fire, residents, feature, lowMind, stat, up, woke, awake,
  give, take, takeTag, st, set, unset, hurt, note, tense, later, snd, cue, fireAdd, mark, unmark,
} from '../../engine/dsl';

const SNOWY = any(wx('snow', 'blizzard'), season('winter'));

export const encounters: Encounter[] = [
  // ==================================================================== THE ASH LINE, READ
  {
    id: 'dawn.ash_untouched', title: 'The Ash Line', trig: 'dawn', cat: 'quiet',
    beats: ['relief', 'comfort'], w: 8, cd: 2,
    when: [flag('ash_line_laid')],
    text: 'You wake and look at the door first, as you do now. The ash line lies across the doorstep as you laid it, fine and grey and whole. Not a grain out of place.',
    choices: [
      { label: 'Get up and step over it', text: 'You lift your foot high over the line and open the door on the cold morning. Nothing came in. Perhaps nothing came at all.', fx: [st('mind', 5), tense(-8)] },
    ],
  },
  {
    id: 'dawn.ash_scuffed_out', title: 'The Ash Line', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 4, cd: 5,
    when: [flag('ash_line_laid'), day('>=', 3)],
    text: 'You wake and look at the door. Something is wrong with the ash line: there is a pale break in it, near the middle.',
    choices: [
      { label: 'Get up and look closer', time: 5,
        outcomes: [
          { w: 5, text: 'The outer edge is scuffed for the width of a palm, pressed from outside. The inner edge is straight. On the boards beyond the door, faint grey dabs go away down the step.', fx: [st('mind', -2), note('dawn_ash')] },
          { w: 3, text: 'The outer edge is scuffed for the width of a palm. In the smear, four small dents and a pad: a fox, nosing at the door in the night. You laugh at yourself, and feel better.', fx: [st('mind', 2), tense(-3)] },
        ] },
      { label: 'Get up and smooth it over', text: 'You kneel and draw the outer edge straight with a finger. Something pressed on it from outside in the night, and the line held. You would rather not know how hard it pressed.', fx: [st('mind', 1), tense(-2), note('dawn_ash')] },
    ],
  },
  {
    id: 'dawn.ash_scuffed_in', title: 'The Ash Line', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'suspense'], w: 2, cd: 9,
    when: [flag('ash_line_laid'), day('>=', 6)],
    onEnter: [tense(8)],
    text: [
      { if: [lowMind()], t: 'You wake and look at the door. The ash line is scuffed from the inside. Something in this room pressed against it, wanting out. You look at your own hands. They are clean. That proves nothing.' },
      { t: 'You wake and look at the door. The ash line is scuffed, but from the inside: the inner edge is dragged toward the door. Something in this room went as far as the line in the night, and stopped.' },
    ],
    choices: [
      { label: 'Sit up and check the soles of your feet',
        outcomes: [
          { w: 4, text: 'Clean. You check them twice. You check the bed. There is no ash anywhere on you, and that does not comfort you as much as it should.', fx: [st('mind', -4), note('dawn_ash_inside')] },
          { w: 3, mods: [{ if: [flag('answered_voice')], mul: 2 }], text: 'Grey, both of them, to the instep. You do not remember getting up. The line held you in as well. You do not know whom to thank.', fx: [st('mind', -8), note('dawn_ash_inside')] },
        ] },
      { label: 'Get up and ask the others', if: [residents('>=', 1)],
        text: 'Nobody got up. Nobody heard anything. One of them looks at the scuff, then at you, for longer than is comfortable. Then they rub it out with the side of a boot.',
        fx: [st('mind', -5), note('dawn_ash_inside')] },
      { label: 'Get up and sweep the line up', time: 5, text: 'Whatever it means, the line worked. You sweep the ash into your palm and tip it back into the bag, to lay a fresh line tonight.', fx: [unset('ash_line_laid'), give('ash'), st('mind', -2), note('dawn_ash_inside')] },
    ],
  },
  {
    id: 'dawn.ash_small_feet', title: 'The Ash Line', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity', 'discovery'], w: 2, once: true,
    when: [flag('ash_line_laid'), day('>=', 9)],
    onEnter: [tense(8), mark('ash_prints')],
    text: 'You wake and look at the door. The line is whole. But inside it, starting from nowhere, small bare footprints in ash cross the boards. A child\'s. They go to the fireplace and stop there, toes to the stone.',
    choices: [
      { label: 'Get up and touch the fireplace stone', text: [
        { if: [fire('>=', 1)], t: 'Warm, as it should be. Where the prints end it is a little warmer, in two small patches. They cool under your palm while you are still deciding what to think.' },
        { t: 'The fire is out and the stone is cold, except where the prints end: two small patches, warm. They cool under your palm while you are still deciding what to think.' },
      ], fx: [st('mind', -4), note('dawn_small_feet')] },
      { label: 'Get up and measure a print against your hand', text: 'Shorter than your palm. No prints lead back. Whoever it was came in from the cold, stood at your fireplace, and did not leave across the floor.', fx: [st('mind', -6), note('dawn_small_feet')] },
      { label: 'Get up and build up the fire', needs: [hasTag('log'), fire('>=', 1)], hint: 'It wants a log, and live embers to catch it.',
        text: 'You step round the prints and lay a log on the embers. If something small wanted warming, it can have it. By noon the draught from the door has blurred the prints away.', fx: [takeTag('log'), fireAdd(20), st('mind', 3), tense(-4), note('dawn_small_feet')] },
    ],
  },

  // ============================================================== DREAMS TOLD AT BREAKFAST
  {
    id: 'dawn.dream_bread', title: 'A Dream, Told', trig: 'dawn', cat: 'human',
    beats: ['comfort'], w: 6, cd: 6,
    when: [residents('>=', 1)],
    text: 'You wake to a voice by the fire. Someone is up already: "I dreamed of bread. My mother\'s. She slapped the loaf on the bottom to hear if it was done. I woke before she cut it."',
    choices: [
      { label: 'Get up and ask what it sounded like', text: '"Hollow. Like a little drum." They knock on the table twice to show you, and stop before a third without noticing. You both smile.', fx: [st('mind', 5), tense(-5)] },
      { label: 'Get up and eat with them', text: 'Breakfast is what there is. You eat it together and talk about bread: kneading, rising, whose mother baked best. Nobody mentions anything else.', fx: [st('mind', 4), tense(-4)] },
    ],
  },
  {
    id: 'dawn.dream_walking', title: 'A Dream, Told', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, cd: 10,
    when: [residents('>=', 1), day('>=', 5), noflag('know_walked')],
    text: 'You wake to find someone sitting on the bench, watching you. "You were in my dream," they say, and look away. "We were all walking in the trees. You were among them. I called, and you wouldn\'t turn round."',
    choices: [
      { label: 'Sit up and ask what you were wearing', text: '"That coat. But not torn yet." They frown. "Nobody was leading. You all walked the same way at the same pace, as if you had agreed it. That was the worst of it."', fx: [st('mind', -5), note('dawn_dream_walking')] },
      { label: 'Get up and say it was only a dream', text: '"Yes," they say, and go to see to the fire. You do not tell them you have had the same dream.', fx: [st('mind', -2)] },
    ],
  },
  {
    id: 'dawn.dream_scarf', title: 'A Dream, Told', trig: 'dawn', cat: 'chain',
    beats: ['curiosity', 'unease'], w: 3, once: true,
    when: [residents('>=', 1), day('>=', 4)],
    text: 'You wake to someone talking by the fire. "A woman came into the yard in my dream. She hung her headscarf on the nail of the lean-to, black with roses. She was cross. Nobody had thanked her."',
    choices: [
      { label: 'Get up and ask what for', text: '"She didn\'t say. For keeping something off, I think. She looked at the chimney smoke and counted on her fingers." They shrug. "It was very plain, for a dream."', fx: [note('dawn_dream_true'), later('dawn.dream_scarf_proof', 2)] },
      { label: 'Get up and let it pass', text: 'You nod and get dressed. Going out for wood, you look at the lean-to. The nail holds a coil of twine, as it always has. Only twine.', fx: [note('dawn_dream_true'), later('dawn.dream_scarf_proof', 2)] },
    ],
  },
  {
    // follow-up of dawn.dream_scarf; can also come to someone already up
    id: 'dawn.dream_scarf_proof', title: 'The Lean-to Nail', trig: 'dawn', cat: 'chain',
    beats: ['discovery', 'unease'], w: 0, once: true,
    text: [
      { if: [woke()], t: 'You wake thinking of the dream told by the fire the other morning: a woman, a black scarf with roses, the nail on the lean-to.' },
      { t: 'Going out for wood, you think of the dream told by the fire the other morning: a woman, a black scarf with roses, the nail on the lean-to.' },
    ],
    choices: [
      { label: 'Get up and look at the nail', if: [woke()], goto: 'dawn.dream_scarf_proof.nail' },
      { label: 'Look at the nail', if: [awake()], goto: 'dawn.dream_scarf_proof.nail' },
    ],
    sub: [
      {
        id: 'dawn.dream_scarf_proof.nail',
        text: [
          { if: [wx('drizzle', 'rain', 'downpour', 'storm')], t: 'On the nail, over the coil of twine, hangs a headscarf. Black, with roses. The rain is running off the lean-to roof, but the scarf is dry. It was not there yesterday.' },
          { t: 'On the nail, over the coil of twine, hangs a headscarf. Black, with roses, clean and dry. It was not there yesterday.' },
        ],
        choices: [
          { label: 'Say "Thank you" to the yard', text: 'You feel foolish saying it out loud. Nothing answers. The scarf stirs once and hangs straight again. You go back to your work lighter than you came out.', fx: [st('mind', 4), tense(-6), set('dawn_scarf_thanked')] },
          { label: 'Take it in', text: 'It smells of woodsmoke and lavender. Someone folded it the same way many times; the creases are worn in. You fold it along them without thinking.', fx: [give('headscarf'), st('mind', -3)] },
          { label: 'Leave it where it hangs', text: 'You take your wood from the far end of the pile and leave it be. When you next go out, the nail holds only twine.', fx: [st('mind', -2)] },
        ],
      },
    ],
  },
  {
    id: 'dawn.dream_same', title: 'The Same Dream', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 2, cd: 12,
    when: [residents('>=', 2), day('>=', 8)],
    text: 'You wake to two voices by the fire telling the same dream at once: a door in a hillside, steps cut down into the dark, a sound like breathing in and never out. They hear each other, and stop.',
    choices: [
      { label: 'Get up and ask who else was there', text: 'They answer together: "Nobody." Then one of them adds, more quietly, "But it knew we would come." Nobody touches their breakfast after that.', fx: [st('mind', -5), note('dawn_dream_same')] },
      { label: 'Get up and change the subject', text: 'You talk about the woodpile, loudly. They let you. All morning the two of them keep apart, as if it might happen again.', fx: [st('mind', -2)] },
    ],
  },

  // ================================================================================ MORNINGS
  {
    id: 'dawn.frost_flowers', title: 'Frost Flowers', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 7, cd: 4,
    when: [any(wx('frost'), season('firstsnow', 'winter'))],
    text: [
      { if: [wx('clear', 'frost', 'mild')], t: 'You wake and look at the window. Frost has grown on it overnight: ferns and feathers curling from the corners, each pane different. The low sun comes through them the colour of weak tea.' },
      { t: 'You wake and look at the window. Frost has grown on it overnight: ferns and feathers curling from the corners, each pane different. The grey light comes through them soft and white.' },
    ],
    choices: [
      { label: 'Get up and breathe a hole in it', text: 'A coin of clear glass, and through it the clearing, white and sharp. The frost starts closing over it again at once. You let it.', fx: [st('mind', 5), tense(-5)] },
      { label: 'Get up and trace one with a finger', text: 'It melts under your fingertip and leaves a wet line. For a moment the line looks like a letter. Then it is only water.', fx: [st('mind', 3), tense(-3)] },
    ],
  },
  {
    id: 'dawn.fog', title: 'Fog', trig: 'dawn', cat: 'quiet',
    beats: ['unease', 'curiosity'], w: 6, cd: 4,
    when: [wx('fog', 'mist')],
    text: 'You wake to a white window. Fog. From the bed you cannot see the trees, or anything past the glass. The only sounds are your own breathing and a slow drip from the eaves.',
    choices: [
      { label: 'Get up and walk out to the woodpile', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 6, mods: [{ if: [hasTag('rope')], mul: 1.3 }], text: 'Twenty paces. The woodpile is where it always is, damp and solid, beaded with wet. You put a hand on it to be sure.', fx: [st('mind', 2), tense(-3)] },
          { w: 2, text: 'Twenty paces, thirty, forty. No woodpile. You turn round carefully, and the cabin is gone too. It takes some minutes, and one bad moment, to find the door again.', fx: [st('mind', -6), st('warmth', -4), tense(4)] },
        ] },
      { label: 'Get up and watch from the doorway', time: 30, text: [
        { if: [has('blanket')], t: 'You stand in the doorway with the blanket round you and watch the white. Now and then it thins enough to show a fir top, then closes again.' },
        { t: 'You stand in the doorway with your coat round you and watch the white. Now and then it thins enough to show a fir top, then closes again.' },
      ], fx: [st('mind', 1), st('warmth', -2)] },
    ],
  },
  {
    id: 'dawn.tracks', title: 'Tracks', trig: 'dawn', cat: 'wild',
    beats: ['unease', 'curiosity'], w: 4, cd: 7,
    when: [day('>=', 4)],
    text: 'You wake remembering steps in the night: slow and heavy, close under the walls, going all the way round the cabin. You were too deep in sleep to get up.',
    choices: [
      { label: 'Get up and look for tracks', time: 10,
        outcomes: [
          { w: 5, if: [not(up('thorn_fence'))], text: [
            { if: [SNOWY], t: 'Two-toed prints in the snow, the size of your hand, all along the foundation. A boar, a big one, rooting for worms. It has turned over half your kindling pile.' },
            { t: 'Two-toed prints, the size of your hand, pressed deep along the foundation. A boar, a big one, rooting for worms. It has turned over half your kindling pile.' },
          ], fx: [st('mind', 2), tense(-4)] },
          { w: 5, if: [up('thorn_fence')], text: 'Two-toed prints, a boar\'s, the size of your hand. They go all the way round the outside of the thorn fence and away. It never got in.', fx: [st('mind', 3), tense(-4)] },
          { w: 3, mods: [{ if: [flag('ash_line_laid')], mul: 0.6 }], text: 'Boots. A long stride, the heel worn on the outside. They stop at each window, both feet together, facing in. At the door they stand longest.', fx: [st('mind', -5), tense(4), note('dawn_tracks')] },
          { w: 2, if: [day('>=', 8)], text: 'They begin as a deer\'s. Halfway round, without a break in the stride, they are bare human feet. By the door they are a deer\'s again.', fx: [st('mind', -8), tense(6), note('dawn_tracks')] },
        ] },
      { label: 'Get up and rake over whatever is there', time: 10, text: 'You drag a branch round the walls without looking down. Whatever it was went away, and that is the part you choose to keep.', fx: [st('mind', -1)] },
    ],
  },
  {
    id: 'dawn.sill_gift', title: 'On the Windowsill', trig: 'dawn', cat: 'chain',
    beats: ['curiosity', 'comfort'], w: 5, cd: 8,
    when: [day('>=', 3)],
    text: 'From the bed you can see something on the outer windowsill: a dock leaf folded into a parcel and pinned with a thorn. Placed there, not dropped.',
    choices: [
      { label: 'Get up and open it', if: [noflag('dawn_scarf_thanked')], text: 'No tracks under the window. In the parcel: hazelnuts, sound ones, each with the husk rubbed off. Someone took trouble over this. You look at the trees for a while.', fx: [give('hazelnuts', 2), st('mind', 3)] },
      { label: 'Get up and open it', if: [flag('dawn_scarf_thanked')], text: 'No tracks under the window. In the parcel: husked hazelnuts, and a sprig of thyme tied with black thread. The headscarf on the nail smelled of herbs like these.', fx: [give('hazelnuts', 2), give('herbs'), st('mind', 5)] },
      { label: 'Get up, take it, and leave salt in its place', if: [flag('know_custom_salt')], needs: [has('salt')], hint: 'You have no salt to leave.',
        text: 'You take the parcel, hazelnuts inside, and leave a little grey heap of salt where it lay. Salt for neighbours you do not see.', fx: [take('salt'), give('hazelnuts', 2), st('mind', 6), tense(-5), set('dawn_salt_left')] },
      { label: 'Leave it on the sill', text: 'You do not take things from strangers. When you get up, a jay already has it, parcel and all, and is shouting about it from the fir.', fx: [st('mind', -1)] },
    ],
  },
  {
    // reads dawn_salt_left: whoever borrows answers the salt
    id: 'dawn.sill_returned', title: 'Where the Salt Was', trig: 'dawn', cat: 'chain',
    beats: ['curiosity', 'comfort'], w: 6, cd: 4,
    when: [flag('dawn_salt_left')],
    onEnter: [unset('dawn_salt_left')],
    text: 'From the bed you can see something small and dark on the outer windowsill, just where you left the salt.',
    choices: [
      { label: 'Get up and look', text: 'The salt is gone. In its place, set square in the middle of the sill: a spool of black thread, wound tight and neat. Nobody left tracks.', fx: [give('thread'), st('mind', 4), tense(-3)] },
    ],
  },
  {
    id: 'dawn.missing', title: 'A Gap on the Shelf', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, cd: 9,
    when: [v('knocks', '>=', 1), hasTag('thread')],
    onEnter: [takeTag('thread'), mark('dust_ring')],
    text: 'From the bed your eye goes to the shelf. There is a clean ring in its dust, the size of something small. You cannot think what stood there. Only that something did, last night.',
    choices: [
      { label: 'Get up and search for it', time: 20,
        outcomes: [
          { w: 4, text: 'Under the bed, in the corners, along the shelf. Nothing. You know every object in this house, and you are one short.', fx: [st('mind', -3)] },
          { w: 3, text: 'You do not find it. Under the bed, lined up neatly against the wall, you find three acorns. That is not the same thing at all.', fx: [st('mind', -4)] },
        ] },
      { label: 'Get up and leave salt on the windowsill', if: [flag('know_custom_salt')], needs: [has('salt')], hint: 'You have no salt to leave.',
        text: 'You put some salt on the outer sill, for whoever borrows. You do not ask for anything back. That seems to be how it is done.', fx: [take('salt'), st('mind', 2), tense(-3), set('dawn_salt_left')] },
      { label: 'Get up and wipe the ring away', text: 'Things go missing in every house. You wipe the ring away with your sleeve so you do not have to keep looking at it.', fx: [st('mind', -1), unmark('dust_ring')] },
    ],
  },
  {
    id: 'dawn.hot_drink', title: 'Already Up', trig: 'dawn', cat: 'human',
    beats: ['comfort', 'relief'], w: 8, cd: 3,
    when: [residents('>=', 1), fire('>=', 15)],
    text: 'You wake to the fire crackling. Someone is up before you. There is a cup waiting on the fireplace stone with a saucer over it to keep the heat in.',
    choices: [
      { label: 'Get up and drink it by the fire', text: 'Hot, bitter, a little sweet. They do not ask how you slept and you do not say. You hold the cup in both hands until it is empty.', fx: [st('water', 12), st('warmth', 8), st('mind', 7), tense(-8)] },
      { label: 'Get up and take it outside', text: 'Steam comes off the cup and off your breath. You drink it on the doorstep, looking at the trees. Behind you, someone hums four notes and stops.', fx: [st('water', 12), st('warmth', 4), st('mind', 9), tense(-8)] },
    ],
  },
  {
    id: 'dawn.bird_inside', title: 'A Bird in the House', trig: 'dawn', cat: 'wild',
    beats: ['curiosity', 'relief'], w: 5, cd: 9,
    text: 'You wake to a fluttering. A wren is in the cabin, going from roof beam to shelf to window in short frantic bursts. It hits the glass and sits stunned on the sill, beak open.',
    choices: [
      { label: 'Get up, open the door and stand back', time: 10, text: 'It takes a while to find the opening. Then it is out and over the clearing, low and whirring, scolding as it goes. The room is very quiet after.', fx: [st('mind', 4), st('warmth', -3), tense(-3)] },
      { label: 'Get up and catch it in a cloth', time: 5,
        outcomes: [
          { w: 5, text: 'It weighs nothing. Its heart beats fast against your fingers. You open your hands on the doorstep and it sits a second, then flies.', fx: [st('mind', 6), tense(-4)] },
          { w: 2, if: [fire('<', 13)], text: 'It dodges you into the cold fireplace and is gone up the chimney in a puff of soot. So that is how it came in.', fx: [st('mind', 1)] },
        ] },
    ],
  },
  {
    id: 'dawn.well_rope', title: 'The Well Rope', trig: 'dawn', cat: 'cabin',
    beats: ['unease', 'curiosity'], w: 5, cd: 5,
    when: [up('well_windlass'), feature('well'), any(wx('frost', 'snow', 'blizzard'), season('winter'))],
    text: 'You wake to hard cold. Frost has crept up the inside of the window. You need water today, and the well rope was wet when you last left it.',
    choices: [
      { label: 'Get up and go out to the well', goto: 'dawn.well_rope.out' },
    ],
    sub: [
      {
        id: 'dawn.well_rope.out',
        text: 'The well rope is frozen stiff as a rail, standing up out of the shaft at an angle. The bucket hangs somewhere below, locked in ice. Frost has coated the winch white.',
        choices: [
          { label: 'Work it loose bare-handed', risk: 'uncertain', time: 20,
            outcomes: [
              { w: 6, mods: [{ if: [fire('>=', 30)], mul: 1.3 }], text: 'You flex it a hand\'s width at a time, ice cracking off in sleeves. The bucket comes up with a skin of ice on the water.', fx: [st('warmth', -6), give('clean_water', 3)] },
              { w: 2, text: 'It gives all at once. By then your fingertips are white and numb, and they stay that way however long you hold them to the fire afterwards.', fx: [hurt('frostnip'), st('warmth', -10), give('clean_water', 3)] },
            ] },
          { label: 'Thaw it with hot water', needs: [fire('>=', 30), hasTag('boiler'), hasTag('water')], hint: 'You need a good fire, water, and something to heat it in.', time: 20,
            text: 'You heat water over the fire and pour it down the rope, steam rolling off into the shaft. The winch turns. From far down comes the knock of the bucket finding water.', fx: [takeTag('water'), give('clean_water', 3), st('mind', 2)] },
          { label: 'Leave it until noon', text: 'It will soften by noon or it will not. You look down the shaft before you go in: a round of dark, and your own head, very small.', fx: [st('mind', -1)] },
        ],
      },
    ],
  },
  {
    id: 'dawn.sunrise', title: 'Sunrise', trig: 'dawn', cat: 'quiet',
    beats: ['relief', 'comfort'], w: 7, cd: 8,
    when: [day('>=', 5), wx('clear', 'mild')],
    text: 'You wake to light on your face. Sun, the real thing, coming over the east ridge and in through the window in one clean bar.',
    choices: [
      { label: 'Get up and stand in it', time: 15, text: 'You stand outside with your face up and your eyes shut, red behind the lids. The fir shadows lie long across the clearing. You had started to forget what this felt like.', fx: [st('mind', 12), st('warmth', 6), tense(-12)] },
      { label: 'Get up and wake the others for it', if: [residents('>=', 1)], time: 15, text: 'They come out grumbling and stop on the step. Nobody speaks. Someone laughs once, for no reason, and nobody asks why.', fx: [st('mind', 14), st('warmth', 5), tense(-12)] },
    ],
  },
  {
    id: 'dawn.shoe', title: 'A Shoe', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, once: true,
    when: [day('>=', 5)],
    text: 'You wake and lie listening. Some time in the night you heard one light step on the doorstep, and nothing after it.',
    choices: [
      { label: 'Get up and open the door', goto: 'dawn.shoe.step' },
    ],
    sub: [
      {
        id: 'dawn.shoe.step',
        text: [
          { if: [wx('drizzle', 'rain', 'downpour', 'storm')], t: 'On the doorstep, one shoe. A child\'s, brown, buckled, the toe scuffed pale. It is set down neatly, pointing at the door. The step is wet with rain. The shoe is dry.' },
          { t: 'On the doorstep, one shoe. A child\'s, brown, buckled, the toe scuffed pale. It is set down neatly, pointing at the door.' },
        ],
        choices: [
          { label: 'Bring it in', text: 'You stand it by the fireplace to air, as you would for anyone. All day you catch yourself listening for the other one.', fx: [st('mind', -4), note('dawn_shoe')] },
          { label: 'Turn it to face the trees', text: 'You turn it round with one finger so it points the way it came. You cannot say why that feels like the kind thing. The next morning it is gone.', fx: [st('mind', -2), tense(-2), note('dawn_shoe')] },
          { label: 'Do not touch it', text: 'You step over it going out and coming in. At dusk it is still there. At dawn it is gone, and there is a small bare print where it stood.', fx: [st('mind', -5), note('dawn_shoe')] },
        ],
      },
    ],
  },
  {
    id: 'dawn.breath', title: 'Still Air', trig: 'dawn', cat: 'chain',
    beats: ['unease'], w: 4, cd: 6,
    when: [wx('still')],
    onEnter: [snd('silence'), tense(5)],
    text: 'You wake to a silence so complete you can hear your own blood. No birds. No drip from the eaves. Nothing moves outside the window.',
    choices: [
      { label: 'Get up and step outside', goto: 'dawn.breath.out' },
      { label: 'Stay under the covers until a bird sings', time: 30, text: 'You pull the covers up and wait. It is a long time before the first bird calls, far off, and then you get up.', fx: [st('mind', -2), st('rest', 2)] },
    ],
    sub: [
      {
        id: 'dawn.breath.out',
        text: 'No wind at all. You breathe out and the breath hangs in front of you, a small grey shape, and does not thin. You count to ten. It is still there.',
        choices: [
          { label: 'Walk through it', text: 'It parts round your face, cool and faintly damp, and closes again behind you. When you look back there are two shapes hanging there. You only breathed once.', fx: [st('mind', -5)] },
          { label: 'Go back inside', time: 30, text: 'You shut the door on it. Through the window you watch it hang over the step for half an hour, at about the height of a mouth.', fx: [st('mind', -3)] },
          { label: 'Hold your breath and wait', time: 5, text: 'With no more breath to join it, it drifts at last, slowly, towards the treeline, though nothing stirs the grass. Something out there is breathing in.', fx: [st('mind', -6), tense(4)] },
        ],
      },
    ],
  },
  {
    id: 'dawn.birds_leave', title: 'The Birds Go', trig: 'dawn', cat: 'wild',
    beats: ['unease', 'suspense'], w: 3, cd: 8,
    when: [day('>=', 4), not(wx('still'))],
    onEnter: [snd('birds'), tense(6)],
    text: 'You wake to a roar of wings. Every bird in the clearing goes up at once, past the window and away south over the ridge. Not one of them calls.',
    choices: [
      { label: 'Get up and look for what flushed them', time: 10,
        outcomes: [
          { w: 5, text: 'A goshawk, sliding along the treeline with its legs down. It lands in the dead fir and turns its head slowly over the clearing. Only a hawk.', fx: [st('mind', 2), tense(-5)] },
          { w: 3, text: 'Nothing. No hawk, no fox. The branches they left are still rocking. The clearing stays silent a long time, and you stand in the doorway holding your breath.', fx: [st('mind', -5), tense(4)] },
        ] },
      { label: 'Get up and keep indoors', text: 'You do the morning\'s work inside with the door shut. Around noon a single robin comes back to the woodpile, and after it, slowly, the rest.', fx: [st('mind', -2)] },
    ],
  },
  {
    id: 'dawn.embers', title: 'Embers', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 7, cd: 3,
    when: [fire('>=', 1), fire('<', 30)],
    text: 'From the bed the fireplace looks dead, a grey heap. But at its heart there is a faint red, and when you hold still you can hear a tick of settling ash.',
    choices: [
      { label: 'Get up and feed it', needs: [hasTag('tinder'), hasTag('log')], hint: 'You need kindling and a log.', time: 5, text: 'You stir the ash and it is all orange underneath. Kindling, then a log laid across. It catches on the first breath. The fire lasted the night.', fx: [takeTag('tinder'), takeTag('log'), fireAdd(25), st('mind', 5), st('warmth', 4), tense(-6)] },
      { label: 'Get up and warm your hands at it', text: 'You crouch and stir the ash. Under it the embers are orange. You spread your hands over the glow and for a minute do nothing else.', fx: [st('mind', 3), st('warmth', 3), tense(-4)] },
    ],
  },
  {
    id: 'dawn.cobwebs', title: 'Webs', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 6, cd: 5,
    when: [season('autumn'), wx('mist', 'clear', 'mild', 'overcast', 'drizzle')],
    text: 'You wake and look out. The clearing has gone grey and glittering. Dew has found every spider\'s web out there.',
    choices: [
      { label: 'Get up and walk among them', time: 10, text: 'Hundreds, slung between grass stems and along the woodpile, each strung with beads. You go to the woodpile the long way round so as not to break any.', fx: [st('mind', 6), tense(-5)] },
      { label: 'Get up and watch one spider mend', time: 10, text: 'There is a tear in a web by the door. She works round it from the outside in, unhurried, paying out line. In ten minutes the hole is gone.', fx: [st('mind', 5), tense(-4)] },
    ],
  },
  {
    id: 'dawn.deer', title: 'Deer', trig: 'dawn', cat: 'wild',
    beats: ['comfort', 'curiosity'], w: 6, cd: 5,
    text: 'You wake to a small steady sound outside: a soft tearing, a pause, another. Something is grazing in the clearing.',
    choices: [
      { label: 'Get up and look out of the window', time: 10, text: 'Three roe deer at the far edge of the clearing, brown and ordinary, their breath smoking. One lifts her head toward the cabin, ears turning, and goes on chewing. One by one they step back into the trees.', fx: [st('mind', 6), tense(-6)] },
      { label: 'Get up and open the door quietly', text: [
        { if: [SNOWY], t: 'The hinge creaks. At the far edge of the clearing three roe deer lift their heads, and in three bounds they are gone. Where they stood: scraped snow and a few dark pellets.' },
        { t: 'The hinge creaks. At the far edge of the clearing three roe deer lift their heads, and in three bounds they are gone. Where they stood: flattened grass and a few dark pellets.' },
      ], fx: [st('mind', 2), tense(-2)] },
    ],
  },
  {
    id: 'dawn.clean_snow', title: 'Clean Snow', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 7, cd: 4,
    when: [wx('snow')],
    text: 'You wake to a blue-white light at the window, brighter than it should be. It snowed in the night, and it is still snowing, lightly.',
    choices: [
      { label: 'Get up and make the first tracks', time: 5, text: 'The new snow is a hand deep from the door to the trees. Not a mark on it, not a bird\'s foot. Your boots squeak in it. From the woodpile you look back: one line of tracks, yours.', fx: [st('mind', 6), st('warmth', -2), tense(-7)] },
      { label: 'Get up and look from the window', text: 'The new snow lies a hand deep from the door to the trees, without a mark on it. Nothing came in the night. You stand at the window a while and let it lie.', fx: [st('mind', 5), tense(-6)] },
    ],
  },
  {
    id: 'dawn.robin', title: 'A Robin', trig: 'dawn', cat: 'quiet',
    beats: ['comfort'], w: 7, cd: 4,
    when: [up('chopping_block'), not(wx('still', 'blizzard', 'storm'))],
    text: 'You wake to a robin singing outside, close to the door. A thin, bright, complicated song.',
    choices: [
      { label: 'Get up and listen at the door', time: 5, text: 'It is on the chopping block, chest out. It stops when the door opens, looks you over, and starts again from the beginning. When it finishes, it drops to the wood chips to look for grubs.', fx: [st('mind', 6), tense(-6)] },
    ],
  },
  {
    id: 'dawn.slept_well', title: 'Late', trig: 'dawn', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 8, cd: 3,
    when: [stat('rest', '>=', 70), stat('warmth', '>=', 50)],
    text: 'You lie still a while. The light has reached the far wall. No dream came up with you. Your body is warm and heavy, and for once entirely your own.',
    choices: [
      { label: 'Lie one minute more, then get up', time: 10, text: 'You watch the dust turn in the light. Nothing needs you this minute. Then you get up and see to the fireplace.', fx: [st('rest', 6), st('mind', 6), tense(-8)] },
    ],
  },

  // ========================================================== MORNINGS AFTER (flag-driven)
  {
    id: 'dawn.north_wall_after', title: 'The North Wall', trig: 'dawn', cat: 'chain',
    beats: ['relief', 'curiosity'], w: 10, cd: 0, awake: true,
    when: [flag('night_wall_leaned')],
    onEnter: [unset('night_wall_leaned')],
    text: [
      { if: [woke()], t: 'You wake remembering the weight against the north wall in the night, and the long groan of the logs. The wall is quiet now.' },
      { t: 'It is light now. All night you thought about the weight against the north wall, and the long groan of the logs. The wall is quiet.' },
    ],
    choices: [
      { label: 'Get up and go round to the north wall', if: [woke()], time: 5, goto: 'dawn.north_wall_after.look' },
      { label: 'Go round to the north wall', if: [awake()], time: 5, goto: 'dawn.north_wall_after.look' },
    ],
    sub: [
      {
        id: 'dawn.north_wall_after.look',
        text: [
          { if: [SNOWY], t: 'Nothing is there. The snow is pressed flat in an oval longer than the cabin, and the logs are green with a rub of moss.' },
          { t: 'Nothing is there. The grass is pressed flat in an oval longer than the cabin, and the logs are green with a rub of moss.' },
        ],
        choices: [
          { label: 'Follow the pressed track', time: 10, text: 'A strip as wide as a cart track leads to the trees and in among them. It ends among boulders. You count them. You do not know how many there were before.', fx: [st('mind', -3)] },
          { label: 'Scrape some moss from the logs', text: 'It comes away in a cold wet pad that smells of deep shade. Good for filling gaps between logs.', fx: [give('moss', 2), st('mind', 1)] },
        ],
      },
    ],
  },
  {
    id: 'dawn.under_window', title: 'Under the Window', trig: 'dawn', cat: 'chain',
    beats: ['unease', 'relief'], w: 10, cd: 0, awake: true,
    when: [flag('night_tall_close')],
    onEnter: [unset('night_tall_close'), cue('shadow')],
    text: [
      { if: [woke()], t: 'You wake to daylight and birds. Your first thought is of the tall shape that stood so near your window in the dark.' },
      { t: 'Daylight, and birds again. The tall shape that stood so near your window in the dark is gone.' },
    ],
    choices: [
      { label: 'Get up and look under the window', if: [woke()], goto: 'dawn.under_window.look' },
      { label: 'Go out and look under the window', if: [awake()], goto: 'dawn.under_window.look' },
    ],
    sub: [
      {
        id: 'dawn.under_window.look',
        text: [
          { if: [SNOWY], t: 'Under the window the snow lies smooth, except for two bare patches side by side, each a little longer than a foot. The grass in them is dry.' },
          { if: [any(season('autumn', 'thaw'), wx('mist', 'fog', 'drizzle'))], t: 'Under the window the dew lies grey on everything except two patches of grass, side by side, quite dry, each a little longer than a foot.' },
          { t: 'Under the window the grass is pressed down in two patches, side by side, each a little longer than a foot. Nothing else is marked.' },
        ],
        choices: [
          { label: 'Stand in them', text: 'You fit your boots to the two places and look in through your own window. From here you can see the bed very plainly, and the pillow, and the bench.', fx: [st('mind', -5)] },
          { label: 'Scatter ash over them', needs: [has('ash')], hint: 'You have no ash gathered.', text: 'A handful of grey over each. It is all you know to do. The birds go on singing.', fx: [take('ash'), st('mind', 3), tense(-4)] },
          { label: 'Leave them alone', text: 'By mid-morning you could not find the places again. You know roughly where they were. You walk round that part of the yard anyway.', fx: [st('mind', -2)] },
        ],
      },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'dawn_ash', tab: 'fact', title: 'The ash line holds', text: 'The ash across my doorstep was pressed from outside in the night. The inner edge had not moved.' },
  { id: 'dawn_ash_inside', tab: 'question', title: 'Scuffed from inside', text: 'The ash line was dragged from the inside, toward the door. Something in my own house went as far as the line and stopped. I slept through it.' },
  { id: 'dawn_small_feet', tab: 'question', title: 'Small feet at the fireplace', text: 'A child\'s bare footprints in ash, starting from nowhere on my floor and stopping at the fireplace stone. None led away.' },
  { id: 'dawn_dream_walking', tab: 'question', title: 'Their dream of me', text: 'Someone at my table dreamed of everyone walking in the trees, with me in front. They said I knew the way.' },
  { id: 'dawn_dream_true', tab: 'question', title: 'The woman with the headscarf', text: 'A dream told by the fire: a woman hanging a black, rose-patterned scarf on the lean-to nail, cross that nobody had thanked her. Worth watching the nail.' },
  { id: 'dawn_dream_same', tab: 'question', title: 'Two dreamers, one dream', text: 'Two people under my roof dreamed the same thing on the same night: a door in a hillside, steps down, and something breathing in.' },
  { id: 'dawn_tracks', tab: 'question', title: 'Tracks round the cabin', text: 'Something walked a full circle close under my walls in the night, and stopped at every window.' },
  { id: 'dawn_shoe', tab: 'object', title: 'One shoe', text: 'A child\'s buckled shoe, left on my doorstep, pointing at the door. Only the one.' },
];
