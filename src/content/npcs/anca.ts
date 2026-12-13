import type { Encounter, JournalEntry, NpcDef } from '../../engine/types';
import {
  afterDark, all, any, at, awake, bond, bondUp, companion, cue, daylight, fire, fireAdd, firstTalk, flag, give, has,
  hasTag, inc, injured, lastTalk, leg, loot, lowMind, noflag, not, note, npc as npcIs, npcTo, phase, remember,
  residents, roomFor, said, set, setv, since, sleepOn, st, stamp, stat, take, takeTag, talk, talks, tense, unset, up, v,
  woke, wx,
  keeps,
} from '../../engine/dsl';

/** From the second conversation on: the first talk keeps to a few topics. */
const LATER = talks('anca', '>=', 2);
/** At the farm, where she lives until she moves in (and goes back to if she leaves). */
const AT_FARM = at('farm');
/** Where she has her trays, a red lamp and a blacked window: the farm attic, or the cabin once she lives there. */
const DARKROOM = any(AT_FARM, all(at('cabin'), npcIs('anca', 'home')));
/** Staying at the cabin as a guest, and she has slept a night there. */
const AFTER_GUEST_NIGHT = all(npcIs('anca', 'guest'), since('anca_guest', '>=', 1));
/** ...and she has not already been told "not yet" today. */
const ASK_PENDING = all(AFTER_GUEST_NIGHT, since('anca_asked', '>=', 1));

/** The last frames of the roll. */
const ROLL_DONE = `"That's the roll." She brings the last prints out of the dark, still wet. "Eleven frames, and no more film this side of Brașov. Keep the camera. It's still good to look through."`;

