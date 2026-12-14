# VATRA audit

A living list of what is broken, thin or missing in the game, and what could be added. Last checked on 2026-12-14 against commit c3f38a3. It replaces the 2026-12-11 audit and the 2026-12-13 "gameplay improvement perspective" doc; the ideas from that doc are folded into section 9, each with a verdict.

**How to read it.**
- Items are numbered once and keep their number. "(old #n)" points to the number in the 2026-12-11 audit.
- Status: **OPEN** (nothing done), **PARTLY** (what is left is listed), **DONE** (kept in section 2 as one line).
- Size of a suggested fix: **S** (an hour or two, a line or a condition), **M** (a day, a few files), **L** (a new system or many days of writing).
- Paths are under `src/` unless they start with `docs/` or `tools/`. Line numbers drift; search for the quoted text if one is off.

## 1. Decisions on record

Canon, written into `docs/content-guide.md` on 2026-12-13:
- **The ring.** The shrine's fire is the first (I), in the middle. Sunwise from the tower: tower II, halt III, cemetery IV, village V, farm VI, weir VII, sawmill VIII, cabin IX. The hollow is inside the ring and belongs to no fire.
- **The Hush.** 14 October, 03:00 to 03:09.
- **The gap.** The player came back on the third day, kept the fire three days, then lost weeks before day 1.
- **Numbers.** 210 walked. Petra's 211 names are the 210 plus her own. The train has eleven carriages.

Decided with Cristi on 2026-12-14:
- **The Hush stays at 03:00.** Every passage that puts it at supper time is rewritten to night (item 47).
- **Lia lies once.** Her "I pressed the key and nine minutes later they all stood up" is guilt speaking; the memo and the Hush recording show the silence came first. The game exposes it (item 48).
- **Matei never walked.** He was a sick child asleep by a lit stove in a neighbour's house; everyone else in that house walked. His name tape names the house, and Simion's baptism register names his family. His socks were dry because he had his boots on. "I was somebody before" is a frightened child's phrase, not a second return (item 53).
- **Romances are exclusive.** Starting one closes the other two with a scene, and residents and endings notice (item 60).
- **Difficulty.** Forgiving mode stays where it is (a careful player dies in about 1 run in 4). Hard mode is an open question (item 90). The fire stays realistic (real burn times, no softening). Where the game needs more pressure, add choices, scarcity and trade-offs, not higher death rates.
- **Not wanted:** tightening forgiving mode (perspective doc, roadmap item 3).

## 2. Done

From the 2026-12-11 audit:
- old #1 Ember pot is a renewable unique; crafting a unique you hold is refused.
- old #2 The eight unobtainable items have sources (tarp from the lean-to, loot tables, Vasile's fire steel and canteen).
- old #3 The keepers' path shortcut leaves one leg home.
- old #4 Every walk has at least two legs, so every trip rolls.
- old #5 Gifts and barter give trust once a day; water and common forage give none.
- old #6 Ilinca no longer speeds up wounds going bad.
- old #7 A chill turns to fever only if you stay cold.
- old #8 Healing slows with the drain instead of stopping; teas treat smoke cough.
- old #9 One ring model (see section 1).
- old #10 Basement hatch has iron rungs.
- old #11 The gap is settled.
- old #12 Simion and Anca were by fires at the Hush.
- old #14 Bogdan's truth needs `know_walked`.
- old #15 The handwriting reveal waits for the comparison.
- old #16 The Pale Stag keeps to the edge of a lit window.
- old #18 Bogdan, Costin and Petra no longer know what they can't.
- old #19 210 everywhere; the register is a parish roll.
- old #20 The smaller canon slips (key pieces, the dream, carriages, Anca's month, the collar, Radu's watch, Radu's guest state).
- old #21 Endings vary with residents, hearths, `know_walked`, `turned_twice` and Simion; each has its own after-choice.
- old #23 The secret ending needs a deeper clue and two hollow visits.
- old #36 Water matters: it needs a vessel, the well freezes without a lid, snow only while it lies, barrels with gutters (64ef864).
- old #39 The Warm Stone halves spoilage instead of stopping it.
- old #41 to #43 Winter and thaw foraging, the numbers that didn't add up, forage events at 55%, no foraging after dark.
- old #46 The salt, sawmill, risky-choice and bee exploits.

