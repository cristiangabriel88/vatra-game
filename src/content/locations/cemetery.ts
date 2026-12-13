import type { JournalEntry, LocationDef } from '../../engine/types';
import {
  afterDark, any, bright, canLight, cue, dark, daylight, discover, flag, give, has, hasTag, hurt, inc, loot, lowMind,
  noflag, not, note, season, set, since, snd, st, stamp, take, takeTag, tense, v, wearTool, wx,
} from '../../engine/dsl';

const SNOWED = wx('frost', 'snow', 'blizzard');

export const location: LocationDef = {
  id: 'cemetery',
  name: 'The Overgrown Cemetery',
  blurb: 'Blue-painted crosses under little roofs, sinking into thorn bushes, and one row far too new.',
  kind: 'grave',
  ink: { x: 66, y: 32 },
  routes: [
    { id: 'cart_track', name: 'The cart track', desc: 'The hearse road: two ruts and a grass crown, winding up from the valley floor.', min: 70, risk: 1, tags: ['road'] },
    { id: 'through_firs', name: 'Through the firs', desc: 'Straight over through the old plantation, where the trunks stand too close for light.', min: 55, risk: 2, tags: ['deep'] },
  ],
  start: 'cemetery.gate',
  scenes: [
    {
      id: 'cemetery.gate',
      title: 'The churchyard gate',
      text: [
        { if: [SNOWED], t: 'A roofed gate in a stone wall, its roof tiles capped with white. Beyond, a hundred small roofs stand over a hundred crosses, each carrying its own snow. A line of ash lies under the gate, unbroken.' },
        { if: [afterDark()], t: 'A roofed gate in a stone wall. Beyond it the crosses stand in rows under their little roofs, like small dark houses. One small flame burns among them.' },
        { t: 'A roofed gate in a stone wall, with a bench where bearers rested the coffin. Beyond: wooden crosses under little wooden-tiled roofs, painted blue, leaning in the thorn bushes. A line of ash lies under the gate.' },
      ],
      choices: [
        { label: 'Walk among the old crosses', goto: 'cemetery.rows' },
        { label: 'Go to the keeper\'s lodge', goto: 'cemetery.lodge' },
        { label: 'Try the mortuary chapel', goto: 'cemetery.chapel' },
        {
          label: 'Sit on the bearers\' bench', if: [daylight(), not(wx('downpour', 'storm', 'blizzard'))], daily: true, time: 15,
          text: [
            { if: [SNOWED], t: 'You brush the snow from the bench. Under the gate roof it is dry and out of the wind. A robin lands on the nearest cross and sings as if the place were his. It is.' },
            { if: [season('autumn')], t: 'The bench is worn into two shallow seats. Bees are working the ivy flowers on the wall, the last of the year, loud and busy. The dead are good company. They ask nothing.' },
            { t: 'The bench is worn into two shallow seats. Under the gate roof it is quiet and dry. The dead are good company. They ask nothing.' },
          ],
          fx: [st('mind', 6), st('rest', 3), tense(-8)],
        },
        {
          label: 'Look at the ash line', once: true,
          text: 'Fine grey wood ash, a hand wide, laid from post to post. Weeks of weather have not moved it. You have stepped over it twice now without thinking about it.',
          fx: [tense(2)],
        },
        { label: 'Head home', goto: 'leave' },
      ],
    },
    {
      id: 'cemetery.rows',
      title: 'The old rows',
      text: [
        { if: [afterDark()], t: 'The paths between the crosses are narrow as sheep paths. One candle burns on a grave to your left, its flame standing straight up. Further in, something is digging.' },
        { if: [SNOWED], t: 'Each cross has its own small roof, and each roof its own small drift. The blue paint shows through like sky. On one grave a candle burns in a ring of melted snow.' },
        { t: 'Each cross wears a little roof and a coat of blue paint gone to chalk. Names, dates, a carved rosette or a bird. Thorn bushes have covered the paths. On one grave a candle is burning.' },
      ],
      choices: [
        { label: 'Go to the burning candle', goto: 'cemetery.candle' },
        { label: 'Walk to the row of new crosses', goto: 'cemetery.new' },
        { label: 'Go down into the stone vault', goto: 'cemetery.vault' },
        { label: 'Find the cross with no name', goto: 'cemetery.unnamed' },
        { label: 'Cross to the far wall', goto: 'cemetery.wall' },
        {
          label: 'Read the old crosses', once: true, time: 15,
          text: 'Whole families, four names deep. Under many, the same carved line: *A ținut focul.* Kept the fire. On those crosses the roof is double, and the paint is red, not blue.',
          fx: [note('cemetery_kept_fire')],
        },
        {
          label: 'Follow the sound of digging', if: [afterDark()], risk: 'risky', time: 15,
          outcomes: [
            {
              w: 30, if: [noflag('cemetery_spade')], mods: [{ if: [hasTag('light')], mul: 2 }],
              text: 'The sound stops as you come. A spade stands upright in turned earth beside an open, shallow trench the length of a person. The handle is warm where a hand would hold it.',
              fx: [give('shovel'), set('cemetery_spade'), tense(8), snd('silence')],
            },
            {
              w: 30, mods: [{ if: [hasTag('light')], mul: 1.5 }],
              text: 'A badger, broad as a bolster, turning the earth for worms between two graves. It looks at you over its shoulder, annoyed, and carries on digging.',
              fx: [tense(-6), st('mind', 3)],
            },
            {
              w: 40, mods: [{ if: [not(bright(2))], mul: 1.6 }, { if: [bright(3)], mul: 0.6 }],
              text: 'The ground goes from under your foot: a sunk grave, knee deep. Your ankle turns over in it. The digging has stopped. You get out very quickly, on all fours.',
              fx: [hurt('sprain'), st('mind', -6), st('health', -4), tense(8)],
            },
          ],
        },
        { label: 'Back to the gate', goto: 'cemetery.gate' },
      ],
    },
    {
      id: 'cemetery.candle',
      title: 'The lit grave',
      text: [
        { if: [v('visits_cemetery', '>=', 2)], t: 'The candle is burning still. The same candle: you know the lean of it. It stands exactly as tall as it did the last time you were here. The wax has not run.' },
        { t: 'A plain grave, a woman\'s name, forty years dead. On the stone a new candle burns, the wick barely blackened. No footprints in the thorn bushes but the ones you are making.' },
      ],
      choices: [
        {
          label: 'Take the candle', once: true,
          text: 'It goes out as your fingers close on it, without smoke. An ordinary candle, a little warm. When you look back from the path, the grave has another one on it, unlit.',
          fx: [give('candle'), st('mind', -3), tense(5), note('cemetery_candle')],
        },
        {
          label: 'Warm your hands at it', daily: true, time: 5,
          text: [
            { if: [lowMind()], t: 'The flame gives real heat. It leans towards your hands when you move them, left, then right. You stop moving them.' },
            { t: 'The flame gives real heat, more than its size should. You stand a minute with your palms to it. It seems meant to be shared.' },
          ],
          fx: [st('warmth', 4), st('mind', 2), note('cemetery_candle')],
        },
        { label: 'Leave it burning', goto: 'cemetery.rows' },
      ],
    },
    {
      id: 'cemetery.new',
      title: 'The new row',
      text: [
        { if: [afterDark()], t: 'Eleven crosses of raw fir, unpainted, pale in the dark. On each mound, a small heap of something white that was not there by day. Nothing grows on these eleven.' },
        { if: [SNOWED], t: 'Eleven crosses of raw fir along the north wall, unpainted. Snow lies everywhere in the cemetery but on these eleven mounds, which are bare and dark.' },
        { t: 'Eleven crosses of raw fir along the north wall, unpainted, still weeping resin. Eleven names in pencil. One date, the same on every cross: 14 X. The mounds have not settled at all.' },
      ],
      choices: [
        {
          label: 'Probe a mound', once: true, time: 10,
          needs: [any(has('iron_bar'), hasTag('staff'), hasTag('dig'), has('branches'))], hint: 'You need a rod or a stick to push into the earth.',
          text: 'It slides in to your fist with no more effort than into flour. No lid. No stone. You try the next mound, and the next. Loose earth, all the way down.',
          fx: [tense(6), note('cemetery_empty_graves')],
        },
        {
          label: 'Dig one open', once: true, time: 90, needs: [hasTag('dig')], hint: 'You need a spade.',
          text: 'Two metres, properly squared, and nothing in it. No coffin, no cloth. At the bottom a line of ash runs head to foot, straight as if ruled. You fill it in faster than you dug.',
          fx: [wearTool('dig'), st('rest', -12), st('mind', -6), tense(8), note('cemetery_empty_graves')],
        },
        {
          label: 'Read the eleven names', once: true,
          text: 'Men, women, one child of six. The pencil is the same hand on every cross, steady at the first and barely legible by the last. A twelfth cross lies in the grass, cut and never lettered.',
          fx: [note('cemetery_twelfth')],
        },
        {
          // whoever keeps the custom renews the salt about once a week
          label: 'Walk the row in the dark', if: [afterDark(), since('cemetery_salt_walk', '>=', 7)], risk: 'risky', time: 10,
          outcomes: [
            {
              w: 55, mods: [{ if: [hasTag('light')], mul: 1.6 }, { if: [hasTag('salt')], mul: 1.3 }],
              text: 'Salt. A pinch of coarse salt on each mound, dry and clean. Somebody still keeps the custom for neighbours they cannot see. You take from one heap only, and say thank you.',
              fx: [give('salt'), tense(4), stamp('cemetery_salt_walk')],
            },
            {
              w: 45, mods: [{ if: [not(bright(2))], mul: 1.4 }],
              text: 'As you bend to the sixth mound, a voice behind you says a name, quietly, the way you wake a child. It may be yours. You walk to the gate without turning and without running.',
              fx: [snd('voice'), cue('figure'), st('mind', -10), tense(12), stamp('cemetery_salt_walk')],
            },
          ],
        },
        { label: 'Back to the old rows', goto: 'cemetery.rows' },
      ],
    },
    {
      id: 'cemetery.vault',
      title: 'The stone vault',
      text: [
        { if: [dark()], t: 'Nine steps down through a stone doorway into a dark that smells of wet lime. You can feel the room open in front of you. You cannot see your hand.' },
        { if: [not(hasTag('light'))], t: 'Nine steps down through a stone doorway. Grey light from the steps shows a limewashed vault and the first shelves for the dead. Past them it is black, and it smells of wet lime.' },
        { t: 'Nine steps down through a stone doorway. A barrel vault, limewashed, with shelves for the dead and niches for their lamps. Nine niches. In eight, a clay lamp. The ninth holds a jar of dried cornflowers.' },
      ],
      choices: [
        {
          label: 'Search the ninth niche', once: true, time: 10, needs: [hasTag('light')], hint: 'You will find nothing down here without a light.',
          text: 'Behind the jar, pushed to the back: a ring of black iron with nine notches, snapped from its shank. The bow of a key. The break is bright. It was not broken long ago.',
          fx: [give('key_frag_a'), tense(3)],
        },
        {
          label: 'Take oil from the lamps', once: true, time: 10, needs: [hasTag('light')], hint: 'You will find nothing down here without a light.',
          text: 'Seven lamps are dry. The eighth is full to the lip, the wick trimmed square. You pour off what you can carry and leave it a finger of oil, for manners.',
          fx: [give('lamp_oil'), give('lamp_wick')],
        },
        {
          label: 'Feel your way along the shelves', if: [not(hasTag('light'))], risk: 'uncertain', time: 10,
          outcomes: [
            {
              w: 70,
              text: 'Cold stone, a clay lamp, cold stone. Dried flowers that go to dust under your fingers. You learn the shape of the room and nothing else. This wants a light.',
              fx: [tense(4)],
            },
            {
              w: 30, mods: [{ if: [dark()], mul: 1.6 }],
              text: 'Your hand finds a shelf edge and the shelf edge comes away. Stone on your wrist, a clay lamp bursting on the floor. In the quiet after, something further in settles with a long soft sound.',
              fx: [hurt('cut'), st('health', -5), st('mind', -4), tense(8)],
            },
          ],
        },
        { label: 'Climb back to the light', goto: 'cemetery.rows' },
      ],
    },
    {
      id: 'cemetery.unnamed',
      title: 'The cross with no name',
      text: [
        { if: [flag('cemetery_clapper_dug')], t: 'The small cross stands over turned earth. You have put the turf back as well as you could. The carved bell on the crosspiece still has no tongue.' },
        { t: 'Apart from the rows, under a yew: a small cross, painted black, with no name and no date. On the crosspiece somebody has carved a bell, mouth down. The bell has no tongue.' },
      ],
      choices: [
        {
          label: 'Dig beneath the black cross', once: true, time: 60,
          needs: [flag('know_clapper'), hasTag('dig')], hint: 'You would need a reason to disturb it, and a spade.',
          text: 'An arm\'s length down, a child\'s coffin of plain fir, far too heavy. Inside, bound in black wool and red thread, a bronze tongue as long as your forearm. Buried so it could never swing.',
          fx: [give('wool_clapper'), set('cemetery_clapper_dug'), wearTool('dig'), st('rest', -8), tense(6), snd('bell')],
        },
        {
          label: 'Look at the ground', once: true,
          text: 'The turf here was cut in squares and laid back with care, years ago; you can still see the seams. Too short for a grown man. Salt has been scattered, more than once, and renewed.',
          fx: [note('cemetery_black_cross')],
        },
        { label: 'Back to the old rows', goto: 'cemetery.rows' },
      ],
    },
    {
      id: 'cemetery.wall',
      title: 'The far wall',
      text: [
        { if: [wx('fog', 'mist', 'blizzard')], t: 'The far wall is waist high and coated with moss. Beyond it the ground falls away into white. Wild plum trees have come over the stones and stand among the last graves.' },
        { if: [afterDark()], t: 'The far wall is waist high. Below, where a village should be scattered with lamps, the valley floor is one unbroken dark. Wild plum trees stand among the last graves.' },
        { t: 'The far wall is waist high and yellow with lichen. Wild plum trees have come over it and stand among the last graves. Beyond, the hill falls away, and there are roofs.' },
      ],
      choices: [
        {
          label: 'Look down at the roofs', once: true, needs: [daylight(), not(wx('fog', 'mist', 'blizzard'))], hint: 'There is nothing to see until there is light and clear air.',
          text: 'A village. Wooden-tiled roofs along one street, a church tower with a tin onion dome, a school with its windows open. Not one chimney smokes. A dog crosses the road and sits down in the middle of it.',
          fx: [discover('village'), note('cemetery_village_seen')],
        },
        {
          label: 'Pick the wild plums', if: [season('autumn', 'firstsnow')], once: true, time: 20,
          text: 'The plums have dried on the twig, black and wrinkled, sweet as raisins. Nobody came to shake the trees this year. You fill your pockets. Wasps too cold to fly cling to the fruit you leave.',
          fx: [give('plum_dried', 4), st('mind', 2)],
        },
        {
          label: 'Sit on the wall', if: [daylight(), not(wx('downpour', 'storm', 'blizzard', 'gale'))], daily: true, time: 15,
          text: [
            { if: [SNOWED], t: 'Every twig of the plum trees carries a line of white. Far down, the river is a black thread through it. Nothing moves, and for once the stillness is only winter.' },
            { if: [season('autumn', 'thaw'), wx('clear', 'mild', 'still')], t: 'The stones are warm, the valley laid out blue below. A lizard shares the wall with you for a while. Up here the dead have the best view in the parish.' },
            { t: 'The stones are cold through your trousers. The valley lies below, grey-blue and far. Up here the dead have the best view in the parish.' },
          ],
          fx: [st('mind', 6), st('warmth', 2), tense(-8)],
        },
        { label: 'Back to the old rows', goto: 'cemetery.rows' },
      ],
    },
    {
      id: 'cemetery.chapel',
      title: 'The mortuary chapel',
      text: [
        { if: [dark()], t: 'A room hardly bigger than the bier it was built for. In the dark you can smell beeswax, cold stone, and very faintly basil. Something glints where the icon should be.' },
        { t: 'A room hardly bigger than the bier it was built for. A trestle, an icon of Saint Nicholas, a sand tray stuck with candle ends. A bundle of dried basil hangs from a nail.' },
      ],
      choices: [
        {
          label: 'Gather the candles', once: true, time: 20, needs: [not(dark())], hint: 'Too dark to see what is here.',
          text: 'A drawer under the sand tray holds the keeper\'s stock: thin brown candles in bundles of nine, tied with red thread. The saint looks on from his icon while you take them.',
          fx: [loot('church')],
        },
        {
          label: 'Look at the bier', once: true, needs: [not(dark())], hint: 'Too dark to see what is here.',
          text: 'The trestle is laid ready with a clean white sheet, folded back. A basin, a comb, a coin for each eye. Everything prepared for someone, and nobody was ever brought.',
          fx: [give('old_coin', 2), give('cloth'), tense(3)],
        },
        {
          label: 'Light a candle for somebody', needs: [has('candle_stub'), canLight()], hint: 'You need a candle stub and a way to light it.', time: 10,
          text: 'You stand it in the sand with the others. You do not know whose name to say, so you say none. The small flame holds steady. You feel calmer for it.',
          fx: [take('candle_stub'), st('mind', 6), tense(-6)],
        },
        { label: 'Back to the gate', goto: 'cemetery.gate' },
      ],
    },
    {
      id: 'cemetery.lodge',
      title: 'The keeper\'s lodge',
      text: [
        { if: [flag('hearth_cemetery')], t: 'The lodge is warm and smells of hot stone. Fire in the big fireplace, the keeper\'s spades in their rack throwing long shadows. Through the window you can see the nearest crosses.' },
        { if: [v('hcold:cemetery', '>=', 1)], t: 'The lodge is cold again. Your fire in the big fireplace has burned down to grey ash. The spades stand in their rack, and the great book lies open on the desk.' },
        { t: 'One room against the wall. Spades in a rack, cleaned and oiled. A coat on its nail. A fireplace much too grand for a gravedigger, stone cold, and on the desk a great book left open.' },
      ],
      choices: [
        {
          label: 'Look at the fireplace', if: [noflag('know_hearth_houses'), noflag('hearth_cemetery')], once: true,
          text: 'Dressed stone, older than the lodge built round it. A numeral on the beam above the door: IV. The ash is heaped up carefully for the night, the way you cover a fire you mean to find alive.',
          fx: [set('know_hearth_houses'), note('nine_hearths')],
        },
        {
          label: 'Relight the fireplace', if: [noflag('hearth_cemetery')],
          needs: [has('ember_pot'), hasTag('log', 2)],
          hint: 'It wants live embers carried from your own fire, and two good logs.',
          time: 30,
          text: 'You open the heaped ash and set your coals in its heart. It catches at once. Out among the graves, the one candle flame dips low and stands up again.',
          fx: [take('ember_pot'), give('clay_pot'), takeTag('log', 2), set('hearth_cemetery'), inc('hearths'),
            st('mind', 10), tense(-10), note('hearth_relit')],
        },
        {
          label: 'Sit by the fire', if: [flag('hearth_cemetery')], daily: true, time: 30,
          text: 'You take the keeper\'s stool. The fire ticks. He must have sat here most nights of his life, with the graves outside the window and nothing to fear from any of them.',
          fx: [st('warmth', 12), st('mind', 5), st('rest', 4), tense(-8)],
        },
        {
          label: 'Take the stone from the fireplace shelf', once: true,
          text: [
            { if: [flag('hearth_cemetery')], t: 'A chip of dark stone the size of a hen\'s egg, set alone in the middle of the fireplace shelf. It is warm right through, warmer than the fire beside it can explain.' },
            { if: [v('hcold:cemetery', '>=', 1)], t: 'A chip of dark stone the size of a hen\'s egg, set alone in the middle of the fireplace shelf. It is warm, though the fire you lit here has burned out. Warm, as if someone had just put it down.' },
            { t: 'A chip of dark stone the size of a hen\'s egg, set alone in the middle of the fireplace shelf. It is warm. Not from any fire: the fireplace is weeks dead. Warm, as if someone had just put it down.' },
          ],
          fx: [give('warm_stone'), tense(2)],
        },
        { label: 'Read the burial register', needs: [not(dark())], hint: 'Too dark to read without a light.', goto: 'cemetery.register' },
        {
          label: 'Search the lodge', once: true, time: 25,
          text: 'A gravedigger\'s tidy poverty: a trowel with lime on it, a sack of lime, twine, a bottle kept for cold days. The coat\'s pockets hold only a bone comb and a crust.',
          fx: [give('trowel'), give('lime'), give('cord', 2), give('tuica')],
        },
        { label: 'Back to the gate', goto: 'cemetery.gate' },
      ],
    },
    {
      id: 'cemetery.register',
      title: 'The burial register',
      text: 'A record book bound in black cloth, as wide as the desk. Name, age, cause, plot, in two centuries of different hands. The pen lies in the gutter of the last written page.',
      choices: [
        {
          label: 'Read the old pages', once: true, time: 10,
          text: 'Fevers, a falling tree, childbed, age. Here and there, in the column for cause, a single word that is not a cause: *chemat*. Called. Those entries have no plot number.',
          fx: [note('cemetery_register')],
        },
        {
          label: 'Read the last page', once: true, time: 10,
          text: 'Eleven names under one date, 14 X. Cause: *chemați*. In the plot column, the keeper has written the same thing eleven times: "Cross raised. Nothing to lay under it."',
          fx: [tense(5), note('cemetery_register'), note('cemetery_empty_graves')],
        },
        {
          label: 'Look at the twelfth line', once: true,
          text: 'A twelfth entry, begun and struck through twice. The name has been scraped off the paper with a blade. In the margin, later, in the same hand grown shaky: *s-a întors*. Came back.',
          fx: [tense(6), st('mind', -3), note('cemetery_twelfth')],
        },
        { label: 'Close the book', goto: 'cemetery.lodge' },
      ],
    },
  ],
};

