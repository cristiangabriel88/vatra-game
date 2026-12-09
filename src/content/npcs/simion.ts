import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, at, bond, bondUp, cure, discover, flag, has, injured, noflag, note, npc as npcIs, npcTo,
  remember, season, set, snd, st, take, tense,
} from '../../engine/dsl';

export const npc: NpcDef = {
  id: 'simion',
  name: 'Father Simion',
  short: 'Simion',
  role: 'Priest of Tăcuta',
  desc: `A long grey man in a robe gone green at the seams. He keeps the church swept for a congregation of one, and speaks as if the joke were on him.`,
  traits: ['dry', 'tired', 'guilty', 'stubborn'],
  likes: ['wine', 'candle', 'book'],
  dislikes: ['tuica', 'playing_cards'],
  jobs: ['rest', 'cook', 'watch', 'garden'],
  best: 'watch',
  keepsake: 'priest_stole',

  topics: [
    // ---- how he feels about you
    { label: 'Good day, Father', if: [bond('simion', '<', 0)],
      text: `"Is it." He goes on trimming a wick and does not look up. The scissors are very loud in the church.` },
    { label: 'Good day, Father', if: [bond('simion', '>=', 0), bond('simion', '<', 30)],
      text: `"A day, anyway. I have stopped grading them." He moves a hymn book so you can sit.` },
    { label: 'Good day, Father', if: [bond('simion', '>=', 30)],
      text: `"There you are. I was about to start talking to the saints, and they never laugh." He pours you the warm end of the tea.`,
      fx: [st('mind', 2)] },

    // ---- the church and himself
    { label: 'Ask why he stayed', once: true,
      text: `"The stove was lit for evening prayers. I sat down to rest my knees. That is the whole miracle." He rubs one knee. "Now I stay because somebody should be embarrassed in person."`,
      fx: [bondUp('simion', 2)] },

    { label: 'Ask what the Hush was', once: true, goto: 'simion.judgement',
      text: `"A judgement." He says it quickly, like a man paying a bill. "Nine minutes for God to hear how much noise we made, and what it was all about. He did not like the answer."` },

    // ---- customs
    { label: 'Ask about the knocking', once: true,
      text: `"Three knocks before dawn. Open on the first if you must. On the second if you are a fool. Never the third. My mother said the third is not asking any more."`,
      fx: [set('know_custom_knock'), note('custom_knock'), bondUp('simion', 1)] },

    { label: 'Ask about the salt on his windowsills', once: true,
      text: `"For the neighbours you do not see. It is manners, not magic. You leave bread for a guest, salt for the other kind. I preached against it for thirty years. Look at my windowsills now."`,
      fx: [set('know_custom_salt'), note('custom_salt'), bondUp('simion', 1)] },

    { label: 'He has heard something about you', if: [flag('named_outdoors')], once: true,
      text: `"You said a name out of doors after dark. Do not ask how I know. The valley is a small room." He is not angry. That is worse.`,
      fx: [bondUp('simion', -3), remember('simion', 'You spoke a name outdoors after dark.')] },

    // ---- the bell
    { label: 'Ask to go up the bell tower', if: [noflag('simion_bell_ok'), bond('simion', '<', 25), noflag('know_listener')],
      text: `He puts himself between you and the little door without seeming to move. "The stair is rotten. Also I do not know you. The second reason is the true one."` },
    { label: 'Ask to go up the bell tower', if: [noflag('simion_bell_ok'), any(bond('simion', '>=', 25), flag('know_listener'))], once: true,
      text: [
        { if: [flag('know_listener')], t: `He hears what you know in how you ask. "So you have its name. Then the bell is safer with you than with me." He unhooks a key from his belt.` },
        { t: `"Take it down, if you can carry it. A bell with no tongue, guarded by a priest with too much of one." He unhooks the bell tower key.` },
      ],
      fx: [set('simion_bell_ok'), bondUp('simion', 3), remember('simion', 'He trusted you with the bell tower.')] },

    { label: 'Ask where the clapper went', if: [bond('simion', '>=', 20)], once: true,
      text: `"I buried it. Wrapped in black wool, red thread, like a child's cord. In the cemetery, under the church caretaker's own stone, the one with the spade carved on it. So the wrong ears never hear that bell again."`,
      fx: [set('know_clapper'), note('simion_clapper'), discover('cemetery'), bondUp('simion', 2)] },

    // ---- comfort
    { label: 'Ask for a blessing', once: true, time: 10,
      text: `His thumb is dry and smells of beeswax. He says the words fast and shy, as if you might catch him at it. Something in your chest unclenches anyway.`,
      fx: [st('mind', 8), tense(-6), bondUp('simion', 2)] },

    { label: 'Sit a while with him', time: 40,
      text: [
        { if: [at('village')], t: `You sit in the cold church. He reads under his breath. A sparrow in the roof beams is the only one of you who knows the tune.` },
        { t: `He says the evening prayers to the fireplace, quietly, the way other men whittle. You let the words go by like a stream.` },
      ],
      fx: [st('mind', 3), tense(-3)] },

    { label: 'Show him what follows you', if: [injured('marked'), bond('simion', '>=', 10)], time: 60,
      text: `He does not ask what you answered. Salt in your palms, the stole over your head, an hour of words older than his Romanian. When he lifts the silk the room sounds ordinary again.`,
      fx: [cure('marked'), st('mind', 6), tense(-8), bondUp('simion', 3), remember('simion', 'He read over you when you were marked.')] },
    { label: 'Show him what follows you', if: [injured('marked'), bond('simion', '<', 10)],
      text: `He looks at you a long moment and steps back. "Not yet. I would need to mean it, and I do not know you well enough to mean it."` },

    // ---- his goal: one proper service
    { label: 'Ask what he needs', if: [noflag('simion_asked')], once: true,
      text: `"One proper evening service before the snow shuts the road. Three candles for the stand, wine for the cup, and somebody in the church. God may be content with an empty church. I am not."`,
      fx: [set('simion_asked'), note('simion_vespers')] },
    { label: 'Give him three candles', if: [flag('simion_asked'), noflag('simion_candles')],
      needs: [has('candle', 3)], hint: 'Three whole candles, not stubs.',
      text: `He sets them in the sand himself and steps back like a man hanging a picture. "Crooked. Good. They were always crooked."`,
      fx: [take('candle', 3), set('simion_candles'), bondUp('simion', 6), remember('simion', 'You brought candles for the stand.')] },
    { label: 'Give him wine for the cup', if: [flag('simion_candles'), noflag('simion_wine')],
      needs: [has('wine')], hint: 'A bottle of wine.',
      text: `He smells the cork and winces. "Somebody's uncle made this. It will do. Our Lord began with worse at Cana, by all accounts."`,
      fx: [take('wine'), set('simion_wine'), bondUp('simion', 6)] },
    { label: 'Stand in the church for evening prayers', if: [flag('simion_wine'), noflag('simion_vespers_done'), at('village')],
      time: 60, goto: 'simion.vespers',
      text: `He lights the three candles from one match. You stand where a hundred people used to stand, and he begins.` },

    // ---- joining
    { label: 'Ask him to winter at the cabin', if: [npcIs('simion', 'met'), season('winter', 'thaw'), any(flag('hearth_village'), bond('simion', '>=', 45))],
      goto: 'simion.join',
      text: [
        { if: [flag('hearth_village')], t: `He looks across the square at the smoke from the relit fireplace. "So the village can keep itself for a season. I had run out of excuses, and you bring me one."` },
        { t: `"Leave the church?" He looks at his hands, blue at the knuckles. "It has heard enough from me. Perhaps it would like a rest."` },
      ] },
    { label: 'Ask him to winter at the cabin', if: [npcIs('simion', 'met'), noflag('simion_refused_once'), any(season('autumn', 'firstsnow'), all(noflag('hearth_village'), bond('simion', '<', 45)))], once: true,
      text: `"And who keeps this door? No. Ask me when the snow is honest, and when I can leave without it being running away."`,
      fx: [set('simion_refused_once')] },

    // ---- at the cabin
    { label: 'Ask what he makes of the technician', if: [npcIs('simion', 'home'), npcIs('lia', 'home')], once: true,
      text: `"She says a machine did it. Very well. Who built the machine? Who was proud of it?" He shrugs. "We agree about everything except the word for it."`,
      fx: [bondUp('simion', 1)] },

    // ---- the secret
    { label: 'Ask who rang the bell that night', if: [bond('simion', '>=', 50), flag('simion_vespers_done')], once: true,
      goto: 'simion.secret',
      text: `He is quiet so long the fire shifts twice. "You have worked it out, or you would not ask it so gently."` },
  ],

  scenes: [
    { id: 'simion.judgement',
      text: `He watches you over his glasses. "You do not have to agree. Nobody does. The teacher says we were called in like children. I say it is the same thing with better manners."`,
      choices: [
        { label: 'Say it sounds like a judgement to you too',
          text: `"Then we are two fools in a cold church." But he pulls the bench nearer the stove for you.`,
          fx: [bondUp('simion', 3), note('the_hush'), set('know_hush')] },
        { label: 'Say nobody deserved that',
          text: `"No." He takes his glasses off. "No, they did not. I say judgement because the other words are worse. I half believe it. Do not tell the bishop."`,
          fx: [bondUp('simion', 5), note('the_hush'), set('know_hush'), remember('simion', 'You said nobody deserved it. He did not argue.')] },
        { label: 'Say nothing',
          text: `He nods as though silence were the correct answer, and goes back to his wicks.`,
          fx: [note('the_hush'), set('know_hush')] },
      ] },

    { id: 'simion.vespers',
      text: `His voice cracks on the first psalm and then finds the floor. The candles lean. For half an hour the church is a church, and the cold is only cold.`,
      onEnter: [set('simion_vespers_done')],
      choices: [
        { label: 'Sing the responses, as far as you remember them',
          text: `Your mouth knows them. All of them. He hears it, and misses a line, and goes on. Afterwards he says only, "You have stood here before."`,
          fx: [st('mind', 10), tense(-10), bondUp('simion', 12), remember('simion', 'You knew the responses at evening prayers.')] },
        { label: 'Stand and listen',
          text: `You stand until your feet ache. When he closes the book he bows to you, a small stiff bow, the kind kept for a full church.`,
          fx: [st('mind', 8), tense(-8), bondUp('simion', 10), remember('simion', 'You stood in the church for his evening prayers.')] },
      ] },

    { id: 'simion.join',
      text: `"I snore. I pray at five. I have opinions about soup." He is already looking at the small bag behind the altar rail.`,
      choices: [
        { label: 'Tell him to bring the bag',
          text: `He locks the church and hangs the key on the nail outside, where anyone could find it. "It was never mine to keep shut." He walks beside you without looking back.`,
          fx: [npcTo('simion', 'join'), bondUp('simion', 8), st('mind', 4), remember('simion', 'You gave him a fireplace for the winter.')] },
        { label: 'Not yet',
          text: `"Then I shall stop packing in my head." He is relieved and disappointed in equal parts, and hides neither well.` },
      ] },

    { id: 'simion.secret',
      text: `"It still had its tongue then. When the sound stopped I ran up and pulled the rope, to call them to the church. To the fire. I never heard it ring. But something did. They all stood up at once."`,
      onEnter: [set('simion_secret'), note('simion_rang')],
      choices: [
        { label: 'Tell him he meant to save them',
          text: `"I did. Write that on the stone, under the other thing." He wipes his glasses a long time. "Thank you. It changes nothing. Thank you."`,
          fx: [bondUp('simion', 10), st('mind', 3), remember('simion', 'You heard what he did with the bell and stayed.')] },
        { label: 'Say nothing, and stay sitting beside him',
          text: `You sit. The fire does the talking. After a while he says, "That was the right penance. I shall use it myself."`,
          fx: [bondUp('simion', 8), remember('simion', 'You heard what he did with the bell and stayed.')] },
        { label: 'Tell him he called them out',
          text: `He takes it without flinching, like a man who has said it to himself every night. "Yes." He stands, slowly. "Yes, that is the other way to tell it."`,
          fx: [bondUp('simion', -25), st('mind', -4), set('simion_condemned'), remember('simion', 'You told him he called them into the trees.')] },
      ] },
  ],

  leaveIf: [any(bond('simion', '<', -20), flag('simion_condemned'))],
  leaveText: `Father Simion's blanket is folded square on the bench. A candle stub burns on the windowsill, with a pinch of salt beside it. His tracks go down toward the church, and they do not hurry.`,
};

