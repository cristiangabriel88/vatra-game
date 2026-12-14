import { any, flag, has, season, since, up } from '../engine/dsl';
import type { Ing, Recipe, WindowState } from '../engine/types';

const i = (id: string, n = 1): Ing => ({ id, n });
const t = (tag: string, n = 1): Ing => ({ tag, n });
type K = Recipe['kind'];
type S = Recipe['station'];
const R = (id: string, name: string, station: S, kind: K, ins: Ing[], out: [string, number][], time: number, x: Partial<Recipe> = {}): Recipe =>
  ({ id, name, station, kind, in: ins, out, time, ...x });

export const RECIPES: Recipe[] = [
  // ------------------------------------------------------------ by hand
  R('kindling', 'Split kindling', 'hands', 'craft', [i('branches')], [['twigs', 4]], 10, { tools: ['chop'] }),
  R('cord', 'Twist cord', 'hands', 'craft', [t('fibre', 3)], [['cord', 1]], 25),
  R('thread', 'Spin thread', 'hands', 'craft', [i('fibre', 2)], [['thread', 1]], 20),
  R('rope', 'Lay rope', 'hands', 'craft', [i('cord', 4)], [['rope', 1]], 40),
  R('roll_cigarettes', 'Roll cigarettes', 'hands', 'craft', [i('tobacco'), i('newspaper')], [['cigarettes', 4]], 10, { desc: 'Pipe tobacco rolled in strips of newspaper. Four from a pouch.' }),
  R('feather_lure', 'Tie a feather lure', 'hands', 'craft', [i('feather'), i('thread')], [['feather_lure', 1]], 20, { tools: ['blade'], desc: 'Jay feathers bound to a bent nail. Fish bite better with it.' }),
  R('stone_knife', 'Chip a flint knife', 'hands', 'craft', [i('flint'), t('cordage')], [['stone_knife', 1]], 30),
  R('stone_hatchet', 'Lash a stone hatchet', 'hands', 'craft', [i('stone'), i('branches'), t('cordage')], [['stone_hatchet', 1]], 40),
  R('walking_staff', 'Cut a walking staff', 'hands', 'craft', [i('branches')], [['walking_staff', 1]], 20, { tools: ['blade'] }),
  R('spear', 'Harden a spear', 'fire', 'craft', [i('branches')], [['spear', 1]], 35, { tools: ['blade'] }),
  R('splint', 'Make a splint', 'hands', 'craft', [i('branches', 2), t('cordage')], [['splint', 1]], 15),
  R('torch', 'Bind a torch', 'hands', 'craft', [i('branches'), t('fabric'), t('adhesive')], [['torch', 1]], 15),
  R('tallow_lamp', 'Make an animal fat lamp', 'hands', 'craft', [t('tin'), t('fat'), t('fabric')], [['tallow_lamp', 1]], 20, { desc: 'A tin, some fat, a rag wick. Any tin will do.' }),
  R('fishing_rod', 'Make a fishing rod', 'hands', 'craft', [i('branches'), i('cord'), i('nails')], [['fishing_rod', 1]], 40, { tools: ['blade'] }),
  R('fur_wrap', 'Belt on a hide wrap', 'hands', 'sew', [i('hide', 2), t('cordage', 2)], [['fur_wrap', 1]], 40, { tools: ['blade'] }),
  R('opinci', 'Cut a pair of opinci', 'hands', 'sew', [t('leather', 3), t('cordage', 2)], [['opinci', 1]], 60, { tools: ['blade'] }),
  R('lockpick', 'Bend lock picks', 'hands', 'craft', [i('copper_wire')], [['lockpick', 1]], 25, { tools: ['pliers'] }),
  R('make_snare', 'Twist a snare', 'hands', 'craft', [t('wire'), i('branches')], [['snare', 1]], 20, { secret: true }),
  R('make_fish_trap', 'Weave a fish trap', 'hands', 'craft', [i('reed', 6), i('cord', 2)], [['fish_trap', 1]], 90, { secret: true }),
  R('make_poultice', 'Mash a herb pack', 'hands', 'craft', [i('yarrow'), i('plantain'), i('clean_rag')], [['poultice', 1]], 15, { secret: true }),
  R('charcoal_powder', 'Grind charcoal powder', 'hands', 'craft', [i('charcoal')], [['charcoal_powder', 2]], 15, { secret: true }),

  // ------------------------------------------------------- at the fire
  R('mouse_trap', 'Make a mouse trap', 'hands', 'craft', [i('board'), t('wire')], [['mouse_trap', 1]], 30, { tools: ['blade'], desc: 'A board, a bent wire and a spring arm. Kept in the stores, it catches a mouse most nights.' }),
  R('pitch', 'Cook pine glue', 'fire', 'craft', [i('resin', 2)], [['pitch', 1]], 30, { tools: ['tin'] }),
  R('clay_pot', 'Fire a clay pot', 'fire', 'craft', [i('clay', 2)], [['clay_pot', 1]], 120, { desc: 'Coil it, dry it on the fireplace stone, bury it in the coals.' }),
  R('ember_pot', 'Pack an ember pot', 'fire', 'craft', [i('clay_pot'), i('ash', 2)], [['ember_pot', 1]], 15, { secret: true, desc: 'Ash below, live coals between, ash above. It will keep a day.' }),
  R('charcoal', 'Burn charcoal', 'fire', 'craft', [t('log', 2)], [['charcoal', 2]], 180, { desc: 'Smothered in the coals, two logs come out as a little charcoal: less heat than the wood, but it burns clean and long.' }),
  R('candle', 'Dip candles', 'fire', 'craft', [t('wax', 2), i('cord')], [['candle', 2]], 40, { tools: ['tin'] }),
  R('make_salve', 'Make a healing cream', 'fire', 'craft', [i('tallow'), i('resin')], [['salve', 2]], 30, { secret: true, tools: ['tin'] }),
  R('soap', 'Boil soap', 'fire', 'craft', [i('tallow'), i('ash', 2), t('water')], [['soap', 2]], 90, { tools: ['pot'] }),
  R('render_tallow', 'Melt down animal fat', 'fire', 'craft', [i('bone', 3), t('water')], [['tallow', 1]], 90, { tools: ['pot'] }),
  R('nails', 'Draw nails', 'fire', 'craft', [i('scrap_metal')], [['nails', 6]], 45, { tools: ['hammer', 'pliers'] }),
  R('hinge', 'Beat out a hinge', 'fire', 'craft', [i('scrap_metal', 2)], [['hinge', 1]], 60, { tools: ['hammer', 'pliers'] }),
  R('ninth_key', 'Join the three pieces', 'fire', 'craft', [i('key_frag_a'), i('key_frag_b'), i('key_frag_c')], [['ninth_key', 1]], 60, { tools: ['hammer'], if: [has('key_frag_a')], desc: 'Heat, hammer, heat again. The pieces want each other.' }),
  R('tan_hide', 'Tan a hide', 'fire', 'craft', [i('hide'), i('bark', 4), i('salt')], [['leather_scrap', 5]], 240, { secret: true, tools: ['blade'] }),

  // ------------------------------------------------------------ cooking
  R('boil_water', 'Boil water', 'fire', 'cook', [i('dirty_water')], [['hot_water', 1]], 10, { tools: ['boiler'], desc: 'Boiled, it is safe. Drunk hot, it warms you through.' }),
  R('heat_beans', 'Heat up the beans', 'fire', 'cook', [i('canned_beans')], [['warm_beans', 1]], 8, { desc: 'Set the tin in the embers. Hotter beans fill you more and warm you through.' }),
  R('heat_stew', 'Heat up the tinned stew', 'fire', 'cook', [i('canned_stew')], [['warm_stew', 1]], 8, { desc: 'Set the tin in the embers until it ticks.' }),
  R('heat_rain', 'Heat rain water', 'fire', 'cook', [i('rain_water')], [['hot_water', 1]], 8, { tools: ['boiler'] }),
  R('heat_clean', 'Warm boiled water', 'fire', 'cook', [i('clean_water')], [['hot_water', 1]], 8, { tools: ['boiler'] }),
  R('cup_tea', 'Brew tea', 'fire', 'cook', [i('tea'), t('water')], [['cup_tea', 2]], 12, { tools: ['boiler'] }),
  R('cup_coffee', 'Boil coffee', 'fire', 'cook', [t('coffee'), t('water')], [['cup_coffee', 2]], 12, { tools: ['boiler'] }),
  R('herb_tea', 'Steep herb tea', 'fire', 'cook', [t('herb'), t('water')], [['herb_tea', 2]], 12, { tools: ['boiler'] }),
  R('rosehip_tea', 'Steep rosehip tea', 'fire', 'cook', [i('rosehip', 2), t('water')], [['rosehip_tea', 2]], 15, { tools: ['boiler'] }),
  R('pine_tea', 'Steep pine-needle tea', 'fire', 'cook', [i('pine_needles', 2), t('water')], [['pine_tea', 2]], 12, { tools: ['boiler'], desc: 'Two handfuls of needles, steeped.' }),
  R('nettle_tea', 'Steep nettle tea', 'fire', 'cook', [i('nettle', 2), t('water')], [['nettle_tea', 2]], 12, { tools: ['boiler'] }),
  R('willow_tea', 'Brew willow-bark tea', 'fire', 'cook', [i('willow_bark'), t('water')], [['willow_tea', 1]], 20, { secret: true, tools: ['boiler'] }),
  R('porridge', 'Cook porridge', 'fire', 'cook', [i('oats'), t('water')], [['porridge', 2]], 20, { tools: ['pot'] }),
  R('sweet_porridge', 'Cook honeyed porridge', 'fire', 'cook', [i('oats'), t('water'), t('sweet')], [['sweet_porridge', 2]], 20, { tools: ['pot'] }),
  R('boiled_rice', 'Boil rice', 'fire', 'cook', [i('rice'), t('water')], [['boiled_rice', 2]], 25, { tools: ['pot'] }),
  R('mamaliga', 'Stir mămăligă', 'fire', 'cook', [i('cornmeal'), t('water')], [['mamaliga', 2]], 30, { tools: ['pot'] }),
  R('roast_potato', 'Bake potatoes in the embers', 'fire', 'cook', [i('potato', 2)], [['roast_potato', 2]], 40),
  R('cooked_fish', 'Grill trout', 'fire', 'cook', [i('raw_fish')], [['cooked_fish', 1]], 20),
  R('cooked_meat', 'Roast meat', 'fire', 'cook', [i('raw_meat')], [['cooked_meat', 1]], 30),
  R('stew', 'Simmer a forest stew', 'fire', 'cook', [i('raw_meat'), t('root'), t('water')], [['stew', 2]], 90, { tools: ['pot'] }),
  R('soup', 'Make ciorbă', 'fire', 'cook', [t('veg', 2), t('water')], [['soup', 2]], 45, { tools: ['pot'] }),
  R('fish_soup', 'Make fish broth', 'fire', 'cook', [i('raw_fish'), i('onion'), t('water')], [['fish_soup', 2]], 45, { tools: ['pot'] }),
  R('mushroom_stew', 'Cook mushroom tocăniță', 'fire', 'cook', [t('goodshroom', 2), i('onion'), t('water')], [['mushroom_stew', 2]], 40, { tools: ['pot'] }),
  R('bean_stew', 'Cook bean iahnie', 'fire', 'cook', [i('beans_dry'), i('onion'), t('water')], [['bean_stew', 2]], 120, { tools: ['pot'] }),
  R('nettle_soup', 'Make nettle soup', 'fire', 'cook', [i('nettle', 3), t('water')], [['nettle_soup', 2]], 25, { tools: ['pot'] }),
  R('bone_broth', 'Boil bone broth', 'fire', 'cook', [i('bone', 2), t('water', 2)], [['bone_broth', 2]], 180, { tools: ['pot'] }),
  R('flatbread', 'Bake flatbread', 'fire', 'cook', [i('flour'), t('water')], [['flatbread', 2]], 30),
  R('bread', 'Bake a loaf', 'fire', 'cook', [i('flour', 2), t('water'), i('salt')], [['bread', 2]], 120, { if: [up('bake_stone')] }),
  R('fried_eggs', 'Fry eggs', 'fire', 'cook', [i('egg', 2), t('fat')], [['fried_eggs', 1]], 10, { tools: ['pan'] }),
  R('honey_cake_bake', 'Bake honey cake', 'fire', 'cook', [i('flour'), i('honey'), t('nut')], [['honey_cake', 3]], 90, { secret: true }),
  R('cheese', 'Press cheese', 'fire', 'cook', [i('milk', 3), i('salt')], [['cheese', 1]], 90, { tools: ['pot'] }),
  R('melt_snow', 'Melt snow', 'fire', 'cook', [], [['clean_water', 2]], 25, { tools: ['pot'], needs: [any(season('winter'), since('last_snow', '<=', 2))], hint: 'There is no snow lying to melt.', desc: 'A pot of snow makes a cup of water. There has to be snow lying: in winter it always is; before that, only for a day or two after it falls.' }),

  // -------------------------------------------------------- preserving
  R('dried_apple', 'Dry apple rings', 'fire', 'preserve', [i('apple', 3)], [['dried_apple', 2]], 120),
  R('dried_mushroom', 'Dry mushrooms', 'fire', 'preserve', [i('mushroom', 2)], [['dried_mushroom', 2]], 120),
  R('dried_meat', 'Salt and dry meat', 'fire', 'preserve', [i('raw_meat'), i('salt')], [['dried_meat', 2]], 240),
  R('smoke_fish', 'Smoke trout', 'smokehouse', 'preserve', [i('raw_fish', 2), t('wood', 2)], [['smoked_fish', 2]], 240, { secret: true }),
  R('smoke_meat', 'Smoke meat', 'smokehouse', 'preserve', [i('raw_meat', 2), t('wood', 2)], [['smoked_meat', 2]], 300, { secret: true }),
  R('make_preserve', 'Put up berry preserve', 'fire', 'preserve', [i('berries', 4), i('sugar'), i('glass_jar')], [['berry_preserve', 1]], 60, { secret: true, tools: ['pot'] }),
  R('sour_cabbage', 'Sour a cabbage', 'hands', 'preserve', [i('cabbage', 2), i('salt')], [['sauerkraut', 3]], 40, { secret: true, tools: ['container'] }),

  // --------------------------------------------------------- workbench
  R('board', 'Saw boards', 'bench', 'carpentry', [t('log')], [['board', 2]], 40, { tools: ['saw'] }),
  R('crate_board', 'Rebuild a board from slats', 'bench', 'carpentry', [i('crate_wood', 3), i('nails', 2)], [['board', 1]], 25, { tools: ['hammer'] }),
  R('ladder', 'Build a ladder', 'bench', 'carpentry', [i('board', 3), i('branches', 4), i('nails', 10)], [['ladder', 1]], 120, { tools: ['saw', 'hammer'] }),
  R('sled_make', 'Build a hand sled', 'bench', 'carpentry', [i('board', 4), i('rope'), i('nails', 8)], [['sled', 1]], 150, { secret: true, tools: ['saw', 'hammer'] }),
  R('stool', 'Knock up a stool', 'bench', 'carpentry', [i('board', 2), i('nails', 4)], [['stool', 1]], 60, { tools: ['saw', 'hammer'] }),
  R('chimney_brush', 'Make a chimney brush', 'bench', 'craft', [i('wire_mesh'), i('branches', 2), i('cord')], [['chimney_brush', 1]], 45, { tools: ['pliers'] }),
  R('oil_lamp', 'Assemble an oil lamp', 'bench', 'craft', [i('bottle'), i('lamp_wick'), i('lamp_oil'), i('scrap_metal')], [['oil_lamp', 1]], 45, { tools: ['pliers'] }),
  R('storm_lamp_make', 'Build a storm lantern', 'bench', 'craft', [t('tin'), i('glass_jar'), i('copper_wire'), i('lamp_wick'), i('lamp_oil')], [['storm_lamp', 1]], 90, { secret: true, tools: ['pliers'] }),
  R('blue_lantern', 'Glaze the lantern blue', 'bench', 'craft', [i('storm_lamp'), i('blue_glass'), i('pitch')], [['blue_lantern', 1]], 60, { tools: ['pliers'], if: [has('blue_glass')], desc: 'You are not sure why you know this will work.' }),
  R('fix_radio', 'Free the radio\'s crank', 'bench', 'repair', [i('windup_radio_seized'), t('oil'), i('spring')], [['windup_radio', 1]], 90, { tools: ['pliers', 'screwdriver'], if: [has('windup_radio_seized')], desc: 'The spring barrel is rusted solid. Oil, patience, a new spring.' }),
  R('fix_music_box', 'Mend the music box', 'bench', 'repair', [i('music_box_broken'), i('gear'), i('spring')], [['music_box', 1]], 90, { tools: ['screwdriver'], if: [has('music_box_broken')] }),
  R('mattress', 'Stuff a straw mattress', 'bench', 'sew', [i('cloth', 3), i('dry_grass', 8), i('thread')], [['mattress', 1]], 90, { tools: ['sew'] }),

  // ------------------------------------------------------------- sewing
  R('patched_coat', 'Patch the thin coat', 'hands', 'sew', [i('thin_coat'), i('cloth', 3), i('thread')], [['patched_coat', 1]], 90, { tools: ['sew'] }),
  R('mittens', 'Sew mittens', 'hands', 'sew', [i('wool', 3), i('thread')], [['mittens', 1]], 90, { tools: ['sew'] }),
  R('wool_hat', 'Sew a wool cap', 'hands', 'sew', [i('wool', 2), i('thread')], [['wool_hat', 1]], 60, { tools: ['sew'] }),
  R('traista', 'Sew a shoulder bag', 'hands', 'sew', [i('cloth', 3), i('cord'), i('thread')], [['traista', 1]], 60, { tools: ['sew'] }),
  R('rucksack', 'Sew a rucksack', 'hands', 'sew', [i('tarp'), t('leather', 2), i('thread', 2), i('cord', 2)], [['rucksack', 1]], 180, { tools: ['sew'] }),
  R('felt_boots_make', 'Make felt boots', 'hands', 'sew', [i('felt', 3), t('leather'), i('thread')], [['felt_boots', 1]], 150, { secret: true, tools: ['sew'] }),
  R('cojoc', 'Sew a sheepskin cojoc', 'hands', 'sew', [t('leather', 8), i('wool', 6), i('thread', 2)], [['cojoc', 1]], 300, { tools: ['sew'] }),
  R('blanket', 'Felt a blanket', 'hands', 'sew', [i('wool', 6), i('thread')], [['blanket', 1]], 150, { tools: ['sew'] }),
  R('clean_rag', 'Boil rags for dressings', 'fire', 'craft', [i('cloth'), t('water')], [['clean_rag', 2]], 20, { tools: ['pot'] }),

  // --------------------------------------------------------- dismantling
  R('dis_furniture', 'Break up furniture', 'hands', 'dismantle', [i('furniture_scrap', 2)], [['board', 1], ['nails', 3]], 25, { tools: ['hammer'] }),
  R('dis_clock', 'Strip a clock', 'hands', 'dismantle', [i('clock')], [['clockwork', 1], ['gear', 2], ['spring', 1]], 30, { tools: ['screwdriver'] }),
  R('dis_clockwork', 'Strip a clock movement', 'hands', 'dismantle', [i('clockwork')], [['gear', 3], ['spring', 1]], 20, { tools: ['screwdriver'] }),
  R('dis_watch', 'Strip a pocket watch', 'hands', 'dismantle', [i('pocket_watch')], [['gear', 2], ['spring', 1]], 25, { tools: ['screwdriver'] }),
  R('dis_padlock', 'Strip a padlock', 'hands', 'dismantle', [i('padlock')], [['spring', 1], ['scrap_metal', 1]], 15, { tools: ['screwdriver'] }),
  R('dis_cable', 'Strip cable', 'hands', 'dismantle', [i('cable')], [['copper_wire', 2], ['rubber_tube', 1]], 15, { tools: ['blade'] }),
  R('dis_toy', 'Strip the tin horse', 'hands', 'dismantle', [i('toy_horse')], [['spring', 1], ['gear', 1], ['scrap_metal', 1]], 15, { tools: ['screwdriver'] }),
  R('dis_chain', 'Break a chain for scrap', 'hands', 'dismantle', [i('chain')], [['scrap_metal', 3]], 20, { tools: ['hammer'] }),
  R('dis_sheet', 'Cut sheet metal down', 'hands', 'dismantle', [i('sheet_metal')], [['scrap_metal', 2]], 15, { tools: ['pliers'] }),
  R('dis_coat', 'Unpick the thin coat', 'hands', 'dismantle', [i('thin_coat')], [['cloth', 3], ['thread', 1]], 30, { tools: ['blade'] }),
  R('dis_blanket', 'Cut up a blanket', 'hands', 'dismantle', [i('blanket')], [['cloth', 4]], 15, { tools: ['blade'] }),
  R('dis_tarp', 'Cut up a tarpaulin', 'hands', 'dismantle', [i('tarp')], [['cloth', 4], ['cord', 2]], 15, { tools: ['blade'] }),
  R('dis_boots', 'Cut up worn boots', 'hands', 'dismantle', [i('old_boots')], [['leather_scrap', 3], ['cord', 1]], 20, { tools: ['blade'] }),
  R('dis_candle', 'Melt down a candle', 'fire', 'dismantle', [i('candle')], [['candle_stub', 2]], 5),
  R('dis_mesh', 'Unpick wire mesh', 'hands', 'dismantle', [i('wire_mesh')], [['copper_wire', 2]], 30, { tools: ['pliers'] }),
  R('dis_book', 'Tear a book for tinder', 'hands', 'dismantle', [t('book')], [['newspaper', 4]], 5, { if: [flag('burned_a_book')], desc: 'You did it once. It gets easier, which is the problem.' }),
];

