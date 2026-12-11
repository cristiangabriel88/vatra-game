import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, cue, daylight, discover, flag, give, hasTag, hurt, loot, lowMind, noflag, not, note, season, set, snd,
  st, tense, v, wx,
} from '../../engine/dsl';

export const location: LocationDef = {
  id: 'train',
  name: 'The Abandoned Train',
  blurb: 'Five carriages and a locomotive stopped on an embankment, every door open, nobody aboard.',
  kind: 'train',
  ink: { x: 82, y: 14 },
  if: [flag('tunnel_through')],
  routes: [
    { id: 'via_tunnel', name: 'Through Tunnel No. 4', desc: 'Along the line from the halt and through the tunnel. There is no other way onto the embankment.', min: 210, risk: 2, tags: ['rail'] },
  ],
  start: 'train.embankment',
  scenes: [
    // ----------------------------------------------------------- embankment
    {
      id: 'train.embankment',
      title: 'The embankment',
      text: [
        { if: [v('visits_train', '>=', 2), afterDark()], t: `The train stands black against the sky. You know where its last carriage stood before: by the leaning telegraph pole. The pole is a carriage-length behind it now.` },
        { if: [v('visits_train', '>=', 2)], t: `The train, as you left it. Not quite. The rear carriage stood level with the leaning telegraph pole. Now the pole is a full carriage-length behind, and the rails between are bright.` },
        { if: [afterDark()], t: `A locomotive and five carriages stand on the embankment under the stars, every door open on the meadow side. No lamp in any window. The grass has grown up through the steps.` },
        { if: [season('winter', 'firstsnow')], t: `A locomotive and five carriages, stopped. Snow lies on the roofs and has drifted in at the open doors, a white tongue on each doorstep with no footprint in it.` },
        { t: `A black locomotive and five green carriages stand on the embankment above a hay meadow. Every door hangs open on the same side. Grass has grown up through the steps.` },
      ],
      choices: [
        { label: 'The locomotive', goto: 'train.cab' },
        { label: 'The second-class carriage', goto: 'train.second' },
        { label: 'The dining car', goto: 'train.dining' },
        { label: 'The sleeping car', goto: 'train.sleeper' },
        { label: `The guard's van`, goto: 'train.van' },
        { label: 'The rear carriage, over the washout', goto: 'train.last' },
        {
          label: 'Pace out the distance to the pole', if: [v('visits_train', '>=', 2)], once: true, time: 15,
          text: `Twenty-two metres, near enough. There are no wheel-slide marks, no dropped sand. Under the train the rail beams are dry. Behind it they are dry too. It did not roll there. It is simply further along than it was.`,
          fx: [note('train_moved'), st('mind', -4), tense(6)],
        },
        {
          label: 'Lie in the meadow grass below', if: [daylight(), not(wx('rain', 'downpour', 'storm', 'snow', 'blizzard'))], time: 30, daily: true,
          text: [
            { if: [season('winter', 'firstsnow')], t: `You sit instead, on your pack, in the shelter of the bank. The carriages tick as the weak sun reaches them. A wren goes in at one door and out at another.` },
            { t: `The bank is thick with thyme and late scabious. You lie in it. Above you the carriages tick in the sun like cooling pans, and a lark goes up and up.` },
          ],
          fx: [st('mind', 6), st('rest', 6), tense(-8), snd('birds')],
        },
        { label: 'Head home', goto: 'leave' },
      ],
    },

    // ------------------------------------------------------------ locomotive
    {
      id: 'train.cab',
      title: 'The locomotive',
      text: [
        { if: [v('visits_train', '>=', 2)], t: `The cab. Regulator shut, brake wound on, as before. The firebox door is open a hand's width. You are almost sure you closed it.` },
        { t: `The cab smells of cold oil and cinders. Regulator shut, brake wound on, a tea can on the shelf over the firehole. Whoever stopped this train stopped it properly, and then got down.` },
      ],
      choices: [
        { label: 'Shovel coal from the tender', once: true, time: 20, text: `Good hard steam coal, tonnes of it. You take what a back can carry.`, fx: [give('coal', 5)] },
        { label: 'Take more coal', if: [v('visits_train', '>=', 2)], once: true, time: 20, text: `The tender is no emptier for your last visit.`, fx: [give('coal', 4)] },
        {
          label: `Open the driver's locker`, once: true, time: 15,
          text: `A storm lantern with a full font, wrapped in a jacket. A sealed tin of carbide for the headlamp. A photograph of a woman and a dog, which you leave.`,
          fx: [give('storm_lamp'), give('carbide', 2)],
        },
        {
          label: 'Put your hand in the firebox', once: true,
          text: `Clinker, ash, cold iron. And at the back, under the arch, the ash is faintly grey-pink, the way ash is an hour after a fire. You take your hand out.`,
          fx: [st('mind', -3), tense(5), cue('moths')],
        },
        {
          label: 'Climb onto the boiler for the view', once: true, risk: 'uncertain', time: 15,
          outcomes: [
            {
              w: 3, mods: [{ if: [wx('rain', 'drizzle', 'downpour', 'frost', 'snow')], mul: 0.5 }],
              text: `From the dome you see the line run on east, dead straight, into forest that goes blue with distance. No station. No smoke. One buzzard turning.`,
              fx: [st('mind', 3)],
            },
            {
              w: 1,
              text: `The handrail comes away in your hand. You slide down the boiler's flank and land on the running plate, shoulder first.`,
              fx: [hurt('shoulder'), st('health', -5)],
            },
          ],
        },
        { label: 'Climb down', goto: 'train.embankment' },
      ],
    },

    // ---------------------------------------------------------- second class
    {
      id: 'train.second',
      title: 'Second class',
      text: [
        { if: [afterDark()], t: `A corridor, eight compartments. Your light slides along brass and worn plush. Coats on hooks, cases in the racks. On one door, the blind is drawn down.` },
        { t: `A corridor and eight compartments in worn green plush. Coats still hang on the hooks. Cases sit in the racks. A newspaper lies open on a seat, folded to the crossword, half done.` },
      ],
      choices: [
        { label: 'Go through the luggage racks', once: true, time: 30, text: `You take the cases down one by one and try not to read the labels.`, fx: [loot('luggage'), loot('luggage', 1)] },
        {
          label: `Open the child's satchel`, once: true, time: 10,
          text: `Exercise books, a pencil box, an apple gone to leather. And a cassette with no label, wound to the middle, wrapped in a handkerchief as if it were breakable.`,
          fx: [give('unmarked_cassette'), tense(3)],
        },
        {
          label: 'Pick up the tickets on the floor', once: true, time: 10,
          text: `A dozen, all punched. Line 417, but the stations: Nouăfântâni. Valea Ascultării. Cap de Linie Nord. You know the line's stops from the timetable boards. None of these is one.`,
          fx: [note('train_tickets'), st('mind', -2)],
        },
        {
          label: 'Finish the crossword', once: true, time: 20,
          text: `Seven across, "what the fire keeps", five letters. Somebody has pencilled V-A-T-R and stopped. You fill in the A. It is absurd how much better this makes you feel.`,
          fx: [st('mind', 5), tense(-4)],
        },
        { label: 'The compartment with the blind down', goto: 'train.compartment' },
        { label: 'Back outside', goto: 'train.embankment' },
      ],
    },
    {
      id: 'train.compartment',
      title: 'The blind',
      text: [
        { if: [flag('train_blind_opened')], t: `The sixth compartment, door slid back, blind up now. An empty compartment like the others. You keep telling yourself so.` },
        { if: [flag('train_blind_refused')], t: `The sixth compartment. Door shut, blind down. Last time someone slid it shut against you. Its handle now points straight down.` },
        { if: [lowMind()], t: `The sixth compartment. Blind down, door shut. The blind's cord swings a little, and goes on swinging, in a carriage with no draught in it and nobody but you.` },
        { t: `The sixth compartment. Its door is shut and the blind is drawn to the windowsill, the only one in the train. The handle is clean where the others are dull.` },
      ],
      choices: [
        {
          label: 'Listen at the door', if: [noflag('train_blind_opened')],
          text: `The rest of the train makes small sounds: metal ticking, a fly at a window. Behind this door there is no sound at all. Not even that.`,
          fx: [tense(6), snd('silence')],
        },
        {
          label: 'Slide the door open', if: [noflag('train_blind_opened')], risk: 'risky', time: 5,
          outcomes: [
            {
              w: 5, mods: [{ if: [hasTag('light')], mul: 1.5 }, { if: [daylight()], mul: 1.4 }],
              text: `Six seats. Six coats folded on them, six pairs of shoes set beneath, toes outward. Nothing else. The air is warm, and smells of people, recently.`,
              fx: [set('train_blind_opened'), st('mind', -4), tense(6), note('train_six')], goto: 'train.inside',
            },
            {
              w: 4, mods: [{ if: [afterDark()], mul: 1.5 }, { if: [flag('train_blind_refused')], mul: 1.5 }],
              text: `The door slides a hand's width and is slid shut again, firmly, from the other side. You are in the corridor's far end before you have decided to move.`,
              fx: [st('mind', -10), tense(12), snd('creak'), set('train_blind_refused')],
            },
          ],
        },
        {
          label: 'Leave it shut', if: [noflag('train_blind_opened')], once: true,
          text: [
            { if: [flag('train_blind_refused')], t: `You leave the handle alone. Whoever is in there has already told you once. Walking away, you feel you have been polite, and that it was noticed.` },
            { t: `You take your hand off the handle. Some doors are shut by people who mean it. Walking away, you feel, absurdly, that you have been polite.` },
          ],
          fx: [st('mind', 2), tense(-3)],
        },
        { label: 'Go in', if: [flag('train_blind_opened')], goto: 'train.inside' },
        { label: 'Back along the corridor', goto: 'train.second' },
      ],
    },
    {
      id: 'train.inside',
      title: 'Six coats',
      text: `Six coats, folded the same way, collar to hem. Six pairs of shoes, a child's among them. On the inside of the window glass, a film of breath has not quite gone.`,
      choices: [
        {
          label: 'Take what is in the rack', once: true, time: 15,
          text: `One case only. You lift it down quietly, as you would in a room where someone was sleeping.`,
          fx: [loot('luggage'), st('mind', -2)],
        },
        {
          label: 'Raise the blind', once: true,
          text: [
            { if: [afterDark()], t: `It runs up with a snap. Outside, the dark meadow. In the film of breath on the glass a small finger has drawn a house with smoke coming from it.` },
            { t: `It runs up with a snap. Meadow, sky, an ordinary day. In the film of breath on the glass a small finger has drawn a house with smoke coming from it.` },
          ],
          fx: [st('mind', -3), tense(4)],
        },
        { label: 'Step out and slide the door shut', goto: 'train.compartment' },
      ],
    },

    // ---------------------------------------------------------------- dining
    {
      id: 'train.dining',
      title: 'The dining car',
      text: [
        { if: [afterDark()], t: `White cloths float in the dark like a row of small ponds. Places are laid at every table. The cutlery gives your light back in pieces.` },
        { t: `Tables laid for lunch: white cloths, CFR crests on the plates, napkins folded into fans. Soup has dried to a brown ring in every bowl. A fly walks the rim of a glass.` },
      ],
      choices: [
        {
          label: 'Touch the cup at the end table', once: true,
          text: `One coffee cup, half full, set a little apart. The others are skinned with dust. This one is faintly, unmistakably warm against your knuckles.`,
          fx: [set('train_cup_felt'), note('train_cup'), tense(6), st('mind', -2)],
        },
        {
          label: 'Drink it', if: [flag('train_cup_felt')], once: true, risk: 'uncertain',
          outcomes: [
            { w: 3, text: `Real coffee, sweet, with chicory under it. It is exactly as you take it. You did not know how you take it until now.`, fx: [st('water', 8), st('mind', 6), st('rest', 6), st('warmth', 4)] },
            { w: 1, text: `It is warm and tastes of nothing whatever, not even water. Your stomach turns over once, slowly, and stays uneasy.`, fx: [hurt('gutrot'), st('mind', -5)] },
          ],
        },
        { label: 'Search the galley', once: true, time: 30, text: `Lockers of railway dishes, and behind them the stores the cook never opened.`, fx: [loot('pantry'), loot('kitchen', 1)] },
        { label: 'Search the galley again', if: [v('visits_train', '>=', 2)], once: true, time: 20, text: `A locker you would swear was empty last time is not.`, fx: [loot('pantry', 1), tense(2)] },
        {
          label: 'Sit at a laid place', once: true, time: 10,
          text: [
            { if: [afterDark()], t: `Heavy fork, heavy knife, a napkin stiff with starch. In the black window your reflection sits across from you, napkin on its knee. For one minute you are simply someone travelling.` },
            { t: `Heavy fork, heavy knife, a napkin stiff with starch. Through the window the meadow goes by at no speed at all. For one minute you are simply someone travelling.` },
          ],
          fx: [st('mind', 4), tense(-4)],
        },
        { label: 'Back outside', goto: 'train.embankment' },
      ],
    },

    // --------------------------------------------------------------- sleeper
    {
      id: 'train.sleeper',
      title: 'The sleeping car',
      text: [
        { if: [afterDark()], t: `Narrow berths behind sliding doors, blankets turned down by an attendant's hand. In the dark, every pillow has the same dent. You do not hold your light near any for long.` },
        { t: `Polished wood, narrow berths, blankets turned down at one corner. Each pillow has a dent in it. A pair of spectacles lies folded on a book, keeping somebody's place.` },
      ],
      choices: [
        { label: 'Go through the berths', once: true, time: 30, text: `Washbags, slippers, a nightshirt still pinned in its shop folds.`, fx: [loot('luggage'), loot('clothes')] },
        { label: 'Strip a berth of its blanket', once: true, time: 5, text: `CFR, grey, with a red stripe. Heavier than it looks.`, fx: [give('blanket')] },
        {
          label: 'Lie down in an empty berth', if: [daylight()], time: 60, daily: true,
          text: `Clean linen, a window full of sky. You sleep for an hour, as people sleep on trains, trusting someone else to be awake. Nothing comes. When you get up, the dent in the pillow is yours.`,
          fx: [st('rest', 14), st('mind', 4), tense(-6)],
        },
        { label: 'The briefcase in berth nine', goto: 'train.briefcase' },
        { label: 'Back outside', goto: 'train.embankment' },
      ],
    },
    {
      id: 'train.briefcase',
      title: 'Berth nine',
      text: `A grey fibre briefcase stands on the made-up berth, straps buckled. A stencil on the lid: S.C.A. «ECOU», INV. 0217. The bed has not been slept in. The window is unlatched.`,
      choices: [
        {
          label: 'Unbuckle it and read the papers', once: true, time: 25,
          text: `Travel orders for a technician: report to the acoustic research station, upper valley. A sketch map with the station ringed in red. A typed page headed "Listening shaft, depth log", every figure a multiple of nine.`,
          fx: [discover('station'), set('know_station'), note('station_ecou'), note('train_briefcase'), tense(4)],
        },
        {
          label: 'Take the pass from the lid pocket', if: [noflag('got_badge')], once: true,
          text: `A laminated card on a clip. STAȚIA DE CERCETĂRI ACUSTICE «ECOU». Access level 2. The photograph is of a young woman who is trying not to smile for it.`,
          fx: [give('station_badge'), set('got_badge')],
        },
        { label: 'Take the useful odds and ends', once: true, time: 10, text: `A technician's pockets, in a pocket of the case.`, fx: [loot('lab', 1)] },
        { label: 'Back to the corridor', goto: 'train.sleeper' },
      ],
    },

    // ------------------------------------------------------------------- van
    {
      id: 'train.van',
      title: `The guard's van`,
      text: [
        { if: [afterDark()], t: `The guard's van: a stove, a desk on a hinge, a brake wheel. Flags rolled up in their rack, red and green. In your light the mail sacks look like people sitting against the wall.` },
        { t: `A stove, a hinged desk, a brake wheel wound hard on. Red and green flags rolled up in a rack. Mail sacks slump against the wall, and a wooden box is stencilled OBIECTE GĂSITE: lost property.` },
      ],
      choices: [
        {
          label: 'Go through the mail sack', once: true, time: 30,
          text: `Bills, a seed catalogue, postcards of the sea. At the bottom, one envelope with a wax seal and no address at all. Something in it shifts like sand.`,
          fx: [give('sealed_envelope'), give('newspaper', 2)],
        },
        {
          label: 'Read a postcard or two', once: true, time: 10,
          text: `"Weather fine. Mama's leg is better. We will be up for the plums." A blue sea, a striped umbrella. You put it back in the sack, facing inward.`,
          fx: [st('mind', 2)],
        },
        { label: `Search the guard's lockers`, once: true, time: 20, text: `Detonators long since damp, lamp oil, the tools of a man who expected ordinary trouble.`, fx: [loot('rail'), loot('tools')] },
        { label: 'The lost-property box', goto: 'train.watches' },
        { label: 'Back outside', goto: 'train.embankment' },
      ],
    },
    {
      id: 'train.watches',
      title: 'Lost property',
      text: [
        { if: [flag('train_watch_taken')], t: `Umbrellas, a single glove, and the tray of watches, each with its string tag. All stopped at nine minutes past three. The gap where the running one lay is still clean in the dust.` },
        { t: `Umbrellas, one glove, a tray of watches with string tags. Every watch has stopped at nine minutes past three. Except one, a steel pocket watch, ticking away, some hours wrong.` },
      ],
      choices: [
        {
          label: 'Read the tags', once: true, time: 10,
          text: `Each tag gives a date found and a seat number. The dates run over eleven years. The stopped time does not vary by a minute.`,
          fx: [note('train_watches'), tense(4)],
        },
        {
          label: 'Take the watch that runs', once: true,
          text: `It is warm, as if from a waistcoat. Its tag has no date and no seat, only a pencilled tick. You turn the crown out of habit. It did not need winding.`,
          fx: [give('pocket_watch'), set('train_watch_taken')],
        },
        { label: 'Take an umbrella apart for its ribs', once: true, time: 15, needs: [hasTag('blade')], hint: 'You need a blade to cut the cloth away.', text: `Steel ribs, good black cloth.`, fx: [give('cloth', 2), give('scrap_metal', 1)] },
        { label: 'Close the box', goto: 'train.van' },
      ],
    },

    // ---------------------------------------------------------- last carriage
    {
      id: 'train.last',
      title: 'The rear carriage',
      text: [
        { if: [wx('rain', 'downpour', 'storm')], t: `Rain has taken more of the bank. The rear carriage leans out over the washout with one bogie over nothing, creaking long and slow. Water runs from its doorway.` },
        { t: `Under the last carriage the embankment has washed out. One bogie hangs in air above a slope of raw clay. The carriage leans, door open, and its luggage has slid into a heap at the low end.` },
      ],
      choices: [
        {
          label: 'Climb in and work down to the luggage', once: true, risk: 'risky', time: 30,
          outcomes: [
            {
              w: 5, mods: [{ if: [hasTag('rope')], mul: 1.8 }, { if: [wx('rain', 'downpour', 'storm', 'frost')], mul: 0.6 }],
              text: `You go down the tilted corridor hand over hand along the window rail. The heap gives up three good cases. The carriage creaks the whole time, but it holds.`,
              fx: [loot('luggage'), loot('luggage'), loot('rare')],
            },
            {
              w: 3,
              text: `The floor shifts a hand's breadth with a bang like a gun. You are flung into the seat frames and climb out with one case and a split scalp.`,
              fx: [hurt('cut'), st('health', -8), loot('luggage', 1), tense(8), snd('crack')],
            },
            {
              w: 1,
              text: `A case you pull brings the heap down on your arm. You hear the wrist go before you feel it. Getting out one-handed takes a long, careful, sweating time.`,
              fx: [hurt('fracture'), st('health', -12), st('mind', -4), tense(8)],
            },
          ],
        },
        {
          label: 'Look at the washout from below', once: true, time: 15,
          text: `The clay is scored in long parallel grooves, as if the bank had been drawn out from under the train by a rake. At the bottom, a wheel-tapper's hammer lies clean in the mud.`,
          fx: [give('hammer'), tense(3)],
        },
        {
          label: 'Stand back and watch the carriage lean', once: true,
          text: `It leans. A swallow's nest is cemented under the gutter, empty for the year. If the carriage goes, the nest goes. Neither has, yet.`,
          fx: [st('mind', 1)],
        },
        { label: 'Back along the train', goto: 'train.embankment' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'train_tickets', tab: 'question', title: 'Stations that are not there', text: 'Tickets on the stopped train are punched for Nouăfântâni, Valea Ascultării, Cap de Linie Nord. Line 417 has no such stops. Where were they all going?' },
  { id: 'train_watches', tab: 'fact', title: 'Nine minutes past three', text: 'Every watch in the lost-property box stopped at 03:09, though they were found over eleven years. One steel pocket watch was still running.' },
  { id: 'train_cup', tab: 'question', title: 'The warm cup', text: 'In the dining car the soup has dried in the bowls, but one coffee cup was still warm. Who is being served?' },
  { id: 'train_moved', tab: 'question', title: 'A carriage-length', text: 'The train has moved one carriage-length east since I first saw it. No marks on the rails, brake still wound on. Is it still arriving?' },
  { id: 'train_six', tab: 'fact', title: 'Six coats', text: 'In the compartment with the blind down: six coats folded alike, six pairs of shoes with the toes outward, breath still on the glass. As if they had got ready for bed.' },
  { id: 'train_briefcase', tab: 'fact', title: 'The technician in berth nine', text: 'A Station Ecou technician was travelling up on this train with orders and a map. The berth was never slept in, and the window was unlatched.' },
];