Done since 2026-12-11 but never logged:
- **Hearth keepers (ea3dafd).** Relit hearths burn down after 3 days unless fed (up to 5), go cold at dawn, refill ember pots, and a resident can keep one. The Ninth Fire needs all eight burning at once. This covers half of old #27.
- **The cold hearth (0dbc1f9, 73580e7).** When the cabin fire dies a clock starts: ring hearths go out, the house can unbar your door, mind drains, and 20 dark encounters wait (salt choices, a voice down the flue for a lone player). A drowned or stamped-out fire counts as dead.
- **Cabin parts (64ef864).** Door, window and wall holes feed defence; a bad house now hurts. The simulator has a "shack" bot.
- **House rank (6b4dfb6).** Rank lifts or drains mind; residents in a shelter complain, stop working and one leaves on day 6. Residents mend only to a patch.
- **The map ring** matches canon, and Simion and Bogdan point you to the fire tower (d6cb562, 2d80392).
- **Perspective doc, roadmap item 1** (unify the two code versions): done; there is one repo.
- **Renderer stages 4 and 5 (2026-12-14).** Rooms, tunnels, the mine, the train, the cellars and the basement are painted from the state like the cabin. The old 2D renderer is deleted; the cabin's window light now follows the same sun as the outdoor views, so the room darkens with the outdoor dusk (sunset 17:06) instead of at 19:30. The picture steps its quality down on a slow machine.

Fixed on 2026-12-14, with tests in `tests/fixes.test.ts`:
- **Exploits.** A box of matches or a trowel no longer spares the lighter or the shovel from wear (`wearTag` wears only something that can wear). Black Salt comforts once a day. Re-pointing the spear keeps the knife. A one-of-a-kind thing can't pay for a repair. Teas give back no more water than went in (14 a cup). Melting snow gives one cup, as its text says.
- **Item 49.** The hollow counts 209 pairs and the gap; the register comes out short of the names; Petra's roll is "every soul who went, and one more".
- **Item 51.** The surveyor map link (only your square is near the clearing) and the notch link (back on the third day, then three kept).
- **Item 52, Ilinca's part.** She knocked on every door in her street, and found beds thrown back and lamps burned dry.
- **Item 54.** Every ending choice says "(this ends it)", or "for good" for the train.
- **Item 57.** Simion's silent-bell variant also plays when he lives with you or keeps a hearth.
- **Small leftovers.** The eat and drink box shows everything, not the first 16. The lime render costs the lime its text names. Dropped the unread `mind_broke` flag and the non-item `sack` from what mice chew.

## 3. Story: canon contradictions

47. **OPEN: the Hush is written as supper time in about 14 places** (M). Canon is 03:00, and the 02:59 mast lamps, the stopped watches and the 03:09 train hang on it. Rewrite each to night:
    - Hard times: the tower log "21:40 ... Sound back 21:49" (`locations/tower.ts:152`), Reel 9 "22:00, return received 21:51" (`locations/station.ts:363`), the jar label "14 X. 21:55" (`content/story.ts:251`), the mine cage "21:50" and "02:14 three rings" (`locations/mine.ts:66`, `:509`, which puts events before the Hush as if it were over). Suggested: tower 02:58 / sound back 03:09; reel return 03:01; jar 03:04; cage 03:00 on the night shift.
    - Supper scenes: 40 soup trays and "Thursday. Ciorbă" in the station canteen (`station.ts:286-290`, `:596`); "You set down your spoon" (`locations/hollow.ts:280`); "stood up from my own table" (`content/journal.ts:19`); children's coats on school pegs and a school day on the board (`locations/village.ts:242`); laid tables (`village.ts:729`, `:742`, your own house `:617`); "called in ... without their coats" (`npcs/petra.ts:130`); "I dined earlier" (`npcs/nobody.ts:102`); Dănuț taking a trailer up the logging road "that day" (`npcs/costin.ts`, topic `danut`).
    - Night versions: beds thrown back and lamps left burning; boots by the door, coats left on the pegs at home; the night shift's tea in the station canteen with a duty roster; a spoon becomes a cup of water by the bed; Dănuț was asleep in the lorry cab before a dawn run.
    - Bogdan says the walkers came down the ridge with no lamps (`bogdan.ts:400`); the tower log has lamps going uphill. Make the log say "no lamps; the village dark, then moving toward the trees".