export const encounters: Encounter[] = [
  { id: 'simion.salt_sill', trig: 'dawn', cat: 'quiet', beats: ['comfort'], w: 4, once: true,
    when: [npcIs('simion', 'home')],
    text: `Every windowsill in the cabin has a pinch of grey salt on it, neat as punctuation. Simion is asleep in his chair with the salt box in his lap.`,
    choices: [
      { label: 'Leave the salt where it is',
        text: `You step around him. Outside, the snow under the windows is unmarked for the first morning in a while.`,
        fx: [st('mind', 4), tense(-5), bondUp('simion', 3)] },
      { label: 'Wake him and ask what he heard',
        text: `"Nothing. That was the trouble." He yawns. "Thirty years preaching against it, and I salt your windows like my grandmother. Do not look so pleased."`,
        fx: [st('mind', 2), bondUp('simion', 2), set('know_custom_salt'), note('custom_salt')] },
    ] },

  { id: 'simion.rope_hands', trig: 'night', cat: 'quiet', beats: ['unease', 'curiosity'], w: 3, once: true,
    when: [npcIs('simion', 'home'), noflag('simion_secret')],
    text: `You wake. Simion stands in the middle of the room, asleep, both hands closing on the air above his head and drawing down. Again. Again. There is no rope.`,
    onEnter: [snd('creak')],
    choices: [
      { label: 'Guide him back to his bed',
        text: `His arms come down like a tired child's. In the morning he remembers nothing, and thanks you for a good night's sleep.`,
        fx: [bondUp('simion', 3), st('rest', -4), set('simion_seen_rope')] },
      { label: 'Watch',
        text: `Twelve pulls. Then he stops, listens with his whole body, and says very clearly, "No. Sit down. Sit down." He is back in bed before you can breathe out.`,
        fx: [st('mind', -4), tense(5), set('simion_seen_rope')] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'simion_clapper', tab: 'object', title: 'The buried clapper',
    text: `Father Simion buried the bell's clapper in the cemetery, wrapped in wool, under the church caretaker's stone with the spade carved on it.` },
  { id: 'simion_vespers', tab: 'person', title: 'Simion\'s evening prayers',
    text: `The priest wants one proper service before the snow: three candles, wine for the cup, and somebody standing in the church.` },
  { id: 'simion_rang', tab: 'fact', title: 'Who rang the bell',
    text: `On the night of the Hush, Simion rang the church bell to call people to the fire. He never heard it. They all stood up at once.` },
];
