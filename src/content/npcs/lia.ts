import type { Choice, Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  afterDark, any, at, bond, bondUp, day, daylight, discover, feature, fire, firstTalk, flag, give, has, hasTag, inc,
  injured, lastTalk, later, learn, noflag, not, note, npc as npcIs, npcTo, phase, remember, residents, roomFor, said,
  set, setv, shelf, since, snd, st, stamp, take, takeTag, talk, talks, tense, up, v, woke, wx,
  keeps,
} from '../../engine/dsl';

// She is "Maria" in every line until `lia_named` is set (the engine names her the same way).
// `lia_trust` (var, also moved by people.ts) decides Reel 9: 4 or more and she cuts it, less and she finishes the playback.
// Stamps: `lia_guest` (the day she became a guest), `lia_in` (the day she moved in), `lia_shut` (she clammed up).
// Set here, read in station.ts: `lia_will_destroy`, `lia_will_finish`, `lia_betrayed`, `lia_kept_reel`, `lia_turned_away`.
// Set in station.ts, read here: `station_lia_knew`, `station_read_operator`, `station_reel_cut`, `station_lia_heard`.

/** The wind-up radio is in the house. */
const radio = any(has('windup_radio'), shelf('windup_radio'), feature('radio'));
/** Layer 2: she lives here, and not on her first day. */
const living = [npcIs('lia', 'home'), since('lia_in', '>=', 1), at('cabin')];
const maria = noflag('lia_named');

const reveal = [set('lia_named'), set('know_station'), note('station_ecou'), note('lia_real'), discover('station')];
const moveIn = [npcTo('lia', 'join'), stamp('lia_in'), bondUp('lia', 5), inc('lia_trust'), remember('lia', 'You asked her to live here.')];
/** Sent away the first time: she waits in the trees and asks once more. */
const sendAway = [set('lia_turned_away'), setv('guest:lia', 0), inc('lia_trust', -2), later('lia.second_ask', 2)];
/** Sent away for good: she goes up toward the ridge, alone. */
const goesUp = [set('lia_turned_away'), npcTo('lia', 'leave')];
const NO_BED = 'There is no bed for her. A second bunk or a sleeping loft would make room.';

const movedOn = `"Understood." She does not plead. She turns and walks back to the trees, and sits down just inside them, where she can still see your chimney.`;

const letIn: Choice = { label: 'Let her in', fx: [npcTo('lia', 'meet'), talk('lia')] };

