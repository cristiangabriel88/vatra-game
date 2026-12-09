// Night encounters: the player is asleep or sitting up at the cabin between 23:00 and 05:00.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  any, not, flag, noflag, v, has, hasTag, wx, season, day, up, fire, residents, lowMind,
  give, take, takeTag, st, set, inc, hurt, note, tense, dmg, later, snd, cue, fireAdd, mark,
} from '../../engine/dsl';

export const encounters: Encounter[] = [
  // ====================================================================== THREE KNOCKS
  {
    id: 'night.knocks_first', title: 'Three Knocks', trig: 'night', cat: 'chain',
    beats: ['unease', 'suspense'], w: 4, cd: 4,
    when: [day('>=', 3), v('knocks', '<', 2)],
    onEnter: [inc('knocks'), snd('knock3'), cue('knock'), tense(8)],
    text: 'A knock at the door. One, slow, knuckle on wood. The window has gone the grey of the hour before dawn. Nobody calls out. You can feel the next one being considered.',
    choices: [
      {
        label: 'Open at the first knock', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 6, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
            text: 'Nobody. Cold air and the smell of leaf mould. You shut the door before a second knock can come, and none does.',
            fx: [st('mind', -2), tense(-3)] },
          { w: 2, mods: [{ if: [flag('ash_line_laid')], mul: 0.4 }],
            text: 'Nobody. One porch board is wet in the shape of nothing in particular. You close the door. The second knock lands under your hand, and you let go of the latch.',
            fx: [st('mind', -5), tense(4)] },
        ],
      },
      { label: 'Wait for the next', goto: 'night.knocks_first.third' },
      {
        label: 'Speak through the door', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 5, mods: [{ if: [flag('door_barred')], mul: 1.5 }, { if: [flag('ash_line_laid')], mul: 1.5 }],
            text: '"Who is it?" Your voice sounds borrowed. A pause, then a scrape on the step, like feet being wiped. Nothing more comes.',
            fx: [st('mind', -3)] },
          { w: 2,
            text: '"Who is it?" The second knock answers, lower on the door than the first. About the height of your knee.',
            fx: [st('mind', -6), tense(5)] },
        ],
      },
      {
        label: 'Lie still and say nothing', time: 20,
        text: 'A second. A long gap. A third. Then only the fire ticking. It was a question, you think, and saying nothing was an answer it accepts.',
        fx: [set('know_custom_knock'), note('custom_knock'), st('mind', 2), tense(-4)],
      },
    ],
    sub: [
      {
        id: 'night.knocks_first.third',
        text: 'The second comes. Then, after a gap long enough to hope in, the third. The latch does not move. Whatever knocked is waiting to see what you do.',
        choices: [
          {
            label: 'Open the door', risk: 'risky', time: 5,
            outcomes: [
              { w: 5, mods: [{ if: [flag('ash_line_laid')], mul: 0.3 }, { if: [flag('door_barred')], mul: 0.6 }],
                text: 'Nobody. But the cold does not stay on the porch. It goes past you at hip height, unhurried, like a guest who knows the house. In the morning something small is gone from the shelf.',
                fx: [st('mind', -9), takeTag('cup'), tense(8), mark('dust_ring'), later('night.knocks_return', 3)] },
              { w: 3,
                text: 'Nobody. The fire leans toward the open door until you shut it. You stand a while with your back against the wood.',
                fx: [st('mind', -4), fireAdd(-5)] },
              { w: 2, if: [flag('ash_line_laid')], mods: [{ if: [flag('ash_line_laid')], mul: 3 }],
                text: 'The cold comes as far as the ash and no further. The grey line bows inward, like a held breath, then lies flat. You close the door very gently.',
                fx: [st('mind', -2), tense(-2)] },
              { w: 4, if: [flag('door_barred')],
                text: 'You have the bar half lifted when you understand that you do not want to. You set it back in its brackets. Outside, something is patient about it, and then is gone.',
                fx: [st('mind', -2)] },
            ],
          },
          {
            label: 'Speak through the door', risk: 'uncertain',
            outcomes: [
              { w: 5, mods: [{ if: [flag('door_barred')], mul: 1.5 }, { if: [flag('ash_line_laid')], mul: 1.5 }],
                text: '"Not tonight," you say, not knowing why those words. A board creaks as weight comes off it. That is all.',
                fx: [st('mind', -2)] },
              { w: 2,
                text: '"Go away." A long quiet. Then one soft knock more, a fourth, which you had not known was possible.',
                fx: [st('mind', -6), tense(5)] },
            ],
          },
          {
            label: 'Stay silent', time: 20,
            text: 'You stand with your hand an inch from the latch and do nothing at all. After a time the porch is only a porch. Three knocks; never the third. You will remember.',
            fx: [set('know_custom_knock'), note('custom_knock'), st('mind', 1), tense(-3)],
          },
        ],
      },
    ],
  },
  {
    id: 'night.knocks_cupboard', title: 'Three Knocks', trig: 'night', cat: 'chain',
    beats: ['suspense', 'unease'], w: 3, cd: 7,
    when: [day('>=', 7), v('knocks', '>=', 2)],
    onEnter: [inc('knocks'), snd('knock3'), cue('knock'), tense(10)],
    text: [
      { if: [lowMind()], t: 'A knock. Not the door. The cupboard by the fireplace, from the inside, where there is a shelf of jars and no room for a hand. You think you hear it clear its throat.' },
      { t: 'A knock. Not the door. It comes from the cupboard by the fireplace, from the inside, where there is a shelf of jars and no room for a hand.' },
    ],
    choices: [
      {
        label: 'Open the cupboard at the first', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 6, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
            text: 'Jars. A mousetrap, unsprung. The back board is cold to the touch and nothing else. You shut the cupboard and no second knock comes.',
            fx: [st('mind', -3)] },
          { w: 2, mods: [{ if: [fire('>=', 30)], mul: 0.5 }],
            text: 'Jars, and behind the jars a dark that goes back further than the wall is thick. You close the door on it. The second knock comes from the same place, patiently.',
            fx: [st('mind', -7), tense(5)] },
        ],
      },
      { label: 'Wait', goto: 'night.knocks_cupboard.third' },
      {
        label: 'Speak to the cupboard', risk: 'uncertain',
        outcomes: [
          { w: 4, mods: [{ if: [flag('ash_line_laid')], mul: 1.5 }],
            text: '"There is nothing for you in there." A jar shifts on the shelf, a small glass sound, like someone setting down a drink to listen. Then quiet.',
            fx: [st('mind', -3)] },
          { w: 2,
            text: '"Who let you in?" Two knocks, quick, close together. It is the first time it has hurried. You wish you had not asked.',
            fx: [st('mind', -7), tense(6)] },
        ],
      },
      {
        label: 'Say nothing. Keep your eyes on the fire', time: 20,
        text: 'Second. Third. The cupboard door moves a finger\'s width on its own weight and stops. You watch the flames until the window pales. The rule holds indoors too.',
        fx: [set('know_custom_knock'), note('custom_knock'), st('mind', -1), st('rest', -4), tense(-3)],
      },
    ],
    sub: [
      {
        id: 'night.knocks_cupboard.third',
        text: 'The second. The third. The cupboard latch is a wooden peg on a nail. It turns a little, from your side, with nobody touching it, and stops short of open.',
        choices: [
          {
            label: 'Open it', risk: 'risky', time: 5,
            outcomes: [
              { w: 5, mods: [{ if: [flag('ash_line_laid')], mul: 0.4 }, { if: [fire('>=', 30)], mul: 0.6 }],
                text: 'Empty of anything but jars. Every jar has been turned so its label faces the back. Cold spills over your feet and across the floor. By morning a small thing is missing.',
                fx: [st('mind', -10), takeTag('cup'), tense(8), mark('jars_turned'), later('night.knocks_return', 3)] },
              { w: 3, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
                text: 'Jars, and a smell of wet stone. The firelight reaches in and finds the back board where it should be. You peg the door and sit down hard.',
                fx: [st('mind', -4)] },
              { w: 2, if: [flag('ash_line_laid')],
                text: 'Nothing in the cupboard. But at the doorstep the ash has drawn itself tight as a wire, as if the door, not the cupboard, were where it mattered.',
                fx: [st('mind', -3)] },
            ],
          },
          {
            label: 'Hold the peg shut', time: 20,
            text: 'You put your thumb on the peg and keep it there. It does not push back. It only waits, the way a child waits behind a door, and at some point is not there.',
            fx: [set('know_custom_knock'), note('custom_knock'), st('mind', -2), st('rest', -4)],
          },
        ],
      },
    ],
  },
  {
    id: 'night.knocks_coin', title: 'Three Knocks', trig: 'night', cat: 'chain',
    beats: ['curiosity', 'unease', 'discovery'], w: 3, once: true,
    when: [day('>=', 12), v('knocks', '>=', 4)],
    onEnter: [inc('knocks'), snd('knock3'), cue('knock'), tense(4)],
    text: 'Three knocks, all at once this time, light as a fingernail, low on the window frame. Then a small flat sound on the outer windowsill. Something being set down.',
    choices: [
      {
        label: 'Go to the window', time: 5,
        text: 'Nobody at the glass. On the windowsill, a coin worn smooth on both faces, placed square to the frame. You raise the sash a hand\'s width and take it in. It is not cold.',
        fx: [give('knocker_coin'), st('mind', -2), tense(-2)],
      },
      {
        label: 'Say "Thank you" through the glass', time: 5,
        text: 'The words fog the pane. Outside, a pause with something pleased in it. When you look, there is a coin on the windowsill, worn blank, and no marks in the dew.',
        fx: [give('knocker_coin'), st('mind', 2), tense(-4)],
      },
      {
        label: 'Stay in bed until light', time: 60,
        text: 'You lie and listen to nothing. At first light it is still there on the windowsill: a coin, both faces rubbed smooth. Payment, or change. You cannot think for what.',
        fx: [give('knocker_coin'), st('mind', 1)],
      },
    ],
  },
  {
    id: 'night.knocks_return', title: 'One Knock', trig: 'manual', cat: 'chain',
    beats: ['curiosity', 'relief'], w: 0,
    onEnter: [snd('creak')],
    text: 'One knock. Only one, and nothing after it. On the step, set square to the door: an enamel cup, upside down, washed. You are not certain it was ever yours.',
    choices: [
      { label: 'Take it in', text: 'It is dry inside and smells faintly of rain. You put it on the shelf. It fits the gap in the dust.', fx: [give('cup'), st('mind', -1), tense(-3)] },
      { label: 'Leave it on the step', text: 'You shut the door on it. By evening it has gone again, and you feel somehow that you have been rude.', fx: [st('mind', -2)] },
    ],
  },

  // ================================================================ THE STAG AT THE WINDOW
  {
    id: 'night.stag', title: 'The Stag at the Window', trig: 'night', cat: 'wild',
    beats: ['suspense', 'curiosity'], w: 3, cd: 8,
    when: [day('>=', 5)],
    onEnter: [cue('stag'), tense(8)],
    text: 'Something pale stands a few paces from the window. A stag, white as a peeled branch, breath smoking. It is looking in. Behind its antlers there seem to be more antlers.',
    choices: [
      {
        label: 'The lamp in the window is burning. Stand beside it', if: [flag('window_lamp_lit')],
        text: 'It comes no nearer than the edge of the lamplight, as if the light were a fence. After a while it turns its long head and walks back into the trees.',
        fx: [st('mind', 2), tense(-6), note('night_stag')],
      },
      {
        label: 'Set a light on the windowsill', if: [noflag('window_lamp_lit')], needs: [hasTag('light')],
        hint: 'You have nothing to light.', time: 5,
        text: 'You put the flame against the glass. The stag steps back once, exactly, and stands at the new distance. Then it goes, without turning its back on the light.',
        fx: [st('mind', 1), tense(-5), note('night_stag')],
      },
      {
        label: 'Draw the shutters', if: [up('shutters')], time: 5,
        text: 'The shutters close on its face. You hear it breathe at the boards, a slow wet sound, and once the tick of antler on wood. It is a long time going.',
        fx: [st('mind', -3), st('rest', -4), note('night_stag')],
      },
      {
        label: 'Hang a blanket over the glass', if: [not(up('shutters'))], risk: 'uncertain', time: 5,
        outcomes: [
          { w: 5, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
            text: 'You cannot see it now. That is not the same as it being gone. Its shadow does not fall on the blanket, though the moon is behind it.',
            fx: [st('mind', -4), st('rest', -4), note('night_stag')] },
          { w: 2,
            text: 'The blanket slips from one nail. In the gap, very close, an eye the colour of milk. You pin the corner back with a shaking hand.',
            fx: [st('mind', -8), st('rest', -6), note('night_stag')] },
        ],
      },
      {
        label: 'Go out to it', risk: 'risky', time: 20,
        outcomes: [
          { w: 3, if: [noflag('night_tine_taken')], mods: [{ if: [fire('>=', 30)], mul: 1.5 }, { if: [not(hasTag('light'))], mul: 1.5 }],
            text: 'It lets you come within arm\'s reach, lowers its head, and scrapes one antler along the porch post. A point snaps off at your feet. When you look up there is only its breath left in the air.',
            fx: [give('antler_tine'), set('night_tine_taken'), st('mind', -3), st('warmth', -5), note('night_stag')] },
          { w: 3, mods: [{ if: [hasTag('light')], mul: 2 }],
            text: 'It backs away at exactly your pace, keeping the distance. At the treeline it stops. So do you. It is you who goes home first.',
            fx: [st('warmth', -6), st('mind', -2), note('night_stag')] },
          { w: 3, mods: [{ if: [fire('>=', 30)], mul: 0.6 }],
            text: 'You follow further than you meant to. When you turn, the cabin window is a small dull square, a long way off. Your feet are numb. You do not remember the walking.',
            fx: [st('warmth', -12), st('mind', -7), st('rest', -6), note('night_stag')] },
          { w: 2,
            text: 'Close to, you see the second set of antlers is not its own. Something stands behind it, taller, keeping still. You walk backwards all the way to the door.',
            fx: [st('mind', -10), st('warmth', -5), tense(6), note('night_stag')] },
        ],
      },
    ],
  },

  // ==================================================================== THE BORROWED VOICE
  {
    id: 'night.borrowed_voice', title: 'A Voice You Know', trig: 'night', cat: 'chain',
    beats: ['suspense', 'danger'], w: 3, cd: 9,
    when: [day('>=', 6), residents('>=', 1), noflag('answered_voice')],
    onEnter: [snd('voice'), tense(10)],
    text: 'A voice you know calls from the yard, asking to be let in, saying it is cold. You know the voice because its owner is asleep four steps from you, mouth a little open.',
    choices: [
      {
        label: 'Wake them', time: 10,
        outcomes: [
          { w: 5,
            text: 'They wake, listen, and go grey. "That\'s me," they whisper. Neither of you answers. The voice asks twice more, in the same words, with the same small cough, and stops.',
            fx: [st('mind', -4), st('rest', -5), note('night_borrowed')] },
          { w: 3, mods: [{ if: [flag('know_custom_ash')], mul: 0.3 }],
            text: 'They listen with a hand over their own mouth. "My grandmother put ash across the door for this," they say. "A line, side to side. I thought it was for mice."',
            fx: [st('mind', -3), st('rest', -5), set('know_custom_ash'), note('custom_ash'), note('night_borrowed')] },
        ],
      },
      {
        label: 'Answer it', risk: 'risky',
        outcomes: [
          { w: 5,
            text: '"You\'re in here," you say, loudly, to the door. A pause. Then the voice says your own words back, in your own voice, trying the shape of them.',
            fx: [set('answered_voice'), hurt('marked'), st('mind', -8), tense(10), note('night_borrowed'), later('night.voice_returns', 2)] },
          { w: 3,
            text: '"Who\'s there?" Silence, and the sense of something leaning close to the wood to hear you better. It does not ask again tonight. It has what it came for.',
            fx: [set('answered_voice'), hurt('marked'), st('mind', -5), tense(8), note('night_borrowed'), later('night.voice_returns', 3)] },
        ],
      },
      {
        label: 'Bar the door and say nothing', risk: 'uncertain', time: 15,
        outcomes: [
          { w: 5, mods: [{ if: [flag('door_barred')], mul: 2 }, { if: [flag('ash_line_laid')], mul: 2 }],
            text: 'You make the door fast and sit with your back to it. The voice asks, and asks, each time exactly alike. Some time before light it stops in the middle of a word.',
            fx: [st('mind', -3), st('rest', -5), note('night_borrowed')] },
          { w: 2,
            text: 'The asking moves round the house. Door, window, north wall, chimney. At the chimney it is very quiet and very near. You keep your teeth shut on your own name.',
            fx: [st('mind', -7), st('rest', -8), note('night_borrowed')] },
        ],
      },
    ],
  },
  {
    id: 'night.voice_returns', title: 'The Voice Again', trig: 'manual', cat: 'chain',
    beats: ['suspense', 'danger'], w: 0,
    onEnter: [snd('voice'), tense(8)],
    text: [
      { if: [flag('ash_line_laid')], t: 'The voice is back in the yard. Yours, this time, calling you by name to come out. It comes up the step and stops where the ash begins.' },
      { t: 'The voice is back in the yard. It is your voice now. It calls your name the way you would call it, and it tries the latch the way you would try it.' },
    ],
    choices: [
      {
        label: 'Watch the ash line', if: [flag('ash_line_laid')],
        text: 'The ash stirs, as if breathed on, and settles. The voice says your name once more, puzzled, like someone reading it off a door. Then footsteps going away, and they do not come back.',
        fx: [set('night_voice_ended'), st('mind', 6), tense(-10)],
      },
      {
        label: 'Say nothing', if: [noflag('ash_line_laid')], time: 20,
        text: 'You hold your breath until your ears ring. It calls until the window greys. It knows you are in here. It is in no hurry at all.',
        fx: [st('mind', -5), st('rest', -6), later('night.voice_returns', 2)],
      },
      {
        label: 'Wake someone', if: [noflag('ash_line_laid'), residents('>=', 1)], time: 10,
        text: 'They hear it and look at you, then at the door, then at you. "Ash," they say at last. "Across the doorstep. The old women swore by it." Outside, you go on calling.',
        fx: [st('mind', -4), st('rest', -4), set('know_custom_ash'), note('custom_ash'), later('night.voice_returns', 2)],
      },
      {
        label: 'Answer again', if: [noflag('ash_line_laid')], risk: 'risky',
        text: '"Leave me alone." It repeats this, pleased, twice, getting the tiredness right. You understand that you have just given it more to work with.',
        fx: [st('mind', -9), tense(6), later('night.voice_returns', 1)],
      },
    ],
  },

  // ======================================================================== THE TALL QUIET
  {
    id: 'night.tall_quiet', title: 'The Still', trig: 'night', cat: 'chain',
    beats: ['suspense', 'unease'], w: 3, cd: 8,
    when: [day('>=', 6), wx('still')],
    onEnter: [cue('figure'), snd('silence'), tense(10)],
    text: 'No wind. No owl. From the window, at the treeline, a figure too tall for its width, arms straight down. It does not sway as standing people sway.',
    choices: [
      { label: 'Keep looking', goto: 'night.tall_quiet.watch' },
      { label: 'Look away', goto: 'night.tall_quiet.nearer' },
      {
        label: 'Close the shutters', if: [up('shutters')], time: 5,
        text: 'You close them without looking up. All night you know precisely where it would be standing if you opened them. You do not open them.',
        fx: [st('mind', -3), st('rest', -3), note('night_tall')],
      },
    ],
    sub: [
      {
        id: 'night.tall_quiet.watch',
        text: 'You watch until your eyes water. It does not shift its weight. Your eyelids are very heavy, and the fire wants seeing to, and it is such a small thing, to glance away.',
        choices: [
          {
            label: 'Do not look away until light', time: 180,
            text: 'You sit it out, hour on hour, eyes burning. At first light the treeline is only trees. You never saw it leave, because you never looked away.',
            fx: [st('rest', -14), st('mind', -2), note('night_tall')],
          },
          { label: 'Glance at the fire', goto: 'night.tall_quiet.nearer' },
        ],
      },
      {
        id: 'night.tall_quiet.nearer',
        onEnter: [cue('figure'), tense(4)],
        text: 'One breath, and you look back. It is beside the woodshed now. Same posture. Nothing crossed the clearing; there was no sound of crossing.',
        choices: [
          {
            label: 'Hold it there with your eyes', time: 180,
            text: 'You hold it. It lets itself be held. When the sky pales it is a fence post, then not even that. Your neck aches as if you had carried something.',
            fx: [st('rest', -14), st('mind', -4), note('night_tall')],
          },
          { label: 'Look away again', goto: 'night.tall_quiet.close' },
        ],
      },
      {
        id: 'night.tall_quiet.close',
        onEnter: [cue('shadow'), tense(6)],
        text: 'By the well. Near enough to see that no breath smokes from it in this cold. Its face is toward your window, or else it has nothing to turn.',
        choices: [
          {
            label: 'Watch it until dawn', time: 180,
            text: 'You do not blink more than you must. It does nothing. It goes on doing nothing with great attention. At dawn the yard is empty and you are shaking with tiredness.',
            fx: [st('rest', -16), st('mind', -5), set('night_tall_close'), note('night_tall')],
          },
          {
            label: 'Turn your back and face the fire', time: 120,
            text: 'You sit with your back to the glass. Behind you the window darkens, slowly, as when someone stands close to it. You do not look. Dawn takes a very long time.',
            fx: [st('mind', -10), st('rest', -8), set('night_tall_close'), note('night_tall')],
          },
        ],
      },
    ],
  },

  // ============================================================================ DISTURBANCES
  {
    id: 'night.footsteps', title: 'Footsteps', trig: 'night', cat: 'cabin',
    beats: ['unease', 'suspense'], w: 3, cd: 6,
    when: [day('>=', 2)],
    onEnter: [snd('steps'), tense(6)],
    text: 'Footsteps cross the main room, unhurried, heel and toe. They stop outside the bedroom door. Whoever it is stands there without knocking, without breathing that you can hear.',
    choices: [
      {
        label: 'Open the door', risk: 'uncertain',
        outcomes: [
          { w: 4, if: [residents('>=', 1)],
            text: 'One of your own, in socks, blinking. "I thought I heard you call." You did not call. You both look at the dark room, and then go back to bed.',
            fx: [st('mind', -2)] },
          { w: 4, mods: [{ if: [fire('>=', 30)], mul: 2 }],
            text: 'The room is empty and firelit. A floorboard is settling by the fireplace, the long tick of old wood cooling. That is very probably all it was.',
            fx: [st('mind', 1), tense(-4)] },
          { w: 2, mods: [{ if: [fire('>=', 30)], mul: 0.5 }, { if: [flag('door_barred')], mul: 0.6 }],
            text: 'Nobody. The room is cold and smells of outdoors. The front door is shut. The chair by the fireplace is turned to face the bedroom.',
            fx: [st('mind', -7), tense(5), mark('chair_turned')] },
        ],
      },
      {
        label: 'Ask who is there', risk: 'uncertain',
        outcomes: [
          { w: 5,
            text: 'No answer. After a moment the steps go back the way they came, at the same pace, and stop somewhere near the fireplace.',
            fx: [st('mind', -3)] },
          { w: 2, mods: [{ if: [flag('ash_line_laid')], mul: 0.4 }],
            text: 'No answer. Then the door handle dips, slowly, to the bottom of its travel, and comes slowly back up. The steps go away.',
            fx: [st('mind', -7), tense(5)] },
        ],
      },
      {
        label: 'Lie still', time: 30,
        text: 'You count. At two hundred and something the boards give once, and the steps walk away. You do not hear a door. You do not sleep for a long while.',
        fx: [st('mind', -3), st('rest', -5)],
      },
    ],
  },
  {
    id: 'night.flue', title: 'In the Chimney', trig: 'night', cat: 'cabin',
    beats: ['unease', 'curiosity'], w: 4, cd: 6,
    onEnter: [snd('scratch'), tense(4)],
    text: 'Scratching in the chimney. Dry, deliberate, working downward a hand\'s width at a time. A little soot patters into the fireplace.',
    choices: [
      {
        label: 'Build the fire up', needs: [hasTag('log')], hint: 'You have no logs to hand.', time: 10,
        outcomes: [
          { w: 6,
            text: 'The flames climb. Above them a scrabble, a rush of wings, and a jackdaw\'s furious opinion going away over the roof. You laugh, a little too long.',
            fx: [takeTag('log'), fireAdd(20), st('mind', 2), tense(-5)] },
          { w: 2,
            text: 'The flames climb. The scratching stops, not startled, just finished. No wings. Whatever it was goes back up as slowly as it came down.',
            fx: [takeTag('log'), fireAdd(20), st('mind', -4)] },
        ],
      },
      {
        label: 'Rap on the chimney breast', risk: 'uncertain',
        outcomes: [
          { w: 5,
            text: 'It stops. A clot of soot and a few twigs drop into the grate: the start of a nest. Something flutters off into the dark.',
            fx: [give('twigs', 1), dmg('chimney', -2), tense(-3)] },
          { w: 2,
            text: 'It stops. Then, from inside the brickwork at the height of your face, something raps back. Once. You take your hand off the stone.',
            fx: [st('mind', -6), tense(5)] },
        ],
      },
      {
        label: 'Leave it', time: 30,
        text: 'It works its way down to just above the chimney flap and stays there, shifting now and then, until the birds start. In the morning there is soot on the fireplace stone and nothing else.',
        fx: [st('rest', -5), st('mind', -2), dmg('chimney', -2), mark('soot')],
      },
    ],
  },
  {
    id: 'night.far_bell', title: 'A Bell, Far Off', trig: 'night', cat: 'quiet',
    beats: ['unease', 'curiosity'], w: 3, cd: 8,
    when: [day('>=', 4)],
    onEnter: [snd('bell')],
    text: [
      { if: [residents('>=', 1)], t: 'A bell, far down the valley, slow as a pulse. You sit up. By the fire someone else is awake too, looking at you, not at the window.' },
      { t: 'A bell, far down the valley, slow as a pulse. There is nobody in the village to ring one. You sit up to hear it better and it does not get any clearer.' },
    ],
    choices: [
      {
        label: 'Ask if they hear it', if: [residents('>=', 1)],
        outcomes: [
          { w: 4,
            text: '"Hear what?" They listen honestly, head tilted. "There\'s nothing. Go back to sleep." The bell tolls twice more while they are saying it.',
            fx: [st('mind', -5), note('night_bell')] },
          { w: 3,
            text: '"Since midnight," they say. "I didn\'t want to be the only one." You listen to it together until it thins away.',
            fx: [st('mind', 2), tense(-3), note('night_bell')] },
        ],
      },
      {
        label: 'Count the strokes', time: 15,
        text: 'You count nine, and a long gap, and nine. On the third round you only reach eight. You wait some time for the ninth.',
        fx: [st('mind', -3), note('night_bell')],
      },
      {
        label: 'Pull the blanket over your head',
        text: 'Wool and your own breath. The bell is still there, smaller, the way a toothache is still there. Eventually you sleep through it.',
        fx: [st('mind', -1), st('rest', -2)],
      },
    ],
  },
  {
    id: 'night.north_wall', title: 'The North Wall', trig: 'night', cat: 'wild',
    beats: ['suspense', 'unease'], w: 2, cd: 10,
    when: [day('>=', 8)],
    onEnter: [snd('creak'), cue('shake'), tense(8)],
    text: 'Something heavy settles against the north wall. The logs take the weight with a long groan and hold. Then nothing. It is not leaving. It smells of wet stone and leaf mould.',
    choices: [
      {
        label: 'Let it be', time: 30,
        text: 'You lie listening to the wall bear it. No breath, no movement. Only weight. Oddly, the cold air from the north has stopped. You sleep, in the end, in its shelter.',
        fx: [st('mind', -3), st('warmth', 4), st('rest', -3), set('night_wall_leaned'), note('night_wall')],
      },
      {
        label: 'Go out and look', risk: 'uncertain', time: 15,
        outcomes: [
          { w: 5, mods: [{ if: [hasTag('light')], mul: 1.5 }],
            text: 'Against the wall, a boulder, green with moss, taller than the edge of the roof. There has never been a boulder there. You go back in on your toes.',
            fx: [st('mind', -5), st('warmth', -5), set('night_wall_leaned'), note('night_wall')] },
          { w: 2, mods: [{ if: [hasTag('light')], mul: 0.5 }],
            text: 'In the dark you walk into it. Moss, cold and wet, and under the moss a slow give, like a flank. You stand very still. So does it.',
            fx: [st('mind', -9), st('warmth', -6), set('night_wall_leaned'), note('night_wall')] },
        ],
      },
      {
        label: 'Bang on the wall', risk: 'risky',
        outcomes: [
          { w: 4,
            text: 'Your fist on the logs. Nothing answers. It is like knocking on the hillside. You sit down again with your knuckles stinging.',
            fx: [st('mind', -3), set('night_wall_leaned'), note('night_wall')] },
          { w: 4,
            text: 'The weight shifts. The whole wall leans in a thumb\'s width; moss falls out of the gaps; a shelf empties itself. Then it settles again, heavier, as if making a point.',
            fx: [dmg('walls', -8), st('mind', -7), tense(6), set('night_wall_leaned'), note('night_wall'), mark('moss')] },
        ],
      },
    ],
  },
  {
    id: 'night.wolves', title: 'Wolves', trig: 'night', cat: 'wild',
    beats: ['danger', 'suspense'], w: 3, cd: 7,
    when: [day('>=', 4)],
    onEnter: [snd('wolf'), cue('eyes'), tense(8)],
    text: 'Wolves, close. Not howling now. You hear them padding round the cabin, the click of nails on the porch boards, one of them snuffing along the bottom of the door.',
    choices: [
      {
        label: 'Build up the fire and wait', needs: [hasTag('log')], hint: 'You have no logs to hand.', time: 30,
        text: 'Light fills the window and smoke rolls from the chimney. The padding stops. They sit a while at the edge of the firelight, then go, single file. Just wolves.',
        fx: [takeTag('log'), fireAdd(20), st('rest', -3), tense(-5)],
      },
      {
        label: 'Shout and beat a pan', risk: 'uncertain',
        outcomes: [
          { w: 6, mods: [{ if: [residents('>=', 1)], mul: 1.5 }, { if: [fire('>=', 30)], mul: 1.5 }],
            text: 'A scramble of feet, a yelp, and they are away through the brush. Your heart goes on shouting for a good while after you have stopped.',
            fx: [st('mind', -1), tense(-4)] },
          { w: 2, mods: [{ if: [flag('door_barred')], mul: 0.5 }],
            text: 'Most of them scatter. One does not. It stands on the porch and leans its weight on the door, testing, and the latch rattles. It leaves when it chooses to.',
            fx: [st('mind', -5), dmg('door', -4), st('rest', -4)] },
        ],
      },
      {
        label: 'Go out with a burning brand', risk: 'risky', needs: [fire('>=', 15)], hint: 'The fire is too low to pull a brand from.', time: 10,
        outcomes: [
          { w: 5, mods: [{ if: [hasTag('gun')], mul: 1.5 }, { if: [residents('>=', 1)], mul: 1.3 }],
            text: 'Six pairs of eyes take the light and give it back green. You swing the brand and walk at them. They give ground, grudging, and melt into the trees.',
            fx: [st('mind', 2), st('warmth', -4), tense(-6)] },
          { w: 4,
            text: 'One comes in low from the side, where the light is not. Teeth in your forearm, a wrench, and then the brand is in its face and it lets go.',
            fx: [hurt('bite'), st('health', -10), st('mind', -5), st('warmth', -4)] },
        ],
      },
      {
        label: 'Keep quiet and let them pass', time: 40,
        text: 'You sit still and breathe through your mouth. They circle twice, mark the woodshed, and move on up the valley. An ordinary hunger, going about its business.',
        fx: [st('rest', -5), st('mind', -2)],
      },
    ],
  },
  {
    id: 'night.thief', title: 'Someone at the Latch', trig: 'night', cat: 'human',
    beats: ['danger', 'suspense'], w: 3, cd: 10,
    when: [day('>=', 4)],
    onEnter: [snd('creak'), tense(8)],
    text: 'The latch lifts, a little, and is let down again. A knife blade works in the gap by the frame. Somebody breathing through their mouth. This one is a person, and hungry.',
    choices: [
      {
        label: 'Shout that you are armed', risk: 'uncertain',
        outcomes: [
          { w: 6, mods: [{ if: [flag('door_barred')], mul: 2 }, { if: [residents('>=', 1)], mul: 1.5 }, { if: [up('bell_wire')], mul: 1.3 }],
            text: 'The blade withdraws. Boots go off the porch fast, slip on the wet grass, recover. A man, running bent over, thin as a rake.',
            fx: [st('mind', -1), tense(-4), note('night_thief')] },
          { w: 2, mods: [{ if: [flag('door_barred')], mul: 0.2 }],
            text: '"So am I," says a cracked voice, and the door comes in on you. He snatches what is nearest the fireplace and is gone before you are off the floor.',
            fx: [takeTag('preserved'), st('health', -4), st('mind', -5), dmg('door', -5), note('night_thief')] },
        ],
      },
      {
        label: 'Pass food out through the gap', if: [hasTag('preserved')], time: 10,
        text: 'You open the door a hand\'s width and hold it out. Fingers, black-nailed, shaking. "God keep your fire," he says, already eating. He walks backwards out of the light.',
        fx: [takeTag('preserved'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)],
      },
      {
        label: 'Pass a plate out through the gap', if: [not(hasTag('preserved')), hasTag('meal')], time: 10,
        text: 'You hand out what was meant for breakfast. He eats it standing on your step, with his fingers, crying a little. "God keep your fire." Then he is gone.',
        fx: [takeTag('meal'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)],
      },
      {
        label: 'Give him something to eat', if: [not(hasTag('preserved')), not(hasTag('meal'))], needs: [hasTag('preserved')],
        hint: 'There is nothing in the house fit to hand through a door.',
      },
      {
        label: 'Throw the door open and go for him', risk: 'risky',
        outcomes: [
          { w: 5, mods: [{ if: [hasTag('blade')], mul: 1.4 }, { if: [hasTag('gun')], mul: 2 }, { if: [residents('>=', 1)], mul: 1.4 }],
            text: 'He is lighter than you expected, all elbows and coat. He goes off the porch backwards and runs. His knife is a table knife, ground thin.',
            fx: [st('mind', -2), st('rest', -3), note('night_thief')] },
          { w: 4,
            text: 'He is frightened, and frightened men are quick. The blade opens your forearm before either of you means it to. He stares at it, says "Sorry," and runs.',
            fx: [hurt('cut'), st('health', -8), st('mind', -4), note('night_thief')] },
        ],
      },
    ],
  },
  {
    id: 'night.thief_returns', title: 'Paid Back', trig: 'manual', cat: 'human',
    beats: ['relief', 'comfort'], w: 0,
    text: 'A bundle on the porch, tied in a rag. At the edge of the clearing the thin man stands well back, hat in both hands. He lifts one of them, and goes.',
    choices: [
      {
        label: 'Untie it',
        text: 'A wire snare, neatly made, and two trout wrapped in dock leaves, still cold from the stream. No note. He may not have his letters.',
        fx: [give('snare'), give('raw_fish', 2), st('mind', 5), tense(-6)],
      },
    ],
  },
  {
    id: 'night.roof_snow', title: 'The Roof', trig: 'night', cat: 'cabin',
    beats: ['unease', 'danger'], w: 3, cd: 6,
    when: [any(wx('snow', 'blizzard'), season('winter'))],
    onEnter: [snd('creak'), tense(5)],
    text: 'The roof speaks. A long creak down the ridge beam, then a tick, tick, tick, as roof beams take up a load. Snow is still falling. You lie under it and do the sums.',
    choices: [
      {
        label: 'Go up and rake it clear', risk: 'risky', time: 60,
        outcomes: [
          { w: 5, mods: [{ if: [hasTag('light')], mul: 1.5 }, { if: [has('ladder')], mul: 1.5 }, { if: [residents('>=', 1)], mul: 1.3 }],
            text: 'An hour in the dark with a pole, snow sliding off in slabs that thump round the edge of the roof. The beam goes quiet. You come in white to the eyebrows.',
            fx: [dmg('roof', 4), st('warmth', -10), st('rest', -8), tense(-4)] },
          { w: 4,
            text: 'The slab you loosen takes your footing with it. You land in the drift with one leg under you, and something in the ankle goes hot and wrong.',
            fx: [hurt('sprain'), st('health', -5), st('warmth', -12), st('rest', -8)] },
        ],
      },
      {
        label: 'Prop the beam from inside', needs: [has('board')], hint: 'It wants a stout board for a prop.', time: 30,
        text: 'You wedge a board under the ridge beam and drive it tight with your heel. The ticking slows and stops. It is ugly, and it will hold.',
        fx: [take('board'), dmg('roof', 2), st('rest', -4), tense(-4)],
      },
      {
        label: 'Listen and wait', risk: 'uncertain', time: 30,
        outcomes: [
          { w: 6,
            text: 'It creaks, and holds, and creaks. Old houses have carried worse. Towards morning a slab slides off by itself with a sound like a long breath out.',
            fx: [st('rest', -4)] },
          { w: 2,
            text: 'A crack like a shot. Snow sifts down through a new gap onto the foot of the bed. The beam has held. A roof beam has not.',
            fx: [snd('crack'), dmg('roof', -8), st('warmth', -5), st('mind', -3), st('rest', -6), mark('snow_bed')] },
        ],
      },
    ],
  },
  {
    id: 'night.moths', title: 'Moths on the Glass', trig: 'night', cat: 'cabin',
    beats: ['unease', 'curiosity'], w: 4, cd: 5,
    when: [fire('<', 15)],
    onEnter: [cue('moths'), tense(5)],
    text: 'You wake cold. The fire is a few red seams under ash. On the inside of the window, grey moths, a dozen or more, wings spread flat. Each wing has a coal-red spot like an eye.',
    choices: [
      {
        label: 'Feed the fire', needs: [hasTag('log')], hint: 'You have no logs to hand.', time: 10,
        text: 'You lay wood on the embers and blow until it catches. When you look round, the glass is bare. You did not hear them go, and the window is shut.',
        fx: [takeTag('log'), fireAdd(25), st('warmth', 4), tense(-5)],
      },
      {
        label: 'Coax the embers with kindling', needs: [hasTag('tinder')], hint: 'Nothing small and dry to feed it.', time: 10,
        text: 'A small flame, and a smaller one beside it. The moths lift off the glass one at a time, as if called elsewhere, until three are left. Then none.',
        fx: [takeTag('tinder'), fireAdd(12), st('warmth', 2), tense(-3)],
      },
      {
        label: 'Watch them',
        text: 'They do not move. All their red spots face the fireplace. As the last seam of ember dulls, more arrive at the pane, from the inside, from nowhere you can see.',
        fx: [st('mind', -4), st('warmth', -5), fireAdd(-4)],
      },
    ],
  },
  {
    id: 'night.dream_trees', title: 'A Dream of Walking', trig: 'night', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, cd: 9,
    when: [day('>=', 3), noflag('know_walked')],
    text: 'You are walking between trees with a great many other people. Nobody speaks. Nobody\'s feet make any sound in the leaves. You know the back of the head in front of you.',
    choices: [
      {
        label: 'Look at the face beside you',
        text: 'You turn your head. They are all looking the same way and so, you find, are you. You wake with your feet cold to the ankle, as if from wet grass.',
        fx: [st('mind', -4), note('night_dream_trees')],
      },
      {
        label: 'Stop walking',
        text: 'You stop. The others part round you like water round a stone. One touches your sleeve in passing, kindly. You wake with your legs aching, as after distance.',
        fx: [st('mind', -2), st('rest', -4), note('night_dream_trees')],
      },
      {
        label: 'Keep walking',
        text: [
          { if: [flag('door_barred')], t: 'It is the easiest thing you have ever done. You wake standing at the cabin door in the dark, with both hands on the bar.' },
          { t: 'It is the easiest thing you have ever done. You wake standing at the cabin door in the dark, with your hand on the latch.' },
        ],
        fx: [st('mind', -6), st('warmth', -3), note('night_dream_trees')],
      },
    ],
  },
  {
    id: 'night.dream_hands', title: 'A Dream of Writing', trig: 'night', cat: 'chain',
    beats: ['curiosity', 'unease'], w: 3, cd: 10,
    when: [day('>=', 5), noflag('know_handwriting')],
    text: 'Your own hands, writing in a journal by firelight. The script is neat and quick and you cannot read it. You know the hands are yours by the way the thumb holds the pencil.',
    choices: [
      {
        label: 'Try to read the page',
        text: 'The words slide off. One line holds still: a date in October and, under it, *fire kept*. You wake with your fingers cramped round nothing.',
        fx: [st('mind', -2), note('night_dream_hands')],
      },
      {
        label: 'Look up from the page',
        text: 'The room is this room. The chair is this chair. On the table there is a second cup, still steaming. You wake before you see whose.',
        fx: [st('mind', -3), note('night_dream_hands')],
      },
    ],
  },
  {
    id: 'night.far_light', title: 'A Light Among the Trees', trig: 'night', cat: 'wild',
    beats: ['curiosity', 'unease'], w: 3, cd: 8,
    when: [day('>=', 3)],
    onEnter: [cue('lightfar')],
    text: 'Through the window, far up the slope, a light. Small, yellow, steady. It does not swing as a carried lantern swings. Somebody else\'s window, perhaps, where there is no house.',
    choices: [
      {
        label: 'Watch it', time: 30,
        outcomes: [
          { w: 5, text: 'It burns for half an hour and goes out all at once, as a lamp does when someone leans over and blows. You are not the only one awake in this valley.', fx: [st('mind', 1), st('rest', -3)] },
          { w: 3, text: 'It goes out. A minute later it is lit again, lower down the slope. Then out. Then lower. You stop watching before it reaches the clearing.', fx: [st('mind', -5), st('rest', -3), tense(4)] },
        ],
      },
      {
        label: 'Show a light in answer', needs: [hasTag('light')], hint: 'You have nothing to show.', time: 10,
        outcomes: [
          { w: 5, text: 'You lift your flame to the glass and lower it. Far off, the yellow point dips, once, and rises. Nothing more. It is enough to sleep on.', fx: [st('mind', 4), tense(-3)] },
          { w: 2, mods: [{ if: [flag('window_lamp_lit')], mul: 0.5 }], text: 'You lift your flame to the glass. The far light goes out at once, as if a hand had closed over it. You wish you had not told it where you are.', fx: [st('mind', -4), tense(4)] },
        ],
      },
      { label: 'Turn over', text: 'It is a long way off and you are warm. In the morning you cannot find the place on the slope where it must have been.', fx: [st('rest', 2)] },
    ],
  },
  {
    id: 'night.on_the_roof', title: 'Something on the Roof', trig: 'night', cat: 'wild',
    beats: ['unease', 'relief'], w: 4, cd: 6,
    onEnter: [snd('steps'), tense(3)],
    text: 'Quick light feet across the roof tiles, a pause, a scrabble at the edge of the roof. Something up there is looking for a way in, and knows roofs better than you do.',
    choices: [
      {
        label: 'Thump the ceiling with a broom',
        text: 'A startled chirr, a skitter, a soft thud in the yard. Through the window, a pine marten, chestnut and cream, giving the cabin a look of deep offence before it flows off.',
        fx: [st('mind', 3), tense(-5)],
      },
      {
        label: 'Listen to where it goes', time: 15,
        text: 'Along the ridge, down the lean-to, onto the woodpile. A marten after mice. You follow it by ear all the way to the trees, and are oddly sorry when it is gone.',
        fx: [st('mind', 2), tense(-4)],
      },
    ],
  },
  {
    id: 'night.sleep_talker', title: 'Talking in Their Sleep', trig: 'night', cat: 'human',
    beats: ['unease', 'curiosity'], w: 3, cd: 8,
    when: [residents('>=', 1), day('>=', 4)],
    text: 'Someone in the cabin is talking in their sleep. Not words you can catch. Short phrases with pauses between them, each pause the right length for an answer.',
    choices: [
      {
        label: 'Listen', time: 15,
        outcomes: [
          { w: 4, text: '"No," they say clearly. "No. Still asleep." A pause. "I won\'t." Then they turn over, and it is only breathing again.', fx: [st('mind', -5)] },
          { w: 4, text: 'It is a shopping list. Flour, lamp oil, thread, something for a cough. A whole lost Saturday. You listen to the end of it.', fx: [st('mind', 2), tense(-2)] },
        ],
      },
      {
        label: 'Touch their shoulder',
        text: 'They wake at once, eyes wide. "Was I?" They do not remember a dream. They ask you not to tell them what they said, and you agree.',
        fx: [st('mind', -1), st('rest', -2)],
      },
      { label: 'Leave them be', text: 'You put your head under the blanket. People talk in their sleep. They did it before all this, too.', fx: [st('rest', 1)] },
    ],
  },
  {
    id: 'night.vixen', title: 'A Scream in the Wood', trig: 'night', cat: 'wild',
    beats: ['unease', 'relief'], w: 4, cd: 7,
    onEnter: [tense(4)],
    text: 'A scream from the wood, raw and ragged, like a woman in terror. Again, nearer. You are out of bed with your heart going before you have decided anything.',
    choices: [
      {
        label: 'Go to the window',
        text: 'A third time, and then a dry triple bark after it. A vixen, calling for a mate. You have heard it before, somewhere, on some other cold night you cannot place.',
        fx: [st('mind', 1), tense(-4)],
      },
      {
        label: 'Open the door and call out', risk: 'uncertain',
        outcomes: [
          { w: 6, text: 'Your shout goes out over the clearing. Silence. Then a fox trots across the far end of it, glances at you, and goes about its night.', fx: [st('warmth', -3), tense(-4)] },
          { w: 2, mods: [{ if: [flag('know_custom_names')], mul: 0.5 }], text: 'Your shout goes out. It was a fox, surely. But from the same place, a moment later, comes something very like your shout, a little late and a little flat.', fx: [st('mind', -6), st('warmth', -3), tense(5)] },
        ],
      },
    ],
  },

  // ============================================================================ GENTLE NIGHTS
  {
    id: 'night.rain_roof', title: 'Rain on the Roof', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 9, cd: 3,
    when: [wx('drizzle', 'rain', 'downpour')],
    text: 'Rain on the roof tiles, steady and without malice. It runs in the gutter and drips from the edge of the roof onto the same stone, over and over. You are dry. You are under a roof.',
    choices: [
      { label: 'Sleep', text: 'You go down into it like a stone into a pond. No dreams. When you wake, the light is grey and it is still raining and you have not moved.', fx: [st('rest', 10), st('mind', 5), tense(-8)] },
    ],
  },
  {
    id: 'night.fire_steady', title: 'The Fire, Checked', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 8, cd: 3,
    when: [fire('>=', 30)],
    text: 'You wake once, for no reason, and go to look at the fire. It is burning low and even, a bed of orange with one blue flame walking about on it. It did not need you.',
    choices: [
      { label: 'Go back to bed', text: 'The blanket is still warm where you left it. You are asleep again before you have finished being glad.', fx: [st('rest', 6), st('mind', 4), tense(-6)] },
      { label: 'Sit with it a while', time: 20, text: 'You sit on the fireplace stone with your knees drawn up. The fire does its slow work. Nine houses once did this every night, and thought nothing of it.', fx: [st('mind', 6), st('warmth', 4), st('rest', -2), tense(-8)] },
    ],
  },
  {
    id: 'night.snow_light', title: 'Snow Light', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 7, cd: 4,
    when: [any(wx('snow'), season('firstsnow', 'winter'))],
    text: 'The room is too bright for the hour. Snow has fallen, and the clearing gives back what little light there is, blue and even. Every fence post wears a round white cap.',
    choices: [
      { label: 'Look a while, then sleep', text: 'Nothing has walked on it. It lies exactly as it fell. You watch until your breath has fogged the pane, then go back to the warm.', fx: [st('mind', 6), st('rest', 5), tense(-6)] },
    ],
  },
  {
    id: 'night.owl', title: 'An Owl', trig: 'night', cat: 'quiet',
    beats: ['comfort'], w: 8, cd: 4,
    when: [not(wx('still'))],
    onEnter: [snd('owl')],
    text: 'An owl in the big fir behind the woodshed. Two notes, and a wait, and from across the valley a second owl answering. They keep it up, turn and turn about.',
    choices: [
      { label: 'Listen until you sleep', text: 'While the owls are talking, nothing else is. You have noticed that. You let them stand watch and go under.', fx: [st('rest', 7), st('mind', 4), tense(-6)] },
    ],
  },
  {
    id: 'night.watch_nod', title: 'Someone Keeping Watch', trig: 'night', cat: 'human',
    beats: ['comfort', 'relief'], w: 8, cd: 4,
    when: [residents('>=', 1)],
    text: 'You surface in the small hours. Someone is sitting up by the fireplace with a blanket round their shoulders and the poker across their knees. They see you looking, and nod.',
    choices: [
      { label: 'Nod back and sleep', text: 'Nothing needs saying. You turn to the wall. It has been a long time, you think, since anyone watched while you slept. You cannot say how you know.', fx: [st('rest', 9), st('mind', 6), tense(-8)] },
      { label: 'Sit up with them a while', time: 30, text: 'You share the blanket and the quiet. Once they put a log on. Once you do. Neither of you speaks a name, and the dark stays outside.', fx: [st('mind', 8), st('warmth', 4), st('rest', -2), tense(-8)] },
    ],
  },
  {
    id: 'night.warm_stone', title: 'A Stone at Your Feet', trig: 'night', cat: 'quiet',
    beats: ['comfort'], w: 7, cd: 4,
    when: [fire('>=', 15)],
    text: 'Your feet find the river cobble you heated at the fireplace and wrapped in a rag at bedtime. It is still warm, hours later. A small faithful weight at the bottom of the bed.',
    choices: [
      { label: 'Curl round it', text: 'Warmth comes up through your soles and you stop holding your shoulders. Somebody taught you this trick. You sleep before you can think who.', fx: [st('warmth', 8), st('rest', 7), st('mind', 3), tense(-5)] },
    ],
  },
  {
    id: 'night.stars', title: 'Stars', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 7, cd: 4,
    when: [wx('clear', 'frost')],
    text: 'You wake needing nothing. The window is full of stars, hard and many, with the dark shoulder of the ridge cut out of them. A cold, clean night, doing no harm.',
    choices: [
      { label: 'Find the Plough, then sleep', text: 'There it is, handle down, where it has always been. Whatever happened in this valley did not reach that far. You sleep easier for it.', fx: [st('mind', 6), st('rest', 5), tense(-6)] },
    ],
  },
  {
    id: 'night.wind_eaves', title: 'Wind under the Roof', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 7, cd: 4,
    when: [wx('wind', 'gale', 'overcast')],
    text: 'Wind leans on the cabin and the cabin leans back. The firs roar like surf. In here a spoon rattles faintly in a cup, and the blanket is heavy, and that is all.',
    choices: [
      { label: 'Let it blow', text: 'Loud weather is honest weather. Nothing stands still and listens in a wind like this. You sleep through the worst of it.', fx: [st('rest', 8), st('mind', 4), tense(-6)] },
    ],
  },
  {
    id: 'night.mouse', title: 'A Mouse', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 6, cd: 5,
    text: 'A small, busy noise by the fireplace. In the ember light, a wood mouse is sitting up on the fireplace stone, washing its face with both hands, entirely at home.',
    choices: [
      { label: 'Let it be', text: 'It finishes its ears, looks the fire over like an inspector, and goes back under the skirting. The house feels more lived in for it.', fx: [st('mind', 4), st('rest', 4), tense(-5)] },
      { label: 'Flick it a crumb', text: 'It freezes, considers, takes the crumb in its teeth and is gone. A fair exchange. You sleep smiling, which surprises your face.', fx: [st('mind', 6), st('rest', 4), tense(-6)] },
    ],
  },
  {
    id: 'night.unbroken', title: 'Nothing', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 9, cd: 2,
    text: 'You wake once, briefly, and lie waiting for whatever woke you. Nothing did. The house ticks. The dark is only the absence of light.',
    choices: [
      { label: 'Sleep on', text: 'You sleep straight through to the grey. It is a plain night, the kind nobody remembers, and worth more than most things you own.', fx: [st('rest', 8), st('mind', 3), tense(-6)] },
    ],
  },
  {
    id: 'night.breathing', title: 'Other People Breathing', trig: 'night', cat: 'human',
    beats: ['comfort'], w: 7, cd: 4,
    when: [residents('>=', 2)],
    text: 'You lie awake a minute and count the breathing in the cabin. Slow, slower, and one with a small whistle in it. All present. Somebody has put the kettle ready for morning.',
    choices: [
      { label: 'Add yours to it', text: 'You match your breath to the slowest. A house full of sleeping people and one fire. This is what the place was built to hold.', fx: [st('rest', 8), st('mind', 7), tense(-8)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'night_stag', tab: 'question', title: 'The white stag', text: 'A stag pale as peeled wood came to the window and looked in. It would not come into lamplight. I counted more antlers than one animal should have.' },
  { id: 'night_borrowed', tab: 'question', title: 'A voice I know', text: 'Someone called from the yard in the voice of a person asleep beside my fire. It asked the same thing in the same words each time.' },
  { id: 'night_tall', tab: 'question', title: 'The figure in the Still', text: 'On a windless night something tall stood at the treeline. It never moved while I watched. It was nearer every time I looked away.' },
  { id: 'night_wall', tab: 'question', title: 'Weight on the north wall', text: 'Something very heavy lay against the north wall all night. It did not breathe or scratch. It smelled of wet stone.' },
  { id: 'night_bell', tab: 'question', title: 'The far bell', text: 'A bell rang down the valley in the night, in nines. Not everyone in the house could hear it.' },
  { id: 'night_thief', tab: 'person', title: 'The thin man', text: 'A man tried my latch with a ground-down table knife. Hungry, not wicked. There are others alive out there, and not all of them have a fire.' },
  { id: 'night_dream_trees', tab: 'question', title: 'Dream: the walking', text: 'I dream of walking between trees among a great many silent people. I know the back of the head in front of me. My legs ache afterwards.' },
  { id: 'night_dream_hands', tab: 'question', title: 'Dream: my hands writing', text: 'I dreamed my own hands writing in a journal at this table. One line stayed: a date in October, and "fire kept".' },
];
