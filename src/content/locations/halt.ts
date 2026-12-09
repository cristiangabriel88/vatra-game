import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, any, cue, discover, ending, flag, give, has, hasTag, hurt, inc, loot, noflag, not, note, npc,
  npcTo, phase, season, set, snd, st, take, takeTag, talk, tense, v, wx,
} from '../../engine/dsl';

const gripTool = any(hasTag('wrench'), hasTag('pliers'));

export const location: LocationDef = {
  id: 'halt',
  name: 'Halt Km 41',
  blurb: 'A one-platform railway halt on line 417, where the signal still shows green to nobody.',
  kind: 'rail',
  ink: { x: 52, y: 24 },
  real: { x: 58, y: 28 },
  routes: [
    { id: 'ridge_path', name: 'The ridge path', desc: 'Over the bare shoulder of the ridge, then down through beech to the line.', min: 120, risk: 1, tags: ['ridge'] },
    { id: 'north_stream', name: 'North along the stream', desc: 'Follow the water up until the drain pipe, where the railway crosses it.', min: 140, risk: 1, tags: ['water'] },
  ],
  start: 'halt.platform',
  scenes: [
    // ------------------------------------------------------------ platform
    {
      id: 'halt.platform',
      title: 'Halt Km 41',
      text: [
        { if: [flag('signal_fixed'), v('visits_halt', '>=', 2)], t: `The halt again. The signal burns a true green now, and the railheads have a faint shine, as if something has been using them.` },
        { if: [afterDark()], t: `One platform, one bench, one enamel sign: KM 41. In the dark the signal's green glass is the only colour for a long way in either direction.` },
        { if: [wx('snow', 'blizzard', 'frost')], t: `White lies unbroken along the platform edge. The sign says KM 41. The rails come out of the trees and go back into them, two black lines ruled on a clean page.` },
        { if: [wx('mist', 'fog')], t: `The platform ends in mist at both ends. An enamel sign, KM 41. Somewhere above you a green light hangs in the grey with nothing visibly holding it up.` },
        { t: `A single platform of cinders and old rail beams, a bench, an enamel sign: KM 41. Rails come out of the trees and go back into them. A signal shows green to nobody.` },
      ],
      choices: [
        { label: 'The signal', goto: 'halt.signal' },
        { label: `The signalman's hut`, goto: 'halt.hut' },
        { label: 'The lever frame', goto: 'halt.frame' },
        { label: 'The coal bunker', goto: 'halt.bunker' },
        { label: 'The water crane', goto: 'halt.crane' },
        { label: 'Walk out along the line', goto: 'halt.line' },
        {
          label: 'Sit on the bench a while', time: 90,
          text: [
            { if: [afterDark()], t: `You sit. The cold comes up through the slats. Nothing passes, and the not-passing has a kind of patience to it.` },
            { if: [wx('clear', 'mild')], t: `Sun on the bench slats. A wagtail works along the ballast, tail going like a pump handle. For an hour you are only a passenger, early for a train.` },
            { if: [wx('rain', 'drizzle', 'downpour')], t: `Rain ticks on the platform canopy, what is left of it. The rails shine. You watch the drops run along them and fall off at the joints.` },
            { t: `You sit. Wind in the telegraph wire, a slow note that rises and settles. Somebody carved initials in the bench, and a heart, and then crossed out the heart.` },
          ],
          fx: [st('mind', 3), st('rest', 4), tense(-4)],
        },
        { label: 'The platform at night', if: [phase('evening', 'night')], goto: 'halt.night' },
        { label: 'Head home', goto: 'leave' },
      ],
    },

    // -------------------------------------------------------------- signal
    {
      id: 'halt.signal',
      title: 'The signal',
      text: [
        { if: [flag('signal_fixed')], t: `The lamp burns behind its green glass with an ordinary, honest flame. The arm stands at clear. Up the line, the rails seem to lean towards it.` },
        { t: `A lattice post, a lamp behind coloured glass. It shows green. Shade the glass with your hand and look closer: there is no flame in it at all.` },
      ],
      choices: [
        {
          label: 'Open the cabinet at its foot', if: [noflag('halt_diagnosed')], time: 20,
          text: `The door is not locked, only stiff. Inside, a smell of green rust and mouse.`,
          fx: [set('halt_diagnosed'), note('halt_green')], goto: 'halt.cabinet',
        },
        { label: 'The relay cabinet', if: [flag('halt_diagnosed')], goto: 'halt.cabinet' },
        {
          label: 'Climb the post and fill the lamp', if: [flag('halt_diagnosed'), noflag('halt_lamp')],
          needs: [has('lamp_oil')], hint: 'The reservoir is dry. It wants a flask of lamp oil.',
          risk: 'risky', time: 30,
          outcomes: [
            {
              w: 5, mods: [{ if: [wx('rain', 'downpour', 'frost', 'snow', 'gale', 'storm', 'blizzard')], mul: 0.5 }, { if: [hasTag('rope')], mul: 1.6 }],
              text: `Iron rungs, cold through your palms. At the top you fill the reservoir and trim the wick. From up here the line is a seam drawn through the whole forest.`,
              fx: [take('lamp_oil'), set('halt_lamp'), st('mind', 3)],
            },
            {
              w: 3,
              text: `A rung turns under your boot. You come down the last three metres faster than you went up, and land on the ankle. The oil flask is still in your fist, unspilled.`,
              fx: [hurt('sprain'), st('health', -8), tense(6)],
            },
            {
              w: 1,
              text: `Halfway up, the post shivers, as a rail does before a train. You hold on until it stops. Then you finish the job with your teeth set.`,
              fx: [take('lamp_oil'), set('halt_lamp'), st('mind', -4), tense(8)],
            },
          ],
        },
        {
          label: 'Light the lamp and set the signal', if: [flag('halt_contacts'), flag('halt_lever'), flag('halt_lamp'), noflag('signal_fixed')],
          needs: [hasTag('firestarter')], hint: 'You need something to light the wick.', time: 15,
          text: `The wick takes. You throw the red lever and the arm answers, clean, with a sound like a gate latching. A real green now. Far up the line, something clicks in reply.`,
          fx: [set('signal_fixed'), note('halt_fixed'), st('mind', 8), tense(-6), snd('creak')],
        },
        { label: 'Back to the platform', goto: 'halt.platform' },
      ],
    },
    {
      id: 'halt.cabinet',
      title: 'The relay cabinet',
      text: [
        { if: [flag('halt_contacts')], t: `New copper bright among the old. The relays sit with their tongues clean, waiting for a current, or for whatever this line uses instead.` },
        { t: `Contacts coated green, one wire rotted clean through. The rod from the lever frame will not shift. And the post rings hollow when knocked: the lamp is dry. Three faults.` },
      ],
      choices: [
        {
          label: 'Clean the contacts and splice in new wire', if: [noflag('halt_contacts')],
          needs: [gripTool, has('copper_wire')], hint: 'Pliers or a wrench to work the terminals, and copper wire for the splice.',
          time: 60,
          text: `You scrape each contact to bright metal and twist in the new length. Dull work, finger-numbing. When the last terminal is tight, a relay ticks over, once, without being asked.`,
          fx: [take('copper_wire'), set('halt_contacts'), tense(3)],
        },
        {
          label: 'Read the card pinned inside the door', once: true,
          text: `A maintenance card. Monthly inspections, each initialled R.T., years of them. The last line is not a date. It says: "Showing clear. Did not set it."`,
          fx: [st('mind', -2)],
        },
        { label: 'Back to the signal', goto: 'halt.signal' },
      ],
    },

    // ---------------------------------------------------------- lever frame
    {
      id: 'halt.frame',
      title: 'The lever frame',
      text: [
        { if: [flag('halt_lever')], t: `Three levers under a lean-to roof. All three move now. The red one comes over heavy and sweet, and you feel the wire take up all the way to the post.` },
        { t: `Three levers in an iron frame under a lean-to, handles polished by one pair of hands. Two move. The third, painted red, has rusted where it stands.` },
      ],
      choices: [
        {
          label: 'Try the red lever', if: [noflag('halt_diagnosed')],
          text: `You lean your whole weight on it. It might as well be part of the hill.`,
        },
        {
          label: 'Free the seized lever', if: [flag('halt_diagnosed'), noflag('halt_lever')],
          needs: [gripTool], hint: 'The pivot nut wants a wrench, or pliers at a pinch.',
          risk: 'uncertain', time: 45,
          outcomes: [
            {
              w: 3, mods: [{ if: [hasTag('wrench')], mul: 2 }],
              text: `The nut gives a quarter turn, shrieks, gives another. You work the lever back and forth until the rust comes out as red flour and the catch drops home.`,
              fx: [set('halt_lever'), snd('creak'), st('rest', -4)],
            },
            {
              w: 1,
              text: `The tool slips off the nut and your own strength goes through your shoulder instead. The lever has not moved. You stand breathing until the pain agrees to be dull.`,
              fx: [hurt('shoulder'), st('health', -5)],
            },
          ],
        },
        {
          label: 'Pull one of the working levers', once: true,
          text: `It comes over easily. A long way off, out of sight, points clack across. You have changed where something will go. You put the lever back.`,
          fx: [tense(3)],
        },
        { label: 'Back to the platform', goto: 'halt.platform' },
      ],
    },

    // ------------------------------------------------------------------ hut
    {
      id: 'halt.hut',
      title: `The signalman's hut`,
      kind: 'cabin',
      text: [
        { if: [flag('hearth_halt')], t: `The hut is warm to its corners. The pot-bellied stove ticks, the kettle on it mutters, and the window has steamed so the halt outside is only a green smear.` },
        { if: [npc('radu', 'met')], t: `Radu's hut: a cot, a desk, a cold iron stove with a line of ash across the front of its door. Everything squared to the edge of everything else.` },
        { t: `One room, tarred boards. A cot made tight as a parcel, a desk, a pot-bellied stove gone cold with ash heaped neatly inside. A CFR cap hangs on a nail.` },
      ],
      onEnter: [set('know_hearth_houses'), note('nine_hearths')],
      choices: [
        {
          label: 'Someone is here', if: [npc('radu', 'unknown')],
          text: `A man in a heavy railway coat stands from the desk, slowly, both hands in view. Grey moustache, pencil behind the ear. "You are not on the timetable," he says. It is nearly a joke.`,
          fx: [npcTo('radu', 'meet'), talk('radu')],
        },
        { label: 'Speak with Radu', if: [npc('radu', 'met')], fx: [talk('radu')] },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_halt')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: `You tip the coals onto the old ash and lay the logs. The stove draws at once, greedily, like something that was only holding its breath. The cap on the nail stirs.`,
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_halt'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Warm yourself at the stove', if: [flag('hearth_halt')], time: 30,
          text: `You sit with your boots on the fender. The stove hums. On the desk the pencil lies exactly parallel to the ruler, and for a while that seems like enough order for one world.`,
          fx: [st('warmth', 15), st('mind', 4), st('rest', 4), tense(-6)],
        },
        {
          label: 'Take the signal log from the desk', once: true, time: 10,
          text: `A record book in a tidy hand. Arrivals, departures, initials. The last entry is 03:09, arr., and it is written again on the next line, and the next, for eleven pages.`,
          fx: [give('signal_log'), note('halt_log'), tense(3)],
        },
        {
          label: 'Read the timetable on the wall', once: true, time: 10,
          text: `Line 417, printed. Four trains a day, all struck through. One service is added below in pencil: 03:09. No origin. No destination. You unpin it and fold it small.`,
          fx: [give('timetable'), set('know_0309'), note('halt_0309')],
        },
        { label: 'Go through the shelf and the cot locker', once: true, time: 25, text: `Tin mugs, a housewife's order to everything. You take only what looks spare.`, fx: [loot('kitchen'), loot('rail', 1)] },
        { label: 'Back to the platform', goto: 'halt.platform' },
      ],
    },

    // --------------------------------------------------------------- bunker
    {
      id: 'halt.bunker',
      title: 'The coal bunker',
      text: [
        { if: [wx('rain', 'drizzle', 'downpour')], t: `Walls of rail beams, three sides, a tin lid. Rain has made the coal shine like wet slate. Black water runs out underneath and down between the rails.` },
        { t: `A bunker of upright rail beams with a tin lid. Coal slopes to the back in a black heap. A shovel-shaped clean patch on the wall shows where the shovel used to hang.` },
      ],
      choices: [
        { label: 'Fill your pack from the front', once: true, time: 15, text: `Greasy lumps, heavy for their size. Your hands will be black for days.`, fx: [give('coal', 4)] },
        { label: 'Pick over what has rolled loose', if: [v('visits_halt', '>=', 2)], once: true, time: 15, text: `Less than last time. You take the good pieces from along the wall.`, fx: [give('coal', 2)] },
        { label: 'Search the lean-to behind', once: true, time: 25, text: `Oil cans, a broken trolley wheel, things kept because railways keep things.`, fx: [loot('rail')] },
        {
          label: 'Dig into the back of the slope', once: true, risk: 'uncertain', time: 30,
          outcomes: [
            {
              w: 3, mods: [{ if: [hasTag('dig')], mul: 2 }],
              text: `The big lumps are at the back, and under them a lineman's canvas roll that somebody meant to come back for.`,
              fx: [give('coal', 3), loot('rail', 1)],
            },
            {
              w: 1,
              text: `The slope lets go all at once. You get your face clear and your leg mostly clear. Something sharp in the coal has opened your shin through the cloth.`,
              fx: [hurt('cut'), st('health', -6), give('coal', 2)],
            },
          ],
        },
        { label: 'Back to the platform', goto: 'halt.platform' },
      ],
    },

    // ---------------------------------------------------------------- crane
    {
      id: 'halt.crane',
      title: 'The water crane',
      text: [
        { if: [season('winter')], t: `The crane stands like a gallows for giants. An icicle as long as your arm hangs from the spout, and the low sun has got inside it and cannot get out.` },
        { t: `An iron column with a swinging arm and a leather hose, for filling engines. The tank on its trestle still holds water. You can hear it, a slow slap, when the wind leans on it.` },
      ],
      choices: [
        {
          label: 'Work the valve and drink', if: [not(season('winter'))], time: 10,
          text: `It coughs rust, then runs clear and very cold, tasting of iron and rain. You drink from your hands until your teeth ache.`,
          fx: [st('water', 20), st('warmth', -2)],
        },
        {
          label: 'Break off the icicle', if: [season('winter')], time: 5,
          text: `It rings when it snaps. You suck the end of it like a child. It tastes of nothing, cleanly.`,
          fx: [st('water', 8), st('warmth', -4), st('mind', 2)],
        },
        {
          label: 'Look into the tank', once: true, risk: 'uncertain', time: 15,
          outcomes: [
            {
              w: 3,
              text: `You climb the trestle. Black water, a skin of leaves, your own head against the sky. A second later the reflection's ripples settle. You had not touched the water.`,
              fx: [st('mind', -3), tense(4), note('halt_tank')],
            },
            {
              w: 1,
              text: `The trestle ladder is green with slime. Your boot goes and you catch yourself by one arm, which objects.`,
              fx: [hurt('shoulder'), st('health', -4)],
            },
          ],
        },
        { label: 'Back to the platform', goto: 'halt.platform' },
      ],
    },

    // ----------------------------------------------------------------- line
    {
      id: 'halt.line',
      title: 'The line',
      text: [
        { if: [flag('signal_fixed')], t: `Beyond the platform ramp the rails run both ways into the trees. The railheads are bright now, a thin silver line down each, the way rails look when trains run.` },
        { t: `Beyond the platform ramp the rails run both ways into the trees, rust-brown, straight as a held note. Fireweed has seeded between the rail beams. Nothing has cut it.` },
      ],
      choices: [
        {
          label: 'Look east along the rails', once: true, time: 20,
          text: `You walk until the halt is small behind you. Far ahead the line enters a hillside through a brick mouth, round and black. A number plate beside it catches the light: 4.`,
          fx: [discover('tunnel'), note('halt_tunnel_seen')],
        },
        { label: 'Walk west into the cutting', time: 15, goto: 'halt.cutting' },
        {
          label: 'Put your ear to the rail',
          text: [
            { if: [flag('train_refused')], t: `Cold iron against your ear. Nothing in it, not even the small tickings of metal cooling. The rails are silent now.` },
            { if: [flag('signal_fixed')], t: `A faint, even singing, a very long way off. It does not get nearer. It does not stop.` },
            { t: `Cold iron. The sound of your own blood, and under that, perhaps, the sound of a great many kilometres of nothing.` },
          ],
          fx: [snd('silence')],
        },
        { label: 'Back to the platform', goto: 'halt.platform' },
      ],
    },
    {
      id: 'halt.cutting',
      title: 'The cutting',
      text: [
        { if: [phase('dawn', 'dusk')], t: `Rock walls either side, ferns in the cracks. Where a slip has buried the line, three roe deer stand on the rails, licking something from the iron. They look at you and go on.` },
        { if: [season('winter', 'firstsnow')], t: `The cutting holds the cold like a cellar. A slip of earth and broken rock lies across the line, the rails going in under it, and the snow on top is unmarked.` },
        { t: `Rock walls either side, dripping, hung with fern. A slip of earth and young birch has come down across the line. The rails go in under it. They do not obviously come out.` },
      ],
      choices: [
        {
          label: 'Stand and watch the deer', if: [phase('dawn', 'dusk')], time: 15,
          text: `Their ears turn like small sails. One sneezes. They have no opinion of you at all, and it is the kindest thing that has happened in days.`,
          fx: [st('mind', 6), tense(-6)],
        },
        {
          label: 'Climb the slip to see beyond', once: true, risk: 'risky', time: 30,
          outcomes: [
            {
              w: 5, mods: [{ if: [hasTag('staff')], mul: 1.6 }, { if: [wx('rain', 'downpour', 'snow', 'frost')], mul: 0.6 }],
              text: `From the top: the rails come out the far side clean and carry on west. Odd. Wedged in the birch roots, a track worker's bag, rained on and forgotten.`,
              fx: [loot('rail'), loot('tools')],
            },
            {
              w: 4,
              text: `The loose stones run like grain. You ride it down on your side, and when it stops your ankle is under you at an angle it does not care for.`,
              fx: [hurt('sprain'), st('health', -7), tense(5)],
            },
          ],
        },
        { label: 'Gather dead birch from the slip', once: true, time: 25, text: `The slide brought down more wood than it buried.`, fx: [give('branches', 3), give('birch_bark', 2)] },
        { label: 'Back along the line', goto: 'halt.line' },
      ],
    },

    // ---------------------------------------------------------------- night
    {
      id: 'halt.night',
      title: 'The platform at night',
      text: [
        { if: [flag('train_refused')], t: `The halt in the dark. The green lamp burns, the bench waits, but the place has the feel of a station after the last service, when the staff have gone home.` },
        { if: [flag('signal_fixed')], t: `The halt in the dark. Your green lamp is the one clear thing in the valley. The rails catch it and carry it off in both directions, thinner and thinner.` },
        { t: `The halt in the dark. Frost on the bench, the rails a little paler than the ballast. The signal shows its flameless green. It is a long time until morning.` },
      ],
      choices: [
        {
          label: 'Wait for the 03:09',
          if: [flag('signal_fixed'), flag('know_0309'), has('passenger_ticket'), noflag('train_refused')],
          time: 180,
          text: `You sit with the ticket in your fist, thumb on the dent where the station's name is pressed. The cold takes your feet, then your knees. Somewhere a clock you cannot see reaches nine minutes past three.`,
          fx: [st('warmth', -10), st('rest', -6)],
          goto: 'halt.train',
        },
        {
          label: 'Wait and see what comes',
          if: [noflag('train_refused'), any(noflag('signal_fixed'), noflag('know_0309'), not(has('passenger_ticket')))],
          time: 150,
          text: [
            { if: [noflag('signal_fixed')], t: `Hours of cold. Far off, a whistle, once. Something slows beyond the trees and comes no nearer. The signal's green has no flame in it. Nothing would trust a lamp like that.` },
            { if: [noflag('know_0309')], t: `Cold, and a far whistle, and you realise you do not know what hour you are waiting for. A railwayman would have it written down somewhere.` },
            { t: `At some black hour the rails tick and a whistle sounds up the line. It slows. It does not stop. You have the hour and the signal, but nothing in your pocket that says you may travel.` },
          ],
          fx: [st('warmth', -12), st('rest', -8), snd('train'), tense(5)],
        },
        {
          label: 'Wait, all the same', if: [flag('train_refused')], time: 120,
          text: `You wait through the hour and past it. No hum, no whistle. You lay your palm on the rail and it is only iron. The rails are silent now. It kept its time, once, and you kept yours.`,
          fx: [st('warmth', -10), st('rest', -6), snd('silence')],
        },
        { label: 'Back to the platform', goto: 'halt.platform' },
      ],
    },
    {
      id: 'halt.train',
      title: '03:09',
      onEnter: [snd('train'), cue('lightfar'), tense(10)],
      text: `The rails begin to hum, then to sing. A light swells in the tunnel mouth. Dark carriages draw in without steam or brake, one window lit. In front of you a door opens. No hand is on it.`,
      choices: [
        {
          label: 'Board the train (leave the valley for good)',
          text: `The step is the right height. The compartment is warm and smells of dust and oranges. Behind you the door closes as gently as a book.`,
          fx: [ending('last_train')],
        },
        {
          label: 'Let it go',
          text: `You stand with the ticket held out to nobody. The door waits a decent interval, then closes. The lit window slides past, empty, and the dark takes the last carriage. The hum goes out of the rails for good.`,
          fx: [set('train_refused'), st('mind', -12), tense(-8), note('halt_refused'), snd('silence')],
          goto: 'halt.platform',
        },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'halt_green', tab: 'question', title: 'A green lamp with no flame', text: 'The signal at Km 41 showed clear with a dry reservoir and dead contacts. The inspection card says: "Showing clear. Did not set it." Then who did?' },
  { id: 'halt_log', tab: 'fact', title: 'Eleven pages of 03:09', text: 'The signal log at the halt ends with one arrival, 03:09, written on every line for eleven pages. No departures are entered.' },
  { id: 'halt_0309', tab: 'question', title: 'The pencilled service', text: 'Line 417 has a train added by hand: 03:09, no origin, no destination. What stops at a halt nobody uses, at that hour?' },
  { id: 'halt_fixed', tab: 'fact', title: 'The signal is set', text: 'I cleaned the contacts, freed the lever and filled the lamp at Km 41. It shows a true green now. Something up the line answered it.' },
  { id: 'halt_tunnel_seen', tab: 'place', title: 'A tunnel east of the halt', text: 'East of Km 41 the line goes into the hill through a brick mouth numbered 4.' },
  { id: 'halt_tank', tab: 'question', title: 'The water tank', text: 'The water in the crane tank was moving before I reached it. Wind, probably. There was no wind.' },
  { id: 'halt_refused', tab: 'fact', title: 'I let the train go', text: 'It came at 03:09 and opened a door for me, and I stayed on the platform. The rails have been silent since.' },
];
