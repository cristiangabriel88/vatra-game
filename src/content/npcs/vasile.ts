import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, bond, bondUp, cue, day, discover, fire, firstTalk, flag, forget, give, has, hasTag, inc, injured,
  lastTalk, noflag, not, note, npc as npcIs, npcTo, phase, remember, residents, said, season, set, setv, since,
  snd, st, stamp, stat, take, takeTag, talk, talks, tense, unforget, unset, up, v, wx, woke, awake,
} from '../../engine/dsl';

// Vars: `vasile_visit` counts his arrivals; `vasile_news` is the rumour queue (one item per arrival, kept until
// asked, so the farm and the cemetery always come first); `vasile_shut` is stamped when you push him too hard.
// Flags: vasile_fresh (an unheard rumour waits), vasile_lied, vasile_sent_off, vasile_paid_toma,
// vasile_ring_told, vasile_cloth_1, vasile_cloth_2.

const ROUND_OK = any(bond('vasile', '>=', 60), all(said('vasile', 'coin'), bond('vasile', '>=', 30)));
const LUXURY_HINT = 'He would take something small from before: coffee, tobacco, soap.';

export const npc: NpcDef = {
  id: 'vasile',
  name: 'Vasile the trader',
  short: 'Vasile',
  role: 'Travelling trader',
  desc: `A small, very old man behind a handcart with one squealing wheel. Lambskin hat, a brown face creased all over, quick eyes that go over everything you own. Cheerful, polite, and exact about money.`,
  traits: ['genial', 'evasive', 'patient', 'exact'],
  likes: ['luxury', 'jewel', 'clockwork', 'book', 'music'],
  jobs: [],
  trader: {
    stock: [
      ['needle_pack', 2], ['lamp_wick', 4], ['salt', 3], ['soap', 2], ['matches', 12], ['tobacco', 2],
      ['tuica', 2], ['coffee', 1], ['seeds', 3], ['sewing_kit', 1], ['whetstone', 1], ['candle', 4],
      ['lamp_oil', 2], ['felt', 4], ['chocolate', 1], ['gramophone_record', 1], ['firesteel', 1], ['canteen', 1],
    ],
    wants: ['luxury', 'jewel', 'clockwork', 'book', 'music'],
    markup: 1.2,
    // what he brings round only at its time of year: wool before the snow, the dear things in the hard months, seed at the thaw
    season: {
      firstsnow: [['mittens', 1], ['wool_hat', 1], ['felt_boots', 1], ['lamp_oil', 2]],
      winter: [['cojoc', 1], ['quilt', 1], ['antibiotics', 1], ['med_kit', 1], ['carbide', 2], ['storm_lamp', 1]],
      thaw: [['seeds', 4], ['rubber_boots', 1], ['raincoat', 1], ['fishing_rod', 1]],
    },
  },

  greet: [
    { if: [firstTalk('vasile'), flag('vasile_sent_off')], t: `"So. This time you come out." He kicks the brake down as if nothing had been said before. "Toma took his tobacco in twists. I write every customer down. What name do I put?"` },
    { if: [firstTalk('vasile')], t: `He folds back the oilcloth: needles, salt, matches, in rows. "Vasile." A pencil and a small black book come out of his coat. "Toma took his tobacco in twists. I write every customer down. What name do I put?"` },
    { if: [since('vasile_shut', '<', 10)], t: `"Prices only, today?" The black book stays in his pocket. "I have forgiven it. Mostly."` },
    { if: [bond('vasile', '<', 0)], t: `"The customer." He does not take his hands off the cart handles. "I remember every bargain. It is a small curse. Look, do not touch."` },
    { if: [injured()], t: `He looks at how you stand before he looks at your face. "Sit on the shaft. Sit. Nobody buys well while it hurts." He puts the brake on for you.` },
    { if: [wx('snow', 'blizzard')], t: `"Customers in snow are the best customers." He beats his hat against the wheel. "They do not haggle. They want to go back in. So do I. Quickly, then."` },
    { if: [lastTalk('vasile', '>=', 14)], t: `"Still here, then." He licks the pencil and finds your page. "I crossed you out once, in my head. Never in ink. Good."` },
    { if: [bond('vasile', '>=', 30)], t: `"My best door in the valley." A twist of sugar goes into your hand before any talk of trade. "For the tea. Not for sale."` },
    { if: [flag('vasile_paid_toma')], t: `"Toma's house. Paid up." He taps the page where it says so. "A house that pays is a house I stop at."` },
    { if: [fire('>=', 13)], t: `"Smoke in the chimney and somebody under it. That is all a trader asks of a house." He folds back the oilcloth.` },
    { t: `"Somebody at home. Good." He kicks the brake down and folds back the oilcloth.` },
  ],

  bye: [
    { label: 'Let him get back on the road', if: [bond('vasile', '>=', 30)],
      text: `"Same door, next round." He lifts the handles, and the squeal goes off down the track.`,
      fx: [setv('guest:vasile', 0)] },
    { label: 'Let him get back on the road',
      text: `He tips his hat and lifts the handles. The wheel squeals off down the track.`,
      fx: [setv('guest:vasile', 0)] },
  ],

  topics: [
    // ---- first talk: the book
    { label: 'Tell him your name', id: 'name',
      text: [
        { if: [flag('vasile_lied')], t: `He writes it under a line that already says *Toma's nephew*, and underlines that twice. "Nephews," he says. "I have had a great many nephews on this round."` },
        { t: `He writes it under a line that already says *Toma's house*, in the same pencil. "There. Now you are on the round."` },
      ],
      fx: [note('vasile_book'), remember('vasile', 'He wrote your name in his black book, under Toma\'s.')] },
    { label: 'Ask about Toma', id: 'toma',
      text: `"Forty years of twists. Black tobacco, cut fine, on account till Easter, paid every Easter but one." He turns back a lot of pages. "The year his wife died. I did not ask for that one."` },
    { label: 'Ask what sells best now', id: 'wants', once: true, goto: 'vasile.miss',
      text: `"Things people miss. Not bread. Bread they find. Soap, coffee, a good needle. The small things from before." He looks up from the book. "And you? What do you miss?"` },

    // ---- the rumour queue: one item per arrival, in order, kept until asked
    { label: 'Ask for news from the road', id: 'news_farm', if: [flag('vasile_fresh'), v('vasile_news', '==', 0)],
      text: [
        { if: [npcIs('anca', 'known')], t: `"Dobre's farm, east past the split oak. You know the woman there? With the black box on three legs? She pointed it at me. I felt it for a week."` },
        { t: `"Smoke at Dobre's farm, east, past the split oak. A woman lives there with a black box on three legs. She pointed it at me. I felt it for a week."` },
      ],
      fx: [inc('vasile_news'), unset('vasile_fresh'), discover('farm'), note('vasile_rumours')] },
    { label: 'Ask for news from the road', id: 'news_graves', if: [flag('vasile_fresh'), v('vasile_news', '==', 1)],
      text: `"The priest was in the cemetery with a spade, and no coffin anywhere. Above the village, where the larches are. I do not ask priests what they plant."`,
      fx: [inc('vasile_news'), unset('vasile_fresh'), discover('cemetery'), note('vasile_rumours')] },
    { label: 'Ask for news from the road', id: 'news_soldiers', if: [flag('vasile_fresh'), v('vasile_news', '==', 2)],
      text: `"Soldiers coming up the valley road by Sunday. Lorries, a field kitchen, a colonel with a list." He believes it entirely. He believed it last year too, by the look of him.`,
      fx: [inc('vasile_news'), unset('vasile_fresh')] },
    { label: 'Ask for news from the road', id: 'news_masts', if: [flag('vasile_fresh'), v('vasile_news', '==', 3)],
      text: [
        { if: [npcIs('lia', 'known')], t: `"A woman in a city coat was asking the way to the masts, weeks back. By number. I sold her plasters. You know her? She paid too much and did not notice."` },
        { t: `"A woman in a city coat is asking the way to the masts. By number. I sold her plasters for her heels. She paid too much and did not notice."` },
      ],
      fx: [inc('vasile_news'), unset('vasile_fresh')] },
    { label: 'Ask for news from the road', id: 'news_bell', if: [flag('vasile_fresh'), v('vasile_news', '==', 4)],
      text: [
        { if: [flag('know_clapper')], t: `"The bell rang at Tăcuta on Thursday." He sees your face. "No? You know something about that bell." He writes a small cross in the book. "Then it was my ears. At my age the ears sell you things."` },
        { t: `"The bell rang at Tăcuta on Thursday. Clear as a glass. I was at the ford and took my hat off." He is sure of it. He is the only one who is.` },
      ],
      fx: [inc('vasile_news'), unset('vasile_fresh')] },
    { label: 'Ask for news from the road', id: 'news_train', if: [flag('vasile_fresh'), v('vasile_news', '==', 5)],
      text: `"A train goes through the halt at night with no lamps. I have counted the carriages. Eleven. I would not sell a ticket for it, and I sell everything."`,
      fx: [inc('vasile_news'), unset('vasile_fresh'), tense(3)] },
    { label: 'Ask for news from the road', id: 'news_old', if: [flag('vasile_fresh'), v('vasile_news', '>=', 6)],
      text: [
        { if: [season('winter')], t: `"Fewer smokes than last month. I count them from the pass." He does not say how many. "A trader is only a man who counts chimneys."` },
        { if: [season('thaw')], t: `"The fords are up and the bridges are down. Everything else is the same as before, only wetter. That is the news. I am sorry. I used to have better."` },
        { t: `"Old news, warmed over. The road is long, the people are few, the prices are fair. Ask me next round. I will have invented something."` },
      ],
      fx: [unset('vasile_fresh')] },

    // ---- small talk: the roads, the weather
    { label: 'Ask what he has seen on the roads', id: 'roads', if: [talks('vasile', '>=', 2)],
      text: [
        { if: [stat('food', '<', 25)], t: `"The road? Thin, like you. Everybody I see is thin." He wags the pencil at you. "Eat the seed potatoes last, whatever else you eat."` },
        { if: [talks('vasile', '==', 2)], t: `"Doors standing open. Tables laid. A cart in a ditch with the horse still waiting in the shafts. I unhitched it. You would have done the same."` },
        { if: [talks('vasile', '==', 3)], t: `"Footprints going into the trees from every gate. None coming out. I walk in the middle of the road now, out of courtesy."` },
        { if: [talks('vasile', '==', 4)], t: `"A stag the colour of milk, standing in the road. I waited. It waited. I have more practice, so in the end it went."` },
        { if: [v('hearths', '>=', 1), talks('vasile', '>=', 5)], t: `"I count chimneys from the pass. Lit again since the Hush: {w:hearths}." He writes the number in the book. "Somebody is lighting houses. I sell more matches."` },
        { if: [flag('know_hearth_houses')], t: `"Nine houses, and I call at every one, lit or cold. A round is a round. You do not skip a door because nobody answers it."` },
        { if: [residents('>=', 2)], t: `"More people at your door than in most villages." He nods at the cabin. "A full house buys more salt. I am not complaining."` },
        { t: `"The same road as last time, a little more of it gone to the trees. I keep to the middle."` },
      ] },
    { label: 'Ask what weather is coming', id: 'weather', if: [talks('vasile', '>=', 2)],
      text: [
        { if: [wx('still')], t: `He licks a finger and holds it up, and puts it down again without a word. "I will not stay long today. Bar your door when I go."` },
        { if: [wx('fog', 'mist')], t: `"Fog is honest. It tells you it is hiding something." He keeps one hand on the cart. "Stay where your feet know the ground until it lifts."` },
        { if: [wx('drizzle', 'rain', 'downpour', 'storm'), season('autumn')], t: `"Rain while the larches hold their needles. When they drop all in one night, you have three days to get your wood in. My wheel aches. That is two days."` },
        { if: [wx('drizzle', 'rain', 'downpour', 'storm')], t: `"Rain until it stops. That is the whole forecast. Anybody who tells you more is selling umbrellas."` },
        { if: [wx('snow', 'blizzard')], t: `"More of this. Then more. The pass shuts after the third fall, and I go round the long way." He knocks snow off the wheel. "I always come. Only later."` },
        { if: [wx('frost')], t: `"Frost on frost. Keep your water inside by the fire, or you will be chopping it." He blows on his fingers. "And bring your boots in at night."` },
        { if: [wx('wind', 'gale')], t: `"Out of the pass, this wind. It brings what it finds. Hang nothing outside that you want to see again."` },
        { if: [season('thaw')], t: `"Mud to the axle, and the river louder every day. The worst is behind us. The second worst is the mud."` },
        { if: [season('firstsnow')], t: `"This is the polite snow. It knocks first. The other kind comes after Saint Nicholas and does not." He looks at your woodpile and says nothing, very loudly.` },
        { if: [season('winter')], t: `"Hard cold till the year turns, then harder. It will be a long one." He pulls his hat down. "They have all been long ones."` },
        { if: [season('autumn')], t: `"Clear for now. When the larches go yellow all at once, the snow is a fortnight behind them. Get your wood in."` },
        { t: `He licks a finger, holds it up, and shrugs. "My wheel says nothing today. That is good news, from my wheel."` },
      ] },
    { label: 'Ask what he made of the Hush', id: 'hush', if: [flag('know_hush'), talks('vasile', '>=', 2)],
      text: `"I was on the road. The wheel stopped squealing, that is how I knew. I kept pushing." He shrugs. "A debt was called in. Not judgement, not machines. An old account, and somebody finally sent the bill."`,
      fx: [note('vasile_hush')] },
    { label: 'Ask where Toma went', id: 'toma_went', if: [said('vasile', 'toma'), bond('vasile', '>=', 10)],
      text: `He closes the book on his finger. "Off my round. That is all I know, and I know every house." He looks up the slope at the trees. "Toma owed nobody but me. That was the strange part."` },

    // ---- himself
    { label: 'Ask how old he is', id: 'age', if: [talks('vasile', '>=', 3)],
      text: [
        { if: [bond('vasile', '>=', 35)], t: `"Old enough that the round was shorter when I started. Fewer houses, then more, now fewer." He counts on his fingers and stops. "Ask the cart. It squeals when it lies."` },
        { if: [bond('vasile', '>=', 15)], t: `"You are the third to ask this year. The second was a child." He is delighted by this, and answers neither of you.` },
        { t: `"Old enough to give credit and young enough to collect it." He shows you a needle packet instead. "Steel. From before."` },
      ] },
    { label: 'Tell him the others remember him', id: 'others', if: [residents('>=', 1), said('vasile', 'age')],
      text: `"Already old, when they were small? Children think everybody is old." He rearranges the soap. "I sold their mothers ribbon. Do not tell them. It spoils a ribbon to know its age."`,
      fx: [bondUp('vasile', 2)] },
    { label: 'Settle Toma\'s account', id: 'debt', if: [noflag('vasile_paid_toma'), talks('vasile', '>=', 2)],
      needs: [hasTag('luxury')], hint: LUXURY_HINT,
      text: `He finds the page and draws a line through it with a little ruler he keeps for this. "Paid. Toma would be pleased. He hated owing me at Easter."`,
      fx: [takeTag('luxury'), set('vasile_paid_toma'), bondUp('vasile', 5)] },
    { label: 'Show him the coin from your windowsill', id: 'coin', if: [has('knocker_coin')],
      text: `He takes it between two fingers and does not bite it. "That one is mine. I gave it in change, a long time ago." He hands it back quickly. "Keep it on the sill."`,
      fx: [note('vasile_coin'), bondUp('vasile', 3)] },
    { label: 'Ask where his round ends', id: 'round', goto: 'vasile.round',
      if: [bond('vasile', '>=', 15), said('vasile', 'roads'), noflag('vasile_ring_told'), since('vasile_shut', '>=', 2)],
      text: `"Where it starts." He laughs and tucks the pencil behind his ear. That is all he gives away for free.` },

    // ---- the special trade
    { label: 'Ask about the thing under the cloth', id: 'cloth', goto: 'vasile.cloth',
      if: [v('vasile_visit', '>=', 2), talks('vasile', '>=', 2), noflag('vasile_cloth_1')],
      text: `At the back of the cart, apart from the rest, something small sits under a square of black cloth. He does not uncover it. "That one is not for goods."` },
    { label: 'Ask what else is not for goods', id: 'cloth2', goto: 'vasile.cloth2',
      if: [flag('vasile_cloth_1'), v('vasile_visit', '>=', 4), noflag('vasile_cloth_2')],
      text: `The black cloth is back, over something taller. "You know the price now. It is the same price. It is always the same price."` },
    { label: 'Ask what he does with them', id: 'carry', if: [flag('vasile_cloth_1')],
      text: `"Carry them. They weigh nothing, and somebody should." He pats the cart. "I do not look at them. That would be theft. I am a tradesman."`,
      fx: [tense(2)] },
    { label: 'Ask to buy back what you gave him', id: 'buy_back', repeat: true,
      if: [v('forgotten', '>=', 1), v('vasile_visit', '>=', 5)],
      needs: [has('old_coin', 9)], hint: 'He wants nine old coins for it.',
      text: `"Nine coins: one for each door on my round." He counts them twice, then touches your forehead with one cold fingertip. Something comes back, small and clear, a smell or a name. "Returned in good condition."`,
      again: `He counts the nine coins twice. The fingertip again, and something else comes home. "I do not keep what is paid for."`,
      fx: [take('old_coin', 9), unforget(), bondUp('vasile', 1)] },
  ],

  scenes: [
    { id: 'vasile.miss',
      text: `He waits with the pencil ready, as if this goes in the book too.`,
      choices: [
        { label: 'Coffee', id: 'miss_coffee',
          text: `"Coffee." He writes it down. "Everybody says coffee. Next round, perhaps. I promise nothing and usually keep it."`,
          fx: [bondUp('vasile', 1), remember('vasile', 'You told him you miss coffee.')] },
        { label: 'Voices on the radio', id: 'miss_radio',
          text: `"Ah. Those I cannot carry." He writes it down anyway. "But I will listen at doors for you."`,
          fx: [bondUp('vasile', 1), remember('vasile', 'You told him you miss voices on the radio.')] },
        { label: 'Nothing. I have what I need', id: 'miss_nothing',
          text: `"Then you are the first." He shuts the book. "Or the best liar on my round. I will find out which."`,
          fx: [remember('vasile', 'You told him you miss nothing.')] },
      ] },

    { id: 'vasile.round',
      text: `He looks at you a good while, as he looks at silver. "Why does a customer want to know where an old man walks?"`,
      choices: [
        { label: 'Ask him straight', id: 'press', if: [ROUND_OK],
          text: [
            { if: [said('vasile', 'coin')], t: `He glances at your pocket, where the coin is. "It does not end. I walk the ring. Somebody has to go round, so the middle knows where it is." Then he sells you nothing and is cheerful about it.` },
            { t: `"It does not end. I walk the ring. Somebody has to go round, so the middle knows where it is." Then he sells you nothing and is cheerful about it.` },
          ],
          fx: [set('vasile_ring_told'), note('vasile_ring'), bondUp('vasile', 3), remember('vasile', 'He told you he walks the ring.')] },
        { label: 'Ask him straight', id: 'press_no', if: [not(ROUND_OK)],
          text: `"Where it starts," he says again, and the book goes back in his pocket. "Prices only, today." The cheer has gone out of his voice.`,
          fx: [bondUp('vasile', -4), stamp('vasile_shut'), remember('vasile', 'You pushed him about his round. He put the book away.')] },
        { label: 'Let it go', id: 'let_go',
          text: `"A good customer knows when the shop is shut." He taps his nose and tells you the price of salt instead.`,
          fx: [remember('vasile', 'You let him keep his round to himself.')] },
      ] },

    { id: 'vasile.cloth',
      text: `"One memory. Yours, freely given. You will not choose which, and afterwards you will not miss it. That is the mercy in the bargain. Also the cost."`,
      choices: [
        { label: 'Pay him with a memory', id: 'agree', was: 'Agree', once: true,
          text: `He touches your forehead with one cold fingertip, as if testing a melon. Then a brass compass is in your hand, warm. You gave something for it. You cannot think what.`,
          fx: [forget(), give('brass_compass'), set('vasile_cloth_1'), st('mind', -4), tense(4), bondUp('vasile', 5),
            remember('vasile', 'You paid for the compass. Neither of you says with what.')] },
        { label: 'Ask to see it first', id: 'see',
          text: `"No. You would only want it more, and bargain worse." The cloth stays where it is.` },
        { label: 'Keep your memories', id: 'refuse',
          text: `"Sensible. Most are, the first time." He tucks the cloth in at the corners.`,
          fx: [remember('vasile', 'You would not pay him with a memory.')] },
      ] },

    { id: 'vasile.cloth2',
      text: `He lifts one corner. A storm lantern, the glass unbroken, two flasks of oil beside it. "Nothing strange in this one. Only a good lamp, in a dark winter. Same price."`,
      choices: [
        { label: 'Pay him with another memory', id: 'agree', was: 'Agree', once: true,
          text: `The fingertip again. The lantern is heavy and smells of oil. You turn to say something to him and cannot think what it was. It does not come back.`,
          fx: [forget(), give('storm_lamp'), give('lamp_oil', 2), set('vasile_cloth_2'), st('mind', -4), bondUp('vasile', 3),
            remember('vasile', 'You paid the same price twice.')] },
        { label: 'Keep your memories', id: 'refuse',
          text: `"Good. A person should keep some. Otherwise what am I selling to?" He covers the lantern.`,
          fx: [bondUp('vasile', 1), remember('vasile', 'You kept your memories the second time.')] },
      ] },
  ],
};

