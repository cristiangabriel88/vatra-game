# VATRA content guide

How to write content for the game. All content is data: TypeScript objects built with the helpers in `src/engine/dsl.ts`, typed by `src/engine/types.ts`. Content never contains logic or functions.

Read first: `src/engine/types.ts`, `src/engine/dsl.ts`, `src/content/items.ts` (canonical item ids), `src/content/loot.ts` (loot table names), `src/content/ailments.ts` (injury/illness ids).

## The world (canon: do not contradict)

- **Place.** Valea Tăcută, the Quiet Valley, Carpathians. Romanian names and details (țuică, mămăligă, cojoc, CFR railway). Era is deliberately vague: analog, rural, no phones, no electricity in play.
- **The Hush.** On the night of 14 October all sound stopped for nine minutes, from 03:00 to 03:09. The ridge mast lamps went out at 02:59. When the sound came back, 210 people stood up and walked into the trees. Those sitting by a lit fire stayed (Simion by the vestry stove, Lia with her feet on the paraffin heater, Anca in the loft over the lit bakery ovens). Survivors call it *the Hush* (liniștea). Nobody agrees on why.
  - **Numbers.** 210 walked. Petra's register holds 211 names: the 210, and her own written in at the end. The 03:09 train has eleven carriages.
  - **The gap before day 1.** The player walked with the others, came back on the third day, and kept the cabin's fire for three days, cutting the three old notches and writing the last pages of Toma's journal. Then come weeks nobody can account for, and on day 1 the player wakes with no memory. So on day 1 the Hush is weeks old: people may say "a month", "since October", "weeks".