export const npc: NpcDef = {
  id: 'anca',
  name: 'Anca Dobre',
  short: 'Anca',
  role: 'Photographer',
  desc: `A woman in her thirties with cropped hair and brown fixer stains on her fingers. Quick, sharp, and funny when she is nervous. She keeps a lamp burning in every room and looks at things a little longer than most people do.`,
  traits: ['sharp', 'funny', 'keeps the lamps lit'],
  likes: ['coffee', 'tea', 'luxury', 'lamp_oil', 'candle'],
  jobs: ['rest', 'garden', 'forage', 'cook', 'water', 'mend'],
  best: 'garden',
  keepsake: 'photo_frame',
  leaveIf: [v('anca_dark', '>=', 3), bond('anca', '<=', -20)],
  leaveText: `Anca has gone back to the farmhouse. A note is pinned to the door: "I can't stay here. Come and see me if you want to. Bring a lamp."`,

  keeper: {
    own: 'farm', pro: 'her',
    ask: `"Keep Bunica's fire?" She laughs, then stops laughing. "I keep a lamp lit in every room of that house. I can keep one fire more. Yes."`,
    agree: `"A log before I go up to the trays, and one when I come down. Bunica would have checked." She is pleased, and a little embarrassed to be.`,
    line: `The fire has been banked properly, and a lamp stands lit on the mantel beside it. Anca has been keeping it.`,
  },

  greet: [
    // the first talk, straight after the plate in the tray (or the refusal)
    { if: [firstTalk('anca'), flag('anca_no_photo')], t: `She stays beside the big camera and doesn't offer you a seat. "No photograph, then. So who are you, and where have you come from?"` },
    { if: [firstTalk('anca')], t: `She pushes a crate toward you with her foot. "Sit there, not on the trays. I'm Anca." She turns your wet print over and uncaps a grease pencil. "What do I write on the back?"` },
    // she left the cabin and went home
    { if: [npcIs('anca', 'gone')], t: `Every lamp in the attic is lit. Anca looks at you over the trays and doesn't get up. "You came," she says. "Did you bring a lamp, or just yourself?"` },
    // a guest: the evening she came, the morning after, and the evening she was told "not yet"
    { if: [ASK_PENDING], t: `Anca has a sheet of black paper folded under her arm. "Your window would take a blind," she says. "So. Do I go back for my trays, or do I go home?"` },
    { if: [npcIs('anca', 'guest'), afterDark(), since('anca_asked', '<', 1)], t: `"I'll go at first light," Anca says. Her basket is packed and standing by the door.` },
    { if: [npcIs('anca', 'guest')], t: `Anca has set a lamp on your shelf to see if it sits level. "It does," she says. "Don't let it go to your head."` },
    // she clammed up about September
    { if: [since('anca_shut', '<', 2)], t: `Anca keeps her eyes on what she is doing. "If it's September you've come about, don't."` },
    // you lit her grandmother's fire today
    { if: [AT_FARM, flag('hearth_farm'), since('farm_relit', '<', 1)], t: `"You lit Bunica's fire." She has been down the ladder twice to make sure. "It wouldn't take my matches. Not in a month of trying."` },
    { if: [injured()], t: `"What did you do to yourself?" She holds a lamp up to look at you properly. "Sit down before you fall down."` },
    { if: [npcIs('anca', 'companion'), at('village')], t: `Anca keeps close to you and keeps her voice down. "Talk quietly here," she says. "The street's too empty."` },
    { if: [lastTalk('anca', '>=', 5)], t: `"There you are." She looks you over. "A few more days and I'd have had to print you from memory."` },
    { if: [flag('romance_anca'), at('cabin'), afterDark()], t: `Anca looks up from the trays and smiles at you, and doesn't hurry to look away.` },
    { if: [wx('snow', 'blizzard')], t: `"Snow. Lovely light, terrible feet." She stamps hers to get the feeling back.` },
    // still wary after you would not stand in the light
    { if: [flag('anca_no_photo')], t: `Anca keeps the trays between you and her. "Still no photograph? Then still from over there."` },
    { if: [npcIs('anca', 'home'), bond('anca', '>=', 40)], t: `"There you are." Anca leans back until her shoulder touches your arm. "Sit. Tell me something good."` },
    { if: [npcIs('anca', 'home')], t: `Anca looks up from whatever she is printing. "The shelf's still level," she says. "That's the rent paid for today."` },
    { if: [AT_FARM, afterDark()], t: `"Pull the blanket across behind you." Every lamp in the house is lit, and she has counted them.` },
    { if: [AT_FARM, bond('anca', '>=', 40)], t: `"I heard your boots in the yard and stopped being frightened." She says it lightly, and goes on tidying prints that are already tidy.` },
    { if: [bond('anca', '>=', 15)], t: `"Oh, good. It's you." Anca is glad to see you, and she says so. "Sit down."` },
    { t: `Anca looks up when you come over and nods. "You again. Good." She goes on working.` },
  ],

  bye: [
    { label: 'Give her an answer', if: [ASK_PENDING], goto: 'anca.movein' },
    { label: 'Leave her to her trays', if: [DARKROOM] },
    { label: 'Leave it there' },
  ],

  topics: [
    // ---- layer 1: your name, why she photographs everything, the farm, her rules
    { id: 'name', label: `Tell her you can't remember your name`,
      text: [
        { if: [flag('anca_no_photo')], t: `You tell her you came from the cabin in the forest, and reach for your name. It isn't there. "No name and no photograph," she says. "Then you'll be 'the one from the cabin' on the label, when there's a picture to label."` },
        { t: `You tell her you came from the cabin in the forest, and reach for your name. It isn't there. "Nothing?" She writes on the back of your print in grease pencil. "Then you'll be 'the one from the cabin' on the label."` },
      ],
      fx: [bondUp('anca', 1), remember('anca', 'You could not tell her your name. She calls you the one from the cabin.')] },
    { id: 'why', label: 'Ask why she photographs everything',
      text: `"Because film doesn't get frightened, and I do." She holds up two fingers. "Every view twice, a week apart. If the two prints agree, the thing is really there." She waits to see if you'll laugh. "Often they don't agree."`,
      fx: [bondUp('anca', 1)] },
    { id: 'farm', label: 'Ask about the farm',
      text: [
        { if: [flag('hearth_farm')], t: `"My grandmother's. Dobres since the Turks, Bunica used to say." She smiles. "And the big fire's lit again, thanks to you. I came up in August for the plums. Then October."` },
        { if: [AT_FARM], t: `"My grandmother's. There've been Dobres here since the Turks, Bunica used to say." She nods down at the hatch. "That fire hadn't gone out in two hundred years. Then October." She doesn't say what became of Bunica.` },
        { t: `"My grandmother's farm. Dobres since the Turks, Bunica used to say. The fire there hadn't gone out in two hundred years." She stops. "Then October." She doesn't say what became of Bunica.` },
      ],
      fx: [bondUp('anca', 1)] },
    { id: 'rules', label: 'Ask what her rules are', if: [said('anca', 'why')],
      text: `She counts on stained fingers. "Every lamp lit by four. Nobody up my ladder till I've seen them on a plate. And a fire kept in, if you've got one." She looks at you. "What are yours?"` },
    { id: 'my_rules', label: 'Tell her you keep your fire in at night', if: [said('anca', 'rules')],
      text: `"Good. Keep it in." She nods, as if you have passed something. "Everyone I know who had a fire lit that night is still here." She thinks about it. "Nearly everyone."`,
      fx: [bondUp('anca', 2)] },

    // ---- small talk: one topic, back only when there is something new to say
    { id: 'small', label: 'Ask how she is managing', if: [LATER],
      text: [
        { if: [keeps('anca'), at('farm')], t: `"I go down to the fire twice a night, and talk to Bunica's photograph while I'm at it." She shrugs. "It hasn't gone out once. She'd be pleased."` },
        { if: [injured()], t: `"Better than you, by the look of it." She pulls a seat over for you with her foot. "Sit before you fall. I'm no nurse, so don't bleed on the prints."` },
        { if: [stat('food', '<', 25)], t: `"I'm all right. You're the one who looks hungry." She frowns at you. "Eat something before you walk anywhere. I mean it."` },
        { if: [since('anca_fire_night', '<', 2)], t: `"About the other night. The candles." She doesn't look at you. "Thank you for getting up. And for not laughing." She is embarrassed, and glad.` },
        { if: [npcIs('anca', 'home'), v('anca_dark', '>=', 1)], t: `"Managing." There is a box of matches in her apron pocket. She has kept one there since the night you left her sitting in the dark.` },
        { if: [wx('fog', 'mist')], t: `"I don't photograph in fog. Things stand in it that weren't there the week before." She means it, and she keeps away from the window.` },
        { if: [npcIs('anca', 'home'), residents('>=', 3)], t: `"Crowded. I like it. More faces." She has already photographed everyone in the house, twice, a week apart.` },
        { if: [flag('anca_plates_printed')], t: `"Better since the plates. It wasn't my lens. You can't think how much better that is." She is happier than you have seen her.` },
        { if: [flag('anca_plates_asked'), noflag('anca_plates_found')], t: `"I keep thinking about Father's crate. Forty plates in the dark in that shop." She would go, if she didn't have to go alone.` },
        { if: [AT_FARM], t: `"Splendidly. I've a goat that isn't mine, forty jars of plums and a nervous disposition." She doesn't sit down.` },
        { t: `"Managing." She thinks about it. "Better than managing, some days. Ask me again tomorrow."` },
      ] },
    { id: 'lamps', label: 'Ask why every lamp is lit', if: [LATER, any(said('anca', 'rules'), bond('anca', '>=', 5))],
      text: `"Because I'm afraid of the dark. Not poetically. I work in a darkroom, so I know what happens to things when the light's off." She trims a wick. "They develop. So: lamps."` },

    // ---- layer 2: the prints, the nine smokes, the hill behind the dam
    { id: 'prints', label: 'Ask about the photographs on the line', once: true, if: [LATER, said('anca', 'why'), DARKROOM],
      text: `She unpegs one. The ridge, three weeks before the Hush. "Count the smoke." You count nine columns. "The map says five farms. I've walked it, and there are five." She hands it to you. "Keep it. Tell me I can't count."`,
      fx: [give('print_b'), note('anca.prints'), bondUp('anca', 2)] },
    { id: 'hill', label: 'Ask why her prints disagree with the map',
      if: [LATER, any(said('anca', 'prints'), has('print_b')), bond('anca', '>=', 5), not(said('anca', 'dam_print'))],
      text: `"Either the lens lies or the map does, and I ground that lens myself." She finds a print of the dam. "I took this in September. There's a hill behind the dam. There's no hill there. I've walked all round it."`,
      fx: [note('anca.hill')] },
    // proof: the print off her line opens the hill without the trust
    { id: 'dam_print', label: 'Show her the print of the dam',
      if: [LATER, has('print_a'), not(said('anca', 'hill')), noflag('anca_plates_printed')],
      text: `"That's off my line." She doesn't mind. "September. There's a hill behind the dam on it, and there's no hill there. I've walked all round it." She gives it back. "And I ground that lens myself."`,
      fx: [note('anca.hill')] },
    { id: 'smokes', label: 'Tell her what the nine smokes are', if: [LATER, flag('know_hearth_houses'), any(said('anca', 'prints'), has('print_b'))],
      text: [
        { if: [flag('hearth_farm')], t: `"Nine houses that kept their fires." She thinks about it. "And ours is lit again. So the smoke on that print is a list." She looks at you. "Who else is still keeping theirs?"` },
        { t: `"Nine houses that never let the fire go out?" She is quiet for a while. "Ours was one. It went out the night of the Hush. I've tried matches and paraffin since. It won't catch."` },
      ],
      fx: [bondUp('anca', 2)] },
    { id: 'bunica', label: 'Ask what happened to her grandmother', if: [LATER, said('anca', 'farm'), bond('anca', '>=', 10)],
      text: `"She'd gone out to the woodpile in the night. Then everything went quiet. I was down in the village." Anca keeps her voice level. "When I got back, the gate was open and the fire was cold. That's all I know."`,
      fx: [remember('anca', 'She told you her grandmother went out to the woodpile, that night.')] },
    { id: 'relit', label: `Tell her about lighting her grandmother's fire`, if: [LATER, flag('hearth_farm')],
      text: `"It took your coals in a minute. It wouldn't take my matches in a month." She is trying not to mind that. "Thank you. Bunica would have kissed you, and then asked where you'd been."`,
      fx: [bondUp('anca', 5)] },
    { id: 'hush', label: 'Ask what she thinks the Hush was', if: [LATER, flag('know_hush')],
      text: `"Everyone talks about the sound. I had the camera open that night, a long exposure." She holds up nine fingers. "The plate came out nine minutes darker than it should. The light went somewhere too. Something out there had its shutter open."`,
      fx: [set('anca_version'), note('anca.hush_view'), tense(3)] },
    { id: 'costin', label: 'Tell her the mechanic calls it a pressure wave', if: [flag('costin_version'), flag('anca_version')],
      text: `"Of course he does. He'd blame a gasket for the Flood." She thinks about it anyway. "A wave has a middle, though. Ask your mechanic where the middle was. I'd like to know that myself."` },

    // ---- her father, his plates (her goal)
    { id: 'father', label: 'Ask about her father', if: [LATER, bond('anca', '>=', 10)],
      text: `"Surveyor's assistant, then the village photographer. Weddings, funerals, identity cards." She straightens a print. "He photographed this valley for forty years and filed half of it under 'spoiled'."`,
      fx: [note('anca.father')] },
    { id: 'wedding', label: 'Ask about the wedding photograph', if: [LATER, said('anca', 'father'), bond('anca', '>=', 15)],
      text: `"Nobody I know. Father took it in 1938. I keep it because they're all squinting at him and nobody is looking behind them." She pauses. "I like a picture where nobody looks behind them."` },
    { id: 'plates', label: 'Ask what he filed under "spoiled"', if: [LATER, said('anca', 'father'), bond('anca', '>=', 20)],
      text: `"Glass plates. A crate of them, in the back room of his shop in the village. I was never allowed to print them." She picks at a stain on her thumb. "I'd go tomorrow, if I weren't going alone."`,
      fx: [set('anca_plates_asked'), note('anca.plates')] },
    { id: 'shop_far', label: 'Ask her to come to the shop in the village',
      if: [flag('anca_plates_asked'), noflag('anca_plates_found'), not(npcIs('anca', 'companion'))],
      text: [
        { if: [npcIs('anca', 'home')], t: `"Take me along next time you go down to the village. In the light." She means it. "I'll carry the lamp anyway."` },
        { t: `"From here? It's a long walk each way, and the light goes at four." She breathes out. "If I lived nearer, I'd have no excuse. That's not a hint. Well. It's a small hint."` },
      ] },
    { id: 'shop', label: `Go into her father's shop with her`, goto: 'anca.shop',
      if: [flag('anca_plates_asked'), noflag('anca_plates_found'), at('village'), daylight(), npcIs('anca', 'companion')] },
    { id: 'plates_printed', label: 'Ask what was on the plates', once: true, if: [flag('anca_plates_found'), DARKROOM], time: 60,
      text: `She prints one. The dam in 1931, and behind it the hill that isn't there, sharp as a tooth. "So it isn't my lens." She gives you the print. "He saw it too, and wrote 'spoiled' on it."`,
      fx: [give('print_a'), set('anca_plates_printed'), note('anca.plates_printed'), bondUp('anca', 5), tense(4)] },
    { id: 'desk', label: 'Tell her the prints and the map cannot both be true',
      if: [LATER, flag('prints_contradict'), noflag('got_surveyor_map'), DARKROOM],
      text: `"No. They can't." She doesn't argue. She goes to the flat box where she keeps her father's papers.`,
      goto: 'anca.desk' },

    // ---- the camera, and what it brings back
    { id: 'camera', label: 'Ask about the Zorki on the shelf', once: true, if: [LATER, said('anca', 'why'), bond('anca', '>=', 15)],
      text: `"Eleven frames left, and no more film this side of Brașov." She hangs it round your neck herself. "It sees slower than you do. That's the whole trick. Bring it back, and bring me back something odd."`,
      fx: [give('camera'), bondUp('anca', 3), note('anca.camera'), remember('anca', 'She lent you her camera.')] },
    { id: 'camera_use', label: 'Ask how to use the camera', if: [has('camera')],
      text: `"Brace on something. Breathe out. Don't photograph what frightens you; photograph just to the left of it." She moves your elbows where she wants them. "And never at night. Night photographs you back."` },
    { id: 'stag', label: 'Give her the frame with the stag on it', once: true, if: [flag('photo_stag'), has('camera'), DARKROOM], time: 60,
      text: `She takes the camera into the dark. An hour later she brings out a wet print: the treeline, a pale shape at its edge, and further back in the trees, a second. "You only saw one?" You nod. "So did the viewfinder," she says.`,
      fx: [give('stag_photo'), bondUp('anca', 5), tense(5), note('anca.stag'), remember('anca', 'You brought her the stag on film.')] },
    { id: 'film', label: 'Give her the film from your walks', repeat: true, if: [flag('photo_field'), has('camera'), DARKROOM], time: 60,
      text: [
        { if: [v('frames', '>=', 11)], t: ROLL_DONE },
        { t: `She cuts the exposed frames off in the dark and prints them. Paths, a fence, a stream. In one, far back between the trunks, someone is standing quite still. "Did you see them?" You didn't. She pins it up.` },
      ],
      again: [
        { if: [v('frames', '>=', 11)], t: ROLL_DONE },
        { if: [v('anca_rolls', '==', 1)], t: `In one print, smoke from a far chimney leans one way and the grass under it leans the other. She holds it to the lamp. "Air does that," she says. She doesn't believe it either.` },
        { if: [v('anca_rolls', '==', 2)], t: `Ordinary frames: the dam wall, a gate, a crow on a post. She is almost disappointed. "Nothing." She pegs them up. "Good. Nothing is good."` },
        { t: `Trees, paths, weather. Nothing on them you didn't see yourself. She pegs them up in order and counts along the strip. "That's {w:frames} of the eleven gone."` },
      ],
      fx: [unset('photo_field'), inc('anca_rolls'), bondUp('anca', 2)] },

    // ---- layer 3: what she knew in September (trust, or her own letter)
    { id: 'letter', label: 'Show her the letter from the bedroom cupboard',
      if: [LATER, has('letter_unsent'), not(said('anca', 'sept_told')), DARKROOM],
      text: `You put the envelope down in front of her. She knows the handwriting before she reads the address. It's hers.`,
      goto: 'anca.letter' },
    { id: 'september', label: 'Ask what happened in September',
      if: [LATER, any(said('anca', 'hill'), said('anca', 'dam_print')), not(said('anca', 'sept_told')), since('anca_shut', '>=', 2), DARKROOM],
      text: `"The plums came early and the bees swarmed twice. That's September." She starts trimming a lamp wick that doesn't need it. She isn't telling you everything.`,
      goto: 'anca.september' },

    // ---- the photograph you would not stand for
    { id: 'photo_now', label: 'Let her take your photograph', if: [flag('anca_no_photo'), AT_FARM], time: 15,
      text: `She stands you under the white lamp and fires the flash. In the tray your face comes up grey, then plain. She lets out a long breath. "There. Was that so bad?" She is a good deal friendlier after.`,
      fx: [unset('anca_no_photo'), bondUp('anca', 6), remember('anca', 'You let her photograph you in the end.')] },

    // ---- services: coffee; after the darkroom, an evening under the red lamp
    { id: 'coffee', label: 'Make coffee for the two of you', daily: true, if: [LATER, any(AT_FARM, at('cabin'))],
      needs: [has('coffee')], hint: 'Real coffee. She can smell chicory through a wall.', time: 30,
      text: [
        { if: [lowMind()], t: `She watches you over the rim of her cup. "You've got the look of a print left too long in the tray." She pours you the rest of the pot. "Stay till it passes."` },
        { t: `She boils it three times in the ibric and shuts her eyes for the first mouthful. "Don't speak." A full minute. "All right. Now tell me every single thing you've seen."` },
      ],
      fx: [take('coffee'), st('mind', 8), st('warmth', 5), st('rest', 6), bondUp('anca', 4), tense(-4)] },
    { id: 'evening', label: 'Spend the evening in the darkroom with her', daily: true, time: 60,
      if: [flag('romance_anca'), npcIs('anca', 'home'), at('cabin'), afterDark()],
      text: [
        { if: [lowMind()], t: `She sits you down under the red lamp and hands you the tongs. "Rock it. Slowly. Don't think." For an hour there is only the trays, the smell of vinegar and her shoulder against yours.` },
        { t: `An hour under the red lamp. She prints, you rock the trays, and the two of you talk about nothing much. Twice she laughs at something you didn't mean to be funny.` },
      ],
      fx: [st('mind', 6), tense(-5), bondUp('anca', 1)] },

    // ---- moving in: "A blacked window and a level shelf. That's the rent." A night first, then the question
    { label: 'Ask her to come up to the cabin',
      if: [LATER, AT_FARM, npcIs('anca', 'met'), not(npcIs('anca', 'guest')), bond('anca', '<', 25)],
      text: `"And leave forty jars of plums to the mice?" She laughs, but she glances at the papered window. "Ask me again when I like you more. I'm working on it."` },
    { id: 'movein', label: 'Ask her to come up to the cabin', goto: 'anca.movein',
      if: [AT_FARM, npcIs('anca', 'met'), not(npcIs('anca', 'guest')), bond('anca', '>=', 25)] },
    { id: 'return', label: 'Ask her to come back to the cabin', goto: 'anca.return',
      if: [npcIs('anca', 'gone'), AT_FARM, bond('anca', '>=', 10)] },

    // ---- late: the darkroom at the cabin, the turning print, and whose face is under her thumb
    { id: 'redlight', label: 'Help her in the darkroom', once: true, goto: 'anca.redlight',
      if: [npcIs('anca', 'home'), at('cabin'), bond('anca', '>=', 60), afterDark(), fire('>=', 20)] },
    { id: 'turning', label: 'Ask what she is not showing you', once: true, goto: 'anca.turning',
      if: [any(bond('anca', '>=', 65), all(bond('anca', '>=', 50), has('stag_photo'))), DARKROOM],
      text: [
        { if: [bond('anca', '<', 65)], t: `She looks at the stag print you carry for a long moment. "You keep that with you." She makes up her mind. "Then you can stand to see this."` },
        { t: `She doesn't answer at once. Then she lifts the liner out of the last tray.` },
      ] },
    { id: 'thumb', label: 'Ask her to lift her thumb', once: true, goto: 'anca.thumb',
      if: [flag('anca_turning_print'), flag('know_walked'), DARKROOM],
      text: `"You know, then." She doesn't ask how. She goes to fetch the print.` },
  ],

  scenes: [
    // ---- the first meeting, at the top of her ladder (opened from the farm attic)
    {
      id: 'anca.meet_flash', kind: 'farm',
      text: `The flash goes off with a flat crack. While you blink away the purple, she slides the plate out of the camera and into a tray, and rocks it. She watches you, not the tray.`,
      choices: [
        { label: 'Hold still', goto: 'anca.meet_tray' },
        { label: 'Ask what she is looking for', goto: 'anca.meet_tray',
          text: `"Whether you come out." She doesn't look down. "Not everything that climbs that ladder comes out on a plate. Hold still."` },
      ],
    },
    {
      id: 'anca.meet_tray', kind: 'farm',
      text: [
        { if: [lowMind()], t: `A grey picture comes up in the tray: the hatch, the lamp, the ladder. Where your face should be, the paper stays white for a long time. Then it darkens all at once. She lets out her breath.` },
        { t: `A grey picture comes up in the tray: the hatch, the lamp, and a face. Yours. She looks from the tray to you and lets out a long breath. She was afraid you wouldn't be there.` },
      ],
      choices: [
        { label: 'Climb up into the attic',
          text: `"Come up, then. Mind the trays." She lifts the wet print out of the tray with a pair of tongs.`,
          fx: [npcTo('anca', 'meet'), bondUp('anca', 5), remember('anca', 'She photographed you at the top of her ladder before she let you up.'), talk('anca')] },
        { label: 'Ask to see the photograph',
          text: `She holds it up by one corner: you at the top of a ladder, white in the flash, staring. "Everyone looks like a fish in a flash," she says, and waves you up.`,
          fx: [npcTo('anca', 'meet'), bondUp('anca', 5), remember('anca', 'She photographed you at the top of her ladder before she let you up.'), talk('anca')] },
      ],
    },
    {
      id: 'anca.meet_acid', kind: 'farm',
      text: `She snatches a brown bottle off the bench and holds it up. Someone has drawn a skull on the label in pencil. "That's acid. One more rung and you'll wear it. Stand in the light, or go back down."`,
      choices: [
        { label: 'Step into the lamplight', fx: [bondUp('anca', -2)], goto: 'anca.meet_flash' },
        { label: 'Go back down the ladder', goto: 'farm.house',
          text: `You go down. Over your head something heavy scrapes across the hatch. "Come back another day," she calls through the boards, "and stand where you're told."`,
          fx: [stamp('anca_sent_away')] },
      ],
    },

    // ---- moving in
    {
      id: 'anca.movein',
      text: [
        { if: [AFTER_GUEST_NIGHT, not(roomFor())], t: `"I slept on your bench," she says. "There's no bed for me here, is there?" She waits for your answer with the black paper still under her arm.` },
        { if: [AFTER_GUEST_NIGHT], t: `She waits for your answer with the black paper still folded under her arm.` },
        { if: [not(roomFor())], t: `"A blacked window and a level shelf. That's the rent." Then she frowns. "But you've no bed spare, have you? I'm not sleeping on your floor for good."` },
        { t: `She looks along her line of prints, then at you. "A blacked window and a level shelf. That's the rent." She isn't joking.` },
      ],
      choices: [
        // at the farm: a night first, to see the window
        { id: 'stay_night', label: 'Ask her to come and stay the night', goto: 'end',
          if: [AT_FARM, npcIs('anca', 'met'), not(npcIs('anca', 'guest'))],
          text: `"One night. I'll judge the window." She packs two lamps, a box of plates and a toothbrush into a basket. "Walk slowly. I'm carrying glass."`,
          fx: [npcTo('anca', 'guest'), stamp('anca_guest'), companion('anca'), bondUp('anca', 3), remember('anca', 'She came up to the cabin for a night to look at the window.')] },
        { label: 'Ask her to come and live at the cabin', if: [AT_FARM, not(said('anca', 'stay_night'))],
          needs: [said('anca', 'stay_night')], hint: 'She wants a night at the cabin first, to look at the window.' },
        { id: 'live_farm', label: 'Ask her to come and live at the cabin', goto: 'end',
          if: [AT_FARM, npcIs('anca', 'met'), not(npcIs('anca', 'guest')), said('anca', 'stay_night')],
          needs: [roomFor()], hint: 'There is no bed for her at the cabin.',
          text: `"Then I'm bringing every lamp I own." She starts stacking trays at once. "And you keep that fire in at night. That's the rest of the rent."`,
          fx: [npcTo('anca', 'join'), companion('anca'), bondUp('anca', 5), st('mind', 5), remember('anca', 'You asked her to leave the farmhouse, and promised to keep the fire in.')] },
        // at the cabin, the morning after: the question asked plainly
        { id: 'live', label: 'Ask her to live here', goto: 'end', if: [AFTER_GUEST_NIGHT],
          needs: [roomFor()], hint: 'There is no bed for her. Every bed in the cabin is taken.',
          text: `"Then I'll fetch my trays." She tacks the black paper over the window to see how it sits. "And you keep that fire in at night. That's the rest of the rent."`,
          fx: [npcTo('anca', 'join'), bondUp('anca', 5), st('mind', 5), remember('anca', 'You asked her to live at the cabin, and promised to keep the fire in.')] },
        { id: 'stay_more', label: 'Ask her to stay one more night', goto: 'end', if: [AFTER_GUEST_NIGHT],
          text: `"One more. Then you'll have to make up your mind." She puts the black paper back under her arm.`,
          fx: [npcTo('anca', 'guest'), stamp('anca_guest')] },
        // "not yet": by day she walks home now; after dark she goes at first light
        { label: 'Tell her not yet', goto: 'end', if: [AFTER_GUEST_NIGHT, daylight()],
          text: `"Fair enough." She folds the black paper into her basket. "I'll walk back while it's light. Ask me again when you mean it."`,
          fx: [setv('stay:anca', 0), setv('guest:anca', 0), bondUp('anca', -1)] },
        { label: 'Tell her not yet', goto: 'end', if: [AFTER_GUEST_NIGHT, not(daylight())],
          text: `"Fair enough. I'll go at first light, then." She folds the black paper into her basket. "Ask me again when you mean it."`,
          fx: [stamp('anca_asked'), bondUp('anca', -1)] },
        { label: 'Not now', if: [not(AFTER_GUEST_NIGHT)],
          text: `"Your loss. My plums." She goes back to her trays.` },
      ],
    },
    // she left the cabin; she will come back to a lamp in the window
    {
      id: 'anca.return',
      text: [
        { if: [up('window_lamp')], t: `"You've a bracket in the window now? For a lamp, all night, every night?" She wants to believe you.` },
        { t: `"To sit in the dark again and wait for your fire to go out?" She shakes her head. "Put a lamp in your window. A proper one, on a bracket, all night. Then ask me."` },
      ],
      choices: [
        { id: 'live_again', label: 'Ask her to come and live at the cabin again', goto: 'end', if: [up('window_lamp')],
          needs: [roomFor()], hint: 'There is no bed for her at the cabin now.',
          text: `"All right. Once more." She starts packing lamps. "If it goes dark, I walk home, and I take every lamp with me."`,
          fx: [npcTo('anca', 'join'), setv('anca_dark', 0), companion('anca'), bondUp('anca', 4), remember('anca', 'She came back to the cabin once there was a lamp in the window.')] },
        { label: 'Leave it for now', text: `"Come and see me anyway," she says. "Bring a lamp."` },
      ],
    },

    // ---- September: a dodge first; trust (40) or her own letter opens it
    {
      id: 'anca.september',
      text: `She keeps her eyes on the wick and the scissors.`,
      choices: [
        { id: 'press_letter', label: 'Put her letter down in front of her', if: [has('letter_unsent')], goto: 'anca.letter',
          text: `You lay the envelope by the lamp. She knows her own handwriting. The scissors stop.` },
        { id: 'press_ok', label: 'Press her', if: [not(has('letter_unsent')), bond('anca', '>=', 40)], goto: 'anca.letter',
          text: `"Anca." You wait. She puts the scissors down and sits, and for a while she only breathes.` },
        { id: 'press_fail', label: 'Press her', if: [not(has('letter_unsent')), bond('anca', '<', 40)], goto: 'end',
          text: `"I said, the plums." She puts the scissors down hard. "Don't dig at me. I mean it." She turns away and won't look at you. She won't talk about it for a day or two.`,
          fx: [bondUp('anca', -4), stamp('anca_shut'), remember('anca', 'You pushed her about September, and she shut you out.')] },
        { id: 'let_go', label: 'Let it go', text: `"Thank you," she says, and she means it.` },
      ],
    },
    {
      id: 'anca.letter',
      text: [
        { if: [has('letter_unsent')], t: `"I put it in Bunica's drawer so I'd stop looking at it." She turns the envelope over. "It's to my mother. I wrote it in September, the night I printed the dam."` },
        { t: `"In September I printed the dam and got the hill." She says it to the lamp, not to you. "That night I wrote to my mother. Don't come up for the plums this year. Don't come at all."` },
      ],
      choices: [
        { id: 'sept_told', label: 'Ask why she never posted it', goto: 'anca.letter2',
          text: `"Because I'd have had to explain why." She laughs once, without any fun in it. "A hill on a photograph. So I told nobody. Not Mamă, not the village. I told the goat."`,
          fx: [note('anca.letter'), bondUp('anca', 5), tense(3), remember('anca', 'She told you about the letter she never posted.')] },
      ],
    },
    {
      id: 'anca.letter2',
      text: `"The whole valley down there, and I had a print that said something was wrong." She looks at you to see whether you hate her for it.`,
      choices: [
        { label: 'Tell her nobody would have listened', fx: [bondUp('anca', 3)],
          text: `"No. They wouldn't have." She breathes out. "It doesn't help as much as you'd think. Thank you anyway."` },
        { label: 'Ask whether her mother came up', fx: [st('mind', 2)],
          text: `"She hadn't come by the fourteenth. Her knee, I expect; she'd been complaining about it all summer." Anca almost smiles. "That was luck. Not me. I want that clear."` },
        { label: 'Give the letter back to her', if: [has('letter_unsent')],
          text: `She folds it along the old creases and puts it in her shirt pocket. "I'll post it when the trains run again," she says. "It'll still be true."`,
          fx: [take('letter_unsent'), bondUp('anca', 4), remember('anca', 'You gave her back the letter she never posted.')] },
      ],
    },

    // ---- her father's map
    {
      id: 'anca.desk',
      text: `She takes out a folded sheet: printed, official, contoured, with her father's initials in one corner. Where every other map shows trees, this one shows a round clearing, very near your cabin.`,
      choices: [
        { label: 'Take the map',
          text: `"He surveyed it in 1952, and they pulped the edition. That's the only copy." She keeps hold of it a moment longer. "Don't go there alone. I mean it. Take anyone."`,
          fx: [give('surveyor_map'), set('got_surveyor_map'), bondUp('anca', 6), tense(5), note('anca.map'),
            remember('anca', `She gave you her father's map and begged you not to go alone.`)] },
      ],
    },

    // ---- the shop in the village, with her as your companion
    {
      id: 'anca.shop', kind: 'village',
      text: `FOTO DOBRE, in gold on black. The shop bell still works, and Anca flinches at it. Dust, a painted backdrop of a lake, a posing chair. "Back room," she says. "Talk to me while I look."`,
      choices: [
        { label: 'Talk to her while she looks', time: 30,
          text: `You read out the labels on the drawers: baptisms, class of '57, the mill. She finds the crate under a dust sheet, forty plates packed in sawdust, and holds one up to the window. "Oh," she says. "Oh, Tată."`,
          fx: [set('anca_plates_found'), bondUp('anca', 10), st('mind', 3), note('anca.plates_found'), remember('anca', `You kept talking while she searched her father's shop.`)] },
        { label: 'Carry the crate for her', time: 30,
          text: `It weighs as much as a child. She walks ahead with a lit lamp, though it's day, and keeps looking back to check on the crate, or on you. You can't tell which.`,
          fx: [set('anca_plates_found'), bondUp('anca', 8), st('rest', -5), note('anca.plates_found'), remember('anca', `You carried her father's plates out of the village.`)] },
        { label: 'Not yet',
          text: `"No. Fine. The light's poor anyway." The light is perfectly good. She pulls the door shut and stands with her hand on the gold letters for a moment.` },
      ],
    },

    // ---- the darkroom at the cabin
    {
      id: 'anca.redlight',
      text: `Under the red lamp she hands you the tongs. In the tray a picture comes up out of the white: you, sitting on her fence, laughing. "I took that when you weren't afraid," she says. "It's rarer than the stag."`,
      choices: [
        { label: 'Kiss her',
          text: `She tastes of coffee and fixer. "Mind the tray," she says against your mouth, and then, "No, never mind the tray." The print goes black in the developer. Neither of you saves it.`,
          fx: [set('romance_anca'), bondUp('anca', 10), st('mind', 10), tense(-8), note('anca.redlight'),
            remember('anca', 'The darkroom, the red lamp, the spoiled print.')] },
        { label: 'Ask to keep the print',
          text: `"It's mine. Get your own." But she pegs it up where you can both see it, and leans on the bench beside you, shoulder to shoulder, while it dries.`,
          fx: [bondUp('anca', 5), st('mind', 5), tense(-4), remember('anca', 'You asked to keep the photograph she took of you.')] },
        { label: 'Hand back the tongs',
          text: `"Right. Yes." She rinses the print briskly and turns it to the wall to dry. "You've a steady hand, anyway. I'll put you on fixer duty." The joke nearly works. She is hurt.`,
          fx: [bondUp('anca', -2)] },
      ],
    },

    // ---- the turning print
    {
      id: 'anca.turning',
      onEnter: [set('anca_turning_print'), note('anca.turning'), tense(8), cue('shadow')],
      text: `From under the liner she takes one print. The village street from above, lit by no lamp you can see. Backs, dozens of them, walking toward the trees. One figure, mid-stride, has turned round to look up at the lens.`,
      choices: [
        { label: 'Ask who it is', goto: 'anca.turning2',
          text: `Before you can lean in, she puts her thumb over the face. "I've looked at it every night since. I know who I think it is." The thumb stays where it is. "Ask me when you already know."`,
          fx: [st('mind', -4), remember('anca', 'She showed you the print, and kept her thumb over the face.')] },
      ],
    },
    {
      id: 'anca.turning2',
      text: `She keeps the print flat on the bench, under her hand.`,
      choices: [
        { label: 'Ask where she took it from',
          text: `"The loft over the bakery. I'd gone down for chemicals and stayed the night. The bread ovens were lit below me." She doesn't look up. "I couldn't hear my own shutter. I thought, if I keep looking through the glass, I'm not in it."`,
          fx: [st('mind', -3), bondUp('anca', 4), remember('anca', 'She told you she photographed the walking from the loft over the bakery.')], goto: 'anca.turning3' },
        { label: 'Let her put it away',
          text: `She slides it back under the liner and sets the tray on top. Her hands are steady, but she is relieved to have it out of sight.` },
      ],
    },
    {
      id: 'anca.turning3',
      text: `"One of them heard it anyway," she says. "In all that silence, one of them heard the shutter, and turned round."`,
      choices: [
        { label: 'Let her put it away',
          text: `She slides it back under the liner and sets the tray on top. Her hands are steady, but she is relieved to have it out of sight.` },
      ],
    },
    {
      id: 'anca.thumb',
      text: `She holds the print near the lamp. Then she lifts her thumb. The figure turning round to look up at the lens has your face.`,
      choices: [
        { label: 'Ask how long she has known',
          text: [
            { if: [flag('anca_no_photo')], t: `"Since you climbed my ladder and kept your face out of the light. I'd seen enough of it." She touches the print. "I wanted you to get there yourself. It isn't a thing you can be told."` },
            { t: `"Since the first time your face came up in my tray. I knew it from this." She touches the print. "I wanted you to get there yourself. It isn't a thing you can be told."` },
          ],
          fx: [note('anca.thumb'), bondUp('anca', 6), st('mind', -3), remember('anca', 'She lifted her thumb. The one who turned round was you.')] },
        { label: 'Look at the print for a long time',
          text: `One foot still on the cobbles, your head turned up toward the bakery loft and the lens. Everyone else has their back to the camera. Anca lets you look for as long as you want.`,
          fx: [note('anca.thumb'), st('mind', -5), tense(4), remember('anca', 'She lifted her thumb. The one who turned round was you.')] },
      ],
    },
  ],
};