export const RECIPE: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

/**
 * Cabin part repairs: alternative material sets. A patch (`q: 'patch'`) is quick and cheap but cannot bring a part past
 * worn, and it works loose fast; a proper repair can make it tight. `window`: what the repair puts in the window frame.
 * `min`: the least the part is brought to (glass set in a frame makes a window whole at once).
 */
export interface PartRepair { label: string; in: Ing[]; tools?: string[]; gain: number; time: number; q: 'patch' | 'proper'; window?: WindowState; min?: number }
export const PART_REPAIRS: Record<string, { name: string; opts: PartRepair[] }> = {
  roof: { name: 'Roof', opts: [
    { label: 'Nail down new boards', in: [i('board'), i('nails', 4)], tools: ['hammer'], gain: 25, time: 60, q: 'proper' },
    { label: 'Lay bark roof tiles with pine glue', in: [i('bark', 4), i('pitch')], gain: 15, time: 60, q: 'patch' },
    { label: 'Tie a tarpaulin over the worst of it', in: [i('tarp'), t('cordage', 2)], gain: 30, time: 45, q: 'patch' },
  ] },
  walls: { name: 'Walls', opts: [
    { label: 'Fill the gaps between the logs with moss and clay', in: [i('moss', 4), i('clay', 2)], gain: 20, time: 60, q: 'proper' },
    { label: 'Board over the gaps', in: [i('board', 2), i('nails', 6)], tools: ['hammer'], gain: 25, time: 50, q: 'proper' },
    { label: 'Stuff moss into the worst of the gaps', in: [i('moss', 3)], gain: 12, time: 30, q: 'patch' },
  ] },
  door: { name: 'Door', opts: [
    { label: 'Brace the door', in: [i('board'), i('nails', 3)], tools: ['hammer'], gain: 25, time: 40, q: 'proper' },
    { label: 'Rehang it on a new hinge', in: [i('hinge'), i('screws', 2)], tools: ['screwdriver'], gain: 30, time: 40, q: 'proper' },
    { label: 'Wedge it and tie the latch with cord', in: [t('cordage')], gain: 10, time: 15, q: 'patch' },
  ] },
  windows: { name: 'Window', opts: [
    { label: 'Set a whole pane of glass in the frame', in: [i('window_pane'), i('pitch')], gain: 40, time: 45, q: 'proper', window: 'pane', min: 85 },
    { label: 'Piece glass together in the frame with pine glue', in: [i('glass_shard', 3), i('pitch')], gain: 25, time: 60, q: 'proper', window: 'glazed', min: 62 },
    { label: 'Nail boards over the window', in: [i('board', 2), i('nails', 4)], tools: ['hammer'], gain: 30, time: 30, q: 'patch', window: 'boarded', min: 45 },
    { label: 'Stuff cloth into the frame', in: [t('fabric'), i('nails', 2)], gain: 12, time: 20, q: 'patch', window: 'rags' },
  ] },
  chimney: { name: 'Chimney', opts: [
    { label: 'Re-point the stack with clay', in: [i('clay', 2), i('stone')], gain: 22, time: 70, q: 'proper' },
    { label: 'Patch it with brick', in: [i('brick', 2), i('clay')], gain: 30, time: 70, q: 'proper' },
  ] },
};
