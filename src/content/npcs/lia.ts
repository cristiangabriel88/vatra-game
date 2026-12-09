import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, bond, bondUp, day, discover, feature, flag, give, has, inc, later, learn, noflag, note,
  npc as npcIs, npcTo, remember, set, snd, st, take, talk, tense, v,
} from '../../engine/dsl';

// She is "Maria" in every line until `lia_named` is set.
// `lia_trust` (var) tips what she decides about the reels: >= 4 she destroys them, below that she finishes the playback.

export const npc: NpcDef = {
  id: 'lia',
  name: 'Lia Marin',
  short: 'Maria',
  role: 'Stranger in a city coat',
  desc: `Thirties, quick hands, a good wool coat ruined by a week of forest. She listens to a room before she looks at it.`,
  traits: ['competent', 'guarded', 'precise', 'undecided'],
  likes: ['coffee', 'copper_wire', 'clockwork', 'cigarettes', 'music'],
  dislikes: ['tuica'],
  jobs: ['mend', 'watch', 'water', 'cook'],
  best: 'mend',
  keepsake: 'book_poems',
  romance: true,

  topics: [
    // ---- how she feels about you
    { label: 'Ask how she is finding it', if: [bond('lia', '<', 0)],
      text: `"Fine." She has her coat on indoors and her bag by her foot. She has not unpacked it, and she sees you see that.` },
    { label: 'Ask how she is finding it', if: [bond('lia', '>=', 0), bond('lia', '<', 30)],
      text: `"Warm. Quiet." She turns a screw a quarter and listens to the hinge. "The good sort of quiet. There are sorts. Ignore me."` },
    { label: 'Ask how she is finding it', if: [bond('lia', '>=', 30)],
      text: `She shifts along the bench so your shoulders touch. "I have stopped counting the exits. For me that is practically a declaration."`,
      fx: [st('mind', 2)] },

    // ---- settling
    { label: 'Tell her she can stay', if: [npcIs('lia', 'met')],
      text: `"I mend things. Lamps, locks, anything with a spring in it. I do not eat much." She says it like a list rehearsed on the road, and only then lets go of the door frame.`,
      fx: [npcTo('lia', 'join'), bondUp('lia', 5), inc('lia_trust'), remember('lia', 'You let her in on the first night.')] },

    { label: 'Ask where she came from', if: [noflag('lia_named')], once: true,
      text: `"Bistrița. I was visiting an aunt up the valley when it happened. Maria. I told you." The aunt has no name and no village. The rest arrives a little too smoothly.`,
      fx: [set('lia_story')] },

    { label: 'Ask if she is sleeping at all', once: true,
      text: `She was ready for a different question. "Two hours. Three. I wake when the house ticks." A pause. "Nobody has asked me that in a while."`,
      fx: [inc('lia_trust'), bondUp('lia', 3)] },

    { label: 'Tell her the aunt story does not hold', if: [flag('lia_story'), noflag('lia_named')], once: true,
      text: `"Then do not hold it." Her face shuts like a case. "I carry water and I fix your lamp. You are owed that. Not my family tree."`,
      fx: [inc('lia_trust', -1), bondUp('lia', -4), remember('lia', 'You called her a liar before you could prove it.')] },

    // ---- tells
    { label: 'Ask what she is looking at on the ridge', if: [noflag('lia_named')], once: true,
      text: `"Mast four has lost a guy wire. It will come down in the first gale." She stops. You had not said there were masts. "You can see them from the road," she says. You cannot.`,
      fx: [set('lia_tell_masts'), note('lia_masts')] },

    { label: 'Wind the radio while she is in the room', if: [any(has('windup_radio'), feature('radio')), noflag('lia_named')], once: true,
      text: `At the first hiss her whole back goes rigid. She crosses the room and turns the dial off the carrier, two clicks, without looking. "Sorry. Headache." Her hand knew exactly where the dial was.`,
      fx: [snd('static'), set('lia_tell_radio'), tense(3)] },

    { label: 'Ask what she thinks the Hush was', if: [noflag('lia_named')], once: true,
      text: `"Pressure, probably. Like ears on a mountain road." She does not believe it and is not trying very hard to make you believe it either.` },
    { label: 'Ask what the Hush really was', if: [flag('lia_named')], once: true,
      text: `"An instrument fault. We fed the shaft its own echo and the needles said silence. Then the room said it. A wrong reading that the world agreed with." She shrugs. "The priest hates that. It has no sin in it."`,
      fx: [set('know_hush'), note('the_hush'), bondUp('lia', 2)] },

    // ---- the coat and the pass
    { label: 'Hang her wet coat by the fire', if: [npcIs('lia', 'home'), bond('lia', '>=', 8), noflag('got_badge'), noflag('lia_named'), noflag('lia_saw_badge')], once: true,
      goto: 'lia.coat',
      text: `The lining is heavier on one side. A stiff card has worked down through a torn pocket. It slides into your hand, laminated, with her photograph on it.` },

    { label: 'Put what you know in front of her', if: [noflag('lia_named'), any(has('station_memo'), flag('got_badge'), flag('lia_saw_badge'))],
      goto: 'lia.confront',
      text: `She sees it in your face before you speak, and puts down the screwdriver carefully, handle toward you.` },

    { label: 'Ask about her pass', if: [flag('lia_named'), noflag('got_badge'), bond('lia', '>=', 20)], once: true,
      text: `She works the card out of her coat lining. "Level two. Outer door, canteen, the tape store. Not the shaft room." She holds it out. "If you go without me, at least go in by the door."`,
      fx: [give('station_badge'), set('got_badge'), inc('lia_trust'), remember('lia', 'She gave you her station pass.')] },

    // ---- useful
    { label: 'Ask what she can teach you', if: [bond('lia', '>=', 15)], once: true,
      text: `She strings tin lids on a wire in the time it takes to boil water. "Trip line. Anything that walks touches it. You hear a rattle and not a voice. I prefer rattles."`,
      fx: [learn('bell_wire_make'), bondUp('lia', 2)] },
    { label: 'Ask her about your lantern', if: [bond('lia', '>=', 35)], once: true,
      text: `She draws it on the fireplace stone in charcoal: a tin, a wick, a glass, a baffle. "Wind is only air that has not been told where to go. Tell it."`,
      fx: [learn('storm_lamp_make'), bondUp('lia', 2)] },

    // ---- her goal: back into the station
    { label: 'Ask what she actually wants', if: [flag('lia_named')], once: true,
      text: `"To go back in. The reels are still on the machine. Reel 9 stopped part-way." She turns her cup. "Somebody has to do something about that. I have not decided what."`,
      fx: [set('lia_goal'), note('lia_wants')] },
    { label: 'Bring her parts for the meter', if: [flag('lia_goal'), noflag('lia_meter')],
      needs: [has('copper_wire', 2), has('spring')], hint: 'Two lengths of copper wire and a spring.',
      text: `She rebuilds a level meter from a cigar tin and your wire, tongue between her teeth. The needle twitches at your voice. "There. Now I can stop trusting my ears."`,
      fx: [take('copper_wire', 2), take('spring'), set('lia_meter'), inc('lia_trust'), bondUp('lia', 8), remember('lia', 'You found the parts for her meter.')] },
    { label: 'Ask what the meter says', if: [flag('lia_meter'), noflag('lia_reading')], once: true,
      text: `She walks the needle round the room. It dips to nothing over the fireplace. "Fire is loud. This one reads like a hole." She taps the glass. "That is not a fault. I built this one myself."`,
      fx: [set('lia_reading'), tense(3), st('mind', -2)] },

    { label: 'Ask what she will do with the reels', if: [flag('lia_reading'), bond('lia', '>=', 30), noflag('lia_decided'), v('lia_trust', '>=', 4)],
      goto: 'lia.decide_destroy',
      text: `She has been waiting for you to ask, and has her answer folded small, like a note passed in class.` },
    { label: 'Ask what she will do with the reels', if: [flag('lia_reading'), bond('lia', '>=', 30), noflag('lia_decided'), v('lia_trust', '<', 4)],
      goto: 'lia.decide_finish',
      text: `She answers at once. People who answer that quickly have been arguing with themselves for weeks.` },

    // ---- the secret
    { label: 'Ask who was on the board that night', if: [flag('lia_named'), bond('lia', '>=', 45)], once: true,
      text: `"Me. The memo said suspended. The chief said run it once more, quietly, for his report. I pressed the key." She looks at her right hand. "Nine minutes later I was the only one in the building sitting down."`,
      fx: [set('lia_secret'), note('lia_shift'), bondUp('lia', 5), inc('lia_trust'), remember('lia', 'She told you whose hand was on the key.')] },

    // ---- closer
    { label: 'Read to her from the poems', if: [npcIs('lia', 'home'), flag('lia_named'), bond('lia', '>=', 40)], once: true, time: 30,
      text: `The spine falls open at one page. You read it badly. She says the last verse along with you, eyes shut. "My mother's page. I cracked that spine when I was nine."`,
      fx: [st('mind', 6), tense(-5), bondUp('lia', 5)] },
    { label: 'Stay up with her', if: [npcIs('lia', 'home'), flag('lia_named'), bond('lia', '>=', 50), noflag('romance_lia')], once: true, time: 60,
      text: `The fire burns down to the colour of her meter lamp. She takes your hand and turns it over as if checking for a fault. "No. Sound." She does not give it back.`,
      fx: [set('romance_lia'), st('mind', 10), tense(-8), bondUp('lia', 10), inc('lia_trust', 2), remember('lia', 'You stayed up, and she kept your hand.')] },
  ],

  scenes: [
    { id: 'lia.coat',
      text: `STAȚIA DE CERCETĂRI ACUSTICE «ECOU». Access level 2. The name under the photograph is not Maria. She is at the well. You have perhaps a minute.`,
      choices: [
        { label: 'Put it back and say nothing',
          text: `You push the card back through the torn pocket and hang the coat to steam. When she comes in she checks the lining with one glance. Nothing shows on her face.`,
          fx: [set('lia_saw_badge'), inc('lia_trust')] },
        { label: 'Keep it',
          text: `It goes into your own pocket. That night she turns her coat inside out twice, quietly, and then sits looking at you over the fire and asks nothing at all.`,
          fx: [give('station_badge'), set('got_badge'), inc('lia_trust', -2), bondUp('lia', -5), remember('lia', 'Her pass went missing from her coat.')] },
        { label: 'Hand it to her when she comes in',
          text: `She takes it, reads her own name, and breathes out. "You could have kept that." She does not explain it. But she unpacks her bag that evening, for the first time.`,
          fx: [set('lia_saw_badge'), inc('lia_trust', 2), bondUp('lia', 6), remember('lia', 'You handed her pass back to her.')] },
      ] },

    { id: 'lia.confront',
      text: `"Go on, then." Her voice is level. Her foot has found the strap of her bag.`,
      choices: [
        { label: 'Ask her real name, quietly',
          text: `"Lia. Lia Marin. Sound technician, Station Ecou, up past the masts." It comes out like a splinter. "Maria was my aunt after all. That part was nearly true."`,
          fx: [set('lia_named'), set('know_station'), note('station_ecou'), note('lia_real'), discover('station'),
            inc('lia_trust', 2), bondUp('lia', 6), remember('lia', 'You asked her name instead of accusing her.')] },
        { label: 'Tell her you know she is from the station',
          text: `"Then you know more than is good for you." A long breath. "Lia Marin. Technician. The station is above the masts, where your maps show trees. Now you can decide about the door."`,
          fx: [set('lia_named'), set('know_station'), note('station_ecou'), note('lia_real'), discover('station')] },
        { label: 'Call her a liar and demand all of it',
          text: `She gives you the facts like a report: Lia Marin, Station Ecou, above the masts. Nothing else. "You wanted it all. That is all of it you get by shouting."`,
          fx: [set('lia_named'), set('know_station'), note('station_ecou'), note('lia_real'), discover('station'),
            inc('lia_trust', -2), bondUp('lia', -8), remember('lia', 'You shouted the truth out of her.')] },
        { label: 'Not now',
          text: `You let it go. She picks the screwdriver back up, and her hand is not quite steady on it.` },
      ] },

    { id: 'lia.decide_destroy',
      text: `"I wanted to finish it. To hear what answers. That was the scientist." She looks round the room, at the people or the places where people sit. "I am out of that habit. The reels burn."`,
      onEnter: [set('lia_decided'), set('lia_will_destroy'), note('lia_choice')],
      choices: [
        { label: 'Tell her you will go with her',
          text: `"I know. That is why I can." She puts a cassette in your hand. "My own recording of that night. Nine minutes. Keep it. Somebody should remember what nothing sounds like."`,
          once: true,
          fx: [give('hush_recording'), bondUp('lia', 8), st('mind', 4), remember('lia', 'You said you would go to the station with her.')] },
        { label: 'Ask if she is sure',
          text: `"No. I am never sure. I am decided. It is a different instrument." She presses a cassette into your hand. "That night, as I taped it. Keep it away from me."`,
          once: true,
          fx: [give('hush_recording'), bondUp('lia', 4)] },
      ] },

    { id: 'lia.decide_finish',
      text: `"I finish the playback. Nine more minutes of tape. A question was asked down that shaft and nobody stayed for the answer." Her eyes are bright and very tired. "I would rather know than be safe."`,
      onEnter: [set('lia_decided'), set('lia_will_finish'), note('lia_choice')],
      choices: [
        { label: 'Tell her that is how it started',
          text: `"Yes." She does not pretend otherwise. She takes a cassette from her coat and sets it on the table between you. "My tape of that night. Listen, and then tell me you do not want to know."`,
          once: true,
          fx: [give('hush_recording'), bondUp('lia', -3), tense(4)] },
        { label: 'Say nothing',
          text: `She nods as if you had agreed. A cassette is left on your pillow that night, unlabelled, with a strip of plaster where the label should be.`,
          once: true,
          fx: [give('hush_recording'), tense(4)] },
      ] },
  ],

  leaveIf: [bond('lia', '<', -25)],
  leaveText: `Her bed is made tight as a hospital's. The hinge she was mending is finished and oiled. She has taken her bag, her coat, and nothing of yours.`,
};

