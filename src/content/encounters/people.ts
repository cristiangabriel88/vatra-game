import type { Choice, Encounter, JournalEntry, Text } from '../../engine/types';
import {
  all, any, armed, awake, bondUp, cue, cure, day, daylight, discover, dmg, fire, flag, give, has, hasTag, inc, injured,
  later, learn, leg, loot, mark, noflag, not, note, npc as npcIs, phase, residents, season, set, sleepOn, snd, st,
  takeTag, tense, up, v, woke, wx,
} from '../../engine/dsl';

// Strangers met on the road or at the door: not the twelve named people. All flags here start with `people_`.
// Read in another file: `people_has_dog` (dorin.ts). Read from other files: `radu_version`, `lia_named`.
// Word gets round: whoever you helped tells others. `people_watcher_fed`, `people_deserter_helped`,
// `people_doctor_helped` and `people_watcher_chased` change what the hungry pair say at your door.

/** Enough light to see a face, or a thing on the ground. */
const lit = phase('dawn', 'morning', 'afternoon', 'dusk');

// ---- choices offered at more than one step of the same meeting

/** What the doctor will take for what he knows: offered at once, or after he talks about the Hush. */
const doctorOffers: Choice[] = [
  { label: 'Give him something for pain', if: [injured()], needs: [hasTag('painkiller')], hint: 'Tablets, or willow-bark tea.', time: 30,
    text: `He pockets it and goes over you carefully in the light. "You're less well than you think." He cleans you up, then teaches you two things: tallow and pine resin warmed into a healing cream, and charcoal ground fine for a bad stomach.`,
    fx: [takeTag('painkiller', 1), learn('make_salve'), learn('charcoal_powder'), st('health', 8), st('mind', 3), set('people_doctor_helped'), later('people.doctor_back', 6)] },
  { label: 'Give him something for pain', if: [not(injured())], needs: [hasTag('painkiller')], hint: 'Tablets, or willow-bark tea.', time: 20,
    text: `He holds it as if it were gold, and pays for it with two things: tallow and pine resin warmed into a healing cream; charcoal ground fine for a bad stomach. "Peasants knew it. We wrote it down and took the credit."`,
    fx: [takeTag('painkiller', 1), learn('make_salve'), learn('charcoal_powder'), st('mind', 3), set('people_doctor_helped'), later('people.doctor_back', 6)] },
  { label: 'Give him a meal', needs: [hasTag('meal')], hint: 'Something cooked.', time: 20,
    text: `He eats standing up, fast. "Willow, the inner bark. Simmer it, never boil it. For fever and for pain. It's all aspirin ever was." He writes the dose on your wall in pencil so you won't forget it.`,
    fx: [takeTag('meal', 1), learn('willow_tea'), mark('pencil'), st('mind', 2), set('people_doctor_helped'), later('people.doctor_back', 6)] },
  { label: 'Tell him you have nothing to spare',
    text: `"No. Nobody has." He isn't angry about it. He writes something in a small notebook, then walks on down the clearing toward the next smoke.`,
    fx: [st('mind', -2)] },
];

/** What you can do about the boy in the army tunic, before or after he tells you why he ran. */
const deserterFeed: Choice = {
  label: 'Give him food and point him down to the village', needs: [hasTag('preserved')], hint: 'Food that travels: dried, smoked or preserved.',
  text: `He eats fast, watching you the whole time. Then he unbuckles the compass from his wrist. "Take it. It's army property. I'm not." He shoulders the rifle and goes downhill, the way you pointed.`,
  fx: [takeTag('preserved', 1), give('compass'), st('mind', 4), set('people_deserter_helped')],
};
const deserterLeave: Choice = {
  label: 'Tell him you saw nothing, and walk on',
  text: `"Thank you. Thank you." He goes back to burying the cap. When you look back, he has dug it up again and is holding it. He doesn't know what to do with it.`,
  fx: [st('mind', 1)],
};
const deserterThreat: Choice = {
  label: 'Tell him deserters get reported', risk: 'uncertain',
  outcomes: [
    { w: 6, mods: [{ if: [armed(2)], mul: 2 }],
      text: `He snatches up the rifle and is off through the brush like a hare. His pack is left by the hole. You go through it: army biscuits, a tin of stew, cigarettes. None of it was worth frightening him.`,
      fx: [give('hardtack', 2), give('canned_stew'), give('cigarettes'), st('mind', -6)] },
    { w: 4,
      text: `He snatches up the rifle and points it at your chest. His hands are shaking. "Then I never saw you either." He backs away into the trees with the rifle on you the whole way, and is gone.`,
      fx: [st('mind', -8), tense(8)] },
  ],
};

/** The carter's dog: offered at once, or after you ask what the dog howls at. */
const dogBuy: Choice[] = [
  { label: 'Buy the dog with something fine', needs: [hasTag('luxury')], hint: 'He wants something fine: tobacco, coffee, something sweet.',
    text: `The carter unties the rope and walks off without looking back at the dog. It costs him. The dog watches him out of sight, then turns round and sniffs your boots very thoroughly.`,
    fx: [takeTag('luxury', 1), set('people_has_dog'), st('mind', 8), tense(-6), note('people_dog')] },
  { label: 'Offer him meat for the dog', needs: [hasTag('meat', 2)], hint: 'Two pieces of meat might do it.',
    text: `"Meat. Yes. That's fair: he'd only have eaten it anyway." He laughs at his own joke, briefly. The dog is yours. It leans its whole weight against your leg.`,
    fx: [takeTag('meat', 2), set('people_has_dog'), st('mind', 8), tense(-6), note('people_dog')] },
];
const dogRefuse: Choice = {
  label: 'Tell him you cannot feed a dog',
  text: `"No. Who can?" He tugs the rope. The dog goes with him as far as the edge of the clearing, then sits down and won't move. The carter has to carry him. You watch them for a long way.`,
  fx: [st('mind', -3)],
};

