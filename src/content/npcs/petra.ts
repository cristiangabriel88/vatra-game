import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, at, bond, bondUp, flag, give, inc, learn, noflag, note, npc as npcIs, npcTo, remember,
  mark, season, set, snd, st, tense, v,
} from '../../engine/dsl';

// Flags: petra_name_given / _refused / _false (the roll-call), petra_knows_you, petra_told_house,
// petra_weather_signs, petra_names_asked, petra_names_done, petra_secret, petra_roll_silenced.
// Var: petra_names (0..3), news of the living brought to her.

export const npc: NpcDef = {
  id: 'petra',
  name: 'Petra',
  short: 'Petra',
  role: 'Schoolteacher of Tăcuta',
  desc: `Fifties, upright, chalk in the creases of her hands. She keeps school for nobody, on time, and reads two hundred and eleven names aloud every morning with the door shut.`,
  traits: ['exact', 'kind in a strict way', 'watchful', 'unsentimental'],
  likes: ['book', 'tea', 'honey', 'candle', 'seeds'],
  dislikes: ['tuica', 'cigarettes'],
  jobs: ['garden', 'cook', 'forage', 'mend', 'rest'],
  best: 'garden',
  keepsake: 'book_tales',

  topics: [
    // ---- how she feels about you
    { label: 'Good morning, Doamna Petra', if: [bond('petra', '<', 0)],
      text: `"Is that what it is." She marks something in the register without looking up. You feel distinctly that you have been put down as late.` },
    { label: 'Good morning, Doamna Petra', if: [bond('petra', '>=', 0), bond('petra', '<', 30)],
      text: `"Good morning. Wipe your feet." She says it to you exactly as she would to a child of seven, and it is oddly restful.` },
    { label: 'Good morning, Doamna Petra', if: [bond('petra', '>=', 30)],
      text: `"There you are. I kept the stove in." There is a second cup already on the desk, and she has put you nearest the warmth without making anything of it.`,
      fx: [st('mind', 2), st('warmth', 3)] },

    // ---- the school
    { label: 'Ask why she still keeps school', once: true,
      text: `"Because it is a school day." She straightens a row of empty benches. "If I stop, then it has happened. While I ring the hand bell at eight, it is only that everyone is absent."`,
      fx: [bondUp('petra', 2)] },

    { label: 'Ask about the register', once: true,
      text: `"Two hundred and eleven. Every soul in the parish who stood up and went. I read them at eight, indoors, door shut. Names are for inside." She closes the book on her finger to keep the place.`,
      fx: [note('petra_roll'), set('petra_roll_known')] },

    { label: 'She asks for your name', if: [flag('petra_roll_known'), noflag('petra_name_given'), noflag('petra_name_refused'), noflag('petra_name_false')],
      goto: 'petra.rollcall',
      text: `She uncaps her pen. "And yours? For the other list. The short one. Those present." The door is shut. The nib waits a finger's width above the page.` },

    { label: 'She is looking at you', if: [flag('saw_register'), noflag('petra_knows_you')], once: true,
      text: [
        { if: [flag('petra_name_false')], t: `She looks at you for a long time. "That was not the name you gave me. I let it stand. I taught you your letters. You held the pencil like a spoon." She will say no more.` },
        { t: `She looks at you for a long time, the way one looks at a mended plate. "I taught you your letters. You held the pencil like a spoon." Then she shuts her mouth on the rest.` },
      ],
      fx: [set('petra_knows_you'), st('mind', -4), tense(5), note('petra_letters'), remember('petra', 'She recognised you, and told you so.')] },

    { label: 'Ask her where you lived', if: [flag('petra_knows_you'), bond('petra', '<', 30)],
      text: `"No. Not because I am cruel. Because you would go there today, alone, in that state." She caps her pen. "Ask me when I can trust you to come back from it."` },
    { label: 'Ask her where you lived', if: [flag('petra_knows_you'), bond('petra', '>=', 30), noflag('petra_told_house')], once: true,
      text: `"Below the church, the lane with the walnut. Third gate. Blue shutters, one hanging. There is a boot scraper shaped like a hedgehog." She takes your wrist. "Go by daylight. Knock first, even so."`,
      fx: [set('petra_told_house'), note('petra_house'), bondUp('petra', 3), st('mind', -3)] },

    // ---- teaching
    { label: 'Ask how she always knows the weather', once: true,
      text: `"Smoke lying flat means rain by night. A ring round the moon, count the stars inside it: that many days to snow. And when the jays go quiet at noon, you go indoors. I taught this to infants."`,
      fx: [set('petra_weather_signs'), note('petra_weather'), bondUp('petra', 1)] },

    { label: 'Ask about her boots', if: [bond('petra', '>=', 15)], once: true,
      text: `"Pâslari. I made them. Felt, wet, beaten round a last until it gives up and becomes a boot." She shows you the seamless heel. "Thirty winters I had the children make their own. Nobody lost a toe."`,
      fx: [learn('felt_boots_make'), bondUp('petra', 2)] },

    { label: 'Ask what she thinks the Hush was', once: true,
      text: `"A bell for the end of playtime. They were called in, and they went, like good children, without their coats." Her voice is perfectly level. "The priest says judgement. He always did mark too hard."`,
      fx: [set('know_hush'), note('the_hush')] },

    { label: 'Ask what she makes of the priest', if: [npcIs('simion', 'known')], once: true,
      text: `"Simion? He buried my husband badly and my mother well. He is a better man than he is a priest, and he knows it, which is why he is tired." Almost a smile. "Do not tell him."`,
      fx: [bondUp('petra', 1)] },

    // ---- her goal: names of the living
    { label: 'Ask if she needs anything', if: [noflag('petra_names_asked')], once: true,
      text: `"The short list. I have three names on it and one is mine. You walk about. Tell me who is alive out there, at the farm, the halt, the mill. I should like to read something else aloud."`,
      fx: [set('petra_names_asked'), note('petra_short_list')] },
    { label: 'Tell her who is at the farm', if: [flag('petra_names_asked'), npcIs('anca', 'known'), npcIs('anca', 'alive')], once: true,
      text: `"Anca Dobre's girl? With the camera?" She writes it in blue, not red. "She photographed the school in June. Made us all stand still. I was cross. I should like that picture now."`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { label: 'Tell her who is at the halt', if: [flag('petra_names_asked'), npcIs('radu', 'known'), npcIs('radu', 'alive')], once: true,
      text: `"Radu. Of course Radu. He would not leave a signal unattended for the Second Coming." Blue ink, a firm underline. "He could never spell. He could always count."`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { label: 'Tell her who is at the sawmill', if: [flag('petra_names_asked'), npcIs('costin', 'known'), npcIs('costin', 'alive')], once: true,
      text: `"Costin." The pen stops. "He took the coins from my desk when he was nine and put them back when he was ten. Write him down, write him down." She does, and blots it carefully.`,
      fx: [inc('petra_names'), bondUp('petra', 5)] },
    { label: 'Listen to her read the short list', if: [v('petra_names', '>=', 3), noflag('petra_names_done')], once: true, time: 20,
      text: `She stands to read it, as for the long one. It takes less than a minute. At the end she waits, as she must have waited for thirty years, for somebody to say "present".`,
      fx: [set('petra_names_done'), st('mind', 8), tense(-6), bondUp('petra', 10), give('honey'), give('candle', 2),
        remember('petra', 'You brought her names of the living, and said "present".')] },

    // ---- joining
    { label: 'Ask her to winter at the cabin', if: [npcIs('petra', 'met'), season('winter', 'thaw'), bond('petra', '>=', 25)],
      goto: 'petra.join',
      text: `"And the school?" She looks at the stove, which has eaten the last of the map stands. "The school is wherever I read the register. I have always said so. I suppose I must prove it."` },
    { label: 'Ask her to winter at the cabin', if: [npcIs('petra', 'met'), noflag('petra_declined'), any(season('autumn', 'firstsnow'), bond('petra', '<', 25))], once: true,
      text: `"Thank you, no. Term is not over." She is not offended. She writes the invitation down, with the date, as if it might be needed for the record.`,
      fx: [set('petra_declined')] },

    // ---- at the cabin
    { label: 'Ask her about the morning reading', if: [npcIs('petra', 'home'), noflag('petra_roll_silenced')], once: true,
      goto: 'petra.reading',
      text: `"It disturbs you. Two hundred and eleven names before breakfast would disturb anybody. I can read it in the woodshed. I cannot not read it."` },

    // ---- the secret
    { label: 'Ask about the last name on the roll', if: [bond('petra', '>=', 50)], once: true,
      goto: 'petra.secret',
      text: `She turns to the last page and lays the book flat. The final entry is in fresher ink than the rest. There is no red word against it yet.` },
  ],

  scenes: [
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
          text: `She writes down what you say, slowly, each letter. Her eyes stay on your face a moment too long. "Present," she says. It does not feel as though you are.`,
          fx: [set('petra_name_false'), st('mind', -3), tense(3), remember('petra', 'You gave a name for the list. She wrote it down.')] },
      ] },

    { id: 'petra.join',
      text: `She has two books under her arm before you have finished asking, and the register under the other. "I shall want a shelf. And a quiet half hour at eight."`,
      choices: [
        { label: 'Promise her both',
          text: `She chalks on the school door, in a round hand: CLASS MOVED. Then the place, without the name. She locks nothing. "They know where the key is. They all know."`,
          fx: [npcTo('petra', 'join'), give('manual_herbal'), bondUp('petra', 8), st('mind', 4), remember('petra', 'You gave her a shelf and her half hour.')] },
        { label: 'Not yet',
          text: `"Then I shall air the books a little longer." She puts them back on the desk in the same order.` },
      ] },

    { id: 'petra.reading',
      text: `She waits for your ruling, hands folded, as she must once have waited on an inspector.`,
      choices: [
        { label: 'Tell her to read it by the fire, and you will listen',
          text: `"All of it?" For once she is the one caught out. "It takes nineteen minutes." Her chin lifts. "Thank you. They were not woodshed people."`,
          fx: [bondUp('petra', 8), set('petra_roll_welcome'), remember('petra', 'You asked her to read the roll by the fire.')] },
        { label: 'Ask her to read it in the woodshed',
          text: `"Naturally." She does, every morning, in her coat. You can still hear the rhythm of it through the wall, like somebody counting stairs.`,
          fx: [bondUp('petra', -3), set('petra_roll_silenced')] },
        { label: 'Ask her to stop',
          text: `"No." Quite gently. "Ask me to leave, and I will. But you may not ask me that." She does not raise her voice. She never needed to.`,
          fx: [bondUp('petra', -10), remember('petra', 'You asked her to stop reading the names.')] },
      ] },

    { id: 'petra.secret',
      text: `"Two hundred and eleven. Only two hundred and ten walked. The last one is mine. I wrote it in on a Tuesday, while my hand was steady. Somebody tidy should do it, and there will be nobody after."`,
      onEnter: [set('petra_secret'), note('petra_last_name')],
      choices: [
        { label: 'Ask if she means to go',
          text: `"Mean to? No. But I hear the hand bell some mornings before I have rung it." She closes the book. "I do not answer. I only like my work to be finished in advance."`,
          fx: [bondUp('petra', 6), tense(4), remember('petra', 'She showed you her own name on the roll.')] },
        { label: 'Ask her to move it to the short list',
          text: `She is silent. Then she takes the blue pen and writes her name again, on the other page, under yours or your dash. "There. Entered twice. Let them sort it out."`,
          fx: [bondUp('petra', 10), st('mind', 5), set('petra_on_short_list'), remember('petra', 'You had her write herself among the living.')] },
      ] },
  ],

  leaveIf: [bond('petra', '<', -25)],
  leaveText: `Petra's shelf is bare and dusted. On the table, a page in a round hand: your conduct, graded, with remarks. It is fairer than you would like. The register has gone with her.`,
};

