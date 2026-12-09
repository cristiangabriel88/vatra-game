# VATRA content guide

How to write content for the game. All content is data: TypeScript objects built with the helpers in `src/engine/dsl.ts`, typed by `src/engine/types.ts`. Content never contains logic or functions.

Read first: `src/engine/types.ts`, `src/engine/dsl.ts`, `src/content/items.ts` (canonical item ids), `src/content/loot.ts` (loot table names), `src/content/ailments.ts` (injury/illness ids).

## The world (canon: do not contradict)

- **Place.** Valea Tăcută, the Quiet Valley, Carpathians. Romanian names and details (țuică, mămăligă, cojoc, CFR railway). Era is deliberately vague: analog, rural, no phones, no electricity in play.
- **The Hush.** One October night all sound stopped for nine minutes. When it came back, most people stood up and walked into the trees. Those sitting by a lit fire stayed. Survivors call it *the Hush* (liniștea). Nobody agrees on why.
- **The Listener** (*Cel-ce-Ascultă*). Something old under the forest that attends to sound and to names. Never seen, never described directly. Villagers kept customs rather than explanations.
- **Customs.** (1) Nine hearth-houses ring the valley; their fires were never allowed to die. (2) Never say a person's name outdoors after dark. (3) Three knocks before dawn: never open on the third. (4) A line of ash across thresholds. (5) A bell with no clapper rung at dusk. (6) Salt on the sill for neighbours you do not see.
- **Station Ecou.** A state acoustic research station that drilled a listening shaft and played the forest's own recordings back down it (Reel 9). The mundane human cause, if there is one.
- **The cabin** is the ninth hearth-house. Its locked basement holds the ninth hearthstone.
- **The player** woke in the cabin with no memory of arriving. Truth, discovered late: they lived in the village, walked into the forest during the Hush, and are the only one who came back. Never state this outright before the player has earned it.
- **Creatures** (rare; heard and inferred far more than seen):
  - *Pale Stag*: watches from the treeline; will not approach a lit window. Second set of antlers behind it sometimes.
  - *Knockers*: three knocks before dawn. Polite. Take small things and sometimes return them.
  - *The Borrowed*: walkers who came back wearing someone's voice. Call from outside using names they have heard.
  - *Moss-backs*: slow, enormous, mistaken for boulders. Dangerous only if climbed or woken.
  - *The Tall Quiet*: a figure only ever seen standing still. Appears in the Still (windless, birdless weather).
  - *Ember-moths*: grey moths with coal-red eyespots; harmless; gather where a fire will soon go out.
- **Counters.** Firelight, a lit window lamp, salt, an ash line, silence, not naming.

## Tone and style

- Second person, present tense. Short. **Each text under 45 words**, usually under 30. Two or three sentences.
- Concrete nouns, senses, smell and sound. No gore. No jump scares. No zombies. Dread through what is slightly off.
- Never explain the supernatural. Let the player wonder. Some things are just a fox.
- Quiet, warm and beautiful moments matter as much as fear. At least a third of events should be gentle or neutral.
- Speech in double quotes. `*asterisks*` render as italics; use sparingly.
- British spelling. No emoji. No exclamation marks unless someone is shouting.
- **Never use em dashes**, anywhere in the project (text, code, comments, docs). Use a comma, colon or full stop; speech that breaks off ends in an ellipsis: "Keep it..." `npm run validate` fails on any em dash.
- Low-mind variants: a `Text` may be an array `[{ if: [lowMind()], t: '...' }, { t: 'default' }]`. First match wins; the last entry should have no `if`.
- Death (`die('cause')`) only as a possible outcome of a choice marked `risk: 'desperate'`, never otherwise.

## Mechanics you can rely on

- **Stats** are 0..100, higher is better: `food`, `water`, `warmth`, `rest`, `mind`, `health`. Typical deltas: mind ±2..12, health −4..−20, warmth ±4..15, rest ±5..15, food/water ±5..30.
- **Tension** (`tense(d)`) −20..+20. Frightening events raise it, comfort lowers it.
- **Time.** `time` on a choice is minutes. Searching a room 20–40, a hard job 60–120.
- **Phases:** dawn 05–07, morning 07–12, afternoon 12–17, dusk 17–19, evening 19–23, night 23–05.
- **Seasons:** `autumn` (days 1–12), `firstsnow` (13–24), `winter` (25+).
- **Weather:** clear overcast drizzle rain downpour storm mist fog wind gale frost snow blizzard mild still.
- **Items:** `give(id,n)`, `take(id,n)`, `takeTag(tag,n)`, `loot(table)`. Use only ids in `items.ts` and tables in `loot.ts`.
- **Tool checks** use tags: `hasTag('blade')`, `'chop'`, `'pry'`, `'saw'`, `'dig'`, `'hammer'`, `'light'`, `'rope'`, `'cordage'`, `'lockpick'`, `'cut_metal'`, `'firestarter'`, `'bluelight'`, `'gun'`, `'salt'`, `'log'`. `wearTool(tag)` wears the tool after use.
- **Injuries/illness:** `hurt(id)` with ids from `ailments.ts` (works for both).
- **Flags** are booleans (`set`, `unset`, `flag`, `noflag`); **vars** are numbers (`inc`, `setv`, `v`). Prefix your own with your file name: `tower_chest_open`.
- **`once: true`** on a choice hides it after it has been picked. Use for loot, discoveries, one-time talk.
- **`needs`** shows the choice greyed out with `hint` when unmet; **`if`** hides it entirely.
- **Risk.** Any choice that can hurt must carry `risk` and use weighted `outcomes`. Use `mods` so preparation matters: `mods: [{ if: [hasTag('light')], mul: 2 }]` on the good outcome. Rough odds of a bad result: uncertain ≈ 25%, risky ≈ 45%, desperate ≈ 65%.
- **Journal.** `note('id')` adds an entry. Define your entries in your file's `journal` export; ids prefixed with your file name. Entries are 1–2 sentences, written as the player's own note. Tabs: fact, question, place, person, object.
- **Scene ids are global.** Prefix with your file name: `tower.base`, `ilinca.asks_medicine`.
- **goto.** A scene id, or `'end'` (close the scene), or `'leave'` (locations only: begin the walk home).
  - In an **encounter**, a choice with no `goto` ends the encounter after its text.
  - In a **location**, a choice with no `goto` returns to the same node. Every location node needs a way onward or back, and the start node needs a `goto: 'leave'` choice.
