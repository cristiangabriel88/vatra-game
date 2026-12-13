# Vatra: gameplay improvement perspective

13 December 2026. Copy of the shared doc: https://claude.ai/artifact/GJxfjLSusomC88DdrUCu4k

## Verdict

Vatra is a genuinely good game for readers and a promising one for Souls fans. Its world, writing and systems are better than most indie survival-narrative games. Its weak point is the middle of a run: once the cabin is stable, careful play becomes safe and routine, and the game stops pushing back.

- **For readers:** strong already. The prose is disciplined (second person, under 45 words a text, nothing to decode), the folklore is specific and Carpathian, and the mystery is told in fragments that reward attention.
- **For Souls fans:** the theme is a near-perfect match. Keeping a fire against a dark age, linking hearths, cryptic NPCs with questlines you can miss, lore hidden in objects. What they will miss is *mastery*: danger is resolved by weighted dice, not by skill or knowledge, so a death feels unlucky rather than earned.
- **Biggest risk:** the simulator shows a careful player dies only about 10% of the time by day 40 on forgiving mode. Combined with the dawn checkpoint, the middle third can turn into chores (wood, water, food) with the story waiting behind them.

This review is based on reading the code and content as of commit 2d80392 (the working version), the content guide, and the 2026-12-11 audit. It was not playtested in a browser.

## What makes it interesting to a game developer

The best idea in Vatra is that the folklore *is* the rulebook. The customs (never say a name outdoors after dark, never open on the third knock, ash across the threshold, salt on the sill) are both story and survival mechanics. A player who learns the lore plays better. That is exactly the Souls contract: knowledge is power, and the world teaches it slowly.

1. **The fire is the core loop, and it is simulated, not abstracted.** Fuel has mass and burn time, the grate has a load, and room warmth follows from them. The fire is the bonfire, the health bar and the clock at once. Few games make their central symbol also their central system.
2. **A pacing director, not a random table.** Encounters are picked by beat (comfort, curiosity, unease, suspense, danger, relief), driven by tension and by how long since the last scare or discovery. This is the Left 4 Dead director applied to horror fiction, and it is why quiet moments can feel earned.
3. **Linking the fires is a real structure.** Eight hearth-houses on a ring around the shrine, each relit with embers carried from your own fire, each feeding the stone under the cabin. It gives the map a goal, a geography and a payoff, the way Souls bells or Lords of Cinder do.
4. **NPCs are written as layered locks.** Each of the twelve people has a tense first meeting, trust tiers, and a secret that opens only with enough trust or the right proof item (a glass eye, a register page). Pressing too early costs trust and closes the topic for two days. That is the Siegmeyer or Solaire questline, made legible.
5. **The world remembers.** Flags must be read somewhere (the validator enforces it), so shooting Dorin changes Bogdan's greeting, his small talk and whether he will live with you. Consequence is guaranteed by tooling, not by hope.
6. **What you see is what is true.** The cabin scene is drawn from game state only: stored wood appears in stages, light comes from real sources, marks come from events. Players learn to read the room, which is a form of environmental storytelling most text games skip.
7. **Lore placed in things, not speeches.** The keepers' passage with thirty-one tallies, the last one a single stroke you do not remember making. The red notebook that already holds tomorrow's weather. The cassette that changes as you relight hearths. These are item-description moments in the Souls tradition.
8. **Endings that read the run.** Seven endings, two of them secret, each with text variants for who lives with you, how many hearths burn and what you learned. Two of them (Ninth Fire, The Walk) mirror Souls' link-the-fire versus let-it-fade choice, which that audience will recognise and debate.
9. **Writing is a system too.** The content guide and validator ban em dashes, stock phrases and unexplained gestures, and require every sentence to be literally true in the scene. That keeps 12 people and about 300 encounters in one voice.

## Weak spots and risks to retention

Most of the risk sits in the mid-game: after the cabin is secure and before the hearth chain pays off, the game asks for upkeep and gives little resistance.

