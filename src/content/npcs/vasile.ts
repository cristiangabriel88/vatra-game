import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  bond, bondUp, cue, day, discover, flag, forget, give, inc, noflag, note, npc as npcIs, npcTo,
  phase, remember, residents, season, set, snd, st, talk, tense, v, wx,
} from '../../engine/dsl';

// `vasile_visit` (var) counts his arrivals; one rumour per visit.

export const npc: NpcDef = {
  id: 'vasile',
  name: 'Vasile the trader',
  short: 'Vasile',
  role: 'Travelling trader',
  desc: `A small man behind a handcart with one squealing wheel. Lambskin hat, a face like a walnut, eyes that price everything kindly. Everyone remembers him old.`,
  traits: ['genial', 'evasive', 'patient', 'exact'],
  likes: ['luxury', 'jewel', 'clockwork', 'book', 'music'],
  jobs: [],
  trader: {
    stock: [
      ['needle_pack', 2], ['lamp_wick', 4], ['salt', 3], ['soap', 2], ['matches', 12], ['tobacco', 2],
      ['tuica', 2], ['coffee', 1], ['seeds', 3], ['sewing_kit', 1], ['whetstone', 1], ['candle', 4],
      ['lamp_oil', 2], ['felt', 4], ['chocolate', 1], ['gramophone_record', 1],
    ],
    wants: ['luxury', 'jewel', 'clockwork', 'book', 'music'],
    markup: 1.2,
  },

  topics: [
    // ---- how he feels about you
    { label: 'Greet him', if: [bond('vasile', '<', 0)],
      text: `"The customer." He does not take his hands off the cart handles. "I remember every bargain. It is a small curse. Look, do not touch."` },
    { label: 'Greet him', if: [bond('vasile', '>=', 0), bond('vasile', '<', 30)],
      text: `"There. Smoke in the chimney and somebody under it. That is all a trader asks of a house." He kicks the brake down and folds back the oilcloth.` },
    { label: 'Greet him', if: [bond('vasile', '>=', 30)],
      text: `"My best door in the valley." He has kept something back for you: a twist of sugar, pressed into your hand before any talk of trade. "For the tea. Not for sale."`,
      fx: [st('mind', 3)] },

    // ---- rumours, one a visit
    { label: 'Ask for news from the road', if: [v('vasile_visit', '<=', 1)], once: true,
      text: `"Smoke at Dobre's farm, east, past the split oak. A woman lives there with a black box on three legs. She pointed it at me. I felt it for a week."`,
      fx: [discover('farm'), note('vasile_rumours')] },
    { label: 'Ask for news from the road', if: [v('vasile_visit', '==', 2)], once: true,
      text: `"Soldiers coming up the valley road by Sunday. Lorries, a field kitchen, a colonel with a list." He believes it entirely. He believed it last year too, by the look of him.`,
      fx: [note('vasile_rumours')] },
    { label: 'Ask for news from the road', if: [v('vasile_visit', '==', 3)], once: true,
      text: `"The priest was in the cemetery by night with a spade, and no coffin anywhere. Above the village, where the larches are. I do not ask priests what they plant."`,
      fx: [discover('cemetery'), note('vasile_rumours')] },
    { label: 'Ask for news from the road', if: [v('vasile_visit', '==', 4)], once: true,
      text: [
        { if: [npcIs('lia', 'known')], t: `"A woman in a city coat was asking the way to the masts, weeks back. By number. I sold her plasters. She paid too much and did not notice."` },
        { t: `"A woman in a city coat is asking the way to the masts. By number. I sold her plasters for her heels. She paid too much and did not notice."` },
      ] },
    { label: 'Ask for news from the road', if: [v('vasile_visit', '==', 5)], once: true,
      text: `"The bell rang at Tăcuta on Thursday. Clear as a glass. I was at the ford and took my hat off." He is sure of it. He is the only one who is.` },
    { label: 'Ask for news from the road', if: [v('vasile_visit', '==', 6)], once: true,
      text: `"A train goes through the halt at night with no lamps. I have counted the carriages. Nine. I would not sell a ticket for it, and I sell everything."`,
      fx: [tense(3)] },
    { label: 'Ask for news from the road', if: [v('vasile_visit', '>=', 7)],
      text: [
        { if: [season('winter', 'thaw')], t: `"Fewer smokes than last month. I count them from the pass. A trader is only a man who counts chimneys." He does not say how many.` },
        { t: `"Old news, warmed over. The road is long, the people are few, the prices are fair. Ask me again next week, I will have invented something."` },
      ] },

    // ---- weather and roads
    { label: 'Ask what weather is coming',
      text: [
        { if: [wx('still')], t: `He licks a finger and holds it up, and puts it down again without a word. "I will not stay long today. Bar your door when I go."` },
        { if: [season('autumn')], t: `"Rain while the larches hold their needles. When they drop all in one night, you have three days to get your wood in. My wheel aches. That is two days."` },
        { if: [season('firstsnow')], t: `"This is the polite snow. It knocks first. The other kind comes after Saint Nicholas and does not." He looks at your woodpile and says nothing, very loudly.` },
        { t: `"Hard blue cold till the moon turns, then wind out of the pass. Hang nothing outside you want to see again. It will be a long one. They have all been long ones."` },
      ] },

    { label: 'Ask what he has seen on the roads',
      text: [
        { if: [v('vasile_visit', '<=', 2)], t: `"Doors standing open. Tables laid. A cart in a ditch with the horse still waiting in the shafts. I unhitched it. You would have done the same."` },
        { if: [v('vasile_visit', '<=', 4)], t: `"Footprints going into the trees from every gate. None coming out. I walk in the middle of the road now, out of courtesy."` },
        { if: [flag('know_hearth_houses')], t: `"Nine houses, and I call at every one, lit or cold. A round is a round. You do not skip a door because nobody answers it."` },
        { t: `"A stag the colour of milk, standing in the road. I waited. It waited. I have more practice, so in the end it went."` },
      ] },

    { label: 'Ask what he made of the Hush', once: true,
      text: `"I was on the road. The wheel stopped squealing, that is how I knew. I kept pushing." He shrugs. "A debt was called in. Not judgement, not machines. Just an old account, and somebody finally sent the bill."` },

    // ---- himself
    { label: 'Ask how old he is',
      text: [
        { if: [v('vasile_visit', '<=', 2)], t: `"Old enough to give credit and young enough to collect it." He shows you a needle packet instead. "Steel. From before."` },
        { if: [v('vasile_visit', '<=', 5)], t: `"You are the third to ask this month. The second was a child." He is delighted by this, and answers neither of you.` },
        { t: `"Ask the cart. It is older, and it squeals when it lies." The wheel says nothing.` },
      ] },

    { label: 'Tell him the others remember him', if: [residents('>=', 1)], once: true,
      text: `"Already old, when they were small? Children think everybody is old." He rearranges the soap. "I sold their mothers ribbon. Do not tell them. It spoils a ribbon to know its age."`,
      fx: [bondUp('vasile', 2)] },

    // ---- the special trade
    { label: 'Ask about the thing under the cloth', if: [v('vasile_visit', '>=', 2), noflag('vasile_cloth_1')],
      goto: 'vasile.cloth',
      text: `At the back of the cart, apart from the rest, something small sits under a square of black cloth. He does not uncover it. "That one is not for goods."` },
    { label: 'Ask what else is not for goods', if: [flag('vasile_cloth_1'), v('vasile_visit', '>=', 4), noflag('vasile_cloth_2')],
      goto: 'vasile.cloth2',
      text: `The black cloth is back, over something taller. "You know the price now. It is the same price. It is always the same price."` },
    { label: 'Ask what he does with them', if: [flag('vasile_cloth_1')], once: true,
      text: `"Carry them. They weigh nothing, and somebody should." He pats the cart. "I do not look at them. That would be theft. I am a tradesman."`,
      fx: [tense(2)] },

    // ---- late
    { label: 'Ask where his round ends', if: [bond('vasile', '>=', 60)], once: true,
      text: `He looks at you a good while, the way he looks at silver. "It does not. I walk the ring. Somebody has to go round, so the middle knows where it is." Then he sells you nothing and is cheerful about it.`,
      fx: [note('vasile_ring'), remember('vasile', 'He told you he walks the ring.'), st('mind', 2)] },
  ],

  scenes: [
    { id: 'vasile.cloth',
      text: `"One memory. Yours, freely given. You will not choose which, and afterwards you will not miss it. That is the mercy in the bargain. Also the cost."`,
      choices: [
        { label: 'Agree', once: true,
          text: `He touches your forehead with one cold fingertip, like testing a melon. Then a brass compass is in your hand, warm. You gave something for it. You cannot think what.`,
          fx: [forget(), give('brass_compass'), set('vasile_cloth_1'), st('mind', -4), tense(4), bondUp('vasile', 5),
            remember('vasile', 'You paid for the compass. Neither of you says with what.')] },
        { label: 'Ask to see it first',
          text: `"No. You would only want it more, and bargain worse." The cloth stays where it is.` },
        { label: 'Refuse',
          text: `"Sensible. Most are, the first time." He tucks the cloth in at the corners, like a blanket.` },
      ] },

    { id: 'vasile.cloth2',
      text: `He lifts one corner. A storm lantern, the glass unbroken, two flasks of oil beside it. "Nothing strange in this one. Only a good lamp, in a dark winter. Same price."`,
      choices: [
        { label: 'Agree', once: true,
          text: `The fingertip again. The lantern is heavy and smells of lamp oil. On the way indoors you stop, sure you meant to tell someone something. It does not come back.`,
          fx: [forget(), give('storm_lamp'), give('lamp_oil', 2), set('vasile_cloth_2'), st('mind', -4), bondUp('vasile', 3),
            remember('vasile', 'You paid the same price twice.')] },
        { label: 'Refuse',
          text: `"Good. A person should keep some. Otherwise what am I selling to?" He covers the lantern.`,
          fx: [bondUp('vasile', 1)] },
      ] },
  ],
};

