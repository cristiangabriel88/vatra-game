import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  any, canLight, cue, daylight, flag, give, has, hasTag, hurt, inc, loot, lowMind, noflag, not, note, npc,
  hour, phase, season, set, snd, st, take, takeTag, talk, tense, v, wearTool, wx,
} from '../../engine/dsl';

export const location: LocationDef = {
  id: 'village',
  name: 'Tăcuta',
  blurb: 'An empty village where the tables are still laid and nothing has been taken, because everyone left at once, on foot.',
  kind: 'village',
  ink: { x: 72, y: 52 },
  routes: [
    { id: 'cart_road', name: 'The cart road', desc: 'The old road down the valley, two ruts and a grass crown, past roadside crosses and fallen fences.', min: 110, risk: 1, tags: ['road'] },
    { id: 'by_cemetery', name: 'By the cemetery wall', desc: 'A back way under old firs, along the cemetery wall and in behind the church. Longer, and darker at noon than it should be.', min: 125, risk: 2, tags: ['road', 'deep'] },
  ],
  start: 'village.square',
  scenes: [
    // ---------------------------------------------------------------- square
    {
      id: 'village.square',
      title: 'The square',
      text: [
        { if: [phase('evening', 'night')], t: 'Tăcuta by night. Roofs against the sky and not one lamp. Your footsteps come back to you off the house fronts, a little late.' },
        { if: [wx('fog', 'mist')], t: 'The square is a room of fog with a dry fountain in it. Gateposts stand at its edges like people waiting. The church is only a darker grey, uphill.' },
        { if: [v('visits_village', '>=', 2)], t: 'The square again. There is chalk on the gateposts now: one short stroke on each, at the height of a hand. You do not think that was there before.' },
        { t: 'Packed earth around a dry fountain. Shutters open, washing gone grey on a line. No door is broken. Nothing has been taken. Everyone is simply somewhere else.' },
      ],
      choices: [
        {
          label: 'Read the notice board', once: true, time: 5,
          text: 'A dance on Saturday. A lost ewe. Hiring hours for the acoustic survey. And one typed sheet, older, under glass: householders of the nine are reminded to keep their fires in.',
          fx: [note('village_notice')],
        },
        {
          label: 'Look closer at the chalk marks', if: [v('visits_village', '>=', 2)], once: true, time: 10,
          text: 'One stroke to a gate. On a few, two. On a single gatepost down the lane the stroke has been rubbed out with a sleeve, and not replaced.',
          fx: [note('village_chalk'), tense(4)],
        },
        {
          label: 'Smoke is rising from a chimney', if: [v('visits_village', '>=', 2), noflag('village_smoke_seen')],
          text: 'A grey thread, straight up, from a roof behind the shop. You walk fast and then you run. By the gate you can no longer see it.',
          fx: [set('village_smoke_seen'), tense(5)],
          goto: 'village.smoke_house',
        },
        {
          label: 'There is light in the church windows', if: [phase('evening', 'night')], once: true, risk: 'uncertain', time: 10,
          outcomes: [
            {
              w: 3,
              text: 'A yellow light, moving from window to window as someone might carry a candle. When you push the door the church is black, and every wick is soft and warm.',
              fx: [st('mind', -3), tense(8), note('village_church_light')],
              goto: 'village.church',
            },
            {
              w: 1,
              text: 'All the windows, lit as for Easter. You are halfway up the path when they go dark together. Inside the door, very faintly, the last of a sung note is fading.',
              fx: [st('mind', -7), tense(12), snd('voice'), note('village_church_light')],
              goto: 'village.church',
            },
          ],
        },
        { label: 'Someone is walking in the lane', if: [phase('evening', 'night')], goto: 'village.night_lane' },
        { label: 'The well', goto: 'village.well' },
        { label: 'The cooperative shop', goto: 'village.shop' },
        { label: 'The tavern', goto: 'village.tavern' },
        { label: 'The school', goto: 'village.school' },
        { label: 'Up to the church', goto: 'village.church' },
        { label: 'The lane of houses', goto: 'village.lane' },
        { label: "Go to Ilinca's house behind the dispensary", if: [flag('ilinca_at_house'), npc('ilinca', 'met')], goto: 'ilinca.house' },
        { label: 'Head home', goto: 'leave' },
      ],
    },

    // ------------------------------------------------------------------ well
    {
      id: 'village.well',
      title: 'The village well',
      text: 'A stone well-head under a wooden-tiled roof, with a winch and a cross cut in the top beam. The rope is new and yellow. Somebody replaced it not long before.',
      choices: [
        {
          label: 'Draw water', time: 10,
          text: 'The winch ticks on its catch. The water comes up tasting of iron and deep stone. It would be wiser boiled.',
          fx: [give('dirty_water', 2)],
        },
        {
          label: 'Take the spare bucket', once: true,
          text: 'A second bucket stands upside down on the step, as it must have stood every evening for a hundred years.',
          fx: [give('bucket')],
        },
        {
          label: 'Sit on the well step', if: [daylight(), not(wx('rain', 'downpour', 'storm', 'blizzard', 'fog'))], once: true, time: 20,
          text: 'Warm stone. A wagtail works along the rim of the fountain, bobbing. For the length of a breath it is only a village at noon, with everyone indoors at their soup.',
          fx: [st('mind', 6), tense(-6)],
        },
        { label: 'Back to the square', goto: 'village.square' },
      ],
    },

    // ------------------------------------------------------------------ shop
    {
      id: 'village.shop',
      title: 'The cooperative',
      text: 'COOPERATIVA DE CONSUM, in flaking blue. Inside, the shelves are faced up neatly, tins label-out. On the scale sits half a kilo of sugar that nobody came back for.',
      choices: [
        {
          label: 'Take from the shelves', once: true, time: 30,
          text: 'You fill your arms like a shopper. The bell over the door moves in the breeze and you look up each time, ready to explain yourself.',
          fx: [loot('pantry')],
        },
        {
          label: 'Take the sugar off the scale', once: true,
          text: 'The pan rises with a small brass sigh. The paper cone is already folded shut. Somebody was reaching for their purse.',
          fx: [give('sugar')],
        },
        {
          label: 'Open the till', once: true,
          text: 'It rings. Every tray is full: notes banded by the hundred, coins in paper rolls. Enough to buy the shop. You shut the drawer on it and it rings again.',
          fx: [st('mind', -1)],
        },
        {
          label: 'Read the credit book on the counter', once: true, time: 10,
          text: 'Each household\'s debts in pencil. The last day is totalled and ruled off like any other. Flour, lamp oil, a ribbon. Nobody bought for a journey.',
          fx: [note('village_left_at_once')],
        },
        { label: 'Go through to the back room', goto: 'village.shop_back' },
        { label: 'Back to the square', goto: 'village.square' },
      ],
    },
    {
      id: 'village.shop_back',
      title: 'The back room',
      text: [
        { if: [not(hasTag('light'))], t: 'No window. Sacks and crates are only shapes and corners. It smells of lamp oil, soap and mice, and the floor gives slightly under your weight.' },
        { t: 'A windowless store: sacks, crates stencilled in Cyrillic and Romanian, a desk with a spike of invoices. It smells of lamp oil, soap and mice.' },
      ],
      choices: [
        {
          label: 'Go through the stock', once: true, needs: [hasTag('light')], hint: 'Crate after crate, unlabelled on the side you can feel. It wants a light.', time: 30,
          text: 'Unopened cartons, the delivery note still tucked under the string. It came on a Tuesday. It was to last the village until spring.',
          fx: [loot('pantry')],
        },
        {
          label: 'Look under the desk', once: true, time: 15,
          text: 'A cash box that was never locked, holding the things the shopkeeper sold only to people he liked.',
          fx: [loot('trade')],
        },
        {
          label: 'Leaf through the invoice spike', once: true, time: 10,
          text: 'Invoices, a seed catalogue, and, pushed down among them, a cutting from a newspaper that someone thought worth keeping. They have underlined one word: *survey*.',
          fx: [give('clipping')],
        },
        {
          label: 'Force the locked cupboard', once: true, needs: [hasTag('pry')], hint: 'A stout cupboard with a good lock. It wants something to lever with.', time: 30,
          text: 'The latch goes with a crack like a shot. You stand very still afterwards. Then you look at what was thought worth locking up.',
          fx: [loot('rare'), wearTool('pry'), snd('crack'), tense(3)],
        },
        { label: 'Back into the shop', goto: 'village.shop' },
      ],
    },

    // ---------------------------------------------------------------- tavern
    {
      id: 'village.tavern',
      title: 'The tavern',
      text: 'The crâșma. Four glasses on one table, poured and never lifted, each with its skin of dust. Cards lie face down where four hands were laid. A stove, a bar, a calendar.',
      choices: [
        {
          label: 'Turn the cards over', once: true, time: 5,
          text: 'Four ordinary hands. Nobody was winning much. You square the deck. The seven of hearts has been drawn in pencil on a blank, long ago, by someone careful.',
          fx: [give('playing_cards')],
        },
        {
          label: 'Look behind the bar', once: true, time: 15,
          text: 'A slate of who owes what. Under the counter, the bottle the landlord kept for himself, and his cigarettes, one already turned upside down in the packet for luck.',
          fx: [give('tuica'), give('cigarettes', 2)],
        },
        {
          label: 'Look at the calendar', once: true,
          text: 'Days crossed off in pencil as far as a Thursday in October. Then nothing, for rows. Then, much lower down, one more cross, darker than the others.',
          fx: [note('village_calendar'), tense(4)],
        },
        { label: 'Back to the square', goto: 'village.square' },
      ],
    },

    // ---------------------------------------------------------------- school
    {
      id: 'village.school',
      title: 'The school',
      text: [
        { if: [npc('petra', 'unknown'), hour(8, 8.34)], t: 'A long hall with benches and a row of low pegs. Behind the inner door a woman\'s voice is reading names aloud, one after another, with a small pause after each.' },
        { if: [npc('petra', 'unknown')], t: 'A long hall with benches and a row of low pegs. At the far end a lamp burns on the teacher\'s desk, and somebody small and upright is writing in a big book.' },
        { if: [npc('petra', 'home')], t: 'The school hall, cold. On the door, in chalk, in a round hand: CLASS MOVED. The benches are in straight rows. The gramophone stands on its table.' },
        { if: [npc('petra', 'keep')], t: 'The school hall, cold. The benches stand in straight rows, and the register is gone from the desk. Petra is keeping a hearth fire now, and reads the names there.' },
        { if: [npc('petra', 'guest')], t: 'The school hall, cold, the stove out. Petra is up at your cabin for the night. Her ruler lies square on the closed register.' },
        { if: [npc('petra', 'met')], t: 'The school hall. Benches, low pegs, a map of the country with the valley worn white by pointing. Petra has kept the floor swept. The gramophone stands on its table.' },
        { t: 'A long hall with benches and a row of low pegs. A gramophone stands on the table, its horn turned to the room. Chalk dust hangs in the window light, not yet settled.' },
      ],
      choices: [
        {
          label: 'Someone is here', if: [npc('petra', 'unknown')], goto: 'petra.meet',
        },
        { label: 'Speak with Petra', if: [npc('petra', 'met'), not(npc('petra', 'guest'))], fx: [talk('petra')] },
        {
          label: 'Wind the gramophone', once: true, time: 20,
          outcomes: [
            {
              w: 1, mods: [{ if: [wx('fog', 'mist')], mul: 0 }],
              text: 'A record is already on the platter. A woman\'s voice fills the hall, thin and enormous. You stand in the middle of the floor until it ends. On the last turn the old shellac splits across.',
              fx: [st('mind', 12), tense(-8), set('village_gramo_played')],
            },
            {
              w: 1, if: [wx('fog', 'mist')],
              text: 'A record is already on the platter, and the voice is beautiful. Outside the window, in the fog, something the height of a person stands quite still, facing the horn. The shellac splits on the last turn.',
              fx: [st('mind', 8), tense(6), cue('figure'), set('village_gramo_played'), note('village_listening')],
            },
          ],
        },
        {
          label: 'Play your own record', if: [flag('village_gramo_played')], needs: [has('gramophone_record')], hint: 'The platter is empty now. It wants a record.', time: 20,
          outcomes: [
            {
              w: 1, mods: [{ if: [wx('fog', 'mist')], mul: 0 }],
              text: 'The needle finds the groove, and the crack ticks past like a clock. A voice from before sings to an empty school, and to you. You let it play right through.',
              fx: [st('mind', 8), tense(-6)],
            },
            {
              w: 1, if: [wx('fog', 'mist')],
              text: 'The voice goes out through the glass into the fog. Something stands out there again, at the same distance, its head a little on one side. It stays for the whole song.',
              fx: [st('mind', 5), tense(6), cue('figure'), note('village_listening')],
            },
          ],
        },
        { label: 'Go into the classroom', goto: 'village.classroom' },
        { label: 'Back to the square', goto: 'village.square' },
      ],
    },
    {
      id: 'village.classroom',
      title: 'The classroom',
      text: 'Small desks in rows, inkwells dry. Children\'s coats still hang on the pegs, each with its mittens on a string through the sleeves. The date on the board is a Thursday.',
      choices: [
        {
          label: 'Read the class register on the desk', once: true, time: 15,
          text: 'A column of names, and against each in red: *plecat*. One name stops your finger. You know it as you know your own hand. *Plecat*. Then, in a different ink, the word struck through.',
          fx: [give('register_page'), set('saw_register'), note('village_register_name'), st('mind', -6), tense(5)],
        },
        {
          label: 'Open the teacher\'s drawer', once: true, time: 5,
          text: 'Chalk, a ruler, confiscated marbles. A cough-sweet tin that rattles drily. Milk teeth, each folded in a scrap of paper with a child\'s name. One scrap is blank.',
          fx: [give('tooth_tin')],
        },
        {
          label: 'Take a coat from the pegs', once: true, time: 15,
          text: 'You take from the end peg, the big one, the teacher\'s. Even so. The small coats sway and settle. It feels like theft in a way the shop did not.',
          fx: [loot('clothes'), st('mind', -2)],
        },
        {
          label: 'Read the blackboard', once: true,
          text: 'A copy-line in a teacher\'s round hand, and under it thirty wobbling attempts: *After the lamp is lit we do not say names out of doors.*',
          fx: [set('know_custom_names'), note('custom_names')],
        },
        { label: 'Back to the hall', goto: 'village.school' },
      ],
    },

    // ---------------------------------------------------------------- church
    {
      id: 'village.church',
      title: 'The wooden church',
      text: [
        { if: [npc('simion', 'unknown'), phase('evening', 'night')], t: 'The church at night. You can feel the height of the roof without seeing it. At the far end one candle burns, and somebody tall is moving beside it.' },
        { if: [npc('simion', 'unknown')], t: 'A wooden church, covered in wooden tiles to the ground. Painted saints climb into the dark of the roof. At the far end one candle burns, and somebody is standing by it.' },
        { if: [npc('simion', 'gone')], t: 'The church, cold and empty. The candle stand has no candles in it. The key hangs on its nail by the door, where anyone can find it.' },
        { if: [npc('simion', 'home')], t: 'The church, swept and empty. The key hangs on its nail by the door, where anyone can find it. Father Simion lives up at your cabin now.' },
        { if: [npc('simion', 'guest')], t: 'The church, empty and cold. Father Simion is spending the night up at your cabin. His candle stub stands in the sand, unlit.' },
        { if: [phase('evening', 'night')], t: 'The church at night. You can feel the height of the roof without seeing it. Wax, cold incense, old wood. The painted saints are only the pale ovals of their faces.' },
        { t: 'A wooden church, covered in wooden tiles to the ground, older than any house here. Painted saints climb into the dark of the roof. Wax, cold incense, and a breeze from the bell tower stair.' },
      ],
      choices: [
        {
          label: 'Someone is here', if: [npc('simion', 'unknown')], goto: 'simion.meet',
        },
        { label: 'Speak with Father Simion', if: [npc('simion', 'met'), not(npc('simion', 'guest'))], fx: [talk('simion')] },
        {
          label: 'Take from the candle box', once: true, time: 20,
          text: 'Under the candle desk, a box with a coin slot and no lock. You take what you need. There is nowhere to put a coin that would mean anything.',
          fx: [loot('church')],
        },
        {
          label: 'Look at the cantor\'s stand', once: true, time: 5,
          text: 'A service book coated with wax, and loose in it a carol copied out in pencil, the notes like small careful seeds. The last bar has been ruled and left empty.',
          fx: [give('sheet_music')],
        },
        {
          label: 'Light a candle', once: true, needs: [canLight()], hint: 'You have nothing to light it with.', time: 10,
          text: 'Two trays of sand: one for the living, one for the dead. You stand a long while with the lit candle. In the end you set it on the wood between them.',
          fx: [st('mind', 7), tense(-7)],
        },
        { label: 'Climb the bell tower stair', goto: 'village.belfry' },
        { label: 'The priest\'s house', goto: 'village.priest_house' },
        { label: 'Walk round behind the church', goto: 'village.walnut' },
        { label: 'Back down to the square', goto: 'village.square' },
      ],
    },
    {
      id: 'village.belfry',
      title: 'The bell tower',
      text: 'A ladder-stair up into a little roofed bell room open to four winds. One great bell, green with age, its rope looped out of reach. Beside it on a peg hangs a hand bell of dark bronze.',
      choices: [
        {
          label: 'Take the hand bell from its peg', once: true,
          needs: [any(flag('simion_bell_ok'), npc('simion', 'dead'), npc('simion', 'home'), npc('simion', 'gone'))],
          hint: 'Father Simion watches the stair. He would know before you reached the bottom.',
          text: 'There is no clapper, and no hole where one was ever hung. You swing it and hear nothing. Beside you the great bell gives a hum you feel in your teeth.',
          fx: [give('silent_bell'), tense(4)],
        },
        {
          label: 'Look out over the valley', once: true, time: 10,
          text: [
            { if: [v('hearths', '>=', 1)], t: 'Forest to every horizon, and the village small below. Far off over the trees, one thread of smoke stands straight up in the cold. You lit that.' },
            { t: 'Forest to every horizon, the village small below. You can pick out a ring of roofs set wider than the rest, each alone in its clearing. Not one of them is smoking.' },
          ],
          fx: [st('mind', 6), tense(-4), set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Reach for the great bell\'s rope', once: true, risk: 'risky', time: 10,
          outcomes: [
            {
              w: 55, mods: [{ if: [hasTag('rope')], mul: 1.5 }, { if: [daylight()], mul: 1.3 }],
              text: 'You lean out over the trap and catch the loop. Tucked into the knot is a lamp flask, hidden there by someone who climbed up here every evening.',
              fx: [give('lamp_oil'), give('cord', 2)],
            },
            {
              w: 45,
              text: 'The rail you are leaning on is older than it looks. You go through it to the landing below, shoulder first. The bell does not make a sound.',
              fx: [hurt('shoulder'), st('health', -10), tense(6)],
            },
          ],
        },
        { label: 'Climb back down', goto: 'village.church' },
      ],
    },
    {
      id: 'village.priest_house',
      title: 'The priest\'s house',
      text: [
        { if: [flag('hearth_village')], t: 'Two small rooms, and the fireplace alight, far too big for them, filling the place with slow gold. The service books on their shelf look almost warm to read.' },
        { if: [v('hcold:village', '>=', 1)], t: 'Two rooms beside the church. The big fireplace has gone cold again, and the ash on its black stone is from your own fire. The service books sit on their shelf.' },
        { t: 'Two rooms beside the church. A cot, a shelf of service books, and a fireplace far too big for the house, its stone black and smooth. A line of ash lies across the doorstep.' },
      ],
      choices: [
        {
          label: 'Look at the fireplace', once: true, if: [noflag('hearth_village')], time: 5,
          text: 'The house was built around this stone, not the other way about. Its ash is cold and raked flat, with one finger-line drawn through it, like a signature.',
          fx: [set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_village')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: 'The coals go onto the black stone and the logs over them. The fire takes without smoke. Up the hill, with no hand on its rope, the great bell hums once and is still.',
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_village'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Sit by the fire', if: [flag('hearth_village')], time: 20,
          text: 'A priest\'s chair, hard and upright, and still you nearly sleep. The fire talks quietly to itself in a language of small cracks.',
          fx: [st('warmth', 14), st('mind', 2), tense(-4)],
        },
        {
          label: 'Look at the ash on the doorstep', once: true,
          text: 'A line of grey ash across the doorstep, renewed so often it has stained the wood. It is scuffed through in one place: a single footprint, heading out.',
          fx: [set('know_custom_ash'), note('custom_ash'), tense(3)],
        },
        {
          label: 'Open the food cupboard', once: true, time: 10,
          text: 'A fasting man\'s larder. Hard biscuit in a tin, communion wine in a medicine bottle, a jar of honey with the comb still in it, labelled *from Dobre*.',
          fx: [give('hardtack', 2), give('wine'), give('honey')],
        },
        { label: 'Back to the church', goto: 'village.church' },
      ],
    },
    {
      id: 'village.walnut',
      title: 'The walnut tree',
      text: [
        { if: [season('winter')], t: 'Behind the church, a walnut tree wider than the church, every branch carrying its line of snow. A bench runs round the trunk. Under the tree the ground is bare and dry.' },
        { t: 'Behind the church, a walnut tree wider than the church. The ground is cobbled with nuts in black husks. A bench runs round the trunk, polished by generations of waiting.' },
      ],
      choices: [
        {
          label: 'Gather walnuts', once: true, time: 20,
          text: 'The husks stain your fingers brown at once, the way they stained everyone\'s, every October. You crack one on the bench. Sweet, and a little bitter at the skin.',
          fx: [give('walnuts', 5), st('mind', 1)],
        },
        {
          label: 'Sit on the bench', if: [daylight()], once: true, time: 20,
          text: 'The trunk at your back is as broad as a door. A nut falls, bounces, rolls to your boot. From here the village is all roofs and plum trees, and looks just asleep.',
          fx: [st('mind', 6), st('rest', 3), tense(-6)],
        },
        {
          label: 'Read the initials cut in the bench', if: [flag('saw_register')], once: true,
          text: 'Initials in pairs, some ringed with hearts, a century of them. One pair you trace with your thumb, twice, before you notice that you are doing it.',
          fx: [st('mind', -2), note('village_initials')],
        },
        { label: 'Back round to the church door', goto: 'village.church' },
      ],
    },

    // ------------------------------------------------------------------ lane
    {
      id: 'village.lane',
      title: 'The lane of houses',
      text: [
        { if: [phase('evening', 'night')], t: 'The lane in the dark: fence, gate, fence, gate. Each little gate roof holds a deeper black under it. Every window you pass is watching the other side of the road.' },
        { t: 'Low houses behind plank fences, each gate under its own small roof. Plum trees, woodpiles stacked for a winter. Every door is shut, and not one of them is locked.' },
      ],
      choices: [
        { label: 'The house with the green gate', goto: 'village.house_chess' },
        { label: 'The house with a red thread on the door', goto: 'village.house_cradle' },
        { label: 'The weaver\'s house', goto: 'village.house_loom' },
        { label: 'The house with flour on the step', goto: 'village.house_bread' },
        { label: 'The clockmender\'s house', goto: 'village.house_clocks' },
        { label: 'A house whose gate you open without thinking', if: [flag('saw_register')], goto: 'village.own_gate' },
        {
          label: 'Take logs from a woodpile', once: true, time: 10,
          text: 'Oak, split and stacked bark-up under a strip of tin, two winters seasoned. Whoever cut it sleeps cold somewhere, or does not sleep. You take two.',
          fx: [give('oak_log', 2)],
        },
        { label: 'Back to the square', goto: 'village.square' },
      ],
    },
    {
      id: 'village.house_chess',
      title: 'The house with the green gate',
      text: 'A widower\'s tidy room. A chess game stands mid-move on the table, two chairs pulled out, two small glasses. A pipe rests on the edge of the board, and a finger of ash below it.',
      choices: [
        {
          label: 'Study the position', once: true, time: 10,
          text: 'Black to move, and lost in four whichever way he goes. Whoever sat on this side had seen it, and was taking his time, as a friend would let him.',
          fx: [st('mind', 3)],
        },
        {
          label: 'Pack up the chess set', once: true, time: 5,
          text: 'Plum wood, hand-cut. One white knight is a bottle cork with a notch for a mouth. You lift the pieces off their squares and the game is over without a result.',
          fx: [give('chess_set'), st('mind', -1)],
        },
        {
          label: 'Go along the bookshelf', once: true, time: 20,
          text: 'A reading man. The books are in order of size and each has a strip of newspaper marking where he had got to.',
          fx: [loot('books')],
        },
        {
          label: 'Take the tobacco pouch', once: true,
          text: 'It hangs on the chair back, soft as a glove. The smell that comes out of it is a whole man: shag, plum, coat.',
          fx: [give('tobacco')],
        },
        { label: 'Back to the lane', goto: 'village.lane' },
      ],
    },
    {
      id: 'village.house_cradle',
      title: 'The house with the red thread',
      text: 'One room, one bed, and a cradle by the stove hung with red thread against the evil eye. The blanket in it is folded back, the way you fold it to lift a child out.',
      choices: [
        {
          label: 'Search the shelf over the bed', once: true, time: 20,
          text: 'A young mother\'s shelf: gripe water, gauze, a thermometer in a case, everything a nurse told her to have and a few things a grandmother did.',
          fx: [loot('medicine')],
        },
        {
          label: 'Open the dowry chest', once: true, time: 20,
          text: 'Painted tulips on the lid. Inside, linen with lavender between the layers, and winter things folded small.',
          fx: [loot('clothes')],
        },
        {
          label: 'Rock the cradle', once: true,
          text: [
            { if: [lowMind()], t: 'You set it going with one finger. It is still rocking when you reach the door. You do not wait to see it stop.' },
            { t: 'It rocks three times on its worn runners and settles. There is a rattle inside made from a dried gourd. You leave that where it is.' },
          ],
          fx: [st('mind', -3), tense(3)],
        },
        {
          label: 'Look at the windowsill', once: true,
          text: 'A saucer of salt on the windowsill, crusted with weather. In its middle is one small dent, as if a fingertip had taken a pinch from outside.',
          fx: [set('know_custom_salt'), note('custom_salt')],
        },
        { label: 'Back to the lane', goto: 'village.lane' },
      ],
    },
    {
      id: 'village.house_loom',
      title: 'The weaver\'s house',
      text: 'A loom fills half the room, a rug half made on it in red and black. The shuttle lies in the open shed, mid-pass. A finished rug stands rolled by the wall, tied with wool.',
      choices: [
        {
          label: 'Take the rolled rug', once: true,
          text: 'Heavy, dense, smelling of sheep and madder. It was tied for carrying to market. You carry it instead.',
          fx: [give('rug')],
        },
        {
          label: 'Empty the fleece basket', once: true, time: 10,
          text: 'Washed fleece, carded into soft grey rolls, and a spool of black for the edges.',
          fx: [give('wool', 3), give('thread')],
        },
        {
          label: 'Pass the shuttle once', once: true, time: 10,
          text: 'The shed opens, the shuttle slides across, the beater comes down with a soft thump. One row of red. It lies beside hers and you cannot tell them apart.',
          fx: [st('mind', 5), tense(-3)],
        },
        {
          label: 'Look in the dye cupboard', once: true, time: 15,
          text: 'Jars of bark and onion skin and walnut husk, and the odds and ends a house keeps in the cupboard nobody sorts.',
          fx: [loot('junk')],
        },
        { label: 'Back to the lane', goto: 'village.lane' },
      ],
    },
    {
      id: 'village.house_bread',
      title: 'The house with flour on the step',
      text: 'A kitchen, the table laid for six, soup dried to varnish in the bowls. On the board sits a loaf with the knife still in it. The loaf is hard as river stone, and as cold.',
      choices: [
        {
          label: 'Search the kitchen', once: true, time: 25,
          text: 'Everything hangs on its own nail, and the nails have dark outlines round them from years of the same pan. You take the pans and leave the outlines.',
          fx: [loot('kitchen')],
        },
        {
          label: 'Pull the knife out of the loaf', once: true,
          text: 'It will not come. Not stuck: held. The bread has closed on the blade as a tree closes over a nail. You let go of the handle rather quickly.',
          fx: [tense(3), give('stone')],
        },
        {
          label: 'Count the places', once: true,
          text: 'Six bowls. Five chairs shoved back any way, one on its side. The sixth chair is tucked in neatly, its bowl clean, its spoon unused.',
          fx: [note('village_sixth_chair')],
        },
        {
          label: 'Take down the small painting', once: true,
          text: 'An oil no bigger than a book, above the bench: this valley in high summer, painted from the ridge. You do not look closely yet. You wrap it in a towel.',
          fx: [give('painting')],
        },
        { label: 'Back to the lane', goto: 'village.lane' },
      ],
    },
    {
      id: 'village.house_clocks',
      title: 'The clockmender\'s house',
      text: 'Clocks on every wall, shelf and windowsill, forty at least: cuckoo, shelf, station, a tall one in a coffin of oak. Not one is ticking. Every face shows the same minute, to the hand.',
      choices: [
        {
          label: 'Wind one and set it going', once: true, risk: 'uncertain', time: 10,
          outcomes: [
            {
              w: 3,
              text: 'It ticks. The sound is enormous in that room. You let it run a minute for the company, then stop the pendulum with one finger, as if closing an eye.',
              fx: [st('mind', 2), note('village_clocks')],
            },
            {
              w: 1,
              text: 'It ticks nine times. Then every pendulum in the room swings once, together, left to right, and hangs still. So does the one under your hand.',
              fx: [st('mind', -5), tense(9), note('village_clocks')],
            },
          ],
        },
        {
          label: 'Take a shelf clock', once: true,
          text: 'You choose a plain one with an honest face. In the dust of the shelf it leaves a clean rectangle among thirty-nine others.',
          fx: [give('clock')],
        },
        {
          label: 'Go through the workbench', once: true, time: 20,
          text: 'A magnifying glass, a tray of brass wheels sorted by size, tools so small they look like a set made for a child. A few are a size your hands can use.',
          fx: [loot('tools'), give('gear', 2)],
        },
        {
          label: 'Search the back shed', once: true, time: 20,
          text: 'Carcasses of clocks nobody paid for, stacked like firewood, and the general leavings of a man who never threw away a screw.',
          fx: [loot('junk'), give('spring')],
        },
        { label: 'Back to the lane', goto: 'village.lane' },
      ],
    },

    // ------------------------------------------------------------- own house
    {
      id: 'village.own_gate',
      title: 'A gate',
      text: [
        { if: [flag('found_own_house')], t: 'The swept path, the bench, the plum tree. The door stands as you left it. Your feet still step over the loose flagstone without asking you.' },
        { t: 'You are through the gate before you have chosen to be. A swept path, a bench, one plum tree. Your feet stepped over a loose flagstone that you had not yet seen.' },
      ],
      choices: [
        {
          label: 'Find the key', if: [noflag('found_own_house')], time: 5,
          text: 'Your hand goes up under the edge of the roof, left of the beam above the door, and closes on cold iron. You did not look. The lock turns the wrong way, and you turned it the wrong way.',
          fx: [set('found_own_house'), note('village_own_house'), st('mind', -5)],
          goto: 'village.own_house',
        },
        { label: 'Go in', if: [flag('found_own_house')], goto: 'village.own_house' },
        {
          label: 'Sit on the bench by the door', once: true, time: 15,
          text: 'The bench has a dip in it at one end. You have sat down in the dip. Across the lane, a neighbour\'s gate; beyond the roofs, the trees. Nothing comes to you. Nothing at all.',
          fx: [st('mind', -2), st('rest', 3)],
        },
        { label: 'Back to the lane', goto: 'village.lane' },
      ],
    },
    {
      id: 'village.own_house',
      title: 'The house',
      text: 'One room and a stove. A table laid for one: plate, spoon, a cup turned down against the dust. An empty coat peg. It smells of nothing, the way your own house does.',
      choices: [
        {
          label: 'Look at the mirror by the door', once: true,
          text: 'A photograph is tucked into the frame. This doorstep. A person squinting into bright light. You look at it, and then at the glass, and then at it again.',
          fx: [give('your_photograph'), set('know_photo'), note('village_photo'), st('mind', -4)],
        },
        {
          label: 'Go to the windowsill', once: true,
          text: 'A bird in lime wood, one wing finished, the knife laid beside it, the shavings still pale. Your thumb finds where the next cut goes before you have thought of it.',
          fx: [give('wooden_bird'), st('mind', 2)],
        },
        {
          label: 'Look at the nail by the stove', once: true,
          text: 'Where a house key would hang there is a length of old iron, broken clean at both ends. Hung on its own nail, on a loop of red wool, like a thing that mattered.',
          fx: [give('key_frag_b')],
        },
        {
          label: 'Sit down at the table', once: true, time: 20,
          text: 'The chair is the right height. From it you can see the gate, the lane and the trees beyond. Whoever ate here ate facing that treeline, every evening, alone.',
          fx: [st('mind', -2), st('rest', 4), note('village_table_for_one')],
        },
        {
          label: 'Turn the cup the right way up', once: true,
          text: 'A ring of dust around it and none beneath. You set it upright on the saucer. It seems the least that anyone could do.',
          fx: [st('mind', 3)],
        },
        { label: 'Leave, and pull the door to', goto: 'village.own_gate' },
      ],
    },

    // ----------------------------------------------------------- later visits
    {
      id: 'village.smoke_house',
      title: 'The house with the open door',
      text: 'A door stands open that was shut before. Inside, the stove is cold iron, its ash grey and settled. When you step back out to look, the chimney is clean against the sky.',
      choices: [
        {
          label: 'Put your hand on the stove', once: true,
          text: 'Cold through. But the kettle on the stove is full to the lid, and the water in it is clear, and there is no dust on it at all.',
          fx: [give('clean_water'), note('village_smoke'), tense(5)],
        },
        {
          label: 'Call out', once: true, risk: 'uncertain',
          outcomes: [
            { w: 3, text: '"Is anyone here?" The house takes the question and keeps it. A tap drips in the back, slowly. That is all.', fx: [tense(3), snd('drip')] },
            { w: 1, text: '"Is anyone here?" In the back room a chair shifts on boards. You look. There is a chair. It has been turned to face the wall.', fx: [st('mind', -5), tense(9), snd('creak')] },
          ],
        },
        {
          label: 'Search the room', once: true, time: 20,
          text: 'A poor house, and a tidy one. You go through it quickly, with the door open behind you and your back never quite to the stove.',
          fx: [loot('junk'), give('matches', 3)],
        },
        { label: 'Back to the square', goto: 'village.square' },
      ],
    },

    // ----------------------------------------------------------------- night
    {
      id: 'village.night_lane',
      title: 'The lane at night',
      text: 'Ahead, at the edge of what you can see, someone is walking away from you down the lane. Unhurried, a little left of the middle, as people walk who have known a road all their lives.',
      choices: [
        {
          label: 'Follow at a distance', risk: 'risky', time: 15,
          outcomes: [
            {
              w: 55, mods: [{ if: [not(hasTag('light'))], mul: 1.5 }],
              text: 'You keep to the roadside. They turn in at a gate without breaking step, and are gone. On the gatepost there is a chalk stroke, the dust of it still falling.',
              fx: [tense(6), note('village_walker')],
              goto: 'village.lane',
            },
            {
              w: 45,
              text: 'You gain on them. They stop. They do not turn round. They stand as one stands to let a slower friend catch up. You walk backwards all the way to the square.',
              fx: [st('mind', -8), tense(12), cue('figure'), note('village_walker')],
              goto: 'village.square',
            },
          ],
        },
        {
          label: 'Call out to them', risk: 'risky',
          outcomes: [
            {
              w: 50, mods: [{ if: [hasTag('salt')], mul: 1.4 }],
              text: '"Hello?" Your voice goes down the lane and is not answered. The walker\'s pace does not change. At the bend they are simply not there.',
              fx: [tense(6), note('village_walker')],
              goto: 'village.square',
            },
            {
              w: 50,
              text: '"Hello?" The walker stops. And from behind you, close, in your own voice exactly: "Hello?"',
              fx: [st('mind', -10), tense(15), snd('voice'), note('village_walker')],
              goto: 'village.square',
            },
          ],
        },
        {
          label: 'Stand still until they are gone', time: 10,
          text: 'You stand against a fence with your breath held small. The figure dwindles into the dark of the lane, and the dark closes after it like water.',
          fx: [tense(3)],
          goto: 'village.square',
        },
        { label: 'Go back to the square', goto: 'village.square' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'village_notice', tab: 'fact', title: 'The notice under glass', text: 'On the village board, a typed reminder to "householders of the nine" to keep their fires in. It was old. Nobody had thought it needed explaining.' },
  { id: 'village_left_at_once', tab: 'fact', title: 'Nobody packed', text: 'Tăcuta is not looted and nobody bought for a journey. The shop was ruled off as on any day, the till is full, the tables are laid. They all went at once, with nothing.' },
  { id: 'village_calendar', tab: 'question', title: 'One more cross', text: 'The tavern calendar is crossed off to a Thursday in October, then stops. Much later there is one more cross. Who came back to mark a single day?' },
  { id: 'village_register_name', tab: 'question', title: 'A name in the register', text: 'The register at the school marks everyone plecat, gone. One of the names is mine. I am sure of it and cannot say why. Mine is struck through again in another ink. Who corrected it?' },
  { id: 'village_own_house', tab: 'question', title: 'The key under the edge of the roof', text: 'My hand knew where the key was. My feet knew the loose stone. Whose house is this, that I can open it without thinking?' },
  { id: 'village_photo', tab: 'question', title: 'The face on the doorstep', text: 'A photograph in the mirror frame, taken on that doorstep. I would like to say it is someone who looks like me. Who took it? Who was I squinting at?' },
  { id: 'village_table_for_one', tab: 'question', title: 'A table laid for one', text: 'One plate, one spoon, one cup, and a chair that faces the trees. Did whoever lived here see something coming, or only watch for it?' },
  { id: 'village_initials', tab: 'question', title: 'Initials on the walnut bench', text: 'My thumb went to one pair of initials on the bench behind the church. One of the two letters I think I know. Whose is the other?' },
  { id: 'village_chalk', tab: 'question', title: 'Chalk on the gateposts', text: 'Someone has been through Tăcuta since my first visit, chalking a stroke on every gatepost. A count? One mark in the lane was rubbed out. Whose house is that?' },
  { id: 'village_smoke', tab: 'question', title: 'Smoke from a cold stove', text: 'I saw smoke over a roof in Tăcuta. The stove was cold when I reached it, the door open, a full kettle with no dust on the water. Who is keeping house there?' },
  { id: 'village_church_light', tab: 'question', title: 'Lights in the church', text: 'At night there was candlelight moving in the church. Inside it was dark, and the wicks were warm. The priest, or someone else who keeps the hours?' },
  { id: 'village_walker', tab: 'question', title: 'The walker in the lane', text: 'After dark someone walks the lane in Tăcuta as if going home. They do not turn round. I have decided I do not want them to.' },
  { id: 'village_listening', tab: 'question', title: 'An audience in the fog', text: 'When the school gramophone plays in fog, something stands outside and listens until the song is done. It comes for music. What else does it come for?' },
  { id: 'village_clocks', tab: 'question', title: 'Forty clocks, one minute', text: 'Every clock in the clockmender\'s house stopped at the same minute. Clocks do not run down together. What stops a pendulum?' },
  { id: 'village_sixth_chair', tab: 'question', title: 'The sixth chair', text: 'A table laid for six. Five chairs thrown back in a hurry, one tucked in, its bowl unused. Was somebody not at home that night, or did one of them sit still while the rest got up?' },
];