export const journal: JournalEntry[] = [
  { id: 'cemetery_empty_graves', tab: 'fact', title: 'Eleven graves, nothing in them', text: 'The new row at the cemetery holds eleven crosses with one October date and no bodies. The keeper buried the names because there was nothing else to bury.' },
  { id: 'cemetery_twelfth', tab: 'question', title: 'The twelfth cross', text: 'A twelfth cross was cut and never lettered, and a twelfth name was struck from the register with the note "came back". Who came back, and from where?' },
  { id: 'cemetery_register', tab: 'fact', title: 'Called', text: 'The burial register has always had a cause of death that is not a death: called. It happened in ones and twos for two hundred years before it happened to everyone.' },
  { id: 'cemetery_candle', tab: 'question', title: 'The candle nobody lit', text: 'A candle burns on one old grave and does not get shorter. There are no footprints to it. Take it, and there is another.' },
  { id: 'cemetery_kept_fire', tab: 'fact', title: 'Kept the fire', text: 'Some of the old crosses are red with double roofs and carry the words "kept the fire". Keeping a fireplace was an office here, and an honour.' },
  { id: 'cemetery_black_cross', tab: 'question', title: 'The black cross', text: 'A small unnamed grave under the yew, marked with a carved bell that has no clapper. Somebody salts it. It is too short for a man.' },
  { id: 'cemetery_village_seen', tab: 'place', title: 'The village from above', text: 'From the cemetery wall I can see a village on the valley floor: one street, a church, a school. No smoke from any chimney.' },
];