export const npc: NpcDef = {
  id: 'lia',
  name: 'Lia Marin',
  short: 'Maria',
  role: 'Stranger in a city coat',
  desc: `A woman of about thirty-five in a good grey city coat that the forest has ruined. Quick, careful hands. She listens to a room before she looks at it, and sits where she can see the door.`,
  traits: ['competent', 'guarded', 'precise', 'undecided'],
  likes: ['coffee', 'copper_wire', 'clockwork', 'cigarettes', 'music'],
  dislikes: ['tuica'],
  jobs: ['mend', 'watch', 'water', 'cook'],
  best: 'mend',
  keepsake: 'book_poems',

  keeper: {
    pro: 'her',
    if: [npcIs('lia', 'home'), flag('lia_named'),
      any(noflag('lia_decided'), flag('station_reel_cut'), flag('lia_kept_reel'), flag('lia_betrayed'))],
    ask: `"A fire in an empty house, a long way from that station." Lia turns it over the way she turns everything over. "That suits me. Which house?"`,
    agree: `"I'll keep it properly." She buttons the ruined grey coat to the neck. "A log at set hours, written down. Somebody in this valley should keep a schedule again."`,
    line: `Lia sits by the fire with a notebook on her knee. Down one page, in a neat column, she has written the time of every log.`,
    greet: [
      { t: `"You came all this way." Lia closes her notebook on her pencil. "Sit. It has had its log. I write the times down."` },
    ],
  },

  greet: [
    { if: [firstTalk('lia'), flag('lia_turned_away')], t: `She stops inside the door and looks round the room once: window, door, fireplace, the hatch in the floor. She sits where she can see the door. "Maria," she says again, in case you have forgotten. She waits for your name.` },
    { if: [firstTalk('lia')], t: `She stops inside the door and looks round the room once, slowly: the window, the door, the fireplace, the hatch in the floor. Then she sits where she can see the door. "Thank you. I am Maria." She waits for your name.` },
    { if: [since('lia_shut', '<', 2)], t: `"If this is about that night, I am busy." She does not look up from her work.` },
    { if: [at('station')], t: `"Talk quietly," she says. "Everything carries in here."` },
    { if: [npcIs('lia', 'companion')], t: `"Keep your voice down out here." She watches the trees while you talk.` },
    { if: [npcIs('lia', 'met'), not(npcIs('lia', 'guest'))], t: `"Once more, then," she says, and sits where she can see the door, the same as before.` },
    { if: [npcIs('lia', 'guest'), since('lia_guest', '>=', 1)], t: `She is on the bench with her coat already buttoned, ready to go if you tell her to.` },
    { if: [injured()], t: `"You are hurt." She fetches water and a clean rag before you can say anything. "Sit. Talk while I look at it."` },
    { if: [flag('lia_saw_badge'), maria], t: `"You read my pass," she says, before you can begin. "Go on, then. Ask."` },
    { if: [flag('lia_secret'), afterDark(), at('cabin')], t: `She is sitting with her feet near the fire, the way she sat that night. She sees you notice, and she does not move them.` },
    { if: [flag('romance_lia'), afterDark()], t: `"There you are." She moves along the bench to make room for you.` },
    { if: [npcIs('lia', 'home'), lastTalk('lia', '>=', 4)], t: `"I wondered when you would sit down," she says. "You have been busy, or you have been avoiding me. I could not tell which."` },
    { if: [flag('lia_turned_away'), npcIs('lia', 'home'), talks('lia', '<=', 4)], t: `"You sent me away once," she says. "I keep waiting for you to do it again." She is only half joking.` },
    { if: [bond('lia', '<', 0)], t: `She answers without looking up. "What is it?"` },
    { if: [flag('lia_named')], t: `Lia looks up from what she is mending. "Yes?"` },
    { t: `She looks up from what she is mending, and waits for you to speak.` },
  ],

  // Closing a talk with her while she has nowhere to sleep leads into her question; a guest asks it plainly the morning after.
  bye: [
    { label: 'Leave it there', if: [npcIs('lia', 'met'), not(npcIs('lia', 'guest'))], goto: 'lia.stay' },
    { label: 'Leave it there', if: [npcIs('lia', 'guest'), since('lia_guest', '>=', 1)], goto: 'lia.stay_on' },
    { label: 'Leave it there' },
  ],

  topics: [
    // ---- the memo, read against the Hush (journal link): the silence came before her key
    { label: 'Tell her the silence came before the playback', id: 'answer_first', once: true,
      if: [...living, flag('lia_secret'), flag('know_answer_first'), has('station_memo')],
      text: `You put the memorandum down and tell her: the silence began before the reel was played. She reads the line about answering. "So something was asking first." She folds the memo very small. "Then I didn't start it. I answered it." She is easier.`,
      fx: [bondUp('lia', 6), inc('lia_trust'), st('mind', 3), remember('lia', 'You showed her the silence came before her key.')] },
    // ---- layer 1: the first talks
    { label: `Tell her you can't remember your name`, id: 'noname',
      text: `You open your mouth and nothing comes. "You did not get as far as the first letter," she says. "Most people manage one." She does not push. "Then I will not ask again. Names are trouble." She means her own.` },
    { label: 'Ask what she can mend', id: 'mend',
      text: [
        { if: [flag('lia_named')], t: `"Anything with a spring in it. Tape decks. Receivers. Four kilometres of cable along the ridge." She does not have to stop herself now. "That was the job."` },
        { t: `"Lamps. Locks. Clocks. Anything with a spring in it, and..." She stops. "And lamps." She has said lamps twice. She was about to say something else.` },
      ] },
    { label: 'Ask where she is from', id: 'from',
      text: [
        { if: [flag('lia_named')], t: `"Cluj. I came up for the station job four years ago." She is quiet a moment. "My aunt Maria really did live in the village. I went down on Sundays. I have not been to her house since."` },
        { t: `"Bistrița. I was visiting an aunt up the valley when it happened." It sounds practised. When you ask which village, she says "up the valley" again, and asks if she should put another log on.` },
      ] },
    { label: 'Ask how she found the cabin', id: 'found',
      text: [
        { if: [v('notches', '>=', 3)], t: `"I followed your smoke." Then she asks you something. "How long have you been up here?" You show her the notches cut in the doorframe. She counts them under her breath, then looks at you properly for the first time.` },
        { t: `"I followed your smoke." Then she asks you something. "How long have you been up here?" You start to answer and stop, because you do not know. She sees that, and looks at you properly for the first time.` },
      ] },

    // ---- small talk, once she is staying
    { label: 'Ask how she is getting on', id: 'how',
      if: [at('cabin'), any(npcIs('lia', 'home'), npcIs('lia', 'guest')), not(firstTalk('lia'))],
      text: [
        { if: [keeps('lia')], t: `"Regular." She shows you the notebook: a log every few hours, in a neat column. "It helps to have something that has to be done on time."` },
        { if: [injured()], t: `"Better than you." She looks at how you are sitting. "Keep still. I will see to the fire."` },
        { if: [wx('snow', 'blizzard')], t: `"I like the snow," she says, watching it come down past the window. "It is the right kind of quiet. Nothing carries."` },
        { if: [wx('storm', 'gale'), flag('lia_tell_masts')], t: `She keeps looking up at the roof. "Mast four will be down in this," she says. She is not thinking about your roof.` },
        { if: [flag('station_reel_cut')], t: `"I sleep through the night now," she says. She still sounds surprised by it.` },
        { if: [flag('station_lia_heard')], t: `"Quiet," she says, and touches her temple. "Properly quiet, in here." She says nothing more about the tape, and you do not ask.` },
        { if: [flag('lia_goal'), noflag('lia_decided')], t: `"I keep thinking about the reel," she says. "Nine more minutes of tape, sitting on that deck." She has not decided anything, and it is wearing on her.` },
        { if: [flag('romance_lia')], t: `"Better than I have any right to be." She leans her shoulder into yours for a moment.` },
        { if: [residents('>=', 3)], t: `"It is getting crowded by the fire." She has moved her things to the corner nearest the door. She does not mind the company. She likes to know where the door is.` },
        { if: [bond('lia', '<', 0)], t: `"Fine." She has her coat on indoors, buttoned. She has not emptied her pockets, and she sees you notice.` },
        { t: `"Warm. Quiet." She turns a screw a quarter-turn and listens to the hinge. "The good kind of quiet. There are kinds. Ignore me."` },
      ] },
    { label: 'Ask what she thinks the Hush was', id: 'hush', if: [maria, not(firstTalk('lia'))],
      text: `"Pressure, probably. Like your ears on a mountain road." She does not believe it, and she is not trying very hard to make you believe it either.` },

    // ---- who she is: proof opens it, a guess does not
    { label: 'Put her pass on the table', id: 'pass', if: [...living, maria, flag('lia_pass_taken'), has('station_badge')], goto: 'lia.confront',
      text: `You lay the card down between you, her photograph up. She looks at it for a long time. Then she puts down her screwdriver, handle toward you.` },
    { label: 'Put the station pass on the table', id: 'pass2', if: [...living, maria, noflag('lia_pass_taken'), has('station_badge')], goto: 'lia.confront',
      text: `You lay the card down between you. She turns it over with one finger. "Level two. Outer door, canteen, tape store," she says, and stops. She has read it out like a list of doors she walked through every day.` },
    { label: 'Put the memorandum on the table', id: 'memo', if: [...living, maria, has('station_memo')], goto: 'lia.confront',
      text: `She reads the first line and stops. In the margin, among forty sets of initials, her finger goes to two letters: L.M. She takes it away again, too late.` },
    { label: 'Call her by the name on her pass', id: 'card', if: [...living, maria, flag('lia_saw_badge')], goto: 'lia.confront',
      text: `"Lia." She goes still. Then she puts down her screwdriver, handle toward you. "So you did read it."` },
    { label: 'Ask how she knew her way round the station', id: 'knew', if: [...living, maria, flag('station_lia_knew')], goto: 'lia.confront',
      text: `"Lucky guesses." You wait. She knows they were not guesses, and she knows that you know.` },
    { label: 'Ask if the name L. Marin means anything to her', id: 'operator', if: [...living, maria, flag('station_read_operator')], goto: 'lia.confront',
      text: `She is threading a needle. She misses the eye, tries again, and misses again. "Where did you read that?"` },
    { label: 'Tell her the aunt story does not hold', id: 'aunt', if: [...living, maria, said('lia', 'from')],
      text: `"Then do not hold it." She goes back to the hinge she is mending. "I carry water and I mend your lamp. You are owed that. Not my family." She does not say another word to you for an hour.`,
      fx: [bondUp('lia', -3), inc('lia_trust', -1), remember('lia', 'You called her a liar before you could prove it.')] },
    { label: 'Show her the newspaper clipping', id: 'clipping', if: [...living, has('clipping')],
      text: [
        { if: [flag('lia_named')], t: `She looks at the men round the drill rig, all looking down the hole. "That is the chief, second from the left. He wanted his report." She hands it back quickly. She does not want to hold it.` },
        { t: `"Everyone knew about the survey. It was in all the papers." She hands it back by one corner. Her voice has not changed at all. She is not as calm as she sounds.` },
      ] },

    // ---- layer 2: only once she lives here
    { label: 'Ask if she is sleeping at all', id: 'sleep', if: [...living],
      text: `She was ready for a different question. "Two hours. Three. I wake when the house ticks." She stops. "Nobody has asked me that in a while." She is grateful, and does not know what to do with it.`,
      fx: [inc('lia_trust'), bondUp('lia', 3)] },
    { label: 'Ask what she is looking at on the ridge', id: 'masts', if: [...living, maria, daylight(), not(wx('fog', 'mist'))],
      text: `She is at the window. "Mast four has lost a guy wire. It will come down the first time it blows hard." Then she hears herself. "You can see them from the road," she says, too quickly. She is covering a slip.`,
      fx: [set('lia_tell_masts'), note('lia_masts')] },
    { label: 'Wind the radio while she is in the room', id: 'radio', if: [...living, maria, radio], time: 5,
      text: `At the first hiss her back goes stiff. She crosses the room and turns the dial two clicks without looking. "Not there. Anywhere but forty-one on the short wave. Please." She does not say why.`,
      fx: [snd('static'), set('lia_tell_radio'), note('lia_radio'), tense(3)] },
    { label: 'Ask about the book she put on the shelf', id: 'book', if: [...living, shelf('book_poems')],
      text: `"Eminescu. It was my mother's." She takes it down, and it falls open at the same page it always does. "The spine cracked there when I was nine. I read that one until it gave."` },

    // ---- after she has told you who she is
    { label: 'Tell her you still have no name', id: 'noname2', if: [flag('lia_named'), said('lia', 'noname')],
      text: `"Still nothing?" She thinks about it. "You can have Maria if you like. I am finished with her." She is joking, mostly. Then, seriously: "It will come back. Or it will not, and you will still be here."` },
    { label: 'Ask what the Hush really was', id: 'hush2', if: [flag('lia_named')],
      text: `"An instrument fault. We fed the shaft its own echo, and the needles said silence. Then the room said it." She shrugs. "A wrong reading that the world agreed with. A priest would hate that. It has no sin in it."`,
      fx: [set('know_hush'), note('the_hush'), bondUp('lia', 2)] },
    { label: 'Ask her about mast four', id: 'mast4', if: [flag('lia_named'), flag('lia_tell_masts')],
      text: `"I tied that guy wire myself, in August, and badly. I meant to go back up." She almost smiles. "If it is down, that is my fault. It is a small fault. I can live with that one."` },
    { label: 'Ask her about the radio', id: 'net', if: [flag('lia_named'), at('cabin'), radio],
      text: [
        { if: [said('lia', 'radio')], t: `"Forty-one on the short wave was the station's own net. That is why." She keeps her hand away from the dial. "If you hear a steady tone there, something up there still has power. If you hear a voice, turn it off."` },
        { t: `"Forty-one on the short wave, just left of the red mark. That was the station's own net." She keeps her hand away from the dial. "A steady tone there means something still has power. A voice, turn it off."` },
      ],
      fx: [set('lia_tell_radio')] },
    { label: 'Ask about her pass', id: 'givepass', once: true, if: [flag('lia_named'), noflag('got_badge'), bond('lia', '>=', 20)],
      text: `She works the card out of her coat lining. "Level two. Outer door, canteen, tape store. Not the shaft room." She holds it out. "If you go up without me, at least go in by the gate."`,
      fx: [give('station_badge'), set('got_badge'), inc('lia_trust'), remember('lia', 'She gave you her station pass.')] },
    { label: 'Ask what she actually wants', id: 'wants', if: [flag('lia_named')],
      text: [
        { if: [flag('got:echo_reel')], t: `"To go back in. To finish what was started, or to end it." She will not look at the steel can you brought out of there. "I want numbers before I decide. My ears are no good to me now."` },
        { t: `"To go back in. Reel 9 is still on the deck, stopped part-way. Somebody has to decide what to do with it." She frowns. "I want numbers first. My ears are no good to me now."` },
      ],
      fx: [set('lia_goal'), note('lia_wants')] },
    { label: 'Offer to find parts for a level meter', id: 'meter', if: [flag('lia_goal'), noflag('lia_meter'), at('cabin')],
      needs: [has('copper_wire', 2), has('spring')], hint: 'She needs two lengths of copper wire and a spring.',
      text: `She builds a level meter from a cigar tin and your wire, with her tongue between her teeth. The needle jumps when you speak. "There. Now I can stop trusting my ears."`,
      fx: [take('copper_wire', 2), take('spring'), set('lia_meter'), inc('lia_trust'), bondUp('lia', 8), remember('lia', 'You found the parts for her meter.')] },
    { label: 'Ask what the meter says', id: 'reading', if: [flag('lia_meter'), noflag('lia_reading'), at('cabin')],
      text: `She walks the needle round the room. It drops to nothing over the fireplace. "Fire is loud. This reads like a hole." She taps the glass. "That is not a fault. I built this one myself."`,
      fx: [set('lia_reading'), tense(3), st('mind', -2)] },
    { label: 'Ask what she will do with the reel', id: 'reel_d', goto: 'lia.decide_destroy',
      if: [flag('lia_reading'), bond('lia', '>=', 30), noflag('lia_decided'), v('lia_trust', '>=', 4), at('cabin')],
      text: `She has been waiting for you to ask, and she has her answer ready.` },
    { label: 'Ask what she will do with the reel', id: 'reel_f', goto: 'lia.decide_finish',
      if: [flag('lia_reading'), bond('lia', '>=', 30), noflag('lia_decided'), v('lia_trust', '<', 4), at('cabin')],
      text: `She answers at once. She has been arguing with herself about this for weeks.` },

    // ---- the secret: who was on the board that night
    { label: 'Ask who was on the board that night', id: 'board', goto: 'lia.board',
      if: [flag('lia_named'), said('lia', 'wants'), noflag('lia_secret'), since('lia_shut', '>=', 2), at('cabin')],
      text: `"Whoever was on the roster." She gets up to put a stick on the fire that does not need one. She does not want to talk about it.` },
    { label: 'Ask what keeps her awake', id: 'dream', if: [flag('lia_secret'), said('lia', 'sleep')],
      text: [
        { if: [flag('station_reel_cut')], t: `"Nothing, since we cut the reel." She sounds surprised. "I sleep like a stone. I had forgotten how."` },
        { if: [flag('station_lia_heard')], t: `"I dream the end of the tape," she says. "It is very quiet. I do not mind it now."` },
        { t: `"The board. Every lamp on it green, and my hand going down on the key." She is quiet for a moment. "Then I wake up and check that the fire is lit."` },
      ] },

    // ---- what she teaches
    { label: 'Ask what she can teach you', id: 'teach', once: true, if: [...living, bond('lia', '>=', 15)],
      text: `She strings tin lids on a length of cord in a few minutes. "A trip line. Anything that walks into it rattles the tins. You hear a rattle, not a voice. I prefer rattles."`,
      fx: [learn('bell_wire_make'), bondUp('lia', 2)] },
    { label: 'Ask her how to build a storm lantern', id: 'lantern', was: 'Ask her about your lantern', once: true, if: [...living, bond('lia', '>=', 35)],
      text: `She draws it in charcoal on the fireplace stone: a tin, a wick, a glass, a baffle. "A draught is only air that has not been told where to go," she says. "So tell it."`,
      fx: [learn('storm_lamp_make'), bondUp('lia', 2)] },

    // ---- things you do together
    { label: 'Make coffee for the two of you', id: 'coffee', daily: true,
      if: [at('cabin'), any(npcIs('lia', 'home'), npcIs('lia', 'guest')), not(firstTalk('lia'))],
      needs: [has('coffee'), fire('>', 12)], hint: 'You need coffee, and the fire lit to boil the water.',
      text: [
        { if: [flag('lia_named')], t: `She holds the cup in both hands and breathes the steam before she drinks. "We had a machine in the canteen," she says. "This is better." For a while she is not watching the door.` },
        { t: `She holds the cup in both hands and breathes the steam before she drinks. "Real coffee," she says. For a while she is not watching the door.` },
      ],
      fx: [take('coffee'), st('mind', 4), bondUp('lia', 3)] },
    { label: 'Read to her from the poems', id: 'poems', daily: true, time: 30,
      if: [said('lia', 'book'), npcIs('lia', 'home'), at('cabin'), shelf('book_poems'), bond('lia', '>=', 15)],
      text: [
        { if: [flag('romance_lia')], t: `You read with her head on your shoulder. Halfway down the cracked page she stops you and says the rest from memory, slowly, with her eyes shut.` },
        { if: [flag('lia_named')], t: `You read the cracked page. She says the last verse along with you, eyes shut. "My mother read it to me exactly that badly," she says. She means it kindly.` },
        { t: `You read the cracked page aloud, badly. She does not correct you. At the last verse her lips move with yours, and she turns away so you will not see her eyes.` },
      ],
      fx: [st('mind', 5), tense(-4), bondUp('lia', 3)] },
    { label: 'Hum the A with her', id: 'hum', daily: true, if: [flag('lia_hummed'), npcIs('lia', 'home'), at('cabin')],
      text: `Two voices on one note. It wavers, beats, and then locks, and for a moment the whole room rings with it. "Still flat," she says. She is pleased.`,
      fx: [st('mind', 3), tense(-3), bondUp('lia', 1)] },
    { label: 'Sit up with her by the fire', id: 'sit', daily: true, time: 30, if: [flag('romance_lia'), npcIs('lia', 'home'), at('cabin'), afterDark()],
      text: [
        { if: [wx('snow', 'blizzard')], t: `Snow ticks against the window. She tucks her cold feet under your leg and tells you about the station cook, who sang while he worked and could not hold a tune.` },
        { t: `She sits with her back against your knees and tells you about the station cook, who sang while he worked and could not hold a tune. She laughs, telling it.` },
      ],
      fx: [st('mind', 4), st('rest', 3), tense(-4), bondUp('lia', 2)] },
    { label: 'Stay up with her', id: 'stayup', once: true, time: 60,
      if: [npcIs('lia', 'home'), at('cabin'), flag('lia_named'), bond('lia', '>=', 50), noflag('romance_lia'), afterDark()],
      text: `The fire burns down to embers. She takes your hand and turns it over, the way she checks a part for faults. "No," she says. "Sound." She does not give it back.`,
      fx: [set('romance_lia'), st('mind', 10), tense(-8), bondUp('lia', 10), inc('lia_trust', 2), remember('lia', 'You stayed up, and she kept your hand.')] },
  ],

  scenes: [
    // ---- moving in: she asks when her first talk closes
    { id: 'lia.stay',
      text: [
        { if: [not(roomFor())], t: `She gets up when you do. "I can see there is no bed for me. A night or two on the floor by your fire, that is all I am asking. I will mend what is broken."` },
        { t: `She gets up when you do. "I know what I am asking. A night or two by your fire. I will mend what is broken, and I will not touch your food without asking."` },
      ],
      choices: [
        { label: 'Tell her she can stay a night or two', goto: 'end',
          text: `She lets out a breath. "Two nights." She takes her coat off for the first time and hangs it on the peg by the door, lining to the wall.`,
          fx: [npcTo('lia', 'guest', 2), stamp('lia_guest'), later('lia.stay_ends', 3), bondUp('lia', 3), inc('lia_trust'), remember('lia', 'You gave her a night or two by the fire.')] },
        { label: 'Ask her to live here', needs: [roomFor()], hint: NO_BED, goto: 'end',
          text: `"Live here." She says it back to you, as if checking the words. "You do not know anything about me." You tell her that is true of everyone up here. She nods. She is too tired to argue.`,
          fx: moveIn },
        { label: 'Tell her no', if: [noflag('lia_turned_away')], goto: 'end', text: movedOn,
          fx: [...sendAway, remember('lia', 'You heard her out, and then sent her away.')] },
        { label: 'Tell her no again', if: [flag('lia_turned_away')], goto: 'end',
          text: `She nods once. "Then I will stop asking." She goes out across the clearing and uphill, not down to the village: up, toward the ridge. She does not look back.`,
          fx: [...goesUp, remember('lia', 'You sent her away twice.')] },
      ] },

    // ---- the morning after a guest night: the question, plainly
    { id: 'lia.stay_on',
      text: `She has her coat over her arm. "I said a night or two. I would like to know which, and what comes after."`,
      choices: [
        { label: 'Ask her to live here', needs: [roomFor()], hint: NO_BED, goto: 'end',
          text: `"Live here." She hangs the coat back on the peg, lining to the wall. "Then I had better start on that hinge."`,
          fx: moveIn },
        { label: 'Ask her to stay another night', goto: 'end',
          text: [
            { if: [not(roomFor())], t: `"One more night on the floor, then." She looks at the corner where a bed would go. "There is no bed for me here. We both know that."` },
            { t: `"One more night." She does not ask why you will not say more. She hangs the coat back on the peg.` },
          ],
          fx: [npcTo('lia', 'guest', 1), stamp('lia_guest'), later('lia.stay_ends', 2)] },
        { label: 'Tell her it is time she went', goto: 'end',
          text: `"All right." She puts the coat on and does up every button. "Thank you for the nights. I mean it." She goes out across the clearing and up toward the ridge, not down the valley.`,
          fx: [...goesUp, remember('lia', 'You sent her on after two nights.')] },
      ] },

    // ---- who she is
    { id: 'lia.confront',
      text: `"Go on, then." Her voice is level. She has pushed her chair back from the table, so that she can stand up fast if she has to.`,
      choices: [
        { label: 'Ask her real name, quietly',
          text: `"Lia. Lia Marin. Sound technician, Station Ecou, up past the masts." She says it as if it hurts. "Maria was my aunt. That part was nearly true."`,
          fx: [...reveal, inc('lia_trust', 2), bondUp('lia', 6), remember('lia', 'You asked her name instead of accusing her.')] },
        { label: 'Tell her you know she is from the station',
          text: `"Then you know more than is good for you." A long breath. "Lia Marin. Technician. The station is above the masts, where the maps show only trees. Now you can decide what to do about me."`,
          fx: [...reveal] },
        { label: 'Call her a liar and demand all of it',
          text: `She gives you the facts like a report: Lia Marin, Station Ecou, above the masts. Nothing more. "You wanted all of it. That is all of it you get by shouting."`,
          fx: [...reveal, inc('lia_trust', -2), bondUp('lia', -8), remember('lia', 'You shouted the truth out of her.')] },
        { label: 'Let it go for now',
          text: `You let it go. She picks the screwdriver back up. Her hand is not quite steady on it.` },
      ] },

    // ---- the secret
    { id: 'lia.board',
      text: `She stays crouched at the fireplace with her back to you. "Why does it matter who?"`,
      choices: [
        { label: 'Press her', if: [any(bond('lia', '>=', 45), flag('station_read_operator'))], goto: 'lia.board_told',
          text: [
            { if: [bond('lia', '<', 45)], t: `"The archive book names the operator," you tell her. She stops with a stick in her hand. "Then you already know." She sits down across from you.` },
            { t: `She stays with her back to you for a long time. Then she sits down across from you. "Me," she says.` },
          ] },
        { label: 'Press her', if: [bond('lia', '<', 45), noflag('station_read_operator')], goto: 'end',
          text: `"I said no." She takes her coat from the peg and goes outside. She does not come back in for an hour, and when she does she will not look at you.`,
          fx: [bondUp('lia', -4), stamp('lia_shut'), remember('lia', 'You pushed her about the board before she was ready.')] },
        { label: 'Let it go',
          text: `You let it go. She goes on feeding the fire one stick at a time, long after it needs it.` },
      ] },
    { id: 'lia.board_told',
      text: `"The memo said playback suspended. The chief said run it once more, quietly, for his report. So I pressed the key." She keeps her voice level. "Nine minutes later they all stood up at once. I stayed in my chair."`,
      onEnter: [set('lia_secret'), note('lia_shift'), inc('lia_trust'), remember('lia', 'She told you whose hand was on the key.')],
      choices: [
        { label: 'Ask why she stayed in her chair',
          text: `"My feet were on the little paraffin heater under the desk. Nobody else's were." She almost laughs. "That is the whole reason. Ask a priest what it means. I would like to know."`,
          fx: [bondUp('lia', 3)] },
        { label: `Tell her the order was the chief's`,
          text: `"It was my hand." She is not asking you to forgive her. She wanted one person to know, and now one person does.`,
          fx: [bondUp('lia', 5)] },
        { label: 'Sit with her and say nothing', time: 30,
          text: `You sit. After a while she leans her shoulder against yours. The fire burns down, and neither of you gets up to feed it.`,
          fx: [bondUp('lia', 6), st('mind', 2)] },
      ] },

    // ---- what she decides about Reel 9 (station.ts acts on it)
    { id: 'lia.decide_destroy',
      text: `"I wanted to finish it, to hear what answers. That was the scientist in me." She looks round the room: the fire, the bench, the door. "I have lost the habit. Reel 9 gets cut, like the others."`,
      onEnter: [set('lia_decided'), set('lia_will_destroy'), note('lia_choice')],
      choices: [
        { label: 'Tell her you will go with her', once: true,
          text: `"I know. That is why I can." She puts a cassette in your hand. "My own tape of that night. Nine minutes. Keep it. Somebody should remember what nothing sounds like."`,
          fx: [give('hush_recording'), bondUp('lia', 8), st('mind', 4), remember('lia', 'You said you would go up to the station with her.')] },
        { label: 'Ask if she is sure', once: true,
          text: `"No. I am never sure. I am decided. That is a different thing." She presses a cassette into your hand. "That night, as I taped it. Keep it away from me."`,
          fx: [give('hush_recording'), bondUp('lia', 4)] },
      ] },
    { id: 'lia.decide_finish',
      text: `"I finish the playback. Nine more minutes of tape. A question went down that shaft and nobody stayed for the answer." Her eyes are bright and very tired. "I would rather know than be safe."`,
      onEnter: [set('lia_decided'), set('lia_will_finish'), note('lia_choice')],
      choices: [
        { label: 'Tell her that is how it started', once: true,
          text: `"Yes." She does not pretend otherwise. She takes a cassette from her coat and sets it on the table between you. "My tape of that night. Listen to it, and then tell me you do not want to know."`,
          fx: [give('hush_recording'), bondUp('lia', -3), tense(4)] },
        { label: 'Say nothing', once: true,
          text: `She nods as if you had agreed. That night she leaves a cassette on your bed, unlabelled, with a strip of plaster where the label should be.`,
          fx: [give('hush_recording'), tense(4)] },
      ] },
  ],

  leaveIf: [bond('lia', '<', -25)],
  leaveText: `Her bed is made up tight. The hinge she was mending is finished and oiled. She has taken her coat and nothing of yours.`,
};

