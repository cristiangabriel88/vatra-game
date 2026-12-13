import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  afterDark, all, any, at, awake, bond, bondUp, cue, fire, firstTalk, flag, give, has, hasTag, hour, inc, injured,
  lastTalk, later, lowMind, noflag, not, note, npc as npcIs, npcTo, phase, remember, residents, roomFor, said, season,
  set, setv, since, snd, sleepOn, st, stamp, stat, talk, talks, tense, time, trade, v, waitUntil, woke, wx,
  keeps,
} from '../../engine/dsl';

/** Radu is at his post: living at the halt, not away at the cabin for the night. */
const atPost = all(npcIs('radu', 'met'), not(npcIs('radu', 'guest')));
/** He will leave the halt: the 03:09 was refused, or it is winter and he trusts you. */
const ready = any(flag('train_refused'), all(season('winter'), bond('radu', '>=', 40)));
/** The morning after a night at the cabin: his stay was agreed on an earlier day, and he wants an answer. */
const askMorning = all(npcIs('radu', 'guest'), since('radu_guest', '>=', 1));
/** He is staying at the cabin with you, either as a guest or as one of the household. */
const atCabin = at('cabin');

export const npc: NpcDef = {
  id: 'radu',
  name: 'Radu Timiș',
  short: 'Radu',
  role: 'Signalman, Halt Km 41',
  desc: `A man of fifty or so in a CFR tunic, brushed and buttoned to the collar. Grey moustache, a pencil behind one ear. He checks his pocket watch before he answers anything, and then he answers exactly what was asked.`,
  traits: ['punctual', 'courteous', 'will not be told'],
  likes: ['luxury', 'alcohol', 'tobacco', 'sweet', 'coffee'],
  jobs: ['rest', 'watch', 'wood', 'water', 'mend'],
  best: 'watch',
  keepsake: 'radu_watch',
  trader: {
    stock: [['coal', 6], ['lamp_oil', 2], ['matches', 10], ['cigarettes', 4], ['chicory', 3], ['storm_lamp', 1], ['copper_wire', 2], ['cable', 3], ['wrench', 1]],
    wants: ['luxury', 'alcohol', 'tobacco', 'sweet'],
    markup: 1.3,
  },
  leaveIf: [v('radu_denied', '>=', 2), bond('radu', '<=', -25)],
  leaveText: `Radu's bed is made with square corners. His coat and his log are gone. On the table lies a page torn from the log: "Returned to post. 05:40."`,

  keeper: {
    own: 'halt', pro: 'him', argue: 'radu.keep_argue',
    ask: `He opens the log at a clean page and writes a heading, then looks up. "Very well. Stove, kept. What hours?"`,
    agree: `"Fed at six and at eighteen hundred, and initialled." He writes it in the log and underlines it once. "It is on the list now. It will be done."`,
    line: `The stove is drawing well. On the desk the log lies open, and against each time the stove was fed Radu has written his initials.`,
  },

  greet: [
    { if: [firstTalk('radu'), flag('radu_sent_away')],
      t: `He opens the hut door a hand's width and looks at you over the lamp. "You again." Then he steps back to let you in. "Stand on the mat. Ask what you came to ask."` },
    { if: [firstTalk('radu')],
      t: `He blots the line and caps the pen. "There. As far as the railway is concerned, you exist now." He sits back in his chair. "Ask what you came to ask."` },
    { if: [askMorning],
      t: `Radu is up and dressed, his coat buttoned and his log under his arm. "I slept," he says. "First time since October." He doesn't sit down. He wants an answer from you before you go.` },
    { if: [npcIs('radu', 'guest'), flag('train_refused')],
      t: `He sits on the bench with his boots side by side under it and his watch face up on his knee. "No 03:09 to miss," he says. He looks at the watch anyway.` },
    { if: [npcIs('radu', 'guest')],
      t: `He sits on the bench with his watch face up on his knee. "The 03:09 will manage without me once," he says again. He is telling himself, not you.` },
    { if: [atCabin, npcIs('radu', 'met')],
      t: `He has his coat buttoned and his log under his arm, ready for the walk back down to the halt.` },
    { if: [since('radu_shut', '<', 2)],
      t: `He nods to you and nothing more. He hasn't forgiven you for pressing him about who he waits for.` },
    { if: [injured()],
      t: `He looks at the way you are standing before he looks at your face. "You're hurt. Sit down first. Then talk."` },
    { if: [at('halt'), flag('signal_fixed'), not(said('radu', 'lit'))],
      t: `He is standing under the signal with his cap in his hands, looking up at the green. He doesn't say anything yet.` },
    { if: [at('halt'), lastTalk('radu', '>=', 4)],
      t: `He finds your last entry in the log before he looks up. "Days ago," he says. "I had you down as missing."` },
    { if: [at('halt'), hour(23, 5)],
      t: `He is out on the platform with the hand lamp, his tunic buttoned to the throat. "You're up late," he says. "Or early. Stand back from the edge."` },
    { if: [at('halt'), wx('snow', 'blizzard')],
      t: `He is clearing snow from the platform edge with a shovel. He finishes the stretch he is on before he looks up. "Yes?"` },
    { if: [atCabin, hour(5, 12)],
      t: `He has already ruled the day's columns in his book: FIRE, WATER, WATCH. "Good," he says when he sees you. "You're up."` },
    { if: [atCabin, afterDark()],
      t: `He tells you the time before you ask, to the minute, and goes back to his book.` },
    { if: [flag('radu_secret')],
      t: `He doesn't put the watch away when he sees you. You know about Elena, so with you he doesn't have to pretend he is only waiting for a train.` },
    { if: [flag('radu_lied')],
      t: `"Good day." He goes back to his log. Since you told him you saw someone in the windows, he has been polite to you and nothing more.` },
    { if: [flag('radu_told_truth')],
      t: `He stands up when he sees you and puts the pen down. "My witness," he says. He is glad you came.` },
    { if: [atCabin],
      t: `He looks up from his book and waits for you to speak.` },
    { t: `He checks his watch before he looks at you. "Yes?"` },
  ],

  bye: [
    { label: 'Tell him whether he should stay', if: [askMorning], goto: 'radu.movein' },
    { label: 'Leave him to his log', if: [at('halt')], text: `"Mind the ballast," he says, and writes down the time you left.` },
    { label: 'Leave it there' },
  ],

  topics: [
    // ---- layer 1: the first talks
    { label: 'Ask about the halt', id: 'halt', once: true, if: [at('halt')], goto: 'radu.which',
      text: `"Km 41, line 417. One platform, one signal, one signalman. Four trains a day each way, until the fourteenth of October." He recites it without looking up.` },
    { label: 'Ask about the night of the Hush', id: 'night', once: true, goto: 'radu.night' },
    { label: 'Ask what he has to trade', id: 'stores',
      text: `"Nothing. CFR stores are issued, not sold." He taps his book of receipts. "Coal, lamp oil, matches. Bring me something worth the paperwork and I'll issue you some."`,
      fx: [trade('radu')] },
    { label: 'Ask how he is', id: 'how',
      text: [
        { if: [keeps('radu'), at('halt')], t: `"On time." He taps the log, where the stove has a column of its own now. "Every feed entered. It has not gone out once."` },
        { if: [injured()], t: `He looks at how you are standing. "Never mind me. You're hurt. Sit down before you fall down."` },
        { if: [stat('food', '<', 25)], t: `"Have you eaten today?" He doesn't wait for the answer. "No. Then that matters more than how I am."` },
        { if: [flag('train_refused')], t: `"Off duty, it seems. There's nothing left to pass." He winds the watch anyway, six turns. "Thirty years of habit doesn't stop because a train does."` },
        { if: [atCabin, v('radu_denied', '>=', 1)], t: `"Well enough." He is careful with you. He has been careful since the night you told him there was no train.` },
        { if: [atCabin, residents('>=', 3)], t: `"A full house. I've had to rule an extra column." He shows you the page. There is room on it for more.` },
        { if: [atCabin], t: `"Well. The house runs to time, more or less." From him, that is praise.` },
        { if: [at('halt'), wx('snow', 'blizzard')], t: `"Snow on the points. I've cleared them twice." He shakes his head at himself. "Nothing will run over them. But they're clear."` },
        { if: [at('halt'), flag('hearth_halt')], t: `"Warm, for once." He lays his palm on the side of the stove. "Nine times I laid it. It drew for you the first time."` },
        { if: [flag('radu_asked_watch'), noflag('radu_waited')], t: `"Tired." He turns the watch over in his hand. "You remember what I asked you. I won't ask twice."` },
        { t: `He checks the watch. "Line 417 is in order. Nothing to report." That is how he is.` },
      ] },

    // ---- layer 2: the train, the night, his view of it
    { label: 'Ask about the 03:09', id: '0309', if: [any(flag('know_0309'), has('timetable'))],
      text: [
        { if: [flag('train_refused')], t: `"It doesn't run. Not since it stopped for you and you stayed on the platform." He still takes the watch out at three every night. He can't stop himself.` },
        { if: [flag('signal_fixed')], t: `"It slows for the signal now. It hasn't stopped." He winds the watch. "Not for me. I'm staff, and I have no ticket."` },
        { if: [has('timetable')], t: `He taps the pencilled line on the timetable you carry. "The 03:09. Up service, no scheduled stop. It ran on the night, and it has run every night since. Somebody must be here to pass it."` },
        { t: `"The 03:09. Up service, no scheduled stop. It ran on the night, and it has run every night since." He squares the log. "Somebody must be here to pass it."` },
      ],
      fx: [set('know_0309'), note('radu.train')] },
    { label: 'Ask why he keeps the timetable', id: 'why_keep', if: [said('radu', '0309')],
      text: `"Because it is written down. A thing that is written down and kept is still true." He closes the log. "Everyone else stopped keeping things. I didn't."` },
    { label: 'Ask what he thinks the Hush was', id: 'hush', if: [flag('radu_version')],
      text: `"A dwell time. Nine minutes, to the second. Something stopped in the valley, took on passengers and left." He caps his pen. "I don't say it was good. I say it ran to a timetable."`,
      fx: [note('radu.hush_view')] },
    { label: 'Tell him Moș Bogdan blames the dead fires', id: 'bogdan', if: [flag('bogdan_version'), said('radu', 'hush')],
      text: `"Petrescu thinks everything is a fence." He almost smiles. "He walked the line to save the bus fare and never once looked at the signal. A train doesn't come through a gap. It comes when it's due."` },

    // ---- the signal
    { label: 'Ask about the signal', id: 'signal', if: [any(said('radu', 'halt'), talks('radu', '>=', 2)), noflag('signal_fixed')],
      text: `"The up home signal. It shows green, and there is no flame in the lamp. I didn't set it." He says it flatly. "No train may stop at a signal nobody lit."`,
      fx: [note('radu.signal')] },
    { label: 'Ask what the signal needs', id: 'needs', if: [said('radu', 'signal'), noflag('signal_fixed')],
      text: `"Copper wire for the relay contacts, and pliers or a wrench for the terminals. The red lever has rusted solid. And oil in the lamp, which means the ladder." He holds out a hand. It shakes. "Not for me, any more."` },
    { label: 'Ask where the wire was cut', id: 'cut', if: [said('radu', 'needs'), bond('radu', '>=', 10), noflag('signal_fixed')],
      text: `"In the relay cabinet at the foot of the post. Not chewed. Cut, from inside the fence." He lets that stand. "Start at the cabinet. Light the lamp last."`,
      fx: [note('radu.cable')] },
    { label: 'Tell him the signal is burning', id: 'lit', once: true, if: [flag('signal_fixed')],
      text: [
        { if: [at('halt')], t: `He has been out to stand under it already, cap in hand. "Per regulations," he says, and has to stop. He fills your arms with coal and a flask of lamp oil, and won't discuss it.` },
        { t: `He makes you tell it twice: the contacts, the lever, the lamp. Then he takes his cap off. "Per regulations," he says, and has to stop. He gives you coal and a flask of lamp oil, and won't discuss it.` },
      ],
      fx: [give('coal', 4), give('lamp_oil'), bondUp('radu', 15), st('mind', 6), tense(-5), remember('radu', 'You lit the up home signal at Km 41.')] },

    // ---- small kindnesses, and what he saw in September
    { label: 'Take a cup of his chicory', id: 'chicory', daily: true, time: 20,
      if: [bond('radu', '>=', 5), any(at('halt'), all(atCabin, fire('>=', 13)))],
      text: [
        { if: [lowMind()], t: `He puts the cup in your hands and sets his watch down beside you, where you can hear it tick. You hold on to both for twenty minutes. He lets you.` },
        { if: [atCabin], t: `He brews it in a tin at your fire: bitter, burnt, scalding. "Nechezol," he says. "Horses won't touch it. The railways ran on it for thirty years."` },
        { if: [flag('hearth_halt')], t: `He brews it on the stove you lit: bitter, burnt, scalding. He drinks his standing at the window. "Nechezol. Horses won't touch it. The railways ran on it for thirty years."` },
        { t: `The stove won't draw, so he boils the water on a spirit burner on the desk. Bitter, burnt, scalding. "Nechezol," he says. "Horses won't touch it. The railways ran on it for thirty years."` },
      ],
      fx: [st('warmth', 5), st('water', 6), st('mind', 3), tense(-2)] },
    { label: 'Ask if he can spare any coal', id: 'coal', once: true, if: [at('halt'), bond('radu', '>=', 20)],
      text: `"The bunker is CFR property." He writes out a slip, tears it off and hands it to you with three lumps of coal. "Issued for the maintenance of an auxiliary fire. Sign here."`,
      fx: [give('coal', 3), bondUp('radu', 2), remember('radu', 'You signed for three lumps of railway coal.')] },
    { label: 'Ask about the pocket watch', id: 'watch', if: [bond('radu', '>=', 15)],
      text: [
        { if: [flag('radu_secret')], t: `This time he opens the back and lets you look at the curl of dark hair under the lid. "Elena's," he says. "She cut it for me in 'sixty-four, at the Railwaymen's Ball." He closes it gently.` },
        { t: `"Issued 1961. It keeps railway time, which was the only time there was." He opens the back. A curl of dark hair lies under the lid. He closes it before you can ask.` },
      ],
      fx: [note('radu.watch')] },
    { label: 'Ask what went up the valley road', id: 'road', if: [bond('radu', '>=', 20)],
      text: `"Lorries. September. At night." He picks up the pen and puts it down again. "I logged them. Logging is all a signalman can do about a lorry."` },
    { label: 'Show him the newspaper clipping', id: 'clipping', if: [has('clipping'), talks('radu', '>=', 2)],
      text: `He reads it at arm's length. "That rig came up over my crossing. Fuel lorries, all September. Four a night, no headlamps." He hands it back. "Men with cases. None of them would sign my log."`,
      fx: [note('radu.lorries'), bondUp('radu', 2)] },

    // ---- the 03:09, stood together
    { label: 'Ask if he sleeps at all', id: 'sleep', if: [at('halt'), bond('radu', '>=', 25), noflag('train_refused')],
      text: `"From four until ten." He turns the watch over in his hand. "I've passed that train alone every night since October. It isn't in the rule book. But would you stand it with me? Once."`,
      fx: [set('radu_asked_watch'), note('radu.vigil')] },
    { label: 'Sit up with him until one o\'clock', id: 'sit_up', repeat: true,
      if: [at('halt'), flag('radu_asked_watch'), noflag('radu_waited'), noflag('train_refused'), hour(17, 1)],
      text: `He moves the log to make room for you at the desk. You sit. He writes, winds the watch, writes again. Neither of you says much, and neither of you minds.`,
      again: `You sit with him again while he writes, until it is one o'clock.`,
      fx: [waitUntil(1), st('rest', -4)] },
    { label: 'Wait for the 03:09 with him', id: 'vigil', if: [at('halt'), flag('radu_asked_watch'), noflag('radu_waited'), noflag('train_refused'), hour(1, 3)],
      text: `He doesn't make a speech about it. He lights the hand lamp, buttons his tunic to the throat, and you wait with him in the hut until three.`,
      fx: [waitUntil(3), time(5)], goto: 'radu.vigil' },
    { label: 'Tell him what you saw at 03:09', id: 'saw', if: [flag('radu_waited'), noflag('radu_answered')], goto: 'radu.after' },

    // ---- layer 3: who he waits for
    { label: 'Ask who he is waiting for', id: 'who', if: [said('radu', '0309'), bond('radu', '>=', 15), noflag('radu_secret'), since('radu_shut', '>=', 2)], goto: 'radu.who' },

    // ---- leaving the halt
    { label: 'Ask him to come up to the cabin', id: 'invite_no', if: [at('halt'), atPost, bond('radu', '>=', 10), not(ready)],
      text: [
        { if: [season('winter')], t: `"In this cold I'd be glad of the company." He looks out at the rails. "But who passes the 03:09? Ask me again when we know each other better."` },
        { t: `"And who passes the 03:09?" He isn't offended. He straightens the log. "A halt with nobody at it is only a platform. I'm obliged to you. No."` },
      ] },
    { label: 'Ask him to come up to the cabin', id: 'invite', if: [at('halt'), atPost, ready], goto: 'radu.invite' },

    // ---- living at the cabin
    { label: 'Ask about his roster', id: 'roster', once: true, if: [npcIs('radu', 'home'), atCabin],
      text: `He has ruled a page into columns, FIRE, WATER, WATCH, with each of you down the side. Your row says UNKNOWN. "A household is a small railway," he says. "It runs or it doesn't."`,
      fx: [st('mind', 3), bondUp('radu', 2)] },
    { label: 'Ask him the time', id: 'time', daily: true, if: [npcIs('radu', 'home'), atCabin],
      text: [
        { if: [hour(5, 12)], t: `He tells you, to the minute, and then what is due: water in before eight, wood stacked before noon. Hearing the day set out like that steadies you.` },
        { if: [hour(12, 19)], t: `He tells you, to the minute, and then what is due: wood in before dark, the lamps trimmed by six. Hearing it set out like that steadies you.` },
        { t: `He tells you, to the minute, and then what is due: the fire banked by ten, the door shut fast. Hearing it set out like that steadies you.` },
      ],
      fx: [st('mind', 2), tense(-2)] },
  ],

  scenes: [
    // ---- keeping the halt's stove: only as a duty, properly entered
    { id: 'radu.keep_argue',
      text: `He checks his watch. "The stove is not one of my duties. Signal, lamps, log. A stove keeps itself or it does not."`,
      choices: [
        { id: 'arg_log', label: 'Tell him a staffed halt keeps its stove lit, and it belongs in the log', if: [bond('radu', '>=', 25)], goto: 'keep.radu',
          text: `He considers it. "A staffed halt keeps a fire for the passengers. That is in the regulations." He takes the pencil from behind his ear. "Then it is a duty."` },
        { id: 'arg_log_no', label: 'Tell him a staffed halt keeps its stove lit, and it belongs in the log', if: [bond('radu', '<', 25)],
          text: `"Possibly." He writes nothing down. "I would want to hear that from someone I knew better."` },
        { id: 'arg_favour', label: 'Ask him to do it as a favour to you', goto: 'end',
          text: `"I do not take instructions from passengers." He turns to the window and checks the signal. He will not talk about it again for a while.`,
          fx: [bondUp('radu', -4), stamp('keep_shut:radu')] },
        { id: 'arg_train', label: 'Tell him the train might stay away from a lit halt', goto: 'end',
          text: `His face closes. "Do not talk to me about the timetable." He writes something in the log and does not look up again. He will not talk about it for a while.`,
          fx: [bondUp('radu', -4), stamp('keep_shut:radu')] },
        { id: 'arg_drop', label: 'Let it go', if: [not(keeps('radu'))], repeat: true, text: `You talk about something else. He answers exactly what you ask.`, again: `You let it go again.` },
      ] },
    // ---- the first meeting: a lamp in your face, and the log
    {
      id: 'radu.meet', title: 'The signalman',
      text: [
        { if: [afterDark()], t: `The hut door opens before you reach it. A man in a railway coat lifts a storm lamp to your face, so close you feel its heat. "Halt property," he says. "Ticket?"` },
        { t: `The hut door opens before you reach it. A man in a railway coat holds a lit storm lamp up to your face, though it is light out. "Halt property," he says. "Ticket?"` },
      ],
      choices: [
        { label: 'Tell him you have no ticket',
          text: `"No. Nobody has, since October." He keeps the lamp where it is.`, goto: 'radu.meet2' },
        { label: 'Show him the railway ticket you found', if: [has('passenger_ticket')],
          text: `He turns it under the lamp and reads the dent with his thumb. Then he hands it back, quickly. "That isn't one of ours," he says. "Put it away."`, goto: 'radu.meet2' },
        { label: 'Say nothing and wait',
          text: `You say nothing. Neither does he, for long enough that it becomes a contest. He doesn't lose it.`, goto: 'radu.meet2' },
      ],
    },
    {
      id: 'radu.meet2',
      text: `He looks you over: boots, coat, hands. "Then what are you? Nobody comes here. The line is closed both ways, and the road is two hours off."`,
      choices: [
        { label: 'Say you live in the cabin up the valley',
          text: `"The forester's house. I've seen the smoke from there these last days, and logged it." He lowers the lamp a little. He is less wary of you now.`,
          fx: [bondUp('radu', 2)], goto: 'radu.meet3' },
        { label: 'Say you are only passing through',
          text: `"Nobody passes through Km 41." He doesn't believe you, and he doesn't pretend to.`,
          fx: [bondUp('radu', -2)], goto: 'radu.meet3' },
        { label: 'Ask if he is the signalman',
          text: `"I am the signalman. You are the visitor." He says it as a correction, not a joke. "Visitors are logged."`, goto: 'radu.meet3' },
      ],
    },
    {
      id: 'radu.meet3', kind: 'cabin',
      text: `He walks you into the hut, sits down at a desk squared to the wall and opens a log book. He uncaps a pen. "Name, for the log."`,
      choices: [
        { label: `Tell him you don't remember your name`,
          text: `He writes UNKNOWN. ON FOOT. Then the time, to the minute. "The log needs times, not names," he says. A visitor with no name doesn't trouble him at all.`,
          fx: [npcTo('radu', 'meet'), remember('radu', 'He logged you as UNKNOWN, ON FOOT.'), talk('radu')] },
        { label: `Give him a name that isn't yours`,
          text: `You hesitate a moment too long before you say it. He writes it, looks at you, and rules a line through it. "Accurate or not at all." He writes UNKNOWN, ON FOOT, and the time. The lie bothered him.`,
          fx: [npcTo('radu', 'meet'), bondUp('radu', -3), remember('radu', 'You gave him a false name. He crossed it out.'), talk('radu')] },
        { label: 'Tell him that is none of his business',
          text: `"Then this hut is none of yours." He closes the log and holds the door open until you are out. Through the window you see him write a line about you anyway.`,
          fx: [npcTo('radu', 'meet'), bondUp('radu', -5), set('radu_sent_away'), remember('radu', 'You would give him nothing for his log, and he shut the door on you.')] },
      ],
    },

    // ---- he asks back
    {
      id: 'radu.which',
      text: `"Now you. Which way did you come up? By the road, or along the rails?" He waits with the pen over the log.`,
      choices: [
        { label: 'Tell him you came over the ridge', if: [v('route:halt', '==', 0)],
          text: `"Neither, then. Over the ridge, under the masts." He writes it down. "They had red lamps on top. You'll have seen the empty sockets."`,
          fx: [bondUp('radu', 1)] },
        { label: 'Tell him you came up along the stream', if: [v('route:halt', '==', 1)],
          text: `"Neither, then. Up the stream and under the line at the culvert." He writes it down. "Only foxes use that way. Foxes and me."`,
          fx: [bondUp('radu', 1)] },
        { label: 'Say you came along the rails',
          text: `"Along the rails you'd have passed my signal, and I'd have seen you." He isn't angry. He writes something short in the log and lets it go.`,
          fx: [bondUp('radu', -2), remember('radu', 'You told him you came along the rails. You had not.')] },
      ],
    },

    // ---- his night
    {
      id: 'radu.night',
      text: `"I had the kettle on. The mast lamps on the ridge went out first, a full minute before the quiet. Then no kettle, no clock. I watched the second hand go round nine times and heard nothing at all."`,
      choices: [
        { label: 'Ask why he stayed at his post',
          text: `"I was by the stove with my hand on the log. A signalman does not leave his post." He says it like a regulation. Then, quieter: "Everyone else went. I wanted to. I should tell you that."`,
          fx: [bondUp('radu', 3)], goto: 'radu.night2' },
        { label: 'Ask what happened after', goto: 'radu.night2' },
      ],
    },
    {
      id: 'radu.night2',
      onEnter: [set('radu_version'), set('know_0309'), set('know_hush'), note('radu.night'), note('the_hush'), snd('train')],
      text: `"At nine minutes past three the rails began to shake. A train came through without stopping. Eleven coaches. Every window lit, every seat empty, the luggage still up in the racks."`,
      choices: [
        { label: 'Ask what he did',
          text: [
            { if: [flag('hearth_halt')], t: `"I gave it the green. I didn't know what else to give it." He is quiet for a moment. "The stove went out as it passed. It didn't draw again until you lit it."` },
            { t: `"I gave it the green. I didn't know what else to give it." He is quiet for a moment. "The stove went out as it passed. It hasn't drawn since."` },
          ],
          fx: [tense(3)] },
      ],
    },

    // ---- the vigil
    {
      id: 'radu.vigil', kind: 'rail',
      text: [
        { if: [wx('frost', 'snow', 'blizzard')], t: `03:05. He stands at the platform edge with the hand lamp, his tunic buttoned to the throat. There is frost on the rails as far as the lamp reaches. "Stand back from the edge," he says. "Please."` },
        { t: `03:05. He stands at the platform edge with the hand lamp, his tunic buttoned to the throat. The rails run off pale into the dark both ways. "Stand back from the edge," he says. "Please."` },
      ],
      choices: [
        { label: 'Stand beside him and wait', time: 10,
          text: `At nine minutes past three the rails begin to hum. Warm air rushes through the halt, smelling of coal smoke and old upholstery. The lamp swings. He raises it and holds it up until the humming stops.`,
          fx: [set('radu_waited'), snd('train'), cue('lightfar'), tense(8), st('mind', -3), bondUp('radu', 10), note('radu.passing'),
            remember('radu', 'You stood the 03:09 with him.')] },
        { label: 'Watch the rails instead of him', time: 10,
          text: `You watch the rails. At nine minutes past three they hum, and warm air goes past you up the line in long gusts, one after another, with nothing to see. Beside you the lamp goes up and stays up.`,
          fx: [set('radu_waited'), snd('train'), tense(6), st('mind', -2), bondUp('radu', 8), note('radu.passing'),
            remember('radu', 'You stood the 03:09 with him.')] },
        { label: `Tell him you can't do it after all`,
          text: `"No. It's a great deal to ask." He steps up to the edge alone, as he has every night. Just before the train is due you hear him say "Km 41" quietly, to nobody.`,
          fx: [tense(2)] },
      ],
    },
    {
      id: 'radu.after',
      onEnter: [set('radu_answered')],
      text: `He opens the log at a clean line and uncaps the pen. "For the log. What did you observe at 03:09? Take your time. Be accurate."`,
      choices: [
        { label: '"Warm air, and the rails humming. No train."',
          text: `He writes it down exactly. The pen doesn't shake. "Thank you. Since October, that is the first line in this log that isn't only mine." He blots it carefully. He is grateful, and he lets you see it.`,
          fx: [set('radu_told_truth'), bondUp('radu', 8), remember('radu', 'You told him plainly what you saw at 03:09.')] },
        { label: '"Lit windows. I think I saw someone."',
          text: `He leans forward. "Which coach?" You can't say. He writes nothing, and slowly caps the pen. "No," he says gently. "You're being kind. Don't be. I need a witness, not a friend."`,
          fx: [set('radu_lied'), bondUp('radu', -6), st('mind', -2), remember('radu', 'You told him you saw someone in the windows. He knew you had not.')] },
        { label: `"I don't know what I saw."`,
          text: `"That's an observation too." He writes WITNESS UNCERTAIN. "Thirty years on this line, and I never once wrote that about myself. Perhaps I should have."`,
          fx: [bondUp('radu', 4), remember('radu', 'You said you did not know what you saw.')] },
      ],
    },

    // ---- the secret: who, not what
    {
      id: 'radu.who',
      text: `"The 03:09," he says, too quickly. That is a train, not a person, and he knows it isn't what you asked. He opens the log and doesn't look up.`,
      choices: [
        { label: 'Press him', id: 'press', if: [bond('radu', '>=', 50), flag('radu_waited')],
          text: `He winds the watch, six turns. "Elena. My wife. She had been to her sister's in town, and she was coming home on the up service that night. She always brought oranges back." He stops. "Every window was lit. I looked in every one."`,
          fx: [set('radu_secret'), note('radu.elena'), bondUp('radu', 5), remember('radu', 'You asked who, not what, he was waiting for. He told you about Elena.')] },
        { label: 'Press him', id: 'press_shut', if: [not(all(bond('radu', '>=', 50), flag('radu_waited')))],
          text: `"I have answered you." He writes the time in the log and then nothing else. You have pushed too far, and he won't talk about it again for a while.`,
          fx: [bondUp('radu', -4), stamp('radu_shut')], goto: 'end' },
        { label: 'Let it go',
          text: `You let it go. He winds the watch, six turns, and after a while he looks up again.`,
          fx: [tense(-1)] },
      ],
    },

    // ---- moving in: one night first, then the question
    {
      id: 'radu.invite',
      text: [
        { if: [flag('train_refused')], t: `"It stopped for you, and you wouldn't board. So it can be refused." He looks down the line for a long time. "Then perhaps it can do without me for one night."` },
        { t: `He checks the watch, then looks down the line. "The 03:09 will manage without me once," he says. "One night. Then we'll see."` },
      ],
      choices: [
        { label: 'Ask him to stay the night at the cabin',
          text: `He chalks on the board by the hut door: SIGNALMAN ABSENT. ENQUIRE AT THE SMOKE. "I'll lock up and follow you," he says, and takes down his coat.`,
          fx: [npcTo('radu', 'guest'), stamp('radu_guest'), later('radu.guest_morning', 1), remember('radu', 'He left his post for a night at your fire.')] },
        { label: 'Tell him another time',
          text: `"As you like." He hangs his cap back on its nail.`,
          fx: [tense(-1)] },
      ],
    },
    {
      id: 'radu.movein',
      text: [
        { if: [not(roomFor())], t: `"I'll say it plainly." He holds his cap in both hands. "I'd stay, if there were a bed for me. There isn't. So it's the bench another night, or I go back down to the halt."` },
        { if: [flag('train_refused')], t: `"There's no train to pass any more," he says. "I could live here, if you'll have a railwayman about the place." He holds his cap in both hands and waits.` },
        { t: `"I slept," he says. "First time since October without the watch under my pillow." He holds his cap in both hands. "So. Do I stay? Or do I go back down to the halt?"` },
      ],
      choices: [
        { label: 'Ask him to live here', id: 'live', needs: [roomFor()], hint: 'There is no bed for him.',
          text: `"Then I'll need a nail for the cap." He hangs it by the door and opens his log at a clean page. He writes "Temporary transfer", looks at it, and crosses out "Temporary".`,
          fx: [npcTo('radu', 'join'), bondUp('radu', 5), st('mind', 4), remember('radu', 'You asked him to live at the cabin, and he crossed out "Temporary".')] },
        { label: 'Ask him to stay another night', id: 'again',
          text: [
            { if: [not(roomFor())], t: `"The bench, then." He takes it without complaint. "There's no bed for me, and I won't take yours."` },
            { t: `"One more, then." He winds the watch and sets it face up on the table.` },
          ],
          fx: [npcTo('radu', 'guest'), stamp('radu_guest'), later('radu.guest_morning', 1)] },
        { label: 'Tell him to go back to the halt', id: 'back',
          text: `"Right." He puts his cap on. "I'll be back at my post before dark." At the door he shakes your hand, once, properly.`,
          fx: [setv('stay:radu', 0), remember('radu', 'He stayed a night at the cabin, then went back to his post.')] },
      ],
    },
  ],
};

