import type { Cond, Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, at, bond, bondUp, firstTalk, flag, give, has, hour, inc, injured, lastTalk, learn, mark, noflag, not,
  note, npc as npcIs, npcTo, phase, remember, residents, roomFor, said, season, set, setv, since, st, stamp, talk,
  talks, tense, time, v, waitUntil, wx,
  keeps,
} from '../../engine/dsl';

// Flags: petra_sent_out (she put you out of the school the day you met), petra_name_given / _refused / _false
// (the roll-call), petra_knows_you (she told you she taught you), petra_told_house, petra_weather_signs (read by
// the forecast), petra_names_asked, petra_names_done, petra_secret (she showed you the last name), petra_on_short_list,
// petra_roll_welcome / petra_roll_silenced (where she reads at the cabin). Vars: petra_names (news of the living
// brought to her), petra_shut (stamp: she will not be pressed for two days), petra_guest (stamp: her night at the cabin).

/** She spent last night at the cabin as a guest: today she wants a ruling. */
const GUEST_MORNING: Cond[] = [npcIs('petra', 'guest'), since('petra_guest', '>=', 1)];
/** The nineteen minutes from eight o'clock when she reads the register. */
const READING: Cond = hour(8, 8.34);
/** Term is over: winter, and she trusts you enough to bring the register. */
const CAN_COME: Cond = all(season('winter', 'thaw'), bond('petra', '>=', 25));

