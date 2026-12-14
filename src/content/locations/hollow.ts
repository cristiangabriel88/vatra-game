import type { Cond, JournalEntry, LocationDef } from '../../engine/types';
import {
  all, cue, daylight, ending, flag, give, has, hasTag, lowMind, not, note, season, set, snd, st, stat, takeTag, tense,
  v, wx,
} from '../../engine/dsl';

/** The four things the player must already have found before the clearing will resolve. */
const KNOWS: Cond = all(flag('know_handwriting'), flag('know_photo'), flag('saw_register'), flag('found_own_house'));

export const location: LocationDef = {
  id: 'hollow',
  name: 'The Clearing That Is Not There',
  blurb: 'A round clearing the surveyors drew and the forester did not, a thumb\'s width from the cabin and much further on foot.',
  kind: 'void',
  ink: { x: 35, y: 47 },
  if: [has('surveyor_map')],
  routes: [
    {
      id: 'bearings', name: 'By the surveyor\'s bearings', min: 150, risk: 3, tags: ['deep'],
      desc: 'No path. Three pencilled bearings from the cabin door, through fallen wood and across streams that seem to double back.',
    },
  ],
  start: 'hollow.path',
  scenes: [
    {
      id: 'hollow.path',
      title: 'The last bearing',
      text: [
        { if: [flag('turned_twice')], t: 'The same bearings, past your old blazes. The walk is no longer than it was last time. Since you turned round a second time, the clearing has stopped moving away. Then the trees stop.' },
        { if: [v('visits_hollow', '>=', 3)], t: 'The bearings have not changed. You checked them twice against the sheet. The walk was an hour longer than last time, and last time was longer than the first. Then the trees stop.' },
        { if: [v('visits_hollow', '>=', 2)], t: 'The same bearings, past the blazes you cut before. It is further than it was. You are sure of that. Then the trees stop all at once, as before, as if at a kerb.' },
        { t: 'On the surveyor\'s sheet it lies a thumb\'s width from the cabin. On foot it is half a day of fallen wood and doubled streams. Then the trees stop all at once, as if at a kerb.' },
      ],
      choices: [
        { label: 'Go up to the tree line', goto: 'hollow.edge' },
        {
          label: 'Check the compass', once: true, needs: [hasTag('compass')], hint: 'You have no compass.',
          text: 'The needle turns slowly, all the way round, like a dog turning before it lies down. Then it settles, pointing at you.',
          fx: [st('mind', -3), tense(4)],
        },
        {
          label: 'Look back along your trail', if: [v('visits_hollow', '>=', 2)], once: true,
          text: 'Broken fern, a boot print in the mud, the pale blaze on a fir. All yours, from the walk in. The blaze you cut today has already begun to grey and close.',
          fx: [st('mind', -3), note('hollow_longer')],
        },
        {
          label: 'Look at the old blazes', if: [flag('know_three_days')], once: true, time: 10,
          text: 'Beside your fresh cuts on the firs there are older ones, nearly grown over. Same height, same slant, cut by a right hand like yours. Three of them, a bearing apart. You lost three days. You did not spend them all indoors.',
          fx: [st('mind', -5), tense(4)],
        },
        { label: 'Head home', goto: 'leave' },
      ],
    },
    {
      id: 'hollow.edge',
      title: 'The tree line',
      text: [
        { if: [wx('still')], t: 'A perfectly round clearing. The grass lies flat, all one way, like combed hair. Along the tree line, in pairs: shoes, hundreds. Across the ring, between two trunks, something tall is standing quite still.' },
        { if: [wx('snow', 'blizzard')], t: 'Snow is falling through the forest. Ahead it stops. A perfectly round clearing, green, the grass lying flat all one way like combed hair. Along the tree line, in pairs: shoes. Hundreds.' },
        { t: 'A perfectly round clearing, a hundred paces across. The grass lies flat, all one way, like combed hair. And along the tree line, set down neatly in the leaf litter: shoes. Hundreds. In pairs.' },
      ],
      choices: [
        { label: 'Look at the shoes', goto: 'hollow.shoes' },
        {
          label: 'Look at the lie of the ground', if: [flag('anca_plates_printed')], once: true, time: 10,
          text: 'The last mile climbed the whole way, and steeply. The surveyor\'s sheet shows flat ground here. You are on top of a sharp hill that no map has: the hill behind the dam on Anca\'s plates.',
          fx: [st('mind', -3), tense(4)],
        },
        {
          label: 'Step into the clearing', risk: 'uncertain', time: 5,
          outcomes: [
            {
              w: 3, mods: [{ if: [stat('mind', '>=', 50)], mul: 2 }, { if: [hasTag('salt')], mul: 1.5 }],
              text: 'One step over the line of shoes. The air changes, the way it does coming indoors. Nothing else happens. You had expected something to.',
              goto: 'hollow.grass',
            },
            {
              w: 1,
              text: 'You step in. You are standing at the tree line, facing out, toes level with the shoes. The light has moved. You do not remember turning round.',
              fx: [st('mind', -7), tense(8)],
            },
          ],
        },
        {
          label: 'Listen', once: true, time: 5,
          text: [
            { if: [lowMind()], t: 'No birds. No insects. Not the small sound a forest makes by standing. Only your pulse, and under it a second one, slower, which is probably also yours.' },
            { t: 'No birds. No insects. Not even the small sound a forest makes by standing. Your own pulse is the only clock for a long way in any direction.' },
          ],
          fx: [snd('silence'), st('mind', -3)],
        },
        {
          label: 'Watch the tall shape', if: [wx('still')], risk: 'risky', once: true, time: 10,
          outcomes: [
            {
              w: 3, mods: [{ if: [lowMind()], mul: 0.4 }],
              text: 'You watch for as long as you can bear. It does not move. You blink, and it is one trunk further to the left, and has still not moved.',
              fx: [cue('figure'), st('mind', -5), tense(8)],
            },
            {
              w: 2,
              text: 'You look away first. When you look back there are only trees. At your feet, the nearest pair of shoes has been turned to face you. You did not hear it done.',
              fx: [cue('figure'), st('mind', -11), tense(12)],
            },
          ],
        },
        { label: 'Back to the path', goto: 'hollow.path' },
      ],
    },
    {
      id: 'hollow.shoes',
      title: 'The shoes',
      text: [
        { if: [flag('hollow_took_boots')], t: 'Work boots, church shoes, opinci, a pair of red sandals the length of your hand. Toes pointing inward, none of them weathered. The row has two empty places now, one of them where the felt boots stood.' },
        { t: 'Work boots, church shoes, opinci, a pair of red sandals the length of your hand. Each pair set side by side, laces tucked in, toes pointing inward at the centre. None of them is weathered.' },
      ],
      choices: [
        {
          label: 'Count them', once: true, time: 30,
          text: [
            { if: [flag('saw_register')], t: 'You do not need to finish. You have seen the register at the school, and the red word beside each name. The rows come out short of the names. Somebody walked here for nearly every line.' },
            { t: 'You count past two hundred, lose your place, and start again. Two hundred and nine pairs. A village\'s worth, nearly. The number feels as if it ought to be one more, and as if the one ought to mean something to you.' },
          ],
          fx: [st('mind', -5), note('hollow_shoes')],
        },
        {
          label: 'Look for a gap in the row', once: true, time: 15,
          text: 'There is one. Between a pair of felt boots and a woman\'s brown lace-ups: a space exactly one pair wide, the leaves pressed into two long ovals. You do not set your foot there to measure.',
          fx: [set('hollow_gap'), st('mind', -6), tense(8)],
        },
        {
          label: 'Pick up the red sandals', once: true,
          text: 'They are warm, as if just stepped out of. You put them back exactly as they were. It takes several tries to get them exactly as they were.',
          fx: [st('mind', -4)],
        },
        {
          label: 'Take the felt boots', once: true, risk: 'uncertain',
          outcomes: [
            {
              w: 3,
              text: 'Good pâslari, dry, hardly worn. They are your size. Of course they would not all be strangers\' sizes. Behind you the row now has two gaps in it.',
              fx: [give('felt_boots'), set('hollow_took_boots'), st('mind', -8)],
            },
            {
              w: 2, mods: [{ if: [lowMind()], mul: 2 }],
              text: 'As you lift them the grass in the clearing stirs, all of it at once, like fur on a back. You set the boots down. You straighten them. The grass lies flat.',
              fx: [st('mind', -10), tense(10)],
            },
          ],
        },
        { label: 'Back to the tree line', goto: 'hollow.edge' },
      ],
    },
    {
      id: 'hollow.grass',
      title: 'Inside the ring',
      text: 'Inside the ring the air is the temperature of a room. The grass gives under your boots and rises behind you, keeping nothing. In the middle, a patch of bare earth the size of a fireplace.',
      choices: [
        {
          label: 'Watch the snow', if: [season('firstsnow', 'winter'), wx('snow', 'blizzard')], once: true, time: 15,
          text: 'Snow comes down all round the clearing and stops at its edge, as if at a pane of glass. You stand in a round room of clear air while the snow falls past outside it, without a sound.',
          fx: [st('mind', 6), tense(-5)],
        },
        {
          label: 'Lie down in the grass', if: [not(season('firstsnow', 'winter'))], once: true, time: 15,
          text: [
            { if: [daylight()], t: 'Every blade points one way, and lying along it you feel the direction like a slow current. Above you, a perfect disc of sky. One star is out in it, in full daylight.' },
            { t: 'Every blade points one way, and lying along it you feel the direction like a slow current. Above you, a perfect disc of sky, darker than the sky over the trees.' },
          ],
          fx: [st('mind', 6), st('rest', 3), tense(-5)],
        },
        {
          label: 'Something small in the grass', once: true,
          text: [
            { if: [flag('found_own_house')], t: 'A coat button, horn, four holes, a chip at the rim. The same as on the coat in the house in the village, the house where your hand knew the latch. A thread is still in it.' },
            { t: 'A coat button, horn, four holes. It matches the ones on your coat. You count yours. All there. You count them again, and look at the thread still knotted in this one.' },
          ],
          fx: [set('hollow_button'), st('mind', -5), note('hollow_button')],
        },
        { label: 'The line of tracks', goto: 'hollow.prints' },
        { label: 'The birch', goto: 'hollow.birch' },
        { label: 'The bare earth', goto: 'hollow.centre' },
        { label: 'Back out to the tree line', goto: 'hollow.edge' },
      ],
    },
    {
      id: 'hollow.prints',
      title: 'The tracks',
      text: 'One line of footprints crosses the grass, pressed into ground that keeps no prints. They begin at the bare earth. They lead outward, on the cabin\'s bearing. Nothing leads in.',
      choices: [
        {
          label: 'Set your boot in one', once: true,
          text: [
            { if: [flag('know_photo')], t: 'It fits to the nail heads: the worn outer heel, the split welt. The boots you are wearing in the photograph, on the doorstep. Whoever left the centre left steadily. Not running.' },
            { t: 'It fits to the nail heads: the worn outer heel, the split welt. You look a long time for a second line, coming in. The grass has not kept one.' },
          ],
          fx: [set('hollow_saw_prints'), st('mind', -7), tense(6), note('hollow_prints')],
        },
        {
          label: 'Follow them outward', once: true, time: 10,
          text: [
            { if: [flag('hollow_gap')], t: 'They cross the tree line through the empty place in the row, the one exactly a pair wide, and go a few paces into the moss. Then the moss has healed. The direction, if you kept to it, is home.' },
            { t: 'They cross the tree line through the one gap in the shoes and go a few paces into the moss. Then the moss has healed. The direction, if you kept to it, is home.' },
          ],
          fx: [st('mind', -3)],
        },
        { label: 'Back to the middle of the ring', goto: 'hollow.grass' },
      ],
    },
    {
      id: 'hollow.birch',
      title: 'The birch',
      text: 'A single birch stands a pace inside the ring, where no tree should. At shoulder height the bark is cut with a knife point: small slanted letters, the cuts gone black with a season\'s weather.',
      choices: [
        {
          label: 'Read it', once: true,
          text: [
            { if: [flag('know_handwriting')], t: '*Do not look back.* Under it, cut deeper: *I looked back.* The slant, the hooked *k*, the way the line climbs. You have seen this hand in the cabin. You know whose it is. It is yours.' },
            { t: '*Do not look back.* Under it, cut deeper: *I looked back.* The hand nags at you: the hooked *k*, the climbing line. You have seen it somewhere, on paper, not long ago.' },
          ],
          fx: [set('hollow_read_birch'), st('mind', -8), tense(6), note('hollow_birch')],
        },
        {
          label: 'Set your knife point in the cut', once: true, needs: [hasTag('blade')], hint: 'You have no blade.',
          text: 'The point sits in the groove at the angle your wrist chooses without being asked. You take it away before it can finish the stroke.',
          fx: [st('mind', -5)],
        },
        {
          label: 'Take a curl of bark', once: true,
          text: 'It peels away white and clean, with the oily smell of any birch on any hillside. The tree does not seem to mind. Not everything here is a sign.',
          fx: [give('birch_bark', 2), st('mind', 2)],
        },
        { label: 'Back to the middle of the ring', goto: 'hollow.grass' },
      ],
    },
    {
      id: 'hollow.centre',
      title: 'The bare earth',
      text: 'Bare earth, dark and fine as sieved ash, the size of a fireplace. No grass comes within a hand of it. Standing over it, you want to whisper, though there is nobody to speak to.',
      choices: [
        {
          label: 'Kneel and touch the earth', if: [not(KNOWS)], time: 10,
          text: 'Warm, like a step someone has just stood on. You are close to remembering something, a name perhaps, and then it is gone. You are missing something. You should go.',
          fx: [st('mind', -10), tense(10), note('hollow_question')],
        },
        {
          label: 'Stand on it', if: [not(KNOWS)], risk: 'risky', time: 5,
          outcomes: [
            {
              w: 3, mods: [{ if: [stat('mind', '>=', 50)], mul: 2 }],
              text: 'Your legs will not. They stop at the edge like a horse at a bridge, and no reasoning with them helps.',
              fx: [st('mind', -4)],
            },
            {
              w: 2,
              text: 'You stand on it. Then you are at the tree line with your boots in your hands, unlaced, toes pointing in. The light has changed. Your socks are dry.',
              fx: [st('mind', -12), tense(12)],
              goto: 'hollow.edge',
            },
          ],
        },
        {
          label: 'Scatter salt on it', once: true, needs: [hasTag('salt')], hint: 'You have no salt.',
          text: 'The grains lie on the dark a moment, bright. Then they are gone, as if the earth had drunk them. Nothing else changes. It was not offended.',
          fx: [takeTag('salt'), st('mind', -2)],
        },
        {
          label: 'Kneel and touch the earth', if: [KNOWS], time: 10,
          text: 'Warm, like a step someone has just stood on. This time you have something to meet it with: the hand in the journal, the face in the photograph, the house in the village, the column of names with one unmarked.',
          fx: [tense(6)],
          goto: 'hollow.remember',
        },
        { label: 'Step back from it', goto: 'hollow.grass' },
      ],
    },
    {
      id: 'hollow.remember',
      title: 'October',
      text: [
        { if: [flag('hollow_button')], t: 'It comes back the way warmth comes back into a cold hand. October. Every sound gone. You set down your spoon, stood, and went out with the others. A button pulled off your coat. You did not stop.' },
        { t: 'It comes back the way warmth comes back into a cold hand. October. Every sound gone out of the world. You set down your spoon, and stood, and went out with the others. Nobody looked at anybody.' },
      ],
      choices: [
        {
          label: 'Go on remembering', time: 10,
          text: 'The lane. The last fence. The trees. Hundreds of you and not one footfall. You were not afraid. That is the part you had put furthest away.',
          fx: [set('know_walked'), note('you_walked'), st('mind', -6)],
          goto: 'hollow.turned',
        },
        {
          label: 'Take your hand away',
          text: 'You lift your hand and the warmth goes. It will keep. It has kept this long.',
          fx: [st('mind', -4)],
          goto: 'hollow.centre',
        },
      ],
    },
    {
      id: 'hollow.turned',
      title: 'The one who turned',
      text: 'You all stood here, close as a congregation, facing in. Their shoes were at the trees. Yours were still on your feet. Then, from far behind you, woodsmoke. You turned round. Nobody else did.',
      choices: [
        {
          label: 'Stay with it', once: true,
          text: 'You try to see what the others were facing. The memory has the centre in it, and their backs, and there it stops, like a door closed gently in your face.',
          fx: [st('mind', -4), note('hollow_let_go')],
        },
        { label: 'Open your eyes', goto: 'hollow.last' },
      ],
    },
    {
      id: 'hollow.last',
      title: 'The centre',
      text: [
        { if: [flag('hollow_saw_prints')], t: 'You are kneeling in the middle of the clearing with earth on your palm. The shoes face you from every side. Behind you are the gap, and the tracks your boots made that night, and a long way off a fire you laid yourself.' },
        { t: 'You are kneeling in the middle of the clearing with earth on your palm. The shoes face you from every side. Behind you are the gap, and the tracks, and a long way off a fire you laid yourself.' },
      ],
      choices: [
        {
          label: 'Stand in the centre and stop being afraid of it (this ends it)',
          // the secret ending wants a second walk out here: the first visit is for remembering
          if: [v('visits_hollow', '>=', 2)],
          text: 'You stand where you stood before, and this time you do not listen for the way back. The grass lies still. It is very quiet, and you are not afraid of it.',
          fx: [snd('silence'), ending('what_came_back')],
        },
        {
          label: 'Turn round a second time',
          text: [
            { if: [flag('hollow_read_birch')], t: 'You turn, as you turned then: *I looked back.* Nothing stops you. Nothing stopped you the first time either, and that is what you will carry home. The gap in the shoes is still one pair wide.' },
            { t: 'You turn, as you turned then. Nothing stops you. Nothing stopped you the first time either, and that is what you will carry home. The gap in the shoes is still one pair wide.' },
          ],
          fx: [set('turned_twice'), st('mind', 14), tense(-12), note('hollow_turned_twice')],
          goto: 'leave',
        },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'hollow_longer', tab: 'question', title: 'Further each time', text: 'The bearings to the clearing do not change, and the walk is longer on every visit. Is it moving away from the cabin, or am I?' },
  { id: 'hollow_shoes', tab: 'fact', title: 'The shoes', text: 'Hundreds of pairs of shoes ring the clearing, toes pointing in. A village\'s worth. None of them has weathered.' },
  { id: 'hollow_button', tab: 'object', title: 'A horn button', text: 'A coat button lying in the clearing matches mine, thread still in it. None of mine is missing.' },
  { id: 'hollow_prints', tab: 'fact', title: 'One line of tracks', text: 'A single line of footprints leaves the centre of the clearing toward the cabin. They fit my boots. Nothing leads in.' },
  { id: 'hollow_birch', tab: 'fact', title: 'Cut in the birch', text: '"Do not look back." And under it, deeper: "I looked back."' },
  { id: 'hollow_question', tab: 'question', title: 'What the clearing wants me to know', text: 'The bare earth nearly told me something and I had nothing to meet it with. What have I not yet found: a hand, a face, a house, a name?' },
  { id: 'hollow_let_go', tab: 'question', title: 'What they were facing', text: 'I remember their backs and the centre, and nothing of what stood in it. And nothing stopped me leaving. Why was I let go?' },
  { id: 'hollow_turned_twice', tab: 'fact', title: 'I turned round twice', text: 'I know where I was that night, and I walked out of the clearing again with the knowing. The gap in the shoes is still mine.' },
];
