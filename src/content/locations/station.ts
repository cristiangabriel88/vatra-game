import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, any, bondUp, cue, ending, flag, give, has, hasTag, hurt, loot, noflag, note, npc, remember, set,
  snd, st, stat, tense, wearTool, wx,
} from '../../engine/dsl';

const NEEDS_LIGHT = 'No windows past this point. It wants a light.';

export const location: LocationDef = {
  id: 'station',
  name: 'Station Ecou',
  blurb: 'A low concrete research station in a cut of forest, with a field of masts and a hole at its centre.',
  kind: 'station',
  ink: { x: 14, y: 26 },
  if: [any(flag('know_station'), flag('got_badge'))],
  routes: [
    {
      id: 'service_road', name: 'The service road', min: 240, risk: 2, tags: ['road'],
      desc: 'Concrete slabs laid for lorries, heaved by roots. The long way round, and the only one with a surface.',
    },
    {
      id: 'over_ridge', name: 'Over the north ridge', min: 200, risk: 3, tags: ['ridge', 'deep'],
      desc: 'Straight up through old fir and down the far rock slope. Shorter on paper. Nothing up there has seen a person in a while.',
    },
  ],
  start: 'station.fence',
  scenes: [
    // ------------------------------------------------------------ outside
    {
      id: 'station.fence',
      title: 'The fence',
      onEnter: [set('know_station'), note('station_ecou')],
      text: [
        { if: [wx('fog', 'mist')], t: 'A mesh fence comes out of the mist, and behind it grey shapes too square to be rock. On the gate, a plate: STAȚIA «ECOU». By the card slot one small red lamp is lit.' },
        { if: [afterDark()], t: 'The fence, the gate, the flat roofs beyond, all one grey. The only light in the whole cut is a red lamp the size of a lentil, burning by the card slot.' },
        { t: 'The forest stops at a mesh fence topped with wire. Beyond: low grey concrete, flat roofs, a field of thin masts. On the gate, a plate: STAȚIA «ECOU». By the card slot one small red lamp is lit.' },
      ],
      choices: [
        {
          label: 'Put the pass in the slot', needs: [has('station_badge')], hint: 'The slot wants a card.',
          text: 'The slot takes the card, considers it, and gives it back warm. The gate unlatches with a click like a tongue. Nothing else in this valley has power.',
          fx: [tense(3)],
          goto: 'station.yard',
        },
        {
          label: 'Cut the fence', if: [noflag('station_cut')], time: 20,
          needs: [hasTag('cut_metal')], hint: 'The mesh is too heavy for a knife. Bolt cutters would do it.',
          text: 'Each link parts with a small flat snap that the trees give straight back. You fold the mesh open like a tent flap and go through on your knees.',
          fx: [set('station_cut'), wearTool('cut_metal')],
          goto: 'station.yard',
        },
        { label: 'Through the gap you cut', if: [flag('station_cut')], goto: 'station.yard' },
        {
          label: 'Lia knows another way', if: [npc('lia', 'companion')], time: 5,
          text: 'She walks past the gate without looking at it, to a drain cover behind the guard hut, and lifts it with two fingers. "Nobody ever locked this. We used it when we were late."',
          fx: [remember('lia', 'She showed you the way in under the fence.')],
          goto: 'station.yard',
        },
        {
          label: 'Climb the fence', if: [noflag('station_cut')], risk: 'risky', time: 15,
          outcomes: [
            {
              w: 5,
              mods: [
                { if: [stat('rest', '>=', 50)], mul: 1.4 },
                { if: [has('gloves')], mul: 1.4 },
                { if: [hasTag('rope')], mul: 1.3 },
              ],
              text: 'Up the mesh at the gatepost, a coat sleeve over the wire, and down the far side in a crouch. The fence sings for a while after you have let go of it.',
              goto: 'station.yard',
            },
            {
              w: 2,
              text: 'The top strand is barbed, and newer than the rest. It opens your palm from heel to finger and you come down on the wrong side, holding your wrist.',
              fx: [hurt('cut'), st('health', -6)],
            },
            {
              w: 2,
              text: 'You get over. The wire keeps a strip of your trouser leg and you come down badly on the concrete, one foot folding under you.',
              fx: [hurt('sprain'), st('health', -5)],
              goto: 'station.yard',
            },
          ],
        },
        { label: 'The guard hut', goto: 'station.hut' },
        { label: 'Head home', goto: 'leave' },
      ],
    },
    {
      id: 'station.hut',
      title: 'The guard hut',
      text: 'A hut with one window, outside the wire. A chair, a kettle, a lamp oil heater. A visitors\' book lies open under a pencil on a string.',
      choices: [
        {
          label: 'Read the visitors\' book', once: true, time: 5,
          text: 'The last page is one day. Forty-one names in the In column, with times, in forty-one hands. The Out column beside them is clean paper, all the way down.',
          fx: [st('mind', -3), note('station_book')],
        },
        {
          label: 'Search the hut', once: true, time: 20,
          text: 'A guard\'s small comforts: a drawer of bits and pieces, a tin under the chair. The heater sloshes when you tilt it.',
          fx: [loot('junk'), loot('trade'), give('lamp_oil')],
        },
        { label: 'Back to the gate', goto: 'station.fence' },
      ],
    },
    {
      id: 'station.yard',
      title: 'The yard',
      text: [
        { if: [flag('played_reel')], t: 'The yard, as you left it. Generator hall, main block, mast field. But the light on the concrete is wrong somehow, as if many small shadows had all moved a little.' },
        { t: 'A concrete yard between the blocks. No leaves have blown into it. To the left, the generator hall. Ahead, the main block, one door standing open a hand\'s width. To the right, the mast field.' },
      ],
      choices: [
        { label: 'The main block', goto: 'station.corridor' },
        { label: 'The generator hall', goto: 'station.generator' },
        { label: 'The mast field', goto: 'station.masts' },
        { label: 'Back out to the gate', goto: 'station.fence' },
      ],
    },
    {
      id: 'station.masts',
      title: 'The mast field',
      text: [
        { if: [flag('played_reel')], t: 'The masts have turned. Every grey head now faces the main block, and the door you came out of. There is no wind. None of them is moving. None of them needs to.' },
        { t: 'Hundreds of microphone masts in rows, each a grey head on a thin stalk, like sunflowers after the frost. Every one of them faces the same way. It is not the way the wind would leave them.' },
      ],
      choices: [
        {
          label: 'Sight along one', if: [noflag('played_reel')], once: true, time: 5,
          text: 'You stand behind a mast and look where it looks. Trees. Past the trees, the valley. To say more you would need a map and a ruler, and you find you do not want them.',
          fx: [st('mind', -3), note('station_masts')],
        },
        {
          label: 'Stand among them a while', if: [noflag('played_reel')], once: true, time: 15,
          text: [
            { if: [wx('wind', 'gale', 'storm')], t: 'The wind crosses the guy wires and the whole field sings: one soft chord, hundreds of strings, like a choir drawing breath together. You stay until your hands are cold.' },
            { if: [wx('frost', 'snow')], t: 'Every wire carries a fur of frost. When the sun finds the field it becomes a drawing in white ink, ruled line by line. One by one the lines let go their frost and vanish.' },
            { t: 'A spider has slung her web from a microphone to its stay. Dew sits on every thread. She, at least, has gone on working here, and catches what comes.' },
          ],
          fx: [st('mind', 5), tense(-5)],
        },
        {
          label: 'Strip a mast for its wire', once: true, time: 30,
          needs: [any(hasTag('pliers'), hasTag('cut_metal'))], hint: 'It wants pliers or cutters.',
          text: 'The cable comes out of the stalk in one long pull. The grey head nods as it goes slack. You do not strip a second.',
          fx: [give('copper_wire', 2), give('cable')],
        },
        {
          label: 'Walk between the rows', if: [flag('played_reel')], once: true, time: 5,
          text: 'Each head has turned a little further by the time you pass it, the way a flower does across a whole day. You are only sure of it when you stop looking.',
          fx: [cue('shadow'), st('mind', -6), tense(8), note('station_turned')],
        },
        { label: 'Back to the yard', goto: 'station.yard' },
      ],
    },
    {
      id: 'station.generator',
      title: 'The generator hall',
      text: 'Two diesel sets the size of lorries, cold under skylights. The tank gauges read full. The main breaker has been thrown open, and then its handle has been sawn off and taken away.',
      choices: [
        {
          label: 'Read the label wired to the breaker', once: true,
          text: 'A luggage label, in pencil: *Do not restore. It rides the hum of the mains. Hand cranks only.* Nothing explains the red lamp at the gate.',
          fx: [st('mind', -2), note('station_breaker')],
        },
        {
          label: 'Search the fitters\' benches', once: true, time: 40,
          text: 'Everything has its painted outline on the board, and most outlines still hold their tool. Somebody ran a tidy hall.',
          fx: [loot('workshop'), loot('tools')],
        },
        {
          label: 'Look over the sets', once: true, time: 10,
          text: 'Oil clean, belts tight, batteries dead as stones. Without the breaker handle these are forty tonnes of ornament. Whoever took it meant it to stay taken.',
        },
        { label: 'Back to the yard', goto: 'station.yard' },
      ],
    },

    // --------------------------------------------------------- main block
    {
      id: 'station.corridor',
      title: 'The corridor',
      text: 'Green linoleum, doors on both sides, each with a stencilled number. Daylight reaches as far as the canteen. Past that the doors are padded, and the dark is complete.',
      choices: [
        { label: 'The offices', goto: 'station.offices' },
        { label: 'The canteen', goto: 'station.canteen' },
        { label: 'The laboratories', goto: 'station.labs' },
        { label: 'The tape archive', needs: [hasTag('light')], hint: NEEDS_LIGHT, goto: 'station.archive' },
        { label: 'The felt door', needs: [hasTag('light')], hint: NEEDS_LIGHT, goto: 'station.playback' },
        { label: 'The steel doors at the end', needs: [hasTag('light')], hint: NEEDS_LIGHT, goto: 'station.shaft' },
        {
          label: 'Ask Lia about the doors', if: [npc('lia', 'companion')], once: true,
          text: 'She goes ahead without a light. "Offices. Canteen. Labs. Archive." At the felt door she neither slows nor looks. "And the borehole, at the end. Everything here was built round the end."',
          fx: [bondUp('lia', 3), remember('lia', 'She walked the station corridor in the dark and named every door but one.')],
        },
        { label: 'Out to the yard', goto: 'station.yard' },
      ],
    },
    {
      id: 'station.offices',
      title: 'The offices',
      text: 'Six desks, six typewriters under their covers, coats on the stand. On every blotter the pencils are laid parallel, as if for an inspection. A further door reads DIRECTOR.',
      choices: [
        {
          label: 'Go through the desks', once: true, time: 30,
          text: 'Carbon paper, ration slips, a knitted pencil case. Under one blotter, a typed memorandum, initialled in the margin by everyone in the room.',
          fx: [give('station_memo'), loot('papers')],
        },
        {
          label: 'Read the survey log', once: true, time: 15,
          text: '*Borehole at 400 m and still open below. Hydrophone records a low tone from beneath, steady, no source. Proposal: play it back down the bore and map the cavity by its echo.* Approved, with a stamp.',
          fx: [note('station_tone')],
        },
        {
          label: 'Go through the coats', once: true, time: 15,
          text: 'Tram tickets from a city far from here. A boiled sweet. A letter begun, *Dragă mamă*, and put away. They hung these up one morning meaning to take them down at five.',
          fx: [loot('clothes'), st('mind', -2)],
        },
        { label: 'The director\'s office', goto: 'station.director' },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.director',
      title: 'The director\'s office',
      text: 'A wide desk, a dead telephone, a window on the mast field. On the wall a map of the valley, stuck with pins: nine red ones in a ring, and one black, in the middle of nothing.',
      choices: [
        {
          label: 'Read the letter on the blotter', once: true, time: 5,
          text: '*Comrade Minister, I must report that the return now precedes the signal. I do not ask you to believe it. I ask only for permission to stop.* No signature. No envelope.',
          fx: [note('station_letter'), st('mind', -3)],
        },
        {
          label: 'Open the map drawer', if: [noflag('got_surveyor_map')], time: 10,
          text: 'A printed survey sheet, contoured and official. Where the black pin stands, it draws a round clearing. Your own map shows unbroken forest there. Bearings are pencilled in from a small square: the cabin.',
          fx: [give('surveyor_map'), set('got_surveyor_map')],
        },
        {
          label: 'Force the desk drawer', once: true, time: 15,
          needs: [any(hasTag('pry'), hasTag('lockpick'))], hint: 'Locked. A bar or a pick would open it.',
          text: 'A red notebook, the entries dated in a careful hand. You turn back from the end looking for the last one written. You pass today. The page after today is full as well.',
          fx: [give('red_notebook'), st('mind', -4), tense(6)],
        },
        {
          label: 'Look out of the window', time: 5,
          text: [
            { if: [flag('played_reel')], t: 'The masts are facing the building. From here you can see that they are not facing all of it. They are facing this end. This window, or near enough.' },
            { t: 'The mast field, row on row, every head turned the same way. The director\'s chair is set at an angle. He sat looking where they look.' },
          ],
        },
        { label: 'Back to the offices', goto: 'station.offices' },
      ],
    },
    {
      id: 'station.canteen',
      title: 'The canteen',
      text: 'Long tables, forty trays set out: bowl, spoon, a slice of bread gone to a grey tile. The soup has dried to a brown map in each bowl. No chair is pushed back. No spoon has been used.',
      choices: [
        {
          label: 'Read the slate at the serving hatch', once: true,
          text: '*Thursday. Ciorbă. Forty.* Under it, smaller, in a different chalk: *They all stood up together. I was at the stove. I did not stand up.*',
          fx: [note('station_cook'), st('mind', -3)],
        },
        {
          label: 'Search the kitchen', once: true, time: 30,
          text: 'A range the size of a bed, its firebox raked clean. Whoever stayed by it kept it going for some days. The store shelves have been gone through carefully, not greedily.',
          fx: [loot('pantry'), loot('kitchen')],
        },
        {
          label: 'Sit down at a place', once: true, time: 15,
          text: 'You sit where someone was about to sit. Sun comes through the high windows and lies along the tables in bars. For a few minutes it is only a canteen, and you are only tired.',
          fx: [st('rest', 4), st('mind', 4), tense(-6)],
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.labs',
      title: 'The laboratories',
      text: 'Benches of oscilloscopes with blind grey faces, cable in coils, soldering irons in their springs. Along one wall, a shelf of preserving jars, sealed, each labelled in the same hand. All of them are empty.',
      choices: [
        {
          label: 'Search the benches', once: true, time: 30,
          text: 'Drawers of components sorted by a patient person. You take what a cabin can use.',
          fx: [loot('lab')],
        },
        {
          label: 'Search the store cupboard', once: true, time: 30,
          text: 'Spare valves in cartons, reels of wire, a box of lenses in tissue. A mug that says, in enamel, *Cel mai bun tată*.',
          fx: [loot('lab')],
        },
        {
          label: 'The first-aid cabinet', once: true, time: 10,
          text: 'White tin, red cross, the seal already broken. Someone took a little and left the rest in order.',
          fx: [loot('medicine')],
        },
        {
          label: 'Read the labels on the jars', once: true, time: 10,
          text: '*Corridor, 14:00. Yard, dusk. Canteen, at lunch.* Dates and hours. Someone was collecting the air of rooms. One jar, at the back, says only: *Shaft head. During.*',
          fx: [set('station_read_jars'), st('mind', -2)],
        },
        {
          label: 'Take the jar from the back', if: [flag('station_read_jars')], once: true,
          text: 'It weighs what an empty jar weighs. Near your ear, the room goes a long way off, like a shore seen from a boat. You wrap it in a cloth before you pack it.',
          fx: [give('jar_still_air'), st('mind', -3)],
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.archive',
      title: 'The tape archive',
      text: 'Steel shelves, floor to ceiling, of reels in flat cans, each numbered in white. Dust lies evenly on all of them. Your light finds the gap at once: 8, then 10.',
      choices: [
        {
          label: 'Read the archive record book', once: true, time: 15,
          text: '*Reel 7: return matches signal.* *Reel 8: return altered. Four seconds of material not ours.* Then: *Return arrives early.* Then a line gone over twice in ink: *Return received before playback began.*',
          fx: [set('station_read_ledger'), note('station_return'), st('mind', -4), tense(5)],
        },
        {
          label: 'Turn to the last entry', if: [flag('station_read_ledger')], once: true, time: 5,
          text: '*Reel 9. Full playback, 14 October, 22:00. Return received 21:51.* Nine minutes. You did not mean to count. Below, in pencil, one word in another hand: *liniștea*.',
          fx: [set('know_hush'), note('the_hush'), st('mind', -6), tense(6)],
        },
        {
          label: 'Open a can at random', once: true, time: 5,
          text: 'Reel 3, *Forest ambient, dawn*. The tape inside has been pulled off its hub and cut into lengths no longer than a finger. So has Reel 4. So have all the ones you try.',
          fx: [st('mind', -2)],
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.playback',
      title: 'The playback room',
      text: 'A room lined in grey felt: walls, floor, ceiling, the back of the door. Your steps make no sound and your breath seems to stop at your lips. One chair. One tape deck with a hand crank.',
      choices: [
        {
          label: 'Look back for Lia', if: [npc('lia', 'companion')], once: true,
          text: 'She has stopped a full pace short of the doorstep, hands up her sleeves. "I\'ll wait here. If you hear me call you from inside that room, it isn\'t me."',
          fx: [remember('lia', 'She would not cross the doorstep of the playback room.'), tense(5)],
        },
        {
          label: 'Open the steel can on the deck', once: true,
          text: 'Quarter-inch tape, labelled in red grease pencil: *9. NU REDAȚI.* The can is not dusty. Everything else in this station is.',
          fx: [give('echo_reel'), tense(4)],
        },
        {
          label: 'Sit in the chair', once: true, time: 10,
          text: 'The felt takes everything. You hear your blood, then your eyelids. It is the quietest place you have ever been, and you understand it was built by people who had measured a quieter one.',
          fx: [snd('silence'), st('mind', -3)],
        },
        {
          label: 'Thread Reel 9 on the deck', needs: [has('echo_reel')], hint: 'The deck is empty.', time: 5,
          text: 'The tape runs through the guides as though it knew them. You draw up the chair.',
          goto: 'station.reel',
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.reel',
      title: 'Reel 9',
      text: 'The tape lies across the heads. The crank is cool, and turns a finger\'s width either way with no resistance at all. A card taped to the deck says, in capitals: IF YOU MUST, DO NOT ANSWER.',
      choices: [
        {
          label: 'Turn the crank', time: 10,
          text: 'First, forest: wind, a branch, far water. Then the forest again, laid over itself a breath late. Then a breath early. Then something under both, low and level, that is not on the tape.',
          fx: [set('played_reel'), snd('static'), st('mind', -14), tense(14), note('station_reel')],
          goto: 'station.played',
        },
        {
          label: 'Lift the tape off again',
          text: 'You unthread it and shut it in its can. Your hands are steadier once the lid is on.',
          fx: [st('mind', 2), tense(-4)],
          goto: 'station.playback',
        },
      ],
    },
    {
      id: 'station.played',
      title: 'Playback',
      text: 'Your hand is still turning. The speaker gives you this room: felt, stillness, a handle going round. It is very faithful. You notice that it is a little ahead of you.',
      choices: [
        {
          label: 'Keep turning', once: true, time: 5,
          text: 'On the tape, a chair creaks. You shift your weight, and the chair creaks, exactly so. Then, on the tape, somebody in this room draws breath to speak.',
          fx: [snd('breath'), st('mind', -10), tense(10)],
        },
        {
          label: 'Answer it', risk: 'risky',
          outcomes: [
            {
              w: 3,
              text: 'You say one word. The felt takes it. A moment later the speaker gives it back in your own voice, patiently, the way you would repeat a name to be sure you had it right.',
              fx: [snd('voice'), set('answered_voice'), hurt('marked'), st('mind', -8), tense(10)],
              goto: 'station.playback',
            },
            {
              w: 2, mods: [{ if: [has('station_memo')], mul: 2 }],
              text: 'Your mouth opens. You think of forty initials in a margin, and shut it again, and let go of the handle as if it were hot.',
              fx: [st('mind', -3)],
              goto: 'station.playback',
            },
          ],
        },
        {
          label: 'Stop. Let go of the handle.',
          text: [
            { if: [npc('lia', 'companion')], t: 'The reel coasts and stops. In the corridor Lia looks at your face, then at the floor. "How far did you let it get?" She does not wait to be told.' },
            { t: 'The reel coasts and stops. The low sound does not stop with it. It goes on for a while, somewhere beneath the floor, and then it is only a building again.' },
          ],
          fx: [st('mind', -2)],
          goto: 'station.playback',
        },
      ],
    },

    // ---------------------------------------------------------- the shaft
    {
      id: 'station.shaft',
      title: 'The listening shaft',
      text: 'A round hall under a concrete dome. In the centre, bolted to the floor, a steel collar a metre across, and inside it nothing. Cables hang over the lip into the dark. Words are chalked on the steel.',
      choices: [
        {
          label: 'Read the chalk', once: true,
          text: '*CEL-CE-ASCULTĂ.* The one who listens. Under it, in other hands: tally marks, a cross, *iartă-ne*, and one neat line in an engineer\'s print: *It is not an echo.*',
          fx: [set('know_listener'), note('the_listener'), st('mind', -4)],
        },
        {
          label: 'Drop a bolt', once: true, time: 5,
          text: 'You count to sixty. No strike, no splash. Further than sound can climb. You notice you are holding your breath, so as not to be the loudest thing in the hall.',
          fx: [snd('silence'), st('mind', -4), tense(5)],
        },
        {
          label: 'Listen at the collar', time: 10,
          text: [
            { if: [has('silent_bell')], t: 'Stillness with a grain in it, like the pause after a question. In your pack the bronze has gone cold against your spine. Whatever is asked for down there, you have brought it.' },
            { t: 'Stillness with a grain in it, like the pause after a question. It is not empty. It is waiting, and not for a voice. For some one sound, which it was promised, and has not had.' },
          ],
          fx: [st('mind', -8), tense(8), note('station_waiting')],
        },
        {
          label: 'Ring the bell over the shaft', needs: [has('silent_bell')],
          hint: 'It is waiting for a sound you do not carry.',
          text: 'You hold the bell out over the collar, at arm\'s length, the way the old women held it at dusk, and swing.',
          goto: 'station.bell',
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.bell',
      title: 'The answer',
      text: 'The bell with no clapper makes no sound, as ever. Then, from far down the shaft, a bell answers: one stroke, soft, exactly in time. You swing again. It answers again, and it is nearer.',
      choices: [
        {
          label: 'Keep ringing, and do not stop',
          text: 'You ring. It answers. You ring. Between one stroke and the next there is no gap left to stand in, and the hall, the masts and the valley lean in to hear a sound that is not there.',
          fx: [snd('bell'), ending('silent_bell')],
        },
        {
          label: 'Stop. Back away.',
          text: 'You close your hand on the bronze. Below, the bell strikes once more, alone, and waits. You go out backwards. It is still waiting when the steel doors meet.',
          fx: [set('bell_refused'), st('mind', -12), tense(15), note('station_refused')],
          goto: 'station.corridor',
        },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'station_book', tab: 'fact', title: 'Forty-one in, none out', text: 'The visitors\' book at Station Ecou: forty-one people signed in on the last day. Nobody signed out.' },
  { id: 'station_masts', tab: 'question', title: 'Where the masts look', text: 'Every microphone mast at the station faces the same way, down toward the valley. What were they pointed at, or what turned them?' },
  { id: 'station_breaker', tab: 'fact', title: 'Hand cranks only', text: 'Somebody at the station cut the power on purpose and took the breaker handle. "It rides the hum of the mains."' },
  { id: 'station_tone', tab: 'fact', title: 'A tone from below', text: 'The survey\'s borehole picked up a low steady sound from beneath it. They decided to play it back down the hole and map the echo.' },
  { id: 'station_return', tab: 'fact', title: 'The return', text: 'The echo came back changed, with sound in it they had not sent. Then it came back early. Then it came back before they played anything.' },
  { id: 'station_letter', tab: 'person', title: 'The director', text: 'He wrote to ask permission to stop, and did not send it. He sat with his chair turned the way the masts are turned.' },
  { id: 'station_cook', tab: 'fact', title: 'The cook did not stand up', text: 'Forty trays laid in the station canteen, none touched. The cook was at the stove when they all stood. A lit stove. A fire.' },
  { id: 'station_reel', tab: 'fact', title: 'I played Reel 9', text: 'I turned the handle. It played the forest, then this room, then me, slightly before I did it.' },
  { id: 'station_turned', tab: 'question', title: 'The masts have turned', text: 'Since I played the reel, the masts face the building. Were they ever listening to the valley, or only to whoever last made that sound?' },
  { id: 'station_waiting', tab: 'question', title: 'What the shaft is waiting for', text: 'The borehole is not empty and it is not waiting for a voice. It wants one particular sound. Which, and who promised it?' },
  { id: 'station_refused', tab: 'fact', title: 'The bell was answered', text: 'I rang the bell with no clapper over the shaft and a bell rang back from below, nearer each time. I stopped. It has not.' },
];
