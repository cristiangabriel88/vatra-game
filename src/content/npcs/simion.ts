import type { Cond, Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, at, bond, bondUp, cure, discover, firstTalk, flag, has, injured, lastTalk, noflag, not, note,
  npc as npcIs, npcTo, phase, remember, residents, roomFor, said, season, set, setv, since, sleepOn, snd, st, stamp,
  take, talk, talks, tense, v, woke, wx,
  keeps,
} from '../../engine/dsl';

// Flags: simion_sent_away (he sent you out of the church the day you met), simion_heard_named (you owned up to
// saying a name outdoors), simion_asked / _candles / _wine / _vespers_done (his evening service), simion_bell_ok
// (the hand bell may be taken from the tower), simion_guested (he has spent a night at the cabin), simion_secret
// (he told you who rang the bell), simion_condemned (you blamed him for it; he leaves), simion_seen_rope (you saw
// him pull a rope in his sleep). Vars: simion_shut (stamp: no talk of the bell for two days), simion_guest (stamp:
// the day his night at the cabin began).

/** He spent last night at the cabin as a guest: today he wants an answer. */
const GUEST_MORNING: Cond[] = [npcIs('simion', 'guest'), since('simion_guest', '>=', 1)];
/** Winter, and his own hearth is lit again or he trusts you enough to leave the church. */
const CAN_COME: Cond = all(season('winter', 'thaw'), any(flag('hearth_village'), bond('simion', '>=', 45)));
/** Somebody is walking with you (only people who live at the cabin can). */
const WITH_SOMEONE: Cond = any(
  npcIs('ilinca', 'companion'), npcIs('bogdan', 'companion'), npcIs('radu', 'companion'), npcIs('tudora', 'companion'),
  npcIs('costin', 'companion'), npcIs('anca', 'companion'), npcIs('lia', 'companion'), npcIs('dorin', 'companion'),
  npcIs('petra', 'companion'),
);