48. **OPEN: who started the playback, and when people stood** (S). Lia says she pressed the key and "nine minutes later they all stood up" (`npcs/lia.ts:323`) and also "I didn't start it" (`lia.ts:88`). The station says "I stopped it at the half" (`station.ts:424`). Simion says they stood "when the sound stopped" (`simion.ts:381`). Decided sequence: silence at 03:00, the people stood at 03:09 when the sound came back, Lia started the playback after the silence. Keep `lia.ts:323` as her lie, add a line after the memo and Hush link (`journal.ts:104`) where she admits it; fix Simion's line to 03:09.
49. **DONE** (2026-12-14): the shoes and the register count the player out and Petra in. See section 2.
50. **OPEN: the station's 41** (S). 41 signed in, 40 trays, the cook and Lia stayed (`station.ts:114`, `:590`). Say whether the other 39 are part of the 210 (suggested: yes, they walked down to the village road, which also explains why the ring count includes the station).
51. **DONE** (2026-12-14): both journal links fixed. See section 2.
52. **PARTLY: people knowing what they can't** (S). Ilinca's lines are fixed (section 2). Still open:
    - Petra the teacher asks after "Tudora, and Matei with her? ... He is seven." (`petra.ts:157`). She would know he isn't Tudora's. With item 53 she should say she doesn't know him, which is itself a clue.
    - Petra says the roll has "three names on it and one is mine" (`petra.ts:146`) before the short-list scene makes her own name the payoff (`:195-202`).
    - Toma "went down to the village in October" (`bogdan.ts:345`) against "Went out to the voices" (`story.ts:153`).
    - Costin's lorry ruts stop in the open mud of the upper yard, yet the lorry is two bends above the sawmill where no lorry could drive (`costin.ts`, `yard` and `lorry`). If it's meant to be uncanny, say so in one line.
53. **OPEN: Matei reads as a second walker who came back** (M). Dry socks, "I was somebody before" (`tudora.ts:324`, `:366`), Ilinca's "I thought I knew your face" and Dorin shooting something in Ilie's coat that came out of the trees all point there, and canon forbids it. Apply the decision in section 1: the tape names the neighbour's house (Petra reads it), Simion's baptism register names his family, and Tudora's secret gains the boots. This also pays off old #29.

## 4. Story: endings

