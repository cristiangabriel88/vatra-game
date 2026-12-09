import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  afterDark, any, bond, bondUp, cue, day, die, dmg, flag, give, goHome, has, hasTag, hurt, later, learn, noflag,
  mark, note, npc as npcIs, npcTo, remember, residents, season, set, snd, st, take, takeTag, talk, tense, unset,
} from '../../engine/dsl';

// Flags: dorin_wounded (leg not yet dressed), dorin_robbed, dorin_left (walked away from),
// dorin_dog_told / _seen / _bait / _home (his dog, Brumă), dorin_secret.

export const npc: NpcDef = {
  id: 'dorin',
  name: 'Dorin',
  short: 'Dorin',
  role: 'Hunter',
  desc: `Forties, unshaven, built like a gatepost. A rifle with a cracked stock, a leg bound in rag, and a temper he seems to keep loaded as well.`,
  traits: ['abrasive', 'capable', 'proud', 'loyal once earned'],
  likes: ['tuica', 'tobacco', 'cigarettes', 'meat', 'cartridge', 'whetstone'],
  dislikes: ['book', 'music'],
  jobs: ['trap', 'wood', 'watch', 'fish', 'rest'],
  best: 'trap',
  keepsake: 'antler',

  topics: [
    // ---- how he feels about you
    { label: 'Ask how the leg is', if: [bond('dorin', '<', 0)],
      text: `"Attached." He turns his shoulder to you and goes on honing the knife, each stroke a little harder than it needs to be.` },
    { label: 'Ask how the leg is', if: [bond('dorin', '>=', 0), bond('dorin', '<', 30)],
      text: `"It holds. Do not fuss." A minute later, to the fire: "It itches. That is healing. My mother said so and she was wrong about most things."` },
    { label: 'Ask how the leg is', if: [bond('dorin', '>=', 30)],
      text: `"Better than I deserve. Sit." He cuts the good end off the dried meat and holds it out on the knife point, which from Dorin is a speech.`,
      fx: [st('mind', 2)] },

    // ---- joining and the wound
    { label: 'Tell him there is room at the cabin', if: [npcIs('dorin', 'met'), noflag('dorin_robbed')],
      text: `"I do not need charity." He looks at the snow coming, and at his leg. "I can pay in meat. That is not charity. That is rent." He picks up his pack.`,
      fx: [npcTo('dorin', 'join'), bondUp('dorin', 5), remember('dorin', 'You gave him a roof and let him call it rent.')] },

    { label: 'Dress his leg properly', if: [flag('dorin_wounded')],
      needs: [hasTag('bandage')], hint: 'A bandage or a boiled rag.', time: 30,
      text: `The wire went to the bone. He swears steadily through all of it, at the wire, at you, at God, and holds perfectly still. "You have done that before," he says. You do not know if you have.`,
      fx: [takeTag('bandage', 1), unset('dorin_wounded'), bondUp('dorin', 8), remember('dorin', 'You cleaned and dressed the snare wound.')] },

    // ---- talk
    { label: 'Ask whose snare it was', once: true,
      text: `"Not mine. I use brass, pegged low, for hare. That was telephone wire at knee height, on a path only people use." He spits. "Somebody is trapping for something that walks upright."`,
      fx: [tense(3), note('dorin_wire')] },

    { label: 'Ask about the rifle', once: true,
      text: `"My father's. The stock cracked on a boar in '61 and he said leave it, the crack remembers. Three rounds in the pocket." He does not mention the fourth, in the breech.` },

    { label: 'Ask what he thinks the Hush was', once: true,
      text: `"Pressure. Like before an avalanche, when the dogs lie down. The deer left the valley two days ahead. I saw the tracks, all going one way." A scowl. "No angels. No machines. Animals knew, so it was weather."`,
      fx: [bondUp('dorin', 1)] },

    { label: 'Ask what he makes of the others', if: [residents('>=', 2), npcIs('dorin', 'home')], once: true,
      goto: 'dorin.others',
      text: `"They talk. Morning to night. Who is hiding what, who meant what. A house is not a parliament." He jabs the fire. "And somebody moved my boots."` },

    { label: 'Ask about the dog you bought', if: [flag('people_has_dog'), npcIs('dorin', 'home')], once: true,
      text: `He runs a hand down its spine, lifts a lip, looks in an ear. "Sheepdog cross. Good feet. Somebody hit it, once." He is gentler with it than with anybody in the house.`,
      fx: [bondUp('dorin', 3)] },

    // ---- teaching
    { label: 'Ask him to show you a snare', if: [bond('dorin', '>=', 5)], once: true,
      text: `"Brass wire. Loop the width of your fist, four fingers off the ground, on a run, not a path. And you check it at dawn, every dawn. An animal does not wait in a wire for your convenience."`,
      fx: [learn('make_snare'), bondUp('dorin', 2)] },
    { label: 'Ask how he keeps meat', if: [bond('dorin', '>=', 10)], once: true,
      text: `"Thin strips, salt, cold smoke. Beech, never pine, unless you like eating a floorboard. Two days, and a fire you can hold your hand over." He shows you once and will not show you twice.`,
      fx: [learn('smoke_meat'), bondUp('dorin', 2)] },
    { label: 'Ask what he does with the skins', if: [bond('dorin', '>=', 20)], once: true,
      text: `"Scrape, ash, water, wait. Then bark liquor, and you work it over a post until your arms hate you." He flexes a square hand. "A hide is like a person. It softens if you do not let it alone."`,
      fx: [learn('tan_hide'), bondUp('dorin', 2)] },

    { label: 'Ask to borrow the rifle', if: [bond('dorin', '>=', 30), noflag('dorin_robbed'), npcIs('dorin', 'home')], once: true,
      text: `He works the bolt, checks the breech, and holds it out across both palms. "Two rounds. Bring back the brass. And you do not point it at anything you can still talk to."`,
      fx: [give('rifle'), give('cartridge', 2), bondUp('dorin', 3), remember('dorin', 'He put his father\'s rifle in your hands.')] },

    // ---- his goal: the dog
    { label: 'Ask what he was doing out there', if: [bond('dorin', '>=', 8)], once: true,
      text: `"Looking for my dog. Brumă. Grey bitch, one white foot. She ran when the sound went, and she has never run from anything." He glares. "Dogs do not walk into trees. So she is somewhere."`,
      fx: [set('dorin_dog_told'), note('dorin_dog')] },
    { label: 'Tell him about the grey dog', if: [flag('dorin_dog_seen'), noflag('dorin_dog_bait')],
      needs: [hasTag('meat')], hint: 'He will want meat to put out for her.',
      text: `He is on his feet before you finish, bad leg and all. "White foot? Which foot?" He takes the meat from you and sets it on the chopping block, upwind. "She will not come to a call. She comes to patience."`,
      fx: [takeTag('meat', 1), set('dorin_dog_bait'), bondUp('dorin', 6), later('dorin.dog_returns', 3),
        remember('dorin', 'You brought him word of Brumă.')] },
    { label: 'Sit with him and the dog', if: [flag('dorin_dog_home')], once: true, time: 30,
      text: `Brumă sleeps across his feet, twitching. Dorin talks to her in a voice you have not heard him use on people. He notices you listening and does not stop.`,
      fx: [st('mind', 6), tense(-6), bondUp('dorin', 4)] },

    // ---- the secret
    { label: 'Ask what he shot at that night', if: [bond('dorin', '>=', 45)], once: true,
      goto: 'dorin.secret',
      text: `He counts the cartridges on the table. Three. He lines them up, and leaves a gap where a fourth would stand.` },
  ],

  scenes: [
    { id: 'dorin.others',
      text: `He is waiting to see which way you jump. It matters to him more than the boots.`,
      choices: [
        { label: 'Tell him they are frightened, same as him',
          text: `"I am not..." He stops. Chews on it. "Fine. Same as me. I will keep my mouth shut at supper." He manages it for almost a whole supper.`,
          fx: [bondUp('dorin', 5), set('dorin_steadied'), remember('dorin', 'You told him he was frightened too, and he let you.')] },
        { label: 'Tell him to mind his temper under your roof',
          text: `His jaw works. "Your roof." He nods slowly. "That is fair. A man should be told." He is quieter after, and it is not sulking. It is effort.`,
          fx: [bondUp('dorin', 2), set('dorin_steadied'), remember('dorin', 'You told him to mind his temper. He took it.')] },
        { label: 'Agree that they talk too much',
          text: `"Ha." He claps your shoulder hard enough to hurt. For a week he is unbearable to everyone else, and calls you the only one with sense.`,
          fx: [bondUp('dorin', 4), st('mind', -2)] },
      ] },

    { id: 'dorin.secret',
      text: `"When the sound came back I was at the top field. Something came out of the trees in Ilie's coat. My brother's coat, the green one, the torn pocket. It walked like him. It was not him. I fired."`,
      onEnter: [set('dorin_secret'), note('dorin_coat')],
      choices: [
        { label: 'Ask if he hit it',
          text: `"I do not miss." He closes his fist on the three rounds. "It kept walking. That is how I know it was not Ilie. That is what I tell myself it proves."`,
          fx: [bondUp('dorin', 6), tense(4), remember('dorin', 'He told you what wore his brother\'s coat.')] },
        { label: 'Tell him he could not have known',
          text: `"I knew. That is the thing. I knew, and I still had to look at the pocket first." He breathes out. "Do not be kind about it. Just know it. That helps."`,
          fx: [bondUp('dorin', 8), st('mind', 2), remember('dorin', 'He told you what wore his brother\'s coat.')] },
        { label: 'Ask if it might have been his brother',
          text: `The room goes very small. "Every night," he says quietly. "I ask myself that every night. I did not need a second voice." He takes the rifle outside to clean it.`,
          fx: [bondUp('dorin', -12), remember('dorin', 'You asked if it was really Ilie he shot.')] },
      ] },
  ],

  leaveIf: [bond('dorin', '<', -20)],
  leaveText: `Dorin's corner is empty: pack, rifle, the smell of gun oil. He has left a skinned hare on the table, squared up on a board. He pays his rent to the last day.`,
};