export const npc: NpcDef = {
  id: 'simion',
  name: 'Father Simion',
  short: 'Simion',
  role: 'Priest of Tăcuta',
  desc: `A tall, thin man of about seventy in a black cassock gone green at the seams, with wire glasses and big, cold hands. He speaks drily, and most of his jokes are against himself.`,
  traits: ['dry', 'tired', 'guilty', 'stubborn'],
  likes: ['wine', 'candle', 'book'],
  dislikes: ['tuica', 'playing_cards'],
  jobs: ['rest', 'cook', 'watch', 'garden'],
  best: 'watch',
  keepsake: 'priest_stole',

  keeper: {
    own: 'village', pro: 'him', argue: 'simion.keep_argue',
    ask: `He takes off his glasses and wipes them slowly. "Very well. Show me what to do, so I do it properly."`,
    agree: `"Twice a day, at the hours of the prayers. I will not let it go out." He puts his glasses back on. He means it as a vow.`,
    line: `Simion's chair is pulled up to the fire, and his prayer book lies open on the seat. He has been keeping it.`,
  },

  greet: [
    // the first talk, straight after the meeting in the dark church
    { if: [firstTalk('simion'), flag('simion_sent_away')], t: `"So you came back." He does not smile, but he moves along the bench to make room. "Good. We will start again. What do they call you?"` },
    { if: [firstTalk('simion')], t: `He sets the candle on the end of a bench and lowers himself down beside it, one knee at a time. "Sit. Now. What do they call you?"` },
    // a guest at the cabin: the day he came, and the morning after, when he wants an answer
    { if: GUEST_MORNING, t: `He has folded his blanket and sits on the bench with his hands round a cup. "I slept. Better than at the church." He looks at you over his glasses. "So. Do I stay, or do I go back down?"` },
    { if: [npcIs('simion', 'guest')], t: `He has taken the end of the bench nearest the fireplace. "I said a prayer over your door," he says. "Tell me if you mind. I will not take it back."` },
    { if: [npcIs('simion', 'companion')], t: `He stops and leans on the nearest thing that will hold him. "Yes?" He is glad of the rest.` },
    // things that have just happened
    { if: [since('simion_shut', '<', 2)], t: `"If you have come about the bell again, I have nothing for you." He keeps his back to you for a while before he turns round. He is still upset.` },
    { if: [injured('marked')], t: `He looks at you, then past you at the door, and goes pale. "Something has come in with you. Do not tell me what you answered. Sit down."` },
    { if: [injured()], t: `"You are hurt." He gets up at once and gives you his place. "Sit down before you fall down. Then tell me."` },
    { if: [flag('simion_secret'), lastTalk('simion', '>=', 2)], t: `"You still come." He sounds surprised. "After what I told you about the bell, you still come and sit with me."` },
    { if: [lastTalk('simion', '>=', 5)], t: `"There you are. I had started praying for you, in case." He sounds cross about it. He is relieved.` },
    // where he is, and the hour
    { if: [npcIs('simion', 'home'), at('cabin'), phase('dawn', 'morning')], t: `"Good morning. I have said the morning prayers for both of us." He hands you the cup he was warming his hands on.` },
    { if: [npcIs('simion', 'home'), at('cabin')], t: `He is mending his stole on the bench with a needle too big for it. He puts it down when he sees you. "Yes? Sit."` },
    { if: [at('village'), phase('dusk', 'evening')], t: `He is lighting a candle for the evening prayers. "You came at the right hour," he says. "Stand or sit, as you like."` },
    { if: [at('village'), phase('night')], t: `He is sitting in the dark church with one candle, wide awake. "I do not sleep much," he says. "Come in. Shut the door behind you."` },
    // how he feels about you
    { if: [bond('simion', '<', 0)], t: `"You again." He goes on trimming a wick and does not look up. He is not pleased to see you.` },
    { if: [bond('simion', '>=', 30)], t: `"There you are." He moves along the bench to make room for you. He is glad you came.` },
    { t: `He looks up from his candles. "Ah. You." He nods at the bench, which means sit down.` },
  ],

  bye: [
    { label: 'Give him an answer', if: GUEST_MORNING, goto: 'simion.stay' },
    { label: 'Leave it there', if: [at('village'), phase('dusk', 'evening', 'night')], text: `"Go carefully," he says. "And no names on the road home."` },
    { label: 'Leave it there' },
  ],

  topics: [
    // ---- layer 1: the church and his telling of the Hush; he asks your name and where you sleep
    { id: 'church', label: 'Ask why he stayed in the church',
      text: [
        { if: [npcIs('simion', 'home')], t: `"My knees woke me, as they do. I lit the vestry stove and sat by it with the night office. That is the whole miracle." He rubs one knee. "Then I stayed, until you gave me a reason not to."` },
        { if: [bond('simion', '>=', 30)], t: `"My knees, mostly." He is quiet for a while. "That is why I sat down. It is not why I stay. I stay because I owe them something. Ask me one day what it is."` },
        { t: `"My knees woke me, as they do. I lit the vestry stove and sat by it with the night office. That is the whole miracle." He rubs one knee. "Now I stay because somebody should be here when they come back."` },
      ],
      fx: [bondUp('simion', 2)] },
    { id: 'hush', label: 'Ask what happened the night of the Hush', was: 'Ask what the Hush was', once: true, goto: 'simion.judgement',
      text: `"A judgement." He says it at once, as if he has had the answer ready for weeks. "Nine minutes for God to hear how much noise we made, and what it was all for. He did not like the answer."` },
    { id: 'name', label: `Tell him you can't remember your name`,
      text: `"Nothing at all?" He looks at your face again, longer than is polite. "I baptised half this valley, and I have lost more names than I kept. God has yours written down. That will have to do." He does not try to guess it.`,
      fx: [bondUp('simion', 1), remember('simion', 'You could not tell him your name. He did not try to guess it.')] },
    { id: 'where', label: 'Tell him you are living in the cabin up the valley', if: [npcIs('simion', 'met'), not(npcIs('simion', 'guest'))],
      text: `"The forester's house? Toma's?" He takes off his glasses. "Then keep that fire in, whatever else you do. That house more than any." He will not say why, and he does not want you to ask.`,
      fx: [bondUp('simion', 1)] },

    { id: 'beyond', label: 'Ask what lies beyond the village', once: true, if: [talks('simion', '>=', 1), v('visits_tower', '<', 1)],
      text: `"Beyond?" He wipes a circle in the dusty window. "Forest, mostly. But there is the old fire tower on the ridge above your cabin. On a clear day you can see the whole valley from the top: every roof, every road, the railway."`,
      fx: [discover('tower'), bondUp('simion', 1)] },

    // ---- small talk: it comes back only when there is something new to say
    { id: 'keeping', label: 'Ask how he is keeping', if: [talks('simion', '>=', 2), at('village', 'cabin')],
      text: [
        { if: [keeps('simion'), at('village')], t: `"I keep the fire in my house, and I say the hours by it." He is almost content. "It is easier to pray somewhere warm. Not a holy thought, but a true one."` },
        { if: [injured()], t: `"Better than you, by the look of it." He makes you sit down. "Ask me again when you can stand up straight."` },
        { if: [wx('snow', 'blizzard')], t: `"Snow. Good. Nobody goes walking in snow." He means the ones who went into the trees. He hopes he is right.` },
        { if: [wx('fog', 'mist')], t: `"I do not like fog. In fog I keep hearing the door." He has looked at the door twice since you sat down.` },
        { if: [npcIs('simion', 'home'), residents('>=', 3)], t: `"A full house. I had forgotten what it is to say grace over more than one plate." He is happier than he expected to be.` },
        { if: [flag('simion_vespers_done')], t: `"I sleep, since the service. Not well. But I sleep." He means it as thanks.` },
        { if: [flag('simion_asked'), noflag('simion_candles')], t: `"Still three candles short of a service. I count the stubs every evening, as if they might have grown."` },
        { if: [flag('hearth_village'), at('village')], t: `"There is a fire in my house again. I sit by it and feel I have stolen it." He is pleased, and a little ashamed of being pleased.` },
        { if: [season('winter'), at('village')], t: `"Cold. This church was built to be warmed by a hundred people. One old man does not manage it."` },
        { if: [season('thaw')], t: `"The ice is coming off the roof. I lie awake listening to it drip, and every drop sounds like somebody knocking."` },
        { t: `"Old. Tired. Still here. In that order." He thinks about it. "Still here is the surprise."` },
      ] },

    // ---- services: sitting with him, the evening prayers, a blessing
    { id: 'sit', label: 'Sit a while with him', daily: true, time: 30, if: [talks('simion', '>=', 2), at('village', 'cabin')],
      text: [
        { if: [at('village')], t: `You sit in the cold church for half an hour while he reads under his breath. A sparrow moves about in the roof beams. Neither of you needs to say anything.` },
        { t: `You sit on the bench beside him for half an hour. He reads under his breath and turns the pages slowly. When you get up you are calmer than you were.` },
      ],
      fx: [st('mind', 3), tense(-3), bondUp('simion', 1)] },
    { id: 'prayers', label: 'Say the evening prayers with him', daily: true, time: 20,
      if: [talks('simion', '>=', 2), phase('dusk', 'evening'), at('village', 'cabin')],
      text: [
        { if: [at('village')], t: `He lights one candle and says the evening prayers in front of the icons. You stand beside him and say the amens. For twenty minutes it is an ordinary evening in an ordinary parish.` },
        { t: `He says the evening prayers facing the fireplace, quietly, in the old church words. You say the amens. Afterwards the room seems quieter, and so do you.` },
      ],
      fx: [st('mind', 4), tense(-4), bondUp('simion', 1)] },
    { id: 'bless', label: 'Ask for a blessing', once: true, time: 10, if: [talks('simion', '>=', 2)],
      text: `His thumb is dry and smells of beeswax. He says the words fast and quietly, as if he were embarrassed to be caught at it. Afterwards you feel calmer than you expected to.`,
      fx: [st('mind', 6), tense(-5), bondUp('simion', 2)] },

    // ---- layer 2: the customs
    { id: 'knock', label: 'Ask about the knocking at night', if: [talks('simion', '>=', 2), any(said('simion', 'where'), v('knocks', '>=', 1))],
      text: `"Three knocks, in the last hours of the night. Open on the first if you must, on the second if you are a fool. Never on the third." He holds up three fingers. "My mother said the third is not asking any more."`,
      fx: [set('know_custom_knock'), note('custom_knock'), bondUp('simion', 1)] },
    { id: 'salt', label: 'Ask about the salt on the church windowsills', if: [at('village'), said('simion', 'knock')],
      text: `"For the neighbours you do not see. It is manners, not magic: bread for a guest, salt for the other kind." He sighs. "I preached against it for thirty years. Look at my windowsills now."`,
      fx: [set('know_custom_salt'), note('custom_salt'), bondUp('simion', 1)] },

    // ---- layer 2: the bell tower and the bell with no tongue
    { id: 'tower', label: 'Ask about the bell tower', was: 'Ask to go up the bell tower', once: true,
      if: [at('village'), talks('simion', '>=', 2), noflag('simion_bell_ok'), any(bond('simion', '>=', 25), flag('know_listener'))],
      text: [
        { if: [flag('know_listener')], t: `He can tell from how you ask that you know what listens. "So you have heard of it. Then the hand bell up there is safer with you than with me. Take it, if you want it."` },
        { t: `"Climb up, and take the hand bell down if you want it: a bell with no tongue, kept by a priest with too much of one." He means it. He has decided to trust you.` },
      ],
      fx: [set('simion_bell_ok'), bondUp('simion', 3), remember('simion', 'He trusted you with the hand bell in the tower.')] },
    { id: 'tower_no', label: 'Ask about the bell tower',
      if: [at('village'), talks('simion', '>=', 2), noflag('simion_bell_ok'), bond('simion', '<', 25), noflag('know_listener')],
      text: `"Climb it and look, if you like. The stair will hold you." He looks at you over his glasses. "But the hand bell stays on its peg. I do not know you well enough yet."` },
    { id: 'clapper', label: 'Ask why the great bell is never rung', was: 'Ask where the clapper went', once: true,
      if: [bond('simion', '>=', 20), any(said('simion', 'tower'), said('simion', 'tower_no'), said('simion', 'hush'))],
      text: `"It has no tongue. I took it out myself and buried it in the cemetery, wrapped in black wool and red thread, under the caretaker's stone with the spade on it." He crosses himself. "So that the wrong ears never hear it again."`,
      fx: [set('know_clapper'), note('simion_clapper'), discover('cemetery'), bondUp('simion', 2)] },

    // ---- layer 2: the cure for being marked
    { id: 'marked', label: 'Show him what follows you', repeat: true, time: 60, if: [injured('marked'), bond('simion', '>=', 10)],
      text: `He does not ask what you answered. Salt in your palms, his stole over your head, an hour of words older than any Romanian. When he lifts the silk, the room sounds ordinary again.`,
      again: `Salt, the stole, the old words, an hour of them. He is as careful the second time. Afterwards he looks older.`,
      fx: [cure('marked'), st('mind', 6), tense(-8), bondUp('simion', 3), remember('simion', 'He read over you when you were marked.')] },
    { id: 'marked_no', label: 'Show him what follows you', if: [injured('marked'), bond('simion', '<', 10)],
      text: `He looks at you for a long moment and steps back. "Not yet. I would have to mean every word, and I do not know you well enough to mean them." He is ashamed of it.` },

    // ---- layer 2: his goal, one proper evening service
    { id: 'needs', label: 'Ask what he needs', if: [talks('simion', '>=', 2), said('simion', 'church'), noflag('simion_asked')],
      text: `"One proper evening service, while I can still stand through one. Three candles for the stand, wine for the cup, and somebody in the church." He shrugs. "God may be content with an empty church. I am not."`,
      fx: [set('simion_asked'), note('simion_vespers')] },
    { id: 'candles', label: 'Give him three candles', if: [flag('simion_asked'), noflag('simion_candles')],
      needs: [has('candle', 3)], hint: 'Three whole candles.',
      text: [
        { if: [at('village')], t: `He sets them in the sand of the candle stand himself and steps back to look. "Crooked. Good. They were always crooked." He is more pleased than he wants to show.` },
        { t: `He wraps them in a cloth to carry down to the church. "Three. Crooked ones. They were always crooked." He is more pleased than he wants to show.` },
      ],
      fx: [take('candle', 3), set('simion_candles'), bondUp('simion', 6), remember('simion', 'You brought candles for the stand.')] },
    { id: 'wine', label: 'Give him wine for the cup', if: [flag('simion_candles'), noflag('simion_wine')],
      needs: [has('wine')], hint: 'A bottle of wine.',
      text: `He smells the cork and winces. "Somebody's uncle made this. It will do. Our Lord began with worse at Cana, by all accounts."`,
      fx: [take('wine'), set('simion_wine'), bondUp('simion', 6)] },
    { id: 'vespers', label: 'Stand in the church for his evening service', if: [flag('simion_wine'), noflag('simion_vespers_done'), at('village')],
      needs: [phase('dusk', 'evening')], hint: 'He holds the service at dusk. Come back then.',
      time: 30, goto: 'simion.vespers',
      text: `He lights the three candles from one match. You stand where a hundred people used to stand, and he begins.` },

    // ---- layer 2: what the others say, and what he has heard
    { id: 'tudora', label: 'Tell him what Tudora said about the Hush', if: [flag('tudora_version'), said('simion', 'hush'), talks('simion', '>=', 2)],
      text: `"A breath before the scream." He is quiet for a while. "I call it a judgement because a judgement is over and done. She thinks it is not finished." He does not like it. He thinks she may be right.` },
    { id: 'matei_bell', label: 'Tell him about the evening Matei heard a bell', once: true, goto: 'simion.bellnight',
      if: [any(flag('tudora_bell_rung'), flag('tudora_bell_held')), npcIs('simion', 'away'), talks('simion', '>=', 2)],
      text: [
        { if: [flag('tudora_bell_rung')], t: `He stops you before you have finished. "That evening? Then I heard it too. The great bell up there hummed by itself, low and long, with nobody in the tower." He takes hold of your sleeve. "What did you do?"` },
        { t: `He goes very still. "That evening the great bell hummed by itself, then stopped all at once, as if a hand had been laid on it." He takes hold of your sleeve. "What did you do?"` },
      ] },
    { id: 'ilie', label: `Ask him about Ilie's green coat`, if: [flag('dorin_secret'), talks('simion', '>=', 2)],
      text: `"A few days after the Hush I found it folded on the cemetery wall. Dry, the pocket torn, a small round hole in the cloth." He crosses himself. "I gave it a grave of its own, since Ilie has none."`,
      fx: [note('simion_ilie_coat'), bondUp('simion', 1)] },
    { id: 'petra', label: 'Ask what he makes of the teacher', if: [npcIs('petra', 'known'), talks('simion', '>=', 2)],
      text: [
        { if: [npcIs('petra', 'home'), not(npcIs('simion', 'home'))], t: `"So Petra has gone up to live with you, and reads her names at your fire." He nods slowly. "Good. She should not read them alone."` },
        { t: `"Petra reads the names, and I pray for them. Between us we keep the parish." He almost smiles. "She says I mark too hard. She marks harder."` },
      ] },
    { id: 'lia', label: 'Ask what he makes of the technician', if: [npcIs('simion', 'home'), npcIs('lia', 'home'), flag('lia_named')],
      text: `"She says a machine did it. Very well. Who built the machine? Who was proud of it?" He shrugs. "We agree about everything except the word for it."`,
      fx: [bondUp('simion', 1)] },
    { id: 'rope', label: 'Tell him he pulls a rope in his sleep', if: [flag('simion_seen_rope')],
      text: [
        { if: [flag('simion_secret')], t: `"You saw my hands." He folds them into his sleeves. "Then you know what they are pulling, and who they are pulling for."` },
        { t: `"You saw my hands." He folds them into his sleeves and keeps them there. "Every night since the Hush. Ask me why one day, when I can bear to say it. Not today."` },
      ],
      fx: [bondUp('simion', 2)] },
    { id: 'named', label: 'Tell him you said a name out of doors after dark', if: [flag('named_outdoors'), noflag('simion_heard_named'), talks('simion', '>=', 2)],
      text: `"I know. The valley is a small room, and I listen." He is not angry. He is frightened for you. "Keep your fire in, salt your sill, and say no more names out there."`,
      fx: [set('simion_heard_named'), bondUp('simion', 1), remember('simion', 'You told him you had said a name outdoors after dark.')] },
    { id: 'face', label: 'Ask what he meant when he said he knew your face',
      if: [bond('simion', '>=', 25), any(flag('found_own_house'), flag('petra_knows_you'), flag('know_photo'))],
      text: `He takes off his glasses and cleans them on his sleeve. "I baptised you, I am nearly sure. In winter, in water so cold you screamed the roof down." He puts them back on. "Your name is gone. I have tried. It frightens me."`,
      fx: [note('simion_baptised'), bondUp('simion', 2), remember('simion', 'He thinks he baptised you, and cannot find your name.')] },

    // ---- layer 3: who rang the bell. A dodge first; trust after his service, or the dug-up clapper, opens it
    { id: 'who_rang', label: 'Ask who rang the bell that night', goto: 'simion.bell_press',
      if: [noflag('simion_secret'), since('simion_shut', '>=', 2), any(has('wool_clapper'), all(said('simion', 'clapper'), bond('simion', '>=', 30)))],
      text: [
        { if: [has('wool_clapper')], t: `He sees the bundle of black wool in your hands before you have said a word. He sits down very slowly on the nearest bench.` },
        { t: `"Nobody rang it. It has no tongue." He says it too quickly. He is lying, and he knows you can tell.` },
      ] },

    // ---- moving in: winter, and his own hearth lit again or trust; a night at the cabin first
    { id: 'join_no', label: 'Ask him to come and stay at the cabin',
      if: [npcIs('simion', 'met'), not(npcIs('simion', 'guest')), talks('simion', '>=', 2), not(CAN_COME)],
      text: [
        { if: [season('autumn', 'firstsnow')], t: `"And leave the church before winter? No." He is kind about it, but he means it. "Ask me when the snow has shut the road, and leaving would not be running away."` },
        { t: `"And who would keep this church? The fire in my house has been out since that night." He looks toward it. "Light it again, or give me a better reason to trust you."` },
      ] },
    { id: 'join', label: 'Ask him to come and stay at the cabin', goto: 'simion.join',
      if: [npcIs('simion', 'met'), not(npcIs('simion', 'guest')), talks('simion', '>=', 2), CAN_COME],
      text: [
        { if: [flag('hearth_village')], t: `He looks across at the smoke from his own chimney. "So the village can keep itself warm for a season. I had run out of excuses, and you bring me one."` },
        { t: `"Leave the church?" He rubs his knuckles, blue with cold. "It has heard enough from me. Perhaps it would like a rest."` },
      ] },
  ],

  scenes: [
    // ---- keeping his own fire: he will only do it for the right reason
    { id: 'simion.keep_argue',
      text: `"Keep it? Me?" He looks at the fire as if it might accuse him. "I sleep in a church because I cannot sit easy by a fire. I am seventy. Find someone who deserves it."`,
      choices: [
        { id: 'arg_window', label: 'Tell him whoever comes back will look for a lit window', if: [bond('simion', '>=', 25)], goto: 'keep.simion',
          text: `He is quiet for a long time. "For whoever comes back," he says. "Yes. A window to walk towards. I could do that much for them."` },
        { id: 'arg_window_no', label: 'Tell him whoever comes back will look for a lit window', if: [bond('simion', '<', 25)],
          text: `He hears you out and shakes his head. "It is a good reason. Ask me again when we know each other better."` },
        { id: 'arg_duty', label: 'Tell him it is a priest\'s duty', goto: 'end',
          text: `"Do not tell me my duty. I have read it more often than you have." He turns back to his candles. He will not talk about it again for a while.`,
          fx: [bondUp('simion', -4), stamp('keep_shut:simion')] },
        { id: 'arg_logs', label: 'Tell him you are tired of carrying logs down to his fire', goto: 'end',
          text: `"Then stop carrying them." He says it mildly, and he means it. He will not talk about it again for a while.`,
          fx: [bondUp('simion', -4), stamp('keep_shut:simion')] },
        { id: 'arg_drop', label: 'Let it go', if: [not(keeps('simion'))], repeat: true, text: `You talk about something else. He is glad of it.`, again: `You let it go again.` },
      ] },
    // ---- the first meeting, in the dark church (opened from the church in village.ts)
    { id: 'simion.meet', kind: 'village',
      text: `One candle burns at the far end. A tall old man in a black cassock is trimming its wick, with his back to you. "Wipe your feet," he says. "Then tell me whether you came to pray or to take the candles."`,
      choices: [
        { label: 'Wipe your feet and say you came to pray', goto: 'simion.meet_alone',
          text: `He turns round. "Then you are the first since that night." He does not believe you, but he likes you a little for trying.`,
          fx: [bondUp('simion', 1)] },
        { label: 'Say you came for the candles', goto: 'simion.meet_alone',
          text: `He turns round. "Honest, at least. Take what you need from the box. Nobody counts them any more." He looks at you more carefully.`,
          fx: [bondUp('simion', 2)] },
        { label: `Say you don't know why you came`, goto: 'simion.meet_alone',
          text: `"That is the usual reason." He turns round with the candle in his hand.`,
          fx: [bondUp('simion', 1)] },
        { label: 'Leave him to his candle', goto: 'village.church',
          text: `You leave him alone. He does not turn round.` },
      ] },
    { id: 'simion.meet_alone', kind: 'village',
      text: `He comes down the aisle with the candle and stops an arm's length from you. He looks past you at the door, then back. "Did you come alone?"`,
      choices: [
        { label: 'Say you came alone', if: [not(WITH_SOMEONE)], goto: 'simion.meet_names',
          text: `"Good." He sounds relieved. "These days, two who come in together are not always two people."` },
        { label: 'Tell him who came with you', if: [WITH_SOMEONE], goto: 'simion.meet_names',
          text: `He lifts the candle and looks at your companion for a long moment, then nods. "Two of you, and both breathing. Good."` },
        { label: 'Ask why it matters', goto: 'simion.meet_names',
          text: `"Because some things walk in behind people." He looks at the door again. "Well. Nothing did."` },
      ] },
    { id: 'simion.meet_names', kind: 'village',
      text: `"One more thing. Out of doors, after dark, have you said anybody's name aloud?"`,
      choices: [
        { label: 'Say no', if: [noflag('named_outdoors')], goto: 'simion.meet_face',
          text: `"Good. Keep it that way." He believes you.`,
          fx: [bondUp('simion', 1)] },
        { label: 'Say no', if: [flag('named_outdoors')], goto: 'simion.meet_face',
          text: `He looks at you for a long time. "The valley is a small room," he says. "Lie to me if you must. Not in here." He knows.`,
          fx: [bondUp('simion', -3), remember('simion', 'You lied to him about saying a name outdoors.')] },
        { label: 'Admit that you did', if: [flag('named_outdoors')], goto: 'simion.meet_face',
          text: `He shuts his eyes for a moment. "Then keep a fire in, and stay off the roads after dark for a while." He is frightened for you, and trying not to show it.`,
          fx: [set('simion_heard_named'), bondUp('simion', 2), remember('simion', 'You told him you had said a name outdoors after dark.')] },
        { label: 'Ask what names have to do with it', goto: 'simion.meet_face',
          text: `"Something out there listens for names." He is not joking. "After dark, out of doors, you say no names. Everyone here knew that from the cradle."`,
          fx: [set('know_custom_names'), note('custom_names')] },
      ] },
    { id: 'simion.meet_face', kind: 'village',
      onEnter: [npcTo('simion', 'meet')],
      text: `He lifts the candle to your face and looks at it for longer than is polite. "I know your face," he says at last. "I baptised most of the valley. Faces come back to me before names do."`,
      choices: [
        { label: 'Ask him who you are',
          text: `"No. I cannot say." He lowers the candle too quickly. "Old men lose names first." He is not sure he is telling you the truth.`,
          fx: [talk('simion')] },
        { label: 'Say nothing and let him look',
          text: `After a while he lowers the candle. "Well. Sit down, since you are here."`,
          fx: [bondUp('simion', 1), talk('simion')] },
        { label: 'Tell him to stop staring at you', goto: 'village.square',
          text: `"Then I will stop." He turns back to his candle. "And you may go. The door is behind you." He does not look round again. You go out and down to the square.`,
          fx: [set('simion_sent_away'), bondUp('simion', -5), remember('simion', 'You told him to stop staring at you, and he sent you out.')] },
      ] },

    // ---- his telling of the Hush
    { id: 'simion.judgement',
      text: `He watches you over his glasses to see what you make of it. "The teacher says they were called in like children at the end of playtime. I say it is the same thing, with worse manners."`,
      choices: [
        { label: 'Say it sounds like a judgement to you too',
          text: `"Then there are two fools in the valley, not one." He is glad not to be the only one.`,
          fx: [bondUp('simion', 3), set('know_hush'), note('the_hush')] },
        { label: 'Say nobody deserved that',
          text: `"No." He takes his glasses off. "No, they did not. I say judgement because the other words are worse. I half believe it. Do not tell the bishop."`,
          fx: [bondUp('simion', 5), set('know_hush'), note('the_hush'), remember('simion', 'You said nobody deserved it. He did not argue.')] },
        { label: 'Say nothing',
          text: `He nods, as if silence were the right answer. For a while neither of you says anything.`,
          fx: [set('know_hush'), note('the_hush')] },
      ] },

    // ---- his evening service
    { id: 'simion.vespers',
      text: `His voice cracks on the first psalm, then steadies. The candles lean in the sand. For half an hour the church is a church again, and the cold is only cold.`,
      onEnter: [set('simion_vespers_done')],
      choices: [
        { label: 'Sing the responses, as far as you remember them',
          text: `Your mouth knows them, all of them. He hears it and misses a line, then goes on. Afterwards he says only, "You have stood here before." He is shaken, and glad.`,
          fx: [st('mind', 10), tense(-10), bondUp('simion', 12), remember('simion', 'You knew the responses at his evening service.')] },
        { label: 'Stand and listen',
          text: `You stand until your feet ache. When he closes the book he bows to you: a small, stiff bow, the kind he kept for a full church.`,
          fx: [st('mind', 8), tense(-8), bondUp('simion', 10), remember('simion', 'You stood in the church for his evening service.')] },
      ] },

    // ---- the evening Matei heard the bell
    { id: 'simion.bellnight',
      text: `He waits for your answer with his hand still on your sleeve.`,
      choices: [
        { label: 'Tell him you rang the silent hand bell for Matei', if: [flag('tudora_bell_rung')],
          text: `"And it answered." He lets go of your sleeve and crosses himself. "The boy says it said thank you? Then whatever it is has manners." He does not know whether that comforts him.`,
          fx: [bondUp('simion', 3), tense(3), remember('simion', 'You told him you rang the silent bell, and something answered.')] },
        { label: 'Tell him you held Matei until it stopped', if: [flag('tudora_bell_held')],
          text: `He lets out a long breath and lets go of your sleeve. "Good. Hold him every time." He means it. "It rang for everybody once. Do not let it have the boy."`,
          fx: [bondUp('simion', 3), remember('simion', 'You told him you held the boy back from the bell.')] },
        { label: `Say you don't know anything about it`,
          text: `He looks at you for a long moment, then lets go of your sleeve. He does not believe you, and he does not ask again.`,
          fx: [bondUp('simion', -1)] },
      ] },

    // ---- the secret: press, show the clapper, or let it go
    { id: 'simion.bell_press',
      text: [
        { if: [has('wool_clapper')], t: `The bundle is heavy in your hands: black wool, red thread, and the shape of a bell's tongue inside. He cannot stop looking at it.` },
        { t: `He waits for you to let it go. He hopes you will.` },
      ],
      choices: [
        { id: 'show_clapper', label: 'Show him the clapper you dug up', if: [has('wool_clapper')], goto: 'simion.secret',
          text: `"You dug it up." He puts out a hand and does not quite touch it. "Then you know what I did with it. You may as well know why."` },
        { id: 'press', label: 'Press him', if: [not(has('wool_clapper')), bond('simion', '>=', 50), flag('simion_vespers_done')], goto: 'simion.secret',
          text: `He is quiet for so long that you think he will not answer. "You stood in my church for the evening service," he says at last. "I owe you the truth for that."` },
        { id: 'press_no', label: 'Press him', if: [not(has('wool_clapper')), not(all(bond('simion', '>=', 50), flag('simion_vespers_done')))], goto: 'end',
          text: [
            { if: [at('village')], t: `"I said nobody." He gets up and goes behind the icon screen, where you may not follow, and stays there. He will not talk about it again for a while.` },
            { t: `"I said nobody." He turns his back on you and stays by the window. He will not talk about it again for a while.` },
          ],
          fx: [bondUp('simion', -4), stamp('simion_shut')] },
        { id: 'let_go', label: 'Let it go',
          text: `You talk about something else. He follows you there gratefully, and he does not hide that he is grateful.` },
      ] },
    { id: 'simion.secret',
      text: `"It still had its tongue then. The rope comes down into the vestry, by the stove. When the sound stopped, I pulled it, to call them in to the fire. I never heard it ring. Something did. They all stood up at once."`,
      onEnter: [set('simion_secret'), note('simion_rang')],
      choices: [
        { label: 'Tell him he meant to save them',
          text: `"I did. Put that on my stone, under the other thing." He wipes his glasses for a long time. "Thank you. It changes nothing. Thank you."`,
          fx: [bondUp('simion', 10), st('mind', 3), remember('simion', 'You heard what he did with the bell, and stayed.')] },
        { label: 'Say nothing, and stay sitting beside him',
          text: `You stay. Neither of you speaks for a long time. At last he says, "That was the right penance. I shall use it myself."`,
          fx: [bondUp('simion', 8), remember('simion', 'You heard what he did with the bell, and stayed.')] },
        { label: 'Tell him he called them into the trees', goto: 'end',
          text: `He does not flinch. He has said it to himself every night since. "Yes," he says, and stands up slowly. "That is the other way to tell it." He takes his coat and goes out, and does not shut the door.`,
          fx: [bondUp('simion', -25), st('mind', -4), set('simion_condemned'), npcTo('simion', 'leave'), remember('simion', 'You told him he called them into the trees.')] },
      ] },

    // ---- moving in: a night first, then the plain question
    { id: 'simion.join',
      text: [
        { if: [not(roomFor())], t: `"You have no bed for me. I would sleep on your bench for a night, gladly. For a whole winter, no." He waits to hear what you want.` },
        { if: [flag('simion_guested')], t: `"I have slept under your roof before, and I liked it." He is already looking at the small bag behind the altar rail. "What are you asking me, exactly?"` },
        { t: `"I snore. I pray at five. I have opinions about soup." He is already looking at the small bag behind the altar rail. "One night first. Then we will both know."` },
      ],
      choices: [
        { id: 'for_good', label: 'Ask him to come to the cabin for good', if: [flag('simion_guested')], needs: [roomFor()], hint: 'There is no bed for him.', goto: 'end',
          text: `He locks nothing. He hangs the church key on the nail by the door, where anyone can find it. "It was never mine to keep shut." He takes his bag and sets off up the valley ahead of you.`,
          fx: [npcTo('simion', 'join'), bondUp('simion', 8), st('mind', 4), remember('simion', 'You gave him a fire for the winter.')] },
        { id: 'guest', label: 'Ask him to stay at the cabin tonight', goto: 'end',
          text: [
            { if: [not(roomFor())], t: `"The bench, then." He rolls up his blanket and ties it with string. "I will walk up ahead of you. I know the path."` },
            { t: `He rolls up his blanket and ties it with string. "One night. I will walk up ahead of you; I know the path." He looks back from the door. "Do not look so pleased. I snore."` },
          ],
          fx: [npcTo('simion', 'guest'), stamp('simion_guest'), set('simion_guested'), bondUp('simion', 2), remember('simion', 'He came up to the cabin for a night, to see.')] },
        { id: 'not_now', label: 'Not now',
          text: `"Then I will stop packing in my head." He is relieved and disappointed in equal parts, and hides neither very well.` },
      ] },
    { id: 'simion.stay',
      text: [
        { if: [not(roomFor())], t: `"You have no bed for me. I slept on the bench, and for a night I do not mind it. For a winter I would." He waits. "So?"` },
        { t: `He waits with his hands round the cup. He would like to stay. He will not be the one to say so first.` },
      ],
      choices: [
        { id: 'live', label: 'Tell him he can live here', needs: [roomFor()], hint: 'There is no bed for him.',
          text: `"Then the church key can hang on its nail. Anyone who needs it knows where it is." He sets his stole on your shelf, square to the edge, as if it had always been there.`,
          fx: [npcTo('simion', 'join'), bondUp('simion', 8), st('mind', 4), remember('simion', 'You gave him a fire for the winter.')] },
        { id: 'again', label: 'Ask him to stay one more night',
          text: `"One more, then." He unrolls the blanket again. He is pleased to be asked.`,
          fx: [npcTo('simion', 'guest'), stamp('simion_guest'), bondUp('simion', 1)] },
        { id: 'back', label: 'Tell him to go back to his church', goto: 'end',
          text: `"Yes. Somebody should sweep it." He rolls up his blanket and goes. He is disappointed, and polite about it.`,
          // a guest sent home goes today
          fx: [setv('stay:simion', 0), setv('guest:simion', 0), bondUp('simion', -1)] },
      ] },
  ],

  leaveIf: [bond('simion', '<', -20), flag('simion_condemned')],
  leaveText: `Father Simion's blanket is folded square on the bench. On the windowsill there is a candle stub, and a pinch of salt beside it. He has gone back down to his church.`,
};