export const encounters: Encounter[] = [
  { id: 'vasile.arrives', trig: 'cabin', cat: 'human', beats: ['comfort', 'curiosity', 'relief'], w: 5, cd: 6,
    when: [day('>=', 5), phase('morning', 'afternoon')],
    text: [
      { if: [npcIs('vasile', 'unknown')], t: `A squeal, regular as breathing, comes up the track long before the man. A handcart under oilcloth, and behind it a small old trader in a lambskin hat. "Needles, salt, matches. And news."` },
      { if: [wx('snow', 'blizzard', 'frost')], t: `The squealing wheel again, somehow, through this. Vasile's cart leaves one thin track in the snow. You look for his footprints beside it and are called to the cart before you find any.` },
      { t: `One wheel squealing up the track. Vasile, his cart, his hat. He stops at exactly the same spot as last time and kicks the brake down.` },
    ],
    onEnter: [npcTo('vasile', 'meet'), inc('vasile_visit')],
    choices: [
      { label: 'Go out to the cart',
        fx: [talk('vasile')] },
      { label: 'Let him pass today',
        text: `He waits the length of a pipe, tips his hat to the door, and goes. The squeal carries a long way down the valley.` },
    ] },

  { id: 'vasile.ring_track', trig: 'dawn', cat: 'quiet', beats: ['curiosity', 'unease'], w: 2, once: true,
    when: [v('vasile_visit', '>=', 3)],
    text: `A single thin wheel track runs right round the cabin in the frost, a full circle, and off down the path. No footprints beside it. The salt on your windowsill has been topped up.`,
    onEnter: [cue('shadow'), snd('creak')],
    choices: [
      { label: 'Follow the track a little way',
        text: `It keeps to the middle of the path, very straight. At the first bend lies one steel needle, stuck upright in a fence post. You take it for a receipt.`,
        fx: [give('needle_pack'), st('mind', 2)] },
      { label: 'Leave it',
        text: `By noon the frost has gone and the circle with it. You find you step over where it was, all day.`,
        fx: [tense(2)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'vasile_rumours', tab: 'person', title: 'The trader\'s news',
    text: `Vasile has a different story every visit. Some are true. I should check them before I trust them.` },
  { id: 'vasile_ring', tab: 'question', title: 'He walks the ring',
    text: `Vasile says his round does not end: he walks the ring, so the middle knows where it is. He would not say how long he has been doing it.` },
];