export const npc: NpcDef = {
  id: 'petra',
  name: 'Petra',
  short: 'Petra',
  role: 'Schoolteacher of Tăcuta',
  desc: `A woman in her late fifties, small and very upright, with grey hair pinned flat and chalk in the creases of her hands. She speaks precisely and corrects people out of habit, kindly.`,
  traits: ['exact', 'kind in a strict way', 'watchful', 'unsentimental'],
  likes: ['book', 'tea', 'honey', 'candle', 'seeds'],
  dislikes: ['tuica', 'cigarettes'],
  jobs: ['garden', 'cook', 'forage', 'mend', 'rest'],
  best: 'garden',
  keepsake: 'book_tales',

  keeper: {
    pro: 'her',
    if: [any(npcIs('petra', 'met'), npcIs('petra', 'home')), not(all(npcIs('petra', 'guest'), since('petra_guest', '>=', 1)))],
    ask: `"Keep a fire." She weighs it the way she would weigh a pupil's answer. "It is a sensible task, and nobody else is doing it. Which house?"`,
    agree: `"Very well." She packs the register first, and everything else after it. "I will read the names there, at eight, by the fire. They can hear it from one house as well as another."`,
    line: `Petra sits very upright by the fire with the register open on her knees. The wood is stacked beside it in a square.`,
    greet: [
      { t: `"Good. You came." Petra makes a small mark in the register. "The fire has not gone out once. Sit."` },
    ],
  },

  greet: [
    // the first talk, straight after the meeting in the school
    { if: [firstTalk('petra'), flag('petra_sent_out')], t: `"You came back. Good. That was a lesson, not a sentence." She points at a bench. "Sit. Now: who are you, and where have you come from?"` },
    { if: [firstTalk('petra')], t: `She opens a fresh exercise book, as she would for a new pupil, and writes the date. "Now. Who are you? And where have you come from?"` },
    // a guest at the cabin: the day she came, and the morning after, when she wants a ruling
    { if: GUEST_MORNING, t: `She has made her bed with the corners squared and sits on it with the register on her knees. "Well. I have slept here. Do I stay, or do I go back to my school?"` },
    { if: [npcIs('petra', 'guest')], t: `"Only for one night," she says, and sets her two books on the shelf as if it were a desk she had been given. "Show me where I may sit."` },
    { if: [npcIs('petra', 'companion')], t: `She stops and straightens her coat. "Yes? Quickly, please. I do not like standing about in the open."` },
    // things that have just happened
    { if: [since('petra_shut', '<', 2)], t: `"If this is about the last page again, the answer is no." She goes on marking and does not look up. She is still cross with you.` },
    { if: [READING, at('village', 'cabin')], t: `She does not look up. She lifts one finger, reads the next name, and leaves a small pause after it. You wait until she reaches the end of the page.` },
    { if: [injured()], t: `"You are hurt. Sit down before you fall down, and show me." Thirty years of grazed knees have taught her not to be frightened of blood.` },
    { if: [lastTalk('petra', '>=', 5)], t: `"Ah. Present." She makes a small mark in her book. "I had begun to wonder. Sit down." She is relieved, and does not say so.` },
    // where she is, and the hour
    { if: [npcIs('petra', 'home'), at('cabin'), phase('dawn', 'morning')], t: `"Good morning. I have swept." She has. She has also set your boots in a straight line by the door.` },
    { if: [npcIs('petra', 'home'), at('cabin')], t: `She is at the table writing a lesson for nobody in a round, even hand. She closes the book when you come over. "Yes?"` },
    { if: [at('village'), phase('dusk', 'evening', 'night')], t: `She is marking by lamplight with her coat on. "You should not be walking about after dark," she says. "Sit down, since you are here."` },
    // how she feels about you
    { if: [bond('petra', '<', 0)], t: `"Is it you." She marks something in the register without looking up. You feel you have been put down as late.` },
    { if: [bond('petra', '>=', 30), at('village')], t: `"There you are. I kept the stove in." There is a second cup on the desk already, and she puts you nearest the warmth without making anything of it.` },
    { t: `"Good day. Wipe your feet." She says it exactly as she would to a child of seven, and it is oddly restful.` },
  ],

  bye: [
    { label: 'Give her an answer', if: GUEST_MORNING, goto: 'petra.stay' },
    { label: 'Leave it there', if: [at('village'), phase('dusk', 'evening', 'night')], text: `"Straight home," she says. "And no names on the way."` },
    { label: 'Leave it there' },
  ],

  topics: [
    // ---- layer 1: the school and the register; your name and where you live
    { id: 'school', label: 'Ask why she still keeps school',
      text: [
        { if: [npcIs('petra', 'home')], t: `"I keep it here now. The school is wherever the register is read." She taps the book. "I always said so. I did not expect to have to prove it."` },
        { t: `"Because it is a school day." She straightens a row of empty benches. "If I stop, then it has happened. While I keep the hours, everyone is only absent."` },
      ],
      fx: [bondUp('petra', 2)] },
    { id: 'roll', label: 'Ask about the register',
      text: `"Two hundred and eleven. Every soul in the parish who stood up and went, and one more. I read them at eight, indoors, with the door shut. Names are for inside." She keeps her finger in the place.`,
      fx: [note('petra_roll')] },
    { id: 'name', label: `Tell her you can't remember your name`,
      text: `"Then I will keep a place for it." She rules a short line in her book. "A line can be filled in later. I never rub anything out." She does not seem surprised.`,
      fx: [bondUp('petra', 1), remember('petra', 'You could not tell her your name. She kept a line for it.')] },
    { id: 'where', label: 'Tell her you are living in the cabin up the valley', if: [npcIs('petra', 'met'), not(npcIs('petra', 'guest'))],
      text: `"The forester's house? That is a long walk for a pupil." She writes it down. "Keep the fire in up there. Come down when you need to be told something."`,
      fx: [bondUp('petra', 1)] },

    // ---- small talk: it comes back only when there is something new to say
    { id: 'keeping', label: 'Ask how she is keeping', if: [talks('petra', '>=', 2), any(at('village', 'cabin'), keeps('petra'))],
      text: [
        { if: [keeps('petra')], t: `"Well enough. I read the names at eight, by the fire." She squares the register on her knees. "The fire has a column of its own now. It has not been absent once."` },
        { if: [injured()], t: `"Better than you." She looks you over the way she looked over children who had fallen off walls. "Sit. We can talk about me later."` },
        { if: [flag('simion_condemned')], t: `"The priest has gone, and taken his blanket. Somebody told him a thing he could not bear to hear." She looks at you. "I hope it was not you."` },
        { if: [wx('fog', 'mist')], t: `"I keep the door shut in fog. Things walk about in it that were never taught manners." She has pushed a bench against the door.` },
        { if: [wx('snow', 'blizzard'), flag('petra_weather_signs')], t: `"Snow, as I told you. The smoke lay flat for two days." She is pleased to have been right, and trying not to show it.` },
        { if: [npcIs('petra', 'home'), residents('>=', 3)], t: `"A full house. I keep wanting to take a register." She almost smiles. "I have not. Yet."` },
        { if: [v('petra_names', '>=', 2)], t: `"Busy. I have {v:petra_names} names on the short list now, in blue ink." She shows you the page. She is proud of it.` },
        { if: [season('winter'), at('village')], t: `"Cold. I burn one bench a day. I started with the ones nobody liked to sit on."` },
        { if: [season('thaw')], t: `"The ice is coming off the roof. The children used to race the drips down the windows. I catch myself watching for the winner."` },
        { t: `"Busy. Somebody has to keep the hours." She rules a line. "Nobody else seems to be doing it."` },
      ] },

    // ---- services: a lesson
    { id: 'lesson', label: 'Sit in on her lesson', daily: true, time: 40,
      if: [talks('petra', '>=', 2), at('village', 'cabin'), phase('morning', 'afternoon')],
      text: [
        { if: [at('village')], t: `She gives the lesson to the empty benches and to you: long division, then the rivers of the country in order. You get the third river wrong. She is very pleased.` },
        { t: `She sets you sums on a slate at the table, then the rivers of the country in order. You get the third river wrong. She is pleased to have something to correct.` },
      ],
      fx: [st('mind', 3), tense(-3), bondUp('petra', 1)] },

    // ---- layer 2: the roll-call, the weather, the boots, the Hush, the priest
    { id: 'rollcall', label: 'She asks for your name',
      if: [talks('petra', '>=', 2), any(bond('petra', '>=', 15), said('petra', 'roll')),
        noflag('petra_name_given'), noflag('petra_name_refused'), noflag('petra_name_false')],
      goto: 'petra.rollcall',
      text: `She uncaps her pen. "And yours? For the other list. The short one: those present." The nib waits a finger's width above the page.` },
    { id: 'weather', label: 'Ask how she always knows the weather', if: [talks('petra', '>=', 2)],
      text: `"Smoke lying flat means a change by night. Jays gone quiet: go indoors. Watch which way the cat sits." She shrugs. "I taught this to infants. I can teach it to you."`,
      fx: [set('petra_weather_signs'), note('petra_weather'), bondUp('petra', 1)] },
    { id: 'boots', label: 'Ask about her boots', if: [bond('petra', '>=', 15)], once: true,
      text: `"Pâslari. I made them. Felt, wet, beaten round a last until it gives up and becomes a boot." She shows you the seamless heel. "Every winter the children made their own. Nobody lost a toe."`,
      fx: [learn('felt_boots_make'), bondUp('petra', 2)] },
    { id: 'hush', label: 'Ask what she thinks the Hush was', if: [talks('petra', '>=', 2), said('petra', 'roll')],
      text: `"A bell for the end of playtime. They were called in, and they went like good children, without their coats." Her voice is perfectly level. "The priest says judgement. He always did mark too hard."`,
      fx: [set('know_hush'), note('the_hush')] },
    { id: 'priest', label: 'Ask what she makes of the priest', if: [npcIs('simion', 'known'), talks('petra', '>=', 2)],
      text: [
        { if: [flag('simion_condemned')], t: `"Simion has gone. Somebody told him a truth he already knew." She looks at you over her glasses. "Truths want handling, like anything with an edge."` },
        { if: [npcIs('simion', 'home'), npcIs('petra', 'home')], t: `"He snores, and I correct his Latin. We get on very well." She lowers her voice. "He sleeps better up here. Do not tell him I noticed."` },
        { if: [npcIs('simion', 'home')], t: `"Simion is up at your fire, then. Good. He has buried enough people. Let him sit down for a while."` },
        { t: `"Simion? He buried my husband badly and my mother well. He is a better man than he is a priest, and he knows it, which is why he is tired." Almost a smile. "Do not tell him."` },
      ],
      fx: [bondUp('petra', 1)] },
    { id: 'tooth', label: 'Show her the tin of milk teeth', if: [has('tooth_tin'), said('petra', 'school')],
      text: `She turns the little papers over one by one and says each name under her breath. At the blank one she stops. "I wrote a name on every one." She cannot say whose it is, and it frightens her.`,
      fx: [note('petra_blank_tooth'), tense(3)] },

    // ---- layer 2: her goal, the short list of the living
    { id: 'needs', label: 'Ask if she needs anything', if: [talks('petra', '>=', 2), noflag('petra_names_asked')],
      text: `"The short list. I have three names on it and one is mine. You walk about. Tell me who is alive out there. I should like to read something else aloud."`,
      fx: [set('petra_names_asked'), note('petra_short_list')] },
    { id: 'alive_anca', label: 'Tell her who is at the farm', if: [flag('petra_names_asked'), npcIs('anca', 'known'), npcIs('anca', 'alive')], once: true,
      text: `"Anca? Old Dobra's granddaughter, with the camera?" She writes it in blue, not red. "She photographed the school in the first week of term. Made us all stand still. I was cross. I should like that picture now."`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { id: 'alive_radu', label: 'Tell her who is at the halt', if: [flag('petra_names_asked'), npcIs('radu', 'known'), npcIs('radu', 'alive')], once: true,
      text: `"Radu. Of course Radu. He would not leave a signal unattended for the Second Coming." Blue ink, a firm underline. "He could never spell. He could always count."`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { id: 'alive_costin', label: 'Tell her who is at the sawmill', if: [flag('petra_names_asked'), npcIs('costin', 'known'), npcIs('costin', 'alive')], once: true,
      text: `"Costin." The pen stops. "He took the coins from my desk when he was nine and put them back when he was ten. Write him down, write him down." She does, and blots it carefully.`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { id: 'alive_tudora', label: 'Tell her about Tudora and the boy', if: [flag('petra_names_asked'), npcIs('tudora', 'known'), npcIs('tudora', 'alive')], once: true,
      text: `"Tudora, and Matei with her?" She writes both, and underlines the boy twice. "He is seven. He should be in school." She means it as the best news she has had.`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { id: 'alive_ilinca', label: 'Tell her the district nurse is alive', if: [flag('petra_names_asked'), npcIs('ilinca', 'known'), npcIs('ilinca', 'alive')], once: true,
      text: `"Ilinca." She writes it slowly. "She did the children's teeth and their nits, every autumn, and they hid in the coal shed from her. Blue ink. Underlined."`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { id: 'shortlist', label: 'Listen to her read the short list', if: [v('petra_names', '>=', 3), noflag('petra_names_done')], once: true, time: 20,
      text: `She stands to read it, as for the long one. It takes less than a minute. At the end she waits, as she must have waited for thirty years, for somebody to say "present".`,
      fx: [set('petra_names_done'), st('mind', 8), tense(-6), bondUp('petra', 10), give('honey'), give('candle', 2),
        remember('petra', 'You brought her names of the living, and said "present".')] },

    // ---- layer 3a: the name she reads past. A dodge first; the register page, the photograph or trust opens it
    { id: 'skipped', label: 'Ask why one name in the register is crossed out twice',
      if: [talks('petra', '>=', 2), noflag('petra_knows_you'), since('petra_shut', '>=', 2), said('petra', 'roll'),
        any(flag('saw_register'), has('register_page'), has('your_photograph'))],
      goto: 'petra.skipped',
      text: [
        { if: [any(has('register_page'), has('your_photograph'))], t: `"A clerical matter." Then she sees what you are holding, and stops with her pen in the air.` },
        { t: `"A clerical matter." She turns a page she has not finished reading. She is not telling the truth, and she is not used to lying.` },
      ] },

    // ---- what she told you about yourself
    { id: 'house_no', label: 'Ask her where you lived', if: [flag('petra_knows_you'), bond('petra', '<', 30)],
      text: `"No. Not because I am cruel. Because you would go there today, alone, in that state." She caps her pen. "Ask me when I can trust you to come back from it."` },
    { id: 'house', label: 'Ask her where you lived', if: [flag('petra_knows_you'), bond('petra', '>=', 30), noflag('petra_told_house')], once: true,
      text: `"Below the church, the lane with the walnut. Third gate. Blue shutters, one hanging. A boot scraper shaped like a hedgehog." She takes your wrist. "Go while it is light. Knock first, even so."`,
      fx: [set('petra_told_house'), note('petra_house'), bondUp('petra', 3), st('mind', -3)] },
    { id: 'went_in', label: 'Tell her you went into the house', if: [flag('found_own_house'), flag('petra_knows_you')],
      text: [
        { if: [flag('petra_told_house')], t: `"So you went, and you came back." She lets out a breath she has been keeping since she told you. "Both. Good. That was what I was afraid of, and what I hoped."` },
        { t: `"You found it without me." She is not offended. "Did your hand know the latch? Then you are not a guest there. Do not let anyone tell you otherwise."` },
      ],
      fx: [bondUp('petra', 2)] },

    // ---- layer 3b: the last name on the roll
    { id: 'last_name', label: 'Ask about the last name on the roll', goto: 'petra.last_press',
      if: [bond('petra', '>=', 20), said('petra', 'roll'), noflag('petra_secret'), since('petra_shut', '>=', 2)],
      text: `She turns to the last page and lays her hand flat across it. "An entry in fresher ink. A clerical matter." She does not take her hand away.` },
    { id: 'short_self', label: 'Ask her to put her own name on the short list', if: [flag('petra_secret'), noflag('petra_on_short_list')],
      text: [
        { if: [flag('petra_name_given')], t: `She is silent. Then she takes the blue pen and writes her name again, on the short list, under yours. "There. Entered twice. Let them sort it out."` },
        { if: [flag('petra_name_refused')], t: `She is silent. Then she takes the blue pen and writes her name on the short list, under your dash. "There. Entered twice. Let them sort it out."` },
        { if: [flag('petra_name_false')], t: `She is silent. Then she writes her name on the short list, under the name you gave her, and looks at you. "Entered twice. Both of us, perhaps, under protest."` },
        { t: `She is silent. Then she takes the blue pen and writes her name at the top of the short list. "There. Entered twice. Let them sort it out."` },
      ],
      fx: [bondUp('petra', 10), st('mind', 5), set('petra_on_short_list'), remember('petra', 'You had her write herself among the living.')] },

    // ---- moving in: term is over in winter; a shelf and a quiet half hour at eight
    { id: 'join_no', label: 'Ask her to come and stay at the cabin',
      if: [npcIs('petra', 'met'), not(npcIs('petra', 'guest')), talks('petra', '>=', 2), not(CAN_COME)],
      text: [
        { if: [season('autumn', 'firstsnow')], t: `"Thank you, no. Term is not over." She is not offended. She writes the invitation down with the date, as if it might be needed for the record.` },
        { t: `"Thank you, no. I do not yet know you well enough to share a stove." She writes the invitation down with the date, in case it is needed for the record.` },
      ] },
    { id: 'join', label: 'Ask her to come and stay at the cabin', goto: 'petra.join',
      if: [npcIs('petra', 'met'), not(npcIs('petra', 'guest')), talks('petra', '>=', 2), CAN_COME],
      text: `"And the school?" She looks at the stove, which has eaten the last of the map stands. "The school is wherever I read the register. I have always said so. I suppose I must prove it."` },

    // ---- at the cabin
    { id: 'reading', label: 'Ask her about reading the names in the house', was: 'Ask her about the morning reading', once: true,
      if: [npcIs('petra', 'home'), noflag('petra_roll_silenced'), noflag('petra_roll_welcome')],
      goto: 'petra.reading',
      text: `"It disturbs you. Two hundred and eleven names before breakfast would disturb anybody. I can read it outside, in my coat. I cannot not read it."` },
  ],

  scenes: [
    // ---- the first meeting, in the school (opened from the school in village.ts)
    { id: 'petra.meet', kind: 'village',
      text: [
        { if: [READING], t: `A woman's voice is reading names in the hall, one after another, with a small pause after each. A small grey woman stands by the stove with a big book open. She lifts one finger at you: wait.` },
        { t: `A small grey woman sits very upright at the teacher's desk with a big book open and a ruler under the line. "You are late," she says, without looking up.` },
      ],
      choices: [
        { label: 'Wait by the door until she finishes', if: [READING], time: 20, goto: 'petra.meet_read',
          text: `You wait. She reads to the end without hurrying. At the last name she pauses longer than at the others. Then she closes the book and looks at you properly.`,
          fx: [bondUp('petra', 2)] },
        { label: 'Interrupt her', if: [READING], goto: 'petra.meet_warned',
          text: `You say something. She does not stop. She reads the next name, and the next, as if you had not spoken.` },
        { label: 'Say you are sorry', if: [not(READING)], goto: 'petra.meet_read',
          text: `"Sorry is a start." She looks up properly, and her face changes. "No. I beg your pardon. I took you for somebody else. Shut the door, please."`,
          fx: [bondUp('petra', 1)] },
        { label: 'Say you are not one of her pupils', if: [not(READING)], goto: 'petra.meet_read',
          text: `"No," she says, looking up properly. "No, you are not. I beg your pardon. Shut the door, please. We keep it shut in here."` },
        { label: 'Leave her to it', goto: 'village.school',
          text: `You step back out into the hall. Behind you the pen goes on scratching.` },
      ] },
    { id: 'petra.meet_warned', kind: 'village',
      text: `She does not look up. "Sit down. Nobody speaks while the register is read." Her finger moves to the next name, and she goes on.`,
      choices: [
        { label: 'Sit down and wait', time: 20, goto: 'petra.meet_read',
          text: `You sit on a bench made for a child of eight. She reads to the end and closes the book. "Thank you," she says, as if you had done something difficult.` },
        { label: 'Interrupt her again', goto: 'village.square',
          text: `She closes the book on her finger. "Out. Come back when you can wait nineteen minutes." She holds the door until you are through it, and shuts it behind you.`,
          fx: [npcTo('petra', 'meet'), set('petra_sent_out'), bondUp('petra', -5), remember('petra', 'You talked over the register, and she put you out.')] },
      ] },
    { id: 'petra.meet_read', kind: 'village',
      text: `She turns a slate round to face you. On it, in a round hand: *After the lamp is lit we do not say names out of doors.* "Read that to me," she says. "Aloud."`,
      choices: [
        { label: 'Read it aloud', goto: 'petra.meet_pause',
          text: `You read it. Your voice is steady until the word "names". She nods once. "Good. Somebody taught you properly." She seems to know who.`,
          fx: [bondUp('petra', 2), set('know_custom_names'), note('custom_names')] },
        { label: `Say you can't read`, goto: 'petra.meet_pause',
          text: `"You can. I watched your eyes go along the line." She is not angry. She is interested.` },
        { label: 'Tell her you are not a pupil', goto: 'petra.meet_pause',
          text: `"No. You are not." She lays the slate down. "But you came into my school, so you must forgive me for asking."` },
      ] },
    { id: 'petra.meet_pause', kind: 'village',
      onEnter: [npcTo('petra', 'meet')],
      text: `She looks at you for a long moment, as she would at a page with an error in it somewhere. "I am Petra. I keep the school." She caps her pen. "Sit, then."`,
      choices: [
        { label: 'Sit down',
          text: `You sit on a child's bench. She folds her hands on the desk, ready to be asked things.`,
          fx: [talk('petra')] },
        { label: 'Ask what she was reading',
          text: `"The register. Everyone in the parish who went." She lays her hand flat on the book. "Sit down, and I will tell you."`,
          fx: [bondUp('petra', 1), talk('petra')] },
      ] },

    // ---- the roll-call: your name for the short list
    { id: 'petra.rollcall',
      text: `It is in your mouth. You are almost sure it is. It has a shape, a number of beats. She waits, patient as a clock.`,
      choices: [
        { label: 'Give her your name',
          text: `You say it. It sounds like a word in a language you studied once. She writes it without a flicker, blots it, and says, "Present." Something that was adrift in you touches bottom.`,
          fx: [set('petra_name_given'), st('mind', 6), bondUp('petra', 6), remember('petra', 'You gave your name for the short list.')] },
        { label: 'Refuse',
          text: `"Very sensible, these days." She writes a small neat dash where the name would go. "A dash can be filled in. I do not rub out." The pen is capped.`,
          fx: [set('petra_name_refused'), bondUp('petra', 1), remember('petra', 'You would not give a name. She left a dash.')] },
        { label: 'Give her a different name',
          text: `She writes down what you say, slowly, each letter. Her eyes stay on your face too long. "Present," she says. It does not feel as though you are.`,
          fx: [set('petra_name_false'), st('mind', -3), tense(3), remember('petra', 'You gave a name for the list. She wrote it down.')] },
      ] },

    // ---- the name crossed out twice: proof, press, or let it go
    { id: 'petra.skipped',
      text: `She keeps her pen in the air and waits to see whether you will let it go.`,
      choices: [
        { id: 'show_page', label: 'Show her the page from the register', if: [has('register_page')], goto: 'petra.knows',
          text: `She takes the page and smooths it flat with the side of her hand. "So you tore it out. I wondered who had." She puts it into the book, in its place.` },
        { id: 'show_photo', label: 'Show her the photograph of you on the doorstep', if: [has('your_photograph'), not(has('register_page'))], goto: 'petra.knows',
          text: `She holds it at arm's length, then close. "Squinting. You always squinted." She hands it back carefully, by the edges.` },
        { id: 'press', label: 'Press her', if: [not(has('register_page')), not(has('your_photograph')), bond('petra', '>=', 40)], goto: 'petra.knows',
          text: `She caps the pen. "Very well. You have been patient, and I have been a coward, which I do not allow in other people."` },
        { id: 'press_no', label: 'Press her', if: [not(has('register_page')), not(has('your_photograph')), bond('petra', '<', 40)], goto: 'end',
          text: `"I said it is a clerical matter." She closes the register and puts it in the drawer, and locks the drawer. She will not talk about it for a while.`,
          fx: [bondUp('petra', -4), stamp('petra_shut')] },
        { id: 'let_go', label: 'Let it go',
          text: `You ask about something else. She follows you there with relief, and corrects your grammar on the way.` },
      ] },
    { id: 'petra.knows',
      onEnter: [set('petra_knows_you'), note('petra_letters'), remember('petra', 'She recognised you, and told you so.')],
      text: `"I taught you your letters. You held the pencil like a spoon." She lays her hand on the register. "You were never late in your life until that day. Then I had to write you down with the rest."`,
      choices: [
        { label: 'Ask why the word against your name is struck through',
          text: `"Because I struck it. I saw you on the road afterwards, alive, walking the wrong way." She closes the book. "I do not rub out. I correct."`,
          fx: [st('mind', -4), tense(4)] },
        { label: 'Say nothing',
          text: `She lets you say nothing. After a while she pours you tea and pushes it across the desk, as she did for children who had fallen over.`,
          fx: [bondUp('petra', 2), st('mind', -2)] },
      ] },

    // ---- the last name: press or let it go
    { id: 'petra.last_press',
      text: `Her hand stays flat on the page. She waits for you to let it go.`,
      choices: [
        { id: 'press_last', label: 'Press her', if: [bond('petra', '>=', 50)], goto: 'petra.secret',
          text: `She takes her hand away. "You have earned a straight answer. Very well."` },
        { id: 'press_last_no', label: 'Press her', if: [bond('petra', '<', 50)], goto: 'end',
          text: `"I said it is a clerical matter." She shuts the book with a small hard sound and goes to the window. She will not talk about it for a while.`,
          fx: [bondUp('petra', -4), stamp('petra_shut')] },
        { id: 'let_go_last', label: 'Let it go',
          text: `You ask about something else. She lets you, and her hand stays on the page until you have.` },
      ] },
    { id: 'petra.secret',
      onEnter: [set('petra_secret'), note('petra_last_name')],
      text: `"Two hundred and eleven. Only two hundred and ten walked. The last one is mine. I wrote it in on a Tuesday, while my hand was steady. Somebody tidy should do it, and there will be nobody after."`,
      choices: [
        { label: 'Ask her if she means to go',
          text: `"Mean to? No. But some days I hear the hand bell before I have rung it." She closes the book. "I do not answer. I only like my work finished in advance."`,
          fx: [bondUp('petra', 6), tense(4), remember('petra', 'She showed you her own name on the roll.')] },
        { label: 'Sit with her and say nothing',
          text: `You sit with her. After a while she blots the last line again, though it has been dry for weeks. "Thank you," she says. "That was the correct response."`,
          fx: [bondUp('petra', 6), remember('petra', 'She showed you her own name on the roll.')] },
      ] },

    // ---- moving in: for good at once, or a night first
    { id: 'petra.join',
      text: [
        { if: [not(roomFor())], t: `"You have no bed for me. One night on a bench I can bear, for the experience. Not a winter." She waits to hear what you are asking.` },
        { t: `She has two books under one arm before you have finished asking, and the register under the other. "I shall want a shelf. And a quiet half hour at eight."` },
      ],
      choices: [
        { id: 'for_good', label: 'Promise her both, and ask her to come and live at the cabin', needs: [roomFor()], hint: 'There is no bed for her.', goto: 'end',
          text: `She chalks on the school door in a round hand: CLASS MOVED. Then the place, without the name. She locks nothing. "They know where the key is. They all know."`,
          fx: [npcTo('petra', 'join'), give('manual_herbal'), bondUp('petra', 8), st('mind', 4), remember('petra', 'You gave her a shelf and her half hour.')] },
        { id: 'guest', label: 'Ask her to stay at the cabin tonight', goto: 'end',
          text: `"One night, to inspect the premises." She puts the register under her arm. "I shall walk up ahead of you. Do not dawdle."`,
          fx: [npcTo('petra', 'guest'), stamp('petra_guest'), bondUp('petra', 2), remember('petra', 'She came up to the cabin for a night, to inspect it.')] },
        { id: 'not_now', label: 'Not yet',
          text: `"Then I shall air the books a little longer." She puts them back on the desk in the same order.` },
      ] },
    { id: 'petra.stay',
      text: [
        { if: [not(roomFor())], t: `"You have no bed for me. A night on the bench was instructive. A winter on it would not be." She waits. "Well?"` },
        { t: `She sits with the register on her knees and waits for your ruling, as she once waited on school inspectors.` },
      ],
      choices: [
        { id: 'live', label: 'Ask her to live here', needs: [roomFor()], hint: 'There is no bed for her.',
          text: `"A shelf, then, and the half hour at eight." She puts her two books on your shelf with the spines level. "I shall need chalk."`,
          fx: [npcTo('petra', 'join'), give('manual_herbal'), bondUp('petra', 8), st('mind', 4), remember('petra', 'You gave her a shelf and her half hour.')] },
        { id: 'again', label: 'Ask her to stay one more night',
          text: `"One more. For thoroughness." She unpacks the register again. She is pleased to be asked.`,
          fx: [npcTo('petra', 'guest'), stamp('petra_guest'), bondUp('petra', 1)] },
        { id: 'back', label: 'Tell her to go back to her school', goto: 'end',
          text: `"Quite right. The benches will be wondering." She ties her books with string and goes. She is disappointed, and very polite about it.`,
          // a guest sent home goes today
          fx: [setv('stay:petra', 0), setv('guest:petra', 0), bondUp('petra', -1)] },
      ] },

    // ---- where she reads at the cabin
    { id: 'petra.reading',
      text: `She waits for your ruling, hands folded, as she must once have waited on an inspector.`,
      choices: [
        { label: 'Tell her to read it by the fire, and you will listen',
          text: `"All of it?" For once she is the one caught out. "It takes nineteen minutes." Her chin lifts. "Thank you. They were not people to be read out of doors."`,
          fx: [bondUp('petra', 8), set('petra_roll_welcome'), remember('petra', 'You asked her to read the roll by the fire.')] },
        { label: 'Ask her to read it outside',
          text: `"Naturally." She does, every day at eight, on the step in her coat. You can still hear the rhythm of it through the wall, like somebody counting stairs.`,
          fx: [bondUp('petra', -3), set('petra_roll_silenced')] },
        { label: 'Ask her to stop',
          text: `"No." Quite gently. "Ask me to leave, and I will. But you may not ask me that." She does not raise her voice. She never needed to.`,
          fx: [bondUp('petra', -10), remember('petra', 'You asked her to stop reading the names.')] },
      ] },
  ],

  leaveIf: [bond('petra', '<', -25)],
  leaveText: `Petra's shelf is bare and dusted. On the table, a page in a round hand: your conduct, graded, with remarks. It is fairer than you would like. The register has gone with her.`,
};

export const encounters: Encounter[] = [
  { id: 'petra.morning_roll', trig: 'dawn', cat: 'quiet', beats: ['comfort', 'unease'], w: 3, cd: 12,
    when: [npcIs('petra', 'home'), noflag('petra_roll_silenced'), hour(5, 12)],
    text: [
      { if: [READING, flag('petra_roll_welcome')], t: `Eight o'clock. Petra stands by the fire with the register open and reads. Surnames first. She leaves the same small pause after each, exactly long enough for an answer.` },
      { if: [READING], t: `Eight o'clock. Petra stands by the shut door with the register open and reads, quietly, so as not to be a nuisance. She leaves a small pause after each name.` },
      { if: [hour(5, 8)], t: `Petra is up before you, dressed, with the register on her knees and a finger in the place. She is watching the clock. She will not start a minute early.` },
      { t: `Petra is closing the register as you sit up. She read the names while you slept, quietly, so as not to wake you. She writes the date in the margin.` },
    ],
    choices: [
      { label: 'Listen to the end', if: [READING], time: 20,
        text: [
          { if: [flag('petra_on_short_list')], t: `Nineteen minutes. At the end she turns to the short list and reads that too, her own name last. She waits after it, and you say "present" for her.` },
          { if: [flag('petra_knows_you')], t: `Nineteen minutes. Somewhere in the middle she reads steadily past a gap. You know now roughly where one more name would fall.` },
          { t: `Nineteen minutes. Butcher, midwife, three sets of twins. By the end the room feels crowded and very orderly, like a church on a feast day.` },
        ],
        fx: [st('mind', 3), bondUp('petra', 2)] },
      { label: 'Lie still and wait for eight', if: [hour(5, 8)],
        text: `You lie still and watch her watch the clock. At eight exactly she stands, opens the book and begins. You listen to the end.`,
        fx: [waitUntil(8), time(20), st('mind', 3), bondUp('petra', 2)] },
      { label: 'Go out and see to the wood', if: [READING],
        text: `You split kindling to the rhythm of it without meaning to. Two hundred and eleven sticks would be a good morning's work. You stop counting at forty.`,
        fx: [st('mind', -1)] },
      { label: 'Get up before she starts', if: [hour(5, 8)],
        text: `You get up and dress quietly. She nods to you without losing her place, and goes back to watching the clock.` },
      { label: 'Get up', if: [not(hour(5, 8.34))],
        text: `"Good morning," she says, as she would to a pupil who came in after the bell. You feel distinctly that you have been put down as late.` },
    ] },

  { id: 'petra.chalk', trig: 'cabin', cat: 'quiet', beats: ['comfort'], w: 3, once: true,
    when: [npcIs('petra', 'home')],
    onEnter: [mark('chalk')],
    text: [
      { if: [npcIs('tudora', 'home')], t: `Petra has chalked the alphabet along the stone above the fireplace. Matei sits under it with a slate, tongue out, making a B. "Stomach to the right," she says. "A B faces the future."` },
      { t: `Petra has chalked the alphabet along the stone above the fireplace, for nobody. She stands back with her head on one side. "A room should have something to read in it."` },
    ],
    choices: [
      { label: 'Take the chalk and write a line yourself',
        text: `Your hand makes a round school script you did not know you owned. Petra reads it, corrects one letter, and says nothing about whose handwriting it resembles.`,
        fx: [st('mind', 4), tense(-3), bondUp('petra', 3)] },
      { label: 'Leave it up',
        text: `It stays all winter, smudged by sleeves. On bad nights you read it through, A to Z, and it is always all there.`,
        fx: [st('mind', 3), tense(-3)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'petra_roll', tab: 'fact', title: 'The roll-call',
    text: `The teacher keeps a register of everyone in the parish who walked, and one name more: 211 names. She reads it aloud at eight, indoors, with the door shut.` },
  { id: 'petra_letters', tab: 'question', title: 'She taught me my letters',
    text: `Petra taught me to write. I was never late until that day. She saw me on the road afterwards, alive, and struck out the word against my name. Where was I going?` },
  { id: 'petra_house', tab: 'place', title: 'The lane with the walnut',
    text: `Below the church, third gate, blue shutters with one hanging, a boot scraper shaped like a hedgehog. Petra says it was mine. Go while it is light.` },
  { id: 'petra_weather', tab: 'fact', title: 'Weather signs',
    text: `Smoke lying flat: a change by night. Jays gone quiet: go indoors. Watch which way the cat sits. With Petra's signs I can read the sky one change further ahead.` },
  { id: 'petra_short_list', tab: 'person', title: 'The short list',
    text: `Petra wants the names of the living: whoever I find alive out there. She would like something else to read aloud.` },
  { id: 'petra_last_name', tab: 'fact', title: 'The 211th name',
    text: `Only 210 walked. The last name on the roll is Petra's own, written in ahead of time, on a Tuesday, while her hand was steady.` },
  { id: 'petra_blank_tooth', tab: 'question', title: 'The blank paper in the tin',
    text: `Petra named every milk tooth in the tin from the school drawer, except one. She says she wrote a name on every paper. One is blank. Whose tooth is it?` },
];