export const encounters: Encounter[] = [
  // the fire burns low in the night, with no lamp in the window: she cannot do the dark
  {
    id: 'anca.dark', trig: 'night', cat: 'human', beats: ['unease'], w: 7, cd: 2,
    when: [npcIs('anca', 'home'), fire('<=', 8), noflag('window_lamp_lit')],
    text: [
      { if: [woke()], t: `You wake to the scratch of a match. The fire is down to a few red coals. Anca is sitting up at the table, lighting candle stubs one from another. Her hands are quick and not quite steady.` },
      { t: `The fire has burned down to a few red coals. Anca gets up and sits at the table, lighting candle stubs one from another. Her hands are quick and not quite steady.` },
    ],
    choices: [
      { label: 'Get up and build up the fire', if: [woke()], needs: [hasTag('wood')], hint: 'There is no wood within reach.', time: 20,
        text: `You rake the coals together and feed them until the flames stand up and the walls come back. She blows out the stubs one by one, saving them. "Thank you. I know it's stupid." You tell her it isn't.`,
        fx: [takeTag('wood'), fireAdd(15), bondUp('anca', 3), tense(-3), stamp('anca_fire_night'), sleepOn()] },
      { label: 'Build up the fire', if: [awake()], needs: [hasTag('wood')], hint: 'There is no wood within reach.', time: 20,
        text: `You rake the coals together and feed them until the flames stand up and the walls come back. She blows out the stubs one by one, saving them. "Thank you. I know it's stupid." You tell her it isn't.`,
        fx: [takeTag('wood'), fireAdd(15), bondUp('anca', 3), tense(-3), stamp('anca_fire_night')] },
      { label: 'Tell her it is only dark',
        text: [
          { if: [woke()], t: `"Only." She laughs once. "You were asleep. You didn't see the corner by the door get deeper." She sits with her back to the wall until it gets light. The stubs don't last that long.` },
          { t: `"Only." She laughs once. "You weren't watching the corner by the door. It got deeper." She sits with her back to the wall until it gets light. The stubs don't last that long.` },
        ],
        fx: [inc('anca_dark'), bondUp('anca', -5), st('mind', -2), tense(4), sleepOn(0.6)] },
      { label: 'Pretend to be asleep', if: [woke()],
        text: `Matches, one after another. Her breathing, counted. Once she whispers, "Are you awake?" to test you. You don't answer. In the morning she is polite to you, and nothing more.`,
        fx: [inc('anca_dark'), bondUp('anca', -3), st('mind', -3), sleepOn(0.5)] },
      { label: 'Leave her to her candles', if: [awake()],
        text: `You stay where you are and say nothing. She lights stub after stub and doesn't ask you for anything. In the morning she is polite to you, and nothing more.`,
        fx: [inc('anca_dark'), bondUp('anca', -3), st('mind', -2)] },
    ],
  },
  // a quiet morning: her prints of the place, drying on a line
  {
    id: 'anca.line', trig: 'cabin', cat: 'quiet', beats: ['comfort', 'curiosity'], w: 3, cd: 9,
    when: [npcIs('anca', 'home'), phase('morning', 'afternoon')],
    text: `Anca has strung a cord across the room and pegged prints along it to dry: the woodpile, the door, smoke going straight up from the chimney. Ordinary things, each one looked at properly.`,
    choices: [
      { label: 'Look along the line', time: 10,
        text: `One is the cabin, taken from the trees: small and square, with a light in the window. "That's what they see," Anca says behind you. "Whoever's out there. I thought you should know it looks kind."`,
        fx: [st('mind', 7), tense(-5), bondUp('anca', 2)] },
      { label: 'Ask which one is her favourite',
        text: `She points to a blur: your hand, reaching into the woodpile. "That one. It's out of focus because you moved. Everything else in this valley holds still for the camera." She unpegs it and keeps it.`,
        fx: [st('mind', 5), tense(-4), bondUp('anca', 3)] },
    ],
  },
  // on the farm lane at night: her house, every window lit
  {
    id: 'anca.window_lamp', trig: 'travel', cat: 'human', beats: ['comfort', 'relief'], w: 3, cd: 8,
    route: ['road', 'water'],
    when: [leg('any', 'farm'), any(all(npcIs('anca', 'met'), not(npcIs('anca', 'guest'))), npcIs('anca', 'gone')), bond('anca', '>=', 10), afterDark()],
    onEnter: [cue('lightfar')],
    text: `Across the dark fields stands the Dobre farmhouse with every window lit. One light moves from room to room. Anca is doing her rounds.`,
    choices: [
      { label: 'Stop a moment and watch',
        text: `The moving light reaches the last window and stops there. She can't see you from that far. All the same, a hand comes up in the lamplight, just in case. You walk on feeling better.`,
        fx: [st('mind', 5), tense(-5)] },
      { label: 'Keep walking',
        text: `You keep the lit house in sight for a mile. Out here it is the one thing that looks the same every time you check.`,
        fx: [st('mind', 3), tense(-3)] },
    ],
  },
];