export const encounters: Encounter[] = [
  {
    id: 'radu.lamp', trig: 'travel', cat: 'human', beats: ['comfort', 'curiosity'], w: 3, cd: 8,
    route: ['rail'],
    when: [atPost, afterDark(), hasTag('light')],
    onEnter: [cue('lightfar')],
    text: `Far down the line a lamp swings side to side, slowly, three times. Then it holds still. Radu has seen your light from Km 41 and is telling you the line is clear.`,
    choices: [
      { label: 'Swing your own light back', if: [any(flag('radu_waited'), bond('radu', '>=', 10))],
        text: `You swing your light three times, slowly. The far lamp dips once and goes still. He has seen you, and he will have written down the time.`,
        fx: [st('mind', 5), tense(-5), bondUp('radu', 2)] },
      { label: 'Walk on',
        text: `You keep walking. The lamp stays where it is until the bend takes it out of sight.`,
        fx: [st('mind', 3), tense(-3)] },
    ],
  },
  {
    id: 'radu.cabin_0309', trig: 'night', cat: 'human', beats: ['unease', 'suspense'], w: 5, cd: 5,
    when: [npcIs('radu', 'home'), noflag('train_refused'), hour(3, 3.5)],
    text: [
      { if: [woke()], t: `A draught wakes you. It is just after three. Radu stands at the open door in his buttoned tunic with his lamp lit. "It's due," he says, without turning. "I can hear the rails from here. Can't you?"` },
      { t: `Just after three, Radu gets up, buttons his tunic, lights his lamp and opens the door. "It's due," he says, without turning. "I can hear the rails from here. Can't you?"` },
    ],
    choices: [
      { label: 'Go out and stand with him', time: 20,
        text: `You stand outside with him while he holds the lamp toward the valley. Nothing comes. After a while he lowers it. "Passed," he says. "Thank you. It's better witnessed." Afterwards he sleeps, and so can you.`,
        fx: [bondUp('radu', 4), st('rest', -5), st('warmth', -5), st('mind', 2), tense(3), sleepOn(0.8)] },
      { label: 'Tell him there is no train',
        text: `He turns round. "I see," he says. He is hurt, and he won't say so. He sits down by the door, upright, and stays there until it is light.`,
        fx: [inc('radu_denied'), bondUp('radu', -8), st('mind', -2), sleepOn(0.5)] },
      { label: 'Let him go out alone',
        text: `The cold comes in, and the door closes behind him. Some minutes later he comes back, quietly, so as not to wake anyone, and writes one line in his log.`,
        fx: [st('warmth', -3), tense(2), sleepOn(1)] },
    ],
  },
  {
    id: 'radu.whistle', trig: 'cabin', cat: 'quiet', beats: ['comfort'], w: 2, cd: 12,
    when: [npcIs('radu', 'home'), phase('morning'), fire('>=', 10)],
    text: `Radu is polishing his lamp glass with a sheet of newspaper and whistling a waltz through his teeth, in strict time. He stops when he notices you. He is embarrassed.`,
    choices: [
      { label: 'Ask what the tune is',
        text: [
          { if: [flag('radu_secret')], t: `"They played it at the Railwaymen's Ball in 'sixty-four. I trod on Elena's feet all the way through." He holds the glass up to the window. "She said I kept excellent time."` },
          { t: `"They played it at the Railwaymen's Ball in 'sixty-four. I trod on someone's feet all the way through." He holds the glass up to the window. "She said I kept excellent time."` },
        ],
        fx: [st('mind', 5), tense(-4), bondUp('radu', 3)] },
      { label: 'Whistle the next bar',
        text: `You whistle the next bar, badly. He winces, corrects you by half a tone, and then you are both at it, whistling a waltz over a lamp glass.`,
        fx: [st('mind', 6), tense(-5), bondUp('radu', 2), snd('whistle')] },
    ],
  },
  {
    // the morning after a guest night: he has an answer to ask for
    id: 'radu.guest_morning', trig: 'dawn', cat: 'human', beats: ['comfort'], w: 0, once: true, expire: 2,
    when: [npcIs('radu', 'guest')],
    text: [
      { if: [woke()], t: `You wake to the sound of a watch being wound, six turns. Radu is up and dressed, sitting at the table with the watch face up in front of him. He has been waiting for you to wake.` },
      { t: `Radu is up and dressed, sitting at the table with his watch face up in front of him. He has been waiting for a moment with you.` },
    ],
    choices: [
      { label: 'Get up and sit with him', if: [woke()], goto: 'radu.movein' },
      { label: 'Sit down with him', if: [awake()], goto: 'radu.movein' },
      { label: 'Leave it until later',
        text: [
          { if: [woke()], t: `You lie still a while longer. When you do get up, he nods to you and goes back to his watch. The question can wait.` },
          { t: `You see to other things first. He nods and goes back to his watch. The question can wait.` },
        ],
        fx: [tense(-1)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'radu.train', tab: 'question', title: 'The 03:09',
    text: `Radu, the signalman at Km 41, says a train still comes through every night at 03:09: up service, no scheduled stop. He stands on the platform for it.` },
  { id: 'radu.night', tab: 'fact', title: 'Radu\'s night',
    text: `On the night of the Hush the mast lamps on the ridge went out a minute before the silence. At 03:09 a train came through Km 41 without stopping, every window lit and every seat empty, and Radu gave it the green.` },
  { id: 'radu.hush_view', tab: 'question', title: 'A dwell time',
    text: `Radu calls the nine minutes a dwell time: something stopped in the valley, took on passengers and left, on schedule.` },
  { id: 'radu.signal', tab: 'place', title: 'The flameless signal',
    text: `The up home signal at Km 41 shows green with no flame in the lamp. Radu did not set it, and he says no train may stop for it.` },
  { id: 'radu.cable', tab: 'fact', title: 'Cut from inside',
    text: `The signal wire in the relay cabinet was cut, not chewed, and from inside the railway fence. Radu says to start at the cabinet and light the lamp last.` },
  { id: 'radu.watch', tab: 'object', title: 'Radu\'s watch',
    text: `Railway issue, 1961. There is a curl of dark hair under the back lid. He did not say whose.` },
  { id: 'radu.lorries', tab: 'fact', title: 'Lorries in September',
    text: `All September, fuel lorries went up the valley road over Radu's crossing at night: four a night, no headlamps. The men with them would not sign his log.` },
  { id: 'radu.vigil', tab: 'person', title: 'One night at Km 41',
    text: `Radu has passed the 03:09 alone every night since October. He asked me to stand it with him once: I would have to be at the halt between one and three in the morning.` },
  { id: 'radu.passing', tab: 'question', title: 'What passed',
    text: `At 03:09 the rails hummed and warm air went through the halt, smelling of coal smoke and upholstery. I saw no train. I am not sure that settles anything.` },
  { id: 'radu.elena', tab: 'person', title: 'Elena Timiș',
    text: `Radu's wife Elena was coming home on the up service on the night of the Hush. He looked in every lit window as it passed. He is still looking.` },
];