export const encounters: Encounter[] = [
  // ---- she arrives: the holes in her story are there to be seen
  { id: 'lia.arrival', trig: 'cabin', cat: 'human', beats: ['curiosity', 'unease'], w: 8, once: true, visit: 'door',
    when: [day('>=', 12), npcIs('lia', 'unknown'), noflag('lia_turned_away'), phase('morning', 'afternoon')],
    door: `A woman of about thirty-five in a long city coat and town shoes, out at the edge of the clearing. No pack. Her empty hands are held out from her sides.`,
    text: `A woman stands at the edge of the clearing, her empty hands held out from her sides. A long city coat, torn at the hem. Town shoes. No pack. "Maria," she calls. "I am alone. I can mend things."`,
    choices: [
      { label: 'Wave her over', goto: 'lia.arrival_door',
        text: `She crosses the clearing in a straight line, glancing once at your chimney and once up at the ridge. At the door she wipes her shoes on the step, as if she had come visiting.` },
      { label: 'Call out and ask what she is doing up here', goto: 'lia.arrival_door',
        text: `"Walking," she calls back. "I was visiting family up the valley, and then all this." She comes closer while she talks, slowly, keeping her hands where you can see them.` },
      { label: 'Tell her to move on', text: movedOn, fx: sendAway },
    ],
    sub: [
      { id: 'lia.arrival_door',
        text: `Up close she is about thirty-five, with a split lip and a good watch she has not thought to hide. Her shoes are splitting. "Which way is the road down?" she asks. "And the masts. Which way are the masts?"`,
        choices: [
          { label: 'Point out the path down the valley', goto: 'lia.arrival_last',
            text: `"Thank you." She does not look where you are pointing. She looks up at the ridge instead, and then back at your door.` },
          { label: 'Ask what masts she means', goto: 'lia.arrival_last',
            text: `"The tall ones on the ridge. You can see them from the road." She says it too quickly, and then she wishes she had not asked.` },
          { label: 'Ask if they are radio masts', goto: 'lia.arrival_last',
            text: `"They are not radio..." She stops. "I would not know what they are." She goes quiet after that and looks at the ground. She knows exactly what they are.` },
          { label: 'Tell her you have a radio, if she wants news', if: [radio], goto: 'lia.arrival_last',
            text: `"No," she says. Then, more gently: "No. Thank you." She has gone quiet and pale. She does not want to hear anything that comes out of a radio.` },
        ] },
      { id: 'lia.arrival_last',
        text: `"I have been walking a week," she says. A week, with no pack and no food. Her coat is muddy at the hem, but it has no burrs on it, and it does not smell of smoke. "I can pay in work."`,
        choices: [
          letIn,
          { label: 'Ask her to turn out her pockets first', goto: 'lia.arrival_pockets',
            text: `She turns out two pockets without a word: a screwdriver, a pencil stub, a paper of plasters. Her left hand stays flat against the inside of her coat. There is something in the lining she will not show you.` },
          { label: 'Tell her to move on', text: movedOn, fx: sendAway },
        ] },
      { id: 'lia.arrival_pockets',
        text: `"That is all I have," she says. It is not, and she knows you know it. She waits on the step for you to decide.`,
        choices: [
          { label: 'Let her in', fx: [npcTo('lia', 'meet'), bondUp('lia', -2), remember('lia', 'You made her turn out her pockets on the doorstep.'), talk('lia')] },
          { label: 'Tell her to open her coat as well',
            text: `"No." She steps back off the doorstep. "I came to work, not to be searched." She buttons the coat to her chin and walks back to the trees without looking round.`,
            fx: sendAway },
          { label: 'Tell her to move on', text: movedOn, fx: sendAway },
        ] },
    ] },

  // ---- sent away once, she asks once more
  { id: 'lia.second_ask', trig: 'cabin', cat: 'human', beats: ['curiosity', 'relief'], w: 0, once: true, expire: 12, visit: 'door',
    when: [flag('lia_turned_away'), any(npcIs('lia', 'unknown'), npcIs('lia', 'met')), not(npcIs('lia', 'guest')), phase('morning', 'afternoon')],
    door: `The woman in the city coat, by your woodpile. Her hands are in her pockets and her face is grey with cold.`,
    text: [
      { if: [talks('lia', '>=', 1)], t: `Maria is at your woodpile again. She has restacked it, bark side up, and fixed the loose latch on your door with a bent nail. "I am asking once more," she says. "After that I will stop."` },
      { t: `The woman from the treeline is at your woodpile. She has restacked it, bark side up, and fixed the loose latch on your door with a bent nail. She stands by the pile, grey with cold, and does not ask for anything.` },
    ],
    choices: [
      { label: 'Let her in', fx: [npcTo('lia', 'meet'), bondUp('lia', -2), remember('lia', 'You turned her away once, and then let her in.'), talk('lia')] },
      { label: 'Give her food and send her on', needs: [hasTag('preserved')], hint: 'Something that keeps, for the road.',
        text: `She takes it in both hands. "The latch will hold till spring." Then she goes uphill, not down to the village: up, toward the ridge. She knows exactly where she is going.`,
        fx: [takeTag('preserved', 1), ...goesUp, st('mind', -2)] },
      { label: 'Send her on',
        text: `She nods once and goes uphill. Not down to the village: up, toward the ridge. She does not look back.`,
        fx: [...goesUp, st('mind', -4)] },
    ] },

  // ---- a guest whose nights ran out before anyone asked her the question
  { id: 'lia.stay_ends', trig: 'cabin', cat: 'human', beats: ['curiosity'], w: 0, once: true, expire: 12,
    when: [npcIs('lia', 'met'), not(npcIs('lia', 'guest'))],
    text: `Maria is by the door with her coat buttoned to the neck. "My nights are up," she says. "I will go now, unless you have something else to tell me."`,
    choices: [
      { label: 'Ask her to live here', needs: [roomFor()], hint: NO_BED,
        text: `"Live here." She says it back to you, as if checking the words. Then she unbuttons the coat and hangs it on the peg, lining to the wall.`,
        fx: moveIn },
      { label: 'Ask her to stay another night',
        text: [
          { if: [not(roomFor())], t: `"One more night on the floor, then." She looks at the corner where a bed would go. "There is no bed for me here. We both know that."` },
          { t: `"One more night." She does not ask why you will not say more. She unbuttons the coat.` },
        ],
        fx: [npcTo('lia', 'guest', 1), stamp('lia_guest'), later('lia.stay_ends', 2)] },
      { label: 'Let her go',
        text: `"Thank you for the nights. I mean it." She goes out across the clearing and up toward the ridge, not down the valley.`,
        fx: [...goesUp, remember('lia', 'You let her go when her nights were up.')] },
    ] },

  // ---- she was left with nowhere to sleep (an old save, or a lost follow-up): she comes back to ask
  { id: 'lia.returns', trig: 'cabin', cat: 'human', beats: ['curiosity', 'relief'], w: 2, once: true,
    when: [npcIs('lia', 'met'), not(npcIs('lia', 'guest')), noflag('lia_turned_away'), since('lia_guest', '>=', 4), phase('morning', 'afternoon')],
    text: `Maria is at the edge of the clearing again, in the same city coat. She does not come any closer. "I am still here," she calls. "I wanted you to know that."`,
    choices: [
      { label: 'Wave her over', fx: [talk('lia')] },
      { label: 'Tell her to move on', text: movedOn, fx: sendAway },
    ] },

  // ---- the wet coat: what is in the lining
  { id: 'lia.wet_coat', trig: 'cabin', cat: 'human', beats: ['curiosity', 'discovery'], w: 5, once: true,
    when: [npcIs('lia', 'home'), since('lia_in', '>=', 1), maria, noflag('lia_saw_badge'), noflag('lia_pass_taken'), bond('lia', '>=', 5),
      wx('drizzle', 'rain', 'downpour', 'storm', 'snow', 'blizzard'), phase('morning', 'afternoon'), fire('>', 12)],
    text: [
      { if: [feature('well'), up('well_windlass')], t: `Maria comes in soaked, with a full bucket. She drops her wet coat over the bench and goes straight back out to the well for a second one.` },
      { t: `Maria comes in soaked, with an armful of wood. She drops her wet coat over the bench and goes straight back out to the woodpile for more.` },
    ],
    choices: [
      { label: 'Hang her coat by the fire to dry', goto: 'lia.coat',
        text: `The lining is torn at the hem, and something stiff has slipped down inside it. You work it out: a laminated card with her photograph on it.` },
      { label: 'Leave it where she dropped it',
        text: `You leave it. When she comes back in she shakes it out and hangs it on the peg herself, lining to the wall.` },
    ],
    sub: [
      { id: 'lia.coat',
        text: [
          { if: [feature('well'), up('well_windlass')], t: `STAȚIA DE CERCETĂRI ACUSTICE «ECOU». Access level 2. The photograph is hers. The name under it is not Maria: it is Lia Marin. Outside, the well rope creaks. You have a minute, perhaps less.` },
          { t: `STAȚIA DE CERCETĂRI ACUSTICE «ECOU». Access level 2. The photograph is hers. The name under it is not Maria: it is Lia Marin. Outside, she is still at the woodpile. You have a minute, perhaps less.` },
        ],
        choices: [
          { label: 'Put it back and say nothing',
            text: `You push the card back through the torn lining and hang the coat to steam. When she comes in she checks the lining with one glance. She knows someone has touched it. She says nothing either.`,
            fx: [set('lia_saw_badge'), inc('lia_trust')] },
          { label: 'Keep the card',
            text: `It goes into your pocket. That night she turns her coat inside out twice, without a word, and then sits looking at you across the fire. She asks nothing.`,
            fx: [give('station_badge'), set('got_badge'), set('lia_pass_taken'), inc('lia_trust', -2), bondUp('lia', -5), remember('lia', 'Her pass went missing from her coat.')] },
          { label: 'Hand it to her when she comes in',
            text: `She takes it, reads her own name, and breathes out. "You could have kept that." She does not explain. That evening, for the first time, she empties her coat pockets onto the shelf.`,
            fx: [set('lia_saw_badge'), inc('lia_trust', 2), bondUp('lia', 6), remember('lia', 'You handed her pass back to her.')] },
        ] },
    ] },

  // ---- a quiet one
  { id: 'lia.test_tone', trig: 'cabin', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 3, once: true,
    when: [npcIs('lia', 'home'), since('lia_in', '>=', 1)],
    text: [
      { if: [flag('lia_named')], t: `Lia is mending a hinge and humming one note, steady as a wire. "Four hundred and forty. A," she says, when she sees you listening. "We tuned everything to it. Habit."` },
      { t: `Maria is mending a hinge and humming one note, perfectly steady, for a very long time. When she sees you listening she stops, embarrassed, as if you had caught her at something.` },
    ],
    choices: [
      { label: 'Hum it with her',
        text: `Two voices on one note. It wavers, beats, and then locks. She laughs, a real laugh, surprised out of her. "You are flat. Everybody is flat."`,
        fx: [set('lia_hummed'), st('mind', 5), tense(-5), bondUp('lia', 4), inc('lia_trust')] },
      { label: 'Ask her to stop',
        text: `"Of course." She works in silence after that. She is hurt, and she tries not to show it.`,
        fx: [bondUp('lia', -2)] },
    ] },

  // ---- she takes the reel in the night
  { id: 'lia.betrayal', trig: 'night', cat: 'human', beats: ['suspense', 'unease'], w: 9, once: true,
    when: [npcIs('lia', 'home'), has('echo_reel'), v('lia_trust', '<=', 1), noflag('lia_will_destroy')],
    text: [
      { if: [woke()], t: `A cold draught wakes you. The door is on the latch and her bed is empty. Reel 9 is gone. On the table, folded small: "I am sorry. I have to hear the end of it. Lia."` },
      { t: `You doze off in your chair, and wake to the door on the latch and her bed empty. Reel 9 is gone. On the table, folded small: "I am sorry. I have to hear the end of it. Lia."` },
    ],
    onEnter: [snd('creak'), tense(8), set('lia_betrayed'), set('lia_named'), note('lia_took_reel')],
    choices: [
      { label: 'Go after her tracks now', risk: 'uncertain', time: 90,
        outcomes: [
          { w: 6, mods: [{ if: [hasTag('light')], mul: 2 }],
            text: `You catch up with her at the ford, the can held against her chest. She looks at you, then at the water. She sets Reel 9 down on a stone and walks on up the slope without it. You pick it up.`,
            fx: [npcTo('lia', 'leave'), st('warmth', -10), st('rest', -10), remember('lia', 'She took the reel, then left it on a stone for you.')] },
          { w: 4,
            text: [
              { if: [wx('snow', 'blizzard')], t: `Her tracks go up toward the ridge and into blown snow. You stand there until your feet stop hurting, and then you turn back. The reel has gone with her.` },
              { t: `Her tracks go up toward the ridge, and you lose them under the firs. You search until your hands are numb, then turn back. The reel has gone with her.` },
            ],
            fx: [take('echo_reel'), set('lia_kept_reel'), npcTo('lia', 'leave'), st('warmth', -14), st('rest', -10), st('mind', -6)] },
        ] },
      { label: 'Let her go',
        text: `You shut the door and sit down in her place by the fire. The hinge she mended does not make a sound.`,
        fx: [take('echo_reel'), set('lia_kept_reel'), npcTo('lia', 'leave'), st('mind', -8)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'lia_masts', tab: 'question', title: 'Mast four',
    text: `Maria knows the masts on the ridge by number. Mast four has lost a guy wire, she says. Nobody told her they were numbered.` },
  { id: 'lia_radio', tab: 'question', title: 'Forty-one',
    text: `She asked me to keep the radio off forty-one on the short wave, just left of the red mark. She would not say why.` },
  { id: 'lia_real', tab: 'person', title: 'Lia Marin',
    text: `"Maria" is Lia Marin, a sound technician at Station Ecou, up past the masts. Maria was her aunt's name.` },
  { id: 'lia_wants', tab: 'person', title: 'What Lia wants',
    text: `Lia wants to go back into the station. Reel 9 stopped part-way. She has not decided whether to finish the playback or cut the tape.` },
  { id: 'lia_shift', tab: 'fact', title: 'The hand on the key',
    text: `Lia was on the board the night of the Hush. The playback was suspended. The chief told her to run it once more for his report, and she pressed the key.` },
  { id: 'lia_choice', tab: 'fact', title: 'Lia has decided',
    text: `Lia has made up her mind about Reel 9. I think the way she has been treated here had something to do with which way.` },
  { id: 'lia_took_reel', tab: 'fact', title: 'The note on the table',
    text: `She left in the night with Reel 9. "I am sorry. I have to hear the end of it." She signed it Lia.` },
];