export const journal: JournalEntry[] = [
  { id: 'anca.prints', tab: 'question', title: 'Nine smokes',
    text: `Anca's photograph of the ridge, taken three weeks before the Hush, shows nine columns of smoke. The map shows five farms, and she has walked it: there are five.` },
  { id: 'anca.hill', tab: 'question', title: 'A hill behind the dam',
    text: `Anca photographed the dam in September, and on the print there is a hill behind it. There is no hill there. She ground the lens herself.` },
  { id: 'anca.camera', tab: 'object', title: `Anca's rules`,
    text: `Brace on something and breathe out. Photograph just to the left of what frightens you. Never at night. Eleven frames, and she wants the camera back.` },
  { id: 'anca.stag', tab: 'question', title: 'The second shape',
    text: `Anca developed my frame of the stag. Further back in the trees there is a second pale shape. I saw only one.` },
  { id: 'anca.hush_view', tab: 'question', title: 'An exposure',
    text: `Anca had a long exposure running on the night of the Hush. The plate came out nine minutes too dark. She thinks something out there had its shutter open.` },
  { id: 'anca.father', tab: 'person', title: 'Old Dobre',
    text: `Anca's father was a surveyor's assistant, then the village photographer for forty years. He filed half of what he photographed under "spoiled".` },
  { id: 'anca.plates', tab: 'place', title: 'Foto Dobre',
    text: `A crate of her father's glass plates is in the back room of his shop in the village. Anca will go, but not alone.` },
  { id: 'anca.plates_found', tab: 'object', title: 'Forty plates',
    text: `We found the crate under a dust sheet in the shop: forty glass plates in sawdust. Anca held one up to the window and said, "Oh, Tată."` },
  { id: 'anca.plates_printed', tab: 'fact', title: 'The hill, in 1931',
    text: `Her father photographed the dam in 1931, and the hill that is not there is on his plate too. He wrote "spoiled" on it.` },
  { id: 'anca.map', tab: 'object', title: 'The pulped edition',
    text: `Anca's father surveyed the valley in 1952, and the edition was pulped. His copy shows a round clearing near my cabin that no other map has. She begged me not to go alone.` },
  { id: 'anca.turning', tab: 'question', title: 'The one who turned round',
    text: `Anca photographed the villagers walking on the night of the Hush. In the print one figure has turned round to look up at the lens. She keeps her thumb over the face.` },
  { id: 'anca.redlight', tab: 'person', title: 'Under the red lamp',
    text: `Anca photographed me once when I was not afraid. She says that is rarer than the stag. We let the print spoil.` },
  { id: 'anca.letter', tab: 'person', title: `Anca's letter`,
    text: `The unsent letter in the Dobre cupboard is Anca's, to her mother. She wrote it in September, the night she printed the hill, and never posted it because she would have had to explain why.` },
  { id: 'anca.thumb', tab: 'fact', title: 'Under her thumb',
    text: `Anca lifted her thumb from the print. The figure on the village street, turning round to look up at the lens, is me.` },
];
