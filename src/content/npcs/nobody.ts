import type { Effect, Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, bond, bondUp, cue, day, fire, firstTalk, flag, give, has, hasTag, hour, later, mark, noflag, not, note,
  npc as npcIs, npcTo, remember, residents, said, set, setv, shelf, since, sleepOn, st, stamp, take, talk, tense,
  time, unset, v, waitUntil, woke, wx,
} from '../../engine/dsl';

// Deliberately unresolved. Nothing here says what the visitor is.
// Var `nobody_visit`: 1 first night, 2 second night, 3 the last visit (set just before each talk; three topics
// open per visit, unasked ones carry over). Var `nobody_shut`: stamped when you press them too hard.
// Flags: nobody_asked (asked at the door), nobody_in, nobody_swept, nobody_cup, nobody_refused,
// nobody_second_refused, nobody_sent_out, nobody_told.

const ASH = flag('ash_line_laid');
const VISIT = (op: '==' | '>=' | '<', n: number) => v('nobody_visit', op, n);
const GIFT = all(bond('nobody', '>=', 8), noflag('nobody_sent_out'), noflag('nobody_second_refused'));
const PRESS_OK = any(bond('nobody', '>=', 10), said('nobody', 'card'));

const DOOR = `Someone in a long dark coat, a pace back from the step, hat in hand. No breath shows in front of their face.`;
const REFUSE: Effect[] = [set('nobody_refused'), st('mind', -2), tense(3), later('nobody.dawn1', 0), later('nobody.return', 25), sleepOn(0.5)];
const AFTER_FIRST: Effect[] = [later('nobody.dawn1', 0), later('nobody.return', 25)];
const NAME_AT_DOOR = `"Call me nobody. It is safest. For you, I mean. A name is a handle, and one ought not to leave handles lying about at this hour."`;