- **The Listener** (*Cel-ce-Ascultă*). Something old under the forest that attends to sound and to names. Never seen, never described directly. Villagers kept customs rather than explanations.
- **Customs.** (1) Nine hearth fires, never allowed to die: the shrine's fire in the middle is the first (I); the ring is counted sunwise from the tower: tower II, halt III, cemetery IV, village V, farm VI, weir VII, sawmill VIII, and the cabin last, IX. The beams carry these numerals. The hollow is inside the ring, a short walk from the cabin, and belongs to no fire. (2) Never say a person's name outdoors after dark. (3) Three knocks before dawn: never open on the third. (4) A line of ash across thresholds. (5) A bell with no clapper rung at dusk. (6) Salt on the sill for neighbours you do not see.
- **Station Ecou.** A state acoustic research station that drilled a listening shaft and played the forest's own recordings back down it (Reel 9). The mundane human cause, if there is one.
- **The cabin** is the ninth hearth-house. Its locked basement holds the ninth hearthstone.
- **The player** woke in the cabin with no memory of arriving. Truth, discovered late: they lived in the village, walked into the forest during the Hush, and are the only one who came back. Never state this outright before the player has earned it. The player does not know their own name: when someone asks, the player cannot answer.
- **The cabin's rooms.** One room: a stone fireplace (never a stove), a bed, a bench, a table, a shelf, a window, the door. A hatch in the floor leads down to the basement (there is no stair). Outside: the woodpile, a lean-to, the clearing, the path. These exist only once built (upgrades), so a line that mentions one needs the upgrade condition (`up(id)`): the well, the chopping block, the thorn fence, shutters, the fitted door bar (without it the door is wedged with a plank), the herb beam, fire irons, a second bunk, the sleeping loft, the window lamp bracket. Blankets, a kettle, a pan, a broom are items: check them with `has()` before a line uses them.
- **Creatures** (rare; heard and inferred far more than seen):
  - *Pale Stag*: watches from the treeline; will not approach a lit window. Second set of antlers behind it sometimes.
  - *Knockers*: three knocks before dawn. Polite. Take small things and sometimes return them.
  - *The Borrowed*: walkers who came back wearing someone's voice. Call from outside using names they have heard.
  - *Moss-backs*: slow, enormous, mistaken for boulders. Dangerous only if climbed or woken.
  - *The Tall Quiet*: a figure only ever seen standing still. Appears in the Still (windless, birdless weather).
  - *Ember-moths*: grey moths with coal-red eyespots; harmless; gather where a fire will soon go out.
  - **Only when the cabin fire is dead** (see "The cold hearth" below): the *Lodger* (lies down behind you in bed, cold, not breathing, always stays behind you); the *Cold Guest* (thin, grey, coat buttoned wrong, sits by the dead hearth and asks to warm its hands at yours; it keeps what it takes); the *Ash-Mother* (grey hands, then a whole woman of ash, out of the cold grate; hungry for wood and warmth); the *Rime-Writer* (writes a name, the player's, on the inside of the iced glass, a few letters a night); the *Kindred* (the ones who walked during the Hush, drawn to cold houses, asking to sit by a fire). At the last stage the Listener itself comes close: never seen, only felt as silence and attention.
- **Counters.** Firelight, a lit window lamp, salt, an ash line, silence, not naming.

## Tone and style

Plain, with some mood. The reader should never have to decode a sentence.

1. **Say what is there and what happens.** Concrete sights, sounds, smells and textures are welcome. No abstract metaphors or similes that do not describe something physical ("the world is being put away", "it feels borrowed", "like a man saving each step for later"). Weather, fire and houses do not think, want, sulk or wait.
2. **After a quoted line, state the action plainly, and the feeling or intent when it matters.** `He looks away and starts filling his pipe. He is not telling you the truth.` Never make the player decode a gesture ("something in her face eases" becomes "She is relieved").
3. **Every sentence is literally true in the scene:** where you are, what you hold, what time it is, what the weather is, who is present. Use conditions (below) for anything that is not always true.
4. **Labels say exactly what you do:** "Sharpen the knife", not "Do the blade properly". A label that makes someone move in says so: "Ask her to live here".
5. **Dialogue flows.** Each line answers or follows the one before. People greet you, hesitate, ask things back, change the subject, refuse. They talk like people, not like narrators.
6. **Character `desc`:** age, look, manner, in literal terms. "A woman of about fifty in a grey nurse's coat. Short, quick, tired."
7. **Dawn events start in bed, just woken;** the first choice gets you up. **Night events** read correctly whether you were woken (`woke()`) or sitting up (`awake()`).
8. **Short.** Second person, present tense. Each text under 45 words, usually under 30. Split a longer moment into steps.
9. Never explain the supernatural. Let the player wonder. Some things are just a fox. Quiet, warm moments matter as much as fear: at least a third of events should be gentle or neutral. No gore, no jump scares.
10. Speech in double quotes. `*asterisks*` render as italics; use sparingly. British spelling. No emoji. No exclamation marks unless someone is shouting.
11. **Never use em dashes**, anywhere in the project (text, code, comments, docs). Use a comma, colon or full stop; speech that breaks off ends in an ellipsis: "Keep it..." `npm run validate` fails on any em dash.
12. Avoid these habits (the validator lists them): "held breath", "nothing in particular", "going about its business", "a kind of", "the way a ...", "like a man who ...", "somehow", "you find you", "something in her face", "he looks at his hands".

**Reference rewrite.**
- Before: "An hour with nothing owed to it. The stone is on the table, the light is fair, and every edge you own could be better than it is."
- After: "The light is good and the whetstone is on the table. Your knife has gone dull." / `> Sharpen the knife` / "You wet the stone and work the edge in small circles, then long strokes. When you stop, it shaves the hair off your wrist."

**More before and after.**
- "Snow is falling. The world is being put away." becomes "Snow is falling, thick and quiet."
- "Fog. The woodshed is a rumour." becomes "Fog. You can't see the woodshed from the door."
- "An ordinary hunger, going about its business." becomes "A fox, hunting mice along the woodpile."
- "He busies himself with his pipe and lets it take a long time." becomes "He fills his pipe slowly so he doesn't have to look at you. He isn't telling you everything."
- "He scuffs nothing." becomes "He drags his boot along the doorstep where the line would be."

Low-mind variants: a `Text` may be an array `[{ if: [lowMind()], t: '...' }, { t: 'default' }]`. First match wins; the last entry should have no `if`.

Death (`die('cause')`) only as a possible outcome of a choice marked `risk: 'desperate'`, never otherwise.

## Mechanics you can rely on

- **Stats** are 0..100, higher is better: `food`, `water`, `warmth`, `rest`, `mind`, `health`. Typical deltas: mind ±2..12, health −4..−20, warmth ±4..15, rest ±5..15, food/water ±5..30.
- **Tension** (`tense(d)`) −20..+20. Frightening events raise it, comfort lowers it.
- **Time.** `time` on a choice is minutes, and it must match the words: "an hour" is 60. Searching a room 20–40, a hard job 60–120.
- **Phases:** dawn 05–07, morning 07–12, afternoon 12–17, dusk 17–19, evening 19–23, night 23–05. `hour(from, to)` tests the clock hour in [from, to), wrapping past midnight (`hour(23, 5)`); use it for exact times ("just after three": `hour(3, 4)`).
- **Seasons:** `autumn` (days 1–12), `firstsnow` (13–24), `winter` (25–44), `thaw` (from the dawn of day 45, or the dawn after you choose to go on after an ending).
- **Weather:** clear overcast drizzle rain downpour storm mist fog wind gale frost snow blizzard mild still. A line that mentions snow, rain, fog, frost, wind or wet ground needs `wx(...)` or `season(...)` in scope.
- **Items:** `give(id,n)`, `take(id,n)`, `takeTag(tag,n)`, `loot(table)`. Use only ids in `items.ts` and tables in `loot.ts`. What the text says you get, you get; what it says you use, is used.
- **Tool checks** use tags: `hasTag('blade')`, `'chop'`, `'pry'`, `'saw'`, `'dig'`, `'hammer'`, `'light'`, `'rope'`, `'cordage'`, `'lockpick'`, `'cut_metal'`, `'firestarter'`, `'bluelight'`, `'gun'`, `'salt'`, `'log'`. `wearTool(tag)` wears the tool after use. `worn(tag)`: the best tool with that tag is below good condition (sharpening and repair services need it). `armed(n)`: you carry something with weapon value n or more (stand-offs).
- **Injuries/illness:** `hurt(id)` with ids from `ailments.ts` (works for both).
- **Flags** are booleans (`set`, `unset`, `flag`, `noflag`); **vars** are numbers (`inc`, `setv`, `v`). Prefix your own with your file name: `tower_chest_open`. **Every flag you set must be read somewhere** (a later line, a condition, another person's reaction), and every flag you read must be set somewhere: the validator checks both.
- **Days:** `stamp(k)` stores today in var k; `since(k, op, days)` tests the days since (never stamped counts as very long ago). Use them for "come back tomorrow" and "he won't talk about it for two days".
- **Choices.**
  - `if` hides a choice entirely; `needs` shows it greyed out with `hint` when unmet.
  - **No answer twice.** A choice whose answer the player has already read is not offered again, until its answer would be different (a `Text` variant whose condition now holds). This applies to every talk topic, and elsewhere to choices that change nothing (no `fx`, no `time`, no `goto`, no `outcomes`). So a topic with three trust-tier variants comes back exactly when trust reaches the next tier.
  - `once: true` hides a choice after it is picked, for good. Use it for loot, discoveries, one-time events.
  - `daily: true` hides it until the next dawn (rests, shared meals, a ritual).
  - `repeat: true` keeps it offered even after its answer was heard (services: treatment, sharpening, trade, a meal you pay for). A repeat choice must cost something (time, `needs`, a `take`, or a condition such as an injury) and carry `again`: a short text used from the second time on.
  - `id: 'short_key'` names a choice. `once` and `daily` remember a choice by its id, else by its label. In a talk, `said(npc, id)` is true once the topic with that id has been picked: use it to open the next layer. Give an id to every topic another choice depends on.
  - `was: 'old label'`: when you reword the label of a `once` choice that gives something, put the old label here so old saves remember it was taken.
- **Risk.** Any choice that can hurt must carry `risk` and use weighted `outcomes`. Use `mods` so preparation matters: `mods: [{ if: [hasTag('light')], mul: 2 }]` on the good outcome. Rough odds of a bad result: uncertain ≈ 25%, risky ≈ 45%, desperate ≈ 65%. At the cabin, in night events, a well-defended cabin (bar, ash line, lit window lamp, defence upgrades) lowers the odds of the harmful outcomes on its own; `defence(op, n)` lets a text react to it.
- **Journal.** `note('id')` adds an entry. Define your entries in your file's `journal` export; ids prefixed with your file name. Entries are 1–2 sentences, written as the player's own note. Tabs: fact, question, place, person, object.
- **Scene ids are global.** Prefix with your file name: `tower.base`, `ilinca.asks_medicine`.
- **goto.** A scene id, or `'end'` (close the scene; in a person's scenes, close the conversation), or `'leave'` (locations only: begin the walk home).
  - In an **encounter**, a choice with no `goto` ends the encounter after its text.
  - In a **location**, a choice with no `goto` returns to the same node. Every location node needs a way onward or back, and the start node needs a `goto: 'leave'` choice.
  - In a **conversation**, a topic with no `goto` returns to the topic list; a topic with `goto` opens one of the person's own scenes, and a choice there with no `goto` comes back to the topic list.
- **NPC status** conds: `npc(id,'unknown'|'met'|'home'|'gone'|'dead'|'alive'|'known'|'away'|'guest')`. `alive` = not dead. `known` = ever met. `away` = alive and not living at the cabin. `guest` = staying at the cabin for now without living there.
- **NPC effects:** `npcTo(id,'meet'|'guest'|'join'|'leave'|'die')`, `bondUp(id,d)` (bond is −100..100; ±3 small, ±10 large), `remember(id,'short line')` (shown in their memory list), `talk(id)` opens their conversation screen, `trade(id)` opens barter.
  - `npcTo(id, 'guest', days = 1)`: they stay at the cabin for that many nights, eat from the stores at dawn, can be talked to there, and do no work. The stay ends on its own. Use it for "stay tonight".
  - `npcTo(id, 'join')` makes them live at the cabin. Only on a choice whose label says so, and only with `roomFor()` in its `if` or `needs` (beds: two, one more with the second bunk, two more with the sleeping loft).
- **Sleep and the night.** `woke()` / `awake()` tell a night or dawn event whether the player was asleep when it began. `sleepOn(rate = 1)`: when the scene closes, the player goes back to sleep until they would have woken (rest at `rate`; "lie still until light" is `sleepOn(0.5)`); it does nothing if they were awake. `waitUntil(h)`: time passes awake until the next h o'clock ("watch until light" is `waitUntil(6)`).
- **Visual and sound cues:** `cue(id)` ids: `flash` (lightning), `figure` (a still shape at the treeline), `eyes`, `stag`, `knock` (door shudder), `moths`, `shadow`, `bluefire`, `lightfar` (a distant light), `shake`. `snd(id)` ids: `knock3`, `creak`, `bell`, `thunder`, `owl`, `wolf`, `static`, `voice`, `musicbox`, `whistle`, `steps`, `drip`, `crack`, `birds`, `silence`, `train`, `breath`, `scratch`.
- **On display:** `shelf(id)` is true when the item has a place in the cabin (put there by the player, or a resident's keepsake). `has(id)` counts what you carry, and at the cabin what is stored there too; it does not see the shelf.
- **Food items** say how they are taken and what one portion is: `food: { verb: 'smoke', unit: 'a cigarette', ... }`. The verb defaults to drink for the drink category, else eat; the unit defaults to "the <name>". Smoking needs a lit fire or a match or lighter.
- **Light and flame.** `canLight()`: the player can make a flame right now (the fire, a fire steel, the lighter, a match, flint struck on a blade, a lens in clear midday sun, an ember pot); use it wherever a text lights a candle, lamp or fire. `bright(n)`: carrying a working light of at least power n (candle 1, torch or oil lamp 2, storm or carbide lamp 3); put it in `mods` so a dim light raises the bad odds underground: `mods: [{ if: [not(bright(2))], mul: 1.6 }, { if: [bright(3)], mul: 0.6 }]`. `sparky()`: pine is burning in the fire (spits sparks).
- **Weather ahead.** The game plans the next weather in advance. `nextWx(w)` sets what comes next (a forecast that comes true); `forecast()` prints what the sky says is coming, one day further with Petra's weather signs. A follow-up tied to it should use `trig: 'dawn'` with `when: [wx(w)]`.
- **Doubtful notes.** Journal entries made while mind is under 30 are marked unsure: they cannot be linked until confirmed. `unsure()` is true while any are; `confirm()` confirms them (writing in the forester's journal does it).
- **Numbers in text.** `{v:name}` prints a var in digits, `{w:name}` in words up to twenty, `{day}` today's number: `'You count {w:notches} notches.'`
- **Visits.** `visit: 'door' | 'yard' | 'window'` on a night or cabin encounter lets the cabin's defences act on it: the spy-hole or attic lookout adds a look first (write what is seen in the scene's `door` text), tripwire bells and porch stones warn you, closed shutters keep window visits away, the thorn fence keeps wild animals out of the yard, the salt dish and salt glove protect what knockers would take.
- **On the road:** `leg('out' | 'home' | 'any', ...places)`: travelling out, or on the way back home, optionally toward these places. "Smoke from your own chimney" happens only with `leg('home')`.

## The cold hearth

When the cabin fire dies (heat 0, not embers), a clock starts (`src/systems/dark.ts`). The var `dark_stage` holds the stage:

| Stage | Hours dark | Name | What it does |
|---|---|---|---|
| 1 | 2 | The house notices | Mind drains faster, sleep gives half the rest, signs (one-line wrongness) each hour, stage 1 encounters. |
| 2 | 12 | It is inside | Sleep always breaks; the stores are robbed, food spoils, the bar is lifted, marks appear; ordinary cabin events mostly stop. |
| 3 | 24 | The cabin turns on you | Real wounds; you may wake outside; one unkept ring hearth goes out (and one more each further day). |
| 4 | 48 | The Listener comes | Hunted nights: two or three visits a night, each with a desperate choice that can kill and a costly way through. |

Relighting the fire ends the clock at once. It runs while the player is away; coming home then plays a `home` encounter for the stage. People who live at the cabin keep a low fire in while the player sleeps or travels, but never relight a dead one. A run of days with the fire never out (`flame_streak`) calms the nights. Dying in the dark leaves the clock part charged and the `bones` ailment.

Rules for content in `src/content/encounters/dark.ts`:
- `cat: 'dark'`, and `when` always has `fire('<=', 0)` and `v('dark_stage', '>=', n)` (add `v('dark_stage', '<', n)` to keep an early scene out of later stages).
- Most scenes offer "Get the fire going again" (`relight(...)` in that file): it needs a flame and a log, and it ends the dark.
- The writing gets worse by stage: unsettling, then dread, then terror, then nightmare. Wounds may be described plainly here; still no gore for its own sake.
- Stage 4 scenes start with `snd('silence')`. Every choice that can `die(...)` is `risk: 'desperate'`, and every such scene also has a way through that cannot kill: blood on the threshold (`hurt('cut')`), burning a book, a board off the door, giving up food.
- The window ices on the inside: write "ice", not "frost" (frost is weather and needs a weather condition).
- Ailments for this: `frostbite`, `claw` (raked skin), `hollowed` (mind held at 50 until a whole night by a lit fire), `bones` (cold in the bones). Death causes: `taken`, `listened`, `guest`, `ash`.

## When encounters happen

- `cabin`: while awake at the cabin, between 05:00 and 23:00. If the light matters (sun, a view of the clearing, the treeline), add `phase(...)`.
- `night`: between 23:00 and 05:00, either waking the player (`woke()`) or while they sit up (`awake()`). Write both.
- `dawn`: on waking, after a night's sleep that crossed dawn. The player is in bed. A dawn event marked `awake: true` may also come to someone who stayed up (06:00 to 09:00); write it for both.
- `travel` on a route leg (`route: ['water']` etc.; route tags: `forest`, `deep`, `water`, `ridge`, `rail`, `road`, `village`, `marsh`); `forage` when foraging near the cabin; `radio` when the radio is wound.
- `home`: coming home to a cabin whose fire has been dead past the first stage (see "The cold hearth").
- `manual`: only opened by `goto` from another scene.
- **Follow-ups.** `later('encounter_id', days)` queues a follow-up. The target gets the trigger of the moment it belongs to (a knock at night is `night`; something two bends above the sawmill is `travel` with `route`), and `w: 0` so it never comes at random. It plays the first time its trigger fires on or after that day with its `when` true; if that does not happen within `expire` days (default 6), it is dropped.

Encounter fields: `trig`, `cat`, `beats` (which pacing beats it suits), `w` (1–10; rare things 1–2), `cd` days before repeating (default 6), `once`, `when`, `awake` (dawn only), `expire` (follow-ups).

## People

Twelve people, each in `src/content/npcs/<id>.ts`. Every one follows this template.

- **`desc`** in literal terms (age, look, manner).
- **First encounter.** A short tense scene (3 to 6 steps) before any menu: they size you up, you size them up, something is at stake (a door, a rifle, a lie, a wound), and it can go wrong. It ends with the talk screen opening (`talk(id)`), or with them sending you away.
- **`greet`.** The first line of every conversation, a `Text` chosen by state. It must have a first-meeting line (`firstTalk(id)`) and a default. Good variants: trust tier, place, time of day, days since you last talked (`lastTalk(id, '>=', 4)`), things that just happened (you came back hurt, you found their house, it is snowing).
- **Layer 1** (first talks): 2 to 4 topics only. People ask things back. You cannot give your name because you do not remember it; every person reacts in their own way.
- **Layer 2** opens through `said(id, topic)` chains and trust (`bond(id, '>=', n)`): their life, their view of the Hush, what they teach (recipes, customs).
- **Layer 3: secrets open by trust or proof.** The first ask gets a dodge. A follow-up scene offers "Press him" and "Let it go". Pressing works with enough trust, or when you carry the right proof item (`has('glass_eye')`) or know the right fact (a journal flag). Without either, pressing costs trust (`bondUp(id, -4)`), stamps a cooldown (`stamp('bogdan_shut')`), and the topic stays closed for two days (`since('bogdan_shut', '>=', 2)`).
- **Services** (treatment, sharpening, trade, a shared meal, music) are `repeat` (with a cost and an `again` text) or `daily`.
- **Small talk.** One "How are you" style topic with 6 to 10 state variants (weather, food stores, your injury, last night, a newcomer, their goal). Thanks to the no-answer-twice rule it only shows when it has something new to say.
- **Moving in** is always its own conversation with three plain answers: stay tonight (`npcTo(id, 'guest')`), live here (`npcTo(id, 'join')`, with `roomFor()`), not now. A guest night is followed by a morning talk where the question is asked plainly. People with no place of their own (arrivals) lead into this question when their first conversation closes, through `bye`.
- **`bye`.** The way out of a conversation: a list `{ label, if?, text?, fx?, goto? }`, first match wins; default "Leave it there". A `goto` opens one of their scenes instead of closing (for the move-in question).
- Goals, leaving and death keep their story facts. Every flag a person's story sets must change something later: their greeting and trust, other people's reactions, who will move in, the endings.

`ilinca` nurse, first to knock · `bogdan` old forester (Moș Bogdan), found at the hunter's blind · `radu` railway signalman at the halt · `tudora` mother, arrives with her boy Matei (one NPC id; Matei appears in text) · `costin` mechanic and thief, at the sawmill · `anca` photographer at Farmhouse Dobre · `simion` priest (Father Simion) in the village church · `lia` Station Ecou technician who arrives calling herself Maria · `vasile` the pedlar, travelling trader · `dorin` wounded hunter met in the woods · `petra` teacher at the village school · `nobody` a visitor who gives no name.

Location files introduce a resident person like this, and nothing more (their conversation lives in the NPC file):
```ts
{ label: 'Someone is here', if: [npc('radu', 'unknown')], text: '…first sight of him…', fx: [npcTo('radu', 'meet'), talk('radu')] },
{ label: 'Speak with Radu', if: [npc('radu', 'met')], fx: [talk('radu')] },
```

## Story contract (flags, vars and items shared between files)

Flags anyone may test: `know_hearth_houses`, `know_ember`, `know_custom_names`, `know_custom_knock`, `know_custom_ash`, `know_custom_salt`, `know_hush`, `know_station`, `know_listener`, `know_walked`, `know_handwriting`, `know_photo`, `know_clapper`, `know_0309`, `saw_register`, `found_own_house`, `know_ledger`, `basement_open`, `signal_fixed`, `prints_contradict`, `got_surveyor_map`, `got_badge`, `photo_stag`, `answered_voice`, `named_outdoors`.
Hearth flags: `hearth_tower`, `hearth_weir`, `hearth_cemetery`, `hearth_farm`, `hearth_village`, `hearth_halt`, `hearth_sawmill`, `hearth_shrine`. A flag is set only **while that fire burns**, and var `hearths` counts the ones burning now (0..8): it can go down. Var `hcold:<loc>` is 1 once a fire you relit there has burned out (until it is relit): give a hearth room's cold text an `hcold` variant. The table of the ring is `src/content/hearths.ts`.
Other vars: `knocks` (nights the knocking came), `helper` (stage of the Helper chain), `radio` (transmissions heard), `notches` (days cut in the doorframe).

When teaching a custom, set its flag **and** `note()` the shared entry: `custom_names`, `custom_knock`, `custom_ash`, `custom_salt`, `nine_hearths`, `the_hush`, `the_listener`, `station_ecou`, `you_walked`, `hearth_relit` (these shared journal ids already exist; do not redefine them).

**Relighting a hearth-house** (use this exact shape, changing the flag and text):
```ts
{ label: 'Relight the hearth', if: [noflag('hearth_tower')],
  needs: [has('ember_pot'), hasTag('log', 2)],
  hint: 'It wants live embers carried from your own fire, and two good logs.',
  time: 30, text: '…',
  fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_tower'), inc('hearths'),
       st('mind', 10), tense(-10), note('hearth_relit')] }
```
The first time the player sees any cold hearth-house hearth: `set('know_hearth_houses'), note('nine_hearths')`.

**Hearths burn down, and people keep them.** A relit fire has wood for three days. In its room the player can put a log on it (a day more, up to five) and fill an empty clay pot with embers; with no wood left it goes cold at dawn. A person can be asked to keep a fire for good; then it never goes out. All of this is built by `src/content/keepers.ts` from a person's `keeper` entry: do not write these choices by hand.
- `keeper: { pro, ask, agree, line, greet, own?, argue?, if?, fx? }` in the person's file. `own: 'halt'` for people who live at a hearth-house: they keep only that fire and stay home (status stays `met`). Anyone else leaves for the fire they are given (status `keep`, so their `npc(id, 'met')` lines and cabin events stop on their own).
- The question "Ask her to keep one of the hearth fires" appears after four conversations, with trust 10, when at most one ordinary topic is left that the player has never asked, and a lit hearth has no keeper. Add story gates to `if` (an arc still open).
- `argue: '<id>.keep_argue'`: a scene of theirs with arguments. The fitting one, with trust 25, goes to `keep.<id>`; with less, a gentle no; a wrong one costs `bondUp(id, -4)` and `stamp('keep_shut:<id>')` (two days closed).
- Conditions: `keeps(id)` (keeps any fire), `keeps(id, loc)`, `keeps(undefined, loc)` (someone keeps it), `hdays(loc, op, n)` (days of wood left). Effects: `keepAt(id, loc)`, `feedHearth(loc)`. A keeper cannot move in or stay as a guest; only death or a story `leave` ends it, and the fire then has three days of wood.
- A line about a person's own small talk while keeping: put a `keeps(id)` variant first.

**Unique items have exactly one source.** Only give a unique item if this guide assigns it to your file, and guard with `once: true`.

**Proof items** (found things that open a person's secret when carried): `your_photograph`, `register_page`, `id_card`, `letter_unsent`, `clipping`, `timetable`, `print_a`, `stag_photo`, `glass_eye`, `tooth_tin`, `knocker_coin`, `antler_tine`, `wool_clapper`, `station_badge`, `station_memo`.

**Endings** fire with `ending(id)`: `last_train`, `ninth_fire`, `the_walk`, `silent_bell`, `keepers_table`, `what_came_back`, `nothing_in_ash`. Only the file assigned an ending may fire it, behind a clearly final choice label.

## File conventions

Each file exports named constants exactly as assigned (the content index imports them by name):
- Encounter files: `export const encounters: Encounter[]`, optional `export const journal: JournalEntry[]`.
- Location files: `export const location: LocationDef`, optional `journal`, optional `encounters`.
- NPC files: `export const npc: NpcDef`, optional `encounters`, `journal`.

After writing, run `npx tsc --noEmit`, `npm test` and `npm run validate` from the project root, and fix every error in your files (every rule is an error now; `-- --warn` lists them as warnings while you work, `-- --rule=<name>` shows one rule). `npm run explore` walks every encounter, location and conversation a few choices deep and fails on an exception or a stuck screen; `-- --report` writes the choices it never saw offered to `explore-unseen.txt`. Do not edit files you were not assigned.

## Scene rules (the picture)

These hold for the cabin and for every other place, now and for any scene added later.

1. **Visible means real.** A recognisable movable thing (tool, container, furniture, lamp, food, clothing) is painted only when the game state says it is there, and the player can do something with it. Walls, stone, beams, boards, dirt, damp and cobwebs are structure and are always allowed. Nothing is added because it looks nice.
2. **The state is the only source.** `src/scene/derive.ts` turns `GameState` into a scene model. The picture keeps no inventory of its own. Carried things (`pack`, `equip`) are never drawn in a room; stored things (`stash`), displayed things (`cabin.placed`), upgrades, part condition, the bar, the ash line and the fire are.
3. **Amounts show.** A stored resource is drawn in stages by its real count (`stageOf`: none, 1–2, 3–5, 6–10, 11–20, more).
4. **Light comes from sources.** The fire, each lit lamp, the window (day, moon, lightning) and a carried light are separate lights with a position, colour and reach. Never brighten or dim the whole picture. No source at night means dark.
5. **Weather and time stay outside.** They show through windows and in outdoor scenes, and change the light that comes in. Rain never falls across a room.
6. **Traces come from events.** A mark in a room (`cabin.marks`) or a `cue` is set by an encounter or the story, never at random.
7. **Mood.** Abandoned, forgotten, Carpathian, uneasy even with a good fire. Movement is sparse and slow; it stops under reduced motion.

### How a scene is built

- `src/scene/materials.ts` paints surfaces twice: colour and relief. The relief is what lets the light rake across grain and stone.
- `src/scene/objects.ts` holds one painter per kind of thing. Give a new item a class there (and in `classOf` / `SHOW`) before expecting to see it.
- `src/scene/scenes/<place>.ts` paints the structure, decides where things stand, and returns hotspots (`target`, `label`, rectangle) and flame positions.
- `src/scene/engine.ts` repaints only when the model's `signature` changes, then lights the result every frame in `gl.ts`.
- A hotspot's `target` (`fire`, `door`, `window`, `pile:<class>`, `lamp:<item>`, `placed:<index>`) is matched to actions filed with `put(target, …)` in `src/ui/shell.ts`. A hub choice joins a target with `at: 'door'`. Every action must also remain in the side panel.
- In a dev build, F2 (or `?scene`) opens the scene inspector: fire, hour, weather, stores, objects, damage, traces, cues, layers, hotspots, frame time.

- Every place goes through this pipeline: the cabin (`scenes/cabin.ts`), everything out of doors (`outdoor.ts`) and every other interior (`room.ts` and `scenes/rooms.ts`). Painting happens in a worker (`paint.worker.ts`); the page keeps the last picture until the new one is ready.
- In every place, light comes in only where the painting has an opening for it (a window, a door, a gap in the roof), and only as much as the sky outside gives at that hour (`skyLight` in `outdoor.ts`, the same sun and moon the outdoor views use).

### Adding a place out of doors

1. Pick the view. A location is painted under its own id when its `kind` is one only it has; otherwise the kind's generic country (`forest`, `deepforest`, `clearing`, `stream`, `line`, `road`, `ridge`) is used. A scene that stands outside at an indoor place (the headframe, a tunnel mouth) goes in `OUT_SCENES`, and the view of an indoor location with no scene open goes in `OUT_LOCS`.
2. Write `paint<Name>(p)` in `outdoor.ts` and add it to `PAINT`. Build it from the shared pieces (`ridge`, `fir`, `broadleaf`, `bole`, `grass`, `stone`, `pole`, buildings by `put`) at depths `d` from 0 (near) to 1 (the ridge). Set `p.hz` for the horizon, and push into `out.glows` (a lit window, a signal lamp) and `out.smoke` (a chimney) only what the state says is burning.
3. Anything that changes the painting (snow, ice, a hearth relit, a story flag) must be in `OutModel` and in `outSignature`. Hour and weather are not: the light pass reads them every frame.

### Adding a room

1. Give the scene `kind: 'room'` (or `cellar`, `tunnel`, `mine`, `train`; all of these count as shelter). Map its id to a `RoomId` in `ROOMS` in `room.ts`; scenes not listed fall back on `BY_KIND`. If the room has a window or an open door, say what it looks out on in `WINDOW_VIEW`.
2. In `deriveRoom`, add a `case` that pushes short words into `has` (and counts into `n`). A thing that can be taken is in `has` exactly while the choice that takes it is still on offer: use `live(s, scene, label)` and `done(s, scene, label)`, never a flag of the picture's own.
3. In `scenes/rooms.ts`, write the painter and add it to `ROOM`. A room against its back wall starts from `shell()`; a tunnel, a mine level or a passage from `bore()` with `depth()`. Report every light: `out.lamps` for what stands in the room, `out.sky` for each opening, `out.fire` for a lit stove, `out.win` for a window, `out.hand` and `out.deep` for where a carried light is held and how far the dark runs. A place with no source and no opening is black, and stays black.
4. Check it with the inspector (F2): every hour, a carried light and none, before and after each taking choice.

### Cost

- A painting is redone only when its signature changes; every frame after that is lighting alone.
- The engine times the frames. Two slow stretches in a row (under 40 frames a second) step the quality down (`LEVELS` in `engine.ts`: fewer pixels, no grain, fewer sparks and smoke puffs, rain on the glass repainted less often); ten good seconds try the next level up, at most twice for a level that failed. The inspector's quality menu fixes a level by hand.
- The lighting pass takes at most 12 lights (the strongest are kept) and 256 points of light (sparks, flames, smoke, eyes). Keep a new effect inside those.
