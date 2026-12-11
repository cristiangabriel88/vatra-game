// What comes out of the wind-up radio. Every transmission heard increments the `radio` var.
import type { Encounter, JournalEntry } from '../../engine/types';
import {
  afterDark, day, fire, flag, has, inc, lowMind, noflag, note, npc, residents, set, snd, st, tense, v,
} from '../../engine/dsl';

export const journal: JournalEntry[] = [
  { id: 'radio_numbers', tab: 'question', title: 'The count', text: 'A voice on the radio counts from one to eight, stops, and starts again. It never says nine.' },
  { id: 'radio_names', tab: 'question', title: 'The woman reading names', text: 'A woman reads names on the radio, evenly, like a register. Once she left a pause exactly where a name should be, and went on.' },
  { id: 'radio_dispatcher', tab: 'question', title: 'The three-oh-nine', text: 'A railway dispatcher keeps calling the halt to confirm a train at 03:09. Nobody answers him. He says it runs nine minutes late.' },
  { id: 'radio_contact', tab: 'person', title: 'The far voice', text: 'Someone very far away heard me on the radio and called me "cabin". They said they thought this fire was out.' },
  { id: 'radio_child', tab: 'question', title: 'The child counting', text: 'A child on the radio counts fireplaces, lit or cold, one to nine. The microphone is taken away before the ninth.' },
];

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ gentle
  {
    id: 'radio.first_static', title: 'Thirty Turns', trig: 'radio', cat: 'radio', beats: ['curiosity', 'comfort'], w: 10, once: true,
    when: [v('radio', '==', 0)],
    text: 'Thirty turns of the crank. The dial glows the colour of weak tea. Static, a valve warming, and then, far under it, an orchestra tuning up.',
    onEnter: [snd('static')],
    choices: [
      { label: 'Listen until the spring runs down', time: 10,
        text: 'They never begin the piece. They tune and tune: an oboe, then the strings finding the note. It is the first sound you have heard from outside the valley, and you sit very close.',
        fx: [inc('radio'), st('mind', 5), tense(-3)] },
      { label: 'Try along the dial', time: 10,
        text: 'Whistles, fast faint Morse, something that might be Budapest. Out there, people are still broadcasting. You mark three places on the dial with your thumbnail.',
        fx: [inc('radio'), st('mind', 4)] },
    ],
  },
  {
    id: 'radio.dance_music', title: 'From Bucharest', trig: 'radio', cat: 'radio', beats: ['comfort', 'relief'], w: 6, cd: 4,
    when: [v('radio', '>=', 1)],
    text: [
      { if: [residents('>=', 1)], t: 'Dance music from Bucharest: a tango, a violin leaning on every note. Across the room someone stops what they are doing to listen.' },
      { t: 'Dance music from Bucharest: a tango, a violin leaning on every note. While it plays, the room feels lived in.' },
    ],
    choices: [
      { label: 'Let it play', time: 10,
        text: 'A room somewhere with a polished floor. Glasses. Somebody laughing over the last bars. You keep time on your knee without meaning to.',
        fx: [inc('radio'), st('mind', 8), tense(-8)] },
      { label: 'Dance a few steps', time: 10,
        text: [
          { if: [residents('>=', 1)], t: 'You hold out a hand as a joke. It is taken. Three turns round the table, badly, and both of you laughing before the spring runs down.' },
          { t: 'Three steps and a turn, in your socks, with nobody to see. The boards creak in all the right places.' },
        ],
        fx: [inc('radio'), st('mind', 10), st('rest', -2), st('warmth', 2), tense(-10)] },
    ],
  },
  {
    id: 'radio.old_song', title: 'A Song You Know', trig: 'radio', cat: 'radio', beats: ['comfort'], w: 5, cd: 6,
    when: [v('radio', '>=', 1)],
    text: 'A woman singing alone, slowly: a doina about a road and a leaf. The record is worn, but her voice comes through the scratches clearly.',
    choices: [
      { label: 'Listen with your eyes shut', time: 10,
        text: 'You know where each line will go before it goes there. Your mouth shapes the words. For three minutes you feel at home.',
        fx: [inc('radio'), st('mind', 7), tense(-6)] },
      { label: 'Work while it plays', time: 10,
        text: 'You mend and tidy while she sings. The work goes quicker with a song.',
        fx: [inc('radio'), st('mind', 5), st('rest', 2), tense(-5)] },
    ],
  },
  {
    id: 'radio.village_hour', title: 'The Village Hour', trig: 'radio', cat: 'radio', beats: ['comfort'], w: 5, cd: 6,
    when: [v('radio', '>=', 1)],
    text: 'A cheerful man is explaining how to store apples in dry sand, stalks up, not touching. Then beet clamps. Then a letter from a listener about hens.',
    choices: [
      { label: 'Hear him out', time: 10,
        text: '"And so, dear listeners, until next week: keep your cellars dry and your neighbours close." A recording, surely. It warms you anyway.',
        fx: [inc('radio'), st('mind', 6), tense(-6)] },
      { label: 'Argue with him about hens', time: 10,
        text: 'You tell the radio exactly what you think of his advice on broody hens. He carries on regardless. It is the best conversation you have had in days.',
        fx: [inc('radio'), st('mind', 7), tense(-5)] },
    ],
  },
  {
    id: 'radio.time_signal', title: 'The Exact Time', trig: 'radio', cat: 'radio', beats: ['comfort', 'curiosity'], w: 4, cd: 7,
    when: [v('radio', '>=', 2)],
    text: [
      { if: [has('pocket_watch')], t: 'Six pips, the last one long. "The exact time." You look at the pocket watch. It disagrees with Bucharest by nine minutes, and always has.' },
      { t: 'Six pips, the last one long. "The exact time." Somewhere a clock is still being kept, and somebody is still paid to say so.' },
    ],
    choices: [
      { label: 'Take it as the hour', time: 5,
        text: 'You say the time aloud once, to fix it. It is good to know the hour, even with nothing to set by it.',
        fx: [inc('radio'), st('mind', 4), tense(-3)] },
      { label: 'Listen for what follows', time: 10,
        text: 'After the pips, a pause for the news. No news comes. Then the pips again, the same six, for the same hour.',
        fx: [inc('radio'), st('mind', -1), tense(2)] },
    ],
  },

  // ------------------------------------------------------- slightly off
  {
    id: 'radio.weather_past', title: 'The Forecast', trig: 'radio', cat: 'radio', beats: ['curiosity', 'unease'], w: 5, cd: 8,
    when: [v('radio', '>=', 1), day('>=', 2)],
    text: 'A forecast, crisply read. "For the upper valleys, the night of the fourteenth of October: clear skies, calm air. A very quiet night is expected."',
    choices: [
      { label: 'Listen on', time: 10,
        text: 'It comes round again, word for word, with the same date. The fourteenth is long gone. Nobody has given the man a new sheet to read.',
        fx: [inc('radio'), st('mind', -2), tense(3)] },
      { label: 'Turn it off',
        text: 'You let the spring run down under your palm. A very quiet night is expected. It has been expected for some time.',
        fx: [inc('radio'), tense(1)] },
    ],
  },
  {
    id: 'radio.test_tone', title: 'Test Transmission', trig: 'radio', cat: 'radio', beats: ['curiosity', 'unease'], w: 5, cd: 6,
    when: [v('radio', '>=', 2), day('>=', 3)],
    text: 'A steady tone, flat as a ruled line. A recorded woman: "This is a test transmission of Research Station Ecou. This is only a test." The tone again.',
    onEnter: [snd('static')],
    choices: [
      { label: 'Listen on', time: 10,
        text: 'Tone, voice, tone. On the fourth round you hear a second sound far beneath the tone: a low, slow rushing, like a recording of trees slowed right down. Then the test repeats.',
        fx: [inc('radio'), set('radio_heard_tone'), st('mind', -2), tense(3)] },
      { label: 'Turn it off',
        text: 'The tone rings on in your ears for a while after the set is silent.',
        fx: [inc('radio'), set('radio_heard_tone')] },
    ],
  },
  {
    id: 'radio.numbers', title: 'The Count', trig: 'radio', cat: 'radio', beats: ['unease', 'curiosity'], w: 5, cd: 7,
    // once you say "nine" for it, the count never comes back
    when: [v('radio', '>=', 2), day('>=', 3), noflag('radio_said_nine')],
    text: 'A flat voice, neither old nor young, counting. "Unu. Doi. Trei." A second between each. "Șapte. Opt." Then the carrier hum, and nothing.',
    onEnter: [note('radio_numbers')],
    choices: [
      { label: 'Listen on', time: 10,
        text: [
          { if: [lowMind()], t: 'It begins again at one. At eight it stops. In the gap, very faintly, there is an intake of breath, as if this time it meant to go on. You realise you have whispered "nine" for it.' },
          { t: 'It begins again at one. At eight it stops. In the gap, very faintly, there is an intake of breath, as if this time it meant to go on. It begins again at one.' },
        ],
        fx: [inc('radio'), st('mind', -3), tense(4)] },
      { label: 'Say "nine" for it',
        text: '"Nouă." The carrier hum cuts out. The count does not begin again. You leave the dial where it is for a long time, and it stays silent.',
        fx: [inc('radio'), set('radio_said_nine'), set('radio_spoke'), st('mind', -5), tense(8)] },
      { label: 'Turn it off',
        text: 'You stop the crank at five. For the rest of the day you are careful not to finish the count in your head.',
        fx: [inc('radio'), tense(1)] },
    ],
  },
  {
    id: 'radio.names', title: 'A Reading of Names', trig: 'radio', cat: 'radio', beats: ['unease', 'curiosity'], w: 4, cd: 9,
    when: [v('radio', '>=', 3), day('>=', 4)],
    text: 'A woman reading names, evenly, like a register. "Ileana Costea. Gheorghe Marin. Maria Marin. Toader Vlas." A page turns. She does not hurry and she does not stop.',
    onEnter: [snd('voice')],
    choices: [
      { label: 'Listen for one you know', time: 15,
        text: 'Whole families go by, eldest to youngest. None of them is yours, as far as you can tell. You are not sure how you would tell.',
        fx: [inc('radio'), set('radio_heard_names'), note('radio_names'), st('mind', -3), tense(3)] },
      { label: 'Turn it off',
        text: 'You do not want to hear the end of this list. The last name she read stays with you after her voice has gone.',
        fx: [inc('radio'), set('radio_heard_names'), note('radio_names')] },
    ],
  },
  {
    id: 'radio.names_pause', title: 'Where a Name Should Be', trig: 'radio', cat: 'radio', beats: ['unease', 'suspense'], w: 5, once: true,
    when: [v('radio', '>=', 5), day('>=', 7), flag('radio_heard_names')],
    text: 'The woman with the names again. "Vasilica Pop. Ion Pop." Then a pause, the length of a first name and a surname. Paper turns. She goes on.',
    onEnter: [snd('voice'), note('radio_names')],
    choices: [
      { label: 'Wait for the list to come round', time: 25,
        text: 'It comes round. The pause is in the same place, the same length. She does not stumble at it. It is written on her page like that: a line left empty.',
        fx: [inc('radio'), st('mind', -5), tense(5)] },
      { label: 'Say a name into the gap',
        text: [
          { if: [lowMind()], t: 'You open your mouth and a name is ready in it, quick and whole, like a dog at a door. You shut your teeth on it. The woman waits a moment longer than before.' },
          { t: 'You open your mouth and you have nothing to put there. The woman reads on. You sit with your mouth open, unable to find a name.' },
        ],
        fx: [inc('radio'), set('radio_spoke'), st('mind', -6), tense(6)] },
      { label: 'Turn it off',
        text: 'You stop the crank. A pause is only a pause. Readers lose their place. You say this aloud, to nobody.',
        fx: [inc('radio'), st('mind', -1)] },
    ],
  },
  {
    id: 'radio.dispatcher', title: 'The Dispatcher', trig: 'radio', cat: 'radio', beats: ['curiosity', 'unease'], w: 4, cd: 10,
    when: [v('radio', '>=', 3), day('>=', 5)],
    text: [
      { if: [flag('know_0309')], t: 'A railwayman, bored and exact. "Valea Tăcută halt, confirm passage of the three-oh-nine. Valea Tăcută, respond." The train pencilled into the timetable. Nobody responds.' },
      { t: 'A railwayman, bored and exact. "Valea Tăcută halt, confirm passage of the three-oh-nine. Valea Tăcută, respond." A switch clicks. Nobody responds.' },
    ],
    onEnter: [snd('train')],
    choices: [
      { label: 'Listen on', time: 10,
        text: '"Three-oh-nine is running nine minutes late. As usual." He sighs. Under his voice, faint and real, a wheel-beat that does not get any nearer.',
        fx: [inc('radio'), note('radio_dispatcher'), st('mind', -2), tense(3)] },
      { label: 'Think it through', if: [flag('know_0309')], time: 10,
        text: 'No origin and no destination, and still a dispatcher asks after it. Whatever runs at nine past three, someone outside the valley believes it stops here.',
        fx: [inc('radio'), note('radio_dispatcher'), st('mind', 2)] },
      { label: 'Turn it off',
        text: 'You realise you have been listening for an engine. The room is quiet, and the line is a long way from here.',
        fx: [inc('radio'), note('radio_dispatcher')] },
    ],
  },
  {
    id: 'radio.held_breath', title: 'Static', trig: 'radio', cat: 'radio', beats: ['unease', 'suspense'], w: 4, cd: 9,
    when: [v('radio', '>=', 4), day('>=', 5), afterDark()],
    text: 'Nothing but static, right across the dial, a hiss like sand poured on paper. You clear your throat, and the static stops. You keep quiet. It starts again.',
    onEnter: [snd('static'), tense(4)],
    choices: [
      { label: 'Say something',
        text: '"Hello." Silence, complete, for exactly as long as the word and a breath after. Then the hiss returns, perhaps a little louder.',
        fx: [inc('radio'), set('radio_spoke'), st('mind', -4), tense(6), snd('silence')] },
      { label: 'Keep quiet until the spring runs down', time: 10,
        text: 'You breathe through your nose and do not move on the bench. The static pours on, steady and ordinary. You give it nothing to hear.',
        fx: [inc('radio'), st('mind', -1), tense(-2)] },
      { label: 'Turn it off',
        text: 'You stop the crank with your thumb. The room is quiet again, an ordinary quiet.',
        fx: [inc('radio')] },
    ],
  },
  {
    id: 'radio.child_hearths', title: 'One Is Lit', trig: 'radio', cat: 'radio', beats: ['unease', 'discovery'], w: 4, cd: 12,
    when: [v('radio', '>=', 5), day('>=', 7)],
    text: [
      { if: [v('hearths', '>=', 4)], t: 'A child, sing-song, close to the microphone, pleased. "One is lit. Two is lit. Three is lit." More are lit than the last time you heard this.' },
      { if: [v('hearths', '>=', 1)], t: 'A child, sing-song, close to the microphone. "One is cold. Two is cold." A pause. Then, surprised: "Three is lit." Then on, down the list.' },
      { t: 'A child, close to the microphone, in the sing-song children use for counting games. "One is cold. Two is cold. Three is cold."' },
    ],
    onEnter: [snd('voice')],
    choices: [
      { label: 'Listen to the end', time: 10,
        text: '"Eight is..." and the count, and then: "Nine is..." A scrape. Someone has taken the microphone away. A door shuts, quite gently, in a room far off.',
        fx: [inc('radio'), set('know_hearth_houses'), note('nine_hearths'), note('radio_child'), st('mind', -3), tense(4)] },
      { label: 'Turn it off before nine',
        text: [
          { if: [fire('>', 12)], t: 'You stop it at seven. You sit looking at your own fireplace, which is lit, and wonder what number it would be given.' },
          { t: 'You stop it at seven. You sit looking at your own fireplace and wonder what number it would be given.' },
        ],
        fx: [inc('radio'), set('know_hearth_houses'), note('nine_hearths'), st('mind', -1)] },
    ],
  },
  {
    // Lia's frequency (lia.ts sets `lia_tell_radio`): the station's own net, and a carrier that means something up there has power
    id: 'radio.lia_net', title: 'Forty-One', trig: 'radio', cat: 'radio', beats: ['curiosity', 'discovery'], w: 8, once: true,
    when: [flag('lia_tell_radio')],
    text: 'You turn the dial to forty-one on the short wave, just left of the red mark, where Lia said. Under the static there is a steady tone, flat and unbroken.',
    onEnter: [snd('static')],
    choices: [
      { label: 'Listen to it', time: 10,
        text: [
          { if: [npc('lia', 'home')], t: 'It does not change. No voice, no music, only the tone. Across the room Lia has stopped what she was doing. "Still running," she says quietly, and does not come any closer.' },
          { t: 'It does not change. No voice, no music, only the tone. Lia said a steady tone here meant that something up at the station still has power.' },
        ],
        fx: [inc('radio'), st('mind', -2), tense(3)] },
      { label: 'Turn it off',
        text: 'You turn the dial back off the mark. A tone meant power, Lia said, and a voice meant turn it off. There was no voice.',
        fx: [inc('radio'), tense(1)] },
    ],
  },

  // ------------------------------------------------------------- heavier
  {
    id: 'radio.playback_suspended', title: 'Playback Is Suspended', trig: 'radio', cat: 'radio', beats: ['discovery', 'unease'], w: 6, once: true,
    when: [v('radio', '>=', 6), day('>=', 9), flag('radio_heard_tone')],
    text: 'The Ecou tone breaks off. A man, very tired, reading: "Station Ecou to all staff on the valley net. Playback is suspended. I repeat, playback is suspended."',
    onEnter: [snd('static')],
    choices: [
      { label: 'Listen on', time: 10,
        text: '"If you hear the forest on this frequency, do not answer it." A chair creaks. Away from the microphone: "Is it still running?" The tone returns.',
        fx: [inc('radio'), set('know_station'), note('station_ecou'), st('mind', -4), tense(6)] },
      { label: 'Turn it off',
        text: 'You stop the crank, but you have heard enough. A station, with staff, up the valley. They were playing something, and someone tried to stop it too late.',
        fx: [inc('radio'), set('know_station'), note('station_ecou'), tense(3)] },
    ],
  },
  {
    id: 'radio.far_answer', title: 'Say Again', trig: 'radio', cat: 'radio', beats: ['suspense', 'discovery'], w: 6, once: true,
    when: [v('radio', '>=', 7), day('>=', 10), flag('radio_spoke'), noflag('radio_contact')],
    text: 'Under the static, a voice, very faint and far away: "...say again. You are very faint. Whoever spoke on this frequency, say again."',
    onEnter: [snd('voice'), tense(6)],
    choices: [
      { label: '"This is the cabin."',
        text: '"Cabin." A long breath. "Good. We thought that fire was out. Keep it..." The spring runs down mid-word. However hard you crank, there is only hiss after.',
        fx: [inc('radio'), set('radio_contact'), note('radio_contact'), st('mind', 5), tense(4)] },
      { label: '"Who are you?"',
        text: '"Tower. No." A pause, as if checking. "Not the tower now. Who is..." The voice fades out. You are left with the question you asked.',
        fx: [inc('radio'), set('radio_contact'), note('radio_contact'), st('mind', -3), tense(5)] },
      { label: 'Say nothing. Turn it off',
        text: '"Say again," it asks, patient, fainter. You hold the crank still until the dial goes dark. Someone once told you not to answer. You cannot remember who.',
        fx: [inc('radio'), st('mind', -2), tense(2)] },
    ],
  },
];
