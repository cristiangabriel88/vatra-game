import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  all, any, cue, dark, discover, flag, give, has, hasTag, hurt, inc, loot, noflag, not, note, phase, set,
  npc, snd, st, stat, take, takeTag, tense, v, wearTool, wx, daylight, lowMind,
} from '../../engine/dsl';

const ICED = wx('frost', 'snow', 'blizzard');
const WET = wx('drizzle', 'rain', 'downpour', 'storm');
const FOUL = wx('drizzle', 'rain', 'downpour', 'storm', 'frost', 'snow', 'blizzard', 'gale');
/** Radu in his signal hut, Anca at the farm with her lamps: windows seen from the tower at night. */
const RADU_LIT = all(npc('radu', 'met'), not(npc('radu', 'guest')));
const ANCA_LIT = all(npc('anca', 'met'), not(npc('anca', 'guest')));
const NO_VIEW = any(phase('evening', 'night'), wx('fog', 'mist', 'blizzard', 'downpour'));

export const location: LocationDef = {
  id: 'tower',
  name: 'The Ranger Tower',
  blurb: 'A fire-watch tower on tarred legs above the firs, with a keeper\'s hut at its foot.',
  kind: 'tower',
  ink: { x: 34, y: 32 },
  routes: [
    { id: 'firebreak', name: 'The firebreak', desc: 'Straight up the cleared strip along the ridge. Quick, steep, and open to the wind.', min: 90, risk: 1, tags: ['ridge', 'forest'] },
    { id: 'logging_road', name: 'The old logging road', desc: 'Long easy bends through cut-over ground, the ruts grown in with birch.', min: 125, risk: 0, tags: ['road'] },
  ],
  start: 'tower.approach',
  scenes: [
    {
      id: 'tower.approach',
      title: 'The Ranger Tower',
      text: [
        { if: [ICED], t: 'The tower stands on four tarred legs above the firs, its ladder coated white with ice. At its foot, a log hut with a tin chimney. Nothing moves but your breath.' },
        { if: [WET], t: 'The tower stands on four tarred legs above the firs, its ladder black and running with water. At its foot, a log hut, rain drumming on a tin chimney.' },
        { if: [flag('hearth_tower')], t: 'The tower stands on four tarred legs above the firs. At its foot the hut\'s tin chimney gives up a thin, straight thread of smoke. Yours.' },
        { t: 'The tower stands on four tarred legs above the firs, a glass cabin at the top catching the sky. At its foot, a log hut with a tin chimney. No smoke.' },
      ],
      choices: [
        { label: 'Go into the hut', goto: 'tower.hut' },
        {
          label: 'Climb the ladder', if: [not(FOUL)], risk: 'uncertain', time: 10,
          outcomes: [
            {
              w: 78, mods: [{ if: [stat('rest', '<', 30)], mul: 0.6 }, { if: [has('gloves')], mul: 1.3 }],
              text: 'Forty rungs of cold iron. You count them and do not look between them. The planks of the first platform creak under your weight.',
              goto: 'tower.landing',
            },
            {
              w: 22,
              text: 'A rung turns in its sockets. You hang by one arm for a long second and feel the shoulder wrench. You climb down to think again.',
              fx: [hurt('shoulder'), st('health', -4), tense(5)],
            },
          ],
        },
        {
          label: 'Climb the ladder in this weather', if: [FOUL], risk: 'risky', time: 15,
          outcomes: [
            {
              w: 55, mods: [{ if: [stat('rest', '<', 30)], mul: 0.5 }, { if: [has('gloves')], mul: 1.4 }, { if: [hasTag('rope')], mul: 1.4 }],
              text: [
                { if: [ICED], t: 'You break the ice from each rung with the heel of your hand before you trust it. Forty rungs. By the twentieth your fingers are numb.' },
                { t: 'Water runs down the rails into your sleeves. You climb with your elbows hooked, rung by rung, and reach the platform shaking.' },
              ],
              fx: [st('warmth', -6), st('rest', -4)],
              goto: 'tower.landing',
            },
            {
              w: 25, mods: [{ if: [wx('gale', 'storm', 'blizzard')], mul: 1.6 }],
              text: 'Your boot skates off a rung. You catch yourself by one arm and feel the shoulder tear. You climb down one-handed.',
              fx: [hurt('shoulder'), st('health', -6), st('warmth', -4), tense(6)],
            },
            {
              w: 20, mods: [{ if: [stat('rest', '<', 30)], mul: 1.5 }],
              text: 'Ten rungs up, both feet go at once. You land on your side in the grass. When you can breathe again, you stand. The ankle holds, but it hurts.',
              fx: [hurt('sprain'), st('health', -8), tense(6)],
            },
          ],
        },
        { label: 'Look behind the hut', goto: 'tower.shed' },
        { label: 'Head home', goto: 'leave' },
      ],
    },
    {
      id: 'tower.hut',
      title: 'The keeper\'s hut',
      text: [
        { if: [flag('hearth_tower')], t: 'The hut is warm. A fire crackles in the stone fireplace, and the bunk, the shelf and the iron-bound chest stand in its light.' },
        { if: [v('hcold:tower', '>=', 1)], t: 'The hut is cold again. The fire you lit in the big stone fireplace has burned down to grey ash. The bunk, the shelf and the iron-bound chest stand in the chill.' },
        { if: [v('visits_tower', '>=', 2)], t: 'One room: bunk, table, a shelf, an iron-bound chest, a cold stone fireplace. The air is less stale than it was. Someone has been living in here.' },
        { t: 'One room: a bunk, a table, a shelf of tins, an iron-bound chest. The stone fireplace is far too large for so small a hut, and long cold. A log book lies open.' },
      ],
      choices: [
        {
          label: 'Look at the fireplace', if: [noflag('know_hearth_houses'), noflag('hearth_tower')], once: true,
          text: 'River stone, built to outlast the hut around it. A hook for a pot that is gone. On the beam above the door a numeral is cut: II. The ash beneath is swept into a neat grey heap, as if for keeping.',
          fx: [set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_tower')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: 'You tip your coals into the swept ash and build over them. The draught pulls at once, hard up the chimney. Outside, for the first time in weeks, the tower has smoke at its foot.',
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_tower'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Sit by the fire', if: [flag('hearth_tower')], time: 30, daily: true,
          text: 'You pull the stool close and let your boots steam. The empty pot hook over the fire turns a little in the draught. Nobody needs you for half an hour.',
          fx: [st('warmth', 12), st('mind', 5), st('rest', 4), tense(-8)],
        },
        { label: 'Read the log book', needs: [not(dark())], hint: 'Too dark to read without a light.', goto: 'tower.log' },
        {
          label: 'Go through the shelf of tins', once: true, time: 20,
          text: 'Army tins, a biscuit box, a jar with its wire clasp rusted shut. The watcher ate plainly and kept count: a pencil stroke on the shelf for every tin taken.',
          fx: [loot('pantry')],
        },
        { label: 'Examine the chest', if: [noflag('tower_chest_open')], goto: 'tower.chest' },
        {
          label: 'Look in the open chest', if: [flag('tower_chest_open')],
          text: [
            { if: [flag('key_fitted')], t: "The chest stands unlocked, the padlock gone. The slip is still in the lid: 'For Toma, if I don't come down.' The key that opened it was in your coat, and you never knew whose it was." },
            { t: 'The chest stands open, its latch hanging by one screw. Nothing is left inside but the smell of oak and a few grey threads from the blanket.' },
          ],
        },
        {
          label: 'Feel the bedding', if: [v('visits_tower', '>=', 2)], once: true,
          text: 'The blanket is thrown back. You lay your palm in the hollow of the straw and it is warm. On the table, a tin of sprats, opened, a fork standing in it. The oil has not skinned over.',
          fx: [tense(8), st('mind', -3), note('tower_sleeper'), snd('creak')],
        },
        {
          label: 'Read the note on the table', if: [v('visits_tower', '>=', 3)], once: true,
          text: [
            { if: [flag('tower_signalled')], t: 'A page torn from the log, weighted with a tin. Pencil, pressed hard: *Eat what you need. You answered the light. Do not do that again. It was not me.*' },
            { t: 'A page torn from the log, weighted with a full tin. Pencil, pressed hard: *Eat what you need. Latch the door. If a light shows across the valley after dark, do not answer it. It is not me.*' },
          ],
          fx: [give('canned_stew'), tense(5), note('tower_note')],
        },
        { label: 'Step outside', goto: 'tower.approach' },
      ],
    },
    {
      id: 'tower.log',
      title: 'The watch log',
      text: 'A ruled record book, FOREST DISTRICT 6 stamped on the cover. Date, weather, visibility, and a last column headed in ink by hand: *smokes*. The entries are short. The watcher was not a talker.',
      choices: [
        {
          label: 'Read the summer pages', once: true, time: 10,
          text: '"SW, light. Clear to the pass. Smokes: 9. All well." The same, day upon day, in the same blunt pencil. Twice only: "Smokes: 8", and beneath it, underlined, "Rode down. Relit by twelve."',
          fx: [note('tower_logbook')],
        },
        {
          label: 'Read the October pages', once: true, time: 10,
          text: '"21:40. Air dead calm. No owl. Could not hear my own boots." Then: "Sound back 21:49. Lamps moving in the village, going uphill, all of them. Smokes next day: 2."',
          fx: [tense(6), note('tower_logbook')],
        },
        {
          label: 'Read the last entry', once: true, time: 5,
          text: [
            { if: [lowMind()], t: '"Smokes: 0. A light across the valley after dark where no house is. It signals when I signal. This time it signalled first." The pencil has gone through the paper. You close the book quickly.' },
            { t: '"Smokes: 0. A light across the valley after dark where no house is. It signals when I signal. This time it signalled first." After that the pages are ruled and empty.' },
          ],
          fx: [tense(6), note('tower_light')],
        },
        { label: 'Close the book', goto: 'tower.hut' },
      ],
    },
    {
      id: 'tower.chest',
      title: 'The iron-bound chest',
      text: 'A foot locker of oak and strap iron, pushed under the bunk and dragged out again many times; the floor is scored in an arc. A padlock the size of a fist. No key on any nail.',
      choices: [
        {
          label: 'Pry the latch', needs: [hasTag('pry')], hint: 'You need a bar to get behind the latch.', time: 20,
          text: 'The bar bites, the screws shriek out of the oak one by one, and the latch lets go. Inside, wrapped in a grey blanket, is what the watcher thought worth locking away.',
          fx: [wearTool('pry'), loot('rare'), give('blanket'), set('tower_chest_open'), tense(3)],
          goto: 'tower.hut',
        },
        {
          label: 'Try the iron key in the padlock', needs: [has('iron_key')], hint: 'You have no key for it.', time: 5,
          text: "The black key from your coat turns in the padlock. It was made for this lock. Inside, wrapped in a grey blanket, are the watcher's good things, and a slip of paper: 'For Toma, if I don't come down.'",
          fx: [loot('rare'), give('blanket'), give('padlock'), set('tower_chest_open'), set('key_fitted'), st('mind', 2), note('tower_for_toma')],
          goto: 'tower.hut',
        },
        {
          label: 'Pick the padlock', needs: [hasTag('lockpick')], hint: 'You need picks, and patience.', risk: 'uncertain', time: 25,
          outcomes: [
            {
              w: 65, mods: [{ if: [hasTag('light')], mul: 1.5 }],
              text: 'You feel the levers lift, one, two, and the shackle drops open into your palm. Inside, wrapped in a grey blanket, the watcher\'s good things.',
              fx: [wearTool('lockpick'), loot('rare'), give('blanket'), give('padlock'), set('tower_chest_open')],
              goto: 'tower.hut',
            },
            {
              w: 35,
              text: 'The lock is stiff with age. One of your picks bends. You straighten it against the floor and flex your cramped fingers.',
              fx: [wearTool('lockpick', 25)],
            },
          ],
        },
        { label: 'Leave it', goto: 'tower.hut' },
      ],
    },
    {
      id: 'tower.shed',
      title: 'Behind the hut',
      text: [
        { if: [v('visits_tower', '>=', 2), ICED], t: 'A lean-to woodshed, a chopping block, an outhouse with a heart cut in the door. In the frost, boot prints go from the shed to the hut door. None come up from the forest.' },
        { if: [v('visits_tower', '>=', 2)], t: 'A lean-to woodshed, a chopping block, an outhouse with a heart cut in the door. The woodpile is lower than you left it, and the split faces are fresh.' },
        { t: 'A lean-to woodshed, a chopping block with the axe mark still pale in it, an outhouse with a heart cut in the door. A tin bath hangs on a nail, full of leaves.' },
      ],
      choices: [
        {
          label: 'Take split wood from the pile', once: true, time: 10,
          text: 'Birch, split and stacked bark-up by someone who expected to burn it. It is dry right through. You take what you can carry and square the pile after.',
          fx: [give('birch_log', 3), give('birch_bark', 2)],
        },
        {
          label: 'Search the shed shelf', once: true, time: 25,
          text: 'Staples, a tin of bent nails, spare ladder bolts in grease. The small ironmongery of a man who mended his own tower.',
          fx: [loot('workshop')],
        },
        {
          label: 'Rest on the chopping block', if: [daylight(), not(FOUL)], time: 15, daily: true,
          text: 'The south wall is out of the breeze, and the logs smell of summer sap. A nuthatch comes down the shed post head first, looks at you, and goes back to the bark.',
          fx: [st('mind', 5), st('rest', 3), tense(-6)],
        },
        { label: 'Back round to the front', goto: 'tower.approach' },
      ],
    },
    {
      id: 'tower.landing',
      title: 'The first platform',
      text: [
        { if: [wx('gale', 'storm', 'wind')], t: 'A square of planks halfway up. The whole tower hums in the wind like a struck wire, and the fir tops below heave like a sea. A caged ladder goes on up.' },
        { t: 'A square of planks halfway up, level with the fir tops. The tower sways a little under you, like a moored boat. A caged ladder goes on up to the trapdoor.' },
      ],
      choices: [
        { label: 'Climb on to the cabin', time: 5, goto: 'tower.cabin' },
        {
          label: 'Read the names cut in the rail', once: true,
          text: 'Watchers, with their years, back to a time of different spelling. The last has no name. Only strokes: eight shallow, and a ninth cut so deep it has split the rail.',
        },
        {
          label: 'Get your breath', time: 15, daily: true,
          text: 'You sit with your back to a tarred leg. Crossbills are working the cones just below you, close enough to hear the scales fall. Your heart slows.',
          fx: [st('rest', 5), st('mind', 3), tense(-4)],
        },
        { label: 'Climb down', time: 5, goto: 'tower.approach' },
      ],
    },
    {
      id: 'tower.cabin',
      title: 'The watch cabin',
      text: [
        { if: [phase('evening', 'night')], t: 'A glass room four paces square, black on every side. Your reflection stands in all the panes at once. A map table, a stool, a cold mug with a spoon in it.' },
        { t: 'A glass room four paces square, the valley on every side. A map table with a brass sighting arm. A stool. A mug with a spoon in it and a ring of dry coffee.' },
      ],
      choices: [
        { label: 'Look out over the valley', goto: 'tower.window' },
        { label: 'Step out onto the gallery', goto: 'tower.gallery' },
        {
          label: 'Take the binoculars from the hook', once: true,
          text: 'Heavy field glasses on a strap worn soft. One barrel is fogged. Through the other, a fir a kilometre off shows you each of its cones.',
          fx: [give('binoculars')],
        },
        {
          label: 'Take the field radio', once: true,
          text: 'A grey receiver with a hand crank, set by the map table with its antenna wire run out of the window. The crank will not move a hair. The dial is parked between two stations.',
          fx: [give('windup_radio_seized'), give('copper_wire')],
        },
        {
          label: 'Go through the desk drawer', once: true, time: 15,
          text: 'Pencil stubs, fire report forms in triplicate, a pack of cards worn round at the corners. He played patience up here, with the whole valley to look at.',
          fx: [loot('papers'), give('newspaper', 2)],
        },
        { label: 'Down through the trapdoor', time: 5, goto: 'tower.landing' },
      ],
    },
    {
      id: 'tower.window',
      title: 'The view',
      text: [
        { if: [phase('evening', 'night'), v('hearths', '>=', 1), RADU_LIT, ANCA_LIT], t: 'Small red points where hearths you relit are burning. You count {w:hearths}. Down by the railway, one yellow window: the signal hut. Out at the farm, a house with every window lit.' },
        { if: [phase('evening', 'night'), v('hearths', '>=', 1), RADU_LIT], t: 'Small red points where hearths you relit are burning. You count {w:hearths}. Down by the railway, one yellow window: the signal hut. Radu is awake.' },
        { if: [phase('evening', 'night'), v('hearths', '>=', 1), ANCA_LIT], t: 'Small red points where hearths you relit are burning. You count {w:hearths}. Out at the farm, a house with every window lit: Anca and her lamps.' },
        { if: [phase('evening', 'night'), v('hearths', '>=', 1)], t: 'Dark, from here to the pass, except for small red points where hearths you relit are still burning. You count {w:hearths}. Between them, no lamp and no window.' },
        { if: [phase('evening', 'night'), any(RADU_LIT, ANCA_LIT)], t: 'Dark, from here to the pass, except for a lit window or two far below, where somebody is still living. No ember anywhere.' },
        { if: [phase('evening', 'night')], t: 'Dark, from here to the pass. No lamp, no window, no ember. You have never seen a valley with nothing lit in it. The map on the table is easier to look at.' },
        { if: [wx('fog', 'mist', 'blizzard', 'downpour')], t: 'White on every side. You cannot see the ground under the tower, let alone the valley. Only the map on the table shows what is out there.' },
        { t: 'The whole of Valea Tăcută lies under you: fir, beech, the bright thread of the river, a notch of railway. The map is pinned flat under the sighting arm to check against.' },
      ],
      choices: [
        {
          label: 'Find the farm on the south slope', once: true, needs: [not(NO_VIEW)], hint: 'There is nothing to see until there is light and clear air.',
          text: 'Past the river, a square of cleared pasture and a long roof with a barn at right angles. Farmhouse Dobre, by the map. A gate stands open. Something white moves in the yard: washing, still on the line.',
          fx: [discover('farm')],
        },
        {
          label: 'Follow the logging road down', once: true, needs: [not(NO_VIEW)], hint: 'There is nothing to see until there is light and clear air.',
          text: 'The road ends at a rust-red roof and a yard of stacked trunks gone silver. The sawmill. A crane arm hangs over the river with a log still in its grip.',
          fx: [discover('sawmill')],
        },
        {
          label: 'Trace the railway', once: true, needs: [not(NO_VIEW), has('binoculars')], hint: 'Too far for the naked eye, and it wants daylight and clear air.',
          text: 'The glasses find a platform, a signal arm, a hut. But the map inks the halt at the river bend, and the rails put it a thumb\'s width east, where the line leaves the trees. The ink is wrong, or it moved.',
          fx: [discover('halt'), note('tower_halt_wrong')],
        },
        {
          label: 'Look along the ridge for the masts', needs: [not(NO_VIEW), has('binoculars')], hint: 'Too far for the naked eye, and it wants daylight and clear air.',
          text: [
            { if: [flag('lia_tell_masts')], t: 'The glasses find the row of thin grey masts on the ridge. You count along to the fourth. It leans off true, and one of its guy wires hangs slack to the ground. She was right about mast four.' },
            { t: 'On the far ridge, above the trees, stands a row of thin grey masts, too many and too close for a radio station. One of them leans a little. The map shows nothing there.' },
          ],
        },
        { label: 'Turn back to the room', goto: 'tower.cabin' },
      ],
    },
    {
      id: 'tower.gallery',
      title: 'The gallery',
      text: [
        { if: [ICED], t: 'A walkway one plank wide runs round the cabin, glazed with ice, the rail hung with it. Nailed to the window frame, a brass thermometer reads nine degrees. Your breath says otherwise.' },
        { if: [phase('dusk', 'evening')], t: 'A walkway one plank wide runs round the cabin. The valley is filling with dark from the bottom, like a basin. Nailed to the window frame, a brass thermometer.' },
        { t: 'A walkway one plank wide runs round the cabin, with a rail at hip height and a great deal of air beyond. Nailed to the window frame, a brass thermometer.' },
      ],
      choices: [
        {
          label: 'Lean out and take the thermometer', once: true, risk: 'uncertain', time: 5,
          needs: [any(hasTag('pry'), hasTag('hammer'), hasTag('blade'))], hint: 'It is nailed fast. You need something to lever it off.',
          outcomes: [
            {
              w: 75, mods: [{ if: [ICED], mul: 0.6 }, { if: [hasTag('rope')], mul: 1.5 }],
              text: 'Two nails, and it comes away. Nine degrees. You breathe on the bulb, hold it in your fist, hold it out in the air. Nine degrees.',
              fx: [give('stuck_thermometer')],
            },
            {
              w: 25,
              text: 'The plank tips as you lean. You get the thermometer and the rail gets your whole weight on one arm. Nine degrees, it says. Your shoulder wrenches as you haul yourself back.',
              fx: [give('stuck_thermometer'), hurt('shoulder'), st('health', -4), tense(6)],
            },
          ],
        },
        {
          label: 'Stand at the rail', if: [daylight(), not(wx('fog', 'blizzard', 'storm', 'downpour'))], time: 15, daily: true,
          text: [
            { if: [wx('mist'), phase('dawn', 'morning')], t: 'Mist lies in the valley like milk in a bowl, and the sun comes over the pass and turns it gold from the far side inward. You watch until it reaches you.' },
            { t: 'Wind in your face, clean as water. A buzzard hangs level with your eyes, not thirty metres out, and tilts its head to look at you. Then it tips a wing and is half a valley away.' },
          ],
          fx: [st('mind', 7), tense(-8)],
        },
        {
          label: 'Watch the valley darken', if: [phase('dusk', 'evening')], time: 20,
          text: [
            { if: [v('hearths', '>=', 1)], t: 'The relit hearths show one by one, small and red. No windows come on. Then, across the valley, high on the far slope where the map shows only contour lines, one light. It is steady. It is yellow. It is not a star.' },
            { t: 'No windows come on. Then, across the valley, high on the far slope where the map shows only contour lines, one light. It is steady. It is yellow. It is not a star.' },
          ],
          fx: [cue('lightfar'), set('tower_saw_light'), tense(6), note('tower_light')],
        },
        {
          label: 'Signal back', if: [flag('tower_saw_light'), phase('dusk', 'evening')], once: true,
          needs: [hasTag('light')], hint: 'You would need a light of your own to answer with.',
          text: 'You swing your light across the glass, three times. The far light swings three times, exactly as yours did. Then it does it again, before you have moved.',
          fx: [cue('lightfar'), set('tower_signalled'), tense(10), st('mind', -4), note('tower_signalled')],
        },
        { label: 'Back inside', goto: 'tower.cabin' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'tower_logbook', tab: 'fact', title: 'The watcher counted smokes', text: 'The tower log records nine smokes in the valley every day, and a ride down to relight whenever there were eight. After one night in October: two. Then none.' },
  { id: 'tower_light', tab: 'question', title: 'The light across the valley', text: 'At dusk a steady yellow light shows on the far slope, where the map has no house. The last watcher wrote that it answers signals. Who is holding it?' },
  { id: 'tower_signalled', tab: 'fact', title: 'I answered the light', text: 'I signalled three times from the tower. It copied me, then repeated the signal before I had moved. It knows where I was standing.' },
  { id: 'tower_halt_wrong', tab: 'place', title: 'The halt is not where the map says', text: 'From the tower the railway halt sits well east of where the forester inked it. Either the map is careless there, or it was right once.' },
  { id: 'tower_sleeper', tab: 'question', title: 'Someone sleeps in the tower hut', text: 'The bunk in the keeper\'s hut was warm and a tin stood open on the table. Whoever it is left before I reached the door, and left no tracks in from the forest.' },
  { id: 'tower_for_toma', tab: 'question', title: 'For Toma', text: 'The iron key from my coat opened the chest in the tower hut. Inside was a slip: "For Toma, if I don\'t come down." The watcher meant the key for Toma. How did it end up in my pocket?' },
  { id: 'tower_note', tab: 'person', title: 'A note in the tower hut', text: 'Whoever uses the hut left me food and a warning about the light across the valley: it is not them. They know I come here.' },
];
