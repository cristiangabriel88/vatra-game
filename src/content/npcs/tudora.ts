import type { Choice, Cond, Effect, Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  afterDark, all, any, at, awake, bond, bondUp, cue, day, discover, fire, fireAdd, firstTalk, flag, give, has, hasTag,
  hurt, inc, injured, lastTalk, later, learn, lowMind, mark, noflag, not, note, npc as npcIs, npcTo, phase, remember,
  residents, roomFor, said, season, set, setv, since, sleepOn, snd, st, stamp, stat, take, takeTag, talk, tense, unset,
  v, woke, wx,
  keeps,
} from '../../engine/dsl';

// ---- the move-in question, shared by the first talk, the morning after a guest night and the woodshed
/** They stay the night. In the morning she asks again; if nobody answers her before the stay runs out, they go on. */
const STAY: Effect[] = [npcTo('tudora', 'guest'), stamp('tudora_guest'), set('tudora_asked'), set('tudora_waiting'), later('tudora.went_on', 2)];
/** Sent on the first time: they leave today, and turn up in the woodshed on a cold night. */
const SENT: Effect[] = [set('tudora_sent'), set('tudora_asked'), unset('tudora_waiting'), setv('stay:tudora', 0), setv('guest:tudora', 0),
  later('tudora.shed_cold', 2), bondUp('tudora', -6), st('mind', -3), remember('tudora', 'You sent them on.')];
/** Turned away a second time: they go down the valley for good. */
const GONE: Effect[] = [npcTo('tudora', 'leave'), unset('tudora_waiting'), st('mind', -5), note('tudora.gone')];
/** Sent away once already, or watched from the window and left standing at the trees. */
const TURNED_AWAY: Cond = any(flag('tudora_sent'), flag('tudora_ignored'));
/** Pressing her about the collar works with trust; with a little less once she has seen the boy with the blank scrap,
 * or once you have owned up to her about the voice. */
const CAN_PRESS: Cond = any(bond('tudora', '>=', 50), all(flag('tudora_tin'), bond('tudora', '>=', 35)), all(flag('tudora_told_truth'), bond('tudora', '>=', 40)));
/** Nothing in the house she could cook. */
const BARE: Cond = all(not(hasTag('meal')), not(hasTag('veg')), not(hasTag('grain')), not(hasTag('meat')), not(hasTag('fish')));

// ---- at the treeline: the same three answers whether you went out or called them over
const KNIFE_AWAY: Choice = {
  label: '"Put the knife away and come to the fire."',
  text: `She looks at you for a long moment, and the knife stays where it is. Then the boy lets go of her skirt and walks past you to the door. She has to follow him.`,
  fx: [bondUp('tudora', 6), tense(-3), remember('tudora', 'You asked her to put the knife away and come to the fire.')],
  goto: 'tudora.arrival_in',
};
const TAKE_KNIFE: Choice = {
  label: 'Take the knife from her', risk: 'uncertain',
  outcomes: [
    { w: 3,
      text: `You take her wrist. She lets go of the knife at once, as if it were hot, and puts both arms round the boy instead. She is shaking. The boy is not.`,
      fx: [set('tudora_knife'), bondUp('tudora', -4), remember('tudora', 'You took her knife from her at the edge of the trees.')],
      goto: 'tudora.arrival_in' },
    { w: 1,
      text: `She pulls back, and the blade opens the heel of your hand. She drops it. "Oh God. I'm sorry, I'm sorry." She is pressing the end of her shawl to the cut before you can move.`,
      fx: [hurt('cut'), st('health', -4), set('tudora_knife'), bondUp('tudora', -2), remember('tudora', 'She cut your hand when you took her knife.')],
      goto: 'tudora.arrival_in' },
  ],
};
const NOTHING_HERE: Choice = {
  label: '"There\'s nothing for you here."',
  text: `She nods as if she expected it. She takes the boy's hand and they go back the way they came. At the trees he turns and looks at your chimney for a long time.`,
  fx: [set('tudora_sent'), later('tudora.shed_cold', 2), st('mind', -4)],
};

