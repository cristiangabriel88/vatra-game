import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  all, any, armed, at, bond, bondUp, cue, day, daylight, dmg, firstTalk, flag, give, has, hasTag, injured, lastTalk,
  later, learn, leg, loot, lowMind, noflag, not, note, npc as npcIs, npcTo, phase, remember, residents, roomFor, said,
  set, setv, shelf, since, sleepOn, snd, st, stamp, takeTag, talk, talks, tense, unset, up, wearTool, woke, worn, wx,
  keeps,
} from '../../engine/dsl';

export const npc: NpcDef = {
  id: 'costin',
  name: 'Costin Albu',
  short: 'Costin',
  role: 'Mechanic',
  desc: `A man in his late twenties, thin and quick, with engine oil worked into the creases of his knuckles for good. He stands near doors. He makes a joke first, then watches to see how it landed.`,
  traits: ['clever hands', 'light fingers', 'jokes when cornered'],
  likes: ['tobacco', 'meal', 'coffee', 'part', 'chocolate'],
  jobs: ['rest', 'mend', 'wood', 'water', 'watch', 'fish'],
  best: 'mend',
  keepsake: 'toy_horse',
  leaveIf: [
    bond('costin', '<=', -20),
    all(flag('costin_lorry_found'), noflag('costin_asked_stay'), bond('costin', '<', 30)),
  ],
  leaveText: `Costin is gone before light, and his blanket roll and tool roll with him. He has left his tin horse on the shelf, turned to face the door.`,

  keeper: {
    own: 'sawmill', pro: 'him',
    ask: `"Keep the foreman's stove going?" He grins. "I sleep next to it anyway. What's it worth to you?" He is mostly joking. "All right. Go on."`,
    agree: `"I'll keep it in. Feed it right and the tiles stay warm all night." He knocks twice on the stove, pleased with it.`,
    line: `The stove door is open a crack. A pile of offcuts from the mill is stacked beside it, and the tiles are warm. Costin has been keeping it.`,
  },

  greet: [
    // the first talk: how you met decides how he opens
    { if: [firstTalk('costin'), flag('costin_hit_you')], t: `He keeps looking at your hand. "Costin," he says. "Costin Albu. I don't hit people, as a rule." He wipes his palm on a rag and doesn't offer it. "And you are?"` },
    { if: [firstTalk('costin'), flag('costin_fed_first')], t: `"You're the one who left food on the step." He doesn't know what to do with that, so he wipes his hands on a rag for a long time. "Costin. Costin Albu. And you are?"` },
    { if: [firstTalk('costin'), flag('costin_woodshed'), at('cabin')], t: `He stays out on the doorstep with his cap in his hands. "Costin Albu, since we're doing this properly." He glances back at the trees. "And you are?"` },
    { if: [firstTalk('costin'), flag('costin_woodshed')], t: `"You're the one with the woodshed." He doesn't stop working. "Those logs are burnt, if you've come for them." He looks up. "Costin. Costin Albu. And you are?"` },
    { if: [firstTalk('costin')], t: `"Costin. Costin Albu." He wipes his hand on a rag and doesn't offer it; it is still black. "Fitter, when there was a mill to fit. And you are?"` },
    // a guest: the evening he came, and the morning after, when he wants an answer
    { if: [npcIs('costin', 'guest'), since('costin_guest', '>=', 1)], t: `Costin has his blanket rolled already, tied with string, and sits on it. "So," he says. "Do I stay, or do I go back up to my engine?"` },
    { if: [npcIs('costin', 'guest')], t: `He is going round the cabin touching things: the latch, the hinges, the window frame. "Your door drags," he says. "I'll see to it tomorrow, if I'm still here."` },
    { if: [since('costin_shut', '<', 2)], t: `He looks up when you come, then down again at his work. He hasn't forgiven you for pushing him about October, and he wants you to see it.` },
    { if: [injured()], t: `"Sit down before you fall down." He gets up and gives you his seat, and stays standing. He is worried about you.` },
    { if: [npcIs('costin', 'met'), lastTalk('costin', '>=', 5)], t: `"Thought you'd walked into the trees." He says it like a joke. He is glad you haven't.` },
    { if: [npcIs('costin', 'met'), at('sawmill'), wx('snow', 'blizzard')], t: `Snow has blown in at the open side of the shed. Costin has dragged his camp right up against the engine block and sits with his hands in his armpits.` },
    { if: [npcIs('costin', 'met'), at('sawmill'), wx('rain', 'downpour', 'storm')], t: `Rain drums on the shed roof. Costin has his parts under a tarpaulin and works at the edge of it, swearing quietly at a bolt.` },
    { if: [npcIs('costin', 'home'), at('cabin'), phase('dawn', 'morning')], t: `Costin is up already, by the window, with something in pieces on his knee. "Morning," he says, and doesn't look up.` },
    { if: [npcIs('costin', 'home'), at('cabin'), phase('evening', 'night')], t: `Costin moves his work off the bench so you can sit. "Long day?" he asks, and waits for the answer.` },
    { if: [bond('costin', '>=', 40)], t: `"There you are." He is pleased to see you and doesn't bother hiding it.` },
    { if: [bond('costin', '>=', 15)], t: `He nods at you and goes on working. That is friendly, for him.` },
    { t: `Costin looks up from his work. He watches your hands until you stop walking. He doesn't trust you yet.` },
  ],

  bye: [
    { label: 'Give him an answer about staying', if: [npcIs('costin', 'guest'), since('costin_guest', '>=', 1)], goto: 'costin.offer' },
    { label: 'Let him go', if: [at('cabin'), npcIs('costin', 'met'), not(npcIs('costin', 'guest'))],
      text: `He touches two fingers to his cap and goes off across the clearing, toward the sawmill road.` },
    { label: 'Leave him to his work' },
  ],

  topics: [
    // ---- layer 1: who he is, what he takes, what he mends; he asks your name
    { id: 'who', label: 'Ask who he is',
      text: [
        { if: [flag('costin_woodshed')], t: `"Fitter. Seven years at the sawmill: the engine, the belts, the big saw." He shrugs. "Now I mend things nobody needs and take things people do. Like your birch."` },
        { if: [npcIs('costin', 'home')], t: `"Fitter. Seven years at the sawmill: the engine, the belts, the big saw." He looks round the cabin. "Now I'm the man who mends your hinges. It's a step up for the hinges."` },
        { if: [at('sawmill')], t: `"Fitter. Seven years at this mill: the engine, the belts, the big saw." He taps the engine block. "Now I'm the man who knows most about a dead engine." Then, quickly: "Where are you sleeping? Somewhere with a roof?"` },
        { t: `"Fitter. Seven years at the sawmill: the engine, the belts, the big saw." He shrugs. "Now I'm the man who knows most about a dead engine." Then, quickly: "Where are you sleeping? Somewhere with a roof?"` },
      ],
      fx: [note('costin.person')] },
    { id: 'name', label: `Tell him you don't remember your name`,
      text: `"Lucky. Mine has debts attached." He grins. Then he sees you mean it, and the grin goes. "You really don't know it?" He thinks about that. "Don't go asking round for it. A name is how people find you."`,
      fx: [remember('costin', 'You told him you could not remember your name. He said you were lucky.')] },
    { id: 'taking', label: 'Ask what he wants with the engine parts',
      text: `"Somebody will want an engine again one day. A pump, a generator, a lorry." He grins. "When they do, I'll have one. In pieces. For a price."` },
    { id: 'repairs', label: 'Ask if he can fix things',
      text: `"Engines, locks, clocks. Anything with a spring in it." He holds up his black hands as proof. "Not for nothing, though. Tobacco, or something hot to eat. Bring me a blunt axe and a smoke, and we're friends for an hour."` },

    // ---- small talk: one topic, and it only comes back when there is something new to say
    { id: 'how', label: 'Ask how he is getting on', if: [talks('costin', '>=', 2)],
      text: [
        { if: [keeps('costin'), at('sawmill')], t: `"Warm, and nobody counting my tins." He grins and feeds the stove another offcut. "Never had a job before that paid in heat."` },
        { if: [injured()], t: `"Never mind me. Look at you." He gets up and gives you his seat, and won't sit down again until you've taken it.` },
        { if: [wx('snow', 'blizzard')], t: `"Snow's good," he says. "Nobody comes up the road in snow." He isn't joking. He likes it when nobody can come.` },
        { if: [wx('rain', 'downpour', 'storm')], t: `"Rain gets into everything. Magnetos hate it. So do I." He rubs his knuckles. The damp has got into them.` },
        { if: [npcIs('costin', 'home'), at('cabin'), not(hasTag('tinned')), not(hasTag('meal'))], t: `"There's not a tin left in this house. I counted." He hears himself say it and looks away. "Old habit. I count things."` },
        { if: [npcIs('costin', 'home'), at('cabin'), residents('>=', 3)], t: `"Full house." He nods at the others. "I keep counting heads at night, and they're always all there. I'm not used to that yet."` },
        { if: [flag('costin_lorry_found'), noflag('costin_asked_stay')], t: `"I keep thinking about those bootprints. Uphill." He turns a spanner over and over in his fingers. He is thinking about following them.` },
        { if: [flag('costin_lorry_found')], t: `"Better. I know where he went, more or less. That's more than most people up here know." He almost smiles. "It's something."` },
        { if: [flag('costin_forgiven'), npcIs('costin', 'home')], t: `"Sleeping." He sounds surprised. "Properly. Boots off. First time since October."` },
        { if: [bond('costin', '>=', 30)], t: `"Ate twice yesterday. I'm getting soft." He goes on filing. He is in a good mood and doesn't want a fuss made about it.` },
        { t: `"Can't complain. Nobody to complain to." He grins, and keeps his work between you and him. He is still watching your hands.` },
      ] },

    // ---- layer 2: his life, his brother, the Hush
    { id: 'cabin', label: 'Tell him you sleep at the cabin up the valley', if: [said('costin', 'who'), npcIs('costin', 'met')],
      text: [
        { if: [flag('costin_woodshed')], t: `"I know." He has the grace to look embarrassed. "I've seen your woodshed. Good dry birch at the back."` },
        { t: `"The forester's place? Dry wood, a good roof, a chimney that draws." He whistles. "You did all right." He means it kindly. He is also remembering where it is.` },
      ] },
    { id: 'woodshed', label: 'Ask why he was at your woodshed', if: [flag('costin_woodshed'), said('costin', 'who')],
      text: `"Because it was full and I was cold. There's no clever answer." He shrugs. "I'd have taken six logs and you'd never have counted. I'm good at it. I'm not proud of being good at it."`,
      fx: [remember('costin', 'You asked him straight why he steals.')] },
    { id: 'docked', label: 'Ask about the three days docked in the pay book', if: [flag('sawmill_saw_docked'), said('costin', 'who')],
      text: `He laughs, short. "Tools unaccounted for. They were my own spanners, and I took them home." The laugh goes. "Mostly my own. The foreman counted better than I thought."` },
    { id: 'horse', label: 'Ask about the tin horse', if: [bond('costin', '>=', 15)],
      text: `He winds it and sets it down. It walks four steps and falls over. "There were two. One on my bench, one on my brother's dashboard." He stands it up again. "Dănuț's had the better spring. He never let me forget it."`,
      fx: [note('costin.horse')] },
    { id: 'danut', label: 'Ask about his brother', if: [said('costin', 'horse'), bond('costin', '>=', 20)],
      text: `"Dănuț drove timber for the mill. He took an empty trailer up the logging road that day, and he never came down." He rubs the back of his neck. "A lorry doesn't walk into the woods."`,
      fx: [set('costin_lorry_asked'), note('costin.lorry')] },
    { id: 'yard', label: 'Walk the upper yard with him', once: true, time: 40,
      if: [flag('costin_lorry_asked'), at('sawmill'), daylight(), any(all(npcIs('costin', 'met'), not(npcIs('costin', 'guest'))), npcIs('costin', 'companion'))],
      text: `Past the log stacks he crouches by two deep tyre ruts coming down off the logging road. "Loaded," he says. "He went up empty, loaded, turned, and came back as far as..." The ruts stop in the open mud.`,
      fx: [set('costin_lorry_tracks'), note('costin.ruts'), bondUp('costin', 4), tense(4)] },
    { id: 'road', label: 'Agree to go up the logging road with him', was: 'Agree to go up the logging road at first light', once: true,
      if: [flag('costin_lorry_tracks'), bond('costin', '>=', 30)],
      text: [
        { if: [npcIs('costin', 'home')], t: `"You don't have to." He's already checking his lamp. "I've been up to the first bend four times and turned back. It's easier to keep looking than to find." Then: "Next time you go to the mill, I'm coming."` },
        { t: `"You don't have to." He's already checking his lamp. "I've been up to the first bend four times and turned back. It's easier to keep looking than to find." Then: "Next time you come up to the mill, I'll walk up with you."` },
      ],
      fx: [set('costin_lorry_set'), later('costin.lorry', 1), bondUp('costin', 5), remember('costin', 'You said you would go up the logging road with him.')] },
    { id: 'after_lorry', label: 'Ask if he is all right, after the lorry', once: true, if: [flag('costin_lorry_found')],
      text: [
        { if: [flag('costin_asked_stay')], t: `"He walked uphill. Everybody else went down into the trees, and my idiot brother went up." He nearly laughs. "So he was going somewhere. That's different from being taken. I can work with that."` },
        { t: `"He walked uphill. Everybody else went down into the trees, and my idiot brother went up." He isn't laughing. "So he was going somewhere. I keep thinking I should go and see where."` },
      ],
      fx: [bondUp('costin', 3)] },
    { id: 'hush', label: 'Ask what he thinks the Hush was', if: [flag('know_hush'), said('costin', 'who')],
      text: `"A pressure wave. Something up the valley let go. I stood by a compressor once when the tank split, and I was deaf for an hour." He frowns. "It doesn't explain the walking. I know."`,
      fx: [set('costin_version'), note('costin.hush_view')] },
    { id: 'radu', label: 'Tell him the signalman calls it a timetable', if: [flag('radu_version'), flag('costin_version')],
      text: `"Radu? Cracked right through. Lovely wiring, though. Have you seen his relay box?" He shakes his head. "Trains need drivers. Tell me who's driving this one and I'll believe in it."` },

    // ---- services: repairs for a price, the radio, cards
    { id: 'fix_axe', label: 'Ask him to see to your axe', repeat: true, time: 40,
      if: [said('costin', 'repairs'), worn('chop')], needs: [hasTag('tobacco')], hint: 'He works for a smoke.',
      text: `He rehangs the head with a wedge cut from a scrap of oak, then draws the edge along a file, smoking your tobacco the whole time. "You've been hitting stones. Stop hitting stones."`,
      again: `He does the axe again, smoking. "Stones," he says, and nothing else.`,
      fx: [takeTag('tobacco', 1), wearTool('chop', -60), bondUp('costin', 1)] },
    { id: 'fix_knife', label: 'Ask him to see to your knife', repeat: true, time: 30,
      if: [said('costin', 'repairs'), worn('blade')], needs: [hasTag('meal')], hint: 'He works for something hot to eat.',
      text: `He eats first, fast, with one arm round the food. Then the knife: the edge stoned, the burr stropped off on his boot, a drop of oil on the steel. He tests it on a hair from his wrist.`,
      again: `He eats, then does the knife. "Don't cut wire with it," he says, with his mouth full.`,
      fx: [takeTag('meal', 1), wearTool('blade', -60), bondUp('costin', 1)] },
    { id: 'fix_saw', label: 'Ask him to see to your saw', repeat: true, time: 40,
      if: [said('costin', 'repairs'), worn('saw')], needs: [hasTag('tobacco')], hint: 'He works for a smoke.',
      text: `He sets every tooth with a nail and a tap, left, right, left, sighting down the blade. "There. Now it'll cut straight even if you can't."`,
      again: `Left, right, left, a tap for every tooth. "Straight," he says. "Mostly."`,
      fx: [takeTag('tobacco', 1), wearTool('saw', -60), bondUp('costin', 1)] },
    { id: 'radio_seized', label: 'Show him the seized radio', once: true, time: 30,
      if: [said('costin', 'repairs'), has('windup_radio_seized')],
      text: `He has the back off in a minute. "Mainspring's sheared, and the governor's gummed solid. See?" He shows you. "A new spring and some oil. Pliers, a screwdriver and a bench. Then the crank will turn."`,
      fx: [note('costin.radio'), bondUp('costin', 2)] },
    { id: 'radio_tune', label: 'Ask him to look over your radio', once: true, time: 40,
      if: [said('costin', 'repairs'), any(has('windup_radio'), all(at('cabin'), shelf('windup_radio'))), noflag('costin_radio_tuned')],
      needs: [hasTag('part')], hint: 'He wants a spare spring or some small gears for it.',
      text: [
        { if: [said('costin', 'radio_seized')], t: `"You got it turning. Told you." He cleans the contacts, fits your spring in the tuning gear and bends the aerial lead straight. "There. It catches twice as much now. Whatever's out there talking, you'll hear it twice as often."` },
        { t: `He opens the back, cleans the contacts, fits your spring in the tuning gear and bends the aerial lead straight. "There. It catches twice as much now. Whatever's out there talking, you'll hear it twice as often."` },
      ],
      fx: [takeTag('part', 1), set('costin_radio_tuned'), note('costin.radio_tuned'), bondUp('costin', 2)] },
    { id: 'cards', label: 'Deal a hand of cards', daily: true, time: 40,
      if: [said('costin', 'who'), bond('costin', '>=', 10)],
      needs: [any(has('playing_cards'), all(at('cabin'), shelf('playing_cards')))], hint: 'You would need a deck of cards.',
      text: [
        { if: [lowMind()], t: `He deals slowly and calls every card like a football match, until you're laughing in spite of yourself. He lets you win a hand. You both know he did.` },
        { t: `Septică, for matchsticks. He cheats so openly that catching him becomes a second game. By the end you owe him forty matchsticks, and he owes you an explanation of the seven of hearts.` },
      ],
      fx: [st('mind', 5), tense(-4), bondUp('costin', 1)] },

    // ---- what he teaches
    { id: 'lamp', label: 'Ask how his lantern stays lit in wind', once: true, time: 40,
      if: [said('costin', 'repairs'), bond('costin', '>=', 10)],
      text: `"Tin, glass, and a cap with holes a draught can't find. Air comes in low and goes out high." He scratches it for you on a scrap of board with a nail. "It's only a chimney you can carry."`,
      fx: [learn('storm_lamp_make'), bondUp('costin', 2)] },
    { id: 'vise', label: 'Ask what he would add to the bench', once: true, time: 40,
      if: [said('costin', 'repairs'), bond('costin', '>=', 20)],
      text: `"A vice. You can't do anything with one hand holding." He draws it in charcoal: jaws, screw, pin. "Scrap iron for the jaws, a bar for the screw, a wrench to set it. Then you've got a third hand that never gets tired."`,
      fx: [learn('bench_vise'), bondUp('costin', 2)] },
    { id: 'wire', label: 'Ask about the wire he has strung', once: true, time: 30,
      if: [said('costin', 'repairs'), bond('costin', '>=', 30)],
      text: `"Ankle height, tins on the ends, pebbles in the tins. Anything that walks into it rings." He twangs it. "Doesn't stop anything. But I'd rather be woken than surprised. Old habit."`,
      fx: [learn('bell_wire_make'), bondUp('costin', 2)] },

    // ---- living together
    { id: 'tools_done', label: 'Ask about the tools laid out on the table', was: 'Find your tools already done', once: true,
      if: [npcIs('costin', 'home'), at('cabin'), bond('costin', '>=', 40)],
      text: `Your tools lie in a row on the table, edges bright, handles rubbed with fat. "They were annoying me," he says, without looking up. "That's not a favour." It is a favour, and he is pleased you noticed.`,
      fx: [wearTool('chop', -60), wearTool('blade', -60), wearTool('saw', -60), bondUp('costin', 2), st('mind', 3)] },
    { id: 'door', label: 'Ask who rehung the door', was: 'Find the door rehung', once: true,
      if: [flag('costin_forgiven'), npcIs('costin', 'home'), at('cabin')],
      text: [
        { if: [up('door_bar')], t: `The door closes with one finger now: new leather on the hinges, the frame planed, the bar running in a greased slot. "No idea," Costin says, and whistles at the ceiling. He did it, and he wants you to know.` },
        { t: `The door closes with one finger now: new leather on the hinges, the frame planed where it stuck. "No idea," Costin says, and whistles at the ceiling. He did it, and he wants you to know.` },
      ],
      fx: [dmg('door', 20), bondUp('costin', 3), st('mind', 3)] },

    // ---- layer 3: what he was doing before October (trust, or the clipping)
    { id: 'station', label: 'Ask if he knows Station Ecou', if: [flag('know_station'), noflag('costin_secret'), said('costin', 'who')],
      text: `"Never heard of it." He says it too fast and goes back to his work. He is lying, and he knows you can tell.` },
    { id: 'before', label: 'Ask what he was doing before October', goto: 'costin.before',
      if: [said('costin', 'danut'), noflag('costin_secret'), since('costin_shut', '>=', 2)] },
    { id: 'fence', label: 'Ask what he saw behind the fence', if: [flag('costin_secret'), not(said('costin', 'saw'))],
      text: `"Masts. A ring of them, guyed down, and not one pointing at the sky. All tilted in at a hole with a tin roof over it." He wipes his palms on his knees. "The generators ran on my diesel."`,
      fx: [note('costin.masts')] },
    { id: 'masts', label: 'Ask what the masts were for', if: [any(said('costin', 'saw'), said('costin', 'fence'))],
      text: `"Microphones, I think. Grey heads on poles, all turned in toward that hole." He wipes his hands slowly on a rag. "They weren't sending anything. They were listening for something."` },

    // ---- moving in: the offer leads to "What's the catch?", then a night to see, or for good
    { id: 'offer', label: 'Offer him a place at the cabin', goto: 'costin.catch',
      if: [npcIs('costin', 'met'), not(npcIs('costin', 'guest')), talks('costin', '>=', 2), said('costin', 'who'), bond('costin', '>=', 15)] },
    { id: 'offer_early', label: 'Offer him a place at the cabin',
      if: [npcIs('costin', 'met'), not(npcIs('costin', 'guest')), talks('costin', '>=', 2), said('costin', 'who'), bond('costin', '<', 15)],
      text: `"Very decent." He doesn't move. "People who offer me things usually want something heavy carried somewhere I shouldn't be." He shrugs. "Ask me again when I know you."` },
  ],

  scenes: [
    // ---- the first meeting at the sawmill (opened from the saw shed)
    {
      id: 'costin.meet', kind: 'sawmill',
      onEnter: [npcTo('costin', 'meet')],
      text: `"Whatever it is," he says, "I found it first." Behind him, parts from the engine lie in rows on a sack. He doesn't step away from them.`,
      choices: [
        { label: 'Offer to split what is here', goto: 'costin.meet_split' },
        { label: 'Ask what he is taking', goto: 'costin.meet_taking' },
        { label: 'Tell him to put the wrench down', risk: 'uncertain',
          outcomes: [
            { w: 3, mods: [{ if: [armed(2)], mul: 2 }],
              text: `He looks at what you are carrying. Then he puts the wrench down on the engine block, slowly, and keeps his hand near it. "There. Nobody has to be brave."`,
              fx: [bondUp('costin', -2), remember('costin', 'You told him to put his wrench down, the day you met.'), talk('costin')] },
            { w: 1,
              text: `He swings it, short and fast, at your hand. It cracks across your knuckles. He drops it at once. "Sorry. Sorry. I don't... that's not me." He is shaking worse than you are.`,
              fx: [st('health', -4), tense(5), set('costin_hit_you'), remember('costin', 'He hit your hand with his wrench the day you met, and was sorry.'), talk('costin')] },
          ] },
        { label: 'Back away',
          text: `You step back toward the door. He doesn't follow. "Third board from the door is rotten," he calls after you. "Mind it." Then he bends over the engine again.`,
          fx: [remember('costin', 'You backed away from him and his wrench, the day you met.')] },
      ],
    },
    {
      id: 'costin.meet_split', kind: 'sawmill',
      text: `"Split." He almost laughs. "I've had three days on this engine. The good parts are on that sack." He looks you over. "Tell you what. You can have the belts. I'll have anything with a thread on it."`,
      choices: [
        { label: 'Take the belts',
          text: `"Good." The wrench goes into his back pocket. "Most people argue, and then I have to be clever, and I'm tired." He slides a matchbox across the sack to you. "Screws. Your half of the threads."`,
          fx: [give('screws'), bondUp('costin', 3), remember('costin', 'You offered to split the engine with him and took the worse half.'), talk('costin')] },
        { label: 'Ask for half of everything on the sack',
          text: `He looks at you for a long moment. Then he grins. "Half of three days' work. You've got some nerve." He doesn't give you anything. He does put the wrench down.`,
          fx: [bondUp('costin', 1), remember('costin', 'You asked him for half of everything, and he liked your nerve.'), talk('costin')] },
      ],
    },
    {
      id: 'costin.meet_taking', kind: 'sawmill',
      text: `"Magneto. Carburettor. Governor springs. Anything that still works and fits in a sack." He wipes the wrench on his trousers. "And you? Don't say 'nothing'. Everyone up here is taking something."`,
      choices: [
        { label: 'Tell him: food, fuel, anything that keeps you alive',
          text: `"Honest." He nods slowly and puts the wrench in his back pocket. "That's rarer than a good magneto." He moves along the sack to make room for you by the engine.`,
          fx: [bondUp('costin', 3), remember('costin', 'You told him straight what you were taking, the day you met.'), talk('costin')] },
        { label: 'Tell him that is your business',
          text: `"Fair." He grins, but he keeps hold of the wrench. "Then we're both minding our own business. I like that. It's quiet."`,
          fx: [remember('costin', 'You told him your business was your own, the day you met.'), talk('costin')] },
      ],
    },
    // ---- the woodshed night: food put out for the thief. A gift, not something he takes, so it is its own step
    {
      id: 'costin.step',
      text: `You open the door a crack with the food in your hand. Out at the woodshed the sack has gone quiet. He has seen you, and he doesn't move.`,
      choices: [
        { label: 'Set the food on the step and shut the door', time: 5,
          text: `A long quiet. Then small sounds on the step: someone eating, fast. Later the step is bare, and someone has oiled your door latch. It lifts at a touch.`,
          fx: [npcTo('costin', 'meet'), takeTag('meal', 1), bondUp('costin', 8), set('costin_fed_first'), dmg('door', 5), note('costin.thief'),
            remember('costin', 'You left food on the step for a thief.'), sleepOn()] },
        { label: 'Think better of it and shut the door',
          text: `You shut the door with the food still in your hand. After a while the woodshed door bangs softly, and steps go away across the clearing.`,
          fx: [npcTo('costin', 'meet'), note('costin.thief'), sleepOn()] },
      ],
    },

    // ---- moving in
    {
      id: 'costin.catch',
      text: `"What's the catch?" He puts down what he is holding and waits. He has been offered things before, and they always had a catch.`,
      choices: [
        { id: 'catch_work', label: 'Tell him: wood, water, and turns at the watch',
          text: `"That's it?" He waits for the rest of it. "That's just a house." He laughs once, as if someone has played a trick on him.`,
          goto: 'costin.offer' },
        { id: 'catch_none', label: 'Tell him there is no catch',
          text: `"There's always a catch." He looks at you for a long time. "Fine. I'll find it myself."`,
          goto: 'costin.offer' },
      ],
    },
    {
      id: 'costin.offer',
      text: [
        { if: [npcIs('costin', 'guest'), since('costin_guest', '>=', 1)], t: `"Well?" He sits on his rolled blanket, ready either way. "Do I live here, or do I go back up to my engine?"` },
        { t: `"So what are we saying?" He has half rolled his blanket already, in case you change your mind.` },
      ],
      choices: [
        { id: 'stay_night', label: 'Ask him to stay tonight, and see',
          text: [
            { if: [not(roomFor())], t: `"There's no bed for me, is there? I've seen the size of the place." He shrugs. "Floor by the fire, then. One night. If I snore, throw a boot at me."` },
            { t: `"One night. To see." He ties his blanket roll with string. "If I snore, throw a boot at me."` },
          ],
          fx: [npcTo('costin', 'guest'), stamp('costin_guest'), bondUp('costin', 2), remember('costin', 'You had him stay a night at the cabin, to see.')] },
        { id: 'live', label: 'Ask him to come and live at the cabin', needs: [roomFor()], hint: 'There is no bed for him. You would need to build another.',
          text: `He ties the blanket roll so fast it's nearly a trick, in case you change your mind. "Right. Right." He picks up his tool roll. "I bring my own spanners. I don't share spanners."`,
          fx: [npcTo('costin', 'join'), later('costin.theft', 5), bondUp('costin', 5), st('mind', 4), remember('costin', 'You asked him to come and live at the cabin.')] },
        { id: 'not_now', label: 'Tell him not yet', goto: 'end',
          text: [
            { if: [npcIs('costin', 'guest')], t: `"Fair." He shoulders his blanket roll. "Back to my engine, then. It doesn't snore either." He is disappointed, and he doesn't want you to see it.` },
            { t: `"Fair." He goes back to his work. He is relieved, and a little disappointed.` },
          ],
          // a guest who is told "not yet" goes back to the sawmill today
          fx: [setv('stay:costin', 0), setv('guest:costin', 0)] },
      ],
    },

    // ---- the secret: a dodge first; trust (55) or the clipping (30) opens it
    {
      id: 'costin.before',
      text: `"Fitting. You've seen the mill." He picks up a spanner he doesn't need. "Bit of this, bit of that. Odd jobs." He won't look at you. He isn't telling you everything.`,
      choices: [
        { id: 'press_ok', label: 'Press him', if: [bond('costin', '>=', 55)],
          text: `He puts the spanner down. For a while he says nothing at all. Then he sits.`,
          goto: 'costin.ecou' },
        { id: 'press_clip', label: 'Show him the newspaper clipping', if: [has('clipping'), bond('costin', '>=', 30)],
          text: `He takes the clipping and looks at it for a long time. Then he puts one black finger on the photograph. "That's Dănuț's lorry behind the rig." He sits down.`,
          goto: 'costin.ecou' },
        { id: 'press_clip_low', label: 'Show him the newspaper clipping', if: [has('clipping'), bond('costin', '<', 30)],
          text: `He looks at the photograph for a long time. "Lot of lorries in this valley." He gives it back. He knows something about it, and he isn't ready to tell you.` },
        { id: 'press_fail', label: 'Press him', if: [bond('costin', '<', 55)], goto: 'end',
          text: `"I said odd jobs." He puts the spanner down hard. "Leave it." He turns his back on you and gets on with his work.`,
          fx: [bondUp('costin', -4), stamp('costin_shut')] },
        { id: 'let_go', label: 'Let it go',
          text: `You let it go. After a while he starts talking about carburettors, and you let him.` },
      ],
    },
    {
      id: 'costin.ecou',
      text: [
        { if: [has('clipping'), bond('costin', '<', 55)], t: `"He hauled their pipe up. I hauled their diesel. Cash, no paperwork." He hands the clipping back. "The week before, I took four drums up past the old quarry to a fence. Soldiers who weren't soldiers. Station Ecou, on the gate."` },
        { t: `He takes a long time over it. "Deliveries. Diesel, cash, no paperwork. The week before, I took four drums up past the old quarry to a fence. Soldiers who weren't soldiers. Station Ecou, on the gate."` },
      ],
      onEnter: [set('costin_secret'), set('know_station'), note('station_ecou')],
      choices: [
        { id: 'saw', label: '"What did you see?"',
          text: `"Masts. A ring of them, guyed down, and not one pointing at the sky. All tilted in at a hole with a tin roof over it." He wipes his palms on his knees. "The generators ran on my diesel."`,
          fx: [note('costin.masts'), tense(5), bondUp('costin', 4), remember('costin', 'He told you about the masts at Station Ecou.')] },
        { id: 'not_on_you', label: '"That is not on you."',
          text: `"I know it isn't. I carried drums." He rubs at the oil in his knuckles. "But if a machine did this, it broke like a machine. And things that break like machines, I can fix."`,
          fx: [bondUp('costin', 6), st('mind', 3), remember('costin', 'You told him the fuel was not his fault.')] },
      ],
    },
  ],
};