export const encounters: Encounter[] = [
  // ------------------------------------------------------------ the man in the wire
  { id: 'dorin.snare', trig: 'travel', cat: 'human', beats: ['suspense', 'danger'], w: 7, once: true,
    route: ['forest', 'deep'], when: [day('>=', 6), npcIs('dorin', 'unknown')],
    text: `A man sits against a beech with one leg stretched out wrong. Wire has bitten through the boot. The rifle across his knees swings up to your chest. "That is near enough."`,
    onEnter: [tense(8)],
    choices: [
      { label: 'Open your hands and talk', goto: 'dorin.snare_talk',
        text: `"I can see your hands. I can see you are not one of them, they do not shiver." The muzzle drops an inch. An inch is a great deal.`,
        fx: [npcTo('dorin', 'meet')] },
      { label: 'Back away the way you came',
        text: `He watches you go down the barrel of the gun. "Go on, then," he says, not loudly. The wire creaks as he shifts. You hear it for a long way.`,
        fx: [set('refused_wounded'), set('dorin_left'), st('mind', -6)] },
    ],
    sub: [
      { id: 'dorin.snare_talk',
        text: `"Dorin. Two nights in this. The peg is behind the tree, I cannot reach it." His lips are grey. The wire is telephone wire, twisted double, set at knee height.`,
        choices: [
          { label: 'Free him and dress the leg here', time: 50,
            needs: [hasTag('bandage')], hint: 'You need a bandage or a boiled rag.',
            goto: 'dorin.snare_after',
            text: `You dig out the peg and unwind the wire turn by turn. He makes one sound, through his teeth. The dressing darkens, then holds.`,
            fx: [takeTag('bandage', 1), bondUp('dorin', 12), tense(-6), remember('dorin', 'You cut him out of the wire and dressed the leg.')] },
          { label: 'Free him and help him to the cabin', time: 150,
            text: `He weighs as much as a wet log and curses every root by name. Twice you both go down. At the door he says, "Do not tell anyone I leaned on you."`,
            fx: [npcTo('dorin', 'join'), set('dorin_wounded'), bondUp('dorin', 10), st('rest', -15), st('warmth', -6),
              remember('dorin', 'You carried him home out of the wire.'), goHome()] },
          { label: 'Take the rifle and leave him', risk: 'risky',
            outcomes: [
              { w: 6,
                text: `His hands are too cold to hold it. The rifle comes away like taking a spoon from a child. He does not shout. "I will know your face," he says. "I will know it."`,
                fx: [give('rifle'), give('cartridge', 3), set('refused_wounded'), set('dorin_robbed'), bondUp('dorin', -60),
                  st('mind', -10), remember('dorin', 'You took his rifle and left him in the wire.'), later('dorin.comes_for_it', 6)] },
              { w: 4,
                text: `He lets you get close, then the butt comes round into the side of your head. When the trees stop turning he has the muzzle on you again. "Walk."`,
                fx: [hurt('concussion'), st('health', -10), set('refused_wounded'), set('dorin_left'), bondUp('dorin', -40),
                  remember('dorin', 'You tried to take his rifle.')] },
            ] },
          { label: 'Leave him there',
            text: `"So." He lays the rifle back across his knees and looks past you at the trees. "Go, then. Do not look round. I would rather not be watched."`,
            fx: [set('refused_wounded'), set('dorin_left'), bondUp('dorin', -30), st('mind', -8)] },
        ] },
      { id: 'dorin.snare_after',
        text: `He tests the leg and goes white, and stays up. "I have a hide an hour north. Or." He does not finish. He is not a man who finishes that kind of sentence.`,
        choices: [
          { label: 'Bring him home', time: 120,
            text: `He walks it himself, on a cut staff, refusing your arm the whole way and taking it at every stream. At the door he looks the cabin over like a buyer.`,
            fx: [npcTo('dorin', 'join'), bondUp('dorin', 5), st('rest', -8), goHome()] },
          { label: 'Tell him where the cabin is, if he wants it',
            text: `"I might pass that way." He shoulders the rifle and limps north without thanks. Ten steps on he lifts one hand, not turning round.`,
            fx: [later('dorin.arrives', 3)] },
        ] },
    ] },

  { id: 'dorin.arrives', trig: 'manual', cat: 'human', beats: ['relief', 'comfort'], w: 0, once: true,
    when: [npcIs('dorin', 'met')],
    text: `Dorin is at the edge of the clearing, leaning on a staff, two hares hanging from his belt. "I was passing," he says. He is an hour's hard limp from anywhere he could be passing to.`,
    choices: [
      { label: 'Ask him in',
        text: `He drops the hares on your table like a man paying at a counter. "Rent," he says, and sits down before the leg can make a liar of him.`,
        fx: [give('raw_meat', 2), bondUp('dorin', 4), talk('dorin')] },
      { label: 'Take the hares and thank him',
        text: `"They are not a present." He unties one, keeps one. "That is for the bandage. We are square." He stands a while longer in case you say something else.`,
        fx: [give('raw_meat', 1), talk('dorin')] },
    ] },

  // ------------------------------------------------------------ if you robbed him
  { id: 'dorin.comes_for_it', trig: 'manual', cat: 'human', beats: ['danger', 'suspense'], w: 0, once: true,
    when: [flag('dorin_robbed'), npcIs('dorin', 'alive')],
    text: `Something strikes the door, once. Not a knock. A voice outside, hoarse and steady: "You have my father's rifle. I have an axe and one good leg. I will have it back or I will have the door."`,
    onEnter: [snd('knock3'), cue('knock'), tense(12)],
    choices: [
      { label: 'Open the door and hand it out, butt first',
        needs: [has('rifle')], hint: 'You no longer have the rifle.',
        text: `He takes it, checks the breech, counts what is left. His face is all bone. "I ate bark," he says. Then he goes. He does not look at you again, tonight or ever.`,
        fx: [take('rifle'), npcTo('dorin', 'leave'), st('mind', 4), tense(-8), remember('dorin', 'You gave the rifle back when he came for it.')] },
      { label: 'Talk to him through the door', risk: 'uncertain',
        outcomes: [
          { w: 6, if: [has('rifle')],
            text: `You tell him you were afraid. A long quiet. "So was I," he says. "Push it out of the window and I will not come here again." You do. He does not.`,
            fx: [take('rifle'), npcTo('dorin', 'leave'), tense(-6)] },
          { w: 4,
            text: `The axe comes through the top panel. He looks at you through the split, breathing hard, and something in your face stops him. "Keep it," he says. "It suits you." He goes.`,
            fx: [dmg('door', -25), npcTo('dorin', 'leave'), st('mind', -8), tense(6), mark('axe_panel')] },
        ] },
      { label: 'Keep the door barred and wait', risk: 'risky',
        outcomes: [
          { w: 5,
            text: `He cuts at the door until the frame shows white, then stops. At dawn he is gone. Your chopping block lies in two halves, split clean with one blow.`,
            fx: [dmg('door', -30), npcTo('dorin', 'leave'), st('rest', -15), st('mind', -8)] },
          { w: 5,
            text: `He breaks a window instead and is half through it before you reach him. A short, ugly scramble in the dark. He leaves with a cut face. So do you.`,
            fx: [dmg('windows', -30), hurt('cut'), st('health', -10), npcTo('dorin', 'leave'), st('mind', -8)] },
        ] },
      { label: 'Go out with the rifle raised', risk: 'desperate',
        needs: [has('rifle'), has('cartridge')], hint: 'You would need the rifle and a round for it.',
        outcomes: [
          { w: 4,
            text: `He looks at the muzzle of his own gun, and at you. "No," he says, tired. "You will not." He turns his back and limps off into the dark. He is right. You do not.`,
            fx: [npcTo('dorin', 'leave'), st('mind', -10)] },
          { w: 4,
            text: `The shot is enormous. He sits down in the snow as if someone had asked him to. By morning there is a shape under the drift you will have to bury when the ground allows.`,
            fx: [take('cartridge'), npcTo('dorin', 'die'), st('mind', -25), tense(10), snd('crack'), set('dorin_killed')] },
          { w: 2,
            text: `You hesitate. He does not. The axe is not the edge that reaches you, only the handle, but it is enough, and the snow is very soft to lie down in.`,
            fx: [die('Killed at your own door by a man you robbed.')] },
        ] },
    ] },

  // ------------------------------------------------------------ if you walked away
  { id: 'dorin.found', trig: 'travel', cat: 'human', beats: ['unease', 'discovery'], w: 8, once: true,
    route: ['forest', 'deep'],
    when: [flag('dorin_left'), noflag('dorin_robbed'), day('>=', 30), season('winter', 'thaw'), npcIs('dorin', 'alive')],
    text: `The beech again. The thaw has let him go. He is still sitting against it, the rifle across his knees, his hat pulled down as if against sun. The wire is rust-red now.`,
    onEnter: [npcTo('dorin', 'die'), st('mind', -8)],
    choices: [
      { label: 'Bury him as well as the ground allows', time: 90,
        needs: [hasTag('dig')], hint: 'You need something to dig with.',
        text: `A shallow grave, stones over it. In his breast pocket is a dog's collar with a brass tag: BRUMĂ. You hang it on the beech where it can be seen from the path.`,
        fx: [st('mind', 4), st('rest', -12), give('rifle'), give('cartridge', 3), note('dorin_buried')] },
      { label: 'Take the rifle',
        text: `It comes out of his hands easily. Three rounds in the pocket, one in the breech. He had four chances to end the waiting, and kept them all.`,
        fx: [give('rifle'), give('cartridge', 4), st('mind', -8)] },
      { label: 'Walk on',
        text: `You go round by the other side of the path. It adds ten minutes. You know you will add those ten minutes every time.`,
        fx: [st('mind', -4)] },
    ] },

  // ------------------------------------------------------------ the dog
  { id: 'dorin.dog_tracks', trig: 'travel', cat: 'wild', beats: ['curiosity', 'discovery'], w: 6, once: true,
    route: ['forest', 'water', 'deep'],
    when: [flag('dorin_dog_told'), npcIs('dorin', 'home'), noflag('dorin_dog_seen')],
    text: `Dog tracks in the mud by the stream, fresh, one print lighter than the other three. Further up, under a root plate, something grey lies watching you with its chin on its paws.`,
    onEnter: [cue('eyes')],
    choices: [
      { label: 'Crouch and keep still',
        text: `A thin grey bitch with one white forefoot. She lets you look. When you shift your weight she is gone uphill without a sound, the way a thought goes.`,
        fx: [set('dorin_dog_seen'), st('mind', 3), note('dorin_dog_seen')] },
      { label: 'Leave food and back away',
        needs: [hasTag('meat')], hint: 'Some meat would do it.',
        text: `You set it on a flat stone and walk off twenty paces. She comes for it belly-low, eats, and looks at you the whole time. One white foot. Then gone.`,
        fx: [takeTag('meat', 1), set('dorin_dog_seen'), set('dorin_dog_fed'), st('mind', 4), note('dorin_dog_seen')] },
    ] },

  { id: 'dorin.dog_returns', trig: 'manual', cat: 'quiet', beats: ['comfort', 'relief'], w: 0, once: true,
    when: [npcIs('dorin', 'home'), flag('dorin_dog_bait')],
    text: [
      { if: [afterDark()], t: `A grey shape stands by the chopping block in the dusk. Dorin's mouth opens on her name and shuts again. Not out of doors, not after dark. He whistles instead, two notes, low.` },
      { t: `A grey shape stands by the chopping block, ribs showing. Dorin goes very still beside you. He does not call. He whistles, two notes, low, like a hinge.` },
    ],
    onEnter: [snd('whistle')],
    choices: [
      { label: 'Stay back and let him do it',
        text: `It takes an hour. She comes the last yard on her belly and puts her nose in his palm. Dorin's face does something you look away from, out of manners.`,
        fx: [set('dorin_dog_home'), bondUp('dorin', 15), st('mind', 10), tense(-10), remember('dorin', 'Brumă came home because you found her.')] },
      { label: 'Hold out your own hand',
        text: [
          { if: [flag('dorin_dog_fed')], t: `She knows your smell from the stone by the stream, and comes to you first. Dorin snorts. "Bought with a bit of meat. Hussy." He is grinning like a boy.` },
          { t: `She shies to the treeline and it takes him till full dark to whistle her back. "Next time," he says, not unkindly, "do nothing. You are good at it."` },
        ],
        fx: [set('dorin_dog_home'), bondUp('dorin', 12), st('mind', 8), tense(-8), remember('dorin', 'Brumă came home because you found her.')] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'dorin_wire', tab: 'question', title: 'The telephone-wire snare',
    text: `Dorin says the snare that took his leg was not a hunter's: telephone wire, knee height, on a path only people use.` },
  { id: 'dorin_dog', tab: 'person', title: 'Brumă',
    text: `Dorin's dog ran on the night of the Hush. Grey, one white foot. He is sure she is alive somewhere in the forest.` },
  { id: 'dorin_dog_seen', tab: 'fact', title: 'A grey dog by the stream',
    text: `I saw a thin grey bitch with one white forefoot, living wild under a root plate. Dorin should hear of it.` },
  { id: 'dorin_coat', tab: 'fact', title: 'The green coat',
    text: `On the night, Dorin shot at something that came out of the trees wearing his brother Ilie's coat. He says it kept walking.` },
  { id: 'dorin_buried', tab: 'person', title: 'The man in the wire',
    text: `I found the hunter where I left him and buried him under stones. His dog's collar hangs on the beech.` },
];