export const encounters: Encounter[] = [
  { id: 'petra.morning_roll', trig: 'dawn', cat: 'quiet', beats: ['comfort', 'unease'], w: 3, cd: 12,
    when: [npcIs('petra', 'home'), noflag('petra_roll_silenced')],
    text: `Eight o'clock. Petra stands by the shut door with the register open and reads. Surnames first. She leaves the same small pause after each one, exactly long enough for an answer.`,
    choices: [
      { label: 'Listen to the end', time: 20,
        text: [
          { if: [flag('petra_knows_you')], t: `Nineteen minutes. Somewhere in the middle she reads steadily past a gap you could not have heard a month ago. You know now roughly where one more name would fall.` },
          { t: `Nineteen minutes. Butcher, midwife, three sets of twins. By the end the room feels crowded and very orderly, like a church on a feast day.` },
        ],
        fx: [st('mind', 3), bondUp('petra', 2)] },
      { label: 'Go out and see to the wood',
        text: `You split kindling to the rhythm of it without meaning to. Two hundred and eleven sticks would be a good morning's work. You stop counting at forty.`,
        fx: [st('mind', -1)] },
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
        text: `Your hand makes a round school script you did not know you owned. Petra reads it, and corrects one letter, and says nothing about whose handwriting it resembles.`,
        fx: [st('mind', 4), tense(-3), bondUp('petra', 3)] },
      { label: 'Leave it up',
        text: `It stays all winter, smudged by sleeves. On bad nights you read it through, A to Z, and it is always all there.`,
        fx: [st('mind', 3), tense(-3)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'petra_roll', tab: 'fact', title: 'The roll-call',
    text: `The teacher keeps a register of everyone in the parish who walked: 211 names. She reads it aloud at eight, indoors, with the door shut.` },
  { id: 'petra_letters', tab: 'question', title: 'She taught me my letters',
    text: `Petra says she taught me to write. She will not say more yet.` },
  { id: 'petra_house', tab: 'place', title: 'The lane with the walnut',
    text: `Below the church, third gate, blue shutters with one hanging, a boot scraper shaped like a hedgehog. Petra says it was mine. Go by daylight.` },
  { id: 'petra_weather', tab: 'fact', title: 'Weather signs',
    text: `Smoke lying flat: rain by night. Stars inside the moon's ring: days until snow. Jays quiet at noon: go indoors.` },
  { id: 'petra_short_list', tab: 'person', title: 'The short list',
    text: `Petra wants the names of the living: whoever is at the farm, the halt and the sawmill. She would like something else to read aloud.` },
  { id: 'petra_last_name', tab: 'fact', title: 'The 211th name',
    text: `Only 210 walked. The last name on the roll is Petra's own, written in ahead of time.` },
];
