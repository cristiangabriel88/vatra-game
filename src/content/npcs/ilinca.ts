import type { Choice, Cond, Effect, Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  afterDark, any, at, awake, bond, bondUp, cue, cure, day, discover, fire, fireAdd, firstTalk, flag, give, hasTag,
  injured, lastTalk, later, learn, loot, lowMind, noflag, not, note, npc as npcIs, npcTo, phase, remember, residents,
  roomFor, said, season, set, setv, shelf, since, sleepOn, snd, st, stamp, takeTag, talk, talks, tense, unset, woke, wx,
  keeps,
} from '../../engine/dsl';

// ------------------------------------------------------------------ shared pieces
/** Nothing left that she could make a meal of: the household eats from the stores at dawn (counts the cabin and your pack). */
const storesEmpty: Cond = not(any(
  hasTag('meal'), hasTag('cooked'), hasTag('bread'), hasTag('preserved'), hasTag('veg'),
  hasTag('fruit'), hasTag('nut'), hasTag('egg'), hasTag('goodshroom'),
));
/** In the cabin after her first knock, with no night agreed, not living here and no house to go back to: the move-in question is due. */
const visiting: Cond[] = [at('cabin'), npcIs('ilinca', 'met'), not(npcIs('ilinca', 'guest')), noflag('ilinca_at_house')];
/** The day after a guest night: she wants a plain answer. */
const guestMorning: Cond[] = [at('cabin'), npcIs('ilinca', 'guest'), since('ilinca_guest', '>=', 1)];
/** At her own house behind the dispensary. */
const atHouse: Cond[] = [at('village'), flag('ilinca_at_house')];

/** She stays one night. The plain question comes the next morning; if nobody asks it, she goes down by herself. */
const staysTheNight: Effect[] = [npcTo('ilinca', 'guest'), unset('ilinca_at_house'), stamp('ilinca_guest'), later('ilinca.morning', 1), later('ilinca.went_down', 2)];
const movesIn: Effect[] = [npcTo('ilinca', 'join'), unset('ilinca_at_house')];
/** She goes back to her house behind the dispensary and is no longer at the cabin today. */
const goesHome: Effect[] = [set('ilinca_at_house'), setv('stay:ilinca', 0), setv('guest:ilinca', 0), discover('village'), note('ilinca.house')];
/** The door shut on her first knock: she tries once more. */
const sentAway: Effect[] = [set('ilinca_refused_once'), later('ilinca.return', 2)];
const leavesForGood: Effect[] = [npcTo('ilinca', 'leave'), unset('ilinca_at_house'), note('ilinca.left'), st('mind', -8), tense(3)];

/** Opening the door at her first knock. */
const letHerIn: Choice[] = [
  { label: 'Let her in to the fire',
    text: `She sits on the end of the bench with her boots still on and holds her hands out to the fire. After a minute her shoulders come down. "An hour," she says. "Then I'll go."`,
    fx: [bondUp('ilinca', 4), st('mind', 4), tense(-4), note('ilinca.person'), remember('ilinca', 'You opened the door to her.'), talk('ilinca')] },
  { label: 'Make her turn out her pockets first',
    text: `She turns them out on the step without a word: a hand mirror, a pencil stub, a handkerchief folded in four. She puts it all back. She is offended, and too cold to say so. Then she comes in to the fire.`,
    fx: [bondUp('ilinca', -2), note('ilinca.person'), remember('ilinca', 'You made her turn out her pockets on the step.'), talk('ilinca')] },
  { label: 'Shut the door again',
    text: `You shut the door in her face. For a moment nothing happens. Then slow steps go down the path, and you stand there with your hand flat on the wood.`,
    fx: [...sentAway, st('mind', -6)] },
];
const goAway = (t: string): Choice => ({ label: 'Tell her to go away', text: t, fx: [...sentAway, st('mind', -4)] });

