import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  cue, day, fire, flag, give, has, inc, later, noflag, note, npc as npcIs, npcTo, remember, set, snd, st,
  mark, take, talk, tense, unset, v,
} from '../../engine/dsl';

// Deliberately unresolved. Nothing here says what the visitor is.
// Flags: nobody_in (first night), nobody_dawn1, nobody_second (second night), nobody_refused,
// nobody_swept, nobody_late (the last visit). Var: nobody_kind (courtesies shown).

export const npc: NpcDef = {
  id: 'nobody',
  name: 'Nobody',
  short: 'the visitor',
  role: 'A visitor who gives no name',
  desc: `Neither old nor young. A long dark coat of a cut nobody makes now, buttoned to the throat. Very good manners. Pale hands held to the fire that never turn pink.`,
  traits: ['courteous', 'out of date', 'attentive', 'unreadable'],
  likes: ['salt', 'candle', 'music'],
  jobs: [],

  topics: [
    // ---- first night
    { label: 'Ask who they are', once: true,
      text: `"Call me nobody. It is safest. For you, I mean. A name is a handle, and one ought not to leave handles lying about at this hour."`,
      fx: [tense(2)] },

    { label: 'Offer food', once: true,
      text: `"You are very good. I dined earlier." The visitor looks at the bowl with real interest, the way one looks at a photograph of a place once lived in. It goes cold untouched.`,
      fx: [inc('nobody_kind')] },

    { label: 'Offer the chair nearest the fire', once: true,
      text: `"Too kind." The visitor sits forward, hands spread to the flames. You watch for the skin to redden. It stays the colour of candle wax. They sigh with pleasure all the same.`,
      fx: [inc('nobody_kind'), remember('nobody', 'You gave up the warm chair.')] },

    { label: 'Ask where they have come from', once: true,
      text: `"Up the valley. I had a long way round to come, and the roads are not what they were. No post coach these three winters, I am told." There has been no post coach in living memory.`,
      fx: [tense(2)] },

    { label: 'Ask what they know about this house', once: true,
      text: `"The ninth. One counts from the tower, sunwise: tower, dam, and so round. Eight on the ring and this one to hold the middle. They kept the fires in, formerly. It was considered ill-bred to let one die."`,
      fx: [set('know_hearth_houses'), note('nine_hearths'), note('nobody_ninth')] },

    { label: 'They ask what you remember', once: true, goto: 'nobody.remember',
      text: `"Forgive the liberty. You woke here, I think. What is the first thing you have? Before the fire. Take your time. I have a good deal of it."` },

    { label: 'Watch them', once: true,
      text: `No breath smokes, though yours does near the door. The coat is dry though it sleeted at dusk. When you look away and back, they are in the same pose exactly, and smile, as if caught.`,
      fx: [cue('shadow'), st('mind', -3), tense(3)] },

    { label: 'Ask what the Hush was', once: true,
      text: `"Is that what it is called now? We said the Listening. One is quiet when one is being listened to. It is only manners." A small apologetic gesture. "Some overdid it, and stood up."`,
      fx: [tense(3)] },

    { label: 'Ask them to leave', if: [noflag('nobody_late')], once: true,
      text: `"At once. You have been patient." They rise, bow from the neck, and are at the door without quite crossing the floor. "Good night. Keep it burning." The latch drops by itself. Probably the wind.`,
      fx: [inc('nobody_kind', -2), set('nobody_sent_out'), snd('creak'), remember('nobody', 'You asked them to go, and they went.')] },

    // ---- second night
    { label: 'Ask why they came back', if: [flag('nobody_second')], once: true,
      text: `"To sit. One is not asked in very often. Most houses now have the line across the door, or no one behind it." They look at your fire tenderly. "And yours is the last that remembers how."` },

    { label: 'Ask if they are one of those who walked', if: [flag('nobody_second')], once: true,
      text: `"I have walked a great deal." They consider it honestly. "I do not think I am what you fear. But I would say that in either case, would I not? You were right to ask. Do go on asking."`,
      fx: [st('mind', -2), tense(4), note('nobody_what')] },

    { label: 'Play something for them', if: [flag('nobody_second')], needs: [has('shepherd_flute')], hint: 'If you had an instrument.', once: true, time: 15,
      text: `You manage half a tune on the fluier. The visitor shuts their eyes and mouths words to it, old ones, a verse you never learned. "They have dropped the third verse," they say. "A pity. It was the true one."`,
      fx: [inc('nobody_kind', 2), st('mind', 4), remember('nobody', 'You played for them.')] },

    { label: 'Ask what they want from you', if: [flag('nobody_second')], once: true,
      text: `"Nothing you would miss. An hour by a fire that someone means. It is rarer than you think, a fire that is meant." They fold their unwarmed hands. "You mean yours. I can tell from the road."`,
      fx: [st('mind', 3)] },

    // ---- the last visit
    { label: 'Ask what will happen to the valley', if: [flag('nobody_late')], once: true,
      text: `"It will be kept, or it will be listened to. Those are the two. I should not say more, it would be a liberty." A pause. "Nine is better than eight. I will say that."`,
      fx: [note('nobody_nine')] },
    { label: 'Ask if you will see them again', if: [flag('nobody_late')], once: true,
      text: `"If you keep a fire, somebody will always come to it. I cannot promise it will be me. I cannot promise it was me before." They smile, with great kindness, and exactly too long.`,
      fx: [st('mind', -2), tense(3)] },
  ],

  scenes: [
    { id: 'nobody.remember',
      text: `The visitor leans in a little. Not hungrily. Carefully, like someone holding a cup out under a slow tap.`,
      choices: [
        { label: 'Tell them the truth: the cold, and the fire already lit',
          text: `"Already lit. Yes." They sit back. "Then somebody meant you to stay. One does not light a fire for a person one expects to lose." They seem, for a moment, relieved.`,
          fx: [inc('nobody_kind'), st('mind', 3), note('nobody_lit'), remember('nobody', 'You told them what you remember.')] },
        { label: 'Tell them something you are not sure of: trees, and walking',
          text: `"Ah." Very softly. "And which way were you facing?" You do not know. "Think on that. It is the whole of the matter, which way a person is facing." They ask nothing further.`,
          fx: [inc('nobody_kind'), st('mind', -4), tense(4), note('nobody_facing'), remember('nobody', 'You told them what you remember.')] },
        { label: 'Tell them it is none of their business',
          text: `"Quite right. It was impertinent." They are not offended. They are, if anything, approving. "Keep what you have. People here are too free with what is theirs."`,
          fx: [st('mind', 1)] },
      ] },
  ],
};

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ first night
  { id: 'nobody.arrival', trig: 'night', cat: 'human', beats: ['unease', 'curiosity', 'suspense'], w: 6, once: true,
    when: [day('>=', 15), npcIs('nobody', 'unknown')],
    text: [
      { if: [flag('ash_line_laid')], t: `One knock. Someone in a long coat stands a full pace back from your doorstep, looking down at the ash line. "Good evening. I wonder if you would be so kind as to sweep that. I should like to sit by your fire."` },
      { t: `One knock, and only one. Someone in a long dark coat stands on the step with their hat in their hand. "Good evening. Might I sit by your fire a while? I shall be no trouble."` },
    ],
    onEnter: [snd('knock3'), cue('figure'), tense(6)],
    choices: [
      { label: 'Ask their name',
        text: `"Call me nobody. It is safest." They wait, hat in hand. Sleet falls on the step all round them. You cannot see that any of it lands on the coat.`,
        goto: 'nobody.door' },
      { label: 'Let them in', if: [noflag('ash_line_laid')],
        text: `They wipe their feet with great care, though they leave no wet on the boards, and thank you twice. The fire leans toward them a little as they pass. A breeze from the door.`,
        fx: [npcTo('nobody', 'meet'), set('nobody_in'), inc('nobody_kind'), remember('nobody', 'You let them in.'), talk('nobody')] },
      { label: 'Sweep the ash line and let them in', if: [flag('ash_line_laid')],
        text: `You break the line with the side of your boot. "So good of you." They step over the place where it was, exactly, as one steps over a sleeping dog.`,
        fx: [unset('ash_line_laid'), set('nobody_swept'), npcTo('nobody', 'meet'), set('nobody_in'), inc('nobody_kind', 2),
          tense(4), remember('nobody', 'You swept the ash for them.'), talk('nobody')] },
      { label: 'Leave the line and speak through the doorway', if: [flag('ash_line_laid')],
        goto: 'nobody.step',
        text: `"As you prefer. A householder must judge." They sit down on your step, quite easily, with their back to the dark, and turn their face to the strip of firelight.` },
      { label: 'Refuse',
        text: `"Of course. Forgive the hour." They put their hat on, bow, and walk into the sleet without hurrying. In the morning there is one set of prints coming to the door. None leave.`,
        fx: [set('nobody_refused'), npcTo('nobody', 'leave'), st('mind', -3), tense(4)] },
    ],
    sub: [
      { id: 'nobody.door',
        text: [
          { if: [flag('ash_line_laid')], t: `They have not moved nearer. The toe of one boot rests a hand's width from the ash. "I should not dream of it uninvited," they say, of nothing you asked.` },
          { t: `They have not moved nearer. They will not, you understand, unless you say so. Behind them the clearing is entirely silent.` },
        ],
        choices: [
          { label: 'Let them in', if: [noflag('ash_line_laid')],
            text: `"You are very good." They pass you with a smell of cold stone and, faintly, of beeswax. The fire leans a little their way.`,
            fx: [npcTo('nobody', 'meet'), set('nobody_in'), inc('nobody_kind'), remember('nobody', 'You let them in.'), talk('nobody')] },
          { label: 'Sweep the ash line and let them in', if: [flag('ash_line_laid')],
            text: `Your boot breaks the grey line. "So good of you." They step over the place where it was, exactly, as one steps over a sleeping dog.`,
            fx: [unset('ash_line_laid'), set('nobody_swept'), npcTo('nobody', 'meet'), set('nobody_in'), inc('nobody_kind', 2),
              tense(4), remember('nobody', 'You swept the ash for them.'), talk('nobody')] },
          { label: 'Leave the line and talk across it', if: [flag('ash_line_laid')], goto: 'nobody.step',
            text: `"As you prefer." They sit on your step with their back to the dark, face turned to the strip of firelight.` },
          { label: 'Refuse',
            text: `"Of course. Forgive the hour." A bow, and they go. In the morning there is one set of prints coming to the door. None leave.`,
            fx: [set('nobody_refused'), npcTo('nobody', 'leave'), st('mind', -3), tense(4)] },
        ] },
      { id: 'nobody.step',
        text: `You talk across the ash for an hour. The weather, formerly. The order of the nine houses, sunwise from the tower. They never once lean over the line.`,
        onEnter: [set('know_hearth_houses'), note('nine_hearths'), note('nobody_ninth'), npcTo('nobody', 'meet')],
        choices: [
          { label: 'Pass a cup of something hot over the line',
            text: `They hold it in both hands until it stops steaming and pass it back full. "Thank you. That was most welcome." At first light the step is empty. On it, nine old coins in a row.`,
            fx: [inc('nobody_kind'), give('old_coin', 9), st('rest', -8), st('mind', 2), later('nobody.return', 25)] },
          { label: 'Say good night and bar the door',
            text: `"Good night. Keep it burning." You lie awake. Nobody tries the latch. At first light the step is empty and dry, in the shape of a seated person, with frost all round it.`,
            fx: [st('rest', -6), tense(3), later('nobody.return', 25)] },
        ] },
    ] },

  { id: 'nobody.dawn1', trig: 'dawn', cat: 'quiet', beats: ['curiosity', 'relief'], w: 10, once: true,
    when: [flag('nobody_in'), noflag('nobody_dawn1')],
    text: [
      { if: [flag('nobody_sent_out')], t: `The chair is pushed in square. No prints go from the door. You asked them to leave and they left, and that seems to be all there is to it.` },
      { t: `The chair by the fire is empty and the door is barred from inside, as you left it. The seat is cold. Not cool: cold, like a stone brought in from the yard.` },
    ],
    onEnter: [set('nobody_dawn1'), later('nobody.return', 26)],
    choices: [
      { label: 'Look for tracks',
        text: `One set comes to the door through last night's sleet. None go away. The fire, which you did not feed, has burned all night and is still good.`,
        fx: [st('mind', -2), tense(3), note('nobody_tracks')] },
      { label: 'Put the chair back and get on with the day',
        text: `There is wood to bring in. Some things are just a guest who rose early. You almost have yourself believing it by noon.`,
        fx: [st('mind', 1)] },
    ] },

  // ------------------------------------------------------------ second night
  { id: 'nobody.second', trig: 'night', cat: 'human', beats: ['curiosity', 'unease'], w: 10, once: true,
    when: [flag('nobody_dawn1'), noflag('nobody_sent_out'), noflag('nobody_second'), npcIs('nobody', 'met')],
    text: `One knock. The same coat, the same hat in the same hand. "I hoped I might impose once more. Only tonight. After that I have a long way round to go."`,
    onEnter: [snd('knock3'), tense(4)],
    choices: [
      { label: 'Let them in again',
        text: `They go to the same chair as if it had been kept for them. Perhaps it had. You notice you did not sit in it all day.`,
        fx: [set('nobody_second'), inc('nobody_kind'), talk('nobody')] },
      { label: 'Not tonight',
        text: `"Naturally. I have presumed." No reproach in it at all. That is the part that stays with you. By morning there is a pinch of salt on the outside windowsill that you did not put there.`,
        fx: [set('nobody_second_refused'), later('nobody.return', 25), st('mind', -2)] },
    ] },

  { id: 'nobody.dawn2', trig: 'dawn', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 10, once: true,
    when: [flag('nobody_second'), noflag('nobody_dawn2')],
    text: [
      { if: [v('nobody_kind', '>=', 3)], t: `Gone again, the door still barred. On the cold chair: a cake of beeswax, a twist of grey salt, and nine old coins laid in a ring with a gap toward the fireplace.` },
      { t: `Gone again, the door still barred. The chair is pushed in square. Nothing is left on it. Nothing is missing either. You count the spoons to be sure, and feel ashamed.` },
    ],
    onEnter: [set('nobody_dawn2'), later('nobody.return', 25)],
    choices: [
      { label: 'Take what was left', if: [v('nobody_kind', '>=', 3)],
        text: `The coins are warm, as if from a pocket. The wax smells of a summer a long way back. It is a guest's gift, correctly chosen: light, salt, and something to pay your way.`,
        fx: [give('beeswax'), give('salt'), give('old_coin', 9), st('mind', 5), tense(-4), note('nobody_gift')] },
      { label: 'Leave the coins where they lie', if: [v('nobody_kind', '>=', 3)],
        text: `You take the wax and the salt and leave the ring of coins on the chair. Next morning the gap in the ring has turned to face the door.`,
        fx: [give('beeswax'), give('salt'), tense(3), note('nobody_gift'), mark('coins_chair')] },
      { label: 'Sit in the chair', if: [v('nobody_kind', '<', 3)],
        text: `It is only a chair. Cold, then less cold. You wonder what you would have had to do to be thanked, and whether you would want to be.`,
        fx: [st('mind', -1)] },
    ] },

  // ------------------------------------------------------------ much later
  { id: 'nobody.return', trig: 'manual', cat: 'human', beats: ['curiosity', 'unease'], w: 0, once: true,
    when: [npcIs('nobody', 'known'), noflag('nobody_late')],
    text: [
      { if: [flag('ash_line_laid')], t: `One knock. The long coat, a pace back from the ash line, hat in hand. "I was going by, the long way. I shall not ask you to sweep it twice. A word at the door will do."` },
      { t: `One knock. The long coat, the hat in the hand. Not a day older, nor a thread wetter. "I was going by, the long way. I should not forgive myself if I did not look in."` },
    ],
    onEnter: [snd('knock3'), cue('figure'), set('nobody_late')],
    choices: [
      { label: 'Let them sit a last time', if: [noflag('ash_line_laid')],
        text: `"Your fire has grown." They say it as one says it of a child. They take the same chair and spread the same pale hands.`,
        fx: [inc('nobody_kind'), talk('nobody')] },
      { label: 'Speak at the door',
        text: `"Only this. You have kept it well. Whoever lit it for you would be content." They put on their hat. "I do not say who. I may not know." Then the path, and no sound of steps.`,
        fx: [st('mind', 4), tense(-2), note('nobody_nine')] },
      { label: 'Give them salt for the road', needs: [has('salt')], hint: 'A little salt.',
        text: `They take it in a cupped palm, astonished. "Nobody has done that since..." They do not finish. They bow much lower than before. In the morning three candles lie on the step.`,
        fx: [take('salt'), inc('nobody_kind', 2), st('mind', 5), remember('nobody', 'You gave them salt for the road.'), give('candle', 3)] },
      { label: 'Keep the door shut',
        text: `"Quite right," says the voice through the wood, warm as ever. "Good night. Keep it burning." You hear nothing go away.`,
        fx: [tense(4)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'nobody_ninth', tab: 'fact', title: 'Counted sunwise',
    text: `The visitor says the fire-houses are counted sunwise from the tower: eight on the ring, and this cabin, the ninth, to hold the middle.` },
  { id: 'nobody_what', tab: 'question', title: 'What sat by my fire?',
    text: `They never ate. Their hands never reddened. I asked if they were one of those who walked, and they said I was right to ask.` },
  { id: 'nobody_tracks', tab: 'question', title: 'Tracks to the door',
    text: `One set of prints came to the door. None left. The door was barred from the inside all night.` },
  { id: 'nobody_lit', tab: 'question', title: 'A fire already lit',
    text: `"One does not light a fire for a person one expects to lose." Then who lit mine, before I woke?` },
  { id: 'nobody_facing', tab: 'question', title: 'Which way was I facing?',
    text: `I half remember trees, and walking. The visitor asked which way I was facing. I do not know.` },
  { id: 'nobody_gift', tab: 'object', title: 'A guest\'s gift',
    text: `Beeswax, salt and nine old coins in a ring, left on a cold chair behind a barred door.` },
  { id: 'nobody_nine', tab: 'fact', title: 'Kept, or listened to',
    text: `The visitor says the valley will be kept or it will be listened to, and that nine is better than eight.` },
];
