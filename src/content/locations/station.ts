import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, any, bondUp, canLight, cue, daylight, ending, flag, give, has, hasTag, hurt, loot, noflag, note, npc,
  remember, set, snd, st, stat, take, tense, wearTool, wx,
} from '../../engine/dsl';

// Read here, set in lia.ts: `lia_will_destroy`, `lia_will_finish`, `lia_betrayed`, `lia_kept_reel`, `lia_turned_away`,
// `lia_named`, `lia_secret`, `lia_tell_radio`.
// Set here, read in lia.ts: `station_lia_knew` (she showed she knew the place before she was named),
// `station_read_operator` (you read her name in the archive), `station_reel_cut` (she cut Reel 9 with you),
// `station_lia_heard` (she finished the playback).

const NEEDS_LIGHT = 'There are no windows past here. You need a light.';
const DARK_INSIDE = 'It is dark inside. You need a light.';
const seeInside = any(daylight(), canLight());
/** She is with you, and you know her name. */
const withLia = [npc('lia', 'companion'), flag('lia_named')];
/** She is with you, and still calls herself Maria. */
const withMaria = [npc('lia', 'companion'), noflag('lia_named')];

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
      desc: 'Concrete slabs laid for lorries, heaved up by roots. The long way round, and the only way with a surface.',
    },
    {
      id: 'over_ridge', name: 'Over the north ridge', min: 200, risk: 3, tags: ['ridge', 'deep'],
      desc: 'Straight up through old fir and down the rock on the far side. Shorter on the map. Nobody has been up there in a long while.',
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
        { if: [wx('fog', 'mist')], t: 'A wire fence comes out of the fog, and behind it grey buildings with flat roofs. On the gate, a metal plate: STAȚIA «ECOU». Beside the card slot a small red lamp is lit.' },
        { if: [afterDark()], t: 'The fence, the gate and the flat roofs behind them are all one grey. The only light in the whole clearing is a red lamp the size of a lentil, beside the card slot.' },
        { t: 'The forest ends at a high wire fence. Behind it are low concrete buildings and a field of thin grey masts. On the gate, a metal plate: STAȚIA «ECOU». Beside the card slot a small red lamp is lit.' },
      ],
      choices: [
        {
          label: 'Put the pass in the slot', needs: [has('station_badge')], hint: 'The slot is for a card.',
          text: 'The slot takes the card and gives it back warm. The gate lock clicks open. Nothing else in this valley has had power for weeks.',
          fx: [tense(3)],
          goto: 'station.yard',
        },
        {
          label: 'Cut through the fence', if: [noflag('station_cut')], time: 20,
          needs: [hasTag('cut_metal')], hint: 'The mesh is too thick for a knife. Bolt cutters would do it.',
          text: 'Each wire parts with a small flat snap, and the trees send the sound back. You bend the mesh open and crawl through on your knees.',
          fx: [set('station_cut'), wearTool('cut_metal')],
          goto: 'station.yard',
        },
        { label: 'Go through the gap you cut', if: [flag('station_cut')], goto: 'station.yard' },
        {
          label: 'Go in by Lia\'s way', if: withLia, time: 5,
          text: 'She walks past the gate to a drain cover behind the guard hut, and lifts it with two fingers. "Nobody ever locked this. We used it when we were late for the shift."',
          fx: [remember('lia', 'She showed you the way in under the fence.')],
          goto: 'station.yard',
        },
        {
          label: 'Follow Maria', if: withMaria, time: 5,
          text: 'She walks past the gate without looking at it, straight to a drain cover behind the guard hut, and lifts it. Then she sees your face. "It was a guess," she says. It was not.',
          fx: [set('station_lia_knew'), remember('lia', 'She knew the way in under the station fence.')],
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
              text: 'You climb the mesh at the gatepost, throw your coat over the barbed wire and drop down on the far side. The fence rattles for a while after you let go of it.',
              goto: 'station.yard',
            },
            {
              w: 2,
              text: 'The top wire is barbed, and newer than the rest. It cuts your palm open from the heel to the finger, and you drop back down on the outside, holding your wrist.',
              fx: [hurt('cut'), st('health', -6)],
            },
            {
              w: 2,
              text: 'You get over. The barbs keep a strip of your trouser leg, and you land badly on the concrete with one foot twisted under you.',
              fx: [hurt('sprain'), st('health', -5)],
              goto: 'station.yard',
            },
          ],
        },
        { label: 'Look in the guard hut', goto: 'station.hut' },
        { label: 'Head home', goto: 'leave' },
      ],
    },
    {
      id: 'station.hut',
      title: 'The guard hut',
      text: 'A hut with one window, outside the fence. A chair, a kettle, a paraffin heater. A visitors\' book lies open, with a pencil tied to it on a string.',
      choices: [
        {
          label: 'Read the visitors\' book', once: true, time: 5,
          text: 'The last page is a single day. Forty-one names in the In column, with times, in forty-one different hands. The Out column beside them is empty all the way down.',
          fx: [st('mind', -3), note('station_book')],
        },
        {
          label: 'Search the hut', once: true, time: 20,
          text: 'A guard\'s small comforts: a drawer of odds and ends, a tin under the chair. The heater sloshes when you tilt it. There is still paraffin in it.',
          fx: [loot('junk'), loot('trade'), give('lamp_oil')],
        },
        { label: 'Back to the gate', goto: 'station.fence' },
      ],
    },
    {
      id: 'station.yard',
      title: 'The yard',
      text: [
        { if: [flag('played_reel')], t: 'The yard, as you left it: generator hall, main block, mast field. But every shadow on the concrete seems to have moved a little since you went in.' },
        { t: 'A concrete yard between the buildings, with no leaves blown into it. On the left, the generator hall. Ahead, the main block, its door open a hand\'s width. On the right, the mast field.' },
      ],
      choices: [
        { label: 'Go into the main block', needs: [seeInside], hint: DARK_INSIDE, goto: 'station.corridor' },
        { label: 'Go into the generator hall', needs: [seeInside], hint: DARK_INSIDE, goto: 'station.generator' },
        { label: 'Walk out to the mast field', goto: 'station.masts' },
        { label: 'Back out to the gate', goto: 'station.fence' },
      ],
    },
    {
      id: 'station.masts',
      title: 'The mast field',
      text: [
        { if: [flag('played_reel')], t: 'The masts have turned. Every grey head now faces the main block, and the door you came out of. Not one of them is moving.' },
        { if: [afterDark()], t: 'Rows of thin masts, each with a grey microphone on top. You cannot see much past the first rows, but the heads you can see all point the same way.' },
        { t: 'Hundreds of thin masts in rows, each with a grey microphone on top, like dead sunflowers. Every one of them points the same way, down toward the valley.' },
      ],
      choices: [
        {
          label: 'Sight along one', if: [noflag('played_reel'), daylight()], once: true, time: 5,
          text: 'You stand behind a mast and look where it points. Trees, then the valley beyond them. Somewhere down there is your clearing. You would need a map and a ruler to be sure, and you decide not to check.',
          fx: [st('mind', -3), note('station_masts')],
        },
        {
          label: 'Stand among them a while', if: [noflag('played_reel')], once: true, time: 15,
          text: [
            { if: [wx('wind', 'gale', 'storm')], t: 'The wind crosses the guy wires and the whole field hums one soft low note, hundreds of wires at once. You stay until your hands are cold.' },
            { if: [wx('frost', 'snow')], t: 'Every wire has a coat of frost on it, and the field is ruled in thin white lines. You stand among them until your feet go numb.' },
            { t: 'A spider has hung her web from one of the microphones to its guy wire. She has gone on working here, catching whatever comes. You watch her until your legs ache.' },
          ],
          fx: [st('mind', 5), tense(-5)],
        },
        {
          label: 'Strip a mast for its wire', once: true, time: 30,
          needs: [any(hasTag('pliers'), hasTag('cut_metal'))], hint: 'You need pliers or cutters.',
          text: 'The cable comes out of the mast in one long pull. The grey head tips forward as it goes slack. You do not strip a second one.',
          fx: [give('copper_wire', 2), give('cable')],
        },
        {
          label: 'Walk between the rows', if: [flag('played_reel')], once: true, time: 5,
          text: 'Each head seems to have turned a little further by the time you pass it. It happens only while you are not looking. When you stop and look, none of them moves.',
          fx: [cue('shadow'), st('mind', -6), tense(8), note('station_turned')],
        },
        { label: 'Back to the yard', goto: 'station.yard' },
      ],
    },
    {
      id: 'station.generator',
      title: 'The generator hall',
      text: 'Two diesel generators the size of lorries, cold and silent. The tank gauges read full. The main breaker has been switched off, and then its handle has been sawn off and taken away.',
      choices: [
        {
          label: 'Read the label wired to the breaker', once: true,
          text: 'A luggage label, written in pencil: *Do not restore. It rides the hum of the mains. Hand cranks only.* Nothing here explains the red lamp at the gate.',
          fx: [st('mind', -2), note('station_breaker')],
        },
        {
          label: 'Search the fitters\' benches', once: true, time: 40,
          text: 'Every tool has its outline painted on the board, and most outlines still have their tool. Somebody kept a tidy hall.',
          fx: [loot('workshop'), loot('tools')],
        },
        {
          label: 'Look over the generators', was: 'Look over the sets', once: true, time: 10,
          text: 'Clean oil, tight belts, dead batteries. Without the breaker handle they are forty tonnes of scrap. Whoever took the handle meant it to stay gone.',
        },
        { label: 'Back to the yard', goto: 'station.yard' },
      ],
    },

    // --------------------------------------------------------- main block
    {
      id: 'station.corridor',
      title: 'The corridor',
      text: [
        { if: [daylight()], t: 'Green linoleum, doors on both sides, each with a painted number. Daylight comes in as far as the canteen. Past that the doors are padded, and it is completely dark.' },
        { t: 'Green linoleum, doors on both sides, each with a painted number. Your light reaches a few doors ahead. Further down, the doors are padded.' },
      ],
      choices: [
        { label: 'Go into the offices', goto: 'station.offices' },
        { label: 'Go into the canteen', goto: 'station.canteen' },
        { label: 'Go into the laboratories', goto: 'station.labs' },
        { label: 'Go into the tape archive', needs: [canLight()], hint: NEEDS_LIGHT, goto: 'station.archive' },
        { label: 'Open the padded door', needs: [canLight()], hint: NEEDS_LIGHT, goto: 'station.playback' },
        { label: 'Go to the steel doors at the end', needs: [canLight()], hint: NEEDS_LIGHT, goto: 'station.shaft' },
        {
          label: 'Ask Lia about the doors', if: withLia, once: true,
          text: 'She walks ahead without a light. "Offices. Canteen. Labs. Archive." At the padded door she does not slow down or look at it. "And the borehole, at the end. They built all of this around the borehole."',
          fx: [bondUp('lia', 3), remember('lia', 'She walked the station corridor in the dark and named every door but one.')],
        },
        {
          label: 'Ask Maria about the doors', if: withMaria, once: true,
          text: '"How would I know?" She says it with her hand already on the canteen door, which she has opened without looking for the handle. She takes her hand away and does not say anything else.',
          fx: [set('station_lia_knew'), remember('lia', 'She opened a station door without looking for the handle.')],
        },
        { label: 'Out to the yard', goto: 'station.yard' },
      ],
    },
    {
      id: 'station.offices',
      title: 'The offices',
      text: 'Six desks, six typewriters under their covers, coats on the stand. On every desk the pencils lie side by side, ready for an inspection. A door at the back says DIRECTOR.',
      choices: [
        {
          label: 'Go through the desks', once: true, time: 30,
          text: 'Carbon paper, ration slips, a knitted pencil case. Under one blotter, a typed memorandum, with forty sets of initials in the margin.',
          fx: [give('station_memo'), loot('papers')],
        },
        {
          label: 'Read the survey log', once: true, time: 15,
          text: '*Borehole at 400 m and still open below. Hydrophone records a low tone from beneath, steady, no source. Proposal: play it back down the bore and map the cavity by its echo.* Approved, and stamped.',
          fx: [note('station_tone')],
        },
        {
          label: 'Go through the coats', once: true, time: 15,
          text: 'Tram tickets from a city far from here. A boiled sweet. A letter that starts *Dragă mamă* and stops. They hung these up meaning to take them down at five.',
          fx: [loot('clothes'), st('mind', -2)],
        },
        { label: 'Go into the director\'s office', goto: 'station.director' },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.director',
      title: 'The director\'s office',
      text: 'A wide desk, a dead telephone, a window onto the mast field. On the wall, a valley map: eight red pins in a ring, a ninth in the middle at the shrine, and one black pin in empty forest near your cabin.',
      choices: [
        {
          label: 'Read the letter on the blotter', once: true, time: 5,
          text: '*Comrade Minister, I must report that the return now precedes the signal. I do not ask you to believe it. I ask only for permission to stop.* No signature. No envelope.',
          fx: [note('station_letter'), st('mind', -3)],
        },
        {
          label: 'Open the map drawer', if: [noflag('got_surveyor_map')], time: 10,
          text: 'A printed survey sheet, with contours and a stamp. Where the black pin is, it shows a round clearing. Your own map shows only forest there. Bearings are pencilled in from a small square: your cabin.',
          fx: [give('surveyor_map'), set('got_surveyor_map')],
        },
        {
          label: 'Force the desk drawer', once: true, time: 15,
          needs: [any(hasTag('pry'), hasTag('lockpick'))], hint: 'It is locked. A bar or a pick would open it.',
          text: 'A red notebook, every entry dated in neat writing. You turn back from the end to find the last one. You pass today\'s date. The page after today is written on too.',
          fx: [give('red_notebook'), st('mind', -4), tense(6)],
        },
        {
          label: 'Look out of the window',
          text: [
            { if: [afterDark()], t: 'Outside the glass it is dark, and you can see only your own light in it. You know the masts are out there.' },
            { if: [flag('played_reel')], t: 'The masts are facing the building. From here you can see they are not facing all of it, only this end. This window, or near enough.' },
            { t: 'The mast field, row on row, every head turned the same way. The director\'s chair is set at an angle to the desk. He sat looking where the masts look.' },
          ],
        },
        { label: 'Back to the offices', goto: 'station.offices' },
      ],
    },
    {
      id: 'station.canteen',
      title: 'The canteen',
      text: 'Long tables with forty trays set out: bowl, spoon, a slice of bread gone grey and hard. The soup has dried brown in every bowl. No chair is pushed back. No spoon has been used.',
      choices: [
        {
          label: 'Read the slate at the serving hatch', once: true,
          text: '*Thursday. Ciorbă. Forty.* Under it, smaller, in different chalk: *They all stood up together. I was at the stove. I did not stand up.*',
          fx: [note('station_cook'), st('mind', -3)],
        },
        {
          label: 'Search the kitchen', once: true, time: 30,
          text: 'A big iron range, its firebox raked clean. Whoever stayed by it kept it going for some days. The store shelves have been gone through carefully, not greedily.',
          fx: [loot('pantry'), loot('kitchen')],
        },
        {
          label: 'Sit down at a place', once: true, time: 15,
          text: [
            { if: [daylight()], t: 'You sit where someone was about to sit. Sun comes through the high windows and lies across the tables. For a few minutes it is only a canteen, and you are only tired.' },
            { t: 'You sit where someone was about to sit, and set your light down by the tray. For a few minutes it is only a canteen, and you are only tired.' },
          ],
          fx: [st('rest', 4), st('mind', 4), tense(-6)],
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.labs',
      title: 'The laboratories',
      text: 'Benches of oscilloscopes with blank grey screens, coils of cable, soldering irons in their stands. Along one wall, a shelf of sealed preserving jars, each labelled in the same handwriting. All of them are empty.',
      choices: [
        {
          label: 'Search the benches', once: true, time: 30,
          text: 'Drawers of parts, sorted by someone patient. You take what a cabin can use.',
          fx: [loot('lab')],
        },
        {
          label: 'Search the store cupboard', once: true, time: 30,
          text: 'Spare valves in boxes, reels of wire, lenses wrapped in tissue paper. A mug that says, in enamel, *Cel mai bun tată*. Best dad.',
          fx: [loot('lab')],
        },
        {
          label: 'Open the first-aid cabinet', was: 'The first-aid cabinet', once: true, time: 10,
          text: 'A white tin box with a red cross, its seal already broken. Someone took a little and left the rest in order.',
          fx: [loot('medicine')],
        },
        {
          label: 'Look at the radio on the end bench', once: true, time: 5,
          text: [
            { if: [flag('lia_tell_radio'), flag('lia_named')], t: 'A short-wave set, switched off, its dial left at forty-one, just left of the red mark. Lia\'s number. The station listened to its own masts on this.' },
            { if: [flag('lia_tell_radio')], t: 'A short-wave set, switched off, its dial left at forty-one, just left of the red mark. The number Maria begged you to keep off.' },
            { t: 'A short-wave set, switched off. The dial has been left at forty-one, just left of a red mark painted on the glass.' },
          ],
          fx: [st('mind', -1)],
        },
        {
          label: 'Read the labels on the jars', once: true, time: 10,
          text: '*Corridor, 14:00. Yard, 18:30. Canteen, at lunch.* Dates and times. Someone was collecting the air of rooms. One jar, at the back, says only: *Shaft head. During.*',
          fx: [set('station_read_jars'), st('mind', -2)],
        },
        {
          label: 'Take the jar from the back', if: [flag('station_read_jars')], once: true,
          text: 'It weighs what an empty jar weighs. Held near your ear, the room sounds very far away. You wrap it in a cloth before you pack it.',
          fx: [give('jar_still_air'), st('mind', -3)],
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.archive',
      title: 'The tape archive',
      text: 'Steel shelves, floor to ceiling, of tape reels in flat tins, each numbered in white paint. The dust lies evenly on all of them. Your light finds the gap at once: 8, then 10.',
      choices: [
        {
          label: 'Read the archive record book', once: true, time: 15,
          text: '*Reel 7: return matches signal.* *Reel 8: return altered. Four seconds of material not ours.* Then: *Return arrives early.* Then, gone over twice in ink: *Return received before playback began.*',
          fx: [set('station_read_ledger'), note('station_return'), st('mind', -4), tense(5)],
        },
        {
          label: 'Turn to the last entry', if: [flag('station_read_ledger')], once: true, time: 5,
          text: '*Reel 9. Full playback, 14 October, 22:00. Return received 21:51. Operator: L. Marin.* Nine minutes early. Below, in pencil, one word in another hand: *liniștea*. The quiet.',
          fx: [set('know_hush'), set('station_read_operator'), note('the_hush'), note('station_operator'), st('mind', -6), tense(6)],
        },
        {
          label: 'Open a tin at random', was: 'Open a can at random', once: true, time: 5,
          text: 'Reel 3, *Forest ambient, 05:40*. The tape inside has been pulled off the hub and cut into pieces no longer than a finger. So has Reel 4. So has every one you try.',
          fx: [st('mind', -2)],
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.playback',
      title: 'The playback room',
      text: [
        { if: [flag('lia_betrayed'), flag('lia_kept_reel')], t: 'A room lined in grey felt, with one chair and a tape deck with a hand crank. The chair is pushed back. Reel 9 hangs off the deck, played to the end, and its tape lies in loose loops all over the floor.' },
        { if: [flag('station_reel_cut')], t: 'A room lined in grey felt, with one chair and a tape deck with a hand crank. The deck is empty. Short pieces of brown tape lie on the felt where Lia cut it.' },
        { t: 'A room lined in grey felt: walls, floor, ceiling, the back of the door. Your steps make no sound. There is one chair, and one tape deck with a hand crank.' },
      ],
      choices: [
        {
          label: 'Look back for Lia', if: withLia, once: true,
          text: [
            { if: [flag('lia_will_finish')], t: 'She has come in past you and is standing at the deck, one hand on the crank. "I am all right," she says, before you can ask.' },
            { t: 'She has stopped a full step short of the doorway, hands up her sleeves. "I will wait here. If you hear me call you from inside that room, it is not me."' },
          ],
          fx: [remember('lia', 'She stood at the door of the playback room.'), tense(5)],
        },
        {
          label: 'Look back for Maria', if: withMaria, once: true,
          text: 'She has stopped a full step short of the doorway, hands up her sleeves. "I will wait here," she says. "Do not touch the crank." You had not said anything about a crank.',
          fx: [set('station_lia_knew'), remember('lia', 'She would not go into the playback room, and knew about the crank.'), tense(5)],
        },
        {
          label: 'Ask Lia what she came here to do', once: true, goto: 'station.lia',
          if: [...withLia, any(flag('lia_will_destroy'), flag('lia_will_finish')), noflag('lia_betrayed'), has('echo_reel'), noflag('station_reel_cut')],
        },
        {
          label: 'Open the steel can on the deck', if: [noflag('station_reel_cut')], once: true,
          text: 'Quarter-inch tape, labelled in red grease pencil: *9. NU REDAȚI.* Do not play. The can has no dust on it. Everything else in this station does.',
          fx: [give('echo_reel'), tense(4)],
        },
        {
          label: 'Sit in the chair', once: true, time: 10,
          text: 'The felt soaks up every sound. You hear your own blood, then your eyelids. It is the quietest place you have ever been, and it was built by people who had measured something quieter.',
          fx: [snd('silence'), st('mind', -3)],
        },
        {
          label: 'Thread Reel 9 on the deck', needs: [has('echo_reel')], hint: 'The deck is empty.', time: 5,
          text: 'The tape runs through the guides as if it knew the way. You pull up the chair.',
          goto: 'station.reel',
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.lia',
      title: 'What she came for',
      text: [
        { if: [flag('lia_will_destroy'), flag('lia_secret')], t: 'Lia holds out her hand for the can. "I pressed the key that night. I can do this much." She has a pair of scissors from the lab in her other hand.' },
        { if: [flag('lia_will_destroy')], t: 'Lia holds out her hand for the can. "Reel 9 gets cut, like the others. Here, where it was made." She has a pair of scissors from the lab in her other hand.' },
        { if: [flag('lia_secret')], t: 'Lia sits down in the chair. "I stopped it at the half. Nine minutes left." She lays her hand flat on the crank. "I pressed the key once. I will finish it."' },
        { t: 'Lia sits down in the chair and lays her hand flat on the crank. "Nine minutes left on it. I want to hear what answers. Thread it for me."' },
      ],
      choices: [
        {
          label: 'Hold the tape while she cuts it', if: [flag('lia_will_destroy')], time: 20,
          text: 'You pull the tape off the hub a length at a time, and she cuts each length no longer than a finger. Neither of you speaks. When the hub is bare she puts the scissors down and lets out a long breath.',
          fx: [take('echo_reel'), set('station_reel_cut'), note('station_lia_cut'), bondUp('lia', 8), st('mind', 6), tense(-8),
            remember('lia', 'You held Reel 9 while she cut it up.')],
          goto: 'station.playback',
        },
        {
          label: 'Keep the reel from her', if: [flag('lia_will_destroy')],
          text: '"You want to hear it." She puts the scissors down on the deck. "Then you will hear it without me in the room." She goes out into the corridor and waits there.',
          fx: [bondUp('lia', -6), remember('lia', 'You would not let her cut Reel 9.')],
          goto: 'station.playback',
        },
        {
          label: 'Sit on the floor beside her', if: [flag('lia_will_finish')], time: 15,
          text: 'You thread the tape and she turns the crank. Forest, then this room, then the two of you. Then nothing at all for nine minutes, and Lia listens to all of it with her eyes shut. When it ends she is smiling.',
          fx: [take('echo_reel'), set('played_reel'), set('station_lia_heard'), note('station_lia_heard'), note('station_reel'),
            snd('static'), bondUp('lia', 8), st('mind', -8), tense(8), remember('lia', 'You sat with her while she finished the playback.')],
          goto: 'station.playback',
        },
        {
          label: 'Wait for her in the corridor', if: [flag('lia_will_finish')], time: 15,
          text: 'You thread the tape for her and shut the padded door. Out in the corridor you hear nothing at all. After a while she comes out and closes the door behind her. "Quiet," she says. "Properly quiet."',
          fx: [take('echo_reel'), set('played_reel'), set('station_lia_heard'), note('station_lia_heard'), bondUp('lia', 3), tense(6)],
          goto: 'station.playback',
        },
        {
          label: 'Take her hand off the crank', if: [flag('lia_will_finish')],
          text: 'She lets you. She sits for a while with her hands in her lap, then gets up out of the chair. "You will not always be in the room," she says. She is not angry.',
          fx: [bondUp('lia', -5), remember('lia', 'You took her hand off the crank before she could finish Reel 9.')],
          goto: 'station.playback',
        },
      ],
    },
    {
      id: 'station.reel',
      title: 'Reel 9',
      text: 'The tape lies across the heads. The crank is cool and turns easily either way. A card taped to the deck says, in capitals: IF YOU MUST, DO NOT ANSWER.',
      choices: [
        {
          label: 'Turn the crank', time: 10,
          text: 'First, forest: leaves moving, a branch, water far off. Then the forest again, laid over itself a moment late. Then a moment early. Then something low and steady under both, which is not on the tape.',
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
      text: 'Your hand is still turning the crank. The speaker plays this room: felt, quiet, a handle going round. It is exact. And it is slightly ahead of you.',
      choices: [
        {
          label: 'Keep turning', once: true, time: 5,
          text: 'On the tape, a chair creaks. You shift your weight, and the chair creaks, exactly the same. Then, on the tape, someone in this room breathes in to speak.',
          fx: [snd('breath'), st('mind', -10), tense(10)],
        },
        {
          label: 'Answer it', risk: 'risky',
          outcomes: [
            {
              w: 3,
              text: 'You say one word. The felt swallows it. A moment later the speaker says it back in your own voice, slowly and carefully, as if making sure it had it right.',
              fx: [snd('voice'), set('answered_voice'), hurt('marked'), st('mind', -8), tense(10)],
              goto: 'station.playback',
            },
            {
              w: 2, mods: [{ if: [has('station_memo')], mul: 2 }],
              text: [
                { if: [has('station_memo')], t: 'You open your mouth. You think of forty sets of initials in a margin, and shut it again, and let go of the handle as if it were hot.' },
                { t: 'You open your mouth. Your eyes go to the card on the deck, DO NOT ANSWER, and you shut it again and let go of the handle as if it were hot.' },
              ],
              fx: [st('mind', -3)],
              goto: 'station.playback',
            },
          ],
        },
        {
          label: 'Stop. Let go of the handle.',
          text: [
            { if: withLia, t: 'The reel slows and stops. In the corridor Lia looks at your face, then at the floor. "How far did you let it get?" She does not wait for an answer.' },
            { if: withMaria, t: 'The reel slows and stops. In the corridor Maria is white to the lips. "How far did it get?" she asks, and then, too late: "Whatever that was."' },
            { t: 'The reel slows and stops. The low sound does not stop with it. It goes on for a while, somewhere under the floor, and then the building is quiet again.' },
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
      text: [
        { if: [flag('lia_turned_away'), npc('lia', 'gone'), noflag('lia_betrayed')], t: 'A round hall under a concrete dome. In the centre, a steel collar a metre across, and inside it nothing. On the floor by the collar lie a grey city coat, folded, and a pair of town shoes.' },
        { if: [flag('bell_refused')], t: 'The round hall, the steel collar, the cables over the edge. The air is colder than when you left it. Down below, something is still waiting for the next stroke.' },
        { t: 'A round hall under a concrete dome. In the centre, bolted to the floor, a steel collar a metre across, and inside it nothing. Cables hang over the edge into the dark. There is chalk writing on the steel.' },
      ],
      choices: [
        {
          label: 'Look at the coat', once: true, time: 5,
          if: [flag('lia_turned_away'), npc('lia', 'gone'), noflag('lia_betrayed')],
          text: 'The coat is folded neatly, lining out, the shoes set side by side on top of it. On the steel beside them, in fresh chalk: *Am rămas până la capăt.* I stayed to the end. It is signed L.',
          fx: [note('station_coat'), st('mind', -8), tense(4)],
        },
        {
          label: 'Read the chalk', once: true,
          text: '*CEL-CE-ASCULTĂ.* The one who listens. Under it, in other hands: tally marks, a cross, *iartă-ne*, forgive us, and one neat line in an engineer\'s capitals: *It is not an echo.*',
          fx: [set('know_listener'), note('the_listener'), st('mind', -4)],
        },
        {
          label: 'Drop a bolt down the shaft', was: 'Drop a bolt', once: true, time: 5,
          text: 'You count to sixty. No sound of it hitting anything. You notice you are breathing through your mouth, so as not to be the loudest thing in the hall.',
          fx: [snd('silence'), st('mind', -4), tense(5)],
        },
        {
          label: 'Listen at the collar', time: 10,
          text: [
            { if: [has('silent_bell')], t: 'Silence, but not empty, like the pause after a question. In your pack the bronze bell has gone cold against your back. Whatever is wanted down there, you have brought it.' },
            { if: [flag('bell_refused')], t: 'Silence, but not empty. You stopped ringing, and it has not stopped waiting. You can hear it waiting.' },
            { t: 'Silence, but not empty, like the pause after a question. It is not waiting for a voice. It is waiting for one particular sound, which it was promised and has not had.' },
          ],
          fx: [st('mind', -8), tense(8), note('station_waiting')],
        },
        {
          label: 'Ring the bell over the shaft', needs: [has('silent_bell')],
          hint: 'It is waiting for a sound you do not carry.',
          text: 'You hold the bell out over the collar at arm\'s length, the way the old women in the village held it, and swing it.',
          goto: 'station.bell',
        },
        { label: 'Back to the corridor', goto: 'station.corridor' },
      ],
    },
    {
      id: 'station.bell',
      title: 'The answer',
      text: 'The bell has no clapper and makes no sound. Then, from far down the shaft, a bell answers: one soft stroke, exactly in time. You swing again. It answers again, nearer.',
      choices: [
        {
          label: 'Keep ringing, and do not stop (this ends it)',
          text: 'You ring. It answers. You ring again, and the answer comes sooner, until there is no gap between them at all. The hall, the masts and the whole valley go quiet to listen.',
          fx: [snd('bell'), ending('silent_bell')],
        },
        {
          label: 'Stop ringing and back away',
          text: 'You close your hand over the bronze. Below, the bell strikes once more on its own, and waits. You back out of the hall. It is still waiting when the steel doors close.',
          fx: [set('bell_refused'), st('mind', -12), tense(15), note('station_refused')],
          goto: 'station.corridor',
        },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'station_book', tab: 'fact', title: 'Forty-one in, none out', text: 'The visitors\' book at Station Ecou: forty-one people signed in on the last day. Nobody signed out.' },
  { id: 'station_masts', tab: 'question', title: 'Where the masts point', text: 'Every microphone mast at the station points the same way, down toward the valley. What were they pointed at, or what turned them?' },
  { id: 'station_breaker', tab: 'fact', title: 'Hand cranks only', text: 'Someone at the station switched off the power on purpose and took the breaker handle. "It rides the hum of the mains."' },
  { id: 'station_tone', tab: 'fact', title: 'A tone from below', text: 'The station\'s borehole picked up a low, steady sound from beneath it. They decided to play it back down the hole and map the echo.' },
  { id: 'station_return', tab: 'fact', title: 'The return', text: 'The echo came back changed, with sounds in it they had not sent. Then it came back early. Then it came back before they had played anything.' },
  { id: 'station_letter', tab: 'person', title: 'The director', text: 'He wrote to ask permission to stop, and never sent it. His chair is turned the way the masts are turned.' },
  { id: 'station_cook', tab: 'fact', title: 'The cook did not stand up', text: 'Forty trays laid out in the station canteen, none touched. The cook was at the stove when everyone stood up. He was by a lit fire.' },
  { id: 'station_reel', tab: 'fact', title: 'I played Reel 9', text: 'I turned the crank. It played the forest, then the room, then me, a moment before I did anything.' },
  { id: 'station_turned', tab: 'question', title: 'The masts have turned', text: 'Since the reel was played, the masts face the building. Were they ever listening to the valley, or only to whoever last made that sound?' },
  { id: 'station_waiting', tab: 'question', title: 'What the shaft is waiting for', text: 'The borehole is not empty, and it is not waiting for a voice. It wants one particular sound. Which one, and who promised it?' },
  { id: 'station_refused', tab: 'fact', title: 'The bell was answered', text: 'I rang the bell with no clapper over the shaft, and a bell rang back from below, nearer each time. I stopped. It has not.' },
  { id: 'station_operator', tab: 'person', title: 'Operator: L. Marin', text: 'The archive book names the operator on the night of Reel 9: L. Marin. Someone with that name was at the controls when the quiet came.' },
  { id: 'station_coat', tab: 'person', title: 'I stayed to the end', text: 'By the shaft I found a grey city coat, folded, and a pair of town shoes. In chalk: "Am rămas până la capăt." Signed L. I sent her away, and she came here.' },
  { id: 'station_lia_cut', tab: 'fact', title: 'Reel 9 is cut', text: 'Lia cut Reel 9 into pieces in the playback room while I held the tape. Like all the others now.' },
  { id: 'station_lia_heard', tab: 'person', title: 'Nine minutes of nothing', text: 'Lia finished the playback of Reel 9. What came back was nine minutes of nothing at all. She came out smiling.' },
];
