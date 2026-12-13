import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  afterDark, any, armed, awake, bond, bondUp, cue, day, die, dmg, firstTalk, flag, give, goHome, has, hasTag, hurt,
  injured, lastTalk, later, learn, mark, noflag, not, note, npc as npcIs, npcTo, phase, remember, residents, roomFor,
  said, season, set, setv, since, snd, st, stamp, take, takeTag, talk, talks, tense, unset, up, waitUntil, woke, wx,
  keeps,
} from '../../engine/dsl';

// Dorin, the hunter in the wire.
// Flags set here: dorin_wounded (carried home, the wire cut not yet dressed), dorin_waiting (he is at the cabin and
// wants an answer: does he live here or go), dorin_hide (told "not now" once; went back to his hide),
// dorin_robbed, dorin_left (walked away from him in the wire), dorin_killed (read by bogdan.ts),
// refused_wounded (read by ilinca.ts), refused_wounded_seen (Ilinca, walking with you, saw it; read by ilinca.ts),
// dorin_dog_told / _seen / _fed / _bait / _home (his dog, Brumă), dorin_steadied (he calms the house, so resident
// arguments come less often), dorin_secret (the fourth cartridge and Ilie's coat; read by simion.ts).
// Days (stamp/since): dorin_leg (freed from the wire), dorin_came (came to the cabin to heal), dorin_asked (asked to
// stay one more night), dorin_taught (his last lesson: one a day), dorin_shut (pressed about the case too soon).
// Read from elsewhere: people_has_dog (people.ts). Proof item: antler_tine (opens the white stag story).