54. **DONE** (2026-12-14): every final choice is marked. See section 2.
55. **PARTLY: the ninth fire ignores the name thread** (old #22). Still open: it can be won without the truth (`story.ts:42` needs hearths and the basement only), and nine people's "I don't know my name" replies ignore `saw_register` (`anca.ts:82`, `costin.ts:72`, `dorin.ts:97`, `lia.ts:91`, `petra.ts:86`, `radu.ts:260`, `simion.ts:89`, `tudora.ts:118`, `ilinca.ts:284`). Add a `saw_register` variant to each ("I know it now. I'd rather not say it yet.").
56. **OPEN: some endings are barely signposted** (old #24, M).

    | Ending | Needs | Signposting |
    | --- | --- | --- |
    | last train | signal fixed, know 03:09, ticket or Radu told the truth and at his post, 23:00 to 03:00 | good; the ticket comes only from the suitcase tree (weight 3), so many players depend on Radu |
    | ninth fire | 8 burning, basement open, fire 30+ | fair |
    | keepers' table | 5 residents, day 30+, winter, fire 20+ | none before it fires |
    | the walk | fire dead, night, day 4+, mind under 45 or `know_walked` | implicit |
    | silent bell | Simion's bell secret, station access | only at the shaft; Simion's secret doesn't point there |
    | what came back | four knows plus two hollow visits | vague label |
    | nothing in ash | last match, ledger link, fire dead, Still weather | the Still is about 1% of hours, or 1 in 6 via the red notebook |

    Suggested hints: the window forecast's "dead calm" mentions the last match once you hold the ledger link; Simion's clapper secret names the station shaft; a dawn at day 25+ with 4 or more residents lays a long table.
57. **DONE** (2026-12-14): the variant counts Simion met, living with you or keeping a hearth.
58. **OPEN: nothing personal reaches the endings** (M). No ending reads romances, who keeps which hearth, or who died or left. Ninth fire and keepers' table count people but don't name the keepers.
59. **OPEN: Radu's line has no close** (S). Elena's "coach four" appears only in the last-train ending (`halt.ts:459`) and never in `radu.ts`. Refusing the train (`train_refused`) gives him no scene.
60. **OPEN: three romances run at once with no reaction** (M). `romance_anca` (`anca.ts:424`), `romance_ilinca` (Ilinca's `hearth` scene) and `romance_lia` (`lia.ts:248`) are never read anywhere else. Decided: exclusive, with a closing scene for the other two, and a line in each ending and from residents.

## 5. Story: threads and people

61. **OPEN: people who "went back home" aren't home** (old #17, M). A gone Radu sits silent at his desk (`halt.ts:44`, `:197`, `:408`); a gone Simion leaves the church cold and empty (`village.ts:275`) though his leave line says "gone back down to his church" (`simion.ts:435`). House rank now sends residents away too (6b4dfb6), so this matters more. Give each gone person a short, cool conversation at home.
62. **PARTLY: turning round twice in the hollow** (old #25, S). Done: ending variants and a re-entry line. Open: the night pull to walk out (`night.dream_trees`, `night.ts:878-900`) ignores `turned_twice`, and Bogdan has no line for it.
63. **OPEN: Station Ecou never reaches the rest of the game** (old #26, M). `station_reel_cut`, `played_reel` and `bell_refused` are read only by Lia and the outdoor painter. Cutting the reel should silence the Ecou tone on the radio; playing it should bring your own voice back on the radio; a refused bell should strike faintly under the floor some nights (tie to `night.far_bell`, `night.ts:565`).
64. **PARTLY: lit hearths** (old #27, M). Done: upkeep, keepers, ember refills, the blue flame. Open: a lit hearth warms you and lets you rest there (warmth counts only your own fire, `world.ts:217-233`; no sleep away, `game.ts:277`); events at 4 and 8 lit; calmer nights near a lit hearth.
65. **OPEN: found things that pay off weakly** (old #28, M). The packed suitcase with your coat and ticket (`travel.ts:19-58`) says you were leaving; nothing follows up. The Hush recording (`lia.ts:344-358`) has no use. The ID card has only Nobody's reaction. "Tower. No." on the radio (`radio.ts:278`) never links to the tower light.
66. **OPEN: other open threads** (old #30, S to M).
    - Dorin's telephone-wire snare "for something that walks on two legs" and the cut halt wire (`halt.ts:481`) are an obvious pair. Let Radu recognise the wire.
    - Ilie's coat never reaches Dorin (Simion only tells of it, `simion.ts:195`).
    - Dănuț's prints go uphill toward the quarry road, which is also the road to Station Ecou (`costin.lorry_after`). Costin says "I should go and see where"; give him that walk, ending at the station fence.
    - Dorin says "Bring back the brass" but the borrowed rifle can't be returned (`dorin.ts:185-188`).
    - Ilinca's claim that she timed the Hush on the clock (`ilinca.ts:140`) is never retracted.
67. **OPEN: new dead leads** (M).
    - The sawmill crosses were ordered "before the fourteenth", the top row is freshly cut and the smallest are planed (`sawmill.ts:223`, `:325`, `:341`, `:381`). The strongest unpaid hint in the game. Suggested payoff: Bogdan cut them; he knew from Toma's notes what the sound would do, and cut one cross per house on the roll.
    - An unclear name in the sawmill pay book (`sawmill.ts:229`).
    - The station cook who stayed (`station.ts:295`, `:596`) is never met.
    - Who set the green signal and who cut the wire (`halt.ts:138`, `:481`).
    - Village notes: the initials, the chalk, the calendar's "one more cross", the photo's "who took it?" (`village.ts:730-742`).
    - Nobody's "who lit mine?" (`nobody.ts:411`). Left open on purpose is fine, but say so in the content guide.
68. **PARTLY: Ilinca, Petra and Simion never talk about each other** (old #13, S). They all live in Tăcuta.
69. **OPEN: residents never react to each other** (old #37, M). Only Petra, Simion and Ilinca mention others; the one death reaction is `tudora.ts:234`. Shared resident events still say "someone" (`encounters/cabin.ts:794`, `:826`, `:866`). Tudora and Matei eat one portion and take one bed (`cabin.ts:68`).
70. **OPEN: only Dorin and Ilinca can die** (old #38, M). `npcTo(..., 'die')` exists only for them, so the lines written for Simion, Bogdan or Tudora being dead never show.
71. **OPEN: 154 of 163 journal questions have no answering link** (L). 13 links exist. Not all need one, but each person's central question should.
72. **The twelve arcs** (reference for 58 to 70):

    | Person | Arc | Resolves? | Missing |
    | --- | --- | --- | --- |
    | Petra | the roll, the short list, her own name, the roll read by the fire | partly | her name spent early (52); the 211 (49); Matei (53) |
    | Simion | vespers, the bell, condemned or leaving, keeping a hearth | via silent bell | variant lost if close (57); no hint (56) |
    | Radu | signal, vigil, Elena, last train | only if you board | coach four, refusal (59) |
    | Tudora and Matei | the coat, the bell, the boy | no | whose boy (53); no ending beat |
    | Bogdan | admission, the saw, Safta's grave | in his file | the crosses (67); no ending beat |
    | Lia | the name, the board, the reel, romance | partly | the lie (48); romance (60) |
    | Anca | plates, letter, turning print, romance | in her file | no ending beat, no seasonal lines |
    | Costin | Dănuț's lorry, the ash line, Ecou | lorry stops at "uphill" | the walk to Ecou (66) |
    | Dorin | Brumă, Ilie, the empty case, the stag | secret told, found at day 30 | the snare (66); not tied to the hollow |
    | Ilinca | the bag, Pavel's bed, confession, romance | yes | arrival line (52); "I knew your face" |
    | Vasile | the black book, debts, walking the ring | open on purpose | none |
    | Nobody | three visits | open on purpose | "who lit mine?" (67) |

## 6. Story: pacing

73. **OPEN: the story is front-loaded** (old #40, L). Day gates sit on days 2 to 12 (radio 2 to 10, people 4 to 11, hub 2 to 9, story 2 to 9). After day 12 there are five: Lia 12, a night event 12, Nobody 15, keepers' table 30, Dorin found 30. Days 16 to 29 and 31 to 44 have nothing gated. Winter-only gates (Simion, Petra, Bogdan, Radu moving in) pace a little.
    - Suggested: move the second radio and handwriting beats into days 12 to 20; fixed season beats for first snow, deep winter (item 95) and the thaw; a dawn near day 44 that points toward your nearest ending.
74. **OPEN: nobody reacts to the hearth count** except Nobody and Vasile (S). One line per resident at 4 and 8 lit.
75. **OPEN: Lia, Nobody, Anca and Costin have no seasonal lines** (S).
76. **PARTLY: thin event pools** (old #45, M). Open: gentle solo evenings, solo dawns, rail events (one `route:['rail']` event, `travel.ts:443`); the lit cart repeats (`travel.ts:211`, kept on purpose as a mystery, worth one line that admits it); the boards over the flood aren't remembered (`travel.ts:154-156`). Since cd934a6, calm events are removed while starving, which thins the pool further then.
77. **PARTLY: weather and dark in event text** (old #44, S). Open: the tower's night view doesn't show Radu's green signal (`tower.ts:282-287`).

## 7. Mechanics: holes and dead state

78. **OPEN: defence caps early** (old #32, M). `defenceFactor` (`systems/scenes.ts:134`) floors at 0.4 near 9 points, reached by the bar, lamp bracket, spy-hole and the nightly bar, ash and lamp. Ten more defence upgrades (16 points) add nothing. The tripwire only prints a line; window bars cost 4 iron and do nothing; daytime door visits ignore defence. Suggested: a softer curve that keeps paying to about 20, and give the bells, bars and tripwire their own event outcomes.
79. **OPEN: customs barely work** (old #33, M). "Call out" after dark forces a name even when you know the custom (`travel.ts:91`); the Borrowed need a resident (`night.ts:305`); `know_custom_knock` is read by no knock night; `know_listener` only by Simion. The dark-clock salt choices (0dbc1f9) are the first customs with teeth.
80. **OPEN: the Tall Quiet almost never comes** (old #34, S). Still weather weights are unchanged (`world.ts:24-26`, `:64`).
81. **PARTLY: mind barely drops for a careful player** (old #35, M). New drains exist (the dark clock, boarded windows, shelter rank) but the lowest mind averages 46 to 54 for the normal bots, and comfort's effect stops at 40 (`world.ts:572`) while about 55 is available. Low-mind text (38 variants) is still rare.
82. **DONE by 94** (2026-12-14). Was: clothes never wear (M). About 20 garments have wear and repair settings, warmth scales with condition (`inv.ts:233`), but nothing lowers condition. One mend makes a garment perfect forever.
83. **DONE by 94** (2026-12-14). Was: the house stops needing upkeep (M). Door, window and chimney never wear (`parts.ts:22`); roof wear drops from 0.4 to 0.06 a day with shingles and tar paper; storms never touch doors (`world.ts:747-751`). So the double window's "no wear", the lime render's slower wear and the storm door's protection do nothing.
84. **OPEN: insulation erases winter** (M). Full insulation adds +48 to the fire's warmth cap (`world.ts:207`); a low fire on a winter night still gives about 98.
85. **OPEN: residents' jobs** (old #37, S). The trap and fish jobs need no gear (`npc.ts:179-180`); mending uses no materials. The fishing loot table is never rolled (`content/loot.ts:23`).
86. **OPEN: the late game runs out of things to want** (M). Most upgrades cost boards and nails (1 log, 2 boards; 1 scrap, 6 nails), so the 70 can be built early. Trade dries up (Vasile 18 goods, Radu 9, no restock worth having). The fire steel never wears; an oil lamp burns about 67 hours and a flask adds 20 to 40. Food-keeping upgrades add +1.4 together and only help fresh food. The garden gives about 5 food a day against 50 needed.
87. **OPEN: recipe values out of line** (S, proposal only). Bread (26 food per flour, 120 min, spoils) is worse than flatbread (36, 30 min), and needs the baking stone. Smoking (32 per meat, 300 min, a building) is worse than salting (48, never spoils). Smoked trout (26) is worse than grilled (30). The grindstone is redundant: the whetstone and file never wear (`game.ts:673`, `:681`).
88. **OPEN: small rule gaps** (S).
    - Gathering wood ignores the dark and never rolls an encounter (`game.ts:429`), while foraging is refused after dark.
    - Barring the door needs no plank and gives +1 defence for nothing (`cabin.ts:77`).
    - The new floor doesn't affect mice once walls and door are sound (`pests.ts:21`, `:35`).
89. **OPEN: dead code paths** (S). The `defence()`, `mode()`, `grant` and `place` DSL helpers (`engine/dsl.ts`) have no callers. Unlocks `garden`, `defence`, `basement`, `attic` and `build` are never read (the menu checks only craft and cook, `ui/shell.ts:109`). Tags nothing reads: bait, beans, bedding, calming, clean, fastener, fishtrap, game, hearthchip, holy, medicinal, needles, odd, optics, pot_clay, print, raw, skin, spice, stick, stimulant, tea_herb, toy, wick. Either use them in conditions or drop them. Also: the Make tab is hidden until you cook or fix the workbench, so the torch, cord and splint can't be seen early (`shell.ts:109`).

## 8. Balance

Simulator, 2026-12-14, `npm run sim -- 200 40` and `-- 200 40 hard` (40 runs per bot, deaths by day 40):

| Bot | Forgiving | Causes | Hard | Causes | Lowest mind (F / H) |
| --- | --- | --- | --- | --- | --- |
| homebody | 23% | cold 6, thirst 2, sickness 1 | 85% | cold 27, thirst 5, sickness 1, hunger 1 | 49 / 46 |
| explorer | 30% | cold 5, sickness 3, thirst 3, exhaustion 1 | 60% | cold 10, sickness 6, thirst 5, exhaustion 2, hunger 1 | 54 / 49 |
| reckless | 80% | sickness 11, cold 11, thirst 8, exhaustion 2 | 90% | sickness 15, thirst 14, cold 6, exhaustion 1 | 42 / 48 |
| shack | 78% | cold 21, thirst 8, sickness 2 | 100% | thirst 19, cold 17, exhaustion 2 | 33 / 41 |
| neglect | 100% | cold 37 | 100% | cold 36 | 2 / 8 |

No run reached an ending; 0 errors or stalls. On 2026-12-11 the homebody died 10% (forgiving) and 33% (hard); cabin parts, water and house rank since then moved it. Re-run after the 2026-12-14 exploit fixes: the same within one run per bot (forgiving explorer 28%).

After items 94 to 96, 98, 100, 106, 107, 110 and 114 (2026-12-14), homebody and explorer, 80 runs each on matched seeds (`BOTS=homebody,explorer npx tsx tools/simulate.ts 160 40 [hard]`): forgiving 33% and 29% (before 34% and 33%), hard 88% and 74% (before 81% and 68%). Switching each new system off in turn showed the deep winter as the only one that moved deaths; its flat temperature drop and its year-round barren forage were taken out for that reason. The bots now mend clothes worn below half.

90. **QUESTION: is hard mode too hard for a careful player?** At 85%, staying home is deadlier than exploring (60%). Cold is the killer. Forgiving is fine as decided.
91. **QUESTION: thirst kills again.** 2 to 19 deaths per 40 runs, against 1 in 200 before 64ef864. Part may be the bots (they may not pack a vessel or fit the well lid). Check the bots before changing the game.
92. **DONE by 96** (2026-12-14). Was: the game gets easier the longer the fire burns (M). After 3 days unbroken, danger is x0.6; after 7, night visits are x0.18 (`scenes.ts:344-346`); the streak also gives +2 mind a day (`dark.ts:237`). Nothing scales with the day count. This is the main reason the middle goes quiet. See item 97.
93. **OPEN: the simulator records no stock levels** (S). Add wood, food and water at day 10, 20, 30 to `Result` (`tools/simulate.ts:139`) so pressure changes can be measured.

## 9. Ideas and features

Ranked within each group. Verdicts on the perspective doc's ideas are in brackets.

**Late game (high priority).**
94. **DONE** (2026-12-14): clothes wear with outdoor hours, hard work, travel (boots), wet and frost, down to rags that still keep a little heat, never to nothing (`systems/garb.ts`); the feed says so at half and at a quarter. Door, window and chimney now wear (`parts.ts`), storms batter the door, and frost cracks a hot chimney on the coldest nights, so the double window, the lime render and the storm door do something. Closes 82 and 83.
95. **DONE** (2026-12-14): days 30 to 40, until the thaw, are the deep winter (`deepWinter` in `state.ts`). More blizzards and hard frosts, a blizzard drifts the long ways (two hours and more) shut for a day or two after it ends, while fresh snow falls half the forage hours bring nothing (resident foragers too), the well freezes three dawns in four. Three mornings before, the sky warns you to lay in wood and food; the dawn says when it starts and when it lifts, and the journal keeps a note. A flat drop of the temperature was tried and dropped: it raised the deaths too much. Left: a fixed story beat for it (item 73).
96. **DONE** (2026-12-14): the Listener's attention (`systems/listener.ts`) grows with the fire streak and with each ring hearth that burns unheld. It brings the knocks an hour or two sooner, makes night visits likelier and more often unsettling (suspense x1+0.35a, danger x1+0.15a, both on top of the streak's x0.6 against danger), and the night after a relight always brings a visit to the door (`night.relit_answer`). A Borrowed voice uses the name of the last person you really helped (`night.borrowed_name`), and at the top something watches from the yard (`night.watched`). The dawn says when attention rises or falls. A hearth is held while its keeper has been supplied in the last six days, and a held hearth draws nothing. Closes 92.
97. **Hearths as the late-game sink** (M). Builds on ea3dafd: storms or a Knocker can put out an unkept hearth; keepers need supplying (wood, food) or they come home. [Perspective "hearths can go out": mostly done.]
98. **PARTLY DONE** (2026-12-14): keepers can be supplied with two logs and a meal's food ("Leave food and wood for..."), which holds their hearth against the Listener; Vasile carries winter gear at first snow, the rare things (cojoc, quilt, antibiotics, med kit, carbide, storm lamp) in deep winter and seeds and rain gear at the thaw, and restocks when the season turns. Left: gifts that open late topics.

**Replayability (high priority).**
99. **Exclusive questlines** (M). Romances (item 60); Dorin's fate against Bogdan's trust; Costin's theft against Vasile's book. Runs differ and players compare. [Perspective: yes.]
100. **DONE** (2026-12-14): "What the valley remembers" on the title and in the menu (`ui/history.ts`, `engine/history.ts`): endings found, the furthest each person's fate has gone, days kept, hearths lit, notches cut, and the last ten runs with how they ended. Kept in the browser, forty runs.
101. **New Game Plus** (L). After any ending: the journal's customs and confirmed facts carry over; the valley is deeper (earlier winter, more Borrowed, a station level only open on a second run). [Perspective: yes, after 100.]
102. **Past runs on the keepers' wall** (M). Each finished run adds a tally to the passage, with one line or a small cache. Fits the 31 tallies exactly. [Perspective: kept, lower priority.]
103. **Seeded valley** (L). Vary where key items lie, which hearth is hard, the order routes close. [Perspective: kept, lower priority.]
104. **Ironman default, challenge modifiers** (S each). [Perspective: low priority.]

**Story depth.**
105. **The late beats** from section 6, and endings that read romances, keepers and the dead (58). (M to L)
106. **DONE** (2026-12-14): the map draws the ring of nine, with the fires that burn joined and lit, and the ring strip counts them.
107. **DONE** (2026-12-14): at five, once a day (`systems/dusk.ts`), either an open journal question comes back to mind or there is a sign in the sky: smoke over the ring fires that burn, rooks over the clearing when the fires are watched, the weather coming. Not when asleep or with the window boarded.
108. **Readable documents** (M). Petra's roll, Toma's pages, station memos, Reel 9 as readable text in the journal. [Perspective: yes.]
109. **A deduction board** (M). Link journal notes into conclusions; the linking already exists. Pairs with item 71. [Perspective: yes.]
110. **DONE** (2026-12-14): about 55 belongings carry a line of lore in the pack (`content/lore.ts`), checked by the validator. Clothes, tools, the house's things and the walkers' salvage.
111. **Chores that change over time** (M). Chopping with Bogdan teaches a custom; night water tests the name rule. [Perspective: yes.]
112. **A different home house per run** (L). [Perspective: kept, but it conflicts with the fixed register and coat tape; low.]

**Learnable danger.**
113. **Tells before danger** (M). A readable sign before each dangerous encounter: ember-moths before the fire dies, the Still before the Tall Quiet, birds going quiet before a Borrowed voice. Read the sign and answer with the custom, and you are nearly safe. [Perspective: yes.]
114. **DONE** (2026-12-14): the odds show in the text (`systems/odds.ts`). Setting out after dark and entering a tunnel or mine says how far your light reaches; a night visit at the cabin reads the house (bar, ash line, lamp, an open window, a loose door) and says how it stands; risky choices carry a hover line with the stakes.
115. **A customs codex** (M). Each custom starts as a rumour and is confirmed by what happened. Builds on item 79. [Perspective: yes.]
116. **Breaking a custom on purpose** (M). Some secrets open only by answering the Borrowed or opening on the third knock, at a real cost. [Perspective: yes.]

## 10. Renderer and known gaps

117. **DONE** (2026-12-14): every interior has its own room painter (`scene/room.ts`, `scene/scenes/rooms.ts`) under a new `room` kind, which counts as shelter. See section 2.
118. **DONE** (2026-12-14): `renderer.ts` and the legacy mode are gone; adaptive quality and light and particle caps are in; the scene rules and templates are in the content guide. See section 2.
119. **Coat mending works only for the thin coat** (S). Only it is tagged `fabric_item`.
120. **Burn marks on the floor can't be repaired** (S). There is no `floor` part.

## 11. Recommended order

1. **Text fixes that cost little:** 49, 51, 54 and 57 are done; finish 52 (Petra, Toma, Bogdan, Costin).
2. **The canon rewrites:** 47, 48, 53. One sitting, then the playback and Matei lines.
3. **Late-game pressure:** 94, 95, 96 and most of 98 are in (2026-12-14). Next: 97 (unsupplied keepers going home) and 93.
4. **Endings and people:** 55, 56, 58, 60, 61, 69. Then the threads 63 to 67.
5. **Replayability:** 99, 100, then 101.
6. **Learnable danger:** 113, 114, 115, with 78 and 79.
7. **Renderer** 117 and 118 are done.