export const encounters: Encounter[] = [
  // ---- the other way to meet him: at night, at your woodshed
  {
    id: 'costin.woodshed', trig: 'night', cat: 'human', beats: ['suspense', 'curiosity'], w: 8, once: true, visit: 'yard',
    when: [day('>=', 10), npcIs('costin', 'unknown'), hasTag('log', 3)],
    onEnter: [snd('creak'), set('costin_woodshed')],
    text: [
      { if: [woke()], t: `A small sound wakes you: one log set down carefully on another, out at the woodshed. From the window you can just make out a thin man filling a sack. He takes only birch. The pale bark shows in the dark.` },
      { t: `You are sitting up when you hear it: one log set down on another, out at the woodshed. From the window you can just make out a thin man filling a sack. He takes only birch. The pale bark shows in the dark.` },
    ],
    choices: [
      { label: 'Open the door and speak to him', goto: 'costin.woodshed_door' },
      { label: 'Watch him and let him go',
        text: `He takes an armful of birch, no more, and shuts the woodshed behind him. At the edge of the trees he turns toward your window and touches two fingers to his cap. Then he is gone.`,
        fx: [npcTo('costin', 'meet'), takeTag('log', 3), tense(2), note('costin.thief'), remember('costin', 'You watched him take wood from your woodshed and said nothing.'), sleepOn()] },
      { label: 'Put food out on the step', needs: [hasTag('meal')], hint: 'You have nothing cooked to put out.', goto: 'costin.step' },
      { label: 'Bang on the window',
        text: `You bang on the glass with the flat of your hand. He drops both logs and runs for the trees without looking back.`,
        fx: [npcTo('costin', 'meet'), bondUp('costin', -4), tense(3), note('costin.thief'), remember('costin', 'You banged on the window and ran him off your woodpile.')] },
    ],
    sub: [
      {
        id: 'costin.woodshed_door',
        text: `You open the door. He freezes with a log in each hand. "Right," he says. "This looks bad. It is bad." He puts the logs back, one at a time, where they came from.`,
        choices: [
          { label: 'Ask him who he is',
            text: `He comes as far as the doorstep and no further. "From the sawmill," he says. "I'm usually better at this."`,
            fx: [npcTo('costin', 'meet'), remember('costin', 'You caught him at your woodshed and asked who he was instead of shouting.'), talk('costin')] },
          { label: 'Tell him to take what he came for',
            text: `He looks at you as if you've said something in another language. Then he picks up an armful of birch and touches his cap. "I owe you," he says, and goes.`,
            fx: [npcTo('costin', 'meet'), takeTag('log', 3), bondUp('costin', 5), note('costin.thief'), remember('costin', 'You caught him at your woodshed and let him take the wood.'), sleepOn()] },
          { label: 'Tell him to get off your land',
            text: `"Going." He backs away with his empty hands up, then turns and walks quickly toward the trees. He doesn't run. He wants you to see that he doesn't run.`,
            fx: [npcTo('costin', 'meet'), bondUp('costin', -3), note('costin.thief'), remember('costin', 'You caught him at your woodshed and ran him off.')] },
        ],
      },
    ],
  },

  // ---- the theft: once, 5 to 8 days after he moves in, if he still doesn't trust the place (bond under 30)
  {
    id: 'costin.theft', trig: 'dawn', cat: 'human', beats: ['unease'], w: 0, once: true, expire: 3,
    when: [npcIs('costin', 'home'), bond('costin', '<', 30), hasTag('tinned'), noflag('costin_stole')],
    onEnter: [set('costin_stole')],
    text: [
      { if: [woke()], t: `You wake and lie still. From the bed you can see the row of tins on the shelf, and the gap in it. You counted them last night. Costin is at the table with his back to you, filing something that doesn't need filing.` },
      { t: `There is a gap in the row of tins on the shelf. You counted them last night. Costin is at the table with his back to you, filing something that doesn't need filing.` },
    ],
    choices: [
      { label: 'Ask him about the tin',
        text: [{ if: [woke()], t: `You get up and ask him where the tin went.` }, { t: `You ask him where the tin went.` }],
        goto: 'costin.theft_confront' },
      { label: 'Say nothing',
        text: [
          { if: [woke()], t: `You get up and say nothing. He says nothing. He goes for water without being asked, and doesn't once meet your eye.` },
          { t: `You say nothing. He says nothing. He goes for water without being asked, and doesn't once meet your eye.` },
        ],
        fx: [takeTag('tinned', 1), set('costin_theft_ignored'), bondUp('costin', -3), st('mind', -2), later('costin.owns_up', 2)] },
    ],
    sub: [
      {
        id: 'costin.theft_confront',
        text: `"Under my bedroll." No joke this time. "I wasn't even hungry. I just can't sleep unless there's something put by that nobody knows about." He rubs his face. "It's a stupid way to be. I know."`,
        choices: [
          { label: 'Tell him to put it back, and that is the end of it',
            text: `He puts it back with the label facing out, like the others. "You're not going to shout?" He seems almost let down. "All right. All right." He counts the row aloud for you, twice.`,
            fx: [set('costin_forgiven'), bondUp('costin', 12), st('mind', 3), remember('costin', 'He stole a tin from your shelf, and you let it end there.')] },
          { label: 'Tell him to keep it under his bedroll',
            text: `He stares at you. You tell him: one tin, his, put by, and everyone knows about it. His ears go red. "That's not how it works," he says. But he puts it back under the bedroll.`,
            fx: [takeTag('tinned', 1), set('costin_forgiven'), bondUp('costin', 15), st('mind', 4), remember('costin', 'You let him keep one tin of his own.')] },
          { label: 'Tell him to go',
            text: `"Fair." He packs in two minutes; he has had practice. He puts the tin on the table, unopened. His canvas tool roll is still under the bench. He doesn't go back for it.`,
            fx: [npcTo('costin', 'leave'), set('costin_thrown_out'), st('mind', -4), later('costin.tools', 2), remember('costin', 'You threw him out over a tin.')] },
        ],
      },
    ],
  },
  // you said nothing: two days on, he says it himself
  {
    id: 'costin.owns_up', trig: 'cabin', cat: 'human', beats: ['relief', 'unease'], w: 0, once: true,
    when: [npcIs('costin', 'home'), flag('costin_theft_ignored'), noflag('costin_forgiven')],
    onEnter: [give('tin_can')],
    text: `Costin puts an empty tin on the table in front of you, rinsed clean. "I ate it the same night, while you were asleep." He doesn't sit down. "You saw, and you said nothing. That's worse. Say something."`,
    choices: [
      { label: 'Tell him it is done with',
        text: `He lets out a breath. "Right. Done with." He picks up the empty tin, doesn't know what to do with it, and puts it down again. "I'll get the water," he says, and goes to do it.`,
        fx: [set('costin_forgiven'), bondUp('costin', 10), st('mind', 2), remember('costin', 'He owned up to the tin, and you told him it was done with.')] },
      { label: 'Tell him to go',
        text: `"Fair." He packs in two minutes; he has had practice. His canvas tool roll stays under the bench. He doesn't go back for it.`,
        fx: [npcTo('costin', 'leave'), set('costin_thrown_out'), st('mind', -4), later('costin.tools', 2), remember('costin', 'He owned up to the tin, and you threw him out.')] },
    ],
  },
  // thrown out, he comes back one night for the tools he left
  {
    id: 'costin.tools', trig: 'night', cat: 'human', beats: ['suspense', 'relief'], w: 0, once: true, expire: 8, visit: 'door',
    when: [npcIs('costin', 'gone'), flag('costin_thrown_out')],
    onEnter: [cue('knock')],
    door: `In the dark you can just make out Costin, well back from the step, his empty hands held away from his sides.`,
    text: [
      { if: [woke()], t: `Two knocks at the door wake you. Only two. Then a voice, low: "It's me. I'm not saying a name out here." Costin. "I've come for my tools."` },
      { t: `Two knocks at the door. Only two. Then a voice, low: "It's me. I'm not saying a name out here." Costin. "I've come for my tools."` },
    ],
    choices: [
      { label: 'Open the door and give him his tool roll',
        text: `He stands well back from the step. He takes the roll and checks it by feel, without unrolling it. "Your latch sticks. Lift it as you turn." He nods once and goes off into the dark.`,
        fx: [bondUp('costin', 4), remember('costin', 'You opened the door at night and gave him his tools.'), sleepOn()] },
      { label: 'Ask him in', goto: 'costin.tools_in' },
      { label: 'Leave the door shut',
        text: `He waits. Then, to the door: "Keep them, then. They're good tools." His steps go off across the clearing. In the morning his roll is still under the bench: pliers and a file, both oiled.`,
        fx: [give('pliers'), give('file'), bondUp('costin', -10), remember('costin', 'You kept the door shut the night he came for his tools.'), sleepOn()] },
    ],
    sub: [
      {
        id: 'costin.tools_in',
        text: `He doesn't move off the step. "If I come in, I'll want to stay." He looks past you at the room. "So don't ask unless you mean it."`,
        choices: [
          { label: 'Tell him he can live here again', needs: [roomFor()], hint: 'There is no bed for him now.',
            text: `He comes in sideways, as if you might change your mind. He takes his tool roll from under the bench, looks at it, and puts it back. Then he sits down against the wall and says nothing for a long time.`,
            fx: [npcTo('costin', 'join'), unset('costin_thrown_out'), set('costin_forgiven'), bondUp('costin', 10), st('mind', 4), remember('costin', 'You let him come back, the night he came for his tools.')] },
          { label: 'Give him the roll and let him go',
            text: `"Thought so." He takes the roll, and he isn't angry. "Your latch sticks. Lift it as you turn." Then he is gone across the clearing.`,
            fx: [bondUp('costin', 2), remember('costin', 'You gave him his tools at the door and let him go.'), sleepOn()] },
        ],
      },
    ],
  },

  // ---- his goal: Dănuț's lorry, on the way to or from the sawmill
  {
    id: 'costin.lorry', trig: 'travel', cat: 'human', beats: ['discovery', 'unease'], w: 0, once: true, expire: 40,
    route: ['road', 'deep'],
    when: [npcIs('costin', 'alive'), not(npcIs('costin', 'gone')), flag('costin_lorry_set'), leg('any', 'sawmill'), daylight()],
    kind: 'forest',
    text: [
      { if: [npcIs('costin', 'companion')], t: `Near the mill, Costin turns you off the path and uphill, onto the old logging road. Two bends above the sawmill, a timber lorry stands among the firs, where no lorry could have driven. Costin stops walking.` },
      { if: [npcIs('costin', 'home')], t: `Costin left the cabin before you this morning, as he said he would. He is waiting where the path meets the old logging road, and he leads you uphill. Two bends above the sawmill, a timber lorry stands among the firs. He stops walking.` },
      { t: `Costin is waiting where the path meets the logging road, as he promised. He leads you uphill. Two bends above the sawmill, a timber lorry stands among the firs, where no lorry could have driven. He stops walking.` },
    ],
    choices: [
      { label: 'Go to the cab with him', goto: 'costin.lorry_cab' },
      { label: 'Let him go to the cab alone', time: 20,
        text: `He climbs up, sits in the driver's seat and puts both hands on the wheel. You watch the trees. When he comes down he has a tin horse in his fist, and his face is under control.`,
        fx: [set('costin_lorry_found'), bondUp('costin', 10), note('costin.lorry_found'), remember('costin', `You let him sit in his brother's cab alone.`)],
        goto: 'costin.lorry_after' },
    ],
    sub: [
      {
        id: 'costin.lorry_cab',
        text: `The cab door hangs open. Keys in the ignition, a thermos, a jacket folded on the seat. A tin horse on the dashboard. Across the cab floor, in front of the door, someone has poured a line of cigarette ash.`,
        onEnter: [set('costin_lorry_found'), note('costin.lorry_found')],
        choices: [
          { label: 'Show him the ash', time: 10,
            text: `"He didn't smoke." Costin touches the line and doesn't break it. "So he sat here, burned every cigarette in the glovebox, and made that. He knew something." He puts the horse in his pocket.`,
            fx: [bondUp('costin', 8), tense(4), note('costin.ash'), remember('costin', `You found the ash line in his brother's cab.`)],
            goto: 'costin.lorry_after' },
          { label: 'Look behind the seats', time: 20,
            text: `A toolbox, a tow rope, a flask of lamp oil. "Take them. He'd say take them. He'd say it loudly." Costin lifts the horse off the dashboard and winds it. It walks five steps. The better spring.`,
            fx: [loot('tools'), give('rope'), give('lamp_oil'), bondUp('costin', 6), remember('costin', 'You searched the lorry together.')],
            goto: 'costin.lorry_after' },
        ],
      },
      {
        id: 'costin.lorry_after',
        text: `Old bootprints lead away from the cab, half filled with needles. Not down toward the village. Uphill, toward the quarry road. Costin looks along them for a long time.`,
        choices: [
          { label: '"Come back down. We will follow them properly, together."',
            text: `His jaw works. "Together," he says, as if he's testing the word. Then he turns his back on the prints and starts downhill ahead of you, fast, before he can change his mind.`,
            fx: [set('costin_asked_stay'), bondUp('costin', 8), st('mind', 4), remember('costin', 'You asked him to come back down, and he did.')] },
          { label: 'Say nothing; it is his to decide',
            text: `He stands there a long while. Then he walks back down behind you without a word. He doesn't look back at the prints, and he doesn't need to.`,
            fx: [bondUp('costin', 3), st('mind', -2), tense(3)] },
        ],
      },
    ],
  },

  // ---- a quiet hour at home
  {
    id: 'costin.tinkering', trig: 'cabin', cat: 'quiet', beats: ['comfort'], w: 3, cd: 9,
    when: [npcIs('costin', 'home'), bond('costin', '>=', 10)],
    text: `Costin has an alarm clock in pieces on a cloth on the table, every wheel laid out in a row by size. He is talking to it under his breath, coaxing it.`,
    choices: [
      { label: 'Watch him work', time: 20,
        text: `He fits the last wheel and flicks the balance. It ticks. He grins at you, wide open for a second, a boy who has made something go. Then he remembers himself and shrugs.`,
        fx: [st('mind', 6), tense(-5), bondUp('costin', 2)] },
      { label: 'Ask where the spare screws go',
        text: `"There are always a few left over. Trade secret." He tips them into a matchbox and gives it to you. "First rule: a thing with screws left over still works. Same goes for most people."`,
        fx: [give('screws'), st('mind', 4), tense(-3), bondUp('costin', 2)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'costin.person', tab: 'person', title: 'Costin Albu',
    text: `A fitter from the sawmill, seven years on its engine. He takes apart whatever still works and keeps the pieces. Quick hands, quick jokes, and he watches your pockets.` },
  { id: 'costin.thief', tab: 'person', title: 'The woodshed thief',
    text: `A thin man came for my firewood in the night. He took only the dry birch, and he knew exactly what he was doing.` },
  { id: 'costin.radio', tab: 'object', title: 'What ails the radio',
    text: `Costin says the radio's mainspring has sheared and the governor is gummed solid. A new spring and oil, with pliers and a screwdriver at a bench, and the crank should turn.` },
  { id: 'costin.radio_tuned', tab: 'object', title: 'The radio, tuned',
    text: `Costin cleaned and tuned the wind-up radio. He says it catches twice as much now: whatever is out there talking, I should hear it twice as often.` },
  { id: 'costin.hush_view', tab: 'question', title: 'A pressure wave',
    text: `Costin thinks something up the valley let go, like a compressor tank splitting. He admits it does not explain the walking.` },
  { id: 'costin.horse', tab: 'object', title: 'Two tin horses',
    text: `There were two clockwork horses: Costin's, and one on the dashboard of his brother Dănuț's lorry. Dănuț's had the better spring.` },
  { id: 'costin.lorry', tab: 'person', title: 'Dănuț Albu',
    text: `Costin's brother drove timber for the sawmill. The afternoon before the Hush he took an empty trailer up the logging road, and he never came down.` },
  { id: 'costin.ruts', tab: 'question', title: 'Where the ruts stop',
    text: `Deep tyre ruts, a loaded lorry's, come down off the logging road into the sawmill's upper yard and stop in open mud. There is no lorry.` },
  { id: 'costin.lorry_found', tab: 'place', title: 'The lorry in the firs',
    text: `Two bends above the sawmill, Dănuț's timber lorry stands among firs no lorry could pass between. Load chained, keys in, cab door open. Bootprints lead uphill.` },
  { id: 'costin.ash', tab: 'question', title: 'Ash in the cab',
    text: `Dănuț did not smoke, yet a line of cigarette ash lies across the floor of his cab, in front of the door. Who taught a lorry driver the customs?` },
  { id: 'costin.masts', tab: 'fact', title: 'The masts at Ecou',
    text: `Costin delivered diesel to Station Ecou the week before the Hush. Behind the fence: a ring of masts, none pointing at the sky, all tilted in toward a hole with a tin roof.` },
];