export const encounters: Encounter[] = [
  { id: 'simion.salt_sill', trig: 'dawn', cat: 'quiet', beats: ['comfort'], w: 4, once: true,
    when: [npcIs('simion', 'home')],
    text: `You wake early. There is a line of grey salt along the windowsill and another across the doorstep. Simion is asleep sitting up on the bench, with the salt box in his lap.`,
    choices: [
      { label: 'Get up quietly and leave the salt where it is',
        text: [
          { if: [season('firstsnow', 'winter')], t: `You step round him and let him sleep. Outside, the snow under the window has no marks in it, for the first morning in a while.` },
          { t: `You step round him and let him sleep. When he wakes he says nothing about the salt, and neither do you.` },
        ],
        fx: [st('mind', 4), tense(-5), bondUp('simion', 3)] },
      { label: 'Get up and wake him to ask what he heard',
        text: `"Nothing. That was the trouble." He yawns. "Thirty years I preached against this, and now I salt your sill like my grandmother. Do not look so pleased."`,
        fx: [st('mind', 2), bondUp('simion', 2), set('know_custom_salt'), note('custom_salt')] },
    ] },

  { id: 'simion.rope_hands', trig: 'night', cat: 'quiet', beats: ['unease', 'curiosity'], w: 3, once: true,
    when: [npcIs('simion', 'home'), noflag('simion_secret')],
    onEnter: [snd('creak')],
    text: [
      { if: [woke()], t: `A creak wakes you. Simion is standing in the middle of the room, asleep, reaching up with both hands, closing them on the air and drawing down. Again. Again. There is no rope.` },
      { t: `You are sitting up when Simion gets out of bed. He stands in the middle of the room, asleep, reaching up with both hands, closing them on the air and drawing down. There is no rope.` },
    ],
    choices: [
      { label: 'Guide him back to his bed',
        text: [
          { if: [woke()], t: `His arms come down easily, like a tired child's, and he lets you lead him. You lie down again. In the morning he remembers nothing, and thanks you for a quiet night.` },
          { t: `His arms come down easily, like a tired child's, and he lets you lead him to his bed. He was asleep the whole time. In the morning he remembers nothing.` },
        ],
        fx: [bondUp('simion', 3), st('rest', -4), set('simion_seen_rope'), sleepOn()] },
      { label: 'Watch him',
        text: `Twelve pulls. Then he stops, listens with his whole body, and says very clearly, "No. Sit down. Sit down." He goes back to bed on his own and lies still at once. It frightens you.`,
        fx: [st('mind', -4), tense(5), set('simion_seen_rope'), sleepOn(0.8)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'simion_clapper', tab: 'object', title: 'The buried clapper',
    text: `Father Simion took the tongue out of the church bell himself. He buried it in the cemetery, wrapped in black wool and red thread, under the caretaker's stone with the spade carved on it.` },
  { id: 'simion_vespers', tab: 'person', title: 'Simion\'s evening service',
    text: `Simion wants one proper evening service: three candles for the stand, wine for the cup, and somebody standing in the church. He holds it at dusk.` },
  { id: 'simion_rang', tab: 'fact', title: 'Who rang the bell',
    text: `On the night of the Hush, when the sound stopped, Simion pulled the bell rope by the vestry stove to call everyone in to the fire. He never heard it ring. Something did. They all stood up at once.` },
  { id: 'simion_ilie_coat', tab: 'question', title: 'Ilie\'s coat on the wall',
    text: `A few days after the Hush, Simion found Ilie's green coat folded on the cemetery wall: dry, the pocket torn, a small round hole in the cloth. He gave it a grave. Who folded it?` },
  { id: 'simion_baptised', tab: 'question', title: 'He baptised me',
    text: `Simion is nearly sure he baptised me, one winter, in water so cold I screamed. He cannot find my name anywhere in his memory. He has tried, and it frightens him.` },
];