/** Checking the door in the night, with the fitted bar or with the plank. */
const checkDoor: Text = [
  { if: [flag('door_barred'), up('door_bar')], t: `The bar is down in its brackets. Outside the window nothing moves. The dog watches you check it twice, then puts his chin back on his paws.` },
  { if: [flag('door_barred')], t: `The plank is still wedged under the latch. Outside the window nothing moves. The dog watches you check it twice, then puts his chin back on his paws.` },
  { if: [up('door_bar')], t: `The door is not barred. You drop the bar into its brackets. Outside the window nothing moves. The dog watches you, then puts his chin back on his paws.` },
  { t: `The door is not barred. You wedge a plank under the latch. Outside the window nothing moves. The dog watches you, then puts his chin back on his paws.` },
];

export const encounters: Encounter[] = [
  // ============================================================ The invited guest
  // Whether he told the truth is decided when you choose (`people_guest_honest`); the follow-up shows which.
  { id: 'people.invited_guest', trig: 'cabin', cat: 'human', beats: ['unease', 'suspense'], w: 6, once: true, visit: 'door',
    when: [residents('>=', 1), day('>=', 9), daylight()],
    text: `A man with a bedroll stands at the bottom of the clearing, smiling as if he is expected. "I was told to come up. Told there was room." He gives a name: the name of someone who lives here with you.`,
    door: `A man of about forty with a bedroll tied across his back. His coat is patched at the elbows. His hands are empty, and he is smiling at the house.`,
    choices: [
      { label: 'Fetch the one he names', goto: 'people.invited_denial',
        text: `They come to the door drying their hands. They look at him, then at you. "I've never seen this man in my life."` },
    ],
    sub: [
      { id: 'people.invited_denial',
        text: `"At the spring by the church, the first week," the man says gently. "You said: if it gets bad, come up to the house." The one he named shakes their head. You can't tell which of them is lying.`,
        choices: [
          { label: 'Believe him, and give him a corner',
            outcomes: [
              { w: 5, text: `He thanks you both the same, warmly, as if nothing had been said. The one he named doesn't speak to you for the rest of the day.`,
                fx: [set('people_guest_in'), set('people_guest_honest'), later('people.invited_proof', 3), tense(3)] },
              { w: 5, text: `He thanks you both the same, warmly, as if nothing had been said. The one he named doesn't speak to you for the rest of the day.`,
                fx: [set('people_guest_in'), later('people.invited_proof', 3), tense(3)] },
            ] },
          { label: 'Believe the one who lives here, and send him on',
            outcomes: [
              { w: 5, text: `"I understand. People forget what they say when they're frightened." He shoulders his bedroll and goes without a hard word. A hard word would have been easier to take.`,
                fx: [set('people_guest_out'), set('people_guest_honest'), later('people.invited_proof', 4), st('mind', -2)] },
              { w: 5, text: `"I understand. People forget what they say when they're frightened." He shoulders his bedroll and goes without a hard word. A hard word would have been easier to take.`,
                fx: [set('people_guest_out'), later('people.invited_proof', 4), st('mind', -2)] },
            ] },
          { label: 'Put him in the woodshed, and decide later',
            outcomes: [
              { w: 5, text: `"A shed is a palace." He seems to mean it. Nobody is happy with this. That night you hear him moving about in the woodshed, and you lie awake a long time.`,
                fx: [set('people_guest_shed'), set('people_guest_honest'), later('people.invited_proof', 3), tense(4)] },
              { w: 5, text: `"A shed is a palace." He seems to mean it. Nobody is happy with this. That night you hear him moving about in the woodshed, and you lie awake a long time.`,
                fx: [set('people_guest_shed'), later('people.invited_proof', 3), tense(4)] },
            ] },
        ] },
    ] },

  { id: 'people.invited_proof', trig: 'cabin', cat: 'human', beats: ['discovery', 'relief', 'unease'], w: 0, once: true, expire: 10,
    when: [daylight(), residents('>=', 1)],
    text: [
      { if: [flag('people_guest_honest')], t: `The one the man named comes to you and can't look you in the eye. "I did say it. At the spring. I was afraid you'd think I had given your house away, so I lied to his face."` },
      { if: [flag('people_guest_in')], t: `The man's corner is empty. His bedroll has gone, and so has he. He swept the corner before he left.` },
      { if: [flag('people_guest_shed')], t: `The woodshed is empty. The latch has been lifted from the inside, and the man has gone.` },
      { t: `A woman from the farms down the valley stops at the edge of the clearing. "Did a soft-spoken man with a bedroll come here? He said our son had asked him up. Our son never met him. He left with our hens."` },
    ],
    choices: [
      // he told the truth
      { label: 'Tell him you know now that he told the truth', if: [flag('people_guest_honest'), flag('people_guest_in')],
        text: `He nods. "It's easier to be called a liar than to be one." He spends the next two hours on your roof, nailing down loose boards. Then he shoulders his bedroll and goes.`,
        fx: [dmg('roof', 15), st('mind', 6), tense(-5)] },
      { label: 'Go out to the woodshed and bring him in', if: [flag('people_guest_honest'), flag('people_guest_shed')],
        text: `The woodshed is swept and empty. He has split a stack of logs for you and chalked one word on the door: MULȚUMESC. Thank you. He didn't wait to be proved right.`,
        fx: [give('birch_log', 6), st('mind', 2)] },
      { label: 'Say nothing about it', if: [flag('people_guest_honest'), flag('people_guest_out')],
        text: `You sent a man away on the word of someone too ashamed to tell the truth. You both know it now. For a long time the house is quieter, and everyone in it more careful.`,
        fx: [st('mind', -8)] },
      // he lied
      { label: 'See what he took', if: [noflag('people_guest_honest'), flag('people_guest_in')],
        text: [
          { if: [any(hasTag('preserved'), hasTag('tinned'))], t: `He took some of your food that keeps, and nothing else. The one he named says nothing about it. They were right, and they let it go.` },
          { t: `There was nothing worth his taking. He took his bedroll and went. The one he named says nothing about it. They were right, and they let it go.` },
        ],
        fx: [takeTag('preserved', 1), takeTag('tinned', 1), st('mind', -6), tense(4)] },
      { label: 'Count the logs', if: [noflag('people_guest_honest'), flag('people_guest_shed')],
        text: [
          { if: [hasTag('log')], t: `He has taken an armful of your dry logs, and nothing else. He lifted the latch from inside, carefully, so as not to wake you.` },
          { t: `There were no dry logs for him to take, so he took nothing. He lifted the latch from inside, carefully, so as not to wake you.` },
        ],
        fx: [takeTag('log', 3), st('mind', -2)] },
      { label: 'Tell the one he named', if: [noflag('people_guest_honest'), flag('people_guest_out')],
        text: `They let out a long breath. "You took my word over his." That evening they carry your share of the water without being asked.`,
        fx: [st('mind', 6), tense(-5)] },
    ] },

  // ============================================================ Two versions of the night
  { id: 'people.two_versions', trig: 'cabin', cat: 'human', beats: ['curiosity', 'suspense'], w: 7, once: true,
    when: [flag('radu_version'), npcIs('lia', 'home')],
    text: [
      { if: [flag('lia_named')], t: `You tell Lia what Radu saw from the halt that night: the red lamps on the ridge masts went out a full minute before the silence. She shakes her head. "After. They went out after. I was looking straight at the board."` },
      { t: `You tell Maria what the signalman saw that night: the red lamps on the ridge masts went out a full minute before the silence. "After," she says, too fast. "They went out after." Then she adds: "So I heard."` },
    ],
    choices: [
      { label: 'Side with the signalman',
        text: `"A railwayman and his clock." She turns away to the window. "Fine. He would know." She doesn't think so, and she is hurt that you took his word over hers.`,
        fx: [bondUp('lia', -5), inc('lia_trust', -1)] },
      { label: 'Side with her',
        text: `She looks surprised, then wary. "Thank you." But the lamps went out before or after, and they cannot both be right. She knows you chose her over his clock, and she is grateful.`,
        fx: [bondUp('lia', 5), inc('lia_trust')] },
      { label: 'Open the signal log between you', needs: [has('signal_log')], hint: 'A written record would settle it.',
        text: [
          { if: [flag('lia_named')], t: `Radu's tidy hand: "02:59. Ridge mast lamps out." Then the 03:09, written out for eleven pages. She reads the first line twice. "Before. So it started upstream of us." Her voice shakes. "Then it wasn't only my hand."` },
          { t: `Radu's tidy hand: "02:59. Ridge mast lamps out." Then the 03:09, written out for eleven pages. She reads the first line twice. "Before," she says. "Then it wasn't..." She stops. She has said more than she meant to.` },
        ],
        fx: [bondUp('lia', 6), inc('lia_trust', 2), note('people_two_versions'), st('mind', 3)] },
      { label: 'Let it lie',
        text: `You say they may both be right. Neither of you believes it, and neither of you says so.`,
        fx: [tense(2)] },
    ] },

  // ============================================================ The child on the path
  { id: 'people.child', trig: 'travel', cat: 'human', beats: ['curiosity', 'unease', 'comfort'], w: 5, once: true,
    route: ['forest', 'road'], when: [day('>=', 4), daylight()],
    text: `A girl of about seven stands in the path holding a man's pipe in both fists. "Have you seen my tataie? He went out to see why the dog stopped barking. He said stay by the stove. The stove went out."`,
    choices: [
      { label: 'Walk her down to the village', time: 90,
        text: [
          { if: [npcIs('petra', 'met')], t: `She holds your sleeve, not your hand, the whole way. At the school Petra looks at her once and says a surname. The girl nods. "Present, then," Petra says, and puts the kettle on.` },
          { t: `She holds your sleeve, not your hand, the whole way. At the first house on the village road there is smoke, and an old woman takes her in without asking anything. The girl keeps the pipe.` },
        ],
        fx: [set('people_child_walked'), st('rest', -8), st('mind', 6), later('people.child_thanks', 5)] },
      { label: 'Give her something to eat and point the way',
        needs: [hasTag('fruit')], hint: 'An apple, a few berries: something a child could eat walking.',
        text: `She eats it without taking her eyes off you. "Follow the road down. Keep the stream on your left." She says it back to you exactly, like a lesson, and goes. She looks very small by the time she is out of sight.`,
        fx: [takeTag('fruit', 1), set('people_child_pointed'), st('mind', -2), later('people.child_thanks', 5)] },
      { label: 'Tell her you have not seen him',
        text: `"Oh." She thinks about it. "Then I'll ask the next one." She steps off the path to let you by, politely, as she was taught.`,
        fx: [st('mind', -6), later('people.child_voice', 4)] },
    ] },

  { id: 'people.child_thanks', trig: 'cabin', cat: 'quiet', beats: ['comfort', 'unease'], w: 0, once: true, expire: 8,
    when: [daylight()],
    text: [
      { if: [flag('people_child_walked')], t: `A folded paper has been pushed under your door: a crayon drawing. A house, a fire, a tall person and a small one. The tall one has a great many fingers, to be sure there are enough.` },
      { if: [flag('people_child_pointed'), any(wx('snow', 'blizzard'), season('winter'))], t: `On your windowsill, laid straight, is a man's pipe. It is cold, and the bowl is packed with pine needles. Small footprints in the snow come up to the window and stop. None lead away.` },
      { t: `On your windowsill, laid straight, is a man's pipe. It is cold, and the bowl is packed with pine needles. Nobody knocked. You heard nothing.` },
    ],
    choices: [
      { label: 'Keep the drawing', if: [flag('people_child_walked')],
        text: `You smooth it flat. In one corner an adult has written in pencil, in a round hand: "She asks after you. She is eating."`,
        fx: [give('child_drawing'), st('mind', 6), tense(-4)] },
      { label: 'Put the pipe by the fireplace', if: [noflag('people_child_walked')],
        text: `You tell yourself she reached the village and came back to say thank you. You don't believe it.`,
        fx: [st('mind', -5), tense(4), note('people_pipe')] },
    ] },

  { id: 'people.child_voice', trig: 'travel', cat: 'human', beats: ['unease', 'suspense'], w: 0, once: true, expire: 10,
    route: ['forest', 'road'], when: [lit],
    text: `Round the next bend, a child's voice asks, "Have you seen my tataie?" A man's voice answers, too low to make out. When you come round the bend, there is nobody on the path.`,
    onEnter: [snd('voice'), tense(6)],
    choices: [
      { label: 'Call out to her',
        text: `Nobody answers. On a stone at the edge of the path lies a man's pipe, the bowl packed with pine needles.`,
        fx: [st('mind', -6), tense(4), note('people_child_voice')] },
      { label: 'Walk on quickly',
        text: `You walk on fast and don't look at the trees. Neither voice speaks again.`,
        fx: [st('mind', -4), tense(3), note('people_child_voice')] },
    ] },

  // ============================================================ The doctor
  { id: 'people.doctor', trig: 'cabin', cat: 'human', beats: ['curiosity', 'relief'], w: 5, once: true, visit: 'door',
    when: [day('>=', 8), daylight()],
    text: `A stout man in town shoes comes up the clearing carrying a doctor's bag gone flat. "Avram. District physician. I have forty patients and nothing in this bag but a stethoscope. I'll trade what's in my head."`,
    door: `A stout man of about sixty in a town coat and town shoes, both ruined by the walk up. He carries a doctor's bag and has stopped to get his breath.`,
    choices: [
      { label: 'Ask what he made of the Hush', goto: 'people.doctor_hush',
        text: `"Mass fugue. Hysterical deafness, then ambulatory automatism." He says it firmly, then looks at the trees. "I have a name for everything. A name isn't a cure." He doesn't believe his own diagnosis.` },
      ...doctorOffers,
    ],
    sub: [
      { id: 'people.doctor_hush',
        text: `He turns back to you and taps the flat bag. "So. Is there anything you can spare?"`,
        choices: doctorOffers },
    ] },

  { id: 'people.doctor_back', trig: 'cabin', cat: 'human', beats: ['relief', 'comfort'], w: 0, once: true, expire: 8, visit: 'door',
    when: [daylight()],
    text: `Avram is back at the bottom of the clearing, his bag fatter than before. "A first-aid box in a wrecked lorry on the logging road. Nobody had touched it." He holds out two rolls of bandage. "Your share, for the help."`,
    door: `Avram the doctor, alone, with his bag fuller than last time.`,
    choices: [
      { label: 'Ask him to look at your wound', if: [any(injured('cut'), injured('bite'))], time: 20,
        text: `He sits you on the doorstep and cleans it properly, tutting the whole time, then binds it with one of the new rolls. "Better. Not good. Better." He leaves you the other roll and goes on toward the next smoke.`,
        fx: [give('bandage', 1), cure('cut'), cure('bite'), st('health', 6), st('mind', 3)] },
      { label: 'Take the bandages and thank him',
        text: `"Keep your cuts clean and your feet dry," he says, "and you'll outlive me." He lifts his hat and goes on down toward the next smoke.`,
        fx: [give('bandage', 2), st('mind', 4), tense(-3)] },
    ] },

  // ============================================================ Two brothers and a cart
  { id: 'people.brothers', trig: 'travel', cat: 'human', beats: ['curiosity', 'comfort'], w: 5, once: true,
    route: ['road'], when: [day('>=', 5), lit],
    text: `Two men, plainly brothers, are shouting at each other over a loaded handcart, each with a hand on it. "Down to the railway." "And when Mama comes back to an empty house?" They both turn to you, as if you were a judge.`,
    choices: [
      { label: 'Say the one who wants to leave is right',
        text: `"You see? Even a stranger sees it." The other one lets go of the cart and walks back up the road alone. His brother calls after him twice, by a name from when they were boys. He doesn't turn round.`,
        fx: [st('mind', -3)] },
      { label: 'Say the one who wants to wait is right',
        text: `They turn the cart round without a word. The elder presses a jar of plum jam on you. "For the judge. Mama made it. She'd want it eaten, not kept for her."`,
        fx: [give('jam'), st('mind', 2)] },
      { label: 'Tell them to split the load and each do as he likes',
        text: `They stare at you, appalled. Then they start dividing the blankets, angry and exact, and by the third blanket they are laughing. They go down the valley together, and give you a loaf for the verdict.`,
        fx: [give('bread'), st('mind', 5), tense(-3)] },
      { label: 'Walk on',
        text: `Behind you the argument starts again exactly where it stopped. It is the most ordinary thing you have heard since you woke in the cabin.`,
        fx: [st('mind', 2)] },
    ] },

  // ============================================================ The woman who knows your face
  { id: 'people.recognised', trig: 'travel', cat: 'human', beats: ['unease', 'curiosity'], w: 5, once: true,
    route: ['road'], when: [day('>=', 10), daylight(), leg('any', 'village')],
    text: `A woman carrying two buckets comes round the bend and sees you. She drops the buckets and the water runs across the road. "No," she says. "No. Not you." She backs away with her hand at her throat.`,
    onEnter: [tense(5)],
    choices: [
      { label: 'Stand still and keep your hands where she can see them',
        text: `She stops ten paces off, shaking, and looks at you for a long time. "You came in daylight. You let me look." She breathes out. "Then I'm sorry. I won't say your name out here. Not on the road."`,
        fx: [note('people_knows_face'), st('mind', -4), later('people.recognised_again', 3)] },
      { label: 'Ask who she thinks you are',
        text: `"I know who you are. That's the trouble. I know who you are and where you were going that night." She takes a pinch of something from her apron pocket and throws it at your feet. Salt.`,
        fx: [set('people_recognised_salt'), note('people_knows_face'), st('mind', -7), tense(4), later('people.recognised_again', 3)] },
      { label: 'Pick up her buckets and set them upright',
        text: `She watches you do it. "They don't do that," she says slowly. "They don't do kind things." She takes the buckets back. From her gate she is still watching you, but she has stopped crossing herself.`,
        fx: [set('people_recognised_kind'), note('people_knows_face'), st('mind', -2), later('people.recognised_again', 3)] },
      { label: 'Turn and go another way',
        text: `Behind you the buckets are snatched up, a gate bangs, a bar drops into place. You don't know your own face well enough to say what she saw in it.`,
        fx: [note('people_knows_face'), st('mind', -5)] },
    ] },

  { id: 'people.recognised_again', trig: 'travel', cat: 'human', beats: ['unease', 'comfort'], w: 0, once: true, expire: 14,
    route: ['road'], when: [daylight(), leg('any', 'village')],
    text: [
      { if: [flag('people_recognised_kind')], t: `At the bend where you met the woman with the buckets, a cloth bundle sits on her gatepost. Inside are a heel of bread and a twist of salt: bread and salt, the old welcome. Her door stays shut.` },
      { if: [flag('people_recognised_salt')], t: `At the bend where you met the woman with the buckets, a line of salt has been poured across the road from hedge to hedge. Her shutters are closed. One of them moves as you come near.` },
      { t: `At the bend where you met the woman with the buckets, she is standing at her gate. She sees you, lifts a hand once, and goes back inside.` },
    ],
    choices: [
      { label: 'Take the bread and salt', if: [flag('people_recognised_kind')],
        text: `You put the bundle in your pack. Somebody in this valley remembers you, and wants you to know you are welcome.`,
        fx: [give('bread'), give('salt'), st('mind', 6), tense(-4)] },
      { label: 'Step over the salt', if: [flag('people_recognised_salt')],
        text: `You step over the line. Nothing happens to you. Behind the shutter the curtain drops back. She has seen you cross her salt.`,
        fx: [st('mind', -2)] },
      { label: 'Go round the salt through the hedge', if: [flag('people_recognised_salt')],
        text: `You push through the hedge and round the end of the line. Behind the shutter the curtain drops back. She has seen you go round her salt, and she will not forget it.`,
        fx: [st('mind', -5), tense(3)] },
      { label: 'Lift a hand back', if: [noflag('people_recognised_kind'), noflag('people_recognised_salt')],
        text: `You lift your hand. By the time you lower it, her door is shut. It is something.`,
        fx: [st('mind', 3)] },
    ] },

  // ============================================================ The man who trades only what he has seen
  // He comes back while he has something left to sell: the shrine (if you have not been there), the ash custom
  // (if you do not know it), the warning.
  { id: 'people.informant', trig: 'cabin', cat: 'human', beats: ['curiosity', 'discovery'], w: 3, cd: 18, visit: 'door',
    when: [day('>=', 7), daylight(),
      any(all(noflag('people_info_place'), v('visits_shrine', '<', 1)), noflag('people_info_warning'), noflag('know_custom_ash'))],
    text: [
      { if: [flag('people_informant_seen')], t: `The thin man with no pack is back at the bottom of the clearing, hands in his pockets. "Still selling," he says. "Same price. One good thing for one true thing."` },
      { t: `A thin man with no pack at all stands at the bottom of the clearing. "I carry nothing, so there's nothing to steal. I sell what I've seen. One good thing buys one true thing: tobacco, coffee, something sweet."` },
    ],
    door: `A thin man in a cap, with no pack and no bag. His hands are in his pockets, and he is looking the house over, slowly.`,
    onEnter: [set('people_informant_seen')],
    choices: [
      { label: 'Buy a place', once: true, if: [noflag('people_info_place'), v('visits_shrine', '<', 1)],
        needs: [hasTag('luxury')], hint: 'He wants a luxury: tobacco, coffee, something sweet.',
        text: `"A shrine in the high wood: a roofed cross, a ring of posts, a cell with a cold fireplace. Take the deep path where the little piles of stones are. There's a horn of something black in the cell. I didn't touch it."`,
        fx: [takeTag('luxury', 1), discover('shrine'), set('people_info_place'), st('mind', 2)] },
      { label: 'Buy a custom', once: true, if: [noflag('know_custom_ash')],
        needs: [hasTag('luxury')], hint: 'He wants a luxury: tobacco, coffee, something sweet.',
        text: `"Ash from your own fireplace, laid across the doorstep in one unbroken line. I've seen things stop at a line like that and wait to be asked in. Don't ask them."`,
        fx: [takeTag('luxury', 1), set('know_custom_ash'), note('custom_ash')] },
      { label: 'Buy a warning', once: true,
        needs: [hasTag('luxury')], hint: 'He wants a luxury: tobacco, coffee, something sweet.',
        text: `"Someone is setting wire in the beech wood, knee high, across the paths. And a trader goes round this valley who was old when my grandfather bought braces from him. Buy his needles. Not the other thing."`,
        fx: [takeTag('luxury', 1), set('people_info_warning'), note('people_warning'), tense(2)] },
      { label: 'Tell him you pay for nothing you cannot check',
        text: [
          { if: [flag('people_info_sample')], t: `"Still careful. Good." He touches his cap and goes back down the path.` },
          { t: `"Wise. Then here's one for free, as a sample: your chimney can be seen from the pass. Everyone left in this valley knows this house is lived in." He touches his cap and goes.` },
        ],
        fx: [set('people_info_sample'), tense(3)] },
    ] },

  // ============================================================ The family that will not stop
  { id: 'people.family', trig: 'cabin', cat: 'human', beats: ['unease', 'curiosity'], w: 5, once: true, visit: 'yard',
    when: [day('>=', 6), daylight()],
    text: `A family is crossing the bottom of the clearing: a man, a woman, and a girl on a thin cow. They walk fast with their eyes down. When you open the door, the man holds up his palm to you. He means: stay there.`,
    choices: [
      { label: 'Call out that they can rest here',
        text: `"God keep you," the woman calls, without slowing down. "Not here. Not at that house." The girl turns on the cow to look at your chimney, and her mother turns her back round by the shoulder.`,
        fx: [st('mind', -3), tense(3), note('people_family')] },
      { label: 'Carry water down to them at the bend', needs: [hasTag('water')], hint: 'You have no water to carry.', time: 20,
        text: `Past the bend, out of sight of your roof, they stop and drink gladly. "We mean nothing by it," the man says. He won't say what it is they mean nothing by. They give you some of their sheep's cheese.`,
        fx: [takeTag('water', 1), give('cheese'), st('mind', 1), note('people_family')] },
      { label: 'Ask why not',
        text: `The man keeps walking. It is the girl who answers, clearly. "Because it's the middle one." Her mother puts a hand over the girl's mouth, gently, and they hurry on into the trees.`,
        fx: [tense(5), st('mind', -3), note('people_family')] },
      { label: 'Let them pass',
        text: `They are in the trees within a minute. The cow's bell has been stuffed with rag. A whole family has gone by and you heard almost nothing.`,
        fx: [tense(2)] },
    ] },

  // ============================================================ The watcher
  { id: 'people.watcher', trig: 'cabin', cat: 'human', beats: ['suspense', 'unease'], w: 5, once: true, visit: 'yard',
    when: [day('>=', 11), phase('morning')],
    text: `A man is sitting on a stump at the edge of the trees, facing the cabin. He has a stick across his knees. He isn't doing anything except watching your door.`,
    onEnter: [cue('figure'), tense(5)],
    choices: [
      { label: 'Walk out toward him',
        text: `He stands up when you are halfway, steps back exactly as far as you come forward, and sits down again. He isn't afraid. He is keeping his distance on purpose. At dusk he is still there.`,
        fx: [set('people_watcher_met'), later('people.watcher_note', 1)] },
      { label: 'Leave food on a stump halfway across', needs: [hasTag('preserved')], hint: 'Something to eat that keeps.',
        text: `You set it down and go back inside. An hour later it has gone, and he is back on his stump, chewing and watching. He lifts the stick an inch. It means thank you.`,
        fx: [takeTag('preserved', 1), set('people_watcher_fed'), later('people.watcher_note', 1)] },
      { label: 'Shout at him to clear off',
        text: `He doesn't move or answer. Your voice comes back off the trees thinner than you meant it. He watches until dark, and then there is only the stump.`,
        fx: [set('people_watcher_chased'), st('mind', -3), tense(4), later('people.watcher_note', 1)] },
      { label: 'Watch him from the window', time: 60,
        text: `You watch him through the window for an hour, and he watches the house. He never comes a step closer. When you look again at dusk, he is still there.`,
        fx: [tense(3), later('people.watcher_note', 1)] },
    ] },

  { id: 'people.watcher_note', trig: 'cabin', cat: 'human', beats: ['relief', 'curiosity'], w: 0, once: true,
    when: [phase('dawn', 'morning')],
    text: `The stump at the edge of the trees is empty. When you walk out to it, there is a page under a stone, torn from a record book and written in pencil capitals.`,
    choices: [
      { label: 'Read it', if: [flag('people_watcher_fed')],
        text: `"IT IS A REAL FIRE. I HAD TO BE SURE. SOME ARE NOT. YOU FED A MAN WHO GAVE YOU NO REASON. I WILL SEND THE ONES WHO NEED IT." Folded inside are a dozen matches in waxed paper.`,
        fx: [give('matches', 12), note('people_watcher'), st('mind', 4), tense(-2)] },
      { label: 'Read it', if: [flag('people_watcher_chased')],
        text: `"IT IS A REAL FIRE. I HAD TO BE SURE. SOME ARE NOT. YOU SHOUT LIKE THE LIVING. GOOD. I WILL TELL THEM TO GO ROUND."`,
        fx: [note('people_watcher'), tense(-2)] },
      { label: 'Read it', if: [flag('people_watcher_met')],
        text: `"IT IS A REAL FIRE. I HAD TO BE SURE. SOME ARE NOT. YOU WALKED OUT TO ME. THE OTHER KIND NEVER LEAVE THE HOUSE."`,
        fx: [note('people_watcher'), tense(-2)] },
      { label: 'Read it', if: [noflag('people_watcher_fed'), noflag('people_watcher_chased'), noflag('people_watcher_met')],
        text: `"IT IS A REAL FIRE. I HAD TO BE SURE. SOME ARE NOT. I WATCHED A HOUSE BELOW THE DAM FOR THREE DAYS BEFORE I SAW THAT ITS SMOKE WENT DOWN INSTEAD OF UP."`,
        fx: [note('people_watcher'), tense(-2)] },
    ] },

  // ============================================================ The deserter
  { id: 'people.deserter', trig: 'travel', cat: 'human', beats: ['suspense', 'curiosity'], w: 5, once: true,
    route: ['forest', 'ridge', 'deep'], when: [day('>=', 9), lit],
    text: `A boy in an army tunic with the badges cut off is burying a cap under the leaves. His rifle lies beside him. He hears you and freezes with his hands in the earth. "I'm not anybody. Please. You didn't see a soldier."`,
    onEnter: [tense(4)],
    choices: [
      { label: 'Ask what he ran from', goto: 'people.deserter_story' },
      deserterFeed,
      deserterLeave,
      deserterThreat,
    ],
    sub: [
      { id: 'people.deserter_story',
        text: `"We were the cordon. Orders: nobody comes down out of this valley. Then one night the lieutenant put down his tea and walked up into the trees. So did the sergeant." He swallows. "I was peeling potatoes by the stove."`,
        onEnter: [note('people_cordon'), tense(3)],
        choices: [
          { label: 'Ask where the cordon camped',
            text: `"Just off the valley road, in the birches. Tents, the field kitchen, everything. We left it all." He looks at his boots. "Take what you want. Nobody is coming back for it." Then he picks up his rifle and goes.`,
            fx: [later('people.cordon_camp', 1)] },
          deserterFeed,
          deserterLeave,
          deserterThreat,
        ] },
    ] },

  { id: 'people.cordon_camp', trig: 'travel', cat: 'human', beats: ['discovery', 'unease'], w: 0, once: true, expire: 12,
    route: ['road'], when: [lit],
    text: `Just off the road, in among the birches, three army tents stand with their flaps tied back. A field kitchen sits cold under a tarpaulin. On a folding table a mug still holds a skin of old tea.`,
    choices: [
      { label: 'Look round the camp', goto: 'people.cordon_board' },
      { label: 'Walk on past',
        text: `You don't stop. Whatever happened here is weeks old, and none of your business.` },
    ],
    sub: [
      { id: 'people.cordon_board',
        text: `A slate hangs on a tent pole, chalked in a clerk's hand: "POST 3. NO ONE TO PASS DOWN THE ROAD WITHOUT A PASS SIGNED AT ECOU." Below it, in another hand, written later: "THEY ARE NOT COMING DOWN. THEY ARE GOING UP."`,
        onEnter: [note('people_cordon_camp'), tense(3)],
        choices: [
          { label: 'Search the tents', time: 30,
            text: `Cots, damp blankets, a field radio with its valves smashed. Under one cot is a crate of army biscuits and tins of stew. Somebody packed it to last the winter.`,
            fx: [give('hardtack', 4), give('canned_stew', 2)] },
          { label: 'Leave it all as it is',
            text: `You leave the camp as you found it, with the mug on the table, and walk on.` },
        ] },
    ] },

  // ============================================================ The friendly traveller
  { id: 'people.friendly', trig: 'cabin', cat: 'human', beats: ['unease', 'comfort'], w: 5, once: true, visit: 'door',
    when: [day('>=', 8), daylight()],
    text: `A big smiling man with a sack of tools comes across the clearing, all teeth and questions. How many sleep here? Do you bar the door at night? Where do you keep your dry wood? His eyes keep going to your roof.`,
    door: `A big man with a sack over his shoulder. Trowel handles and a bundle of jointed rods stick out of the top. He is looking up at your chimney, not at the door.`,
    onEnter: [tense(3)],
    choices: [
      { label: 'Answer him honestly',
        text: [
          { if: [residents('>=', 1)], t: `"That many, and she draws like that? May I?" He is up on your roof before you can answer, and into the chimney to the shoulder. He builds chimneys for a living, and nobody has let him fix one in a month.` },
          { t: `"Only you? She draws badly even for one. May I?" He is up on your roof before you can answer, and into the chimney to the shoulder. He builds chimneys for a living, and nobody has let him fix one in a month.` },
        ],
        fx: [dmg('chimney', 20), st('mind', 5), tense(-5)] },
      { label: 'Lie about how many you are and about the door',
        text: `"Six of you? With that chimney?" He is horrified. He spends three hours rebuilding the throat of your chimney for six people, free, and lectures you the whole time.`,
        fx: [dmg('chimney', 12), st('mind', 2), tense(-3)] },
      { label: 'Ask what he wants with your roof', goto: 'people.friendly_ask',
        text: `"Your chimney, friend. Look at the soot staining: she's crying out for help." He beams. "Gavril. Chimneys and fireplaces, three villages. There's nobody left in them who wants me."`,
        fx: [tense(-2)] },
      { label: 'Tell him to keep walking',
        text: `The smile goes out of his face, and what is left is hurt. "As you like. Mind your chimney." He looks up at your roof once more, with real regret, and goes.`,
        fx: [later('people.friendly_after', 3)] },
    ],
    sub: [
      { id: 'people.friendly_ask',
        text: `He is already unpacking a trowel. He badly wants the work.`,
        choices: [
          { label: 'Let him at the chimney',
            text: `Two hours of singing up in the chimney. He comes down black to the eyes and won't take payment. "Last night I lay awake thinking about a job. Do you know what that's worth?"`,
            fx: [dmg('chimney', 20), st('mind', 5), tense(-5)] },
          { label: 'Not today',
            text: `"Another day, then." He packs the trowel away as carefully as he took it out. "Have her swept before long. Promise me that much."`,
            fx: [later('people.friendly_after', 3)] },
        ] },
    ] },

  { id: 'people.friendly_after', trig: 'cabin', cat: 'quiet', beats: ['comfort', 'discovery'], w: 0, once: true, expire: 8,
    when: [daylight()],
    text: `A sheet of brown paper is nailed to your door, and a chimney brush hangs from the same nail. On the paper is a careful drawing of your chimney, cut open down the middle.`,
    choices: [
      { label: 'Take them in and read the drawing',
        text: `An arrow points to a ledge inside the flue: "SOOT SHELF HERE. SHE WILL CHOKE BEFORE WINTER IS OUT. G." You sent him away, and he still came back to warn you.`,
        fx: [give('chimney_brush'), note('people_flue'), st('mind', -2)] },
    ] },

  // ============================================================ The hungry pair
  { id: 'people.hungry', trig: 'cabin', cat: 'human', beats: ['unease', 'comfort'], w: 6, once: true, visit: 'door',
    when: [day('>=', 7), lit],
    text: [
      { if: [flag('people_watcher_fed')], t: `An old man and his daughter stand well back from the door with their hats off. "We won't come in," she says. "A man with a stick told us your fire is real, and that you share. My father hasn't eaten since Tuesday."` },
      { if: [flag('people_deserter_helped')], t: `An old man and his daughter stand well back from the door with their hats off. "We won't come in," she says. "A boy in a soldier's coat told us someone from this house fed him. My father hasn't eaten since Tuesday."` },
      { if: [flag('people_doctor_helped')], t: `An old man and his daughter stand well back from the door with their hats off. "We won't come in," she says. "The doctor told us to try this house. My father hasn't eaten since Tuesday."` },
      { if: [flag('people_watcher_chased')], t: `An old man and his daughter stand well back from the door with their hats off. "We were told to go round this house," she says. "We came anyway. My father hasn't eaten since Tuesday."` },
      { t: `An old man and his daughter stand well back from the door with their hats off. "We won't come in," she says. "Only if there's anything. My father hasn't eaten since Tuesday."` },
    ],
    door: `An old man leaning on a hazel stick, and a woman of about forty holding his arm. They are both thin, and neither of them is carrying anything.`,
    choices: [
      { label: 'Bring them in and feed them', needs: [hasTag('meal')], hint: 'You would need something cooked.',
        text: `He eats very slowly, to make it last. She lets him have most of it and says she isn't hungry. When they go, he holds your hand in both of his and says a blessing so old you only know the tune.`,
        fx: [takeTag('meal', 1), st('mind', 6), tense(-3), set('people_fed_table'), later('people.hungry_gift', 6)] },
      { label: 'Hand something out to them', needs: [hasTag('edible')], hint: 'Anything at all to eat.',
        text: `Whatever it is, he takes it in both hands. She divides it on the spot, the bigger half to him, and they both pretend she hasn't. "God see it," she says. They go off down the path holding each other up.`,
        fx: [takeTag('edible', 1), st('mind', 3), set('people_fed_door'), later('people.hungry_gift', 6)] },
      { label: 'Tell them you have nothing',
        text: [
          { if: [fire('>=', 13)], t: `"No. Well." She puts her father's hat back on for him. They don't argue. As they turn away, neither of them looks up at your chimney, which is smoking.` },
          { t: `"No. Well." She puts her father's hat back on for him. They don't argue. They go back down the path slowly, her arm through his.` },
        ],
        fx: [st('mind', -6), set('people_fed_none'), later('people.hungry_gift', 6)] },
    ] },

  { id: 'people.hungry_gift', trig: 'cabin', cat: 'quiet', beats: ['comfort', 'unease'], w: 0, once: true, expire: 8,
    when: [daylight()],
    text: [
      { if: [flag('people_fed_table')], t: `A sack has been left on your doorstep, tied with a woman's knot. There is no note.` },
      { if: [flag('people_fed_door')], t: `On your doorstep, set out in a row: four washed potatoes and an onion.` },
      { t: `Down the path from the cabin, under a spruce, you find a cold fire ring and two hollows in the needles where two people slept. The old man's stick has been pushed upright into the ground beside it.` },
    ],
    choices: [
      { label: 'Take the sack in', if: [flag('people_fed_table')],
        text: `Things from a farm, and at the bottom a pot of honey with the comb still in it. They must have gone without to fill this.`,
        fx: [loot('farm', 3), give('honey'), st('mind', 6), tense(-4)] },
      { label: 'Take them in', if: [flag('people_fed_door')],
        text: `You fed them once, and they have paid it back with a little over.`,
        fx: [give('potato', 4), give('onion'), st('mind', 4)] },
      { label: 'Take the stick', if: [noflag('people_fed_table'), noflag('people_fed_door')],
        text: `Good hazel, worn dark where his hand held it. It is a useful stick. Every time you pick it up, you think of him.`,
        fx: [give('walking_staff'), st('mind', -6)] },
      { label: 'Leave the stick standing', if: [flag('people_fed_none')],
        text: `Perhaps he will come back for it. You walk back up to the cabin thinking about what you said to them.`,
        fx: [st('mind', -4)] },
    ] },

  // ============================================================ The man selling a dog
  { id: 'people.dog_seller', trig: 'cabin', cat: 'human', beats: ['comfort', 'curiosity'], w: 4, once: true, visit: 'door',
    when: [day('>=', 10), daylight(), noflag('people_has_dog')],
    text: `A carter stops at the bottom of the clearing with a yellow dog on a rope. "Good dog. Barks at the right things. I'd keep him, but he won't go past the dam. He sits down and howls, and I have to get through."`,
    door: `A carter with a yellow dog on a rope. The dog is lying down with its chin on its paws, watching the trees, not the house.`,
    choices: [
      ...dogBuy,
      { label: 'Ask what the dog howls at', goto: 'people.dog_ask',
        text: `"If I knew that, I'd howl too." He scratches the dog's yellow ears. "Animals know where the floor is thin. That's all I'll say within sight of your trees."`,
        fx: [tense(3)] },
      dogRefuse,
    ],
    sub: [
      { id: 'people.dog_ask',
        text: `He holds out the end of the rope. "So. Will you have him?"`,
        choices: [...dogBuy, dogRefuse] },
    ] },

  // Something crosses the clearing in the night (the tripwire bells, if built, rattle first); the dog judges it.
  { id: 'people.dog_night', trig: 'night', cat: 'quiet', beats: ['comfort', 'relief'], w: 3, cd: 14, visit: 'yard',
    when: [flag('people_has_dog')],
    text: [
      { if: [woke()], t: `You wake in the night. The yellow dog has lifted his head from your feet and is looking at the door, ears forward. He doesn't growl. After a full minute he sighs and lays his chin back down.` },
      { t: `The yellow dog is asleep against your feet. He lifts his head and looks at the door with his ears forward. He doesn't growl. After a full minute he sighs and lays his chin back down.` },
    ],
    onEnter: [snd('breath')],
    choices: [
      { label: 'Trust the dog and go back to sleep', if: [woke()],
        text: `If it was anything, he has decided it isn't worth barking at. You turn over and go back to sleep, and you sleep well.`,
        fx: [sleepOn(), st('mind', 4), tense(-6)] },
      { label: 'Trust the dog', if: [awake()],
        text: `If it was anything, he has decided it isn't worth barking at. You let your shoulders drop.`,
        fx: [st('mind', 3), tense(-6)] },
      { label: 'Get up and check the door', if: [woke()],
        text: checkDoor,
        fx: [set('door_barred'), sleepOn(0.8), st('mind', 2), tense(-3)] },
      { label: 'Check the door', if: [awake()],
        text: checkDoor,
        fx: [set('door_barred'), st('mind', 2), tense(-3)] },
    ] },
];