export const npc: NpcDef = {
  id: 'nobody',
  name: 'Nobody',
  short: 'the visitor',
  role: 'A visitor who gives no name',
  desc: `Hard to put an age to: the face could be thirty or sixty. A long dark coat of an old cut, buttoned to the throat, and a hat held in the hand. Very good manners. Pale hands that stay pale by the fire.`,
  traits: ['courteous', 'out of date', 'attentive', 'unreadable'],
  likes: ['salt', 'candle', 'music'],
  jobs: [],

  greet: [
    { if: [VISIT('>=', 3), v('nobody_shut', '>=', 1)], t: `"I was short with you, the last time. It was ill-bred of me." They take the chair nearest the fire. "Your fire has grown."` },
    { if: [VISIT('>=', 3), firstTalk('nobody')], t: `"Inside, at last." They take the chair nearest the fire and spread their pale hands to it. "Your fire has grown. I could see it from the road."` },
    { if: [VISIT('>=', 3)], t: `"Your fire has grown." They say it as people say it of a child, and take the same chair as before.` },
    { if: [firstTalk('nobody'), flag('nobody_swept')], t: `They take the chair nearest the fire and look back once at the doorway, where the line was. "One does not forget a kindness like that."` },
    { if: [firstTalk('nobody')], t: `They take the chair nearest the fire and spread their hands to it. "You are very good. I shall be no trouble."` },
    { if: [VISIT('==', 2)], t: `They go to the same chair as if it had been kept for them. "Only once more, I promise. After this I have a long way round to go."` },
    { t: `They spread their pale hands to the fire and wait for you to speak.` },
  ],

  bye: [
    { label: 'Say good night', if: [VISIT('==', 1)],
      text: `"Good night. Keep it burning." You lie down with your back to the room, meaning only to rest your eyes.`,
      fx: [setv('guest:nobody', 0), later('nobody.dawn1', 0), later('nobody.second', 1), sleepOn()] },
    { label: 'Say good night', if: [VISIT('==', 2)],
      text: `"Good night. Thank you for twice." You lie down, and do not hear the chair move.`,
      fx: [setv('guest:nobody', 0), later('nobody.dawn2', 0), later('nobody.return', 25), sleepOn()] },
    { label: 'Say goodbye',
      text: `"Goodbye. Keep it burning." They bow from the neck. You look at the fire for a breath, and the chair is empty.`,
      fx: [setv('guest:nobody', 0), sleepOn()] },
  ],

  topics: [
    // ---- first night
    { label: 'Ask who they are', id: 'who', if: [VISIT('>=', 1)],
      text: [
        { if: [flag('nobody_asked')], t: `"I told you at the door: nobody. It is not modesty." They turn the hat in their hands. "Names are for being called by. I have been called enough."` },
        { t: NAME_AT_DOOR },
      ],
      fx: [tense(2)] },
    { label: 'Ask what they know about this house', id: 'house', if: [VISIT('>=', 1)],
      text: `"The ninth. The shrine's fire is the first, in the middle. Then one counts the ring from the tower, sunwise: tower, halt, and so round, and this house comes last. They kept the fires in, formerly. It was ill-bred to let one die."`,
      fx: [set('know_hearth_houses'), note('nine_hearths'), note('nobody_ninth')] },
    { label: 'They ask what you remember', id: 'woke', if: [VISIT('>=', 1)], once: true, goto: 'nobody.remember',
      text: `"Forgive the liberty. You woke here, I think, with no name either. What is the first thing you have? Before the fire. Take your time. I have a good deal of it."` },

    // ---- second night
    { label: 'Ask why they came back', id: 'back', if: [VISIT('>=', 2)],
      text: [
        { if: [flag('nobody_swept')], t: `"To sit. One is not asked in very often. You swept your line for me; most would not." They look at your fire tenderly. "Most houses now have the line across the door, or no one behind it."` },
        { t: `"To sit. One is not asked in very often. Most houses now have the line across the door, or no one behind it." They look at your fire tenderly.` },
      ] },
    { label: 'Ask what the Hush was', id: 'hush', if: [VISIT('>=', 2)],
      text: `"Is that what it is called now? We said the Listening. One is quiet when one is being listened to. It is only manners." A small apologetic gesture. "Some overdid it, and stood up."`,
      fx: [set('know_hush'), note('the_hush'), tense(3)] },
    { label: 'Ask if they are one of those who walked', id: 'walked', goto: 'nobody.walked',
      if: [VISIT('>=', 2), noflag('nobody_told'), since('nobody_shut', '>=', 2)],
      text: `"I have walked a great deal." They look at you with polite attention. "Is that what you are asking?"` },

    // ---- the last visit
    { label: 'Ask what will happen to the valley', id: 'valley', if: [VISIT('>=', 3)],
      text: [
        { if: [v('hearths', '>=', 4)], t: `"It will be kept, or it will be listened to. Those are the two." They glance at the window, toward the ring. "There are {w:hearths} fires lit again. Nine is better than eight. I will say that."` },
        { t: `"It will be kept, or it will be listened to. Those are the two. I should not say more, it would be a liberty." A pause. "Nine is better than eight. I will say that."` },
      ],
      fx: [note('nobody_nine')] },
    { label: 'Ask if you will see them again', id: 'again', if: [VISIT('>=', 3)],
      text: `"If you keep a fire, somebody will always come to it. I cannot promise it will be me. I cannot promise it was me before." They smile, with great kindness, and exactly too long.`,
      fx: [st('mind', -2), tense(3)] },
    { label: 'Ask what they want from you', id: 'want', if: [VISIT('>=', 3)],
      text: `"Nothing you would miss. An hour by a fire that someone means. It is rarer than you think." They fold their unwarmed hands. "You mean yours. I can tell from the road."`,
      fx: [st('mind', 3)] },

    // ---- any visit
    { label: 'Offer them something to eat', id: 'food', daily: true,
      text: [
        { if: [VISIT('>=', 3)], t: `"Still offering." They smile and shake their head. "Keep doing that. For the others who come."` },
        { if: [VISIT('==', 2)], t: `"You knew I would not, and offered anyway." They seem touched. "That is the whole of hospitality."` },
        { t: `"You are very good. I dined earlier." They look at what you hold out with real interest, as at a photograph of a house they once lived in, and do not take it.` },
      ],
      fx: [bondUp('nobody', 2)] },
    { label: 'Watch them', id: 'watch',
      text: [
        { if: [VISIT('>=', 3)], t: `Their boots are dry and the soles clean, as if they had come across a floor and not a valley. They see you looking, and politely turn one foot so you can see the other side.` },
        { if: [VISIT('==', 2)], t: `They hold their hands to the fire a long while, and the skin stays the colour of candle wax. They sigh with pleasure all the same.` },
        { if: [wx('snow', 'blizzard')], t: `It is snowing outside, but there is no melt on the coat, not one drop. When you look away and back, they are in the same pose exactly, and smile, as if caught.` },
        { if: [wx('drizzle', 'rain', 'downpour', 'storm')], t: `Rain runs off the eaves outside, but the coat is dry, every thread. When you look away and back, they are in the same pose exactly, and smile, as if caught.` },
        { t: `No breath smokes from them, though yours does by the door. When you look away and back, they are in the same pose exactly, and smile, as if caught.` },
      ],
      fx: [cue('shadow'), st('mind', -2), tense(3)] },
    { label: 'Show them the identity card', id: 'card', if: [has('id_card')],
      text: `They look at the empty square where the photograph was, for a long time. "Somebody did not want to be looked at." They hand it back by the very edge. "Or looked for. It is not the same."`,
      fx: [note('nobody_card'), bondUp('nobody', 1)] },
    { label: 'Play something for them', id: 'play', daily: true, time: 15, if: [VISIT('>=', 2)],
      needs: [any(has('shepherd_flute'), shelf('shepherd_flute'))], hint: 'If you had an instrument.',
      text: [
        { if: [shelf('shepherd_flute')], t: `You take the fluier down from the shelf and manage half a tune. They shut their eyes and mouth words to it, an old verse you never learned. "They have dropped the third verse. It was the true one."` },
        { t: `You manage half a tune on the fluier. They shut their eyes and mouth words to it, an old verse you never learned. "They have dropped the third verse. It was the true one."` },
      ],
      fx: [bondUp('nobody', 3), st('mind', 3), remember('nobody', 'You played for them.')] },
    { label: 'Give them salt for the road', id: 'salt', once: true, if: [VISIT('>=', 3)],
      needs: [has('salt')], hint: 'A little salt.',
      text: `They take it in a cupped palm, astonished. "Nobody has done that since..." They do not finish. They bow much lower than before, and lay three candles on the table in its place.`,
      fx: [take('salt'), give('candle', 3), bondUp('nobody', 3), st('mind', 4), remember('nobody', 'You gave them salt for the road.')] },
    { label: 'Ask them to leave', id: 'leave1', goto: 'end', if: [VISIT('==', 1)],
      text: `"At once. You have been patient." They rise, bow from the neck, and are at the door without seeming to cross the floor. "Good night. Keep it burning." You lie down.`,
      fx: [set('nobody_sent_out'), bondUp('nobody', -3), setv('guest:nobody', 0), ...AFTER_FIRST, sleepOn(),
        remember('nobody', 'You asked them to go, and they went.')] },
    { label: 'Ask them to leave', id: 'leave2', goto: 'end', if: [VISIT('==', 2)],
      text: `"Of course. I have presumed." They rise and bow. You do not see the door open. You lie down.`,
      fx: [set('nobody_sent_out'), bondUp('nobody', -3), setv('guest:nobody', 0), later('nobody.dawn2', 0), later('nobody.return', 25), sleepOn(),
        remember('nobody', 'You asked them to go, and they went.')] },
    { label: 'Ask them to leave', id: 'leave3', goto: 'end', if: [VISIT('>=', 3)],
      text: `"Quite right. It is late, and I am a long way round." They bow from the neck, and the chair is empty.`,
      fx: [setv('guest:nobody', 0), sleepOn()] },
  ],

  scenes: [
    { id: 'nobody.remember',
      text: `The visitor leans in a little. Not hungrily. Carefully, like someone holding a cup out under a slow tap.`,
      choices: [
        { label: 'Tell them the truth: the cold, and the fire already lit',
          text: `"Already lit. Yes." They sit back. "Then somebody meant you to stay. One does not light a fire for a person one expects to lose." They seem relieved.`,
          fx: [bondUp('nobody', 2), st('mind', 3), note('nobody_lit'), remember('nobody', 'You told them what you remember.')] },
        { label: 'Tell them something you are not sure of: trees, and walking',
          text: `"Ah." Very softly. "And which way were you facing?" You do not know. "Think on that. It is the whole of the matter, which way a person is facing." They ask nothing further.`,
          fx: [bondUp('nobody', 2), st('mind', -4), tense(4), note('nobody_facing'), remember('nobody', 'You told them what you remember.')] },
        { label: 'Tell them it is none of their business',
          text: `"Quite right. It was impertinent." They are not offended; if anything, they approve. "Keep what you have. People here are too free with what is theirs."`,
          fx: [st('mind', 1), remember('nobody', 'You kept your memories to yourself.')] },
      ] },

    { id: 'nobody.walked',
      text: `They wait, hat on the knee, as if you might take the question back.`,
      choices: [
        { label: 'Ask them straight', id: 'press', if: [PRESS_OK],
          text: [
            { if: [said('nobody', 'card')], t: `"You have seen the card. Then you know someone was looked for once, and not found." They fold their pale hands. "I do not think I am what you fear. But I would say that either way. Do go on asking."` },
            { t: `"I do not think I am what you fear." They consider it honestly. "But I would say that in either case, would I not? You were right to ask. Do go on asking."` },
          ],
          fx: [set('nobody_told'), note('nobody_what'), st('mind', -2), tense(4), remember('nobody', 'You asked them straight, and they answered.')] },
        { label: 'Ask them straight', id: 'press_no', if: [not(PRESS_OK)],
          text: `"You have no right to that yet." It is said gently, and it is the coldest thing they have said. They look at the fire and not at you. You have offended them.`,
          fx: [bondUp('nobody', -4), stamp('nobody_shut'), remember('nobody', 'You pressed them, and offended them.')] },
        { label: 'Let it go', id: 'let_go',
          text: `"Thank you." They mean it. "Some questions are better kept than answered."`,
          fx: [bondUp('nobody', 1), remember('nobody', 'You let the question go.')] },
      ] },
  ],
};

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ first night
  { id: 'nobody.arrival', trig: 'night', cat: 'human', beats: ['unease', 'curiosity', 'suspense'], w: 6, once: true, visit: 'door',
    when: [day('>=', 15), npcIs('nobody', 'unknown'), fire('>=', 13)],
    text: [
      { if: [ASH, hour(17, 24)], t: `A single knock wakes you. Then a voice through the door, low and very polite: "Good evening. I see you have laid a line. Would you be so kind as to sweep it? I should like to sit by your fire."` },
      { if: [ASH], t: `A single knock wakes you. Then a voice through the door, low and very polite: "Forgive the hour. I see you have laid a line. Would you be so kind as to sweep it? I should like to sit by your fire."` },
      { if: [hour(17, 24)], t: `A single knock wakes you, and only the one. Then a voice through the door, low and very polite: "Good evening. Might I sit by your fire a while? I shall be no trouble."` },
      { t: `A single knock wakes you, and only the one. Then a voice through the door, low and very polite: "Forgive the hour. Might I sit by your fire a while? I shall be no trouble."` },
    ],
    door: DOOR,
    onEnter: [cue('knock'), tense(6)],
    choices: [
      { label: 'Ask who it is', goto: 'nobody.door', text: NAME_AT_DOOR, fx: [set('nobody_asked')] },
      { label: 'Look out of the window', goto: 'nobody.window' },
      { label: 'Open the door', goto: 'nobody.open' },
      { label: 'Keep the door shut',
        text: `"Of course. Forgive me." Nothing more. You lie awake a long time listening for steps going away, and never hear them.`,
        fx: REFUSE },
    ],
    sub: [
      { id: 'nobody.door',
        text: [
          { if: [ASH], t: `"I should not dream of crossing it uninvited," they add, of the ash, which you did not mention. They wait on the step.` },
          { t: `They wait on the step. They will not come nearer, you understand, unless you say so. Behind them the clearing is entirely silent.` },
        ],
        door: DOOR,
        choices: [
          { label: 'Look out of the window', goto: 'nobody.window' },
          { label: 'Open the door', goto: 'nobody.open' },
          { label: 'Keep the door shut',
            text: `"Of course. Forgive me." You lie awake a long time listening for steps going away, and never hear them.`,
            fx: REFUSE },
        ] },
      { id: 'nobody.window',
        text: [
          { if: [wx('snow', 'blizzard')], t: `A figure in a long coat on your step, hat in hand, quite still. Snow is falling all round them. None of it settles on the coat.` },
          { if: [wx('drizzle', 'rain', 'downpour', 'storm')], t: `A figure in a long coat on your step, hat in hand, quite still. Rain is falling all round them. The coat does not darken with it.` },
          { t: `A figure in a long coat on your step, hat in hand, quite still. They are not looking at the window. They are looking at the door, waiting for it.` },
        ],
        door: DOOR,
        choices: [
          { label: 'Ask who it is', if: [noflag('nobody_asked')], goto: 'nobody.door', text: NAME_AT_DOOR, fx: [set('nobody_asked')] },
          { label: 'Open the door', goto: 'nobody.open' },
          { label: 'Keep the door shut',
            text: `You step back from the glass. "Of course," says the voice. "Forgive me." You lie awake a long time listening for steps going away, and never hear them.`,
            fx: REFUSE },
        ] },
      { id: 'nobody.open',
        text: [
          { if: [ASH], t: `You open the door. They stand a full pace back from the ash line and do not look down at it. "Good of you. Now, I wonder."` },
          { t: `You open the door. Cold comes in, and with it a smell of stone and, faintly, of beeswax. "Good of you," they say, and do not move until asked.` },
        ],
        onEnter: [npcTo('nobody', 'meet')],
        choices: [
          { label: 'Ask them in', if: [not(ASH)],
            text: [
              { if: [residents('>=', 1)], t: `They wipe their feet with great care, though they leave no wet on the boards, and greet everyone by the fire one by one, as if they had been introduced.` },
              { t: `They wipe their feet with great care, though they leave no wet on the boards, and thank you twice.` },
            ],
            fx: [set('nobody_in'), setv('nobody_visit', 1), bondUp('nobody', 3), remember('nobody', 'You let them in.'), talk('nobody')] },
          { label: 'Sweep the ash line and ask them in', if: [ASH],
            text: `You break the line with the side of your boot. "So good of you." They step over the place where it was, exactly, as one steps over a sleeping dog.`,
            fx: [unset('ash_line_laid'), set('nobody_swept'), set('nobody_in'), setv('nobody_visit', 1), bondUp('nobody', 6), tense(4),
              remember('nobody', 'You swept the ash for them.'), talk('nobody')] },
          { label: 'Leave the line and talk across it', if: [ASH], goto: 'nobody.step',
            text: `"As you prefer. A householder must judge." They sit down on your step, quite easily, with their back to the dark, and turn their face to the firelight.`,
            fx: [bondUp('nobody', 2)] },
          { label: 'Shut the door',
            text: `"Of course. Forgive me." The door closes on the polite face. You lie awake a long time listening for steps going away, and never hear them.`,
            fx: REFUSE },
        ] },
      { id: 'nobody.step',
        text: `You talk across the ash for an hour. They tell you the order of the nine fires: the shrine's first, in the middle, then the ring counted sunwise from the tower, with this house last. They never once lean over the line.`,
        onEnter: [time(60), set('know_hearth_houses'), note('nine_hearths'), note('nobody_ninth')],
        choices: [
          { label: 'Pass a cup of water over the line', needs: [hasTag('water')], hint: 'If you had water to give.',
            text: `They hold it in both hands a long while and pass it back full. "Thank you. That was most welcome." You shut the door on the polite face and lie down.`,
            fx: [set('nobody_cup'), bondUp('nobody', 2), ...AFTER_FIRST, sleepOn()] },
          { label: 'Say good night',
            text: `"Good night. Keep it burning." You shut the door on the polite face and lie down.`,
            fx: [...AFTER_FIRST, sleepOn()] },
          { label: 'Sit up talking until first light', if: [hour(23, 6)],
            text: `You sit inside the open door and talk until the cold is in your bones. When the sky greys they rise, bow, and walk off past the woodpile. You do not see where.`,
            fx: [waitUntil(6), st('rest', -8), st('warmth', -6), bondUp('nobody', 2), ...AFTER_FIRST] },
        ] },
    ] },

  { id: 'nobody.dawn1', trig: 'dawn', cat: 'quiet', beats: ['curiosity', 'relief'], w: 0, once: true, expire: 2, awake: true,
    text: [
      { if: [flag('nobody_sent_out'), woke()], t: `You wake to the chair pushed in square. You asked them to leave and they left, and that seems to be all there is to it.` },
      { if: [flag('nobody_sent_out')], t: `The chair is pushed in square. You asked them to leave and they left, and that seems to be all there is to it.` },
      { if: [flag('nobody_in'), woke()], t: `You wake to an empty chair by the fire. You did not hear them go.` },
      { if: [flag('nobody_in')], t: `The chair by the fire is empty. You did not see them go.` },
      { if: [flag('nobody_refused'), woke()], t: `You wake. Nothing knocked again. Whoever was at the door is gone, or is very patient.` },
      { if: [flag('nobody_refused')], t: `Nothing knocked again. Whoever was at the door is gone, or is very patient.` },
      { if: [woke()], t: `You wake and think at once of the step outside the door.` },
      { t: `You think of the step outside the door, where they sat.` },
    ],
    choices: [
      { label: 'Feel the seat', if: [flag('nobody_in'), noflag('nobody_sent_out')],
        text: [
          { if: [flag('door_barred')], t: `Cold: not cool, cold, like a stone brought in from the yard. The door is still barred from inside.` },
          { t: `Cold: not cool, cold, like a stone brought in from the yard. The door is shut, the latch down.` },
        ],
        fx: [st('mind', -1), tense(2)] },
      { label: 'Look for tracks', if: [any(flag('nobody_in'), flag('nobody_refused')), wx('snow', 'blizzard', 'frost')],
        text: [
          { if: [wx('snow', 'blizzard')], t: `One set of prints comes to the door through the snow. None go away.` },
          { t: `One set of prints in the frost, coming to the door. None go away.` },
        ],
        fx: [st('mind', -2), tense(3), note('nobody_tracks')] },
      { label: 'Open the door', id: 'coins', if: [flag('nobody_cup')],
        text: `On the step, nine old coins in a row, each a finger's width from the next.`,
        fx: [give('old_coin', 9), st('mind', 2)] },
      { label: 'Open the door', id: 'step', if: [noflag('nobody_in'), noflag('nobody_refused'), noflag('nobody_cup')],
        text: [
          { if: [wx('frost')], t: `The step is dry in the shape of a seated person, with frost all round it.` },
          { if: [wx('snow', 'blizzard')], t: `The step is bare in the shape of a seated person, with snow all round it.` },
          { t: `The step is dry in the shape of a seated person. Everywhere else the boards are dark with damp.` },
        ],
        fx: [tense(2)] },
      { label: 'Get on with the day',
        text: `There is wood to bring in. Some things are only a guest who rose early.`,
        fx: [st('mind', 1)] },
    ] },

  // ------------------------------------------------------------ second night
  { id: 'nobody.second', trig: 'night', cat: 'human', beats: ['curiosity', 'unease'], w: 0, once: true, expire: 6, visit: 'door',
    when: [fire('>=', 13)],
    text: `One knock wakes you. The same low voice through the door: "I hoped I might impose once more. After this I have a long way round to go."`,
    door: `The same long coat, the same hat in the same hand.`,
    onEnter: [cue('knock'), tense(4)],
    choices: [
      { label: 'Let them in again', if: [not(ASH)],
        text: [
          { if: [flag('nobody_swept')], t: `They step over the place where your line once was, though there is nothing there now, and go to the same chair as if it had been kept for them.` },
          { t: `They go to the same chair as if it had been kept for them. Perhaps it had.` },
        ],
        fx: [setv('nobody_visit', 2), bondUp('nobody', 2), talk('nobody')] },
      { label: 'Sweep the ash line and let them in', if: [ASH],
        text: [
          { if: [flag('nobody_swept')], t: `"Twice," they say, as your boot breaks the line. "Nobody has done that twice." They step over the place, exactly.` },
          { t: `You break the line with your boot. "So good of you." They step over the place where it was, exactly.` },
        ],
        fx: [unset('ash_line_laid'), set('nobody_swept'), setv('nobody_visit', 2), bondUp('nobody', 4), talk('nobody')] },
      { label: 'Not tonight',
        text: `"Naturally. I have presumed." No reproach in it at all. That is the part that stays with you as you lie down again.`,
        fx: [set('nobody_second_refused'), st('mind', -2), later('nobody.dawn2', 0), later('nobody.return', 25), sleepOn(0.5)] },
    ] },

  { id: 'nobody.dawn2', trig: 'dawn', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 0, once: true, expire: 2, awake: true,
    text: [
      { if: [flag('nobody_second_refused'), woke()], t: `You wake and look out. On the outside windowsill there is a pinch of grey salt that you did not put there.` },
      { if: [flag('nobody_second_refused')], t: `On the outside windowsill there is a pinch of grey salt that you did not put there.` },
      { if: [GIFT, woke()], t: `You wake. Gone again. On the cold chair: a cake of beeswax, a twist of grey salt, and nine old coins laid in a ring with a gap toward the fireplace.` },
      { if: [GIFT], t: `Gone again. On the cold chair: a cake of beeswax, a twist of grey salt, and nine old coins laid in a ring with a gap toward the fireplace.` },
      { if: [woke()], t: `You wake. Gone again. The chair is pushed in square. Nothing is left on it, and nothing is missing. You count the spoons to be sure, and feel ashamed.` },
      { t: `Gone again. The chair is pushed in square. Nothing is left on it, and nothing is missing. You count the spoons to be sure, and feel ashamed.` },
    ],
    choices: [
      { label: 'Take the salt in', if: [flag('nobody_second_refused')],
        text: `Grey and coarse, and dry though the sill is damp. You bring it in.`,
        fx: [give('salt'), tense(1)] },
      { label: 'Leave it on the sill', if: [flag('nobody_second_refused')],
        text: `You leave it where it is. By the time you look again it is gone.`,
        fx: [tense(2)] },
      { label: 'Take what was left', if: [GIFT],
        text: `The coins are warm, as if from a pocket. The wax smells of a summer a long way back. A guest's gift, correctly chosen: light, salt, and something to pay your way.`,
        fx: [give('beeswax'), give('salt'), give('old_coin', 9), st('mind', 5), tense(-4), note('nobody_gift')] },
      { label: 'Leave the coins where they lie', if: [GIFT],
        text: `You take the wax and the salt and leave the ring of coins on the chair.`,
        fx: [give('beeswax'), give('salt'), tense(3), note('nobody_gift'), mark('coins_chair')] },
      { label: 'Sit in the chair', if: [not(GIFT), noflag('nobody_second_refused')],
        text: `It is only a chair. Cold, then less cold. You wonder what you would have had to do to be thanked, and whether you would want to be.`,
        fx: [st('mind', -1)] },
    ] },

  // ------------------------------------------------------------ much later
  { id: 'nobody.return', trig: 'night', cat: 'human', beats: ['curiosity', 'unease'], w: 0, once: true, expire: 10, visit: 'door',
    when: [fire('>=', 13)],
    text: [
      { if: [ASH], t: `One knock wakes you. The low voice through the door, not a day older: "I was going by, the long way. I see you have laid your line. Quite right."` },
      { t: `One knock wakes you. The low voice through the door, not a day older: "I was going by, the long way. I should not forgive myself if I did not look in."` },
    ],
    door: `The long coat, the hat in the hand. Not a thread of it out of place.`,
    onEnter: [cue('knock'), tense(4)],
    choices: [
      { label: 'Open the door', goto: 'nobody.last_door' },
      { label: 'Keep the door shut',
        text: [
          { if: [flag('nobody_refused')], t: `"Quite right. You were right the first time too," says the voice through the wood, warm as ever. "Good night. Keep it burning." You hear nothing go away.` },
          { t: `"Quite right," says the voice through the wood, warm as ever. "Good night. Keep it burning." You hear nothing go away.` },
        ],
        fx: [tense(4), sleepOn(0.5)] },
    ],
    sub: [
      { id: 'nobody.last_door',
        text: [
          { if: [ASH, flag('nobody_swept')], t: `They stand a pace back from your new line and smile at it. "You swept it for me once. I shall not ask twice. A word at the door will do."` },
          { if: [ASH], t: `They stand a pace back from the line and do not look down at it. "A word at the door will do."` },
          { if: [flag('nobody_refused')], t: `"You kept the door shut on me, the first time." No reproach in it. "I have thought about it since, and you were right. Still, I wanted to see the fire."` },
          { if: [flag('nobody_second_refused')], t: `"You turned me away the second time. I left you salt for it." They look past you at the fire. "It has grown."` },
          { if: [flag('nobody_sent_out')], t: `"You sent me off, the first time, very civilly." They smile. "I have been sent off by worse."` },
          { if: [flag('nobody_swept')], t: `"You swept your line for me, once," they say, hat in hand. "One does not forget a thing like that."` },
          { t: `Not a day older, nor a thread out of place. They look past you at the fire as if at an old friend.` },
        ],
        onEnter: [npcTo('nobody', 'meet')],
        choices: [
          { label: 'Ask them in a last time', if: [not(ASH), VISIT('>=', 1)],
            fx: [setv('nobody_visit', 3), talk('nobody')] },
          { label: 'Ask them in', if: [not(ASH), VISIT('<', 1)],
            fx: [set('nobody_in'), setv('nobody_visit', 3), talk('nobody')] },
          { label: 'Give them salt for the road', needs: [has('salt')], hint: 'A little salt.',
            text: `They take it in a cupped palm, astonished. "Nobody has done that since..." They do not finish. They bow much lower than before, and lay three candles on your step.`,
            fx: [take('salt'), give('candle', 3), bondUp('nobody', 3), st('mind', 5), remember('nobody', 'You gave them salt for the road.'), sleepOn()] },
          { label: 'Say goodbye at the door',
            text: [
              { if: [flag('nobody_refused')], t: `"Only this. You were right to keep it shut, and right to keep it lit. It will be kept, or it will be listened to, and nine is better than eight." Then the path, and no sound of steps.` },
              { t: `"Only this. It will be kept, or it will be listened to, and nine is better than eight. You have kept yours well." They put on their hat. Then the path, and no sound of steps.` },
            ],
            fx: [st('mind', 4), tense(-2), note('nobody_nine'), sleepOn()] },
          { label: 'Shut the door',
            text: `"Good night. Keep it burning," through the wood. You hear nothing go away.`,
            fx: [tense(4), sleepOn(0.5)] },
        ] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'nobody_ninth', tab: 'fact', title: 'Counted sunwise',
    text: `The visitor says the shrine's fire is the first, in the middle. The ring is counted sunwise from the tower, and this cabin comes last: the ninth.` },
  { id: 'nobody_what', tab: 'question', title: 'What sat by my fire?',
    text: `Their hands stayed pale by the fire. I asked if they were one of those who walked. They said they did not think they were what I feared, and that I was right to ask.` },
  { id: 'nobody_tracks', tab: 'question', title: 'Tracks to the door',
    text: `One set of prints came to the door. None left.` },
  { id: 'nobody_lit', tab: 'question', title: 'A fire already lit',
    text: `"One does not light a fire for a person one expects to lose." Then who lit mine, before I woke?` },
  { id: 'nobody_facing', tab: 'question', title: 'Which way was I facing?',
    text: `I half remember trees, and walking. The visitor asked which way I was facing. I do not know.` },
  { id: 'nobody_gift', tab: 'object', title: 'A guest\'s gift',
    text: `Beeswax, salt and nine old coins in a ring, left on a cold chair after the visitor had gone.` },
  { id: 'nobody_nine', tab: 'fact', title: 'Kept, or listened to',
    text: `The visitor says the valley will be kept or it will be listened to, and that nine is better than eight.` },
  { id: 'nobody_card', tab: 'question', title: 'The cut-out photograph',
    text: `The visitor looked a long time at the empty square on the identity card. "Somebody did not want to be looked at. Or looked for."` },
];