| Risk | Why it matters | Who feels it most |
| --- | --- | --- |
| Danger is dice, not skill | Risky choices resolve by weighted outcomes. Preparation shifts the odds, but the player cannot see by how much, so a death feels like bad luck. | Souls fans |
| Mid-game gets safe | Careful bots die about 10% of the time by day 40 on forgiving mode, 33% on hard. Once fuel and food are stocked, nights lose their threat. | Both |
| Upkeep crowds out story | Wood, water, food and repairs are needed every day. Without new pressure they become chores between story beats. | Readers |
| Checkpoint lowers stakes | The dawn save lets a player reload any bad night. Permadeath exists but is optional, and nothing rewards choosing it. | Souls fans |
| The goal is long and quiet | The Ninth Fire needs eight relit hearths. Between relights there are few mid-sized wins, and progress is not shown anywhere. | Both |
| One mystery, one solution | Once a player knows the truth (they walked, came back, and the Listener sent them), a second run has the same answers in the same places. | Both |
| Two versions of the code | The paused 10-agent rewrite (commit 772f2da) does not load; the Sonnet changes live on another laptop. Content and polish are split until they are unified. | The team |

Difficulty was eased on 2026-12-11 by the healing, ailment and forage fixes. The audit flags this and names the knobs to tighten (forage chance 0.55, winter forage rolls, the mend drain threshold).

## Improvements to keep players hooked

The common thread: turn luck into knowledge, and give the mid-game rising pressure and visible progress.

### Make danger learnable (for Souls fans)

1. **Tells before every risky outcome.** Each dangerous encounter gets a readable sign the player can learn: ember-moths before the fire dies, the Still before the Tall Quiet, birds going silent before a Borrowed voice. A player who reads the sign and answers with the right custom should be nearly safe. Deaths then become lessons, not dice.
2. **Show the odds through the fiction.** Instead of hidden multipliers, let the text hint at how prepared you are: "Your lamp throws light to the far wall" versus "The candle shows you three steps". Souls players love risk they can judge.
3. **The rules of the Listener as a codex.** A journal tab where each custom starts as a rumour and is confirmed by evidence ("The third knock came. I did not open. Nothing was taken."). Breaking a rule once and surviving should teach its exact cost. This turns the customs into a mastery system.
4. **Rule-breaking as a deliberate tool.** Some secrets should open only by breaking a custom on purpose (answering the Borrowed, saying a name in the dark, opening on the third knock), at a real cost. Transgression is a Souls favourite.

### Give the mid-game teeth

5. **Every relit hearth wakes something.** After each relight, the Listener notices: the next few nights escalate (knocks come earlier, the Borrowed use the name of the person you just helped). Each hearth becomes a boss gate: you win it, then you must hold it.
6. **Hearths can go out.** A relit hearth needs tending or a resident to keep it. Neglect, a storm or a Knocker can put one out, and the cabin stone loses a beat. This keeps the map alive and makes people at the cabin matter as keepers, not only as workers.
7. **Winter as the antagonist.** Make firstsnow and winter (days 13 to 44) meaningfully harder: forage collapses, routes close in blizzards, wood burns faster. Then the thaw is a real relief and the endings land after a real ordeal.
8. **Tighten the forgiving numbers.** Target roughly 20 to 25% careful-player deaths by day 40 on the standard mode, using the audit's knobs. Keep a separate gentle mode clearly labelled for story readers.

### Visible progress and session hooks

9. **A map of the ring that fills in.** Show the nine fires and which burn. One glance should tell the player how far they have come and what is left.
10. **End every day on a thread.** At dusk, surface one open question from the journal or one sign in the sky ("Ember-moths gathered on the woodpile at dusk"). Players stop at dawn; give them a reason to play one more night.
11. **Mid-sized wins between hearths.** Each NPC questline should pay out a concrete reward the player feels: a recipe, an upgrade, a custom, a new route. Space them so something lands every two or three in-game days.
12. **Let the upkeep tell stories.** Turn repeated chores into small scenes that change over time: chopping wood with Bogdan teaches a custom, fetching water at night tests the name rule. Chores become content instead of tax.

### For readers