export const journal: JournalEntry[] = [
  { id: 'people_two_versions', tab: 'fact', title: 'Lamps before the silence',
    text: `Radu's signal log puts the ridge mast lamps out at 02:59, a minute before the silence. Whatever started that night started before the station's board, not at it.` },
  { id: 'people_pipe', tab: 'question', title: 'The pipe on the windowsill',
    text: `The girl's grandfather's pipe was left on my windowsill, packed with pine needles. Nobody knocked. Did she ever reach the village?` },
  { id: 'people_child_voice', tab: 'question', title: 'Her voice on the path',
    text: `I left a girl alone on the path, looking for her grandfather. Days later I heard her voice there asking the same thing, and a man's voice answering. Nobody was on the path.` },
  { id: 'people_knows_face', tab: 'question', title: 'A woman knew my face',
    text: `A woman on the village road dropped her buckets when she saw me. She knew who I was, and would not say my name out of doors.` },
  { id: 'people_warning', tab: 'fact', title: 'A bought warning',
    text: `Someone sets wire snares, knee high, across the paths in the beech wood. And the old trader: buy his needles, not the other thing.` },
  { id: 'people_family', tab: 'question', title: 'Not at that house',
    text: `A family crossing the clearing would not stop within sight of the cabin. Their girl called it "the middle one".` },
  { id: 'people_watcher', tab: 'person', title: 'The man on the stump',
    text: `A man watched the cabin for a whole day to make sure my fire was real. He wrote that some are not.` },
  { id: 'people_cordon', tab: 'fact', title: 'The cordon',
    text: `A deserter told me the army kept a cordon round the valley: nobody was to come down out of it. Then one night his lieutenant and his sergeant walked up into the trees.` },
  { id: 'people_cordon_camp', tab: 'fact', title: 'Post 3',
    text: `The cordon's camp stands empty off the road, its orders still on the slate: nobody down without a pass signed at Ecou. Someone added later: "They are not coming down. They are going up."` },
  { id: 'people_flue', tab: 'object', title: 'Gavril\'s drawing',
    text: `The smiling man I sent away built chimneys. He came back and left me a drawing of mine, with a soot shelf marked inside, and a brush to clear it.` },
  { id: 'people_dog', tab: 'object', title: 'The yellow dog',
    text: `Bought from a carter. He barks at the right things, the carter said, and he will not go past the dam.` },
];