export const encounters: Encounter[] = [
  { id: 'lia.arrival', trig: 'cabin', cat: 'human', beats: ['curiosity', 'unease'], w: 8, once: true,
    when: [day('>=', 12), npcIs('lia', 'unknown')],
    text: `A woman stands at the edge of the clearing with her hands held out from her sides. City coat, city boots, a canvas bag. "Maria," she calls. "I am alone. I can mend things."`,
    choices: [
      { label: 'Wave her in',
        text: `She crosses the clearing in a straight line, glancing once at the chimney, once at the ridge. At the door she wipes her boots, as though this were a visit.`,
        fx: [npcTo('lia', 'meet'), talk('lia')] },
      { label: 'Ask what she is doing out here',
        text: `"Visiting family. Then all this." It almost holds. She has blisters, a split lip, and an expensive watch she has not thought to hide. "I can pay in work."`,
        fx: [npcTo('lia', 'meet'), talk('lia')] },
      { label: 'Tell her to move on',
        text: `"Understood." No pleading. She shoulders the bag and walks back to the treeline, and sits down just inside it, where she can see your smoke.`,
        fx: [set('lia_turned_away'), inc('lia_trust', -2), later('lia.second_ask', 2)] },
    ] },

  { id: 'lia.second_ask', trig: 'manual', cat: 'human', beats: ['curiosity', 'relief'], w: 0, once: true,
    when: [npcIs('lia', 'unknown')],
    text: `The woman from the treeline is at your woodpile. She has restacked it against the wind and wired your loose gate shut. She waits beside it, grey with cold, not asking.`,
    choices: [
      { label: 'Let her in',
        text: `"Maria," she says again, through chattering teeth, as if you might have forgotten. She does not mention the first time. She will not forget it either.`,
        fx: [npcTo('lia', 'meet'), bondUp('lia', -3), talk('lia')] },
      { label: 'Give her food and send her on',
        needs: [has('hardtack')], hint: 'Something that keeps, like hard biscuit.',
        text: `She takes the biscuit with both hands. "The gate will hold till spring." She goes up toward the ridge, toward the masts, like someone who knows the way.`,
        fx: [take('hardtack'), npcTo('lia', 'leave'), st('mind', -2)] },
      { label: 'Send her on',
        text: `She nods, once, and goes uphill. Not down to the village. Up, toward the masts. The gate she wired never rattles again.`,
        fx: [npcTo('lia', 'leave'), st('mind', -4)] },
    ] },

  { id: 'lia.test_tone', trig: 'cabin', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 3, once: true,
    when: [npcIs('lia', 'home')],
    text: [
      { if: [flag('lia_named')], t: `Lia is mending the shelf clock and humming one note, steady as a wire. "Four hundred and forty. A. We tuned everything to it." She stops. "Habit."` },
      { t: `Maria is mending something and humming one note, perfectly steady, for a very long time. When she notices you she stops as if caught with a hand in a drawer.` },
    ],
    choices: [
      { label: 'Hum it with her',
        text: `Two voices on one note. It beats, wavers, then locks. She laughs, a real one, surprised out of her. "You are flat. Everybody is flat."`,
        fx: [st('mind', 5), tense(-5), bondUp('lia', 4), inc('lia_trust')] },
      { label: 'Ask her to stop',
        text: `"Of course." She works in silence after that. The silence is not an improvement.`,
        fx: [bondUp('lia', -2)] },
    ] },

  { id: 'lia.betrayal', trig: 'night', cat: 'human', beats: ['suspense', 'unease'], w: 9, once: true,
    when: [npcIs('lia', 'home'), has('echo_reel'), v('lia_trust', '<=', 1)],
    text: `The door is on the latch and her bed is cold. The steel can is gone from where you kept it. On the table, under your cup: "I am sorry. I have to hear the end of it."`,
    onEnter: [snd('creak'), tense(8), set('lia_betrayed'), set('lia_named'), note('lia_took_reel')],
    choices: [
      { label: 'Go after her tracks, now', risk: 'uncertain', time: 90,
        outcomes: [
          { w: 6, mods: [{ if: [flag('got_badge')], mul: 2 }],
            text: `You catch her at the ford, the can held against her chest. She looks at you, then at the water. She sets Reel 9 on a stone and walks on up without it.`,
            fx: [npcTo('lia', 'leave'), st('warmth', -10), st('rest', -10), remember('lia', 'She took the reel, and left it on a stone for you.')] },
          { w: 4,
            text: `The tracks go up toward the masts and into blown snow. You stand until your feet stop hurting, which is the time to turn back. The reel is gone with her.`,
            fx: [take('echo_reel'), npcTo('lia', 'leave'), st('warmth', -14), st('rest', -10), st('mind', -6)] },
        ] },
      { label: 'Let her go',
        text: `You bar the door and sit down in her place by the fire. The hinge she mended does not make a sound.`,
        fx: [take('echo_reel'), npcTo('lia', 'leave'), st('mind', -8)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'lia_masts', tab: 'question', title: 'Mast four',
    text: `Maria knew the masts on the ridge by number. She says you can see them from the road. You cannot.` },
  { id: 'lia_real', tab: 'person', title: 'Lia Marin',
    text: `"Maria" is Lia Marin, sound technician at Station Ecou, above the masts. The aunt was nearly true.` },
  { id: 'lia_wants', tab: 'person', title: 'What Lia wants',
    text: `She means to get back into the station. Reel 9 stopped part-way. She has not decided whether to finish it or burn it.` },
  { id: 'lia_shift', tab: 'fact', title: 'The hand on the key',
    text: `Lia was on the board the night of the Hush. The playback was suspended. She was told to run it once more, and she did.` },
  { id: 'lia_choice', tab: 'fact', title: 'Lia has decided',
    text: `Lia has made up her mind about the reels. I think how she was treated here had something to do with which way.` },
  { id: 'lia_took_reel', tab: 'fact', title: 'The note under the cup',
    text: `She left in the night for the station. "I am sorry. I have to hear the end of it."` },
];