const QUIET = `He calls Toma's name twice more and waits the length of a pipe. Then he writes something in a small book, and the squeal goes off down the valley.`;

export const encounters: Encounter[] = [
  { id: 'vasile.arrives', trig: 'cabin', cat: 'human', beats: ['comfort', 'curiosity', 'relief'], w: 5, cd: 6,
    when: [day('>=', 5), phase('morning', 'afternoon')],
    text: [
      { if: [npcIs('vasile', 'unknown')], t: `A squeal, regular as breathing, comes up the track long before the man. A handcart under oilcloth, and a small old man in a lambskin hat. He stops at your door and calls, "Toma! Your twists!"` },
      { if: [wx('snow', 'blizzard')], t: `The squealing wheel again, through all this snow. Vasile's cart leaves one thin track behind it. He kicks the brake down at the same spot as always.` },
      { if: [bond('vasile', '<', 0)], t: `The squeal comes up the track and stops well short of the door. Vasile waits by his cart with his hands on the handles, and does not call out.` },
      { t: `One wheel squealing up the track. Vasile, his cart, his hat. He stops at exactly the same spot as last time and kicks the brake down.` },
    ],
    door: `A small old man in a lambskin hat, beside a handcart under oilcloth. He is looking straight at your door, waiting for it to open.`,
    onEnter: [inc('vasile_visit'), set('vasile_fresh')],
    choices: [
      { label: 'Open the door', if: [npcIs('vasile', 'unknown')], goto: 'vasile.meet' },
      { label: 'Watch him through the window', if: [npcIs('vasile', 'unknown')], goto: 'vasile.watch' },
      { label: 'Keep quiet until he goes', if: [npcIs('vasile', 'unknown')], text: QUIET },
      { label: 'Go out to the cart', if: [not(npcIs('vasile', 'unknown'))],
        fx: [talk('vasile')] },
      { label: 'Let him pass today', if: [not(npcIs('vasile', 'unknown'))],
        text: `He waits the length of a pipe, tips his hat to the door, and goes. The squeal carries a long way down the valley.` },
    ],
    sub: [
      { id: 'vasile.watch',
        text: [
          { if: [fire('>=', 13)], t: `He looks at your chimney smoke, then at the door, then at the window you are behind. He lifts his hat to the glass. "Toma! I can see the smoke!"` },
          { t: `He waits, stamping his feet, and looks the cabin over: roof, woodpile, door. Then he lifts his hat to the window you are behind.` },
        ],
        choices: [
          { label: 'Open the door', goto: 'vasile.meet' },
          { label: 'Keep quiet until he goes', text: QUIET },
        ] },
      { id: 'vasile.meet',
        text: `He looks you up and down. Not Toma. "Toma took his tobacco in twists," he says, as if you might have them on you. "Forty years. Who are you, then?"`,
        onEnter: [npcTo('vasile', 'meet')],
        choices: [
          { label: 'Say you woke up here, with no memory', goto: 'vasile.debt',
            text: `"Woke up here." He turns this over like a coin of strange metal. "Well. The house wanted somebody in it."`,
            fx: [bondUp('vasile', 3)] },
          { label: 'Ask who Toma is', goto: 'vasile.debt',
            text: `"Who lived here. Who you are living in place of." He takes out a small black book.` },
          { label: 'Say you are Toma\'s nephew', goto: 'vasile.debt',
            text: `"His nephew." He looks at your hands, your boots, your face, and writes something down.`,
            fx: [set('vasile_lied'), bondUp('vasile', -5)] },
          { label: 'Tell him to clear off',
            text: `"Clearing." He tips his hat as if you had bought something. The squeal goes off down the track. He does not hurry.`,
            fx: [set('vasile_sent_off'), bondUp('vasile', -5)] },
        ] },
      { id: 'vasile.debt',
        text: [
          { if: [flag('vasile_lied')], t: `"Toma's account. A quarter of black tobacco, since last Easter." He shows you the line. "A nephew pays his uncle's debts. That is family."` },
          { t: `"Toma's account. A quarter of black tobacco, since last Easter." He shows you the line. "A house keeps its debts, whoever sleeps in it. Nothing big. Something from before."` },
        ],
        choices: [
          { label: 'Pay Toma\'s debt', needs: [hasTag('luxury')], hint: LUXURY_HINT,
            text: `He weighs it in his palm and draws a line through Toma's name with a little ruler. "Paid. Now we can do business."`,
            fx: [takeTag('luxury'), set('vasile_paid_toma'), bondUp('vasile', 6), talk('vasile')] },
          { label: 'Say it is not your debt',
            text: `"No. It is the house's." He puts the book away. "It will wait. Debts are patient. So am I."`,
            fx: [talk('vasile')] },
        ] },
    ] },

  { id: 'vasile.ring_track', trig: 'dawn', cat: 'quiet', beats: ['curiosity', 'unease'], w: 2, once: true, awake: true,
    when: [v('vasile_visit', '>=', 3), any(wx('frost'), all(wx('clear', 'still'), season('firstsnow', 'winter')))],
    text: [
      { if: [woke()], t: `A thin squeal wakes you. It goes round the cabin once, close to the walls, and off down the path. Then nothing.` },
      { t: `From the door you hear it: a thin squeal going round the cabin once, close to the walls, and away down the path.` },
    ],
    onEnter: [cue('shadow'), snd('creak')],
    choices: [
      { label: 'Get up and look outside', if: [woke()], goto: 'vasile.ring_look' },
      { label: 'Go out and look', if: [awake()], goto: 'vasile.ring_look' },
      { label: 'Lie still', if: [woke()],
        text: `The squeal does not come back. You lie and listen until it is light enough to stop listening.` },
      { label: 'Stay by the fire', if: [awake()],
        text: `You stay in. It does not come round again.` },
    ],
    sub: [
      { id: 'vasile.ring_look',
        text: [
          { if: [wx('frost'), up('salt_dish')], t: `A single thin wheel track runs right round the cabin in the frost, a full circle, and off down the path. No footprints beside it. The salt dish on the sill has been topped up.` },
          { if: [wx('frost')], t: `A single thin wheel track runs right round the cabin in the frost, a full circle, and off down the path. No footprints beside it.` },
          { if: [season('firstsnow', 'winter'), up('salt_dish')], t: `A single thin wheel track runs right round the cabin in the snow, a full circle, and off down the path. No footprints beside it. The salt dish on the sill has been topped up.` },
          { if: [season('firstsnow', 'winter')], t: `A single thin wheel track runs right round the cabin in the snow, a full circle, and off down the path. No footprints beside it.` },
          { t: `A single thin wheel track runs right round the cabin, a full circle, and off down the path. No footprints beside it.` },
        ],
        choices: [
          { label: 'Follow the track', time: 20,
            text: `It keeps to the middle of the path, very straight. At the first bend a packet of needles is tucked into a strip of birch bark on a fence post. You take it for a receipt.`,
            fx: [give('needle_pack'), st('mind', 2)] },
          { label: 'Go back inside',
            text: `You shut the door on it. All day you step round the place where the track ran.`,
            fx: [tense(2)] },
        ] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'vasile_rumours', tab: 'person', title: 'The trader\'s news',
    text: `Vasile brings one piece of news each time he comes. Some of it is true. I should check before I trust it.` },
  { id: 'vasile_book', tab: 'person', title: 'The black book',
    text: `Vasile writes every customer in a small black book. This house is in it as Toma's. Toma took his tobacco in twists for forty years.` },
  { id: 'vasile_hush', tab: 'question', title: 'An old account',
    text: `Vasile says the Hush was not judgement and not machines: an old debt called in, and somebody finally sent the bill.` },
  { id: 'vasile_coin', tab: 'question', title: 'Vasile\'s coin',
    text: `The coin left on my windowsill: Vasile says it is his, given in change a long time ago. He handed it back very quickly.` },
  { id: 'vasile_ring', tab: 'question', title: 'He walks the ring',
    text: `Vasile says his round does not end: he walks the ring, so the middle knows where it is. He would not say how long he has been doing it.` },
];