export const npc: NpcDef = {
  id: 'tudora',
  name: 'Tudora and Matei',
  short: 'Tudora',
  role: 'A cook, with a boy of seven',
  desc: `A broad, quick woman of about forty in a black headscarf printed with roses, sleeves pushed to the elbow. With her is a thin boy of seven who holds her skirt and tilts his head to listen to things.`,
  traits: ['warm', 'practical', 'guarded', 'sings', 'Matei asks questions'],
  likes: ['flour', 'sweet', 'salt', 'wool', 'honey'],
  dislikes: ['alcohol'],
  jobs: ['rest', 'cook', 'garden', 'water', 'forage', 'mend'],
  best: 'cook',
  keepsake: 'spindle',
  leaveIf: [v('tudora_cold', '>=', 2), flag('tudora_lied')],
  leaveText: `Tudora has gone, and the boy with her. The hearth is swept and their bundle is gone from beside the door. On the table Matei has left a drawing of the cabin with no smoke coming from the chimney.`,

  keeper: {
    pro: 'her',
    if: [npcIs('tudora', 'home'), noflag('tudora_lied'), noflag('tudora_waiting')],
    ask: `Tudora looks at the boy before she looks at you. "A house of our own, with its own fire in it?" Matei has stopped what he was doing to listen. "Which house?"`,
    agree: `"We'll go." She ties their bundle in four quick knots. Matei asks if keeping the fire will be his job. "Half of it," she tells him. He is very pleased.`,
    line: `Tudora has a pot on the fire. Matei sits on his heels in front of it and feeds it twigs one at a time, the way she showed him.`,
    greet: [
      { if: [injured()], t: `"What did that to you?" Tudora sits you by the fire and sends Matei for water before you can answer.` },
      { t: `Matei runs to meet you. "We kept it in," he says. "All night. I did half." Tudora wipes her hands and nods you to the warm side.` },
    ],
  },

  greet: [
    // the first talk: the boy asks your name
    { if: [firstTalk('tudora'), flag('tudora_knife')], t: `Tudora keeps one eye on her knife on the table. Matei leans on her knee and studies you. "What's your name?" he asks.` },
    { if: [firstTalk('tudora'), flag('tudora_ignored')], t: `"You watched us from the window," Tudora says. She isn't angry; she is only saying it. Matei looks at you round her arm. "What's your name?" he asks.` },
    { if: [firstTalk('tudora')], t: `Matei leans on Tudora's knee and studies you. "What's your name?" he asks. "Matei," Tudora says. "Manners."` },
    // what just happened
    { if: [flag('tudora_lied'), npcIs('tudora', 'home')], t: `Tudora is folding the boy's shirts into their bundle. She doesn't look up. "We'll be gone tomorrow. Don't make it harder."` },
    { if: [flag('answered_voice'), noflag('tudora_voice_asked'), npcIs('tudora', 'home'), at('cabin')], t: `Tudora is waiting by the door with her shawl on. "A word," she says. "Outside. Not in front of him."` },
    { if: [since('tudora_shut', '<', 2)], t: `Tudora answers what you ask and nothing more. The boy's old coat is out of sight.` },
    { if: [injured()], t: `"What did that to you?" Tudora makes you sit down and sends Matei for water before you can answer.` },
    // staying the night: the morning after, she wants an answer
    { if: [npcIs('tudora', 'guest'), since('tudora_guest', '>=', 1)], t: `"We slept, both of us. First time since October." Tudora has the boy's face washed and their bundle tied. She is waiting for an answer from you.` },
    { if: [npcIs('tudora', 'guest')], t: `Tudora sits where she can see the boy and the door at once. She keeps her voice down, the way guests do.` },
    { if: [flag('tudora_told_truth'), since('tudora_voice', '<=', 3)], t: `"Did it call again?" Tudora asks before anything else. Since you told her, she checks the door last thing every night.` },
    // place, days, weather, the hour
    { if: [not(at('cabin'))], t: `Tudora keeps the boy close and her voice low. She doesn't like being away from the fire.` },
    { if: [lastTalk('tudora', '>=', 4)], t: `"Look who remembered us." Tudora wipes her hands on her apron. Matei comes over to see what you have brought.` },
    { if: [at('cabin'), wx('snow', 'blizzard')], t: `Matei is at the window with both hands on the glass, watching the snow come down. Tudora says he has been there since it started.` },
    { if: [at('cabin'), npcIs('tudora', 'home'), phase('evening', 'night')], t: `Tudora is darning by the fire. Matei is asleep against her, or pretending to be.` },
    // trust
    { if: [bond('tudora', '>=', 40)], t: `"There you are," Tudora says, as if you were late for supper. Matei comes and leans on you without asking.` },
    { if: [bond('tudora', '>=', 10)], t: `Tudora nods you to a seat and goes on with her mending. Matei moves up to make room.` },
    { if: [bond('tudora', '<', 0)], t: `Tudora answers when she is spoken to. She keeps the boy on her far side.` },
    { t: `Tudora stands up when you come over, as if you were the landlord. Matei watches you from behind her elbow.` },
  ],

  bye: [
    // closing the first talk leads into the question; so does the first talk after a night as guests
    { label: 'Ask what they mean to do now', if: [npcIs('tudora', 'met'), not(npcIs('tudora', 'guest')), noflag('tudora_asked')], goto: 'tudora.movein' },
    { label: 'Ask what they mean to do now', if: [npcIs('tudora', 'guest'), flag('tudora_waiting'), since('tudora_guest', '>=', 1)], goto: 'tudora.movein' },
    { label: 'Leave them to it' },
  ],

  topics: [
    // ---- if you answered a voice in the night, before anything else
    { label: 'Go outside with her', id: 'voice', if: [flag('answered_voice'), npcIs('tudora', 'home'), at('cabin'), noflag('tudora_voice_asked')],
      goto: 'tudora.voice' },

    // ---- first talks
    { label: 'Tell Matei you cannot remember your name', id: 'name',
      text: `"That's all right," Matei says. "I'll keep an ear out for it." He says it as if it were a job he is good at. Tudora tells him to hush, then looks at you properly for the first time.`,
      fx: [bondUp('tudora', 2), remember('tudora', 'Matei said he would keep an ear out for your name.')] },
    { label: 'Ask where they have come from', id: 'from',
      text: `"From the bottom of the valley, past the railway. Eleven houses and a mill." She smooths the boy's hair flat. "We slept in a haystack, a chapel porch, a signal hut. He saw your smoke before I did."` },
    { label: 'Ask what the boy is listening to', id: 'listens', if: [at('cabin')],
      text: `"Boys hear things." She says it too quickly, and turns his face back to the fire. Then, to change the subject: "Have you eaten today? You don't look it."` },
    { label: 'Tell her you have hardly eaten', id: 'eaten_no',
      if: [said('tudora', 'listens'), not(said('tudora', 'eaten_yes')), stat('food', '<', 40), at('cabin')],
      text: `"I thought not." She gets up and looks along your shelf to see what there is. "I can make something out of very little. You'll see." It is the first thing she has said without being afraid.`,
      fx: [bondUp('tudora', 2)] },
    { label: 'Tell her you have eaten', id: 'eaten_yes',
      if: [said('tudora', 'listens'), not(said('tudora', 'eaten_no')), stat('food', '>=', 40)],
      text: `"Good," she says. "Then I won't have to worry about you as well." It is almost a joke. It is the first one she has made.`,
      fx: [bondUp('tudora', 1)] },
    { label: 'Give her back her knife', id: 'knife', if: [flag('tudora_knife')],
      text: `She takes it by the handle and looks at you over it for a moment. Then she puts it away in her shawl. "Thank you," she says. She means it.`,
      fx: [bondUp('tudora', 4), remember('tudora', 'You gave her knife back.')] },

    // ---- how they are: one question, answered by whatever is true today
    { label: 'Ask how the two of them are getting on', id: 'how',
      text: [
        { if: [keeps('tudora')], t: `"Better than we've been since October." She watches Matei with his twigs. "A house with a fire in it is a house. He sleeps all night now."` },
        { if: [injured()], t: `"Never mind us. What happened to you?" She makes you sit down and sends Matei for water, and she won't talk about anything else until you tell her.` },
        { if: [at('cabin'), fire('<', 13)], t: `"Cold," she says. "He's had his feet in my lap all day." She looks at the fireplace, then at you. She is asking you to see to it.` },
        { if: [at('cabin'), BARE], t: `"Hungry, if you want the truth." She nods at the bare shelf. "I can cook very little into something. I can't cook nothing into anything."` },
        { if: [at('cabin'), npcIs('tudora', 'home'), flag('tudora_bell_held')], t: `"He's quiet when the day ends, now. Too quiet." She watches him at the window. "You held on to him. I keep telling myself to thank you for it."` },
        { if: [at('cabin'), wx('snow', 'blizzard')], t: `"He wants to go out in it." Matei is at the window with both hands on the glass. "I've said not till it stops. He's counting the flakes to make it go faster."` },
        { if: [at('cabin'), season('firstsnow', 'winter'), noflag('tudora_coat_done')], t: `"Warm enough in here." She rubs the boy's arms through his thin sleeves. "Out there, in that coat, he goes blue in a minute."` },
        { if: [flag('tudora_coat_done')], t: `"He won't take the coat off. He slept in it." Matei, in the grey coat, nods. "It's warm," he says, as if you had argued.` },
        { if: [residents('>=', 3)], t: `"Full house." She counts heads on her fingers. "More mouths, but more hands." Matei is learning everybody's name so he can say them all at supper.` },
        { if: [npcIs('tudora', 'home'), bond('tudora', '>=', 40)], t: `"Fat and lazy, the pair of us." She makes room for you before you ask. Matei leans on you as if you were furniture.` },
        { if: [npcIs('tudora', 'home'), bond('tudora', '>=', 10)], t: `"He slept the night through. First time since October." She goes on with her mending. "Sit down, you're in my light. No, there."` },
        { t: `"We're grateful. We're no trouble." She says it like something practised on doorsteps. Matei watches you from behind her elbow.` },
      ] },

    // ---- what she does for the house
    { label: 'Ask her to make soup from what there is', id: 'soup', repeat: true,
      if: [at('cabin'), any(npcIs('tudora', 'home'), npcIs('tudora', 'guest'))],
      needs: [hasTag('veg', 2), hasTag('water'), hasTag('pot'), fire('>=', 15)], hint: 'She wants two vegetables, some water, a pot and a fire worth the name.', time: 40,
      text: `She chops what you have small, skins and all, and puts it on with water. She tastes, frowns, and adds a pinch of something from her apron pocket. It comes out sour and golden, and there is more than you expected.`,
      again: `She makes it the way she always does, tasting and frowning over the pot. It comes out sour and golden again.`,
      fx: [takeTag('veg', 2), takeTag('water'), give('soup', 2), st('mind', 2)] },
    { label: 'Ask her to sing', id: 'sing', daily: true, if: [npcIs('tudora', 'home'), at('cabin'), afterDark(), fire('>=', 13)], time: 30,
      text: [
        { if: [lowMind()], t: `She sings low: a cradle song with the turn of your own village in it, though you couldn't say how you know that. Your shoulders come down. Matei is asleep by the second verse.` },
        { t: `She sings while she darns, hardly louder than the fire: a song about a girl, a well and a bucket that comes up full of stars. Matei mouths the chorus half a beat behind.` },
      ],
      fx: [st('mind', 5), tense(-5)] },

    // ---- Matei: his three questions, in order, and what he listens to
    { label: 'Listen to Matei\'s question', was: 'Matei has a question', once: true,
      if: [npcIs('tudora', 'home'), bond('tudora', '>=', 5), said('tudora', 'name')], goto: 'tudora.q_fire' },
    { label: 'Listen to Matei\'s next question', was: 'Matei has another question', once: true,
      if: [npcIs('tudora', 'home'), bond('tudora', '>=', 20), flag('tudora_q1')], goto: 'tudora.q_name' },
    { label: 'Listen to Matei\'s last question', was: 'Matei has a last question', once: true,
      if: [npcIs('tudora', 'home'), bond('tudora', '>=', 35), flag('tudora_q2')], goto: 'tudora.q_before' },
    { label: 'Look at what Matei is drawing', once: true, if: [bond('tudora', '>=', 20), said('tudora', 'name')],
      text: `A house, a fire and three stick people: one tall, one in a headscarf, one small. The tall one is you. Between the trees he has pressed so hard the paper tore. "That's not anybody," he says, and gives it to you.`,
      fx: [give('child_drawing'), bondUp('tudora', 3), st('mind', 2), remember('tudora', 'Matei gave you his drawing.')] },
    { label: 'Give Matei the wooden bird', once: true, if: [has('wooden_bird'), flag('bird_finished'), npcIs('tudora', 'home')],
      text: `He holds it in both hands and runs a thumb along the new wing, then the old one. "It's got both," he says. He sets it on his knee facing the door. Tudora looks at you a long moment and says nothing, which is thanks.`,
      fx: [take('wooden_bird'), bondUp('tudora', 8), st('mind', 3), remember('tudora', 'You gave Matei the wooden bird.')] },
    { label: 'Ask Matei what he hears', id: 'bell', if: [said('tudora', 'listens'), npcIs('tudora', 'home'), bond('tudora', '>=', 15)],
      text: `Matei looks at Tudora first. She nods: go on, then. "A bell," he says. "When the day shuts. It's far away up the stream, and then it's in here." He taps his breastbone.`,
      fx: [set('tudora_bell_known'), note('tudora.bell')] },
    { label: 'Ask Matei who the bell rings for', id: 'bell2', if: [said('tudora', 'bell'), bond('tudora', '>=', 25)],
      text: [
        { if: [flag('tudora_version')], t: `"It used to ring for everybody," Matei says. "Now it's only got me." Tudora stops sewing. "The breath before the scream," she says quietly. She means the boy can hear the part that hasn't come yet.` },
        { t: `"It used to ring for everybody," Matei says. "Now it's only got me." Tudora puts down her sewing. "There's no bell up there. I've stood where he stands. But he doesn't lie. He doesn't know how."` },
      ],
      fx: [note('tudora.bell_matei'), tense(3)] },
    { label: 'Show Matei the tooth tin', id: 'tin', once: true, if: [has('tooth_tin')],
      text: `You open the tooth tin and hold it out. Matei goes through the paper scraps without reading them, picks out the one blank scrap and holds it to his ear, the way you would hold a shell.`,
      fx: [set('tudora_tin'), note('tudora.tin'), tense(3)], goto: 'tudora.tin' },

    // ---- Tudora: the night, her life, what she teaches
    { label: 'Ask what she thinks the Hush was', id: 'hush', once: true, if: [flag('know_hush'), said('tudora', 'from'), bond('tudora', '>=', 10)],
      text: `"You know when a child falls, and there's a breath before it screams? The whole valley took that breath." She crosses herself. "I don't think the scream has come yet." She means it isn't over.`,
      fx: [set('tudora_version'), note('tudora.hush_view'), tense(3)] },
    { label: 'Ask where she was when the sound stopped', id: 'oven', if: [said('tudora', 'hush'), bond('tudora', '>=', 20)],
      text: `"At my oven, with the bread for the next day." She is quiet. "My husband was out in the yard with the cow. When the sound came back he walked off down the lane without his coat. I didn't go after him."`,
      fx: [note('tudora.oven')] },
    { label: 'Ask if the boy is warm enough', once: true, if: [said('tudora', 'from'), bond('tudora', '>=', 10)],
      text: `"That coat was thin in October." She pinches his sleeve. "Three lots of wool and a spool of thread, and I'd make him one to see March. I've nothing to trade you for it but my cooking."`,
      fx: [set('tudora_coat_asked'), note('tudora.coat')] },
    { label: 'Give her wool and thread for the coat', if: [flag('tudora_coat_asked'), noflag('tudora_coat_wool')],
      needs: [has('wool', 3), has('thread')], hint: 'Three lots of raw wool and a spool of thread.',
      text: `She weighs the wool in both hands and says nothing for a moment. Then she is all business: washing, teasing, the spindle turning. Matei is set to carding and complains about it with great dignity.`,
      fx: [take('wool', 3), take('thread'), set('tudora_coat_wool'), bondUp('tudora', 8), remember('tudora', 'You brought wool for the boy\'s coat.')] },
    { label: 'Lend her a needle to finish the coat', if: [flag('tudora_coat_wool'), noflag('tudora_coat_done')],
      needs: [hasTag('sew')], hint: 'She has no needle. A sewing kit or an awl would do.', time: 60,
      text: `She sews the last seam. The coat is grey, thick and a year too big. Matei stands in it like a small bishop. From the offcuts she makes you a pair of mittens, and shows you how felt boots go together.`,
      fx: [set('tudora_coat_done'), learn('felt_boots_make'), give('mittens'), bondUp('tudora', 10), st('mind', 5),
           remember('tudora', 'Matei has a winter coat because of you.')] },
    { label: 'Ask how she keeps fruit through winter', once: true, time: 30,
      if: [bond('tudora', '>=', 8), any(said('tudora', 'eaten_no'), said('tudora', 'eaten_yes'))],
      text: `"Boil the jar, boil the fruit, fill it to the lip and turn it upside down till it's cold." She makes Matei say it back to her. "Air is what spoils it. Air and hurry."`,
      fx: [learn('make_preserve'), bondUp('tudora', 2)] },
    { label: 'Ask her how to sour cabbage', was: 'Ask about the cabbage barrel', once: true, time: 30,
      if: [bond('tudora', '>=', 15), any(said('tudora', 'eaten_no'), said('tudora', 'eaten_yes'))],
      text: `"Salt, water, a stone on top, and then you leave it alone. That's the hard part." She shows you with her hands how tight to pack it. "It stinks for a week. Then it keeps you alive till Easter."`,
      fx: [learn('sour_cabbage'), bondUp('tudora', 2)] },
    { label: 'Ask her to show you how to make turtă dulce', was: 'Ask what the sweet smell was', once: true, time: 40,
      if: [bond('tudora', '>=', 30)],
      text: `"Honey, flour, and a walnut on top so the saints can find it." She doesn't write anything down; she moves your hands through it. Matei watches the whole time, very seriously, in case there is a bowl to lick.`,
      fx: [learn('honey_cake_bake'), bondUp('tudora', 3), st('mind', 4)] },
    { label: 'Ask about the spindle', once: true, if: [npcIs('tudora', 'home'), bond('tudora', '>=', 15)],
      text: `"My grandmother's, and hers before that. I've spun off that thread since I was nine and never come to the end of it." She laughs. "I stopped looking. Some things you don't pull." She is only half joking.`,
      fx: [note('tudora.spindle')] },
    { label: 'Ask what she makes of the nurse', if: [npcIs('ilinca', 'home'), npcIs('tudora', 'home')],
      text: `"She washes her hands as if she's angry with them. Good woman. She wants feeding." Tudora lowers her voice. "She looked in the boy's ears twice and thinks I didn't see. Let her. It's kindly meant."` },
    { label: 'Ask what she thinks of Father Simion', id: 'simion', if: [npcIs('simion', 'known')],
      text: [
        { if: [flag('simion_condemned'), flag('tudora_secret')], t: `"Matei says you told the priest he called them into the trees." She keeps her eyes on her work. "He christened half this valley. He'd have known whose boy this is." Then, quietly: "God forgive me, I'm glad he's gone."` },
        { if: [flag('simion_condemned')], t: `"Matei says you told the priest he called them into the trees." She keeps her eyes on her work. "Somebody had to say it to him." Then, quietly: "I'm glad he's gone, and ashamed of being glad." She doesn't say why.` },
        { if: [npcIs('simion', 'dead')], t: `"God rest him." She crosses herself and pulls the boy closer. She says nothing else about the priest.` },
        { if: [npcIs('simion', 'home'), at('cabin')], t: `She watches the priest across the room. "He looks at the boy too long. Every time." She moves Matei round to her other side.` },
        { t: `"Is he still up at the church?" She keeps her eyes on her work. "Did he ask about us? About the boy?" When you shake your head, she lets her breath out. "Good. Don't tell him we're here."` },
      ] },

    // ---- late: whose boy (a dodge first; pressing needs trust)
    { label: 'Ask about the boy\'s old coat', id: 'oldcoat',
      if: [flag('tudora_coat_done'), noflag('tudora_secret'), at('cabin'), afterDark(), since('tudora_shut', '>=', 2)],
      goto: 'tudora.oldcoat' },
  ],

  scenes: [
    // ---------------------------------------------------------------- moving in
    {
      id: 'tudora.movein',
      text: [
        { if: [npcIs('tudora', 'guest'), not(roomFor())], t: `Tudora puts her hands flat on her knees. "I'll ask you straight. There's no bed for us here, I can see that. Can we stay by the fire a while longer, until there's room?"` },
        { if: [npcIs('tudora', 'guest')], t: `Tudora puts her hands flat on her knees. "I'll ask you straight. We can't walk the whole valley. Can we stay? Not a night. Stay." Matei looks at you and waits.` },
        { t: `Tudora stands and holds her shawl closed at the throat. "One night. By the fire, on the floor, anywhere." She puts her hand on the boy's head. "Not for me. For him."` },
      ],
      choices: [
        { label: 'Tell them they can stay tonight', if: [not(npcIs('tudora', 'guest'))],
          text: `She shuts her eyes for a moment. "God keep you." She has the boy's boots off before you have put a log on.`,
          fx: [...STAY, later('tudora.morning', 1), bondUp('tudora', 4), st('mind', 3), tense(-3), remember('tudora', 'You let them stay the night.')],
          goto: 'end' },
        { label: 'Tell them they can stay another night', if: [npcIs('tudora', 'guest')],
          text: [
            { if: [not(roomFor())], t: `"Another night, then, and another after it if we must." She isn't complaining. "The floor's warm. We've had worse."` },
            { t: `"Another night." She nods slowly. "And then you'll have to say, one way or the other." She isn't angry. She needs to know.` },
          ],
          fx: [...STAY, later('tudora.morning', 1), bondUp('tudora', 2), remember('tudora', 'You let them stay another night.')],
          goto: 'end' },
        { label: 'Ask them to live here', needs: [roomFor()], hint: 'There is no bed for them. A second bunk or a sleeping loft would make room.',
          text: `Tudora doesn't answer at once. Then she lets out a long breath and her shoulders come down. Matei looks up at her. "I told you," he says.`,
          fx: [npcTo('tudora', 'join'), set('tudora_asked'), unset('tudora_waiting'), bondUp('tudora', 8), st('mind', 6), tense(-6), note('tudora.person'),
               remember('tudora', 'You asked them to live here.')],
          goto: 'end' },
        { label: 'Give them food and send them on', if: [not(TURNED_AWAY)], needs: [hasTag('meal')], hint: 'You have nothing ready to eat to give them.',
          text: `She wraps the food in her shawl. She doesn't thank you and she doesn't complain. At the edge of the trees the boy turns round and looks at your chimney for a long time.`,
          fx: [takeTag('meal'), ...SENT], goto: 'end' },
        { label: 'Give them food and send them on', if: [TURNED_AWAY], needs: [hasTag('meal')], hint: 'You have nothing ready to eat to give them.',
          text: `She takes the food. "Down the valley, then," she says, to the boy and not to you. They go, and this time he doesn't look back.`,
          fx: [takeTag('meal'), ...GONE], goto: 'end' },
        { label: 'Send them on', if: [not(TURNED_AWAY)],
          text: `She nods as if she expected nothing else. She ties up their bundle and takes the boy's hand, and they go. At the edge of the trees he turns and looks at your chimney for a long time.`,
          fx: [...SENT], goto: 'end' },
        { label: 'Send them on', if: [TURNED_AWAY],
          text: `"Down the valley, then," she says, to the boy and not to you. They go, and this time he doesn't look back.`,
          fx: [...GONE], goto: 'end' },
      ],
    },

    // ---------------------------------------------------------------- Matei's questions
    {
      id: 'tudora.q_fire',
      text: `Matei puts his chin on the table. "Why does the fire only talk when it's hungry?" Tudora rolls her eyes at the ceiling. Matei waits. He is ready to wait as long as it takes.`,
      onEnter: [set('tudora_q1')],
      choices: [
        { label: '"Same as you."',
          text: `He thinks about this, very fairly. "No. I talk when I'm full, too." He nods at the fireplace. "It's more polite than me." Tudora laughs so hard she has to put the knife down.`,
          fx: [bondUp('tudora', 4), st('mind', 4), tense(-3)] },
        { label: '"It is the wood talking. The sap boils."',
          text: `"So the wood's saying ow." He looks at the next log with new respect. For the rest of the day he says sorry to every stick before it goes on.`,
          fx: [bondUp('tudora', 3), st('mind', 3), tense(-2)] },
        { label: '"I do not know."',
          text: `"Nobody does," he says, comforted. "I asked a priest once." Tudora looks up sharply at that, then back down at her work. She didn't know he had.`,
          fx: [bondUp('tudora', 3), st('mind', 2)] },
      ],
    },
    {
      id: 'tudora.q_name',
      text: `Matei watches you lace your boots. "If nobody says your name for a whole winter," he asks, "is it still yours? Or does it go back?"`,
      onEnter: [set('tudora_q2')],
      choices: [
        { label: '"It is still yours."',
          text: `"Good." He lets his breath out. "I say mine in my head at night. In case." He won't tell you in case of what, and goes off to count the logs.`,
          fx: [bondUp('tudora', 3), st('mind', 2), remember('tudora', 'You told Matei a name stays yours.')] },
        { label: '"Go back where?"',
          text: `He points at the floor. Not at the door, not at the trees: straight down at the boards. Then he shrugs like any boy and asks what there is for supper.`,
          fx: [tense(5), st('mind', -2), note('tudora.down')] },
        { label: '"I have been wondering that myself."',
          text: [
            { if: [said('tudora', 'name')], t: `"I'm still listening for yours," he says. "Nothing yet. They don't go far." Tudora tells him to stop bothering people. He hasn't bothered you.` },
            { t: `He studies you. "Because you don't know yours." He doesn't say it unkindly. "They don't go far," he says. Tudora tells him to stop bothering people. He hasn't bothered you.` },
          ],
          fx: [bondUp('tudora', 4), st('mind', 3), remember('tudora', 'Matei is listening out for your name.')] },
      ],
    },
    {
      id: 'tudora.q_before',
      text: `Matei waits until Tudora has gone out for water. Then, very quietly: "Were you somebody before? I was. I can't get at it. It's like when a tooth comes out and your tongue keeps going to the gap."`,
      choices: [
        { label: '"Yes. I think I was."',
          text: `He nods, and puts his hand in yours for exactly as long as it takes Tudora to cross the clearing. When the latch lifts he is drawing again and humming, a boy with no questions at all.`,
          fx: [bondUp('tudora', 5), st('mind', 4), note('tudora.before'), remember('tudora', 'You and Matei agreed you were both somebody, before.')] },
        { label: '"You are somebody now."',
          text: `"I know that." He gives you a patient look. "That's not what I asked." He lets you off, though, and shows you how to make his tin cup ring by flicking it.`,
          fx: [bondUp('tudora', 2), st('mind', 2), note('tudora.before')] },
      ],
    },
    {
      id: 'tudora.tin',
      text: `He listens for a long time. Tudora has stopped sewing and is watching him.`,
      choices: [
        { label: '"What can you hear?"',
          text: `"Nothing yet." He folds the scrap small, puts it back in the tin with the others and gives the tin back to you, very carefully.` },
        { label: 'Take the tin back',
          text: `He lets you. His eyes follow it all the way. Tudora picks up her sewing again, and her hands are not quite steady.` },
      ],
    },

    // ---------------------------------------------------------------- the name tape
    {
      id: 'tudora.oldcoat',
      text: `She is unpicking the boy's old coat for its lining. When you ask, she folds the collar under her hand. "It was his. It's done with now." She doesn't want to talk about it.`,
      choices: [
        { label: 'Press her about the collar', if: [CAN_PRESS], goto: 'tudora.secret' },
        { label: 'Press her about the collar', if: [not(CAN_PRESS)],
          text: `"I said it's done with." She rolls the coat up tight, pushes it into their bundle, and goes to sit by the boy with her back to you.`,
          fx: [bondUp('tudora', -4), stamp('tudora_shut')], goto: 'end' },
        { label: 'Let it go', time: 5,
          text: `You talk about the boy's boots instead. After a while she goes back to her unpicking, slower than before.` },
      ],
    },
    {
      id: 'tudora.secret',
      text: [
        { if: [flag('tudora_tin')], t: `She looks at you for a long time. "You saw him with that blank paper," she says. Then she turns the collar out. Inside is a name tape sewn in red thread, and the surname on it is not hers.` },
        { t: `She looks at you for a long time. Then she turns the collar out. Inside is a name tape sewn in red thread, and the surname on it is not hers. She waits until Matei's breathing is slow.` },
      ],
      choices: [
        { label: 'Wait for her to speak',
          text: `"He isn't mine. The day after the quiet, he was standing in our lane in his socks, quite dry. He took my hand. He's never said where his people are. I've never asked. God forgive me, I don't want to know."`,
          fx: [set('tudora_secret'), note('tudora.matei'), bondUp('tudora', 8), remember('tudora', 'She told you where she found Matei.')],
          goto: 'tudora.secret_after' },
        { label: 'Fold the tape away and say nothing',
          text: `You fold the tape small and put it in her apron pocket. Her eyes fill. "Another time," she says. "I'll tell you another time." She never does, and you both know what it was.`,
          fx: [set('tudora_secret'), note('tudora.matei_tape'), bondUp('tudora', 6), remember('tudora', 'You did not make her say it.')] },
      ],
    },
    {
      id: 'tudora.secret_after',
      text: `She turns the tape face down on the table. "Somebody sewed that. Somebody counted his buttons. If they come back for him..." She can't finish it.`,
      choices: [
        { label: '"He chose your hand."',
          text: `"He did." She wipes her face with her wrist, as she does over onions. "A whole lane to stand in, and he came and took mine." She sews the tape into the new coat, inside the collar, where it won't show.`,
          fx: [bondUp('tudora', 6), st('mind', 4), tense(-3)] },
        { label: '"Then he will have two families."',
          text: `She laughs, wet and startled. "Listen to you. You should have been a priest, or a liar." She squeezes your arm hard. She is grateful, and she doesn't know how to say so.`,
          fx: [bondUp('tudora', 5), st('mind', 4), tense(-3)] },
      ],
    },

    // ---------------------------------------------------------------- the voice
    {
      id: 'tudora.voice',
      text: `Tudora pulls the door shut on the boy's chatter. "He says something out here knows a new name," she says. "He says it learned it from this house." She looks at you steadily. "Did you answer something?"`,
      onEnter: [set('tudora_voice_asked'), stamp('tudora_voice')],
      choices: [
        { label: 'Tell her the truth',
          text: `She shuts her eyes. Then she goes round the outside of the house touching every windowsill, her lips moving. "Don't be sorry. Be careful. I can live in a house with a fool. Not with a liar."`,
          fx: [set('tudora_told_truth'), bondUp('tudora', -3), tense(3), remember('tudora', 'You told her you had answered the voice.')] },
        { label: '"No. He is imagining it."',
          text: `"I see." She opens the door again. Matei looks from you to her and says mildly, "That's not true." He isn't being rude; he is only saying it. Tudora goes in and starts, quietly, to fold their things.`,
          fx: [set('tudora_lied'), bondUp('tudora', -15), st('mind', -4), remember('tudora', 'You lied to her about the voice.')],
          goto: 'end' },
      ],
    },
  ],
};

