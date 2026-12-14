// Night encounters: the player is asleep or sitting up at the cabin between 23:00 and 05:00 (sitting up, from 21:00 or
// 22:00 once the fires are noticed: see systems/listener).
// Every event reads true whether it woke you (woke()) or found you sitting up (awake()).
// Ringing the bell with no clapper at dusk (bell_rung_dusk, cleared at dawn) keeps the worst visits away that night.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  any, not, flag, noflag, v, has, hasTag, wx, season, day, up, fire, residents, lowMind, woke, awake, armed,
  give, take, takeTag, st, set, inc, hurt, note, tense, dmg, later, snd, cue, fireAdd, mark, sleepOn, waitUntil,
} from '../../engine/dsl';

export const encounters: Encounter[] = [
  // ====================================================================== THREE KNOCKS
  {
    id: 'night.knocks_first', title: 'Three Knocks', trig: 'night', cat: 'chain', visit: 'door',
    beats: ['unease', 'suspense'], w: 4, cd: 4,
    when: [day('>=', 3), v('knocks', '<', 2)],
    onEnter: [inc('knocks'), snd('knock3'), cue('knock'), tense(8)],
    text: [
      { if: [woke()], t: 'You wake to a knock at the door. One, slow, knuckle on wood. The window is a black square. Nobody calls out.' },
      { t: 'A knock at the door. One, slow, knuckle on wood. The window is a black square. Nobody calls out.' },
    ],
    door: 'Through the spy-hole: the porch boards, grey in the dark, and nobody standing on them.',
    choices: [
      {
        label: 'Open at the first knock', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 6, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
            text: 'Nobody. Cold air and the smell of leaf mould. You shut the door before a second knock can come, and none does.',
            fx: [st('mind', -2), tense(-3)] },
          { w: 2, mods: [{ if: [flag('ash_line_laid')], mul: 0.4 }],
            text: 'Nobody. One porch board is wet, in a patch the size of a bare foot. You close the door. The second knock lands under your hand, and you let go of the latch.',
            fx: [st('mind', -5), tense(4)] },
        ],
      },
      { label: 'Wait for the next', goto: 'night.knocks_first.third' },
      {
        label: 'Speak through the door', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 5, mods: [{ if: [flag('door_barred')], mul: 1.5 }, { if: [flag('door_barred'), up('door_bar')], mul: 1.5 }, { if: [flag('ash_line_laid')], mul: 1.5 }],
            text: '"Who is it?" Your voice is too loud in the room. A pause, then a scrape on the step, like boots being wiped. Nothing more comes.',
            fx: [st('mind', -3)] },
          { w: 2,
            text: '"Who is it?" The second knock answers, lower on the door than the first. About the height of your knee.',
            fx: [st('mind', -6), tense(5)] },
        ],
      },
      {
        label: 'Stay where you are and say nothing', time: 20,
        text: [
          { if: [fire('>=', 13)], t: 'A second knock. A long gap. A third. Then only the fire ticking. You said nothing, and nothing came in. That seems to have been the right answer.' },
          { t: 'A second knock. A long gap. A third. Then only the walls creaking in the cold. You said nothing, and nothing came in. That seems to have been the right answer.' },
        ],
        fx: [set('know_custom_knock'), note('custom_knock'), st('mind', 2), tense(-4), sleepOn(0.8)],
      },
    ],
    sub: [
      {
        id: 'night.knocks_first.third',
        text: 'The second knock comes. Then, after a long gap, the third. The latch does not move. On the other side of the door, nothing makes a sound.',
        door: 'Through the spy-hole: the empty porch and the path running off into the dark. Nobody is there to have knocked.',
        choices: [
          {
            label: 'Open the door', risk: 'risky', time: 5,
            outcomes: [
              { w: 5, mods: [{ if: [flag('ash_line_laid')], mul: 0.3 }, { if: [flag('door_barred')], mul: 0.6 }, { if: [flag('door_barred'), up('door_bar')], mul: 0.6 }],
                text: [
                  { if: [hasTag('cup')], t: 'Nobody. But cold air comes past you at hip height and spreads across the floor. You shut the door. In the morning one of your cups is gone from the shelf.' },
                  { t: 'Nobody. But cold air comes past you at hip height and spreads across the floor. You shut the door. In the morning the dust on the shelf has been disturbed.' },
                ],
                fx: [st('mind', -9), takeTag('cup'), tense(8), mark('dust_ring'), later('night.knocks_return', 3)] },
              { w: 3,
                text: [
                  { if: [fire('>=', 13)], t: 'Nobody. The flames lean toward the open door until you shut it. You stand a while with your back against the wood.' },
                  { t: 'Nobody. Cold air pours in over the doorstep until you shut it. You stand a while with your back against the wood.' },
                ],
                fx: [st('mind', -4), fireAdd(-5)] },
              { w: 2, if: [flag('ash_line_laid')], mods: [{ if: [flag('ash_line_laid')], mul: 3 }],
                text: 'The cold comes as far as the ash and no further. The grey line stirs inward, then lies flat again. You close the door very gently.',
                fx: [st('mind', -2), tense(-2)] },
              { w: 4, if: [flag('door_barred')],
                text: [
                  { if: [up('door_bar')], t: 'You have the bar half lifted when you decide you do not want to. You drop it back in its brackets. Outside, a board creaks as weight comes off it, and then nothing.' },
                  { t: 'You have the plank half out from under the latch when you decide you do not want to. You wedge it back. Outside, a board creaks as weight comes off it, and then nothing.' },
                ],
                fx: [st('mind', -2)] },
            ],
          },
          {
            label: 'Speak through the door', risk: 'uncertain', time: 2,
            outcomes: [
              { w: 5, mods: [{ if: [flag('door_barred')], mul: 1.5 }, { if: [flag('door_barred'), up('door_bar')], mul: 1.5 }, { if: [flag('ash_line_laid')], mul: 1.5 }],
                text: '"Not tonight," you say, without knowing why those words. A board creaks as weight comes off it. That is all.',
                fx: [st('mind', -2)] },
              { w: 2,
                text: '"Go away." A long quiet. Then one more soft knock, a fourth. You had not known there could be a fourth.',
                fx: [st('mind', -6), tense(5)] },
            ],
          },
          {
            label: 'Stay silent', time: 20,
            text: 'You stand with your hand an inch from the latch and do nothing. After a time the porch is quiet. Three knocks: never open on the third. You will remember that.',
            fx: [set('know_custom_knock'), note('custom_knock'), st('mind', 1), tense(-3), sleepOn(0.8)],
          },
        ],
      },
    ],
  },
  {
    id: 'night.knocks_cupboard', title: 'Three Knocks', trig: 'night', cat: 'chain',
    beats: ['suspense', 'unease'], w: 3, cd: 7,
    when: [day('>=', 7), v('knocks', '>=', 2), noflag('bell_rung_dusk')],
    onEnter: [inc('knocks'), snd('knock3'), cue('knock'), tense(10)],
    text: [
      { if: [woke(), lowMind()], t: 'You wake to a knock. Not the door. It comes from the wall behind the shelf by the fireplace, from inside the logs, where there is no room for a hand. Then something clears its throat.' },
      { if: [woke()], t: 'You wake to a knock. Not the door. It comes from the wall behind the shelf by the fireplace, from inside the logs, where there is no room for a hand.' },
      { if: [lowMind()], t: 'A knock. Not the door. It comes from the wall behind the shelf by the fireplace, from inside the logs, where there is no room for a hand. Then something clears its throat.' },
      { t: 'A knock. Not the door. It comes from the wall behind the shelf by the fireplace, from inside the logs, where there is no room for a hand.' },
    ],
    choices: [
      {
        label: 'Clear the shelf at the first knock', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 6, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
            text: 'Jars, a mousetrap, unsprung, and the bare logs behind. The wall is cold to the touch and nothing else. You put the jars back. No second knock comes.',
            fx: [st('mind', -3)] },
          { w: 2, mods: [{ if: [fire('>=', 30)], mul: 0.5 }],
            text: 'Behind the jars the moss has fallen out from between two logs. The gap is dark, and goes back further than the wall is thick. The second knock comes from in there.',
            fx: [st('mind', -7), tense(5)] },
        ],
      },
      { label: 'Wait', goto: 'night.knocks_cupboard.third' },
      {
        label: 'Speak to the wall', risk: 'uncertain', time: 2,
        outcomes: [
          { w: 4, mods: [{ if: [flag('ash_line_laid')], mul: 1.5 }],
            text: '"There is nothing for you in here." A jar shifts on the shelf, a small glass sound. Then quiet.',
            fx: [st('mind', -3)] },
          { w: 2,
            text: '"Who let you in?" Two knocks, quick, close together. It is the first time it has hurried. You wish you had not asked.',
            fx: [st('mind', -7), tense(6)] },
        ],
      },
      {
        label: 'Say nothing and look away from the shelf', time: 30,
        text: 'The second. The third. One jar on the shelf turns a little by itself, and stops. You keep your eyes off it until the knocking is long over. The rule holds indoors too.',
        fx: [set('know_custom_knock'), note('custom_knock'), st('mind', -1), st('rest', -4), tense(-3), sleepOn(0.6)],
      },
    ],
    sub: [
      {
        id: 'night.knocks_cupboard.third',
        text: 'The second. The third. On the shelf, one jar slides an inch toward the edge with nobody touching it, and stops there.',
        choices: [
          {
            label: 'Take the jars down', risk: 'risky', time: 5,
            outcomes: [
              { w: 5, mods: [{ if: [flag('ash_line_laid')], mul: 0.4 }, { if: [fire('>=', 30)], mul: 0.6 }],
                text: [
                  { if: [hasTag('cup')], t: 'Behind the jars, only logs. But every jar has been turned so its label faces the wall. Cold spills off the shelf and across the floor. By morning one of your cups is gone.' },
                  { t: 'Behind the jars, only logs. But every jar has been turned so its label faces the wall. Cold spills off the shelf and across the floor.' },
                ],
                fx: [st('mind', -10), takeTag('cup'), tense(8), mark('jars_turned'), later('night.knocks_return', 3)] },
              { w: 3, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
                text: [
                  { if: [fire('>=', 13)], t: 'Jars, and a smell of wet stone. The firelight shows the bare logs behind them, where they should be. You put the jars back and sit down hard.' },
                  { t: 'Jars, and a smell of wet stone. Your fingers find the bare logs behind them, where they should be. You put the jars back and sit down hard.' },
                ],
                fx: [st('mind', -4)] },
              { w: 2, if: [flag('ash_line_laid')],
                text: 'Nothing behind the jars. But at the doorstep the line of ash has pulled tight and straight, as if the door, not the shelf, were what mattered.',
                fx: [st('mind', -3)] },
            ],
          },
          {
            label: 'Hold the jar still', time: 20,
            text: 'You put your hand flat on the jar and keep it there. It does not push back. After a long while you notice that the wall is only a wall again.',
            fx: [set('know_custom_knock'), note('custom_knock'), st('mind', -2), st('rest', -4), sleepOn(0.6)],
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
    text: [
      { if: [woke()], t: 'You wake to three knocks, all at once, light as a fingernail, low on the window frame. Then a small flat sound on the outer windowsill: something being set down.' },
      { t: 'Three knocks, all at once this time, light as a fingernail, low on the window frame. Then a small flat sound on the outer windowsill: something being set down.' },
    ],
    choices: [
      {
        label: 'Go to the window', time: 5,
        text: 'Nobody at the glass. On the windowsill, a coin worn smooth on both faces, placed square to the frame. You raise the sash a hand\'s width and take it in. It is not cold.',
        fx: [give('knocker_coin'), st('mind', -2), tense(-2)],
      },
      {
        label: 'Say "Thank you" through the glass', time: 5,
        text: 'Your breath clouds the pane. Nothing answers. When you look, there is a coin on the windowsill, worn blank, and nobody near it.',
        fx: [give('knocker_coin'), st('mind', 2), tense(-4)],
      },
      {
        label: 'Lie still until light', if: [woke()],
        text: 'You lie and listen to nothing until you sleep again. In the morning it is still there on the windowsill: a coin, both faces rubbed smooth. Payment, or change, though you cannot think for what.',
        fx: [give('knocker_coin'), st('mind', 1), sleepOn(0.5)],
      },
      {
        label: 'Leave it there until light', if: [awake()],
        text: 'You do not open the window. When the sky greys, it is still there on the windowsill: a coin, both faces rubbed smooth. Payment, or change, though you cannot think for what.',
        fx: [give('knocker_coin'), st('mind', 1), st('rest', -3), waitUntil(6)],
      },
    ],
  },
  {
    id: 'night.knocks_return', title: 'One Knock', trig: 'night', cat: 'chain', visit: 'door',
    beats: ['curiosity', 'relief'], w: 0,
    onEnter: [snd('creak')],
    text: [
      { if: [woke()], t: 'You wake to one knock at the door. Only one, and nothing after it.' },
      { t: 'One knock at the door. Only one, and nothing after it.' },
    ],
    door: 'Through the spy-hole: nobody on the porch. On the step, something small and pale, set square to the door.',
    choices: [
      { label: 'Open the door', time: 2, goto: 'night.knocks_return.step' },
      {
        label: 'Leave it shut',
        text: [
          { if: [woke()], t: 'You lie back and wait. Nothing else comes, and you sleep. In the morning the step is empty.' },
          { t: 'You leave the door shut. Nothing else comes. In the morning the step is empty.' },
        ],
        fx: [st('mind', -1), sleepOn(1)],
      },
    ],
    sub: [
      {
        id: 'night.knocks_return.step',
        text: 'Nobody. On the step, set square to the door: an enamel cup, upside down, washed. You are not certain it was ever yours.',
        choices: [
          { label: 'Take it in', text: 'It is dry inside and smells of cold air. You put it on the shelf, in the gap it left.', fx: [give('cup'), st('mind', -1), tense(-3), sleepOn(1)] },
          { label: 'Leave it on the step', text: 'You shut the door on it. In the morning the step is empty, and you feel you have been rude.', fx: [st('mind', -2), sleepOn(1)] },
        ],
      },
    ],
  },

  // ================================================================ THE STAG AT THE WINDOW
  {
    id: 'night.stag', title: 'The Stag at the Window', trig: 'night', cat: 'wild', visit: 'window',
    beats: ['suspense', 'curiosity'], w: 3, cd: 8,
    when: [day('>=', 5)],
    onEnter: [cue('stag'), tense(8)],
    text: [
      { if: [flag('window_lamp_lit'), woke()], t: 'Something wakes you. Out past the lamplight, at the treeline, stands a stag, white as a peeled branch, breath smoking. It is looking at the window and comes no nearer. Behind its antlers there seem to be more antlers.' },
      { if: [flag('window_lamp_lit')], t: 'Out past the lamplight, at the treeline, stands a stag, white as a peeled branch, breath smoking. It is looking at the window and comes no nearer. Behind its antlers there seem to be more antlers.' },
      { if: [woke()], t: 'Something wakes you. A few paces from the window stands a stag, white as a peeled branch, breath smoking. It is looking in. Behind its antlers there seem to be more antlers.' },
      { t: 'Something pale stands a few paces from the window. A stag, white as a peeled branch, breath smoking. It is looking in. Behind its antlers there seem to be more antlers.' },
    ],
    choices: [
      {
        label: 'Stand beside the lamp in the window', if: [flag('window_lamp_lit')],
        text: 'It stays where it is, at the edge of the light. After a while it turns its long head and walks back into the trees.',
        fx: [st('mind', 2), tense(-6), note('night_stag'), sleepOn(1)],
      },
      {
        label: 'Set a light on the windowsill', if: [noflag('window_lamp_lit')], needs: [hasTag('light')],
        hint: 'You have nothing to light.', time: 5,
        text: 'You set the light against the glass. The stag steps back once and stands at the new distance. Then it goes, without turning its back on the light.',
        fx: [st('mind', 1), tense(-5), note('night_stag')],
      },
      {
        label: 'Hang a blanket over the glass', if: [noflag('window_lamp_lit')], needs: [has('blanket')], hint: 'You have no blanket to hang.', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 5, mods: [{ if: [fire('>=', 30)], mul: 1.5 }],
            text: 'You can\'t see it now. That is not the same as it being gone. For a long time you hear it breathing at the glass.',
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
            text: 'It lets you come within arm\'s reach, lowers its head, and scrapes one antler along the porch post. A point snaps off at your feet. When you look up, only its breath is left in the air.',
            fx: [give('antler_tine'), set('night_tine_taken'), st('mind', -3), st('warmth', -5), note('night_stag')] },
          { w: 3, mods: [{ if: [hasTag('light')], mul: 2 }],
            text: 'It backs away at exactly your pace, keeping the distance. At the treeline it stops. So do you. You are the one who goes home first.',
            fx: [st('warmth', -6), st('mind', -2), note('night_stag')] },
          { w: 3, mods: [{ if: [fire('>=', 30)], mul: 0.6 }],
            text: 'You follow further than you meant to. When you turn, the cabin is a small dark shape a long way off. Your feet are numb. You do not remember the walking.',
            fx: [st('warmth', -12), st('mind', -7), st('rest', -6), note('night_stag')] },
          { w: 2,
            text: 'Close to, you see that the second set of antlers is not its own. Something stands behind it, taller, keeping still. You walk backwards all the way to the door.',
            fx: [st('mind', -10), st('warmth', -5), tense(6), note('night_stag')] },
        ],
      },
    ],
  },

  // ==================================================================== THE BORROWED VOICE
  {
    id: 'night.borrowed_voice', title: 'A Voice You Know', trig: 'night', cat: 'chain', visit: 'door',
    beats: ['suspense', 'danger'], w: 3, cd: 9,
    when: [day('>=', 6), residents('>=', 1), noflag('answered_voice'), noflag('bell_rung_dusk')],
    onEnter: [snd('voice'), tense(10)],
    text: [
      { if: [woke()], t: 'You wake to a voice you know, calling from the yard. It asks to be let in. It says it is cold. Its owner is asleep four steps from you, mouth a little open.' },
      { t: 'A voice you know calls from the yard, asking to be let in, saying it is cold. Its owner is asleep four steps from you, mouth a little open.' },
    ],
    door: 'Through the spy-hole: the yard, dark and empty as far as you can see. The voice goes on asking, close to the door.',
    choices: [
      {
        label: 'Wake them', time: 10,
        outcomes: [
          { w: 5,
            text: 'They wake, listen, and go pale. "That\'s me," they whisper. Neither of you answers. The voice asks twice more, in the same words, with the same small cough, and stops.',
            fx: [st('mind', -4), st('rest', -5), note('night_borrowed')] },
          { w: 3, mods: [{ if: [flag('know_custom_ash')], mul: 0.3 }],
            text: 'They listen with a hand over their own mouth. "My grandmother put ash across the door for this," they say. "A line, side to side. I thought it was for mice."',
            fx: [st('mind', -3), st('rest', -5), set('know_custom_ash'), note('custom_ash'), note('night_borrowed')] },
        ],
      },
      {
        label: 'Answer it', risk: 'risky',
        outcomes: [
          { w: 4,
            text: '"You\'re in here," you say, loudly, to the door. A pause. Then the voice says your own words back, in your own voice, trying the shape of them.',
            fx: [set('answered_voice'), hurt('marked'), st('mind', -8), tense(10), note('night_borrowed'), later('night.voice_returns', 2)] },
          // a barred door and an unbroken ash line keep your voice on this side of the door
          { w: 3, mods: [{ if: [flag('ash_line_laid')], mul: 2 }, { if: [flag('door_barred')], mul: 1.5 }],
            text: '"Who\'s there?" Silence. Then a soft creak, as if something leaned its weight on the door to hear you better. It does not ask again tonight.',
            fx: [set('answered_voice'), st('mind', -5), tense(8), note('night_borrowed'), later('night.voice_returns', 3)] },
        ],
      },
      {
        label: 'Make the door fast and say nothing', risk: 'uncertain', time: 15,
        outcomes: [
          { w: 5, mods: [{ if: [flag('door_barred')], mul: 2 }, { if: [flag('ash_line_laid')], mul: 2 }],
            text: [
              { if: [up('door_bar')], t: 'You drop the bar into its brackets and sit with your back to the door. The voice asks, and asks, each time exactly alike. Some time later it stops in the middle of a word.' },
              { t: 'You wedge the plank under the latch and sit with your back to the door. The voice asks, and asks, each time exactly alike. Some time later it stops in the middle of a word.' },
            ],
            fx: [set('door_barred'), st('mind', -3), st('rest', -5), note('night_borrowed')] },
          { w: 2,
            text: 'The asking moves round the house. Door, window, north wall, chimney. At the chimney it is very quiet and very near. You keep your teeth shut on your own name.',
            fx: [set('door_barred'), st('mind', -7), st('rest', -8), note('night_borrowed')] },
        ],
      },
    ],
  },
  {
    id: 'night.voice_returns', title: 'The Voice Again', trig: 'night', cat: 'chain', visit: 'door',
    beats: ['suspense', 'danger'], w: 0,
    when: [noflag('night_voice_ended')],
    onEnter: [snd('voice'), tense(8)],
    text: [
      { if: [woke(), flag('ash_line_laid')], t: 'You wake to the voice in the yard. It is yours now. It calls a name over and over, and you are sure the name is yours. It comes up the step and stops where the ash begins.' },
      { if: [woke()], t: 'You wake to the voice in the yard. It is yours now. It calls a name, and you are sure the name is yours. It tries the latch the way you would try it.' },
      { if: [flag('ash_line_laid')], t: 'The voice is back in the yard, and it is yours now. It calls a name over and over, and you are sure the name is yours. It comes up the step and stops where the ash begins.' },
      { t: 'The voice is back in the yard, and it is yours now. It calls a name, and you are sure the name is yours. It tries the latch the way you would try it.' },
    ],
    door: 'Through the spy-hole: nobody on the step. Your own voice, very close to the wood, says the name again.',
    choices: [
      {
        label: 'Watch the ash line', if: [flag('ash_line_laid')],
        text: 'The ash stirs, as if breathed on, and settles. The voice says the name once more, puzzled, like someone reading it off a door. Then footsteps go away, and they do not come back.',
        fx: [set('night_voice_ended'), st('mind', 6), tense(-10), sleepOn(0.8)],
      },
      {
        label: 'Lay a line of ash across the doorstep', if: [noflag('ash_line_laid'), flag('know_custom_ash')],
        needs: [has('ash')], hint: 'You have no ash to lay.', time: 5,
        text: 'You pour a line of ash across the doorstep, wall to wall, while the voice talks on. It stops in the middle of the name. Footsteps go away down the path and do not come back.',
        fx: [take('ash'), set('ash_line_laid'), set('night_voice_ended'), st('mind', 4), tense(-8), sleepOn(0.8)],
      },
      {
        label: 'Say nothing', if: [noflag('ash_line_laid')], time: 60,
        text: 'You keep quiet until your ears ring. It calls for an hour, never hurrying, and then stops. It knows you are in here. It will be back.',
        fx: [st('mind', -5), st('rest', -6), later('night.voice_returns', 2)],
      },
      {
        label: 'Wake someone', if: [noflag('ash_line_laid'), residents('>=', 1)], time: 10,
        text: 'They hear it and look at you, then at the door. "Ash," they say at last. "Across the doorstep. The old women swore by it." Outside, your own voice goes on calling.',
        fx: [st('mind', -4), st('rest', -4), set('know_custom_ash'), note('custom_ash'), later('night.voice_returns', 2)],
      },
      {
        label: 'Answer again', if: [noflag('ash_line_laid')],
        text: '"Leave me alone." It says it back to you twice, pleased, getting the tiredness right. You have just given it more to work with.',
        fx: [st('mind', -9), tense(6), later('night.voice_returns', 1)],
      },
    ],
  },

  // ======================================================================== THE TALL QUIET
  {
    id: 'night.tall_quiet', title: 'The Still', trig: 'night', cat: 'chain', visit: 'window',
    beats: ['suspense', 'unease'], w: 3, cd: 8,
    when: [day('>=', 6), wx('still'), noflag('bell_rung_dusk')],
    onEnter: [cue('figure'), snd('silence'), tense(10)],
    text: [
      { if: [woke()], t: 'You wake to no sound at all. No wind, no owl. Through the window, at the treeline, stands a figure too tall for its width, arms straight down. It does not sway as standing people sway.' },
      { t: 'No wind. No owl. Through the window, at the treeline, stands a figure too tall for its width, arms straight down. It does not sway as standing people sway.' },
    ],
    choices: [
      { label: 'Keep looking', goto: 'night.tall_quiet.watch' },
      { label: 'Look away', goto: 'night.tall_quiet.nearer' },
    ],
    sub: [
      {
        id: 'night.tall_quiet.watch',
        text: 'You watch until your eyes water. It does not shift its weight. Your eyelids are heavy, and it would be such a small thing to glance away.',
        choices: [
          {
            label: 'Do not look away until light', if: [flag('opened_jar')],
            text: 'You sit it out, eyes burning, until the sky greys and the treeline is only trees. You never saw it leave. Since you opened the jar, silence does not frighten you as it should.',
            fx: [st('rest', -6), st('mind', -1), note('night_tall'), waitUntil(6)],
          },
          {
            label: 'Do not look away until light', if: [noflag('opened_jar')],
            text: 'You sit it out, eyes burning, until the sky greys and the treeline is only trees. You never saw it leave, because you never looked away.',
            fx: [st('rest', -6), st('mind', -2), note('night_tall'), waitUntil(6)],
          },
          { label: 'Glance away', goto: 'night.tall_quiet.nearer' },
        ],
      },
      {
        id: 'night.tall_quiet.nearer',
        onEnter: [cue('figure'), tense(4)],
        text: 'One breath, and you look back. It is beside the woodpile now, in the same posture. You heard nothing cross the clearing.',
        choices: [
          {
            label: 'Hold it there with your eyes', if: [flag('opened_jar')],
            text: 'You hold it there. When the sky pales it is a dark stump, then not even that. Your neck aches. The silence was easier to bear than it should have been, after the jar.',
            fx: [st('rest', -6), st('mind', -2), note('night_tall'), waitUntil(6)],
          },
          {
            label: 'Hold it there with your eyes', if: [noflag('opened_jar')],
            text: 'You hold it there. When the sky pales it is a dark stump, then not even that. Your neck aches as if you had carried something.',
            fx: [st('rest', -6), st('mind', -4), note('night_tall'), waitUntil(6)],
          },
          { label: 'Look away again', goto: 'night.tall_quiet.close' },
        ],
      },
      {
        id: 'night.tall_quiet.close',
        onEnter: [cue('shadow'), tense(6)],
        text: 'Ten paces from the window. Near enough to see that no breath smokes from it in this cold. Its face is toward your window, or else it has nothing to turn.',
        choices: [
          {
            label: 'Watch it until light', if: [flag('opened_jar')],
            text: 'You blink no more than you must. It does nothing at all, for hours. The quiet does not get into you the way it once would have. When the sky greys, the yard is empty.',
            fx: [st('rest', -8), st('mind', -3), set('night_tall_close'), note('night_tall'), waitUntil(6)],
          },
          {
            label: 'Watch it until light', if: [noflag('opened_jar')],
            text: 'You blink no more than you must. It does nothing at all, for hours. When the sky greys, the yard is empty and you are shaking with tiredness.',
            fx: [st('rest', -8), st('mind', -5), set('night_tall_close'), note('night_tall'), waitUntil(6)],
          },
          {
            label: 'Turn your back on the window', if: [flag('opened_jar')],
            text: 'You sit with your back to the glass. Behind you the window darkens, as it does when someone stands close. You do not look, and the silence does not break you. In the morning there is a handprint on the outside of the pane.',
            fx: [st('mind', -5), st('rest', -8), set('night_tall_close'), note('night_tall'), mark('handprint'), waitUntil(6)],
          },
          {
            label: 'Turn your back on the window', if: [noflag('opened_jar')],
            text: 'You sit with your back to the glass. Behind you the window darkens, as it does when someone stands close. You do not look. In the morning there is a handprint on the outside of the pane.',
            fx: [st('mind', -10), st('rest', -8), set('night_tall_close'), note('night_tall'), mark('handprint'), waitUntil(6)],
          },
        ],
      },
    ],
  },

  // ============================================================================ DISTURBANCES
  {
    id: 'night.footsteps', title: 'Footsteps', trig: 'night', cat: 'cabin',
    beats: ['unease', 'suspense'], w: 3, cd: 6,
    when: [day('>=', 2), noflag('bell_rung_dusk')],
    onEnter: [snd('steps'), tense(6)],
    text: [
      { if: [woke()], t: 'You wake to footsteps crossing the room, heel and toe, unhurried. They stop at the foot of the bed. You hear nobody breathing.' },
      { t: 'Behind you, footsteps cross the room, heel and toe, unhurried. They stop just behind your seat. You hear nobody breathing.' },
    ],
    choices: [
      {
        label: 'Turn and look', risk: 'uncertain',
        outcomes: [
          { w: 4, if: [residents('>=', 1)],
            text: 'One of your own, in socks, blinking. "I thought I heard you call." You did not call. You both look round the dark room, and then they go back to bed.',
            fx: [st('mind', -2)] },
          { w: 4, mods: [{ if: [fire('>=', 30)], mul: 2 }],
            text: [
              { if: [fire('>=', 13)], t: 'The room is empty and firelit. A floorboard by the fireplace is settling, the long tick of old wood cooling. That is very probably all it was.' },
              { t: 'The room is empty and dark. A floorboard by the fireplace is settling, the long tick of old wood cooling. That is very probably all it was.' },
            ],
            fx: [st('mind', 1), tense(-4)] },
          { w: 2, mods: [{ if: [fire('>=', 30)], mul: 0.5 }, { if: [flag('door_barred')], mul: 0.6 }],
            text: 'Nobody. The room is cold and smells of outdoors. The door is shut. The chair by the fireplace has been turned to face you.',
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
            text: 'No answer. Then, across the room, the door latch lifts slowly to the top of its travel and comes slowly back down. The steps are gone.',
            fx: [st('mind', -7), tense(5)] },
        ],
      },
      {
        label: 'Keep still and count', time: 30,
        text: [
          { if: [woke()], t: 'You count. At two hundred and something the boards give once, and the steps walk away. You do not hear the door. It is a long while before you sleep.' },
          { t: 'You count. At two hundred and something the boards give once, and the steps walk away. You do not hear the door. You do not turn round for a long while.' },
        ],
        fx: [st('mind', -3), st('rest', -5), sleepOn(0.6)],
      },
    ],
  },
  {
    id: 'night.flue', title: 'In the Chimney', trig: 'night', cat: 'cabin',
    beats: ['unease', 'curiosity'], w: 4, cd: 6,
    onEnter: [snd('scratch'), tense(4)],
    text: [
      { if: [woke()], t: 'You wake to scratching in the chimney. Dry, deliberate, working downward a hand\'s width at a time. A little soot patters into the fireplace.' },
      { t: 'Scratching in the chimney. Dry, deliberate, working downward a hand\'s width at a time. A little soot patters into the fireplace.' },
    ],
    choices: [
      {
        label: 'Build the fire up', needs: [hasTag('log'), fire('>', 0)], hint: 'You need a log, and some fire left to put it on.', time: 10,
        outcomes: [
          { w: 6,
            text: 'The flames climb. Above them a scrabble, a rush of wings, and a jackdaw scolding as it flies off over the roof. You laugh, a little too long.',
            fx: [takeTag('log'), fireAdd(20), st('mind', 2), tense(-5), sleepOn(1)] },
          { w: 2,
            text: 'The flames climb. The scratching stops, as if finished rather than startled. No wings. Whatever it was goes back up as slowly as it came down.',
            fx: [takeTag('log'), fireAdd(20), st('mind', -4)] },
        ],
      },
      {
        label: 'Rap on the chimney breast', risk: 'uncertain',
        outcomes: [
          { w: 5,
            text: 'It stops. A clot of soot and a few twigs drop into the grate: the start of a nest. Wings flutter off into the dark.',
            fx: [give('twigs', 1), dmg('chimney', -2), tense(-3), sleepOn(1)] },
          { w: 2,
            text: 'It stops. Then, from inside the stonework at the height of your face, something raps back. Once. You take your hand off the stone.',
            fx: [st('mind', -6), tense(5)] },
        ],
      },
      {
        label: 'Leave it', time: 30,
        text: [
          { if: [woke()], t: 'It works its way down to just above the fire and stays there, shifting now and then. You sleep in the end. In the morning there is soot on the fireplace stone and nothing else.' },
          { t: 'It works its way down to just above the fire and stays there, shifting now and then, until you stop listening. Later there is soot on the fireplace stone and nothing else.' },
        ],
        fx: [st('rest', -3), st('mind', -2), dmg('chimney', -2), mark('soot'), sleepOn(0.7)],
      },
    ],
  },
  {
    id: 'night.far_bell', title: 'A Bell, Far Off', trig: 'night', cat: 'quiet',
    beats: ['unease', 'curiosity'], w: 3, cd: 8,
    when: [day('>=', 4)],
    onEnter: [snd('bell')],
    text: [
      { if: [woke(), residents('>=', 1)], t: 'You wake to a bell, far down the valley, slow as a pulse. Across the room someone else is awake too, looking at you, not at the window.' },
      { if: [residents('>=', 1)], t: 'A bell, far down the valley, slow as a pulse. Across the room someone has sat up in bed, looking at you, not at the window.' },
      { if: [woke()], t: 'You wake to a bell, far down the valley, slow as a pulse. There should be nobody left down there to ring one. It does not get any clearer as you listen.' },
      { t: 'A bell, far down the valley, slow as a pulse. There should be nobody left down there to ring one. You go to the door to hear it better, and it does not get any clearer.' },
    ],
    choices: [
      {
        label: 'Ask if they hear it', if: [residents('>=', 1)],
        outcomes: [
          { w: 4,
            text: '"Hear what?" They listen, head tilted. "There\'s nothing. Go to sleep." The bell tolls twice more while they are saying it.',
            fx: [st('mind', -5), note('night_bell')] },
          { w: 3,
            text: '"A while now," they say. "I didn\'t want to be the only one." You listen to it together until it fades.',
            fx: [st('mind', 2), tense(-3), note('night_bell'), sleepOn(0.9)] },
        ],
      },
      {
        label: 'Count the strokes', time: 15,
        text: 'You count nine, and a long gap, and nine. On the third round you only reach eight. You wait a long time for the ninth.',
        fx: [st('mind', -3), note('night_bell')],
      },
      {
        label: 'Cover your head and try to sleep', if: [woke()],
        text: [
          { if: [has('blanket')], t: 'Wool and your own breath. The bell is still there, smaller and further off. In the end you sleep through it.' },
          { t: 'You pull your coat over your head. The bell is still there, smaller and further off. In the end you sleep through it.' },
        ],
        fx: [st('mind', -1), sleepOn(0.7)],
      },
    ],
  },
  {
    id: 'night.north_wall', title: 'The North Wall', trig: 'night', cat: 'wild', visit: 'yard',
    beats: ['suspense', 'unease'], w: 2, cd: 10,
    when: [day('>=', 8)],
    onEnter: [snd('creak'), cue('shake'), tense(8)],
    text: [
      { if: [woke()], t: 'You wake as something heavy settles against the north wall. The logs take the weight with a long groan and hold. Then nothing. It smells of wet stone and leaf mould.' },
      { t: 'Something heavy settles against the north wall. The logs take the weight with a long groan and hold. Then nothing. It smells of wet stone and leaf mould.' },
    ],
    choices: [
      {
        label: 'Let it be', time: 30,
        text: [
          { if: [woke()], t: 'You lie listening to the wall bear it. No breath, no movement, only weight. The draught from the north side has stopped. You sleep, in the end, in its shelter.' },
          { t: 'You sit listening to the wall bear it. No breath, no movement, only weight. The draught from the north side has stopped. The room is warmer for it.' },
        ],
        fx: [st('mind', -3), st('warmth', 4), st('rest', -3), set('night_wall_leaned'), note('night_wall'), sleepOn(0.8)],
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
            text: 'The weight shifts. The whole wall leans in a thumb\'s width, moss falls out of the gaps, and things slide off the shelf. Then it settles again, heavier than before.',
            fx: [dmg('walls', -8), st('mind', -7), tense(6), set('night_wall_leaned'), note('night_wall'), mark('moss')] },
        ],
      },
    ],
  },
  {
    id: 'night.wolves', title: 'Wolves', trig: 'night', cat: 'wild', visit: 'yard',
    beats: ['danger', 'suspense'], w: 3, cd: 7,
    when: [day('>=', 4)],
    onEnter: [snd('wolf'), cue('eyes'), tense(8)],
    text: [
      { if: [woke()], t: 'You wake to wolves, close. Not howling now. They are padding round the cabin: the click of nails on the porch boards, one of them snuffing along the bottom of the door.' },
      { t: 'Wolves, close. Not howling now. They are padding round the cabin: the click of nails on the porch boards, one of them snuffing along the bottom of the door.' },
    ],
    choices: [
      {
        label: 'Build up the fire and wait', needs: [hasTag('log'), fire('>', 0)], hint: 'You need a log, and some fire left to put it on.', time: 30,
        text: 'Light fills the window and smoke rolls from the chimney. The padding stops. They sit a while at the edge of the firelight, then go, single file. Just wolves.',
        fx: [takeTag('log'), fireAdd(20), st('rest', -3), tense(-5)],
      },
      {
        label: 'Stand in the doorway with a weapon and shout', needs: [armed(2)],
        hint: 'You have nothing to hold them off with: an axe, a spear, a heavy knife.', risk: 'uncertain', time: 10,
        outcomes: [
          { w: 7, mods: [{ if: [armed(3)], mul: 1.5 }, { if: [fire('>=', 30)], mul: 1.3 }],
            text: 'You open the door and stand in it with the weapon up, shouting. Green eyes at the edge of the clearing. They watch you a while, then turn and trot off into the trees.',
            fx: [st('mind', 2), st('warmth', -3), tense(-6)] },
          { w: 2,
            text: 'One comes at the doorway low and fast. Teeth catch your sleeve and the skin under it. You swing, it lets go with a yelp, and you slam the door.',
            fx: [st('health', -4), st('mind', -4), st('warmth', -3)] },
        ],
      },
      {
        label: 'Shout and bang on the pot', needs: [has('pot')], hint: 'You have no pot to bang on.', risk: 'uncertain',
        outcomes: [
          { w: 6, mods: [{ if: [residents('>=', 1)], mul: 1.5 }, { if: [fire('>=', 30)], mul: 1.5 }],
            text: 'A scramble of feet, a yelp, and they are away through the brush. Your heart goes on pounding long after you have stopped.',
            fx: [st('mind', -1), tense(-4)] },
          { w: 2, mods: [{ if: [flag('door_barred')], mul: 0.5 }],
            text: 'Most of them scatter. One does not. It stands on the porch and leans its weight on the door, and the latch rattles. It leaves when it chooses to.',
            fx: [st('mind', -5), dmg('door', -4), st('rest', -4)] },
        ],
      },
      {
        label: 'Go out with a burning brand', risk: 'risky', needs: [fire('>=', 15)], hint: 'The fire is too low to pull a brand from.', time: 10,
        outcomes: [
          { w: 5, mods: [{ if: [armed(2)], mul: 1.5 }, { if: [residents('>=', 1)], mul: 1.3 }],
            text: 'Six pairs of eyes take the light and give it back green. You swing the brand and walk at them. They give ground, slowly, and slip back into the trees.',
            fx: [st('mind', 2), st('warmth', -4), tense(-6)] },
          { w: 4,
            text: 'One comes in low from the side, where the light is not. Teeth in your forearm, a wrench, and then the brand is in its face and it lets go.',
            fx: [hurt('bite'), st('health', -10), st('mind', -5), st('warmth', -4)] },
        ],
      },
      {
        label: 'Keep quiet and let them pass', time: 40,
        text: 'You keep still and breathe through your mouth. They circle the cabin twice, mark the woodpile, and move off up the valley, looking for something easier.',
        fx: [st('rest', -5), st('mind', -2), sleepOn(0.7)],
      },
    ],
  },
  {
    id: 'night.thief', title: 'Someone at the Latch', trig: 'night', cat: 'human', visit: 'door',
    beats: ['danger', 'suspense'], w: 3, cd: 10,
    when: [day('>=', 4), noflag('night_thief_fed')],
    onEnter: [snd('creak'), tense(8)],
    text: [
      { if: [woke()], t: 'You wake to the latch lifting, a little, and being let down again. A knife blade works in the gap by the frame. Someone outside is breathing hard through their mouth. This one is a person.' },
      { t: 'The latch lifts, a little, and is let down again. A knife blade works in the gap by the frame. Someone outside is breathing hard through their mouth. This one is a person.' },
    ],
    door: 'Through the spy-hole: a thin man in a long coat, bent at the frame, working a knife into the gap. His hands are shaking.',
    choices: [
      {
        label: 'Shout that you are armed', risk: 'uncertain',
        outcomes: [
          { w: 6, mods: [{ if: [flag('door_barred')], mul: 2 }, { if: [residents('>=', 1)], mul: 1.5 }, { if: [up('bell_wire')], mul: 1.3 }, { if: [armed(2)], mul: 2 }],
            text: [
              { if: [armed(2)], t: 'You shout it, and it is true. The blade withdraws. Boots go off the porch fast. A man, running bent over, thin as a rake.' },
              { t: 'The blade withdraws. Boots go off the porch fast, slip, recover. A man, running bent over, thin as a rake.' },
            ],
            fx: [st('mind', -1), tense(-4), note('night_thief')] },
          { w: 2, mods: [{ if: [flag('door_barred')], mul: 0.2 }, { if: [armed(2)], mul: 0.4 }],
            text: [
              { if: [hasTag('preserved')], t: '"So am I," says a cracked voice, and the door comes in on you. He snatches the food nearest the fireplace and is gone before you are off the floor.' },
              { t: '"So am I," says a cracked voice, and the door comes in on you. He looks wildly round the room, finds nothing he can carry off, and runs.' },
            ],
            fx: [takeTag('preserved'), st('health', -4), st('mind', -5), dmg('door', -5), note('night_thief')] },
        ],
      },
      {
        label: 'Open the door with a weapon in your hand', needs: [armed(2)],
        hint: 'You have nothing to hold up: an axe, a spear, a heavy knife.', risk: 'uncertain', time: 5,
        outcomes: [
          { w: 6, mods: [{ if: [armed(3)], mul: 1.5 }],
            text: 'You open the door with the weapon raised. A thin man in a long coat steps back off the porch, his knife low and useless. "I\'m going," he says. "I\'m going." He goes.',
            fx: [st('mind', -1), tense(-4), note('night_thief')] },
          { w: 1,
            text: 'He panics and lunges. You knock the knife aside, but its edge catches your hand. He stares at the blood, says "Sorry," and runs.',
            fx: [hurt('cut'), st('health', -5), st('mind', -3), note('night_thief')] },
        ],
      },
      {
        label: 'Give him something to eat', time: 10,
        needs: [any(hasTag('preserved'), hasTag('tinned'), hasTag('meal'), hasTag('cooked'), hasTag('veg'), hasTag('fruit'))],
        hint: 'There is nothing in the house fit to hand through a door.',
        outcomes: [
          { w: 1, if: [hasTag('preserved')],
            text: 'You open the door a hand\'s width and hold out food from your stores. Fingers, black-nailed, shaking. "God keep your fire," he says, already eating. He walks backwards into the dark.',
            fx: [takeTag('preserved'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)] },
          { w: 1, if: [not(hasTag('preserved')), hasTag('tinned')],
            text: 'You open the door a hand\'s width and hold out a tin. Fingers, black-nailed, shaking. "God keep your fire," he says. He walks backwards into the dark, already working at the lid.',
            fx: [takeTag('tinned'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)] },
          { w: 1, if: [not(hasTag('preserved')), not(hasTag('tinned')), hasTag('meal')],
            text: 'You hand out what was meant for breakfast. He eats it standing on your step, with his fingers, crying a little. "God keep your fire." Then he is gone.',
            fx: [takeTag('meal'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)] },
          { w: 1, if: [not(hasTag('preserved')), not(hasTag('tinned')), not(hasTag('meal')), hasTag('cooked')],
            text: 'You hand out what was meant for breakfast. He eats it standing on your step, with his fingers, crying a little. "God keep your fire." Then he is gone.',
            fx: [takeTag('cooked'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)] },
          { w: 1, if: [not(hasTag('preserved')), not(hasTag('tinned')), not(hasTag('meal')), not(hasTag('cooked')), hasTag('veg')],
            text: 'You hand out something raw from the stores. He takes it as if it were bread. "God keep your fire," he says, and walks backwards into the dark.',
            fx: [takeTag('veg'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)] },
          { w: 1, mods: [{ if: [any(hasTag('preserved'), hasTag('tinned'), hasTag('meal'), hasTag('cooked'), hasTag('veg'))], mul: 0 }],
            text: 'You hand out the fruit you have. He takes it as if it were bread. "God keep your fire," he says, and walks backwards into the dark.',
            fx: [takeTag('fruit'), st('mind', 4), tense(-6), set('night_thief_fed'), note('night_thief'), later('night.thief_returns', 3)] },
        ],
      },
      {
        label: 'Throw the door open and go for him', risk: 'risky',
        outcomes: [
          { w: 5, mods: [{ if: [armed(2)], mul: 1.6 }, { if: [armed(3)], mul: 1.3 }, { if: [residents('>=', 1)], mul: 1.4 }],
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
    id: 'night.thief_returns', title: 'Paid Back', trig: 'night', cat: 'human', visit: 'door',
    beats: ['relief', 'comfort'], w: 0, once: true,
    when: [flag('night_thief_fed')],
    text: [
      { if: [woke()], t: 'A soft knock at the door wakes you, and then boots going away down the path.' },
      { t: 'A soft knock at the door, and then boots going away down the path.' },
    ],
    door: 'Through the spy-hole: a thin man at the edge of the clearing, hat in his hand. On the step, a bundle tied in a rag.',
    choices: [
      { label: 'Open the door', time: 2, goto: 'night.thief_returns.step' },
      {
        label: 'Leave it until morning',
        text: 'You stay where you are. In the morning, on the step: a bundle tied in a rag. Inside, a wire snare, neatly made, and two trout wrapped in dock leaves.',
        fx: [give('snare'), give('raw_fish', 2), st('mind', 4), tense(-4), sleepOn(1)],
      },
    ],
    sub: [
      {
        id: 'night.thief_returns.step',
        text: 'On the step, a bundle tied in a rag. At the edge of the clearing a thin shape stops, lifts a hand, and goes on into the trees.',
        choices: [
          {
            label: 'Untie it',
            text: 'A wire snare, neatly made, and two trout wrapped in dock leaves, still cold from the stream. No note. He may not have his letters.',
            fx: [give('snare'), give('raw_fish', 2), st('mind', 5), tense(-6), sleepOn(1)],
          },
        ],
      },
    ],
  },
  {
    id: 'night.roof_snow', title: 'The Roof', trig: 'night', cat: 'cabin',
    beats: ['unease', 'danger'], w: 3, cd: 6,
    when: [any(wx('snow', 'blizzard'), season('winter'))],
    onEnter: [snd('creak'), tense(5)],
    text: [
      { if: [woke(), wx('snow', 'blizzard')], t: 'You wake to the roof creaking. A long creak down the ridge beam, then tick, tick, tick, as the rafters take up a load. Snow is still falling.' },
      { if: [woke()], t: 'You wake to the roof creaking. A long creak down the ridge beam, then tick, tick, tick, as the rafters take up the load of the last snowfall.' },
      { if: [wx('snow', 'blizzard')], t: 'The roof creaks. A long creak down the ridge beam, then tick, tick, tick, as the rafters take up a load. Snow is still falling.' },
      { t: 'The roof creaks. A long creak down the ridge beam, then tick, tick, tick, as the rafters take up the load of the last snowfall.' },
    ],
    choices: [
      {
        label: 'Go up and rake it clear', risk: 'risky', time: 60,
        outcomes: [
          { w: 5, mods: [{ if: [hasTag('light')], mul: 1.5 }, { if: [has('ladder')], mul: 1.5 }, { if: [residents('>=', 1)], mul: 1.3 }],
            text: 'An hour in the dark with a pole, snow sliding off in slabs that thump down round the cabin. The beam goes quiet. You come in white to the eyebrows.',
            fx: [dmg('roof', 4), st('warmth', -10), st('rest', -8), tense(-4)] },
          { w: 4,
            text: 'The slab you loosen takes your footing with it. You land in the drift with one leg under you, and something in the ankle goes hot and wrong.',
            fx: [hurt('sprain'), st('health', -5), st('warmth', -12), st('rest', -8)] },
        ],
      },
      {
        label: 'Prop the beam from inside', needs: [has('board')], hint: 'It wants a stout board for a prop.', time: 30,
        text: 'You wedge a board under the ridge beam and drive it tight with your heel. The ticking slows and stops. It is ugly, and it will hold.',
        fx: [take('board'), dmg('roof', 2), st('rest', -4), tense(-4), sleepOn(0.9)],
      },
      {
        label: 'Listen and wait', risk: 'uncertain', time: 30,
        outcomes: [
          { w: 6,
            text: 'It creaks, and holds, and creaks. Old houses have carried worse. Later a slab slides off by itself and thumps into the drift.',
            fx: [st('rest', -4), sleepOn(0.8)] },
          { w: 2,
            text: 'A crack like a shot. Snow sifts down through a new gap onto the foot of the bed. The ridge beam has held. One of the rafters has not.',
            fx: [snd('crack'), dmg('roof', -8), st('warmth', -5), st('mind', -3), st('rest', -6), mark('snow_bed')] },
        ],
      },
    ],
  },
  {
    id: 'night.moths', title: 'Moths on the Glass', trig: 'night', cat: 'cabin',
    beats: ['unease', 'curiosity'], w: 4, cd: 5,
    when: [fire('>', 0), fire('<', 15)],
    onEnter: [cue('moths'), tense(5)],
    text: [
      { if: [woke()], t: 'You wake cold. The fire is down to a few red seams under the ash. On the inside of the window, grey moths, a dozen or more, wings spread flat. Each wing has a coal-red spot like an eye.' },
      { t: 'The room has gone cold. The fire is down to a few red seams under the ash. On the inside of the window, grey moths, a dozen or more, wings spread flat. Each wing has a coal-red spot like an eye.' },
    ],
    choices: [
      {
        label: 'Feed the fire', needs: [hasTag('log')], hint: 'You have no logs to hand.', time: 10,
        text: 'You lay wood on the embers and blow until it catches. When you look round, the glass is bare. You did not hear them go, and the window is shut.',
        fx: [takeTag('log'), fireAdd(25), st('warmth', 4), tense(-5), sleepOn(1)],
      },
      {
        label: 'Coax the embers with kindling', needs: [hasTag('tinder')], hint: 'Nothing small and dry to feed it.', time: 10,
        text: 'A small flame, then a second beside it. The moths lift off the glass one at a time until three are left. Then none.',
        fx: [takeTag('tinder'), fireAdd(12), st('warmth', 2), tense(-3), sleepOn(1)],
      },
      {
        label: 'Watch them',
        text: 'They do not move. All their red spots face the fireplace. As the last ember dulls, more arrive at the pane, on the inside, from nowhere you can see.',
        fx: [st('mind', -4), st('warmth', -5), fireAdd(-4)],
      },
    ],
  },
  {
    id: 'night.dream_trees', title: 'A Dream of Walking', trig: 'night', cat: 'chain',
    beats: ['unease', 'curiosity'], w: 3, cd: 9,
    when: [day('>=', 3), noflag('know_walked'), woke()],
    text: 'You are walking between trees with a great many other people. Nobody speaks. Nobody\'s feet make any sound in the leaves. You know the back of the head in front of you.',
    choices: [
      {
        label: 'Look at the face beside you',
        text: 'You turn your head. They are all looking the same way, and so are you. You wake with your feet cold to the ankle.',
        fx: [st('mind', -4), note('night_dream_trees'), sleepOn(0.8)],
      },
      {
        label: 'Stop walking',
        text: 'You stop. The others part round you like water round a stone. One touches your sleeve in passing, kindly. You wake with your legs aching, as if you had walked a long way.',
        fx: [st('mind', -2), st('rest', -4), note('night_dream_trees'), sleepOn(0.8)],
      },
      {
        label: 'Keep walking',
        text: [
          { if: [flag('door_barred'), up('door_bar')], t: 'Walking is the easiest thing you have ever done. You wake standing at the cabin door in the dark, with both hands on the bar, lifting it.' },
          { if: [flag('door_barred')], t: 'Walking is the easiest thing you have ever done. You wake standing at the cabin door in the dark, pulling at the plank wedged under the latch.' },
          { t: 'Walking is the easiest thing you have ever done. You wake standing at the cabin door in the dark, with your hand on the latch.' },
        ],
        fx: [st('mind', -6), st('warmth', -3), note('night_dream_trees'), sleepOn(0.5)],
      },
    ],
  },
  {
    id: 'night.dream_hands', title: 'A Dream of Writing', trig: 'night', cat: 'chain',
    beats: ['curiosity', 'unease'], w: 3, cd: 10,
    when: [day('>=', 5), noflag('know_handwriting'), woke()],
    text: 'Your own hands, writing in a journal by firelight. The script is neat and quick and you cannot read it. You know the hands are yours by the way the thumb holds the pencil.',
    choices: [
      {
        label: 'Try to read the page',
        text: 'The words slide off. One line holds still: a date in October and, under it, *fire kept*. You wake with your fingers cramped round nothing.',
        fx: [st('mind', -2), note('night_dream_hands'), sleepOn(0.8)],
      },
      {
        label: 'Look up from the page',
        text: 'The room is this room. The chair is this chair. On the table there is a second cup, still steaming. You wake before you see whose.',
        fx: [st('mind', -3), note('night_dream_hands'), sleepOn(0.8)],
      },
    ],
  },
  {
    id: 'night.far_light', title: 'A Light Among the Trees', trig: 'night', cat: 'wild',
    beats: ['curiosity', 'unease'], w: 3, cd: 8,
    when: [day('>=', 3)],
    onEnter: [cue('lightfar')],
    text: [
      { if: [woke()], t: 'You wake and see, through the window, far up the slope, a light. Small, yellow, steady. It does not swing as a carried lantern swings. Somebody else\'s window, perhaps, where there is no house.' },
      { t: 'Through the window, far up the slope, a light. Small, yellow, steady. It does not swing as a carried lantern swings. Somebody else\'s window, perhaps, where there is no house.' },
    ],
    choices: [
      {
        label: 'Watch it', time: 30,
        outcomes: [
          { w: 5, text: 'It burns for half an hour and goes out all at once, as a lamp does when someone leans over and blows. You are not the only one awake in this valley.', fx: [st('mind', 1), st('rest', -3), sleepOn(1)] },
          { w: 3, text: 'It goes out. A minute later it is lit again, lower down the slope. Then out. Then lower. You stop watching before it reaches the clearing.', fx: [st('mind', -5), st('rest', -3), tense(4)] },
        ],
      },
      {
        label: 'Show a light in answer', needs: [hasTag('light')], hint: 'You have nothing to show.', time: 10,
        outcomes: [
          { w: 5, text: 'You lift your light to the glass and lower it. Far off, the yellow point dips, once, and rises. Nothing more. It is enough.', fx: [st('mind', 4), tense(-3), sleepOn(1)] },
          { w: 2, mods: [{ if: [flag('window_lamp_lit')], mul: 0.5 }], text: 'You lift your light to the glass. The far light goes out at once, as if a hand had closed over it. You wish you had not shown it where you are.', fx: [st('mind', -4), tense(4)] },
        ],
      },
      {
        label: 'Leave it',
        text: [
          { if: [woke()], t: 'You turn over. It is a long way off. In the morning you cannot find the place on the slope where it must have been.' },
          { t: 'You turn back to the room. When you look again it has gone, and you cannot find the place on the slope where it was.' },
        ],
        fx: [st('rest', 2), sleepOn(1)],
      },
    ],
  },
  {
    id: 'night.on_the_roof', title: 'Something on the Roof', trig: 'night', cat: 'wild',
    beats: ['unease', 'relief'], w: 4, cd: 6,
    onEnter: [snd('steps'), tense(3)],
    text: [
      { if: [woke()], t: 'You wake to quick light feet across the roof, a pause, then a scrabble at the eaves. Something up there is looking for a way in.' },
      { t: 'Quick light feet across the roof, a pause, then a scrabble at the eaves. Something up there is looking for a way in.' },
    ],
    choices: [
      {
        label: 'Thump the roof boards with a stick',
        text: 'A startled chatter, a skitter, a soft thud in the yard. A long, low shape runs along the woodpile and into the trees. A pine marten, after mice.',
        fx: [st('mind', 3), tense(-5), sleepOn(1)],
      },
      {
        label: 'Listen to where it goes', time: 15,
        text: 'Along the ridge, down the lean-to, onto the woodpile. A marten, most likely, after mice. You follow it by ear all the way to the trees, and you are a little sorry when it is gone.',
        fx: [st('mind', 2), tense(-4), sleepOn(1)],
      },
    ],
  },
  {
    id: 'night.sleep_talker', title: 'Talking in Their Sleep', trig: 'night', cat: 'human',
    beats: ['unease', 'curiosity'], w: 3, cd: 8,
    when: [residents('>=', 1), day('>=', 4)],
    text: [
      { if: [woke()], t: 'You wake. Someone in the cabin is talking in their sleep. Not words you can catch: short phrases with pauses between them, each pause the right length for an answer.' },
      { t: 'Someone in the cabin is talking in their sleep. Not words you can catch: short phrases with pauses between them, each pause the right length for an answer.' },
    ],
    choices: [
      {
        label: 'Listen', time: 15,
        outcomes: [
          { w: 4, text: '"No," they say clearly. "No. Still asleep." A pause. "I won\'t." Then they turn over, and it is only breathing again.', fx: [st('mind', -5)] },
          { w: 4, text: 'It is a shopping list. Flour, lamp oil, thread, something for a cough. A whole lost Saturday. You listen to the end of it.', fx: [st('mind', 2), tense(-2), sleepOn(1)] },
        ],
      },
      {
        label: 'Touch their shoulder',
        text: 'They wake at once, eyes wide. "Was I?" They do not remember a dream. They ask you not to tell them what they said, and you agree.',
        fx: [st('mind', -1), st('rest', -2)],
      },
      {
        label: 'Leave them be',
        text: [
          { if: [woke()], t: 'You turn over and pull the covers up. People talk in their sleep. They did it before all this, too.' },
          { t: 'You stay where you are and let them talk. People talk in their sleep. They did it before all this, too.' },
        ],
        fx: [st('rest', 1), sleepOn(1)],
      },
    ],
  },
  {
    id: 'night.vixen', title: 'A Scream in the Wood', trig: 'night', cat: 'wild',
    beats: ['unease', 'relief'], w: 4, cd: 7,
    onEnter: [tense(4)],
    text: [
      { if: [woke()], t: 'A scream from the wood wakes you, raw and ragged, like a woman in terror. Again, nearer. You are out of bed with your heart going before you have decided anything.' },
      { t: 'A scream from the wood, raw and ragged, like a woman in terror. Again, nearer. You are on your feet with your heart going before you have decided anything.' },
    ],
    choices: [
      {
        label: 'Go to the window',
        text: 'A third time, and then a dry triple bark after it. A vixen, calling for a mate. You have heard it before, on some other cold night you cannot place.',
        fx: [st('mind', 1), tense(-4), sleepOn(1)],
      },
      {
        label: 'Open the door and call out', risk: 'uncertain',
        outcomes: [
          { w: 6, text: 'Your shout goes out over the clearing. Silence. Then a small dark shape trots across the far end of it, stops to look at you, and goes on into the trees. A fox.', fx: [st('warmth', -3), tense(-4), sleepOn(1)] },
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
    text: [
      { if: [woke()], t: 'You wake to rain on the roof, steady and even. It runs off the eaves and drips onto the same stone, over and over. You are dry. You are under a roof.' },
      { t: 'Rain on the roof, steady and even. It runs off the eaves and drips onto the same stone, over and over. You are dry. You are under a roof.' },
    ],
    choices: [
      { label: 'Go back to sleep', if: [woke()], text: 'You sleep without dreams. When you surface once, it is still raining, and you go straight back under.', fx: [st('rest', 4), st('mind', 5), tense(-8), sleepOn(1)] },
      { label: 'Sit and listen to it', if: [awake()], time: 20, text: 'You sit and listen, doing nothing else. It is the best sound you have heard in days.', fx: [st('rest', 2), st('mind', 5), tense(-8)] },
    ],
  },
  {
    id: 'night.fire_steady', title: 'The Fire, Checked', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 8, cd: 3,
    when: [fire('>=', 30)],
    text: [
      { if: [woke()], t: 'You wake once, for no reason, and get up to look at the fire. It is burning low and even, a bed of orange with one blue flame moving across it. It did not need you.' },
      { t: 'The fire is burning low and even, a bed of orange with one blue flame moving across it. It will not need you for hours.' },
    ],
    choices: [
      { label: 'Go back to bed', if: [woke()], text: 'The bed is still warm where you left it. You are asleep again before you have finished being glad.', fx: [st('rest', 3), st('mind', 4), tense(-6), sleepOn(1)] },
      { label: 'Sit with it a while', time: 20, text: 'You sit on the fireplace stone with your knees drawn up and watch the logs burn down. In nine houses in this valley, people once sat up like this every night.', fx: [st('mind', 6), st('warmth', 4), st('rest', -2), tense(-8), sleepOn(1)] },
    ],
  },
  {
    id: 'night.snow_light', title: 'Snow Light', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 7, cd: 4,
    when: [any(wx('snow'), season('winter'))],
    text: [
      { if: [woke()], t: 'You wake. The room is too bright for the hour. Snow lies over the clearing and gives back what little light there is, blue and even. The woodpile wears a round white cap.' },
      { t: 'The window has gone pale. Snow lies over the clearing and gives back what little light there is, blue and even. The woodpile wears a round white cap.' },
    ],
    choices: [
      { label: 'Look a while, then sleep', if: [woke()], text: 'Nothing has walked on it. It lies exactly as it fell. You watch until your breath clouds the pane, then go back to the warm bed.', fx: [st('mind', 6), st('rest', 3), tense(-6), sleepOn(1)] },
      { label: 'Look a while', if: [awake()], time: 15, text: 'Nothing has walked on it. It lies exactly as it fell. You watch until your breath clouds the pane.', fx: [st('mind', 6), tense(-6)] },
    ],
  },
  {
    id: 'night.owl', title: 'An Owl', trig: 'night', cat: 'quiet',
    beats: ['comfort'], w: 8, cd: 4,
    when: [not(wx('still'))],
    onEnter: [snd('owl')],
    text: [
      { if: [woke()], t: 'You wake to an owl in the big fir behind the woodpile. Two notes and a wait, and from across the valley a second owl answers. They keep it up, turn and turn about.' },
      { t: 'An owl in the big fir behind the woodpile. Two notes and a wait, and from across the valley a second owl answers. They keep it up, turn and turn about.' },
    ],
    choices: [
      { label: 'Listen until you sleep', if: [woke()], text: 'While the owls are calling, nothing else is. You have noticed that. You listen to them and go under.', fx: [st('rest', 3), st('mind', 4), tense(-6), sleepOn(1)] },
      { label: 'Listen a while', if: [awake()], time: 15, text: 'While the owls are calling, nothing else is. You have noticed that. You listen until they stop.', fx: [st('mind', 4), tense(-6)] },
    ],
  },
  {
    id: 'night.watch_nod', title: 'Someone Keeping Watch', trig: 'night', cat: 'human',
    beats: ['comfort', 'relief'], w: 8, cd: 4,
    when: [residents('>=', 1)],
    text: [
      { if: [woke(), up('fire_irons')], t: 'You surface in the small hours. Someone is sitting up by the fireplace with a coat round their shoulders and the poker across their knees. They see you looking, and nod.' },
      { if: [woke()], t: 'You surface in the small hours. Someone is sitting up by the fireplace with a coat round their shoulders and a stick of firewood across their knees. They see you looking, and nod.' },
      { t: 'Your head has dropped where you sit. When you look up, someone has taken the seat across the fireplace, a coat round their shoulders, a stick of firewood across their knees. They nod.' },
    ],
    choices: [
      {
        label: 'Nod back',
        text: [
          { if: [woke()], t: 'Nothing needs saying. You turn to the wall and sleep. It has been a long time, you think, since anyone watched while you slept. You cannot say how you know.' },
          { t: 'Nothing needs saying. You let your eyes close where you sit and doze, with someone awake across the fire.' },
        ],
        fx: [st('rest', 6), st('mind', 6), tense(-8), sleepOn(1)],
      },
      { label: 'Sit up with them a while', time: 30, text: 'You sit together with the fire and the quiet. Once they lean forward and push the logs together with a boot. Neither of you says a name, and the dark stays outside.', fx: [st('mind', 8), st('warmth', 4), st('rest', -2), tense(-8), sleepOn(1)] },
    ],
  },
  {
    id: 'night.warm_stone', title: 'A Stone at Your Feet', trig: 'night', cat: 'quiet',
    beats: ['comfort'], w: 7, cd: 4,
    when: [fire('>=', 15), residents('>=', 1), woke()],
    text: 'You wake. Your feet have found something warm at the bottom of the bed: a stone from the fireplace, wrapped in a rag. Someone put it there while you slept.',
    choices: [
      { label: 'Curl round it', text: 'Warmth comes up through your soles and your shoulders let go. Somebody taught you this trick once. You sleep before you can think who.', fx: [st('warmth', 8), st('rest', 4), st('mind', 3), tense(-5), sleepOn(1)] },
    ],
  },
  {
    id: 'night.stars', title: 'Stars', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'curiosity'], w: 7, cd: 4,
    when: [wx('clear', 'frost')],
    text: [
      { if: [woke()], t: 'You wake needing nothing. The window is full of stars, hard and many, with the dark shoulder of the ridge cut out of them. The night is cold and clear.' },
      { t: 'You look up. The window is full of stars, hard and many, with the dark shoulder of the ridge cut out of them. The night is cold and clear.' },
    ],
    choices: [
      { label: 'Find the Plough, then sleep', if: [woke()], text: 'There it is, handle down, where it has always been. Whatever happened in this valley did not reach that far. You sleep easier for it.', fx: [st('mind', 6), st('rest', 3), tense(-6), sleepOn(1)] },
      { label: 'Find the Plough', if: [awake()], time: 10, text: 'There it is, handle down, where it has always been. Whatever happened in this valley did not reach that far.', fx: [st('mind', 6), tense(-6)] },
    ],
  },
  {
    id: 'night.wind_eaves', title: 'Wind under the Roof', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 7, cd: 4,
    when: [wx('wind', 'gale')],
    text: [
      { if: [woke()], t: 'You wake to wind pushing at the cabin. The walls creak and the firs roar like surf. In here the door shifts a little on its latch, and that is all.' },
      { t: 'Wind pushes at the cabin. The walls creak and the firs roar like surf. In here the door shifts a little on its latch, and that is all.' },
    ],
    choices: [
      {
        label: 'Let it blow',
        text: [
          { if: [woke()], t: 'Nothing can stand at the walls and listen in a wind like this. You know that, and you sleep through the worst of it.' },
          { t: 'Nothing can stand at the walls and listen in a wind like this. You sit back and let it blow.' },
        ],
        fx: [st('rest', 3), st('mind', 4), tense(-6), sleepOn(1)],
      },
    ],
  },
  {
    id: 'night.mouse', title: 'A Mouse', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 6, cd: 5,
    when: [fire('>', 0)],
    text: [
      { if: [woke()], t: 'A small, busy noise wakes you. In the ember light by the fireplace, a wood mouse sits up on the stone, washing its face with both front paws.' },
      { t: 'A small, busy noise by the fireplace. In the ember light, a wood mouse sits up on the stone, washing its face with both front paws.' },
    ],
    choices: [
      { label: 'Let it be', text: 'It finishes its ears, sniffs along the edge of the fire, and goes back into a gap under the floorboards. The house feels more lived in for it.', fx: [st('mind', 4), st('rest', 2), tense(-5), sleepOn(1)] },
      { label: 'Flick it a crumb', text: 'It freezes, then takes the crumb in its teeth and is gone. A fair exchange. You are smiling. It has been a while.', fx: [st('mind', 6), st('rest', 2), tense(-6), sleepOn(1)] },
    ],
  },
  {
    id: 'night.unbroken', title: 'Nothing', trig: 'night', cat: 'quiet',
    beats: ['comfort', 'relief'], w: 9, cd: 2,
    text: [
      { if: [woke(), flag('bell_rung_dusk')], t: 'You wake once and lie waiting for whatever woke you. Nothing did. You rang the bell with no clapper at dusk, and since then the clearing has been quiet.' },
      { if: [woke()], t: 'You wake once, briefly, and lie waiting for whatever woke you. Nothing did. The house ticks. The dark is only the absence of light.' },
      { if: [flag('bell_rung_dusk')], t: 'You sit up late, listening. Nothing comes. You rang the bell with no clapper at dusk, and since then the clearing has been quiet.' },
      { t: 'You sit up late, listening. Nothing comes. The walls tick as they cool. The dark is only the absence of light.' },
    ],
    choices: [
      { label: 'Sleep on', if: [woke()], text: 'You sleep straight through. It is a plain night, the kind nobody remembers, and worth more than most things you own.', fx: [st('rest', 3), st('mind', 3), tense(-6), sleepOn(1)] },
      { label: 'Sit on a while', if: [awake()], time: 30, text: 'Nothing comes. It is a plain night, the kind nobody remembers, and worth more than most things you own.', fx: [st('mind', 3), tense(-6)] },
    ],
  },
  {
    id: 'night.breathing', title: 'Other People Breathing', trig: 'night', cat: 'human',
    beats: ['comfort'], w: 7, cd: 4,
    when: [residents('>=', 2)],
    text: [
      { if: [woke(), has('kettle')], t: 'You lie awake a minute and count the breathing in the cabin. Slow, slower, and one with a small whistle in it. All present. Somebody has set the kettle ready for morning.' },
      { if: [woke()], t: 'You lie awake a minute and count the breathing in the cabin. Slow, slower, and one with a small whistle in it. All present.' },
      { t: 'You sit up and count the breathing in the cabin. Slow, slower, and one with a small whistle in it. All present.' },
    ],
    choices: [
      { label: 'Add yours to it', if: [woke()], text: 'You match your breath to the slowest. A house full of sleeping people. This is what the place was built for.', fx: [st('rest', 4), st('mind', 7), tense(-8), sleepOn(1)] },
      { label: 'Listen a while', if: [awake()], time: 15, text: 'You listen to them breathe. A house full of sleeping people. This is what the place was built for.', fx: [st('mind', 7), tense(-8)] },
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