export const npc: NpcDef = {
  id: 'ilinca',
  name: 'Ilinca Vornicu',
  short: 'Ilinca',
  role: 'District nurse',
  desc: `A woman of about thirty-five in a grey nurse's coat, buttoned one hole out. Her hands are scrubbed red and chapped. Short, quick and tired. She looks at you closely and for a long time, as she would at a patient.`,
  traits: ['steady', 'honest', 'counts things'],
  likes: ['tea', 'soap', 'bandage'],
  dislikes: ['alcohol'],
  jobs: ['rest', 'forage', 'cook', 'water', 'mend', 'watch', 'garden'],
  best: 'forage',
  keepsake: 'mirror',
  leaveText: `Ilinca has gone. The things she used are folded square on the bench. She has taken nothing that was not hers, and the path down is empty.`,

  keeper: {
    pro: 'her',
    if: [any(npcIs('ilinca', 'home'), npcIs('ilinca', 'guest'), at('village'))],
    ask: `She counts something on her fingers, then stops. "A house with a fire in it is somewhere people can come to," she says. "Somewhere to bring the hurt ones. Which house?"`,
    agree: `"Then I'll go now." She buttons her coat one hole out, as always. "I'll keep it in, and I'll keep a bed made up beside it, in case anyone comes in hurt."`,
    fx: [unset('ilinca_at_house')],
    line: `Ilinca sits by the fire with her sleeves pushed up. A pan of water is warming at the edge of it, and her bag stands open on the floor.`,
    greet: [
      { if: [injured()], t: `"Sit by the fire. Now." She is already reaching for her bag. "Then tell me what happened."` },
      { t: `"You found me." She puts down the sock she is darning and moves the pan off the heat. "Sit. Is anyone hurt?"` },
    ],
  },

  greet: [
    // the first conversation
    { if: [firstTalk('ilinca'), flag('ilinca_refused_once')],
      t: `She sits with the hurt arm across her knees. "Thank you for opening the second time." She means it, and it costs her something to say. "How long have you been up here on your own?"` },
    { if: [firstTalk('ilinca'), at('cabin'), fire('>=', 13)],
      t: `She works her fingers until they bend. Then she turns from the fire and looks at you properly. "How long have you been up here on your own?"` },
    { if: [firstTalk('ilinca')],
      t: `She sits on the bench and works her fingers until they bend. Then she looks at you properly. "How long have you been up here on your own?"` },
    // things that just happened
    { if: [flag('refused_wounded_seen'), npcIs('ilinca', 'home')],
      t: `She answers when you speak to her, but she doesn't look at you. She hasn't since you walked past the wounded man.` },
    { if: [since('ilinca_shut', '<', 2)],
      t: `She is polite and brief. She hasn't forgiven you for pushing her about the dispensary.` },
    { if: [...guestMorning, phase('dawn', 'morning')],
      t: `She is dressed, with her coat buttoned to the neck. "Morning. I said I'd go down at first light."` },
    { if: guestMorning,
      t: `Her coat is buttoned to the neck. She has been waiting for you. "I said I'd go down."` },
    // at her house
    { if: [...atHouse, afterDark()],
      t: `She opens the door a hand's width, sees it's you, and opens it all the way. "In. Quickly. It's dark."` },
    { if: [injured()], t: `"Sit down." She is already looking at the way you're standing. "Now tell me what happened."` },
    { if: [...atHouse, lastTalk('ilinca', '>=', 4)],
      t: `She opens the door and looks at you for a long moment. "I wondered if you'd come down at all."` },
    { if: atHouse,
      t: `She opens the door with her sleeves pushed up. "You walked all the way down." She is pleased, and trying not to show it.` },
    // living here
    { if: [npcIs('ilinca', 'home'), lastTalk('ilinca', '>=', 4)],
      t: `"There you are." She has counted the days since you last sat down with her. She doesn't say how many.` },
    { if: [at('travel')], t: `She walks beside you with her hands in her coat pockets. "Yes?"` },
    { if: [flag('romance_ilinca'), at('cabin'), afterDark()],
      t: `She moves along the bench before you ask and leaves her hand on the seat between you.` },
    { if: [npcIs('ilinca', 'home'), at('cabin'), bond('ilinca', '>=', 40)],
      t: `"Sit." She moves along the bench to make room. "You look worn out."` },
    { if: [bond('ilinca', '>=', 15)], t: `"Yes?" She puts down what she's doing and turns to you.` },
    { t: `She looks up and waits for you to speak, with her hands folded.` },
  ],

  bye: [
    { label: 'Leave it there for now', if: visiting, goto: 'ilinca.movein' },
    { label: 'Leave it there', if: guestMorning, goto: 'ilinca.stay_on' },
    { label: 'Say goodbye at her door', if: atHouse,
      text: `"Mind how you go," she says. She stands in the doorway until you have turned the corner.` },
    { label: 'Leave it there' },
  ],

  topics: [
    // ---- the wounded man: she saw you walk past him, and will only talk about it in the morning
    { label: 'Ask her what is wrong', id: 'what_wrong',
      if: [flag('refused_wounded_seen'), npcIs('ilinca', 'home'), at('cabin'), phase('dawn', 'morning')],
      goto: 'ilinca.refusal_talk' },
    { label: 'Ask her what is wrong', id: 'what_wrong_later',
      if: [flag('refused_wounded_seen'), npcIs('ilinca', 'home'), not(phase('dawn', 'morning'))],
      text: `"Not now," she says, without looking up. "In the morning. I want to sleep on it first."` },

    // ---- at her house: asking her back up
    { label: 'Ask her to come back up to the cabin', id: 'invite', if: [...atHouse, phase('dawn', 'morning', 'afternoon')],
      goto: 'ilinca.invite' },
    { label: 'Ask her to come back up to the cabin', id: 'invite_dark', if: [...atHouse, afterDark()],
      text: `"Not in the dark," she says. "Nobody should walk that path at night. Ask me again in daylight and I'll come."` },

    // ---- first talks: she asks back
    { label: 'Tell her how long you have been up here', id: 'how_long', once: true, goto: 'ilinca.name' },
    { label: 'Ask who she is', id: 'who', text: [
      { if: atHouse, t: `"I grew up in this house. My mother's." She looks round the kitchen. "Eleven years I walked twenty steps to the dispensary. Now I walk past its door and don't go in."` },
      { if: [bond('ilinca', '>=', 20)], t: `"Forty houses on my list." She counts them off on her fingers, then gives up. "A bicycle in summer, skis in winter. I knew every chest in Tăcuta by the sound of it."` },
      { t: `"District nurse. Eleven years at the dispensary in Tăcuta: babies, burns, old men's chests." She folds her hands in her lap. "There's no district now. I'm a nurse with nobody on the list."` },
    ] },
    { label: 'Ask what happened down in the valley', id: 'hush',
      text: `"The sound went. Nine minutes: I timed it on the dispensary clock, out of habit." She stops. "When it came back, people stood up and walked into the trees. I call it the Hush. I've had nobody to argue with about the name."`,
      fx: [set('know_hush'), note('the_hush')] },
    { label: 'Ask why she climbed up here', id: 'why',
      text: `"Three days I knocked on doors in my own street in Tăcuta. I couldn't face the school. Beds thrown back, lamps burned dry, nobody." She rubs her hands together. "Then I saw smoke on the hill. Yours was the only smoke in the whole valley."` },

    // ---- small talk
    { label: 'Ask how she is', id: 'how', if: [talks('ilinca', '>=', 2)], text: [
      { if: [keeps('ilinca')], t: `"Busy enough." She nods at the fire. "I keep it in, I boil what needs boiling, and I keep the bed ready. Nobody has come in hurt yet. I'm glad of that."` },
      { if: [lowMind()], t: `She doesn't answer. She takes your wrist and counts your pulse instead. "Ask me again when yours is slower."` },
      { if: [injured()], t: `"Better than you." She nods at the way you're standing. "Sit down before you fall down."` },
      { if: atHouse, t: `"Quiet. I talk to the stove." She shrugs. "It doesn't answer back, which puts it ahead of most of my patients."` },
      { if: [at('cabin'), storesEmpty], t: `"Hungry, if you want it plain." She doesn't make anything of it. "So are you. I can see it."` },
      { if: [said('ilinca', 'bag'), noflag('ilinca_bag_found')], t: `"I keep thinking about my bag under that desk." She folds her hands. "And the ward. I ought to see it."` },
      { if: [at('cabin'), wx('snow', 'blizzard')], t: `"Cold." She watches the snow go past the window. "I keep thinking of the people who walked off in October in their house shoes."` },
      { if: [at('cabin'), residents('>=', 3)], t: `"Crowded. I like it." She looks round at the others. "Nobody falls ill in a full house without someone noticing."` },
      { if: [bond('ilinca', '>=', 40)], t: `"Honestly? Some mornings I forget, for a whole minute." She smiles a little. "Then I remember, and I get up anyway."` },
      { if: [bond('ilinca', '>=', 10)], t: `"Better than last week. I slept five hours without counting anything." She looks you over. "You're not drinking enough water. Don't argue."` },
      { t: `"Warm and fed. That's the whole chart." She doesn't ask how you are. She is watching you to find out.` },
    ] },

    // ---- treatment
    { label: 'Ask her to dress the cut', id: 'treat_cut', repeat: true, if: [injured('cut'), at('cabin', 'village')], time: 20,
      text: `She washes the cut without hurrying and binds it flat with a clean strip of cloth. "Keep it dry. If it starts to throb, come and find me. I mean that."`,
      again: `"Again." She binds it flat and tight. "Be kinder to your hands."`,
      fx: [cure('cut'), st('health', 4), bondUp('ilinca', 1)] },
    { label: 'Show her the bite', id: 'treat_bite', repeat: true, if: [injured('bite'), at('cabin', 'village')], time: 30,
      text: `"What did this?" She doesn't wait for an answer. She scrubs each puncture until your eyes water, then packs them with clean cloth. "Now it's only a hole."`,
      again: `She scrubs it out without a word, which is worse than a lecture, and packs it clean.`,
      fx: [cure('bite'), st('health', 3), st('mind', -1)] },
    { label: 'Show her the wound that smells', id: 'treat_infection', repeat: true, if: [injured('infection'), at('cabin', 'village')],
      needs: [any(at('village'), fire('>=', 20))], hint: 'She needs water at a rolling boil, and the fire is too low for it.', time: 60,
      text: `She opens it, drains it and washes it with boiled water as hot as you can stand. It takes an hour. She talks about beetroot the whole time, on purpose, so you won't think about the pain.`,
      again: `An hour of hot water and her steady hands. She talks about beetroot again.`,
      fx: [cure('infection'), st('health', -4), st('rest', -5), bondUp('ilinca', 2)] },
    { label: 'Ask her to look at your ankle', id: 'treat_sprain', repeat: true, if: [injured('sprain'), at('cabin', 'village')], time: 20,
      text: `Her thumbs find the exact place. "Not broken. Angry." She straps it in a figure of eight, tight enough to notice. "Two days of walking like an old man."`,
      again: `"The same ankle." She straps it again, tighter. "Look where you put your feet."`,
      fx: [cure('sprain')] },
    { label: 'Show her your wrist', id: 'treat_fracture', repeat: true, if: [injured('fracture'), at('cabin', 'village')],
      needs: [hasTag('fabric')], hint: 'She needs cloth for a sling and binding.', time: 40,
      text: `"Look at the wall, not at me." She pulls, hard and steady. It hurts more than anything you can remember. Then slats, cloth, and a sling knotted behind your neck. "There. It's a wrist again."`,
      again: `"Wall," she says. You look at the wall. It hurts exactly as much as last time.`,
      fx: [takeTag('fabric', 1), cure('fracture'), st('mind', -3), st('health', 3)] },
    { label: 'Show her your shoulder', id: 'treat_shoulder', repeat: true, if: [injured('shoulder'), at('cabin', 'village')], time: 20,
      text: `She has you lie flat on the floor, braces her foot and pulls your arm, slow and steady, until something settles with a dull click. "Rest it. No axe for three days."`,
      again: `The floor, her foot, the slow pull, the click. "Three days," she says again.`,
      fx: [cure('shoulder'), st('mind', -1)] },
    { label: 'Tell her you hit your head', id: 'treat_head', repeat: true, if: [injured('concussion'), at('cabin', 'village')], time: 60,
      text: `She looks into your eyes, one then the other, and makes you follow her finger. Then she keeps you sitting up and talking for an hour. "Tell me if you see double. Don't sleep yet."`,
      again: `Your eyes, her finger, an hour of talking. "Stop hitting your head," she says.`,
      fx: [cure('concussion'), st('rest', -4), bondUp('ilinca', 1)] },
    { label: 'Tell her you are burning up', id: 'treat_fever', repeat: true, if: [any(injured('fever'), injured('chill')), at('cabin', 'village')], time: 120,
      text: `She makes you lie down and covers you with everything warm she can find. Wet cloths, sips of water, her hand on your forehead each time you surface. Two hours go by like that.`,
      again: `Two more hours of wet cloths and sips of water, and her hand on your forehead.`,
      fx: [cure('fever'), cure('chill'), st('rest', 12), st('water', 10), bondUp('ilinca', 2)] },
    { label: 'Show her your hands', id: 'treat_hands', repeat: true, if: [any(injured('burn'), injured('frostnip')), at('cabin', 'village')], time: 20,
      text: `She holds your hands in lukewarm water, then greases each finger and wraps it separately. "Hands are the whole trade up here. Yours and mine both."`,
      again: `Lukewarm water, grease, each finger wrapped. "Look after them," she says.`,
      fx: [cure('burn'), cure('frostnip'), st('health', 2)] },

    // ---- what she thinks, and what she teaches
    { label: 'Ask what she thinks the Hush was', id: 'hush_view', if: [said('ilinca', 'hush'), talks('ilinca', '>=', 2)], text: [
      { if: [bond('ilinca', '>=', 35)], t: `"Pressure," she says again, and then stops. "I keep saying it because it's the only word I have that isn't a fairy tale. I don't believe it any more than you do."` },
      { t: `"Something in the inner ear. Pressure. I once saw a whole ward faint when a boiler went." She frowns. "But people who faint fall down. They don't put their shoes on first."` },
    ], fx: [set('ilinca_version'), note('ilinca.hush_view')] },
    { label: 'Tell her what Tudora thinks the Hush was', id: 'tudora_view', if: [flag('tudora_version'), said('ilinca', 'hush_view')],
      text: `Ilinca hears you out. "She's a mother. She's thinking about what comes next for the boy." She folds her hands. "I'm a nurse. I keep going back over what came before. Neither of us knows anything."` },
    { label: 'Ask her which plants are good for wounds', id: 'herbs', was: 'Ask what the weeds by the door are for', once: true,
      if: [bond('ilinca', '>=', 10)], time: 30,
      text: `"Yarrow stops blood. Plantain draws the dirt out. Mash them, wrap them in a clean rag and fold it like a letter." She makes you fold three until one passes. "That one. Remember how that felt."`,
      fx: [learn('make_poultice'), bondUp('ilinca', 2), note('ilinca.herbs')] },
    { label: 'Ask what she does without tablets', id: 'willow', once: true,
      if: [bond('ilinca', '>=', 20), any(said('ilinca', 'herbs'), flag('learned:make_poultice'))], time: 30,
      text: `"Willow. The inner bark, the pink side. Simmer it, never boil it." She pulls a face at the memory of the taste. "If it's pleasant you've done it wrong. It brings a fever down overnight."`,
      fx: [learn('willow_tea'), bondUp('ilinca', 2)] },
    { label: 'Ask whether she keeps the customs', id: 'customs',
      if: [talks('ilinca', '>=', 2), any(flag('know_custom_ash'), flag('know_custom_knock'), flag('know_custom_names'))], text: [
      { if: [flag('know_custom_knock')], t: `"Never open on the third knock." She almost smiles. "I knocked twice at your door. I counted." Then she doesn't smile. "Who knocks three times, up here?"` },
      { if: [flag('know_custom_ash')], t: `"I wash my hands before I touch a wound. As a girl I couldn't see what that was for either." She shrugs. "I'll step over your ash. I won't laugh at it."` },
      { t: `"No names outside after dark?" She thinks about it. "That one's easy. I've nobody left to call."` },
    ] },
    { label: 'Ask about Moș Bogdan', id: 'bogdan', if: [talks('ilinca', '>=', 2), npcIs('bogdan', 'known')], text: [
      { if: [npcIs('bogdan', 'home'), at('cabin')], t: `"He sleeps with his boots on." She lowers her voice. "He thinks the forest did this on purpose. I think he needs someone to have meant it. Don't tell him I said so."` },
      { t: `"He came to the dispensary once in eleven years, with a fish hook through his thumb, and said sorry for the trouble." She shakes her head. "He thinks the forest did this. I think he needs someone to have meant it."` },
    ] },
    { label: 'Ask what she makes of Matei', id: 'matei', if: [talks('ilinca', '>=', 2), npcIs('tudora', 'home'), at('cabin')],
      text: `"His ears are perfect. I checked them twice when his mother wasn't looking." She watches the boy for a while. "So he hears a bell, and his ears are perfect. I've stopped there for now."` },
    { label: 'Ask about the hand mirror', id: 'mirror', if: [npcIs('ilinca', 'home'), shelf('mirror'), bond('ilinca', '>=', 15)],
      text: `"For throats, mostly. You catch the lamp in it and look down." She turns it over in her hands. "It was in my coat pocket that night. I've carried it ever since."` },
    { label: 'Say you are sorry about the first time', id: 'sorry', once: true, if: [flag('ilinca_refused_once'), talks('ilinca', '>=', 2)], text: [
      { if: [npcIs('ilinca', 'home')], t: `"You didn't know me. I wouldn't have opened either." She says it kindly, and too quickly; it still hurts. After that she leaves the latch up when you are out, so you won't have to knock.` },
      { t: `"You didn't know me. I wouldn't have opened either." She says it kindly, and too quickly. It still hurts her, and you both know it.` },
    ], fx: [bondUp('ilinca', 6), remember('ilinca', 'You said you were sorry for sending her away.')] },
    { label: 'Tell her about the wounded man you left in the woods', id: 'told_wounded', once: true,
      if: [flag('refused_wounded'), noflag('refused_wounded_seen'), talks('ilinca', '>=', 2)], text: [
      { if: [npcIs('dorin', 'home'), at('cabin')], t: `She looks across the room at Dorin, then back at you. "Him? And he still came up here." She is quiet for a while. "Then you owe him. I'd start paying."` },
      { t: `She hears you out without a word. "Was he breathing when you left him?" You tell her he was. She looks away for a while. "Next time, come and get me. Whatever it costs. I mean that."` },
    ], fx: [bondUp('ilinca', -5), remember('ilinca', 'You told her you left a wounded man in the woods.')] },
    { label: 'Tell her you walked into the trees that night', id: 'walked', once: true,
      if: [flag('know_walked'), bond('ilinca', '>=', 25), talks('ilinca', '>=', 2)],
      text: `She says nothing for a while. Then she takes your wrist and counts. "Sixty-eight. Steady." She keeps hold of it. "I thought I knew your face, the first day. I told myself everyone looks like somebody."`,
      fx: [bondUp('ilinca', 4), remember('ilinca', 'You told her you walked into the trees that night, and came back.')] },

    // ---- her goal: the bag, and the bed by the stove
    { label: 'Ask what she left behind', id: 'bag', once: true, if: [bond('ilinca', '>=', 15)], text: [
      { if: [at('village')], t: `"My bag. It's under the desk in the dispensary, a few steps from here." She folds her hands. "I haven't been in. I can't make myself. Would you come in with me?"` },
      { t: `"My bag. It's under the desk at the dispensary in Tăcuta: proper dressings, a vial of capsules." She folds her hands. "And I ought to see the ward. Would you walk down with me?"` },
    ], fx: [set('ilinca_bag_asked'), note('ilinca.bag'), discover('village')] },
    { label: 'Go to the dispensary with her', id: 'dispensary',
      if: [flag('ilinca_bag_asked'), noflag('ilinca_bag_found'), at('village'), any(npcIs('ilinca', 'companion'), flag('ilinca_at_house'))],
      goto: 'ilinca.dispensary' },

    // ---- the secret: opens by trust only
    { label: 'Ask about Nea Pavel', id: 'pavel',
      if: [said('ilinca', 'whose_bed'), flag('ilinca_bag_found'), noflag('ilinca_secret'), at('cabin'), afterDark(), fire('>=', 13), since('ilinca_shut', '>=', 2)],
      goto: 'ilinca.pavel' },
    { label: 'Ask about the bed at the dispensary', id: 'pavel_bed',
      if: [not(said('ilinca', 'whose_bed')), flag('ilinca_bag_found'), noflag('ilinca_secret'), at('cabin'), afterDark(), fire('>=', 13), since('ilinca_shut', '>=', 2)],
      goto: 'ilinca.pavel' },

    // ---- comfort
    { label: 'Eat a proper meal together', id: 'meal', daily: true, if: [npcIs('ilinca', 'home'), at('cabin')],
      needs: [hasTag('meal', 2)], hint: 'It would take two cooked portions.', time: 40,
      text: `Two bowls, and the bench pulled up to the fireplace. She eats slowly and finishes everything. "Thank you," she says to the bowl, and then to you.`,
      fx: [takeTag('meal', 2), st('food', 25), st('mind', 4), bondUp('ilinca', 3), tense(-3)] },
    { label: 'Sit by the fire with her', id: 'fire', daily: true,
      if: [npcIs('ilinca', 'home'), at('cabin'), afterDark(), bond('ilinca', '>=', 20), fire('>=', 13)], time: 45,
      text: [
        { if: [lowMind()], t: `She doesn't ask what you saw today. She counts your pulse at the wrist without saying so, and after a while it slows to match her counting.` },
        { t: `She darns and you watch the coals. Now and then she reads out a symptom from memory and you guess the illness. You are wrong every time. It is the best part of the day.` },
      ],
      fx: [st('mind', 4), tense(-4)] },
    { label: 'Stay up with her', id: 'stay_up', once: true,
      if: [flag('ilinca_secret'), bond('ilinca', '>=', 60), npcIs('ilinca', 'home'), at('cabin'), phase('evening', 'night'), fire('>=', 30)],
      goto: 'ilinca.hearth' },
    { label: 'Sit close', id: 'close', daily: true, if: [flag('romance_ilinca'), npcIs('ilinca', 'home'), at('cabin'), afterDark()], time: 30,
      text: `She leans her shoulder against yours and goes on rolling bandages, one-handed now, and badly. Neither of you mentions it.`,
      fx: [st('mind', 5), st('warmth', 4), tense(-4)] },
  ],

  scenes: [
    // ---- the first talk: your name
    {
      id: 'ilinca.name',
      text: `"Day {day}," you tell her, "by my count." You woke on the floor by a dying fire; before that there is nothing. "And your name?" You open your mouth. Nothing comes. You don't know it.`,
      choices: [
        { label: 'Tell her you do not know your own name', goto: 'ilinca.eyes',
          text: `She doesn't laugh, and she doesn't look away. "Look at me a moment."` },
        { label: 'Give her a made-up name', goto: 'ilinca.eyes',
          text: `"Ion," you say. She can hear that it's a lie; she has heard a great many. "All right," she says, and never once calls you by it. "Look at me a moment."`,
          fx: [bondUp('ilinca', -2)] },
      ],
    },
    {
      id: 'ilinca.eyes',
      text: `She takes your chin and looks into one eye, then the other, very close. Then she makes you follow her finger, left, right, in to your nose. "Headaches? Sickness? Do you lose time?"`,
      choices: [
        { label: 'Say your head is fine',
          text: `"Your eyes are fine too. It isn't a knock on the head, then." She looks at your face as if trying to place it, then lets go. "I don't know what it is. I'll keep an eye on you."`,
          fx: [note('ilinca.eyes'), bondUp('ilinca', 2), remember('ilinca', 'She checked your eyes when you could not tell her your name.')] },
        { label: 'Tell her it aches when you try to remember',
          text: `"Where? Behind the eyes, or at the back?" You show her. She looks at your face as if trying to place it, then lets go. "Tell me if it changes. Or if you lose time. I mean that."`,
          fx: [note('ilinca.eyes'), bondUp('ilinca', 2), remember('ilinca', 'She checked your eyes when you could not tell her your name.')] },
      ],
    },

    // ---- moving in: the first evening
    {
      id: 'ilinca.movein',
      text: [
        { if: [phase('evening', 'night')], t: `"It's dark out." She looks at the window. "Can I stay tonight? I'll go down at first light. I have a house behind the dispensary."` },
        { if: [phase('dusk')], t: `"It's getting dark." She looks at the window. "Can I stay tonight? I'll go down at first light. I have a house behind the dispensary."` },
        { if: [phase('afternoon')], t: `"It'll be dark before I'm halfway down." She looks at the window. "Can I stay tonight? I'll go down at first light. I have a house behind the dispensary."` },
        { if: [phase('dawn', 'morning')], t: `"I haven't the legs to walk down today." She says it plainly. "Can I stay tonight? I'll go at first light. I have a house behind the dispensary."` },
        { t: `"Can I stay the night? Just the one. I have a house behind the dispensary, and I'll go down to it after."` },
      ],
      choices: [
        { label: 'Tell her she can stay tonight', goto: 'end',
          text: [
            { if: [not(roomFor())], t: `"There's no bed for me. I can see that." She almost smiles. "The floor is a palace after the last three nights. Thank you. I'll go down early."` },
            { t: `"Thank you." She unlaces her boots for the first time and sets them side by side by the door. "I'll go down early."` },
          ],
          fx: [...staysTheNight, bondUp('ilinca', 3), tense(-3), remember('ilinca', 'You let her stay the night.')] },
        { label: 'Ask her to stay and live here', goto: 'end',
          needs: [roomFor()], hint: 'There is no bed for another person. A second bunk or a sleeping loft would make room.',
          text: `She looks at you for a long moment. "Live here." She says it slowly, checking it. "Yes. All right." She unlaces her boots at last. "I'll earn my place."`,
          fx: [...movesIn, bondUp('ilinca', 8), st('mind', 6), tense(-6), remember('ilinca', 'You asked her to live here on the first day.')] },
        { label: "No. Tell her to go while it's light", goto: 'end', if: [phase('dawn', 'morning', 'afternoon', 'dusk')],
          text: `"Yes. Of course." She stands and buttons her coat to the neck. She is hurt, and too proud to show it. "Behind the dispensary. The green door. If you come down, knock." She goes, and doesn't look back.`,
          fx: [...goesHome, bondUp('ilinca', -4), st('mind', -3), remember('ilinca', 'You sent her back down to the village.')] },
        { label: 'No. Tell her she has to go', goto: 'end', if: [phase('evening', 'night')],
          text: `"In the dark." She says it without complaint, and buttons her coat to the neck. "Behind the dispensary. The green door. If you come down, knock." You hear her on the path for a long time.`,
          fx: [...goesHome, bondUp('ilinca', -6), st('mind', -4), remember('ilinca', 'You sent her down to the village in the dark.')] },
      ],
    },
    // ---- moving in: the morning after a guest night
    {
      id: 'ilinca.stay_on',
      text: [
        { if: [phase('dawn', 'morning')], t: `"First light," she says. "I said I'd go down, and I will." She doesn't stand up yet. "Unless you want me to live here. It's a plain question. Give me a plain answer."` },
        { if: [phase('afternoon', 'dusk', 'evening', 'night')], t: `"I said I'd go down at first light. It's long past that." She doesn't stand up yet. "Do you want me to live here? It's a plain question. Give me a plain answer."` },
        { t: `"I said I'd go down." She doesn't stand up yet. "Do you want me to live here? It's a plain question. Give me a plain answer."` },
      ],
      choices: [
        { label: 'Ask her to live here', goto: 'end',
          needs: [roomFor()], hint: 'There is no bed for another person. A second bunk or a sleeping loft would make room.',
          text: `"Good." She unbuttons her coat one button at a time and hangs it by the door. "Then I'd better see what's in your stores."`,
          fx: [...movesIn, bondUp('ilinca', 8), st('mind', 5), tense(-4), remember('ilinca', 'You asked her to live here.')] },
        { label: 'Say there is no bed, but she can stay another night', goto: 'end', if: [not(roomFor())],
          text: `"No bed. I'd noticed." She almost smiles. "The floor, then. One more night, and then you give me your answer."`,
          fx: [...staysTheNight, bondUp('ilinca', 1)] },
        { label: 'Let her go down', goto: 'end',
          text: [
            { if: [phase('evening', 'night')], t: `"Right." She buttons her coat to the neck. "I know the path now, even in the dark. Behind the dispensary, the green door. Knock if you come down." She goes.` },
            { t: `"Right." She stands and settles her coat. "Behind the dispensary, the green door. Knock if you come down." At the edge of the trees she lifts one hand without turning round.` },
          ],
          fx: [...goesHome, bondUp('ilinca', -2), remember('ilinca', 'You let her go back down to her house.')] },
      ],
    },

    // ---- her house behind the dispensary (reached from the village square)
    {
      id: 'ilinca.house', kind: 'village',
      text: [
        { if: [afterDark()], t: `Behind the dispensary, a narrow whitewashed house with a green door. There is a light behind the curtain.` },
        { t: `Behind the dispensary, a narrow whitewashed house with a green door. A thin line of smoke goes up from its chimney.` },
      ],
      choices: [
        { label: 'Knock',
          text: [
            { if: [afterDark()], t: `You knock. A long silence, then her voice close to the wood: "Who is it?" You tell her it's you, from the cabin. The bolt goes back.` },
            { t: `You knock. Quick steps inside, and the bolt goes back.` },
          ],
          fx: [talk('ilinca')] },
        { label: 'Go back to the square', goto: 'village.square' },
      ],
    },
    {
      id: 'ilinca.invite', kind: 'village',
      text: `"Up to the cabin." She looks round her kitchen: one cup, one plate, one chair pulled up to the stove. "For a night, or to live there?"`,
      choices: [
        { label: 'Ask her to come up for a night', goto: 'end',
          text: `"A night, then." She banks the stove and takes her coat off its nail. "Go on ahead. I'll be up before dark."`,
          fx: [...staysTheNight, bondUp('ilinca', 3), remember('ilinca', 'You came down to her house and asked her up for a night.')] },
        { label: 'Ask her to come and live at the cabin', goto: 'end',
          needs: [roomFor()], hint: 'There is no bed for another person at the cabin. A second bunk or a sleeping loft would make room.',
          text: `She stands in her kitchen a moment longer than she needs to. Then she nods. "Give me an hour to shut the house up. I'll come up behind you."`,
          fx: [...movesIn, bondUp('ilinca', 8), st('mind', 5), remember('ilinca', 'You came down to her house and asked her to live with you.')] },
        { label: 'Say not yet',
          text: `"Then come and see me again," she says. She means it.` },
      ],
    },

    // ---- the dispensary
    {
      id: 'ilinca.dispensary', kind: 'village',
      text: `The dispensary door stands open. It smells of carbolic, and it is cold inside. Ilinca stops on the doorstep with one hand on the frame. She opened this door every day for eleven years.`,
      choices: [
        { label: 'Go in with her', time: 10, goto: 'ilinca.dispensary_in' },
        { label: 'Not today',
          text: `"No," she agrees, too quickly. "Another day." She is relieved, and ashamed of being relieved.` },
      ],
    },
    {
      id: 'ilinca.dispensary_in', kind: 'village',
      text: `The bag is under the desk. She doesn't look at it. She looks at the iron bed by the stove: the blanket turned back, a cup on the chair, a dent still in the pillow.`,
      choices: [
        { label: 'Pick up the bag and wait', time: 15,
          text: `You hold the bag until she is ready. She reaches out to straighten the blanket, then stops herself. "Leave it as it is." Outside, she opens the bag and puts half of it into your hands.`,
          fx: [give('med_kit'), give('antibiotics'), set('ilinca_bag_found'), bondUp('ilinca', 10), note('ilinca.bed'),
            remember('ilinca', 'You went into the dispensary with her and carried the bag.')] },
        { label: 'Ask whose bed it was', id: 'whose_bed', time: 10,
          text: `"Nea Pavel. Pneumonia. He was getting better." She picks up the bag herself, quickly, and shares it out on the step. "Not here. Ask me by a fire, if you have to ask."`,
          fx: [give('med_kit'), give('antibiotics'), set('ilinca_bag_found'), bondUp('ilinca', 5), note('ilinca.bed'),
            remember('ilinca', 'You asked about the bed while she was still standing by it.')] },
      ],
    },

    // ---- the secret
    {
      id: 'ilinca.pavel',
      text: `She keeps her eyes on the fire for a long time. "Not now," she says. "Ask me something else."`,
      choices: [
        { label: 'Press her', id: 'press', if: [bond('ilinca', '>=', 45)], goto: 'ilinca.confession',
          text: `"Please," you say. She looks at you for a long moment. Then she starts to talk.` },
        { label: 'Press her', id: 'press_shut', if: [bond('ilinca', '<', 45)], goto: 'end',
          text: `"I said not now." She gets up and goes to bed with her back to you. She won't talk to you about it for a day or two.`,
          fx: [bondUp('ilinca', -4), stamp('ilinca_shut'), remember('ilinca', 'You pushed her to talk about the dispensary before she was ready.')] },
        { label: 'Let it go',
          text: `"Thank you." She is grateful, and doesn't say any more than that.`,
          fx: [tense(-2)] },
      ],
    },
    {
      id: 'ilinca.confession',
      text: `"I was on duty. Pavel asked me to sit with him; he said the quiet felt wrong. I told him one minute, and went home to my own stove because my feet were cold." She watches the fire. "That's why I'm alive."`,
      onEnter: [set('ilinca_secret'), note('ilinca.patient')],
      choices: [
        { label: 'Say nothing. Put a log on the fire.', if: [hasTag('log')], goto: 'end',
          text: `The log catches. She breathes out slowly. "Thank you for not telling me it wasn't my fault," she says.`,
          fx: [takeTag('log', 1), fireAdd(6), bondUp('ilinca', 10), st('mind', 3), remember('ilinca', 'You heard about Pavel and did not try to mend it.')] },
        { label: 'Say nothing', if: [not(hasTag('log'))], goto: 'end',
          text: `You say nothing. After a while she breathes out slowly. "Thank you for not telling me it wasn't my fault," she says.`,
          fx: [bondUp('ilinca', 10), st('mind', 3), remember('ilinca', 'You heard about Pavel and did not try to mend it.')] },
        { label: '"You could not have known."', goto: 'end',
          text: `"No. But I knew my feet were cold, and I chose them." She nods anyway. "It's kind. Everyone would say it. I'd have said it."`,
          fx: [bondUp('ilinca', 4), remember('ilinca', 'You told her she could not have known.')] },
        { label: '"Then he was alone when it came."', goto: 'end',
          text: `Her face goes still. "Yes. That's the sentence. I say it to myself most nights. I didn't need to hear it from you." She gets up and goes to bed.`,
          fx: [bondUp('ilinca', -8), st('mind', -3), remember('ilinca', 'You said aloud that Pavel was alone.')] },
      ],
    },
    {
      id: 'ilinca.hearth',
      text: `Late, and the fire is burning down. Ilinca is rolling bandages she has already rolled. "I count things. You've noticed. Lately I count the evenings you come back through that door, and I'd like to stop needing to."`,
      choices: [
        { label: 'Take her hand', goto: 'end',
          text: `Her fingers are cold, and then they aren't. "Well," she says to the fire, quite steadily. "That's one thing in this valley I didn't have to diagnose." She doesn't let go.`,
          fx: [set('romance_ilinca'), bondUp('ilinca', 10), st('mind', 10), tense(-8), note('ilinca.evenings'),
            remember('ilinca', 'You took her hand by the fire.')] },
        { label: 'Promise to keep coming back', goto: 'end',
          text: [
            { if: [flag('ilinca_knitted')], t: `"That isn't a thing a person can promise." She smiles anyway, tired and real. "Promise to try. And to wear the mittens." She puts the bandages down at last.` },
            { t: `"That isn't a thing a person can promise." She smiles anyway, tired and real. "Promise to try." She puts the bandages down at last.` },
          ],
          fx: [bondUp('ilinca', 5), st('mind', 4), remember('ilinca', 'You promised to try to come back.')] },
        { label: 'Say goodnight', goto: 'end',
          text: `"Goodnight." She says it warmly, and a moment late. She is disappointed. When you look back from the bed she is rolling the same bandage again.`,
          fx: [bondUp('ilinca', -2)] },
      ],
    },

    // ---- the wounded man (she was with you when you walked past him)
    {
      id: 'ilinca.refusal_talk',
      text: `Her things are tied up in a cloth by the door. "He was alive," she says. "Hurt, and alive, and you walked past him. I was standing next to you." Her voice stays level. "Tell me why."`,
      choices: [
        { label: 'Say you were afraid of his rifle', goto: 'end',
          text: `"So was I." She nods slowly. "I'd have gone to him anyway. That's the job." She stands and picks up her bundle. "I can't live in a house that walks past people. I'm sorry."`,
          fx: [...leavesForGood, remember('ilinca', 'She left because you walked past a wounded man. You said you were afraid.')] },
        { label: 'Say you could not feed another mouth', goto: 'end',
          text: `"Maybe you couldn't." She thinks about it honestly. "I'm another mouth too. I'd rather not be the one you chose." She picks up her bundle and goes out without looking back.`,
          fx: [...leavesForGood, remember('ilinca', 'She left because you walked past a wounded man.')] },
        { label: 'Say nothing', goto: 'end',
          text: `She waits a long time. Then she stands and picks up her bundle. At the door she stops. "Keep the fire in. Boil your water. Bar the door at night." Then she goes.`,
          fx: [...leavesForGood, remember('ilinca', 'She left because you walked past a wounded man, and you had nothing to say.')] },
      ],
    },
  ],
};

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ the first knock
  {
    id: 'ilinca.arrival', trig: 'cabin', cat: 'human', beats: ['curiosity', 'relief'], w: 9, once: true, visit: 'door',
    when: [day('>=', 4), npcIs('ilinca', 'unknown'), phase('afternoon', 'dusk'), fire('>=', 13)],
    onEnter: [cue('knock')],
    text: `Someone knocks at the door: two knocks, uneven, then a cough. A boot scrapes on the step. Whoever it is sounds tired of standing.`,
    door: `A woman in a grey coat, alone, stamping her feet on the step. No bag. Her hands are bare and red with cold, and empty.`,
    choices: [
      { label: 'Ask who it is, through the door', goto: 'ilinca.arrival_door' },
      { label: 'Open the door', goto: 'ilinca.arrival_face' },
      { label: 'Tell them to go away',
        text: `A silence. "All right," a woman's voice says. She doesn't sound angry, and that is worse. Slow steps go down the path. You stand a long time with your hand flat on the door.`,
        fx: [...sentAway, st('mind', -4)] },
    ],
    sub: [
      {
        id: 'ilinca.arrival_door',
        text: `"Ilinca Vornicu. I'm the district nurse, from the dispensary in Tăcuta." A pause. "I saw your smoke. Could I warm up by your fire for an hour? Only an hour."`,
        choices: [
          { label: 'Ask if she is alone', goto: 'ilinca.arrival_alone' },
          { label: 'Ask her to show her hands at the window', goto: 'ilinca.arrival_hands' },
          { label: 'Open the door', goto: 'ilinca.arrival_open' },
          goAway(`"I understand," she says, and you believe she does. Her steps go down the path, slow and even.`),
        ],
      },
      {
        id: 'ilinca.arrival_alone',
        text: `"Yes." She says it flatly. "I've knocked on every door in my street. Nobody answered. You're the first who has."`,
        choices: [
          { label: 'Ask her to show her hands at the window', goto: 'ilinca.arrival_hands' },
          { label: 'Open the door', goto: 'ilinca.arrival_open' },
          goAway(`"I understand," she says, and you believe she does. Her steps go down the path, slow and even.`),
        ],
      },
      {
        id: 'ilinca.arrival_hands',
        text: `Her face comes to the glass, then her hands: palms, then backs. They are scrubbed red, cracked at the knuckles, and empty. She holds them up until you have seen enough, then tucks them under her arms to warm them.`,
        choices: [
          { label: 'Open the door', goto: 'ilinca.arrival_open' },
          goAway(`She lowers her hands. "I understand," she says, and you believe she does. Her steps go down the path, slow and even.`),
        ],
      },
      {
        id: 'ilinca.arrival_open',
        text: `A woman in a grey coat buttoned one hole out. No bag. Her hands are red with cold. She looks past you at the fire, then makes herself look at you instead.`,
        choices: letHerIn,
      },
      {
        id: 'ilinca.arrival_face',
        text: `A woman in a grey coat buttoned one hole out, no bag, hands red with cold. "Ilinca Vornicu. District nurse, from Tăcuta." She looks past you at the fire. "Could I warm up for an hour? Only an hour."`,
        choices: letHerIn,
      },
    ],
  },
  // ------------------------------------------------- shut out once: the second knock
  {
    id: 'ilinca.return', trig: 'cabin', cat: 'human', beats: ['unease', 'relief'], w: 0, once: true, expire: 10, visit: 'door',
    when: [npcIs('ilinca', 'unknown'), phase('morning', 'afternoon', 'dusk')],
    onEnter: [cue('knock')],
    text: `The same uneven knock, slower. "It's Ilinca, the nurse. I knocked before." Through the window you see her leaning on the door frame. One coat sleeve is dark and stiff.`,
    door: `The woman in the grey coat, leaning on the frame. She holds one arm against her side. That sleeve is dark and stiff.`,
    choices: [
      { label: 'Let her in', goto: 'ilinca.return_in' },
      { label: 'Keep the door shut',
        text: `She waits longer this time. Then she pushes herself off the frame and goes. She doesn't look at the window.`,
        fx: [set('ilinca_refused_twice'), later('ilinca.found', 3), st('mind', -8), tense(4)] },
    ],
    sub: [
      {
        id: 'ilinca.return_in',
        text: `She gets as far as the bench and sits down hard. The arm is a thorn scratch, not deep, but hot and swollen. "Wash it out for me," she says. "I'll tell you how."`,
        choices: [
          { label: 'Wash it out the way she tells you', needs: [hasTag('water')], hint: 'You have no water to wash it with.', time: 20,
            text: `She talks you through it: from the middle outwards, never back. There is no blame in her voice at all. When it's done she closes her eyes for a moment.`,
            fx: [takeTag('water', 1), bondUp('ilinca', -4), st('mind', 3), note('ilinca.person'),
              remember('ilinca', 'You sent her away once, then let her in and washed her arm.'), talk('ilinca')] },
          { label: 'Let her see to it herself',
            text: `She binds it herself, one-handed, with her handkerchief and her teeth. She doesn't ask you for anything else.`,
            fx: [bondUp('ilinca', -6), note('ilinca.person'), remember('ilinca', 'You sent her away once, then let her in.'), talk('ilinca')] },
        ],
      },
    ],
  },
  // ------------------------------------------- shut out twice: found on a walk, by the path
  {
    id: 'ilinca.found', trig: 'travel', cat: 'human', beats: ['unease'], w: 0, once: true, expire: 30,
    when: [flag('ilinca_refused_twice'), npcIs('ilinca', 'unknown')],
    onEnter: [npcTo('ilinca', 'die'), unset('ilinca_at_house')],
    text: [
      { if: [any(wx('frost', 'snow', 'blizzard'), season('firstsnow', 'winter'))], t: `Off the path, at the foot of a beech, a woman in a grey coat sits with her hands folded in her lap, facing uphill towards your cabin. It is the nurse. There is frost on her eyelashes. She is dead.` },
      { t: `Off the path, at the foot of a beech, a woman in a grey coat sits with her hands folded in her lap, facing uphill towards your cabin. It is the nurse. She is dead.` },
    ],
    choices: [
      { label: 'Cover her with spruce branches', time: 40,
        text: `You break spruce branches and lay them over her until the grey coat is gone. It takes longer than letting her in would have. A wren hops along the beech above you, then flies off.`,
        fx: [st('mind', -8), note('ilinca.found')] },
      { label: 'See what she carried', time: 10,
        text: `One coat pocket holds a hand mirror, the silvering crept in from the edges. Nothing else. No food, no matches. She walked up to your door twice on nothing.`,
        fx: [give('mirror'), st('mind', -12), note('ilinca.found')] },
    ],
  },
  // ------------------------------------------------ the morning after a guest night
  {
    id: 'ilinca.morning', trig: 'dawn', cat: 'human', beats: ['comfort'], w: 0, once: true, expire: 2,
    when: [npcIs('ilinca', 'guest')],
    text: [
      { if: [woke()], t: `You wake to the sound of a boot being laced. Ilinca is sitting on the bench with her coat buttoned to the neck. She has been waiting for you to wake.` },
      { t: `Ilinca is up and dressed, with her coat buttoned to the neck. She has been sitting on the bench since before it was light, waiting for you.` },
    ],
    choices: [
      { label: 'Get up and go to her', if: [woke()], goto: 'ilinca.stay_on' },
      { label: 'Go and sit with her', if: [awake()], goto: 'ilinca.stay_on' },
    ],
  },
  // ------------------------------- a guest night ran out and nobody asked: she went down by herself
  {
    id: 'ilinca.went_down', trig: 'cabin', cat: 'quiet', beats: ['unease'], w: 0, once: true, expire: 60,
    when: [npcIs('ilinca', 'met'), not(npcIs('ilinca', 'guest')), noflag('ilinca_at_house')],
    text: `Ilinca is not here. The place where she slept is swept, and the things she used are folded square on the bench. She said she would go down to her house, and she has.`,
    choices: [
      { label: 'Let her go', fx: goesHome,
        text: `Behind the dispensary in Tăcuta, she said. The green door.` },
    ],
  },
  // ------------------------------------------------- she saw you walk past the wounded man
  {
    id: 'ilinca.refusal', trig: 'dawn', cat: 'human', beats: ['unease'], w: 10, once: true, awake: true,
    when: [flag('refused_wounded_seen'), npcIs('ilinca', 'home')],
    text: [
      { if: [woke()], t: `You wake. Ilinca is sitting at the table in her coat, with her boots laced. She has been waiting for you to wake.` },
      { t: `Ilinca sits down at the table in her coat, with her boots laced. She has been waiting to say something to you.` },
    ],
    choices: [
      { label: 'Get up and sit down across from her', if: [woke()], goto: 'ilinca.refusal_talk' },
      { label: 'Sit down across from her', if: [awake()], goto: 'ilinca.refusal_talk' },
    ],
  },
  // ------------------------------------------------------------- the stores are empty
  {
    id: 'ilinca.unfed', trig: 'dawn', cat: 'human', beats: ['unease'], w: 8, cd: 3, awake: true,
    when: [npcIs('ilinca', 'home'), storesEmpty],
    text: [
      { if: [woke()], t: `You wake to no smell of cooking. Ilinca is sitting by the fireplace with a cup of water. She has been through the stores twice. There is nothing left in them.` },
      { t: `Ilinca has been through the stores twice. There is nothing left in them. She sits by the fireplace with a cup of water and pours one for you as well.` },
    ],
    choices: [
      { label: 'Get up and sit with her', if: [woke()], goto: 'ilinca.unfed_up' },
      { label: 'Sit down with her', if: [awake()], goto: 'ilinca.unfed_up' },
    ],
    sub: [
      {
        id: 'ilinca.unfed_up',
        text: `"Not a crust," she says. "I counted twice." She pushes a cup of water across to you. She is hungry, and she isn't going to complain about it.`,
        choices: [
          { label: 'Go out foraging with her', if: [season('autumn', 'thaw')], time: 120,
            text: `Two hours along the edge of the forest, side by side. She knows what is safe to eat and what only looks it. You come back with something for the pot.`,
            fx: [loot('forage_autumn'), bondUp('ilinca', 2), st('rest', -5)] },
          { label: 'Go out foraging with her', if: [season('firstsnow', 'winter')], time: 120,
            text: `Two hours in the cold, kicking through the snow under the trees for whatever is left. She finds more than you do. It isn't much.`,
            fx: [loot('forage_winter'), bondUp('ilinca', 2), st('rest', -6), st('warmth', -5)] },
          { label: 'Promise there will be food today',
            text: `"I know you'll try." She says it without any edge. That is the trouble: she is a nurse, and she knows how many days a person lasts on trying.`,
            fx: [bondUp('ilinca', -2)] },
          { label: 'Drink the water and say nothing',
            text: `You drink. She watches you do it, then looks out of the window at the path down. She is thinking about leaving.`,
            fx: [bondUp('ilinca', -3), st('mind', -2)] },
        ],
      },
    ],
  },
  // ------------------------------------------------------------- quiet days and nights
  {
    id: 'ilinca.sitting_up', trig: 'night', cat: 'quiet', beats: ['comfort', 'relief'], w: 3, cd: 8,
    when: [npcIs('ilinca', 'home'), fire('>=', 13)],
    onEnter: [fireAdd(4)],
    text: [
      { if: [woke()], t: `You wake. Ilinca is sitting by the fire with her coat round her shoulders, awake, feeding it a stick at a time.` },
      { t: `Ilinca gets up from her bed and comes to sit by the fire with you, her coat round her shoulders. "Can't sleep either," she says, and puts a stick on.` },
    ],
    choices: [
      { label: 'Go back to sleep', if: [woke()],
        text: `"Go on," she says quietly. "I've got it." You sleep better than you have since you woke in this place.`,
        fx: [st('mind', 4), tense(-5), sleepOn(1)] },
      { label: 'Leave the fire to her', if: [awake()],
        text: `"I've got it," she says. You leave her to it. She keeps it going, a stick at a time, without a word.`,
        fx: [st('mind', 3), tense(-4)] },
      { label: 'Sit up with her a while', time: 40,
        text: `Neither of you says much. An owl calls at the edge of the clearing. "On night duty," she says, "this was the hour they asked for their mothers. Grown men." She feeds the fire.`,
        fx: [st('mind', 6), st('rest', -3), bondUp('ilinca', 3), tense(-5), snd('owl')] },
    ],
  },
  {
    id: 'ilinca.washing', trig: 'cabin', cat: 'quiet', beats: ['comfort'], w: 3, cd: 9,
    when: [npcIs('ilinca', 'home'), phase('morning', 'afternoon'), fire('>=', 13)],
    text: [
      { if: [noflag('ilinca_knitted')], t: `Ilinca has strung a cord across the room and hung it with boiled rags and a pair of grey mittens you have never seen before. The cabin smells of lye and steam.` },
      { t: `Ilinca has strung a cord across the room and hung it with boiled rags. The cabin smells of lye and steam.` },
    ],
    choices: [
      { label: 'Help her wring out the rest', time: 20,
        text: `You twist one end and she twists the other. Grey water runs off your wrists. "Half of nursing is laundry," she says. "Nobody puts that on the poster." She gives you two of the rags.`,
        fx: [give('clean_rag', 2), st('mind', 4), bondUp('ilinca', 2), tense(-3)] },
      { label: 'Ask about the mittens', if: [noflag('ilinca_knitted')],
        text: `"I unravelled the sleeve of something. They're yours." Grey wool, both thumbs exactly the same length. On the back of each she has knitted a reindeer. It looks more like a dog.`,
        fx: [give('mittens'), set('ilinca_knitted'), st('mind', 5), bondUp('ilinca', 1), tense(-3)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'ilinca.person', tab: 'person', title: 'Ilinca Vornicu',
    text: `District nurse from the dispensary in Tăcuta. She knocked at my door because mine was the only smoke she could see in the valley.` },
  { id: 'ilinca.herbs', tab: 'fact', title: 'Yarrow and plantain',
    text: `Yarrow stops blood; plantain draws the dirt out. Mash them, wrap them in a clean rag and fold it like a letter.` },
  { id: 'ilinca.hush_view', tab: 'question', title: 'Pressure in the ear?',
    text: `Ilinca thinks the Hush was something physical: pressure in the inner ear. But people who faint fall down. They do not put their shoes on first.` },
  { id: 'ilinca.bag', tab: 'place', title: 'The dispensary',
    text: `Ilinca's bag is under the desk at the dispensary in Tăcuta: dressings, capsules. She wants to see the ward, and she does not want to go in alone.` },
  { id: 'ilinca.bed', tab: 'question', title: 'The bed by the stove',
    text: `One bed at the dispensary has its blanket turned back and a cup on the chair. Ilinca would not let it be touched. Whose was it?` },
  { id: 'ilinca.patient', tab: 'person', title: 'Nea Pavel',
    text: `Ilinca's patient. He asked her to sit with him because the quiet felt wrong. She went home to her own stove because her feet were cold. That is why she is alive.` },
  { id: 'ilinca.evenings', tab: 'person', title: 'Evenings',
    text: `Ilinca counts the evenings I come back. I have started counting them too.` },
  { id: 'ilinca.found', tab: 'person', title: 'The woman at the beech',
    text: `She knocked twice and I kept the door shut both times. I found her off the path, sitting against a beech with her hands folded, facing the cabin.` },
  { id: 'ilinca.eyes', tab: 'question', title: 'Not a knock on the head',
    text: `Ilinca looked into my eyes and made me follow her finger. No sign of a blow to the head. She does not know why I cannot remember, and says she will keep an eye on me.` },
  { id: 'ilinca.house', tab: 'place', title: 'The green door',
    text: `Ilinca lives behind the dispensary in Tăcuta, in a narrow house with a green door. I can go down and knock.` },
  { id: 'ilinca.left', tab: 'person', title: 'Ilinca, gone',
    text: `Ilinca left because I walked past a wounded man. She was standing next to me when I did it.` },
];