- **NPC status** conds: `npc(id,'unknown'|'met'|'home'|'gone'|'dead'|'alive'|'known'|'away')`. `alive` = not dead. `known` = ever met. `away` = alive and not living at the cabin.
- **NPC effects:** `npcTo(id,'meet'|'join'|'leave'|'die')`, `bondUp(id,d)` (bond is −100..100; ±3 small, ±10 large), `remember(id,'short line')` (shown in their memory list), `talk(id)` opens their conversation screen, `trade(id)` opens barter.
- **Visual and sound cues:** `cue(id)` ids: `flash` (lightning), `figure` (a still shape at the treeline), `eyes`, `stag`, `knock` (door shudder), `moths`, `shadow`, `bluefire`, `lightfar` (a distant light), `shake`. `snd(id)` ids: `knock3`, `creak`, `bell`, `thunder`, `owl`, `wolf`, `static`, `voice`, `musicbox`, `whistle`, `steps`, `drip`, `crack`, `birds`, `silence`, `train`, `breath`, `scratch`.

## Story contract (flags, vars and items shared between files)

Flags anyone may test: `know_hearth_houses`, `know_ember`, `know_custom_names`, `know_custom_knock`, `know_custom_ash`, `know_custom_salt`, `know_hush`, `know_station`, `know_listener`, `know_walked`, `know_handwriting`, `know_photo`, `know_clapper`, `know_0309`, `saw_register`, `found_own_house`, `know_ledger`, `basement_open`, `signal_fixed`, `prints_contradict`, `got_surveyor_map`, `got_badge`, `photo_stag`, `answered_voice`, `named_outdoors`.
Hearth flags: `hearth_tower`, `hearth_weir`, `hearth_cemetery`, `hearth_farm`, `hearth_village`, `hearth_halt`, `hearth_sawmill`, `hearth_shrine`. Var `hearths` counts them (0..8).
Other vars: `knocks` (nights the knocking came), `helper` (stage of the Helper chain), `radio` (transmissions heard).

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

**Unique items have exactly one source.** Only give a unique item if this guide assigns it to your file, and guard with `once: true`.

**Endings** fire with `ending(id)`: `last_train`, `ninth_fire`, `the_walk`, `silent_bell`, `keepers_table`, `what_came_back`, `nothing_in_ash`. Only the file assigned an ending may fire it, behind a clearly final choice label.

## People (ids)

`ilinca` nurse, first to knock · `bogdan` old forester (Moș Bogdan), found at the hunter's blind · `radu` railway signalman at the halt · `tudora` mother, arrives with her boy Matei (one NPC id; Matei appears in text) · `costin` mechanic and thief, at the sawmill · `anca` photographer at Farmhouse Dobre · `simion` priest (Father Simion) in the village church · `lia` Station Ecou technician who arrives calling herself Maria · `vasile` the pedlar, travelling trader · `dorin` wounded hunter met in the woods · `petra` teacher at the village school · `nobody` a visitor who gives no name.

Location files introduce a resident NPC like this, and nothing more (their conversation lives in the NPC file):
```ts
{ label: 'Someone is here', if: [npc('radu', 'unknown')], text: '…first sight of him…', fx: [npcTo('radu', 'meet'), talk('radu')] },
{ label: 'Speak with Radu', if: [npc('radu', 'met')], fx: [talk('radu')] },
```

## File conventions

Each file exports named constants exactly as assigned (the content index imports them by name):
- Encounter files: `export const encounters: Encounter[]`, optional `export const journal: JournalEntry[]`.
- Location files: `export const location: LocationDef`, optional `journal`, optional `encounters`.
- NPC files: `export const npc: NpcDef`, optional `encounters`, `journal`.

Encounter fields: `trig` (`cabin` while awake at the cabin · `night` while asleep or sitting up after 23:00 · `dawn` on waking · `travel` on a route leg · `forage` when the player forages near the cabin · `radio` when the radio is wound · `manual` only via `later()` or `goto`), `cat`, `beats` (which pacing beats it suits), `w` (1–10; rare things 1–2), `cd` days before repeating (default 6), `once`, `when`.
Travel encounters may set `route: ['water']` etc. Route tags in use: `forest`, `deep`, `water`, `ridge`, `rail`, `road`, `village`, `marsh`.
`later('encounter_id', days)` queues a follow-up; the target should have `w: 0` if it must never be picked at random.

After writing, run `npx tsc --noEmit` from the project root and fix every error in your files. Do not edit files you were not assigned.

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

Places not yet moved to this pipeline are still drawn by `src/scene/renderer.ts`.