export const npc: NpcDef = {
  id: 'dorin',
  name: 'Dorin',
  short: 'Dorin',
  role: 'Hunter',
  desc: `A man in his forties, broad and heavy, unshaven, in a patched brown hunting coat. He talks in short, blunt lines, and he hates being helped.`,
  traits: ['abrasive', 'capable', 'proud', 'loyal once earned'],
  likes: ['tuica', 'tobacco', 'cigarettes', 'meat', 'cartridge', 'whetstone'],
  dislikes: ['book', 'music'],
  jobs: ['trap', 'wood', 'watch', 'fish', 'rest'],
  best: 'trap',
  keepsake: 'antler',

  keeper: {
    pro: 'him', argue: 'dorin.keep_argue',
    if: [noflag('dorin_waiting'), noflag('dorin_wounded'), noflag('dorin_robbed'), noflag('dorin_left')],
    ask: `He grunts. "Fine. Which house?"`,
    agree: `"I'll go. Don't come checking on me every day." He shoulders his pack. He is pleased, and would sooner die than say so.`,
    fx: [],
    line: `Dorin sits by the fire with his bad leg stretched out and his rifle against the wall, cleaning a snare wire. The fire is built high.`,
    greet: [
      { t: `"You again." Dorin does not get up. "Fire's in. Has been every night. Sit down if you're staying."` },
    ],
  },

  greet: [
    { if: [firstTalk('dorin'), flag('dorin_wounded')],
      t: `He lowers himself onto your bench with the bad leg straight out. The rag round his boot is filthy. "Warm," he says. It is as near as he comes to thanks. He taps his chest. "Dorin. And you? What do they call you?"` },
    { if: [firstTalk('dorin'), npcIs('dorin', 'guest')],
      t: `He lowers himself onto your bench and stretches the dressed leg toward the hearth. He looks round the room: the door, the window, you. "Dorin," he says, and taps his chest. "And you? What do they call you?"` },
    { if: [firstTalk('dorin'), npcIs('dorin', 'met')],
      t: `He stays at the edge of the clearing, leaning on the staff. He looks at you properly for the first time. "I know your smoke. I do not know your name. What do they call you?"` },
    { if: [firstTalk('dorin')],
      t: `Dorin sits with his back to the wall, where he can see the door. He looks at you a while before he speaks. "So. What do they call you?"` },
    { if: [since('dorin_shut', '<', 2)],
      t: `He keeps his eyes on the knife he is honing. He has not forgotten that you pushed him about the case, and he is not ready to talk about it.` },
    { if: [injured()],
      t: `He looks you up and down. "You look bad. Sit down before you fall down." He pushes the bench toward you with his boot.` },
    { if: [npcIs('dorin', 'guest'), since('dorin_came', '<', 3)],
      t: `He is on your bench with the bad leg stretched out. "Still here," he says. He thinks you may be tired of him by now.` },
    { if: [npcIs('dorin', 'home'), lastTalk('dorin', '>=', 4)],
      t: `"Days under one roof, and not a word from you." He keeps his eyes on his knife. He minds more than he will say.` },
    { if: [flag('dorin_dog_home'), phase('evening', 'night')],
      t: `Brumă is asleep across his boots. Dorin lifts one hand to you, slowly, so as not to wake her.` },
    { if: [wx('snow', 'blizzard')],
      t: `He is at the window, watching the snow come down. "Good," he says. "By tomorrow everything that walks will leave a mark."` },
    { if: [bond('dorin', '<', 0)],
      t: `He looks up when you come over, then back down at the knife he is honing. He has nothing to say to you.` },
    { if: [bond('dorin', '>=', 30)],
      t: `"There you are." He moves his things off the bench so you can sit. From Dorin, that is a welcome.` },
    { if: [phase('dawn', 'morning')],
      t: `He is at the table, rubbing fat into his boots. He nods at you and goes on working.` },
    { t: `Dorin looks up from the knife he is honing. "Well?"` },
  ],

  bye: [
    { label: 'Leave him to rest the leg', if: [npcIs('dorin', 'guest'), since('dorin_came', '<', 3)],
      text: `He grunts and settles the leg more comfortably.` },
    { label: 'Ask whether he is staying', if: [npcIs('dorin', 'met'), flag('dorin_waiting'), since('dorin_asked', '>=', 1)], goto: 'dorin.stay' },
    { label: 'Ask what he means to do now', if: [npcIs('dorin', 'met'), not(npcIs('dorin', 'guest')), noflag('dorin_waiting')], goto: 'dorin.stay' },
    { label: 'Leave him to it' },
  ],

  topics: [
    // ---- layer 1: the leg, your name, his brother, his dog
    { id: 'leg', label: 'Ask how the leg is', if: [any(flag('dorin_wounded'), since('dorin_leg', '<', 5))],
      text: [
        { if: [bond('dorin', '<', 0)], t: `"Attached." He turns his shoulder to you and goes on honing his knife. He does not want your questions.` },
        { if: [flag('dorin_wounded')], t: `"It stinks. You have a nose." He lifts the rag. The cut is red and puffy at the edges. He wants it cleaned, and he will not ask you to do it.` },
        { if: [since('dorin_leg', '<', 2)], t: `"It holds." A minute later, to the floor: "It hurts. That is how I know it is still mine." It is nearly a joke.` },
        { if: [since('dorin_leg', '<', 4)], t: `"It itches. That is healing. My mother said so, and she was wrong about most things." He scratches round the dressing and nearly smiles.` },
        { t: `"Nearly sound." He stands on it to show you, and only winces a little. "Two more days and I could walk to the ridge."` },
      ] },
    { id: 'dress', label: 'Dress his leg properly', if: [flag('dorin_wounded')],
      needs: [hasTag('bandage')], hint: 'A bandage, or at least a boiled rag.', time: 30,
      text: `The wire went in to the bone. He swears steadily through all of it, at the wire, at you, at God, and holds perfectly still. "You have done that before," he says. You do not know if you have.`,
      fx: [takeTag('bandage'), unset('dorin_wounded'), bondUp('dorin', 8), remember('dorin', 'You cleaned and dressed the wire cut.')] },
    { id: 'name', label: 'Tell him you cannot remember your name',
      text: `"Good." He says it flatly, and he means it. "Then nothing out there can call you by it." It is the first kind thing he has said to you.`,
      fx: [bondUp('dorin', 2)] },
    { id: 'brother', label: 'Ask if he has people',
      text: [
        { if: [flag('dorin_secret')], t: `"Ilie." He says the name and stops. "You know the rest now. That is enough. Do not make me say it twice."` },
        { t: `"A brother. Ilie. Younger than me, and the better shot, though I never told him so." He looks away. "He walked, the night the sound stopped. Like the rest." He says nothing more about Ilie.` },
      ] },
    { id: 'dog', label: 'Ask what he was doing out there',
      text: `"Looking for my dog. Brumă. A grey bitch with one white forefoot. She ran when the sound went." He glares at you. "Dogs do not walk into the trees. So she is out there somewhere."`,
      fx: [set('dorin_dog_told'), note('dorin_dog')] },

    // ---- small talk: comes back only when there is something new to say
    { id: 'how', label: 'Ask how he is getting on', if: [talks('dorin', '>=', 2)],
      text: [
        { if: [keeps('dorin')], t: `"Fine." He looks at the fire he has built too high. "Quiet out here. I like it quiet. Bring me cartridges if you have any spare."` },
        { if: [bond('dorin', '<', 0)], t: `"Fine." He does not look up. That is all you will get from him today.` },
        { if: [injured()], t: `"Better than you." He looks you over, slowly. "Eat, sleep, keep warm. That is all I know about doctoring, and it is usually enough."` },
        { if: [npcIs('dorin', 'guest'), since('dorin_came', '<', 3)], t: `"Bored." He glares at the leg. "I have counted the boards in your roof twice. I do not want to count them again."` },
        { if: [flag('dorin_dog_home')], t: `"Good." He scratches Brumă behind the ear without looking down. "She eats more than I do. That is how it should be."` },
        { if: [wx('snow', 'blizzard')], t: `"Good." He nods at the window. "Snow shows everything that walks. By tomorrow I will know what comes round this house in the dark."` },
        { if: [flag('dorin_dog_told')], t: `"I keep looking at the treeline for her." He shrugs. "A grey dog in a grey wood. I will not see her until she wants me to."` },
        { if: [flag('dorin_steadied'), residents('>=', 2)], t: `"Fine." He sounds surprised by it. "Nobody has moved my boots in a week, and I have not shouted at supper. Do not tell anyone."` },
        { if: [npcIs('dorin', 'home'), residents('>=', 2)], t: `"Crowded." He says it to the floor. "Too many voices in one room. I keep my mouth shut. Mostly."` },
        { if: [npcIs('dorin', 'home'), not(hasTag('meat'))], t: `"Hungry." He says it plainly. "There is not a scrap of meat in this house. I will set more wire."` },
        { t: `"Well enough." He holds up his knife, oiled and sharp. "This is in order. I am in order. That is enough to be going on with."` },
      ] },

    // ---- layer 2: the wire, the Hush, the rifle
    { id: 'wire', label: 'Ask whose snare it was', if: [any(said('dorin', 'leg'), talks('dorin', '>=', 2))],
      text: `"Not mine. I use brass, pegged low, for hare. That was telephone wire at knee height, on a path only people use." He spits. "Somebody is trapping for something that walks on two legs."`,
      fx: [tense(3), note('dorin_wire')] },
    { id: 'hush', label: 'Ask what he thinks the Hush was', if: [said('dorin', 'brother')],
      text: [
        { if: [flag('dorin_secret')], t: `"Weather," he says again. He does not believe it now, and he can see that you know it. "Weather does not wear a coat."` },
        { t: `"Pressure. Before an avalanche the dogs lie down. The deer left the valley two days before it; I saw the tracks, all going one way." He scowls. "Animals knew, so it was weather. No angels. No machines."` },
      ],
      fx: [bondUp('dorin', 1)] },
    { id: 'rifle', label: 'Ask about the rifle', if: [talks('dorin', '>=', 2), bond('dorin', '>=', 10)],
      text: `"My father's. The stock cracked on a boar in '61, and he never mended it. He said it kept him careful." He counts three rounds onto his knee. As he puts them away, you see an empty case in his breast pocket.` },

    // ---- his goal: the dog
    { id: 'dog_news', label: 'Tell him about the grey dog', if: [flag('dorin_dog_seen'), noflag('dorin_dog_bait')],
      needs: [hasTag('meat')], hint: 'He will want meat to put out for her.',
      text: `He is on his feet before you finish. "White foot? Which foot?" He takes the meat from you and sets it on a flat stone at the edge of the clearing. "She will not come to a call. She comes to patience."`,
      fx: [takeTag('meat'), set('dorin_dog_bait'), bondUp('dorin', 6), later('dorin.dog_returns', 3), remember('dorin', 'You brought him word of Brumă.')] },
    { id: 'dog_sit', label: 'Sit with him and the dog', daily: true, time: 30, if: [flag('dorin_dog_home'), npcIs('dorin', 'home')],
      text: `Brumă sleeps across his feet, twitching in a dream. Dorin talks to her in a low voice he never uses on people. He sees you listening, and he does not stop.`,
      fx: [st('mind', 4), tense(-4), bondUp('dorin', 1)] },
    { id: 'yellow_dog', label: 'Ask about the dog you bought', if: [flag('people_has_dog'), talks('dorin', '>=', 2)],
      text: `He runs a hand down the yellow dog's back, lifts a lip, looks in an ear. "Sheepdog cross. Good feet. Somebody hit him, once." He is gentler with the dog than he is with you.`,
      fx: [bondUp('dorin', 2)] },

    // ---- what he teaches: one lesson a day
    { id: 'teach_snare', label: 'Ask him to show you a snare', once: true,
      if: [said('dorin', 'wire'), bond('dorin', '>=', 5), since('dorin_taught', '>=', 1)],
      text: `"Brass wire. A loop the width of your fist, four fingers off the ground, on a run, not a path." He twists one while he talks. "And you check it every day. An animal in a wire does not wait for your convenience."`,
      fx: [learn('make_snare'), bondUp('dorin', 2), stamp('dorin_taught')] },
    { id: 'teach_smoke', label: 'Ask how he keeps meat', once: true,
      if: [any(said('dorin', 'teach_snare'), flag('learned:make_snare')), bond('dorin', '>=', 10), since('dorin_taught', '>=', 1)],
      text: `"Thin strips and cold smoke. Beech, never pine, unless you like eating a floorboard." He holds his palm flat in the air. "Two days, on a fire low enough to keep your hand over. I show you once."`,
      fx: [learn('smoke_meat'), bondUp('dorin', 2), stamp('dorin_taught')] },
    { id: 'teach_tan', label: 'Ask what he does with the skins', once: true,
      if: [any(said('dorin', 'teach_smoke'), flag('learned:smoke_meat')), bond('dorin', '>=', 20), since('dorin_taught', '>=', 1)],
      text: `"Scrape it clean, salt it, then soak it in bark water. Oak, if you can get it." He flexes a square hand. "Then you work it over a post until your arms hate you. A hide only softens if you keep at it."`,
      fx: [learn('tan_hide'), bondUp('dorin', 2), stamp('dorin_taught')] },

    // ---- the white stag (proof: the pale antler tip)
    { id: 'tine', label: 'Show him the pale antler tip', if: [has('antler_tine'), talks('dorin', '>=', 2)],
      text: [
        { if: [said('dorin', 'borrow')], t: `He is on his feet before you have it out. "Keep that away from my father's rifle. Not in the same pack, not in the same corner." He keeps the table between himself and the antler tip. "Where did you get it?"` },
        { t: `He is on his feet before you have it out. He carries the rifle to the far corner and stands it there, away from the antler tip. "Not near the rifle," he says. "Where did you get that?"` },
      ],
      fx: [tense(2)] },
    { id: 'stag', label: 'Tell him the white stag broke it off at your door', if: [said('dorin', 'tine')],
      text: [
        { if: [flag('dorin_secret')], t: `"Then it knows your door." He sits down slowly. "I shot at it once, at nineteen. It looked at me and walked into the trees." He touches his breast pocket. "So. Twice now something has walked away from me."` },
        { t: `"Then it knows your door." He sits down slowly. "I shot at it once, at nineteen. My father said leave it. I did not leave it." He looks away. "I do not miss. It looked at me and walked into the trees."` },
      ],
      fx: [note('dorin_stag'), bondUp('dorin', 3), remember('dorin', 'He told you about the white stag he shot at when he was nineteen.')] },

    // ---- layer 3: the empty case (trust only)
    { id: 'case', label: 'Ask about the empty case in his pocket', goto: 'dorin.case',
      if: [said('dorin', 'rifle'), noflag('dorin_secret'), since('dorin_shut', '>=', 2)] },

    // ---- living here
    { id: 'others', label: 'Ask what he makes of the others', daily: true, goto: 'dorin.others',
      if: [npcIs('dorin', 'home'), residents('>=', 2), noflag('dorin_steadied')] },
    { id: 'borrow', label: 'Ask to borrow the rifle', once: true,
      if: [said('dorin', 'rifle'), bond('dorin', '>=', 30), npcIs('dorin', 'home'), noflag('dorin_robbed')],
      text: `He works the bolt, checks the breech, and holds the rifle out to you across both palms. "Two rounds. Bring back the brass. And you do not point it at anything you can still talk to."`,
      fx: [give('rifle'), give('cartridge', 2), bondUp('dorin', 3), remember('dorin', 'He put his father\'s rifle in your hands.')] },
    { id: 'snares', label: 'Walk his snare line with him', daily: true, time: 60,
      if: [npcIs('dorin', 'home'), noflag('dorin_wounded'), since('dorin_leg', '>=', 5), phase('dawn', 'morning')],
      outcomes: [
        { w: 1, text: `He checks each wire without a word and resets two that were knocked flat. In the last one there is a hare. He hands it to you to carry home.`,
          fx: [give('raw_meat'), bondUp('dorin', 1)] },
        { w: 1, text: `Every wire is empty. He resets them all and shows you how he hides each peg under the leaves. "Tomorrow," he says. That is all he says for an hour.`,
          fx: [bondUp('dorin', 1)] },
      ] },
    { id: 'live', label: 'Tell him he can live here', if: [npcIs('dorin', 'guest'), talks('dorin', '>=', 2)],
      needs: [roomFor()], hint: 'There is no bed for him. A second bunk or a sleeping loft would make room.',
      text: `"I do not need charity." He looks at his leg, then round the room. "I can pay in meat. That is not charity. That is rent." He holds out his hand, and you shake on it.`,
      fx: [unset('dorin_waiting'), npcTo('dorin', 'join'), bondUp('dorin', 5), remember('dorin', 'You gave him a roof and let him call it rent.')] },
  ],

  scenes: [
    // ---- keeping a hearth: only if it is a post worth holding
    { id: 'dorin.keep_argue',
      text: `"Sit in a dead man's house and feed his fire?" Dorin snorts. "I'm a hunter. Find an old woman."`,
      choices: [
        { id: 'arg_post', label: 'Tell him nobody else could hold a post that far out alone', if: [bond('dorin', '>=', 25)], goto: 'keep.dorin',
          text: `He looks at you to see if you are mocking him. You are not. "No," he says slowly. "Most of them couldn't." He is proud of it, and trying not to show it.` },
        { id: 'arg_post_no', label: 'Tell him nobody else could hold a post that far out alone', if: [bond('dorin', '<', 25)],
          text: `"Flattery." He spits into the fire. "Try me again when you mean it."` },
        { id: 'arg_leg', label: 'Tell him it would rest his leg', goto: 'end',
          text: `"My leg is my business." His face goes hard. He will not talk about it again for a while.`,
          fx: [bondUp('dorin', -4), stamp('keep_shut:dorin')] },
        { id: 'arg_room', label: 'Tell him there would be more room without him', goto: 'end',
          text: `"Then say so plainly." He turns his back on you. He will not talk about it again for a while.`,
          fx: [bondUp('dorin', -4), stamp('keep_shut:dorin')] },
        { id: 'arg_drop', label: 'Let it go', if: [not(keeps('dorin'))], repeat: true, text: `You talk about something else. He grunts, which is thanks.`, again: `You let it go again.` },
      ] },
    // ---- moving in: live here, one more night, or not now
    { id: 'dorin.stay',
      text: [
        { if: [not(roomFor()), since('dorin_asked', '<', 3)], t: `"Still no bed for me, and I will not sleep on your floor again." He ties off his pack. "So I go back to my hide. Unless you have something to say."` },
        { if: [not(roomFor())], t: `"There is no bed for me here. I can count." He nods at the floor by the hearth. "A night on the boards, or I go back to my hide. You say."` },
        { if: [flag('dorin_wounded')], t: `He pulls his trouser leg down over the dirty rag. "It will heal or it will not. Either way I will not lie on your bench for ever." He looks at you. "Do I stay, or do I go?"` },
        { if: [since('dorin_asked', '<', 3)], t: `"I said one night. That was the night." He ties off his pack. "I am not a lodger. Do I live here, or do I go?" He waits, and he does not help you with the answer.` },
        { if: [flag('dorin_hide')], t: `"The hare is rent for the bandage. Paid." He stands square on both legs now. "I asked you once. I am asking again. Do I stay, or do I go?"` },
        { if: [since('dorin_came', '<', 8)], t: `"The leg holds. Three nights of your fire is enough charity." He looks round the room, then at you. "So. I go back to my hide, or I stay. You say."` },
        { t: `He shifts his weight off the bad leg. "My hide is an hour north, and the leg wants a few days off it." He looks away from you. "I can pay in meat. That is not charity. That is rent."` },
      ],
      choices: [
        { label: 'Ask him to live here', needs: [roomFor()], hint: 'There is no bed for him. A second bunk or a sleeping loft would make room.',
          text: `"Rent is meat. I set the wires, and I skin what comes in." He holds out his hand and you shake it. His grip is hard. "And nobody moves my boots."`,
          fx: [unset('dorin_waiting'), npcTo('dorin', 'join'), bondUp('dorin', 5), remember('dorin', 'You asked him to live at the cabin, and he called it rent.')] },
        { label: 'Ask him to stay tonight', if: [since('dorin_asked', '>=', 3)],
          text: [
            { if: [not(roomFor())], t: `"The floor, then." He drops his pack by the hearth. "Tomorrow you tell me properly."` },
            { t: `"One night." He sets his pack down again. "Tomorrow you tell me properly, yes or no. I am not a lodger."` },
          ],
          fx: [set('dorin_waiting'), npcTo('dorin', 'guest'), stamp('dorin_asked'), later('dorin.mended', 1)] },
        { label: 'Tell him not now', if: [noflag('dorin_hide')], goto: 'end',
          text: `He nods once. He expected it. "My hide is an hour north, and I know where your smoke is." He picks up his pack and goes, and he does not look back.`,
          fx: [unset('dorin_waiting'), setv('stay:dorin', 0), setv('guest:dorin', 0), set('dorin_hide'), later('dorin.passing', 5),
            remember('dorin', 'You sent him back to his hide in the forest.')] },
        { label: 'Tell him not now', if: [flag('dorin_hide')], goto: 'end',
          text: `"Then that is twice." He picks up his pack. "I do not ask three times." He goes into the trees, and he does not come by again.`,
          fx: [unset('dorin_waiting'), npcTo('dorin', 'leave'), remember('dorin', 'You sent him away twice. He did not come back.')] },
      ] },

    // ---- the secret: a dodge first; only trust opens it
    { id: 'dorin.case',
      text: `His hand goes to his breast pocket and stays there. "It is a case. Brass. You have seen one before." He looks at you steadily. He does not want to talk about it.`,
      choices: [
        { label: 'Press him', if: [bond('dorin', '>=', 45)], goto: 'dorin.secret',
          text: `You do not look away. After a long time he takes the case out and stands it on the table, next to his live rounds.` },
        { label: 'Press him', if: [bond('dorin', '<', 45)], goto: 'end',
          text: `"I said it is a case." He gets up and goes outside, and he does not come back in for an hour. He will not talk about it for a day or two.`,
          fx: [bondUp('dorin', -4), stamp('dorin_shut')] },
        { label: 'Let it go',
          text: `You let it go. He takes his hand off the pocket, and after a while he starts talking about the weather.` },
      ] },

    { id: 'dorin.secret',
      text: `"When the sound came back, I was at the top field. Something came out of the trees in Ilie's green coat, the one with the torn pocket. It walked like him. It was not him. I fired." He touches the case. "That was the fourth."`,
      onEnter: [set('dorin_secret'), note('dorin_coat')],
      choices: [
        { label: 'Ask if he hit it',
          text: [
            { if: [said('dorin', 'stag')], t: `"I do not miss." His hand closes over the case. "It kept walking, the same as the stag. That is how I know it was not Ilie. That is what I tell myself it proves."` },
            { t: `"I do not miss." His hand closes over the case. "It kept walking. That is how I know it was not Ilie. That is what I tell myself it proves."` },
          ],
          fx: [bondUp('dorin', 6), tense(4), remember('dorin', 'He told you what came out of the trees in his brother\'s coat.')] },
        { label: 'Tell him he could not have known',
          text: `"I knew. That is the thing. I knew, and I still looked at the pocket first." He breathes out. "Do not be kind about it. Just know it. That helps."`,
          fx: [bondUp('dorin', 8), remember('dorin', 'He told you what came out of the trees in his brother\'s coat.')] },
        { label: 'Ask if it might have been his brother', goto: 'end',
          text: `He goes very still. "Every night," he says quietly. "I ask myself that every night. I did not need a second voice asking it." He gets up and goes outside.`,
          fx: [bondUp('dorin', -12), remember('dorin', 'You asked him if it was really Ilie he shot.')] },
      ] },

    // ---- the others at the cabin
    { id: 'dorin.others',
      text: `"They talk from the time they get up to the time they sleep. Who is hiding what, who meant what." He scowls. "And somebody moved my boots." He watches you, to see whose side you take.`,
      choices: [
        { label: 'Tell him they are frightened, same as him',
          text: `"I am not..." He stops and thinks about it. "Fine. Same as me. I will keep my mouth shut at supper." He manages it for most of a supper, which is a start.`,
          fx: [bondUp('dorin', 5), set('dorin_steadied'), remember('dorin', 'You told him the others were frightened too, and he let you.')] },
        { label: 'Tell him to mind his temper under your roof',
          text: `His jaw works. "Your roof." He nods slowly. "That is fair. A man should be told." He is quieter after that. He is not sulking; he is trying.`,
          fx: [bondUp('dorin', 2), set('dorin_steadied'), remember('dorin', 'You told him to mind his temper. He took it.')] },
        { label: 'Agree that they talk too much', once: true,
          text: `"Ha." He claps your shoulder hard enough to hurt. At supper he is sharper with everyone than before. He thinks you are on his side now.`,
          fx: [bondUp('dorin', 3), remember('dorin', 'You agreed that the others talk too much.')] },
      ] },
  ],

  leaveIf: [bond('dorin', '<', -20)],
  leaveText: `Dorin's corner is empty. His pack is gone, and the smell of gun oil is fading. On the table he has left a skinned hare on a board: rent, paid to the last day.`,
};

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ the man in the wire
  { id: 'dorin.snare', trig: 'travel', cat: 'human', beats: ['suspense', 'danger'], w: 7, once: true,
    route: ['forest', 'deep'], when: [day('>=', 6), npcIs('dorin', 'unknown')],
    text: `A man sits against a beech with one leg stretched out wrong. Wire has bitten through his boot. The rifle across his knees comes up to your chest. "That is near enough."`,
    onEnter: [tense(8)],
    choices: [
      { label: 'Show him your empty hands', if: [not(armed(2))], goto: 'dorin.snare_talk',
        text: `You lift your hands and keep still. He looks at them for a long time. "You shiver," he says. "Good. They do not shiver." The muzzle drops an inch.`,
        fx: [npcTo('dorin', 'meet')] },
      { label: 'Lay your weapon on the ground', if: [armed(2)], goto: 'dorin.snare_talk',
        text: `You set it down in the leaves and step back from it. He watches it, not you, then looks at your face. "You shiver. Good. They do not shiver." The muzzle drops an inch.`,
        fx: [npcTo('dorin', 'meet'), bondUp('dorin', 4), remember('dorin', 'You put your weapon down in front of him.')] },
      { label: 'Keep your weapon and talk', if: [armed(2)], goto: 'dorin.snare_talk',
        text: [
          { if: [armed(4)], t: `"Keep it, then. I keep mine." Two rifles, each pointed at the other. You talk to him over the sights, and he does not lower his.` },
          { t: `"Keep it, then. I keep mine." The rifle stays on your chest. You talk to him over the sights, and he does not lower them.` },
        ],
        fx: [npcTo('dorin', 'meet'), bondUp('dorin', -4), tense(3), remember('dorin', 'You kept your weapon in your hand the day you met.')] },
      { label: 'Back away the way you came', if: [not(npcIs('ilinca', 'companion'))],
        text: `He watches you go down the barrel. "Go on, then," he says, not loudly. The wire creaks as he shifts his weight. You hear it for a long way.`,
        fx: [set('refused_wounded'), set('dorin_left'), st('mind', -6)] },
      { label: 'Back away the way you came', if: [npcIs('ilinca', 'companion')],
        text: `Ilinca does not move. "He's hurt. He's caught in that." You keep backing away. After a long moment she follows you, and she does not say another word all the way.`,
        fx: [set('refused_wounded'), set('refused_wounded_seen'), set('dorin_left'), st('mind', -6)] },
    ],
    sub: [
      { id: 'dorin.snare_talk',
        text: [
          { if: [afterDark()], t: `"No names out here after dark. You can have mine indoors." He nods at his boot. "Two nights in this. The peg is behind the tree, and I cannot reach it." His lips are grey. The wire is telephone wire, twisted double.` },
          { t: `"Dorin." He nods at his boot. "Two nights in this. The peg is behind the tree, and I cannot reach it." His lips are grey with cold. The wire is telephone wire, twisted double, set at knee height.` },
        ],
        choices: [
          { label: 'Free him and dress the leg here', time: 50,
            needs: [hasTag('bandage')], hint: 'You need a bandage, or at least a boiled rag.',
            goto: 'dorin.snare_after',
            text: [
              { if: [npcIs('ilinca', 'companion')], t: `Ilinca is on her knees at his boot before you are. You dig out the peg; she unwinds the wire turn by turn and binds the leg with your dressing. He makes one sound, through his teeth.` },
              { t: `You dig out the peg and unwind the wire turn by turn. He makes one sound, through his teeth. The dressing goes dark, then holds.` },
            ],
            fx: [takeTag('bandage'), stamp('dorin_leg'), bondUp('dorin', 12), tense(-6), remember('dorin', 'You cut him out of the wire and dressed the leg.')] },
          { label: 'Free him and help him to the cabin', time: 150,
            text: [
              { if: [npcIs('ilinca', 'companion')], t: `Ilinca takes his other arm, and between you he is only heavy, not impossible. He curses every root by name. At your door he says, "Do not tell anyone I leaned on you."` },
              { if: [any(season('firstsnow', 'winter'), wx('snow', 'blizzard'))], t: `He is as heavy as a wet log and curses every root by name. Twice you both go down in the snow. At your door he says, "Do not tell anyone I leaned on you."` },
              { t: `He is as heavy as a wet log and curses every root by name. Twice you both go down. At your door he says, "Do not tell anyone I leaned on you."` },
            ],
            fx: [stamp('dorin_leg'), stamp('dorin_came'), set('dorin_wounded'), set('dorin_waiting'), npcTo('dorin', 'guest', 3), later('dorin.mended', 3),
              bondUp('dorin', 10), st('rest', -15), st('warmth', -6), remember('dorin', 'You carried him home out of the wire.'), goHome(), talk('dorin')] },
          { label: 'Take the rifle and leave him', if: [not(npcIs('ilinca', 'companion'))], risk: 'risky',
            outcomes: [
              { w: 6, mods: [{ if: [armed(2)], mul: 1.5 }, { if: [armed(4)], mul: 1.5 }],
                text: `His hands are too cold to hold on, and the rifle comes away easily. He does not shout. "I will know your face," he says. "I will know it."`,
                fx: [give('rifle'), give('cartridge', 3), set('refused_wounded'), set('dorin_robbed'), bondUp('dorin', -60),
                  st('mind', -10), remember('dorin', 'You took his rifle and left him in the wire.'), later('dorin.comes_for_it', 6)] },
              { w: 4,
                text: `He lets you get close, then swings the butt into the side of your head. When the trees stop turning, the muzzle is on you again. "Walk."`,
                fx: [hurt('concussion'), st('health', -10), set('refused_wounded'), set('dorin_left'), bondUp('dorin', -40),
                  remember('dorin', 'You tried to take his rifle.')] },
            ] },
          { label: 'Take the rifle and leave him', if: [npcIs('ilinca', 'companion')], risk: 'risky',
            outcomes: [
              { w: 6, mods: [{ if: [armed(2)], mul: 1.5 }, { if: [armed(4)], mul: 1.5 }],
                text: `His hands are too cold to hold on, and the rifle comes away easily. "Don't," Ilinca says, too late. Dorin does not shout. "I will know your face," he says. "I will know it."`,
                fx: [give('rifle'), give('cartridge', 3), set('refused_wounded'), set('refused_wounded_seen'), set('dorin_robbed'), bondUp('dorin', -60),
                  st('mind', -10), remember('dorin', 'You took his rifle and left him in the wire.'), later('dorin.comes_for_it', 6)] },
              { w: 4,
                text: `He lets you get close, then swings the butt into the side of your head. When the trees stop turning, Ilinca is kneeling by you and the muzzle is on you both. "Walk."`,
                fx: [hurt('concussion'), st('health', -10), set('refused_wounded'), set('refused_wounded_seen'), set('dorin_left'), bondUp('dorin', -40),
                  remember('dorin', 'You tried to take his rifle.')] },
            ] },
          { label: 'Leave him there', if: [not(npcIs('ilinca', 'companion'))],
            text: `"So." He lays the rifle back across his knees and looks past you at the trees. "Go, then. Do not look round. I would rather not be watched."`,
            fx: [set('refused_wounded'), set('dorin_left'), bondUp('dorin', -30), st('mind', -8)] },
          { label: 'Leave him there', if: [npcIs('ilinca', 'companion')],
            text: `"So." He lays the rifle back across his knees. Ilinca looks from him to you and says nothing. When you walk on, she follows a few steps behind you, and she does not speak.`,
            fx: [set('refused_wounded'), set('refused_wounded_seen'), set('dorin_left'), bondUp('dorin', -30), st('mind', -8)] },
        ] },
      { id: 'dorin.snare_after',
        text: `He tests the leg and goes white, but he stays on his feet. "I have a hide an hour north. Or..." He does not finish. He will not ask you for anything.`,
        choices: [
          { label: 'Bring him home', time: 120,
            text: `He walks it himself on a cut staff, refusing your arm the whole way and taking it at every stream. At your door he stops and looks the cabin over, roof to step, before he goes in.`,
            fx: [stamp('dorin_came'), set('dorin_waiting'), npcTo('dorin', 'guest', 3), later('dorin.mended', 3), bondUp('dorin', 5), st('rest', -8),
              remember('dorin', 'You brought him home to rest the leg.'), goHome(), talk('dorin')] },
          { label: 'Tell him where the cabin is, if he wants it',
            text: `"I might pass that way." He shoulders the rifle and limps north without a word of thanks. Ten steps on, he lifts one hand without turning round.`,
            fx: [later('dorin.arrives', 3)] },
        ] },
    ] },

  // ------------------------------------------------------------ the leg has healed: the question
  { id: 'dorin.mended', trig: 'dawn', cat: 'human', beats: ['comfort', 'curiosity'], w: 0, once: true, awake: true, expire: 8,
    when: [npcIs('dorin', 'met'), flag('dorin_waiting')],
    text: [
      { if: [woke(), flag('dorin_wounded')], t: `You wake to Dorin swearing under his breath on the bench. He has the rag off his leg. The wire cut is red and swollen.` },
      { if: [woke(), since('dorin_asked', '<', 3)], t: `You wake to find Dorin on the bench with his pack tied and ready at his feet. He has been waiting for you to open your eyes.` },
      { if: [woke()], t: `You wake to the scrape of a boot. Dorin is on the bench, lacing up. He stands, puts his weight on the bad leg, and keeps it there.` },
      { if: [flag('dorin_wounded')], t: `Dorin is on the bench with the rag off his leg, swearing under his breath. The wire cut is red and swollen.` },
      { if: [since('dorin_asked', '<', 3)], t: `Dorin is on the bench with his pack tied and ready at his feet. He has been waiting for you.` },
      { t: `Dorin is on the bench, lacing his boots. He stands, puts his weight on the bad leg, and keeps it there.` },
    ],
    choices: [
      { label: 'Get up and go to him', if: [woke()], goto: 'dorin.stay' },
      { label: 'Go over to him', if: [awake()], goto: 'dorin.stay' },
      { label: 'Dress his leg first', if: [flag('dorin_wounded')], needs: [hasTag('bandage')], hint: 'You have nothing to dress it with.', time: 30,
        goto: 'dorin.stay',
        text: [
          { if: [woke()], t: `You get up, clean the cut and bind it fresh. He watches you work and says nothing. From Dorin, that is thanks.` },
          { t: `You clean the cut and bind it fresh. He watches you work and says nothing. From Dorin, that is thanks.` },
        ],
        fx: [takeTag('bandage'), unset('dorin_wounded'), bondUp('dorin', 6), remember('dorin', 'You dressed the wire cut properly at last.')] },
    ] },

  // ------------------------------------------------------------ he comes by himself
  { id: 'dorin.arrives', trig: 'cabin', cat: 'human', beats: ['relief', 'comfort'], w: 0, once: true, expire: 14, visit: 'yard',
    when: [npcIs('dorin', 'met'), not(npcIs('dorin', 'guest')), noflag('dorin_hide'), phase('dawn', 'morning', 'afternoon', 'dusk')],
    text: `Dorin is at the edge of the clearing, leaning on a staff, with two hares hanging from his belt. "I was passing," he says. Nothing up here is on the way to anywhere. He came to see you.`,
    door: `A big man at the edge of the clearing, leaning on a staff, two hares at his belt. Dorin, from the wire.`,
    choices: [
      { label: 'Ask him in', goto: 'dorin.stay',
        text: `He follows you in and puts the hares on your table. Then he sits down quickly, before the leg gives out under him.`,
        fx: [give('raw_meat', 2), bondUp('dorin', 4)] },
      { label: 'Take the hares and thank him',
        text: `"They are not a present." He unties one and keeps the other. "That one is for the bandage. Now we are square." He does not turn to go yet.`,
        fx: [give('raw_meat'), talk('dorin')] },
    ] },

  // ------------------------------------------------------------ after "not now": one more visit
  { id: 'dorin.passing', trig: 'cabin', cat: 'human', beats: ['comfort', 'relief'], w: 0, once: true, expire: 20, visit: 'door',
    when: [npcIs('dorin', 'met'), not(npcIs('dorin', 'guest')), flag('dorin_hide'), phase('dawn', 'morning', 'afternoon', 'dusk')],
    text: `A skinned hare hangs from your door latch on a twist of brass wire. Dorin is at the edge of the clearing with his rifle on his shoulder, already turning to go.`,
    door: `A skinned hare hangs on your latch. Past it, at the edge of the clearing, Dorin is walking away.`,
    choices: [
      { label: 'Call him back', goto: 'dorin.stay',
        text: `You call out, and he stops. He comes back across the clearing slowly, to give you time to change your mind.`,
        fx: [give('raw_meat')] },
      { label: 'Take the hare and let him go',
        text: `You lift a hand. He lifts his, and goes into the trees. He does not come by again.`,
        fx: [give('raw_meat'), npcTo('dorin', 'leave'), remember('dorin', 'You let him go back to the forest.')] },
    ] },

  // ------------------------------------------------------------ if you robbed him
  // No `visit` tag: the salt guard on night visitors would cancel handing the rifle back.
  { id: 'dorin.comes_for_it', trig: 'night', cat: 'human', beats: ['danger', 'suspense'], w: 0, once: true, expire: 10,
    when: [flag('dorin_robbed'), npcIs('dorin', 'alive')],
    text: [
      { if: [woke()], t: `You wake to a single blow on the door. Not a knock. A voice outside, hoarse and steady: "You have my father's rifle. I have an axe and one good leg. I will have it back, or I will have the door."` },
      { t: `Something strikes the door, once, hard. Not a knock. A voice outside, hoarse and steady: "You have my father's rifle. I have an axe and one good leg. I will have it back, or I will have the door."` },
    ],
    door: `Dorin, on your step. He is thinner than at the beech, and he holds an axe across his body.`,
    onEnter: [snd('crack'), cue('knock'), tense(12)],
    choices: [
      { label: 'Open the door and hand it out, butt first',
        needs: [has('rifle')], hint: 'You no longer have the rifle.',
        text: `He takes it, checks the breech, and holds out his other hand for the rounds. His face is all bone. "I ate bark," he says. Then he goes. He does not look at you again.`,
        fx: [take('rifle'), take('cartridge', 3), npcTo('dorin', 'leave'), tense(-8), remember('dorin', 'You gave the rifle back when he came for it.')] },
      { label: 'Talk to him through the door', risk: 'uncertain',
        outcomes: [
          { w: 6, if: [has('rifle')],
            text: `You tell him you were afraid. A long quiet. "So was I," he says. "Push it out through the window, and I will not come here again." You do. He does not.`,
            fx: [take('rifle'), npcTo('dorin', 'leave'), tense(-6)] },
          { w: 4,
            text: `The axe comes through the top panel. He looks at you through the split, breathing hard. Then he lowers the axe. "Keep it," he says. "It suits you." He goes.`,
            fx: [dmg('door', -25), npcTo('dorin', 'leave'), st('mind', -8), tense(6), mark('axe_panel')] },
        ] },
      { label: 'Keep the door shut and wait', risk: 'risky',
        outcomes: [
          { w: 5,
            text: [
              { if: [up('chopping_block')], t: `He cuts at the door until the frame shows white, then stops. You sit up with your back to the wall until first light. He is gone, and your chopping block lies split in two.` },
              { t: `He cuts at the door until the frame shows white, then stops. You sit up with your back to the wall until first light. He is gone. Axe marks run all down the door.` },
            ],
            fx: [dmg('door', -30), npcTo('dorin', 'leave'), st('mind', -8), waitUntil(6)] },
          { w: 5,
            text: `He breaks the window instead and is half through it before you reach him. A short, ugly scramble in the dark. He leaves with a cut face. So do you.`,
            fx: [dmg('windows', -30), hurt('cut'), st('health', -10), npcTo('dorin', 'leave'), st('mind', -8)] },
        ] },
      { label: 'Go out with the rifle raised', risk: 'desperate',
        needs: [has('rifle'), has('cartridge')], hint: 'You would need the rifle and a round for it.',
        outcomes: [
          { w: 4,
            text: `He looks at the muzzle of his own rifle, and at you. "No," he says, tired. "You will not." He turns his back and limps off into the dark. He is right. You do not.`,
            fx: [npcTo('dorin', 'leave'), st('mind', -10)] },
          { w: 4,
            text: [
              { if: [any(season('firstsnow', 'winter'), wx('snow', 'blizzard'))], t: `The shot is enormous. He sits down in the snow as if someone had asked him to, and does not get up. In the morning you will have to bury him, when the ground allows.` },
              { t: `The shot is enormous. He sits down on the step as if someone had asked him to, and does not get up. In the morning you will have to bury him.` },
            ],
            fx: [take('cartridge'), npcTo('dorin', 'die'), st('mind', -15), tense(10), snd('crack'), set('dorin_killed')] },
          { w: 2,
            text: [
              { if: [any(season('firstsnow', 'winter'), wx('snow', 'blizzard'))], t: `You hesitate. He does not. Only the axe handle reaches you, but it is enough, and the snow is very soft to lie down in.` },
              { t: `You hesitate. He does not. Only the axe handle reaches you, but it is enough. You go down on your own step and do not get up.` },
            ],
            fx: [die('Killed at your own door by a man you robbed.')] },
        ] },
    ] },

  // ------------------------------------------------------------ if you walked away
  { id: 'dorin.found', trig: 'travel', cat: 'human', beats: ['unease', 'discovery'], w: 8, once: true,
    route: ['forest', 'deep'],
    when: [flag('dorin_left'), noflag('dorin_robbed'), day('>=', 30), season('winter', 'thaw'), npcIs('dorin', 'alive')],
    text: [
      { if: [season('thaw')], t: `The beech again. The thaw has uncovered him. He is still sitting against the trunk, the rifle across his knees, his hat pulled down over his eyes. The wire has rusted red.` },
      { t: `The beech again. Snow has drifted against him up to the chest. He is still sitting against the trunk, the rifle across his knees, his hat pulled down over his eyes.` },
    ],
    onEnter: [npcTo('dorin', 'die'), st('mind', -4)],
    choices: [
      { label: 'Bury him as well as the ground allows', time: 90,
        needs: [hasTag('dig')], hint: 'You need something to dig with.',
        text: [
          { if: [flag('dorin_dog_home')], t: `A shallow grave, and stones over it. In his breast pocket: a tuft of grey dog hair folded in paper, and one empty cartridge case. You tuck the paper under the top stone, and take the rifle and his three rounds.` },
          { t: `A shallow grave, and stones over it. In his breast pocket: a dog's collar with a brass tag, BRUMĂ, its buckle torn, and an empty cartridge case. You hang the collar on the beech and take the rifle and his three rounds.` },
        ],
        fx: [st('mind', 4), st('rest', -12), give('rifle'), give('cartridge', 3), note('dorin_buried')] },
      { label: 'Take the rifle and go',
        text: `It comes out of his hands easily. Three rounds in his coat pocket. He had three chances to end the waiting, and he kept them all.`,
        fx: [give('rifle'), give('cartridge', 3), st('mind', -6)] },
      { label: 'Walk on',
        text: `You go round by the other side of the path. It adds ten minutes. You know you will add those ten minutes every time you come this way.`,
        fx: [st('mind', -4)] },
    ] },

  // ------------------------------------------------------------ the dog
  { id: 'dorin.dog_tracks', trig: 'travel', cat: 'wild', beats: ['curiosity', 'discovery'], w: 6, once: true,
    route: ['forest', 'water', 'deep'],
    when: [flag('dorin_dog_told'), npcIs('dorin', 'home'), noflag('dorin_dog_seen')],
    text: [
      { if: [season('firstsnow', 'winter')], t: `Dog tracks in the snow by the stream, fresh, one print lighter than the other three. Further up, under the roots of a fallen spruce, something grey lies watching you, its chin on its paws.` },
      { t: `Dog tracks in the mud by the stream, fresh, one print lighter than the other three. Further up, under the roots of a fallen spruce, something grey lies watching you, its chin on its paws.` },
    ],
    onEnter: [cue('eyes')],
    choices: [
      { label: 'Crouch and keep still',
        text: `A thin grey bitch with one white forefoot. She lets you look. When you shift your weight, she is gone uphill without a sound.`,
        fx: [set('dorin_dog_seen'), st('mind', 3), note('dorin_dog_seen')] },
      { label: 'Leave food and back away',
        needs: [hasTag('meat')], hint: 'Some meat would do it.',
        text: `You set the meat on a flat stone and walk off twenty paces. She comes for it low to the ground, eats, and watches you the whole time. One white foot. Then she is gone.`,
        fx: [takeTag('meat'), set('dorin_dog_seen'), set('dorin_dog_fed'), st('mind', 4), note('dorin_dog_seen')] },
    ] },

  { id: 'dorin.dog_returns', trig: 'cabin', cat: 'quiet', beats: ['comfort', 'relief'], w: 0, once: true, expire: 10, visit: 'yard',
    when: [npcIs('dorin', 'home'), flag('dorin_dog_bait'), phase('dawn', 'morning', 'afternoon', 'dusk')],
    text: [
      { if: [phase('dusk')], t: `Dorin calls you to the door. A grey shape stands by the flat stone at the edge of the clearing, ribs showing. He starts to say her name, then stops: not outdoors, not this late. He whistles instead, two low notes.` },
      { t: `Dorin calls you to the door. A grey shape stands by the flat stone at the edge of the clearing, ribs showing. Dorin goes very still. He does not call her. He whistles, two low notes.` },
    ],
    onEnter: [snd('whistle')],
    choices: [
      { label: 'Stay back and let him do it', time: 60,
        text: `It takes an hour. She comes the last yard on her belly and puts her nose in his palm. Dorin bends over her and cries without a sound. You look away and leave him alone with it.`,
        fx: [set('dorin_dog_home'), bondUp('dorin', 15), st('mind', 8), tense(-10), remember('dorin', 'Brumă came home because you found her.')] },
      { label: 'Hold out your own hand', time: 30,
        text: [
          { if: [flag('dorin_dog_fed')], t: `She knows your smell from the stone by the stream, and she comes to you first. Dorin snorts. "Bought with a bit of meat. Hussy." He is grinning.` },
          { t: `She shies back to the treeline, and it takes him a long while to whistle her in again. "Next time," he says, not unkindly, "do nothing. You are good at it."` },
        ],
        fx: [set('dorin_dog_home'), bondUp('dorin', 12), st('mind', 6), tense(-8), remember('dorin', 'Brumă came home because you found her.')] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'dorin_wire', tab: 'question', title: 'The telephone-wire snare',
    text: `Dorin says the snare that took his leg was not a hunter's: telephone wire at knee height, on a path only people use.` },
  { id: 'dorin_dog', tab: 'person', title: 'Brumă',
    text: `Dorin's dog Brumă ran on the night of the Hush. Grey, with one white forefoot. He is sure she is alive somewhere in the forest.` },
  { id: 'dorin_dog_seen', tab: 'fact', title: 'A grey dog by the stream',
    text: `I saw a thin grey bitch with one white forefoot, living wild under the roots of a fallen spruce by the stream. Dorin should hear of it.` },
  { id: 'dorin_coat', tab: 'fact', title: 'The green coat',
    text: `On the night of the Hush, Dorin fired his fourth cartridge at something that came out of the trees in his brother Ilie's coat. It kept walking.` },
  { id: 'dorin_buried', tab: 'person', title: 'The man in the wire',
    text: `I found the hunter where I left him and buried him under stones. His dog's collar hangs on the beech.` },
  { id: 'dorin_stag', tab: 'question', title: 'The white stag',
    text: `When he was nineteen, Dorin shot at a white stag at the top field. He says he does not miss. It looked at him and walked into the trees.` },
];