export const encounters: Encounter[] = [
  // ---------------------------------------------------------------- they come out of the trees
  {
    id: 'tudora.arrival', trig: 'cabin', cat: 'human', beats: ['curiosity', 'suspense'], w: 8, once: true, visit: 'yard',
    when: [day('>=', 8), npcIs('tudora', 'unknown'), phase('morning', 'afternoon', 'dusk'), fire('>=', 13)],
    onEnter: [cue('figure')],
    text: `Two figures at the edge of the clearing, one tall, one small: a woman with a bundle, and a child holding her skirt. They have stopped where the trees stop, and they come no nearer.`,
    door: `A woman in a dark headscarf with a bundle on her back, and a thin child holding on to her skirt. Her right hand stays down at her side, out of sight. They are too far off to see faces.`,
    choices: [
      { label: 'Go out to them', time: 5, goto: 'tudora.arrival_out' },
      { label: 'Call to them from the door', goto: 'tudora.arrival_call' },
      { label: 'Stay inside and watch',
        text: `They stand there a long time. Then the woman lifts the child onto her hip and goes back in among the trees. The boy watches your window over her shoulder all the way.`,
        fx: [set('tudora_ignored'), later('tudora.woodshed', 2), st('mind', -3)] },
    ],
    sub: [
      {
        id: 'tudora.arrival_call',
        text: `You open the door and call across the clearing. The woman pulls the boy behind her skirt. "Who else is in there?" she calls back. She doesn't come any closer.`,
        choices: [
          { label: 'Tell her you are alone', if: [residents('==', 0)], time: 5,
            text: `She thinks about it for a long moment. Then she comes across the clearing, slowly, with the boy behind her.`,
            goto: 'tudora.arrival_out' },
          { label: 'Tell her who else lives here', if: [residents('>=', 1)], time: 5,
            text: `You tell her. "And you'd let two more in?" She doesn't wait for an answer. She comes across the clearing, slowly, with the boy behind her.`,
            goto: 'tudora.arrival_out' },
          { label: 'Go out to them', time: 5, goto: 'tudora.arrival_out' },
          NOTHING_HERE,
        ],
      },
      {
        id: 'tudora.arrival_out',
        text: `Close to, she is grey with tiredness. She keeps the boy behind her and holds a kitchen knife low against her skirt. "We're not stealing," she says. "We saw smoke."`,
        choices: [
          KNIFE_AWAY,
          { label: '"What do you want?"',
            text: `"One night by a fire. That's all." Her knife hand doesn't move. "I can cook. I can work. He eats like a bird." The boy looks up at her as if this were news to him.`,
            goto: 'tudora.arrival_ask' },
          TAKE_KNIFE,
          NOTHING_HERE,
        ],
      },
      {
        id: 'tudora.arrival_ask',
        text: `The knife stays where it is, low against her skirt. The boy has started to shiver.`,
        choices: [KNIFE_AWAY, TAKE_KNIFE, NOTHING_HERE],
      },
      {
        id: 'tudora.arrival_in',
        onEnter: [npcTo('tudora', 'meet')],
        text: [
          { if: [flag('tudora_knife')], t: `You put her knife on the table. She sits on the edge of the bench, as far from you as it allows. "Tudora," she says. "He's Matei." The boy goes straight to the fireplace and says hello to it, politely.` },
          { t: `At the door she puts the knife away in her shawl, handle up. "Tudora," she says. "He's Matei." The boy goes straight to the fireplace. "Hello," he tells it, quite politely. "We're the ones from the trees."` },
        ],
        choices: [
          { label: 'Sit down with them by the fire',
            fx: [st('mind', 4), tense(-4), note('tudora.person'), talk('tudora')] },
          { label: 'Build up the fire first', needs: [hasTag('log')], hint: 'You have no log to hand.', time: 5,
            text: `You build the fire up. Matei watches every move, and nods when the log catches, as if you had passed something. Tudora takes her shawl off at last.`,
            fx: [takeTag('log'), fireAdd(15), bondUp('tudora', 2), st('mind', 4), tense(-4), note('tudora.person'), talk('tudora')] },
        ],
      },
    ],
  },

  // you watched them from the window: two days later they are asleep in your woodshed
  {
    id: 'tudora.woodshed', trig: 'cabin', cat: 'human', beats: ['curiosity', 'relief'], w: 0, once: true, visit: 'yard',
    when: [flag('tudora_ignored'), npcIs('tudora', 'unknown'), phase('dawn', 'morning')],
    text: `From the doorstep you can see into the woodshed. The woman and the boy from the treeline are asleep on the bark litter behind the pile, under one shawl. She has not touched a single log.`,
    choices: [
      { label: 'Wake them and bring them in', time: 5,
        text: `She is on her feet before she is awake, apologising. "Tudora. He's Matei. We took nothing." The boy yawns at you. "I told her you would," he says. "It just took you a while."`,
        fx: [npcTo('tudora', 'meet'), bondUp('tudora', 3), st('mind', 4), tense(-3), note('tudora.person'),
             remember('tudora', 'You watched them from the window, then brought them in from the woodshed.'), talk('tudora')] },
      { label: 'Leave food beside them and go back in', needs: [hasTag('meal')], hint: 'You have nothing ready to eat to leave them.',
        text: `You set the food down by her hand and go back in. When you look again the woodshed is empty, the bark litter swept and the food gone. A small footprint by the door points at the cabin, then away.`,
        fx: [takeTag('meal'), npcTo('tudora', 'meet'), ...GONE] },
      { label: 'Leave them be and go back in',
        text: `You go back in without a sound. When you look again the woodshed is empty and the bark litter swept. They have gone on down the valley.`,
        fx: [npcTo('tudora', 'meet'), ...GONE] },
    ],
  },

  // sent on once: on a cold night they are back, in the woodshed
  {
    id: 'tudora.shed_cold', trig: 'night', cat: 'human', beats: ['unease', 'relief'], w: 0, once: true, expire: 20, visit: 'yard',
    when: [flag('tudora_sent'), any(npcIs('tudora', 'unknown'), npcIs('tudora', 'met')), not(npcIs('tudora', 'guest')),
      any(season('firstsnow', 'winter'), wx('frost', 'snow', 'blizzard', 'gale'))],
    text: [
      { if: [woke()], t: `You wake to a cough from the woodshed, and then a child's voice, hushed at once.` },
      { t: `A cough from the woodshed, and then a child's voice, hushed at once.` },
    ],
    choices: [
      { label: 'Go out to the woodshed', time: 5, goto: 'tudora.shed_cold_in' },
      { label: 'Stay where you are',
        text: [
          { if: [woke()], t: `You lie still. The coughing stops, and after a while you hear two sets of steps going away down the path, one long, one short.` },
          { t: `You stay where you are. The coughing stops, and after a while you hear two sets of steps going away down the path, one long, one short.` },
        ],
        fx: [npcTo('tudora', 'meet'), ...GONE, sleepOn(0.6)] },
    ],
    sub: [
      {
        id: 'tudora.shed_cold_in',
        text: [
          { if: [npcIs('tudora', 'unknown')], t: `The woman from the treeline is against the back wall with the boy inside her shawl. She is awake. "He couldn't go on," she says. "We'll be gone before it's light."` },
          { t: `Tudora is against the back wall with the boy inside her shawl. She is awake. "He couldn't go on," she says. "We'll be gone before it's light."` },
        ],
        choices: [
          { label: 'Bring them in to the fire',
            text: `She doesn't argue. She carries the boy in, lays him down by the fire and sits beside him with her back to the wall. She is asleep before you have shut the door.`,
            fx: [npcTo('tudora', 'meet'), ...STAY, later('tudora.morning', 0), bondUp('tudora', 6), st('mind', 4), tense(-3), note('tudora.person'),
                 remember('tudora', 'You brought them in from the woodshed on a cold night.'), sleepOn(0.8)] },
          { label: 'Tell them they cannot stay',
            text: `She gets up without a word and lifts the boy onto her hip. They go off down the path into the dark, and neither of them looks back.`,
            fx: [npcTo('tudora', 'meet'), ...GONE, tense(3), sleepOn(0.6)] },
        ],
      },
    ],
  },

  // the morning after a night as guests: she asks plainly
  {
    id: 'tudora.morning', trig: 'dawn', cat: 'human', beats: ['relief', 'curiosity'], w: 0, once: true, awake: true, expire: 1,
    when: [npcIs('tudora', 'guest'), flag('tudora_waiting')],
    text: [
      { if: [woke()], t: `You wake to the fire being fed, one stick at a time. Tudora is up and dressed, and the boy is still asleep under her shawl. She sees that you are awake, and waits.` },
      { t: `Tudora is up and dressed, and the boy is still asleep under her shawl. She has been feeding the fire one stick at a time. When you look at her, she straightens up.` },
    ],
    choices: [
      { label: 'Get up and hear what she has to say', if: [woke()], goto: 'tudora.movein' },
      { label: 'Hear what she has to say', if: [awake()], goto: 'tudora.movein' },
    ],
  },

  // nobody answered her: they go on
  {
    id: 'tudora.went_on', trig: 'cabin', cat: 'human', beats: ['unease'], w: 0, once: true,
    when: [flag('tudora_waiting'), npcIs('tudora', 'met'), not(npcIs('tudora', 'guest')), phase('dawn', 'morning', 'afternoon', 'dusk')],
    onEnter: [unset('tudora_waiting'), npcTo('tudora', 'leave'), note('tudora.gone')],
    text: `The place by the fire where Tudora and the boy slept is swept, and their bundle is gone. They waited for an answer from you and never got one. They have gone on down the valley.`,
    choices: [
      { label: 'Look down the path', time: 5, text: `The path is empty as far as you can see.`, fx: [st('mind', -4)] },
      { label: 'Let them go', text: `You don't go after them.`, fx: [st('mind', -2)] },
    ],
  },

  // ---------------------------------------------------------------- the bell
  {
    id: 'tudora.bell', title: 'The Child and the Bell',
    trig: 'cabin', cat: 'human', beats: ['suspense', 'unease'], w: 8, once: true,
    when: [npcIs('tudora', 'home'), phase('dusk'), flag('tudora_bell_known')],
    onEnter: [snd('silence')],
    text: `Matei puts down his spoon. "It's ringing," he says to nobody, and walks out of the open door in his socks. Tudora has gone out for water. You hear nothing at all.`,
    choices: [
      { label: 'Follow him', risk: 'uncertain', time: 180,
        outcomes: [
          { w: 3, mods: [{ if: [hasTag('light')], mul: 2 }],
            text: `He walks without hurrying, up the stream and on under the beeches, a long way. He stops at a ring of nine posts round a small roofed cross. "Here," he says. There is no bell. Then he lets you carry him home.`,
            fx: [discover('shrine'), set('tudora_bell_followed'), later('tudora.bell_night', 0), bondUp('tudora', 6), tense(6), note('tudora.bell_place'),
                 remember('tudora', 'You followed Matei to where the bell rings, and carried him home.')] },
          { w: 1,
            text: `You lose him under the beeches and find him again in a ring of nine posts round a small roofed cross, quite calm. There is no bell. Carrying him home in the dark, you turn your ankle on a root.`,
            fx: [discover('shrine'), set('tudora_bell_followed'), later('tudora.bell_night', 0), hurt('sprain'), bondUp('tudora', 6), tense(8), note('tudora.bell_place'),
                 remember('tudora', 'You followed Matei to where the bell rings, and carried him home.')] },
        ] },
      { label: 'Catch him and hold him',
        text: `He doesn't fight. He stands in your arms like a post, facing the trees, until the light has gone. Then: "It stopped." He is seven again, and hungry, and wants to know why you are squeezing.`,
        fx: [set('tudora_bell_held'), later('tudora.bell_night', 0), bondUp('tudora', 3), tense(4), st('mind', -2), remember('tudora', 'You held Matei back from the bell.')] },
      { label: 'Ring the silent bell', if: [has('silent_bell')],
        text: `You swing it and hear nothing. Matei stops at the edge of the clearing and turns round with his whole face open. "It heard," he says. "It says thank you." He comes in and finishes his soup.`,
        fx: [set('tudora_bell_rung'), later('tudora.bell_night', 0), bondUp('tudora', 10), st('mind', 6), tense(-6), note('tudora.bell_answer'),
             remember('tudora', 'You rang a bell only Matei could hear.')] },
    ],
  },
  // that night: what came of following him, holding him, or ringing it
  {
    id: 'tudora.bell_night', trig: 'night', cat: 'human', beats: ['unease', 'curiosity'], w: 0, once: true, expire: 3, visit: 'yard',
    when: [npcIs('tudora', 'home'), any(flag('tudora_bell_rung'), flag('tudora_bell_held'), flag('tudora_bell_followed'))],
    text: [
      { if: [flag('tudora_bell_rung'), woke()], t: `You wake. Matei is kneeling on the bench at the window, looking out. "It came close to say thank you," he whispers. "It's gone now."` },
      { if: [flag('tudora_bell_rung')], t: `Matei gets up and kneels on the bench at the window, looking out. "It came close to say thank you," he whispers to you. "It's gone now."` },
      { if: [flag('tudora_bell_held'), flag('door_barred'), woke()], t: `You wake to a scraping at the door. Matei is there in his socks, fast asleep, with both hands on the bar, trying to lift it. He can't.` },
      { if: [flag('tudora_bell_held'), flag('door_barred')], t: `A scraping at the door. Matei is there in his socks, fast asleep, with both hands on the bar, trying to lift it. He can't.` },
      { if: [flag('tudora_bell_held'), flag('ash_line_laid'), woke()], t: `You wake. Matei is at the door in his socks, fast asleep, with his toes against the line of ash. He doesn't step over it.` },
      { if: [flag('tudora_bell_held'), flag('ash_line_laid')], t: `Matei gets up in his socks, fast asleep, and walks to the door. He stops with his toes against the line of ash and doesn't step over it.` },
      { if: [flag('tudora_bell_held'), woke()], t: `You wake cold. The door is open a hand's width, and Matei is standing on the step outside in his socks, fast asleep, facing the trees.` },
      { if: [flag('tudora_bell_held')], t: `A draught. The door is open a hand's width, and Matei is standing on the step outside in his socks, fast asleep, facing the trees.` },
      { if: [woke()], t: `You wake and get up to see to the fire. In the ash on the hearthstone there are small bare footprints going from the fire to the door. Matei is asleep, with his socks on.` },
      { t: `You get up to see to the fire. In the ash on the hearthstone there are small bare footprints going from the fire to the door. You heard nobody. Matei is asleep, with his socks on.` },
    ],
    choices: [
      // he rang it and it answered
      { label: 'Let him watch', if: [flag('tudora_bell_rung')],
        text: `After a while he lies down again and is asleep at once. The cabin is quiet. It is a good quiet.`,
        fx: [st('mind', 5), tense(-6), sleepOn()] },
      { label: 'Ask him what came', if: [flag('tudora_bell_rung')],
        text: `"The one the bell is for," he whispers. "It wanted to know who rang." He yawns. "I told it you." Then he lies down and is asleep at once.`,
        fx: [st('mind', -2), tense(5), sleepOn(0.8)] },
      // you held him back from it
      { label: 'Carry him back to bed', if: [flag('tudora_bell_held')],
        text: [
          { if: [any(flag('door_barred'), flag('ash_line_laid'))], t: `He doesn't wake. Tudora takes him from you without a word and holds him until his breathing slows.` },
          { t: `His feet are like ice. You shut the door with your heel. Tudora takes him from you without a word and holds him until he is warm.` },
        ],
        fx: [tense(4), st('mind', -2), sleepOn(0.7)] },
      { label: 'Wake him', if: [flag('tudora_bell_held')],
        text: `He wakes all at once and doesn't know where he is. Then he does. "It only wanted to see me," he says, and starts to cry, very quietly.`,
        fx: [tense(6), st('mind', -4), sleepOn(0.6)] },
      // you followed him there
      { label: 'Sweep the prints into the fire', if: [flag('tudora_bell_followed')], time: 5,
        text: `You brush them into the grate with the side of your hand. The ash takes them. Matei sleeps on.`,
        fx: [st('mind', -2), tense(3), sleepOn()] },
      { label: 'Leave them where they are', if: [flag('tudora_bell_followed')],
        text: `You leave them. They are the size of Matei's feet, and Matei is asleep with his socks on.`,
        fx: [mark('ash_prints'), st('mind', -3), tense(5), sleepOn()] },
    ],
  },

  // ---------------------------------------------------------------- daily life
  {
    id: 'tudora.cold', trig: 'dawn', cat: 'human', beats: ['unease'], w: 8, cd: 1,
    when: [npcIs('tudora', 'home'), fire('<=', 5), BARE],
    text: [
      { if: [woke()], t: `You wake cold. The fireplace is grey. Tudora sits on the bench with Matei inside her coat and her chin on his head. She is not cooking. There is nothing in the house to cook.` },
      { t: `The fireplace is grey. Tudora sits on the bench with Matei inside her coat and her chin on his head. She is not cooking. There is nothing in the house to cook.` },
    ],
    choices: [
      { label: 'Promise her fire and food by dark',
        text: [
          { if: [woke()], t: `You get up and promise. "I believe you mean it." She rubs the boy's back through the wool. "I carried him out of one cold house. I won't sit and watch another one happen to him."` },
          { t: `"I believe you mean it." She rubs the boy's back through the wool. "I carried him out of one cold house. I won't sit and watch another one happen to him."` },
        ],
        fx: [inc('tudora_cold'), bondUp('tudora', -3)] },
      { label: 'Give the boy your blanket', if: [has('blanket')],
        text: [
          { if: [woke()], t: `You get up and wrap him in your blanket to the ears. Tudora looks at you over his head for a long moment. "One more day," she says, as if you had asked. "Light it. Please."` },
          { t: `You wrap him in your blanket to the ears. Tudora looks at you over his head for a long moment. "One more day," she says, as if you had asked. "Light it. Please."` },
        ],
        fx: [take('blanket'), st('warmth', -5), bondUp('tudora', 2), remember('tudora', 'You gave Matei your blanket on a cold morning.')] },
    ],
  },
  {
    id: 'tudora.baking', trig: 'cabin', cat: 'quiet', beats: ['comfort'], w: 3, cd: 8,
    when: [npcIs('tudora', 'home'), fire('>=', 25), phase('morning', 'afternoon'), has('flour')],
    onEnter: [take('flour')],
    text: `The cabin smells of toasting flour. Tudora has flat loaves on the hearthstone and turns them with her bare fingers. Matei is counting the logs aloud and has reached a number he invented.`,
    choices: [
      { label: 'Take the piece she holds out',
        text: `It burns your fingers and you eat it anyway: crust and steam. "Slowly," Tudora says. "It's not going anywhere. Nor are you, today." She wraps the rest for the shelf.`,
        fx: [st('food', 10), st('mind', 5), st('warmth', 2), tense(-4), give('flatbread', 1)] },
      { label: 'Help Matei with his counting',
        text: `"After forty-twelve comes what?" You tell him. He is disappointed in the real number and decides to keep his own for best. Tudora wraps the loaves for the shelf.`,
        fx: [st('mind', 5), tense(-4), bondUp('tudora', 2), give('flatbread', 2)] },
    ],
  },
  {
    id: 'tudora.window', trig: 'night', cat: 'human', beats: ['unease', 'curiosity'], w: 3, once: true, visit: 'window',
    when: [npcIs('tudora', 'home'), bond('tudora', '>=', 10)],
    text: [
      { if: [woke()], t: `You wake. Matei is standing on the bench in his nightshirt with his forehead against the window, whispering. He stops and listens, as you do when it is the other person's turn.` },
      { t: `Matei has got up in his nightshirt and is standing on the bench with his forehead against the window, whispering. He stops and listens, as you do when it is the other person's turn.` },
    ],
    choices: [
      { label: 'Ask who he is talking to',
        text: `"The tall one. It doesn't talk back, it just stands." He lets you lift him down. "I was telling it we're full up. It didn't know. It thought there was still room."`,
        fx: [tense(8), st('mind', -4), note('tudora.tall'), cue('figure'), sleepOn(0.8)] },
      { label: 'Carry him back to bed',
        text: `He weighs nothing. Half asleep already, he says into your shoulder, "You should put the lamp in the window. It likes to know where the edges are." Then he is asleep.`,
        fx: [tense(4), st('mind', -1), bondUp('tudora', 2), sleepOn()] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'tudora.person', tab: 'person', title: 'Tudora and Matei',
    text: `A woman who can cook something out of very little, and a thin boy of about seven who listens to things nobody else hears. They came out of the trees and stopped at the edge of the clearing.` },
  { id: 'tudora.bell', tab: 'question', title: 'The bell Matei hears',
    text: `Matei hears a bell when the day ends: far off up the stream, and then inside his chest. Nobody else hears it.` },
  { id: 'tudora.bell_matei', tab: 'question', title: 'It used to ring for everybody',
    text: `Matei says the bell used to ring for everybody, and now it rings only for him. Tudora says there is no bell up there, and that the boy does not know how to lie.` },
  { id: 'tudora.bell_place', tab: 'place', title: 'Where the bell rings',
    text: `I followed Matei at dusk, up the stream and on under the beeches, to a ring of nine posts round a small roofed cross. There is no bell there. He said, "Here."` },
  { id: 'tudora.bell_answer', tab: 'fact', title: 'It heard',
    text: `I rang the clapperless bell at dusk and heard nothing. Matei stopped at the edge of the clearing and said it had heard, and that it said thank you.` },
  { id: 'tudora.hush_view', tab: 'question', title: 'The breath before',
    text: `Tudora says the whole valley took a breath, like a child who has fallen, before the scream. She does not think the scream has come yet.` },
  { id: 'tudora.oven', tab: 'person', title: 'Tudora\'s husband',
    text: `Tudora was at her oven when the sound stopped. Her husband was out in the yard. When the sound came back he walked off down the lane without his coat, and she did not go after him.` },
  { id: 'tudora.spindle', tab: 'object', title: 'Thread without an end',
    text: `Tudora has spun off her grandmother's spindle since she was nine and has never reached the end of the thread. She stopped looking for it.` },
  { id: 'tudora.coat', tab: 'person', title: 'A coat for Matei',
    text: `The boy's coat will not see him through the winter. Tudora needs three lots of raw wool, a spool of thread and a needle.` },
  { id: 'tudora.down', tab: 'question', title: 'Where names go back to',
    text: `Matei asked whether a name nobody says for a whole winter goes back. I asked where to. He pointed straight down at the floorboards.` },
  { id: 'tudora.before', tab: 'question', title: 'Somebody, before',
    text: `Matei says he was somebody before, and cannot get at it: like the gap where a tooth came out. He asked whether I was somebody too.` },
  { id: 'tudora.tin', tab: 'question', title: 'The blank scrap',
    text: `I showed Matei the tooth tin. He picked out the one blank scrap and held it to his ear like a shell, and listened for a long time. He said he could hear nothing yet.` },
  { id: 'tudora.matei', tab: 'person', title: 'Whose boy',
    text: `Matei is not Tudora's son. The day after the sound stopped she found him standing in her lane in his socks, quite dry. He took her hand. He has never said where his people are, and she has never asked.` },
  { id: 'tudora.matei_tape', tab: 'question', title: 'The name in the collar',
    text: `The name tape in Matei's old coat does not carry Tudora's surname. She could not bring herself to tell me what that means, and I did not make her.` },
  { id: 'tudora.tall', tab: 'question', title: 'The tall one',
    text: `Matei talks at the window at night to something tall that only stands there. He told it we were full up. It had thought there was still room.` },
  { id: 'tudora.gone', tab: 'person', title: 'Down the valley',
    text: `Tudora and the boy have gone on down the valley. I could have kept them, and I did not.` },
];