13. **Item and journal text as lore.** Give every found object a short description that tells a piece of someone's life, Souls-style. The valley has 210 missing people; their belongings can carry their stories.
14. **Letters and records worth reading.** Petra's register, Toma's journal pages, the station memos and Reel 9 transcripts should be readable documents in a library screen. Readers will hunt for them.
15. **A deduction board.** Let the player link journal notes into conclusions (the game already has linking and doubtful notes). A correct link opens a dialogue option or a secret. This rewards reading closely, which is what this audience wants.

## Improvements for replayability

The strongest lever is already in the fiction: thirty-one keepers before you, and a valley that loops. Make each run a new keeper in the same valley, and let the valley remember.

1. **Past runs become keepers in the passage.** When a run ends (death or ending), add its tally to the keepers' wall: days kept, cause, one line. In the next run the player finds their own past keepers, and maybe a note or cache one of them left. This is the Souls bloodstain, made diegetic and fitting the lore exactly.
2. **A different villager each time.** Canon says the player lived in the village and walked. Vary *which* house was theirs per run. Different people knew them, so first meetings, secrets and the found-own-house scene change. One authored truth, many ways to arrive at it.
3. **Seeded valley variations.** Use the existing seed to vary which hearth is guarded or hard to reach, where the unique items lie, which NPC turns out to be Borrowed, and the order winter closes the routes. Same world, different puzzle.
4. **Questlines that exclude each other.** Make some NPC paths mutually exclusive (Costin's theft versus Vasile's trust, Dorin's fate versus Bogdan's). Souls players replay to see the other branch, and they compare notes online.
5. **Ending-specific lore unlocks.** Each ending reveals one fact that changes how a second run reads: The Walk shows where the 210 went; What Came Back explains the single tally stroke. Show which endings and which people's fates have been seen on the title screen.
6. **New Game Plus as a deeper valley.** After any ending, a new run starts with the knowledge kept (journal codex, customs) but a harder valley: earlier winter, more Borrowed, a tenth hearth or a station level that only opens on a second run.
7. **Ironman rewarded, not just offered.** Make permadeath the default for the standard mode and give it something: only ironman runs add tallies to the keepers' wall, or unlock the secret endings.
8. **Challenge rules from the lore.** Optional run modifiers players choose at start: "No fire steel", "The Still comes weekly", "Speak no names" (NPCs cannot be named in dialogue choices). Cheap to build on the existing flags, and very Souls-community friendly.
9. **Records worth chasing.** Days kept, hearths lit, people saved, ending reached, notches cut. A simple run history screen gives people something to beat and share.

## Prioritised roadmap

Start by unifying the two code versions, then do the changes that turn existing content into tension. Most of these build on systems that already exist (the director, flags, the seed, the journal links, the keepers' passage).

| Order | Change | Effort | Builds on |
| --- | --- | --- | --- |
| 1 | Unify the working version with the agents' rewrite | Medium | Both branches |
| 2 | Ring map showing which fires burn | Small | `hearths` var, hearth flags |
| 3 | Tighten standard-mode difficulty to about 20 to 25% careful deaths | Small | Audit knobs, `npm run sim` |
| 4 | Tells for each dangerous encounter, and odds hinted in the text | Medium | Encounter `mods`, cues |
| 5 | Night escalation after each relit hearth | Medium | Director tension, `later()` |
| 6 | Dusk hook: one open thread surfaced each evening | Small | Journal, `forecast()` |
| 7 | Customs codex: rumour, then confirmed by evidence | Medium | Journal tabs, custom flags |
| 8 | Past runs added to the keepers' tallies | Medium | Save slots, `story.passage` |
| 9 | Ironman as default, with rewards | Small | Existing permadeath option |
| 10 | Readable documents library and item lore | Medium | Items, journal |
| 11 | Hearths that can go out and need keepers | Large | Fire sim, residents' jobs |
| 12 | Different villager per run, seeded valley variations | Large | Seed, NPC first meetings |
| 13 | New Game Plus and challenge modifiers | Large | Endings `stay`, flags |

The first six would most change how a first run feels. Items 8, 12 and 13 are what make people play a second and third time.
