// Everything else that can be kept in a room. Every item in the game has a look, and every look a painter.
// A painter draws the thing itself, as many as there are and in the state they are in; never a stand-in.
// (x, y): for things that stand, the middle of the base; for things that hang, the peg; for things that lean, the foot.
import { ITEM } from '../content/items';
import { castShadow, fill, glowStops, groove, hash, oval, poly, ramp, rect, shape, tint, W, type Ctx, type Surf } from './materials';
import * as obj from './objects';

export type RGB = [number, number, number];
export type Kind = 'tin' | 'jar' | 'bottle' | 'sack' | 'heap' | 'bundle' | 'slab' | 'loaf' | 'bowl' | 'cup' | 'pot' | 'bucket' | 'jug'
  | 'folded' | 'roll' | 'coat' | 'hat' | 'boots' | 'gloves' | 'bag' | 'long' | 'tool' | 'plank' | 'coil' | 'box' | 'bits' | 'papers'
  | 'book' | 'lump' | 'trap' | 'sled' | 'bell' | 'radio' | 'camera' | 'emberpot' | 'lantern' | 'horn' | 'antler' | 'candles' | 'show' | 'frame';
export interface Look { kind: Kind; col: RGB; alt?: RGB; size: number; v: string }
export type How = 'stand' | 'hang' | 'lean';
export interface Drawn { x: number; y: number; w: number; h: number; glow?: [number, number] }

// ------------------------------------------------------------------ the catalogue
const LOOK: Record<string, Look> = {};
const def = (ids: string, kind: Kind, col: RGB, o: { alt?: RGB; size?: number; v?: string } = {}): void => {
  for (const id of ids.split(' ')) LOOK[id] = { kind, col, alt: o.alt, size: o.size ?? 1, v: o.v ?? '' };
};
// natural
def('moss', 'bundle', [62, 84, 44], { v: 'fleece' });
def('resin', 'lump', [160, 104, 30], { v: 'resin' });
def('pitch', 'tin', [22, 20, 18], { size: 1.1 });
def('stone', 'lump', [112, 108, 100], { v: 'stone' });
def('flint', 'lump', [72, 74, 80], { v: 'flint' });
def('clay', 'lump', [96, 104, 110], { v: 'clay' });
def('feather', 'bundle', [150, 148, 140], { v: 'feather' });
def('bone', 'lump', [186, 176, 148], { v: 'bone' });
def('reed', 'bundle', [140, 128, 78], { size: 1.3 });
def('fibre', 'bundle', [168, 158, 118]);
def('sinew', 'coil', [124, 92, 60], { size: 0.6 });
def('hide', 'folded', [112, 82, 56], { v: 'hide' });
def('tallow', 'lump', [206, 196, 166], { v: 'wax' });
def('beeswax', 'lump', [140, 100, 40], { v: 'wax' });
def('ash', 'sack', [118, 116, 110], { size: 0.7 });
def('antler', 'antler', [120, 92, 62]);
def('wool', 'bundle', [150, 146, 136], { v: 'fleece' });
def('seeds', 'papers', [168, 156, 120], { size: 0.5, v: 'twist' });
def('worm', 'jar', [70, 54, 40], { size: 0.7 });
// salvage
def('board', 'plank', [118, 92, 64]);
def('nails', 'jar', [74, 72, 72], { v: 'nails' });
def('screws', 'box', [150, 110, 60], { v: 'matches' });
def('copper_wire', 'coil', [150, 92, 52], { size: 0.8 });
def('cable', 'coil', [32, 32, 34]);
def('spring bearing gear', 'bits', [110, 108, 104]);
def('sheet_metal', 'plank', [108, 110, 114], { v: 'sheet' });
def('iron_bar', 'long', [70, 52, 42], { v: 'bar' });
def('scrap_metal', 'bits', [86, 74, 64], { size: 1.4 });
def('hinge', 'bits', [42, 40, 38]);
def('rubber_tube', 'coil', [44, 38, 32], { size: 0.8 });
def('leather_scrap', 'folded', [104, 72, 46], { v: 'scraps' });
def('glass_shard', 'bits', [150, 168, 166], { v: 'glass' });
def('glass_jar', 'jar', [120, 130, 126], { v: 'empty' });
def('bottle', 'bottle', [60, 98, 60]);
def('tin_can', 'tin', [130, 130, 134], { v: 'empty' });
def('rope', 'coil', [132, 110, 70], { size: 1.3 });
def('cord', 'coil', [142, 122, 90], { size: 0.8 });
def('cloth', 'folded', [168, 160, 140]);
def('thread', 'box', [28, 28, 30], { v: 'spool' });
def('wire_mesh', 'coil', [110, 110, 108], { v: 'mesh' });
def('lamp_oil', 'bottle', [130, 110, 60], { v: 'flask', alt: [150, 110, 40] });
def('candle_stub', 'candles', [196, 186, 156]);
def('chain', 'coil', [72, 68, 64], { v: 'chain' });
def('padlock', 'bits', [64, 58, 50], { v: 'padlock' });
def('tarp', 'folded', [72, 76, 58], { size: 1.4 });
def('bucket', 'bucket', [120, 124, 126], { v: 'galv' });
def('brick', 'lump', [132, 66, 46], { v: 'brick' });
def('clockwork', 'bits', [150, 122, 62], { v: 'clock' });
def('lens', 'bits', [160, 176, 180], { v: 'lens' });
def('felt', 'folded', [112, 110, 106], { size: 0.7 });
def('lime', 'sack', [204, 202, 192]);
def('clay_pot', 'pot', [130, 82, 56], { v: 'clay' });
// tools
def('hatchet', 'long', [70, 52, 36], { v: 'hatchet' });
def('axe', 'long', [70, 52, 36], { v: 'axe' });
def('stone_hatchet', 'long', [80, 66, 48], { v: 'stonehatchet' });
def('folding_knife', 'tool', [110, 96, 80], { v: 'knife', size: 0.8 });
def('hunting_knife', 'tool', [80, 60, 40], { v: 'knife' });
def('stone_knife', 'tool', [74, 76, 82], { v: 'flintknife' });
def('saw', 'long', [96, 70, 44], { v: 'saw' });
def('shovel', 'long', [84, 64, 44], { v: 'shovel' });
def('hammer', 'tool', [84, 64, 44], { v: 'hammer' });
def('pliers', 'tool', [60, 58, 56], { v: 'pliers' });
def('screwdriver', 'tool', [120, 90, 56], { v: 'screwdriver' });
def('wrench', 'tool', [70, 70, 72], { v: 'wrench' });
def('crowbar', 'long', [34, 36, 44], { v: 'crowbar' });
def('bolt_cutter', 'long', [44, 46, 48], { v: 'cutter' });
def('file', 'tool', [80, 78, 74], { v: 'file' });
def('whetstone', 'tool', [96, 92, 86], { v: 'whetstone' });
def('sewing_kit', 'box', [126, 44, 40], { v: 'kit' });
def('awl', 'tool', [130, 96, 60], { v: 'awl' });
def('fishing_rod', 'long', [110, 86, 56], { v: 'rod' });
def('fish_trap', 'trap', [130, 116, 70]);
def('snare', 'coil', [122, 120, 112], { v: 'snare', size: 0.6 });
def('compass', 'tool', [70, 76, 66], { v: 'compass' });
def('binoculars', 'tool', [36, 36, 34], { v: 'binoculars' });
def('firesteel', 'tool', [80, 70, 60], { v: 'firesteel' });
def('matches', 'box', [150, 64, 44], { v: 'matches' });
def('lighter', 'tool', [160, 130, 70], { v: 'lighter' });
def('chimney_brush', 'long', [50, 46, 42], { v: 'brush' });
def('lockpick', 'tool', [120, 120, 116], { v: 'picks' });
def('pot', 'pot', [30, 28, 27], { v: 'iron' });
def('kettle', 'pot', [66, 98, 148], { v: 'kettle' });
def('pan', 'pot', [40, 38, 36], { v: 'pan' });
def('canteen', 'bottle', [112, 112, 100], { v: 'canteen' });
def('trowel', 'tool', [120, 118, 112], { v: 'trowel' });
def('ladder', 'long', [110, 86, 58], { v: 'ladder' });
def('sled', 'sled', [116, 90, 60]);
def('rifle', 'long', [70, 48, 30], { v: 'rifle' });
def('cartridge', 'box', [150, 122, 62], { v: 'cartridges' });
def('spear', 'long', [130, 106, 74], { v: 'spear' });
def('walking_staff', 'long', [110, 86, 56], { v: 'staff' });
def('carbide', 'tin', [112, 112, 106]);
// food
def('canned_beans', 'tin', [168, 70, 50]);
def('canned_fish', 'tin', [60, 80, 122], { v: 'flat' });
def('canned_stew', 'tin', [82, 92, 60]);
def('canned_peaches', 'tin', [192, 142, 52]);
def('pate', 'tin', [150, 112, 80], { v: 'flat', size: 0.8 });
def('dried_meat', 'slab', [90, 40, 30], { v: 'strips' });
def('lard', 'slab', [214, 196, 166], { alt: [150, 52, 30] });
def('rice', 'sack', [206, 200, 186], { size: 0.65 });
def('flour', 'sack', [200, 196, 184], { size: 0.85 });
def('cornmeal', 'sack', [200, 172, 96], { size: 0.85 });
def('oats', 'tin', [140, 112, 70], { v: 'biscuit' });
def('potato', 'heap', [132, 100, 62]);
def('onion', 'heap', [172, 122, 70], { size: 0.85 });
def('carrot', 'heap', [204, 102, 40], { v: 'long' });
def('beet', 'heap', [112, 30, 52]);
def('cabbage', 'heap', [112, 150, 90], { size: 1.9, v: 'one' });
def('beans_dry', 'sack', [150, 120, 96], { size: 0.55 });
def('apple', 'heap', [150, 62, 40], { size: 0.85 });
def('dried_apple', 'bundle', [172, 132, 80], { v: 'rings' });
def('plum_dried', 'heap', [40, 26, 30], { size: 0.5, v: 'many' });
def('berries', 'bowl', [52, 50, 92]);
def('rosehip', 'heap', [172, 42, 30], { size: 0.45, v: 'many' });
def('hazelnuts', 'heap', [132, 92, 52], { size: 0.5, v: 'many' });
def('walnuts', 'heap', [122, 102, 72], { size: 0.6, v: 'many' });
def('mushroom', 'heap', [122, 92, 60], { v: 'shroom' });
def('chanterelle', 'heap', [210, 160, 52], { v: 'shroom', size: 0.7 });
def('odd_mushroom', 'heap', [220, 216, 202], { v: 'shroom', size: 0.7 });
def('dried_mushroom', 'bundle', [104, 82, 60], { v: 'rings' });
def('nettle', 'bundle', [60, 92, 50]);
def('wild_garlic', 'bundle', [70, 112, 60]);
def('herbs', 'bundle', [112, 122, 92], { size: 0.8 });
def('raw_fish', 'slab', [122, 132, 130], { v: 'fish' });
def('cooked_fish', 'slab', [160, 112, 60], { v: 'fish' });
def('smoked_fish', 'slab', [150, 100, 50], { v: 'fish' });
def('raw_meat', 'slab', [132, 42, 40], { alt: [190, 160, 140] });
def('cooked_meat', 'slab', [112, 62, 40], { alt: [70, 36, 24] });
def('smoked_meat', 'slab', [100, 50, 30], { alt: [60, 30, 20] });
def('egg', 'heap', [192, 162, 122], { v: 'egg', size: 0.75 });
def('cheese', 'slab', [204, 194, 164], { v: 'cheese' });
def('bread', 'loaf', [170, 120, 70]);
def('hardtack', 'loaf', [190, 170, 130], { v: 'biscuit' });
def('mamaliga', 'loaf', [220, 180, 72], { v: 'dome' });
def('porridge', 'bowl', [200, 190, 160]);
def('sweet_porridge', 'bowl', [200, 170, 132]);
def('boiled_rice', 'bowl', [222, 216, 204]);
def('roast_potato', 'heap', [42, 36, 32]);
def('stew', 'bowl', [112, 70, 40]);
def('soup', 'bowl', [160, 120, 60]);
def('fish_soup', 'bowl', [180, 160, 112]);
def('mushroom_stew', 'bowl', [92, 62, 40]);
def('bean_stew', 'bowl', [140, 90, 60]);
def('nettle_soup', 'bowl', [72, 102, 50]);
def('bone_broth', 'bowl', [180, 150, 100]);
def('flatbread', 'loaf', [190, 150, 90], { v: 'flat' });
def('fried_eggs', 'bowl', [222, 190, 92]);
def('honey', 'jar', [168, 104, 30]);
def('jam', 'jar', [52, 20, 30]);
def('berry_preserve', 'jar', [112, 30, 52]);
def('pickles', 'jar', [112, 122, 62]);
def('sauerkraut', 'jar', [172, 170, 122], { size: 1.3 });
def('salt', 'sack', [180, 180, 176], { size: 0.5 });
def('sugar', 'sack', [230, 226, 216], { v: 'cone' });
def('honey_cake', 'loaf', [150, 90, 40], { v: 'cake' });
def('chocolate', 'box', [182, 152, 62], { v: 'bar' });
// drink
def('dirty_water', 'bucket', [70, 74, 58], { v: 'pail' });
def('clean_water', 'jug', [150, 140, 120], { alt: [110, 120, 124] });
def('coffee', 'box', [92, 62, 40], { v: 'packet' });
def('chicory', 'box', [130, 100, 60], { v: 'packet' });
def('tea', 'box', [60, 82, 60], { v: 'packet' });
def('cup_coffee', 'cup', [40, 26, 18]);
def('cup_tea', 'cup', [110, 60, 24]);
def('herb_tea pine_tea', 'cup', [120, 110, 60]);
def('rosehip_tea', 'cup', [170, 70, 60]);
def('willow_tea', 'cup', [130, 90, 50]);
def('tuica', 'bottle', [170, 182, 176], { alt: [190, 200, 196] });
def('wine', 'bottle', [50, 30, 30], { alt: [70, 14, 24] });
def('milk', 'jug', [222, 218, 206], { v: 'milk', alt: [236, 232, 222] });
// medical
def('bandage', 'box', [204, 200, 190], { v: 'roll' });
def('clean_rag', 'folded', [180, 170, 150], { size: 0.6 });
def('disinfectant', 'bottle', [80, 52, 30], { size: 0.5, alt: [90, 40, 20] });
def('splint', 'tool', [130, 104, 72], { v: 'splint' });
def('painkillers', 'box', [214, 214, 210], { v: 'strip' });
def('antibiotics', 'bottle', [92, 62, 30], { size: 0.45 });
def('med_kit', 'box', [104, 98, 70], { v: 'roll', size: 2 });
def('yarrow', 'bundle', [170, 166, 140], { size: 0.7 });
def('willow_bark', 'bundle', [150, 100, 90], { size: 0.7 });
def('plantain', 'bundle', [70, 100, 56], { size: 0.7 });
def('valerian', 'bundle', [120, 100, 72], { size: 0.7 });
def('poultice', 'folded', [140, 150, 112], { size: 0.5 });
def('salve', 'tin', [150, 142, 112], { v: 'flat', size: 0.7 });
def('charcoal_powder', 'jar', [30, 30, 30], { size: 0.7 });
def('smelling_salts', 'bottle', [180, 190, 186], { size: 0.4 });
// clothing
def('thin_coat', 'coat', [82, 82, 86]);
def('wool_sweater', 'folded', [150, 140, 120], { size: 0.9 });
def('jacket', 'coat', [62, 66, 56], { v: 'quilted' });
def('raincoat', 'coat', [24, 24, 26], { size: 1.1 });
def('cojoc', 'coat', [176, 156, 116], { v: 'fleece', alt: [140, 40, 30] });
def('patched_coat', 'coat', [92, 82, 66], { v: 'patched' });
def('fur_wrap', 'coat', [112, 82, 56], { v: 'hide', size: 0.9 });
def('named_coat', 'coat', [72, 62, 54]);
def('old_boots', 'boots', [62, 46, 34]);
def('rubber_boots', 'boots', [50, 70, 46], { v: 'tall' });
def('felt_boots', 'boots', [112, 106, 98], { v: 'felt' });
def('opinci', 'boots', [104, 76, 50], { v: 'low' });
def('gloves', 'gloves', [122, 100, 70]);
def('mittens', 'gloves', [160, 62, 50], { v: 'mitten' });
def('salt_glove', 'gloves', [176, 168, 148], { v: 'one' });
def('wool_hat', 'hat', [84, 72, 60], { v: 'cap' });
def('fur_hat', 'hat', [26, 24, 24], { v: 'tall' });
def('headscarf', 'hat', [22, 22, 22], { v: 'scarf', alt: [156, 44, 44] });
def('beekeeper_veil', 'hat', [192, 172, 112], { v: 'veil' });
def('rucksack', 'bag', [102, 92, 62]);
def('frame_pack', 'bag', [72, 82, 62], { v: 'frame', size: 1.2 });
def('traista', 'bag', [150, 62, 50], { v: 'striped', alt: [40, 40, 44], size: 0.8 });
// home (when not set out on display, they are simply kept)
def('blanket', 'folded', [86, 82, 66], { alt: [130, 50, 44], size: 1.2 });
def('quilt', 'folded', [112, 62, 52], { size: 1.3 });
def('cup', 'cup', [200, 200, 196], { v: 'empty' });
def('mirror icon painting photo_frame embroidery stuck_thermometer', 'frame', [0, 0, 0]);
def('clock playing_cards chess_set book_poems book_almanac book_tales shepherd_flute gramophone_record toy_horse geranium stool backward_watch warm_stone wooden_bird music_box music_box_broken spindle moth_jar', 'show', [0, 0, 0]);
def('rug', 'roll', [98, 46, 40]);
def('mattress', 'roll', [132, 124, 104], { size: 1.5 });
def('manual_carpentry', 'book', [92, 70, 44]);
def('manual_preserving', 'book', [70, 84, 60]);
def('manual_trapping', 'book', [130, 120, 90], { size: 0.8 });
def('manual_herbal', 'book', [60, 72, 50]);
// trade
def('cigarettes', 'box', [190, 180, 150], { v: 'pack' });
def('tobacco', 'folded', [100, 70, 40], { v: 'pouch' });
def('soap', 'box', [200, 172, 82], { v: 'soap' });
def('silver_ring', 'bits', [190, 190, 196], { v: 'ring' });
def('old_coin knocker_coin', 'bits', [150, 130, 90], { v: 'coins' });
def('pocket_watch', 'tool', [170, 150, 90], { v: 'watch' });
def('needle_pack', 'papers', [30, 30, 32], { size: 0.4 });
def('lamp_wick', 'coil', [210, 204, 190], { size: 0.4 });
// paper
def('map_forester surveyor_map', 'papers', [176, 166, 134], { v: 'map' });
def('letter_unsent clipping register_page sheet_music station_memo timetable', 'papers', [176, 168, 140]);
def('id_card station_badge passenger_ticket', 'papers', [170, 160, 132], { size: 0.45 });
def('signal_log', 'book', [42, 52, 72]);
def('key_frag_a key_frag_b key_frag_c iron_key ninth_key', 'bits', [44, 40, 38], { v: 'key' });
def('print_a print_b stag_photo your_photograph', 'papers', [40, 38, 34], { v: 'photo', size: 0.6 });
def('child_drawing', 'papers', [190, 184, 160], { v: 'drawing', size: 0.8 });
def('sealed_envelope', 'papers', [180, 168, 136], { v: 'envelope', size: 0.7 });
// the strange things
def('unmarked_cassette hush_recording', 'box', [26, 26, 28], { v: 'cassette' });
def('brass_compass', 'tool', [170, 140, 70], { v: 'compass' });
def('blue_glass', 'bits', [40, 62, 170], { v: 'shard' });
def('windup_radio_seized windup_radio', 'radio', [0, 0, 0]);
def('camera', 'camera', [30, 30, 30]);
def('last_match', 'box', [180, 182, 186], { v: 'matchbox' });
def('forester_journal', 'book', [74, 62, 42]);
def('silent_bell', 'bell', [70, 58, 40]);
def('red_notebook', 'book', [140, 32, 30], { size: 0.8 });
def('salt_glove', 'gloves', [176, 168, 148], { v: 'one' });
def('jar_still_air', 'jar', [120, 130, 126], { v: 'empty' });
def('tuning_fork', 'tool', [160, 160, 160], { v: 'fork' });
def('wool_clapper', 'bundle', [24, 22, 22], { v: 'clapper', alt: [150, 30, 30] });
def('tooth_tin', 'tin', [160, 120, 100], { v: 'flat', size: 0.7 });
def('antler_tine', 'lump', [226, 222, 210], { v: 'tine' });
def('keeper_ledger', 'book', [52, 42, 32], { size: 1.3 });
def('echo_reel', 'tin', [90, 92, 96], { v: 'reel' });
def('black_salt', 'horn', [62, 52, 42]);
def('drowned_lamp', 'lantern', [0, 0, 0]);
def('nail_ring', 'bits', [80, 60, 46], { v: 'nailring' });
def('glass_eye', 'bits', [220, 216, 206], { v: 'eye' });
def('ember_pot', 'emberpot', [128, 80, 54]);
def('priest_stole', 'folded', [22, 22, 26], { size: 0.7 });

/** How an item looks. Anything added to the game later still gets a plain, honest shape from what it is. */
export function lookOf(id: string): Look {
  const have = LOOK[id];
  if (have) return have;
  const d = ITEM[id], L = (kind: Kind, col: RGB, size = 1): Look => ({ kind, col, size, v: '' });
  switch (d?.cat) {
    case 'food': return L('heap', [130, 100, 70]);
    case 'drink': return L('bottle', [90, 80, 60]);
    case 'clothing': return L(d.wear?.slot === 'feet' ? 'boots' : d.wear?.slot === 'head' ? 'hat' : d.wear?.slot === 'back' ? 'bag' : 'coat', [80, 70, 60]);
    case 'tool': return L('tool', [70, 64, 58]);
    case 'medical': return L('bottle', [80, 60, 40], 0.5);
    case 'paper': return L('papers', [170, 160, 130]);
    case 'home': return L('show', [120, 100, 80]);
    case 'light': return L('lantern', [0, 0, 0]);
    default: return L('bits', [100, 92, 84]);
  }
}

// ------------------------------------------------------------------ helpers
const rgb = (c: RGB, k = 1): string => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
const vary = (c: RGB, seed: number, amt = 14): string => { const d = (hash(seed) - 0.5) * 2 * amt; return rgb([c[0] + d, c[1] + d * 0.9, c[2] + d * 0.8]); };
const box = (x: number, y: number, w: number, h: number): Drawn => ({ x: x - w / 2, y: y - h, w, h });
const th = (u: number, k = 0.12): number => Math.max(1, u * k);
/** A body that is round about its upright axis: lit in the middle, falling off at both sides. */
function roundV(s: Surf, x0: number, y0: number, w: number, h: number, k = 1): void {
  shape(s, rect(x0, y0, w, h), ramp(s.r, x0, 0, x0 + w, 0, [0, W(0.6)], [0.35, '#fff'], [0.7, '#fff'], [1, W(0.55)]));
  tint(s, rect(x0, y0, w, h), ramp(s.c, x0, 0, x0 + w, 0, [0, W(1 - 0.42 * k)], [0.32, '#fff'], [0.62, '#fff'], [1, W(1 - 0.5 * k)]));
}
/** Round about its lying axis: a log, a roll, a loaf seen from the side. */
function roundH(s: Surf, x0: number, y0: number, w: number, h: number, k = 1): void {
  shape(s, rect(x0, y0, w, h), ramp(s.r, 0, y0, 0, y0 + h, [0, W(0.6)], [0.35, '#fff'], [0.7, '#fff'], [1, W(0.5)]));
  tint(s, rect(x0, y0, w, h), ramp(s.c, 0, y0, 0, y0 + h, [0, W(1 - 0.3 * k)], [0.3, '#fff'], [0.65, '#fff'], [1, W(1 - 0.55 * k)]));
}
const glint = (s: Surf, x: number, y0: number, h: number, u: number, a = 0.2): void => { s.c.fillStyle = `rgba(222,228,224,${a})`; s.c.fillRect(x, y0 + h * 0.15, th(u, 0.22), h * 0.6); };
/** A stroked loop that stands proud: a coil of rope, a ring, a wire. */
function ring(s: Surf, x: number, y: number, rx: number, ry: number, width: number, col: string, lift = 0.86, a0 = 0, a1 = Math.PI * 2): void {
  for (const [g, st] of [[s.c, col], [s.r, W(lift)]] as [Ctx, string][]) { g.strokeStyle = st; g.lineWidth = width; g.beginPath(); g.ellipse(x, y, rx, ry, 0, a0, a1); g.stroke(); }
  s.c.strokeStyle = 'rgba(0,0,0,0.3)'; s.c.lineWidth = Math.max(1, width * 0.3); s.c.beginPath(); s.c.ellipse(x, y + width * 0.3, rx, ry, 0, a0, a1); s.c.stroke();
}
/** Draw in a turned frame: rotation `a` about (x, y). */
function turned(s: Surf, x: number, y: number, a: number, draw: () => void): void {
  for (const g of [s.c, s.r]) { g.save(); g.translate(x, y); g.rotate(a); }
  try { draw(); } finally { for (const g of [s.c, s.r]) g.restore(); }
}

// ------------------------------------------------------------------ sizes
/** The footprint of a thing, in pixels: how much shelf or floor it takes, and how tall it stands. */
export function sizeOf(L: Look, n: number, u: number): { w: number; h: number } {
  const z = L.size, k = (m: number): number => Math.min(n, m);
  switch (L.kind) {
    case 'tin': { const flat = L.v === 'flat' || L.v === 'reel', per = flat ? 4 : 3, w = u * (L.v === 'reel' ? 3.6 : flat ? 2.2 : L.v === 'biscuit' ? 2.6 : 1.45) * z; return { w: w * 1.08 * Math.ceil(k(6) / per), h: u * (flat ? 0.75 : L.v === 'biscuit' ? 2.2 : 1.9) * z * Math.min(k(6), per) }; }
    case 'jar': return { w: u * 1.9 * z * 1.1 * k(4), h: u * 2.6 * z };
    case 'bottle': return { w: u * (L.v === 'flask' ? 1.8 : L.v === 'canteen' ? 2 : 1.15) * z * 1.15 * k(4), h: u * (L.v === 'flask' ? 2.3 : L.v === 'canteen' ? 2.6 : 3.4) * z };
    case 'sack': { const q = z * (0.75 + 0.12 * k(4)); return L.v === 'cone' ? { w: u * 3, h: u * 1.2 } : { w: u * 3.4 * q, h: u * 3.3 * q }; }
    case 'heap': { const per = L.v === 'many' ? 5 : L.v === 'one' ? 1 : 2, m = Math.min(16, Math.max(1, n * per)), row = Math.ceil(Math.sqrt(m * 2)); return { w: u * 0.55 * z * 1.9 * row + u, h: u * 0.55 * z * 1.5 * Math.ceil(row / 1.4) + u * 0.6 }; }
    case 'bundle': return L.v === 'fleece' ? { w: u * 3 * z, h: u * 1.8 * z } : { w: u * 3.8 * z, h: u * 1.4 * z };
    case 'slab': return L.v === 'fish' ? { w: u * 3.6, h: u * 0.9 * k(3) } : { w: u * 3.4 * z, h: u * (L.v === 'cheese' ? 1.5 : 1.3) * z };
    case 'loaf': return L.v === 'biscuit' ? { w: u * 1.8, h: u * 0.45 * k(8) } : L.v === 'flat' ? { w: u * 3.2, h: u * 0.3 * k(5) + u * 0.3 } : { w: u * (L.v === 'cake' ? 2.8 : 3.2), h: u * (L.v === 'cake' ? 0.9 : L.v === 'dome' ? 2 : 1.8) };
    case 'bowl': return { w: u * 2.8 * k(2), h: u * 1.3 };
    case 'cup': return { w: u * 1.9 * k(3), h: u * 1.5 };
    case 'pot': return L.v === 'kettle' ? { w: u * 4, h: u * 3.2 } : L.v === 'pan' ? { w: u * 5.4, h: u * 1 } : L.v === 'clay' ? { w: u * 2.6, h: u * 2.8 } : { w: u * 4.6, h: u * 3 };
    case 'bucket': return { w: u * 3.8, h: u * 3.8 };
    case 'jug': return { w: u * 2.8, h: u * 3.4 };
    case 'folded': return L.v === 'hide' ? { w: u * 4.6, h: u * 1.6 } : L.v === 'scraps' || L.v === 'pouch' ? { w: u * 2.2, h: u * 1.2 } : { w: u * 4.2 * z, h: u * 0.75 * z * k(5) };
    case 'roll': return { w: u * 6 * z, h: u * 1.8 * z };
    case 'coat': return { w: u * 6 * z, h: u * 15 * z };
    case 'hat': return { w: u * 3, h: u * (L.v === 'tall' ? 3 : L.v === 'scarf' ? 4 : 2) };
    case 'boots': return { w: u * 4.6, h: u * (L.v === 'tall' ? 5.4 : L.v === 'low' ? 1.4 : L.v === 'felt' ? 4.2 : 3.6) };
    case 'gloves': return { w: u * (L.v === 'one' ? 1.8 : 3.6), h: u * 1 };
    case 'bag': return { w: u * 5.4 * z, h: u * 6 * z };
    case 'long': return { w: u * (L.v === 'ladder' ? 5 : L.v === 'saw' ? 5 : 2.4), h: u * 14 };
    case 'tool': return { w: u * 3, h: u * 0.9 };
    case 'plank': return { w: u * (L.v === 'sheet' ? 8 : 2.2 + 0.6 * k(8)), h: u * 17 };
    case 'coil': return L.v === 'mesh' ? { w: u * 4.4, h: u * 1.8 } : { w: u * 3.8 * z, h: u * 1.6 * z };
    case 'box': return L.v === 'roll' ? { w: u * 1.6 * z, h: u * 1 * z } : L.v === 'packet' || L.v === 'pack' ? { w: u * 1.6 * k(3), h: u * 1.8 } : { w: u * 2.2, h: u * 1.2 };
    case 'bits': return { w: u * 2.4 * z, h: u * 1 };
    case 'papers': return { w: u * 3.4 * z, h: u * 0.8 };
    case 'book': return { w: u * 3.8 * z, h: u * 1 * k(4) };
    case 'lump': return { w: u * (L.v === 'tine' ? 2.6 : 2.8), h: u * 1.4 };
    case 'trap': return { w: u * 4.8, h: u * 2.6 };
    case 'sled': return { w: u * 4, h: u * 10 };
    case 'bell': return { w: u * 2.8, h: u * 3 };
    case 'radio': return { w: u * 6, h: u * 3.6 };
    case 'camera': return { w: u * 3.2, h: u * 2 };
    case 'emberpot': return { w: u * 2.8, h: u * 2.8 };
    case 'lantern': return { w: u * 3.4, h: u * 6 };
    case 'horn': return { w: u * 3.6, h: u * 1.6 };
    case 'antler': return { w: u * 5.4, h: u * 2.2 };
    case 'candles': return { w: u * 0.9 * Math.min(6, n * 2), h: u * 1.4 };
    case 'show': return { w: u * 4, h: u * 3 };
    case 'frame': return { w: u * 4.6, h: u * 5.6 };
  }
}

// ------------------------------------------------------------------ painters
export function paint(s: Surf, id: string, L: Look, x: number, y: number, u: number, n: number, c: number, fx: number, how: How = 'stand', dir = 1): Drawn {
  const P = PAINT[L.kind];
  return P(s, { id, L, x, y, u, n: Math.max(1, n), c, fx, how, dir });
}
interface A { id: string; L: Look; x: number; y: number; u: number; n: number; c: number; fx: number; how: How; dir: number }
type Painter = (s: Surf, a: A) => Drawn;

const PAINT: Record<Kind, Painter> = {
  tin(s, { L, x, y, u, n, fx }) {
    const z = L.size, flat = L.v === 'flat' || L.v === 'reel', per = flat ? 4 : 3, k = Math.min(n, 6), cols = Math.ceil(k / per);
    const w = u * (L.v === 'reel' ? 3.6 : flat ? 2.2 : L.v === 'biscuit' ? 2.6 : 1.45) * z, h = u * (flat ? 0.75 : L.v === 'biscuit' ? 2.2 : 1.9) * z;
    castShadow(s, x, y, w * cols, h * Math.min(k, per), fx, 0.35);
    for (let i = 0; i < k; i++) {
      const cx = x + (Math.floor(i / per) - (cols - 1) / 2) * w * 1.08, y0 = y - (i % per + 1) * h, x0 = cx - w / 2;
      fill(s, rect(x0, y0, w, h, u * 0.12), { col: L.v === 'reel' ? rgb(L.col) : 'rgb(128,128,124)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.84 });
      if (L.v !== 'empty' && L.v !== 'reel') fill(s, rect(x0, y0 + h * 0.2, w, h * 0.6), { col: vary(L.col, i + 3, 6), mat: 'grime', sx: u * 6, sy: u * 6, lift: 0.84, grain: 0.5 });
      if (L.v === 'reel') { s.c.fillStyle = 'rgba(160,40,30,0.7)'; s.c.fillRect(x0 + w * 0.3, y0 + h * 0.3, w * 0.4, h * 0.35); }
      roundV(s, x0, y0, w, h);
      groove(s, [x0, y0 + th(u), x0 + w, y0 + th(u)], th(u, 0.1), 0.3, 0.4);
    }
    return box(x, y, w * 1.08 * cols, h * Math.min(k, per));
  },
  jar(s, { L, x, y, u, n, fx }) {
    const z = L.size, w = u * 1.9 * z, h = u * 2.6 * z, k = Math.min(n, 4), empty = L.v === 'empty';
    castShadow(s, x, y, w * k, h, fx, 0.3);
    for (let i = 0; i < k; i++) {
      const cx = x + (i - (k - 1) / 2) * w * 1.1, x0 = cx - w / 2, y0 = y - h, neck = u * 0.45 * z;
      fill(s, rect(x0, y0 + neck, w, h - neck, u * 0.4 * z), { col: 'rgb(58,66,62)', lift: 0.86 });
      if (!empty) { const lv = L.v === 'nails' ? 0.55 : 0.84, hh = (h - neck) * lv; fill(s, rect(x0 + u * 0.12, y - hh - u * 0.1, w - u * 0.24, hh, u * 0.3), { col: vary(L.col, i + 7, 8), mat: L.v === 'nails' ? 'iron' : 'grime', sx: u * 3, sy: u * 3, lift: 0.88 }); }
      roundV(s, x0, y0 + neck, w, h - neck, 0.6);
      fill(s, rect(x0 + w * 0.1, y0, w * 0.8, neck + u * 0.1, u * 0.1), { col: L.alt ? rgb(L.alt) : 'rgb(98,94,86)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.93 });
      glint(s, x0 + w * 0.18, y0 + neck, h - neck, u, empty ? 0.3 : 0.2);
    }
    return box(x, y, w * 1.1 * k, h);
  },
  bottle(s, { L, x, y, u, n, fx }) {
    const z = L.size, flask = L.v === 'flask', can = L.v === 'canteen', k = Math.min(n, 4);
    const w = u * (flask ? 1.8 : can ? 2 : 1.15) * z, h = u * (flask ? 2.3 : can ? 2.6 : 3.4) * z;
    castShadow(s, x, y, w * k, h, fx, 0.3);
    for (let i = 0; i < k; i++) {
      const cx = x + (i - (k - 1) / 2) * w * 1.15, x0 = cx - w / 2, body = h * (flask || can ? 0.78 : 0.6), nw = w * 0.36;
      fill(s, (g) => { g.moveTo(x0, y); g.lineTo(x0, y - body); g.quadraticCurveTo(x0, y - body - w * 0.4, cx - nw / 2, y - body - w * 0.5); g.lineTo(cx - nw / 2, y - h); g.lineTo(cx + nw / 2, y - h); g.lineTo(cx + nw / 2, y - body - w * 0.5); g.quadraticCurveTo(x0 + w, y - body - w * 0.4, x0 + w, y - body); g.lineTo(x0 + w, y); g.closePath(); },
        { col: can ? 'rgb(96,96,88)' : rgb(L.col, 0.7), mat: can ? 'cloth' : undefined, sx: u * 4, sy: u * 4, lift: 0.86 });
      if (L.alt) fill(s, rect(x0 + u * 0.1, y - body * 0.8, w - u * 0.2, body * 0.8 - u * 0.1), { col: rgb(L.alt, 0.75), lift: 0.86 });
      roundV(s, x0, y - body, w, body, 0.7);
      fill(s, rect(cx - nw * 0.6, y - h - u * 0.35, nw * 1.2, u * 0.5, u * 0.1), { col: flask ? 'rgb(120,96,60)' : can ? 'rgb(60,58,54)' : 'rgb(140,110,70)', lift: 0.92 });
      if (!can) glint(s, x0 + w * 0.2, y - body, body, u);
    }
    return box(x, y, w * 1.15 * k, h + u * 0.4);
  },
  sack(s, { L, x, y, u, n, fx }) {
    const q = L.size * (0.75 + 0.12 * Math.min(n, 4)), w = u * 3 * q, h = u * 3.3 * q;
    if (L.v === 'cone') {
      castShadow(s, x, y, u * 3, u, fx, 0.3);
      fill(s, poly(x - u * 1.5, y - u * 0.15, x + u * 1.4, y - u * 0.5, x + u * 1.5, y - u * 1.2, x - u * 1.5, y - u * 0.75), { col: 'rgb(170,164,140)', mat: 'grime', sx: u * 5, sy: u * 5, lift: 0.84 });
      fill(s, oval(x + u * 1.45, y - u * 0.85, u * 0.18, u * 0.36), { col: rgb(L.col), lift: 0.86 });
      return box(x, y, u * 3.2, u * 1.4);
    }
    castShadow(s, x, y, w, h, fx, 0.45);
    const neck = y - h * 0.84;
    fill(s, (g) => { g.moveTo(x - w * 0.44, y); g.quadraticCurveTo(x - w * 0.62, y - h * 0.55, x - w * 0.2, neck); g.lineTo(x + w * 0.2, neck); g.quadraticCurveTo(x + w * 0.64, y - h * 0.5, x + w * 0.46, y); g.closePath(); }, { col: rgb(L.col), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.84 });
    fill(s, poly(x - w * 0.2, neck, x - w * 0.3, y - h, x + w * 0.04, y - h * 0.94, x + w * 0.32, y - h * 0.99, x + w * 0.2, neck), { col: rgb(L.col, 0.92), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.88 });
    shape(s, oval(x, y - h * 0.42, w * 0.55, h * 0.46), glowStops(s.r, x, y - h * 0.42, w * 0.6, [0, '#fff'], [1, W(0.6)]));
    tint(s, rect(x - w * 0.7, y - h, w * 1.4, h), ramp(s.c, x - w * 0.6, 0, x + w * 0.6, 0, [0, W(0.62)], [0.4, '#fff'], [1, W(0.6)]));
    groove(s, [x - w * 0.22, neck + u * 0.15, x + w * 0.22, neck + u * 0.15], th(u, 0.3), 0.55, 0.4);
    for (let i = 0; i < 3; i++) groove(s, [x - w * 0.24 + i * w * 0.22, neck + u * 0.6, x - w * 0.3 + i * w * 0.26, y - u * 0.4], th(u), 0.22, 0.3);
    return box(x, y, w * 1.25, h);
  },
  heap(s, { L, x, y, u, n, fx }) {
    const z = L.size, r = u * 0.55 * z, per = L.v === 'many' ? 5 : L.v === 'one' ? 1 : 2, m = Math.min(16, Math.max(1, n * per)), rowN = Math.ceil(Math.sqrt(m * 2));
    const pts: [number, number][] = [];
    for (let i = 0, row = 0; i < m; row++) { const q = Math.max(1, rowN - row); for (let j = 0; j < q && i < m; j++, i++) pts.push([x + (j - (q - 1) / 2) * r * 1.85 + (hash(i * 3.1 + z) - 0.5) * r * 0.5, y - r * 0.9 - row * r * 1.45]); }
    castShadow(s, x, y, rowN * r * 1.9, r * 2 * rowN / 1.4, fx, 0.4);
    pts.forEach(([px, py], i) => {
      const col = vary(L.col, i * 1.7 + z * 9, 16);
      if (L.v === 'shroom') {
        fill(s, rect(px - r * 0.3, py - r * 0.1, r * 0.6, r * 1.1, r * 0.2), { col: 'rgb(200,190,160)', lift: 0.84 });
        fill(s, (g) => { g.moveTo(px - r * 1.05, py); g.quadraticCurveTo(px - r, py - r * 1.3, px, py - r * 1.25); g.quadraticCurveTo(px + r, py - r * 1.3, px + r * 1.05, py); g.closePath(); }, { col, lift: 0.88 });
      } else if (L.v === 'long') {
        fill(s, poly(px - r * 1.6, py - r * 0.3, px + r * 1.4, py - r * 0.05, px - r * 1.6, py + r * 0.35), { col, lift: 0.86 });
        groove(s, [px - r * 1.6, py, px - r * 2.2, py - r * 0.5], th(u, 0.18), 0.3, 0.2);
      } else {
        const ry = L.v === 'egg' ? r * 1.25 : r * (0.85 + 0.2 * hash(i + 5));
        fill(s, oval(px, py, r * (0.9 + 0.2 * hash(i + 6)), ry, (hash(i) - 0.5) * 0.8), { col, mat: L.col[0] < 60 ? 'stone' : undefined, sx: u * 4, sy: u * 4, lift: 0.86 });
        obj.dome(s, px, py, r, ry, 0.5);
        if (L.col[1] > 140 && L.col[0] > 150 && L.v !== 'egg') { s.c.fillStyle = 'rgba(255,240,200,0.15)'; s.c.beginPath(); s.c.ellipse(px - r * 0.3, py - r * 0.35, r * 0.25, r * 0.18, 0, 0, 7); s.c.fill(); }
      }
    });
    const sz = sizeOf(L, n, u);
    return box(x, y, sz.w, sz.h);
  },
  bundle(s, { L, x, y, u, n, how }) {
    const z = L.size * (0.8 + 0.1 * Math.min(n, 4)), len = u * 3.6 * z, col = L.col;
    if (L.v === 'fleece') {
      for (let i = 0; i < 7; i++) { const px = x + (hash(i + 3) - 0.5) * len * 0.7, py = y - u * (0.6 + 0.9 * hash(i + 4)) * z; fill(s, oval(px, py, u * 0.9 * z, u * 0.6 * z), { col: vary(col, i + 9, 12), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.82 }); obj.dome(s, px, py, u * 0.9 * z, u * 0.6 * z, 0.6); }
      return box(x, y, len, u * 1.9 * z);
    }
    if (L.v === 'feather') {
      for (let i = 0; i < Math.min(5, n + 2); i++) { const a = -0.3 + i * 0.16; turned(s, x - u * 1.2, y - u * 0.2, a, () => { fill(s, (g) => { g.moveTo(0, 0); g.quadraticCurveTo(u * 1.6, -u * 0.45, u * 3, -u * 0.1); g.quadraticCurveTo(u * 1.6, u * 0.2, 0, 0); g.closePath(); }, { col: i === 2 ? 'rgb(214,212,206)' : vary(col, i, 20), lift: 0.84 }); }); }
      return box(x, y, u * 4, u * 1.4);
    }
    if (L.v === 'rings') {
      // rings strung on a cotton thread, hung up in a loop or lying in a coil
      const k = Math.min(14, 5 + n * 2);
      for (let i = 0; i < k; i++) {
        const t = i / (k - 1), px = how === 'hang' ? x + Math.sin(t * Math.PI) * u * 1.6 * (i % 2 ? 1 : -1) * 0.4 : x - len / 2 + t * len, py = how === 'hang' ? y + u * 0.8 + t * u * 6 : y - u * 0.5 - Math.sin(t * Math.PI * 3) * u * 0.3;
        ring(s, px, py, u * 0.45, u * 0.38, th(u, 0.3), vary(col, i, 12), 0.84);
      }
      return how === 'hang' ? { x: x - u * 1.4, y, w: u * 2.8, h: u * 7.4 } : box(x, y, len + u, u * 1.4);
    }
    if (L.v === 'clapper') {
      fill(s, (g) => { g.moveTo(x - u * 1.6, y - u * 0.2); g.quadraticCurveTo(x, y - u * 1.6, x + u * 1.6, y - u * 0.5); g.lineTo(x + u * 1.5, y); g.lineTo(x - u * 1.5, y); g.closePath(); }, { col: rgb(col), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
      for (let i = 0; i < 4; i++) groove(s, [x - u * 1 + i * u * 0.6, y - u * 0.1, x - u * 0.8 + i * u * 0.6, y - u * 1.1], th(u, 0.14), 0.2, 0.1);
      s.c.strokeStyle = rgb(L.alt ?? [150, 30, 30]); s.c.lineWidth = th(u, 0.14); s.c.beginPath(); s.c.moveTo(x - u * 0.9, y - u * 0.2); s.c.lineTo(x + u * 0.4, y - u * 1.2); s.c.moveTo(x - u * 0.2, y); s.c.lineTo(x + u * 1.1, y - u * 0.9); s.c.stroke();
      return box(x, y, u * 3.4, u * 1.6);
    }
    // a bunch of stems tied at one end
    if (how === 'hang') {
      groove(s, [x, y, x, y + u * 1.1], th(u), 0.5, 0.3);
      for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 0.7, ex = x + Math.sin(a) * len, ey = y + u * 1.1 + Math.cos(a) * len; obj.rod(s, [x, y + u * 1.2, ex, ey], th(u, 0.16), vary([col[0] * 0.8, col[1] * 0.8, col[2] * 0.7], i, 10), 0.8); fill(s, oval(ex, ey - u * 0.4, u * 0.55, u * 0.9, a), { col: vary(col, i + 20, 18), lift: 0.84 }); }
      fill(s, rect(x - u * 0.4, y + u * 1, u * 0.8, u * 0.5), { col: 'rgb(150,130,90)', lift: 0.9 });
      return { x: x - len * 0.5, y, w: len, h: len + u * 1.8 };
    }
    for (let i = 0; i < 9; i++) { const yy = y - u * 0.3 - (i % 3) * u * 0.32, ex = x + len / 2 + (hash(i) - 0.5) * u; obj.rod(s, [x - len / 2, y - u * 0.5, ex, yy], th(u, 0.16), vary([col[0] * 0.8, col[1] * 0.8, col[2] * 0.7], i, 10), 0.8); fill(s, oval(ex - u * 0.3, yy, u * 0.9, u * 0.42, (hash(i + 2) - 0.5) * 0.6), { col: vary(col, i + 20, 18), lift: 0.84 }); }
    fill(s, rect(x - len / 2 + u * 0.4, y - u * 0.95, u * 0.5, u * 0.9), { col: 'rgb(150,130,90)', lift: 0.9 });
    return box(x, y, len + u, u * 1.4);
  },
  slab(s, { L, x, y, u, n, fx, how }) {
    const z = L.size, k = Math.min(n, 3);
    castShadow(s, x, y, u * 3.4, u * 1.2, fx, 0.35);
    if (L.v === 'fish') {
      for (let i = 0; i < k; i++) {
        const yy = how === 'hang' ? y + u * 1.4 + i * u * 0.2 : y - u * 0.45 - i * u * 0.8, xx = x + (i % 2 ? u * 0.3 : 0);
        fill(s, (g) => { g.moveTo(xx - u * 1.7, yy); g.quadraticCurveTo(xx - u * 0.4, yy - u * 0.6, xx + u * 1.2, yy - u * 0.05); g.lineTo(xx + u * 1.8, yy - u * 0.45); g.lineTo(xx + u * 1.75, yy + u * 0.45); g.lineTo(xx + u * 1.2, yy + u * 0.05); g.quadraticCurveTo(xx - u * 0.4, yy + u * 0.5, xx - u * 1.7, yy); g.closePath(); }, { col: vary(L.col, i + 4, 10), lift: 0.86 });
        fill(s, oval(xx - u * 1.2, yy - u * 0.1, u * 0.12, u * 0.12), { col: 'rgb(20,20,20)', lift: 0.9 });
        roundH(s, xx - u * 1.7, yy - u * 0.5, u * 3, u * 1, 0.8);
      }
      return box(x, y, u * 3.8, u * 0.9 * k + u * 0.3);
    }
    if (L.v === 'cheese') {
      fill(s, rect(x - u * 1.6 * z, y - u * 1.4 * z, u * 3.2 * z, u * 1.4 * z, u * 0.5), { col: 'rgb(120,86,56)', mat: 'wood', sx: u * 6, sy: u * 3, lift: 0.86 });
      fill(s, oval(x + u * 1.6 * z, y - u * 0.7 * z, u * 0.3 * z, u * 0.7 * z), { col: rgb(L.col), lift: 0.86 });
      roundH(s, x - u * 1.6 * z, y - u * 1.4 * z, u * 3.2 * z, u * 1.4 * z);
      return box(x, y, u * 3.6 * z, u * 1.5 * z);
    }
    if (L.v === 'strips') {
      for (let i = 0; i < Math.min(5, n + 2); i++) fill(s, rect(x - u * 1.6, y - u * 0.35 * (i + 1), u * 3.2 - i * u * 0.2, u * 0.32, u * 0.15), { col: vary(L.col, i, 10), mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.84 + i * 0.01 });
      return box(x, y, u * 3.4, u * 0.35 * Math.min(5, n + 2) + u * 0.2);
    }
    const w = u * 3.2 * z, h = u * 1.2 * z;
    fill(s, (g) => { g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.55, y - h, x - w * 0.1, y - h * 1.05); g.quadraticCurveTo(x + w * 0.4, y - h * 1.1, x + w / 2, y - h * 0.4); g.lineTo(x + w / 2, y); g.closePath(); }, { col: rgb(L.col), mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.86 });
    if (L.alt) { s.c.strokeStyle = rgb(L.alt); s.c.lineWidth = th(u, 0.2); s.c.beginPath(); s.c.moveTo(x - w * 0.42, y - h * 0.3); s.c.quadraticCurveTo(x, y - h * 0.65, x + w * 0.4, y - h * 0.45); s.c.stroke(); }
    roundH(s, x - w / 2, y - h * 1.1, w, h * 1.1, 0.8);
    return box(x, y, w * 1.1, h * 1.1);
  },
  loaf(s, { L, x, y, u, n, fx }) {
    castShadow(s, x, y, u * 3, u * 1.5, fx, 0.4);
    if (L.v === 'biscuit') {
      const k = Math.min(8, n);
      for (let i = 0; i < k; i++) { const off = (hash(i) - 0.5) * u * 0.3; fill(s, rect(x - u * 0.8 + off, y - u * 0.42 * (i + 1), u * 1.6, u * 0.4, u * 0.08), { col: vary(L.col, i, 10), mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.84 + 0.01 * i }); }
      return box(x, y, u * 1.9, u * 0.42 * k + u * 0.2);
    }
    if (L.v === 'flat') {
      const k = Math.min(5, n);
      for (let i = 0; i < k; i++) { fill(s, oval(x, y - u * 0.25 - i * u * 0.28, u * 1.5, u * 0.28), { col: vary(L.col, i, 10), mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.84 + 0.01 * i }); }
      for (let j = 0; j < 4; j++) { s.c.fillStyle = 'rgba(40,24,12,0.5)'; s.c.beginPath(); s.c.ellipse(x - u + j * u * 0.6, y - u * 0.3 - (k - 1) * u * 0.28, u * 0.2, u * 0.08, 0, 0, 7); s.c.fill(); }
      return box(x, y, u * 3.2, u * 0.3 * k + u * 0.4);
    }
    if (L.v === 'dome' || L.v === 'cake') {
      const cake = L.v === 'cake', w = u * (cake ? 2.6 : 3), h = u * (cake ? 0.8 : 1.6);
      if (!cake) fill(s, rect(x - u * 1.9, y - u * 0.4, u * 3.8, u * 0.4), { col: 'rgb(120,92,62)', mat: 'wood', sx: u * 10, sy: u * 3, lift: 0.84 });
      fill(s, (g) => { g.moveTo(x - w / 2, y - (cake ? 0 : u * 0.4)); g.quadraticCurveTo(x - w / 2, y - h * (cake ? 1 : 1.5), x, y - h * (cake ? 1.05 : 1.55)); g.quadraticCurveTo(x + w / 2, y - h * (cake ? 1 : 1.5), x + w / 2, y - (cake ? 0 : u * 0.4)); g.closePath(); }, { col: rgb(L.col), mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.88 });
      obj.dome(s, x, y - h * 0.6, w / 2, h * 0.7, 0.6);
      if (cake) fill(s, oval(x, y - h * 1.05, u * 0.42, u * 0.3), { col: 'rgb(120,90,56)', lift: 0.92 });
      return box(x, y, w + u * 0.8, h * (cake ? 1.1 : 1.6));
    }
    const w = u * 3.1, h = u * 1.7;
    fill(s, (g) => { g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.55, y - h * 1.1, x, y - h); g.quadraticCurveTo(x + w * 0.55, y - h * 1.1, x + w / 2, y); g.closePath(); }, { col: rgb(L.col), mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.88 });
    obj.dome(s, x, y - h * 0.5, w / 2, h * 0.6, 0.55);
    s.c.fillStyle = 'rgba(230,220,200,0.25)'; s.c.beginPath(); s.c.ellipse(x, y - h * 0.8, w * 0.32, h * 0.15, 0, 0, 7); s.c.fill();
    for (let j = 0; j < 3; j++) groove(s, [x - w * 0.25 + j * w * 0.22, y - h * 0.92, x - w * 0.18 + j * w * 0.22, y - h * 0.6], th(u, 0.14), 0.35, 0.4);
    return box(x, y, w, h);
  },
  bowl(s, { L, x, y, u, n, fx }) {
    const k = Math.min(2, n);
    castShadow(s, x, y, u * 2.8 * k, u * 1.3, fx, 0.4);
    for (let i = 0; i < k; i++) {
      const cx = x + (i - (k - 1) / 2) * u * 2.9, w = u * 2.6, h = u * 1.1;
      fill(s, (g) => { g.moveTo(cx - w / 2, y - h); g.quadraticCurveTo(cx - w * 0.45, y, cx - w * 0.2, y); g.lineTo(cx + w * 0.2, y); g.quadraticCurveTo(cx + w * 0.45, y, cx + w / 2, y - h); g.closePath(); }, { col: 'rgb(134,90,62)', mat: 'stone', sx: u * 5, sy: u * 5, lift: 0.86 });
      roundV(s, cx - w / 2, y - h, w, h, 0.7);
      fill(s, oval(cx, y - h, w / 2, u * 0.3), { col: rgb(L.col), mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.84 });
      s.c.strokeStyle = 'rgba(200,170,130,0.35)'; s.c.lineWidth = th(u, 0.14); s.c.beginPath(); s.c.ellipse(cx, y - h, w / 2, u * 0.3, 0, 0, 7); s.c.stroke();
    }
    return box(x, y, u * 2.9 * k, u * 1.5);
  },
  cup(s, { L, x, y, u, n, fx, how }) {
    const k = how === 'hang' ? 1 : Math.min(3, n);
    const one = (cx: number, by: number): void => {
      const w = u * 1.25, h = u * 1.35;
      fill(s, rect(cx - w / 2, by - h, w, h, u * 0.15), { col: 'rgb(196,196,190)', mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.86, grain: 0.4 });
      fill(s, rect(cx - w / 2, by - h, w, u * 0.22), { col: 'rgb(52,72,120)', lift: 0.88 });
      roundV(s, cx - w / 2, by - h, w, h, 0.7);
      ring(s, cx + w / 2 + u * 0.2, by - h * 0.55, u * 0.32, u * 0.36, th(u, 0.18), 'rgb(184,184,178)', 0.88, -1.6, 1.6);
      s.c.fillStyle = 'rgba(30,30,30,0.6)'; s.c.beginPath(); s.c.ellipse(cx - w * 0.2, by - h * 0.45, u * 0.18, u * 0.12, 0, 0, 7); s.c.fill(); // the chip where a lip goes
      if (L.v !== 'empty') fill(s, oval(cx, by - h, w / 2 - u * 0.1, u * 0.14), { col: rgb(L.col), lift: 0.86 });
    };
    if (how === 'hang') { groove(s, [x, y - u * 0.2, x + u * 0.5, y + u * 0.2], th(u, 0.2), 0.6, 0.4); one(x - u * 0.2, y + u * 1.8); return { x: x - u, y, w: u * 2.4, h: u * 2 }; }
    castShadow(s, x, y, u * 1.8 * k, u * 1.4, fx, 0.3);
    for (let i = 0; i < k; i++) one(x + (i - (k - 1) / 2) * u * 1.9, y);
    return box(x, y, u * 1.9 * k + u * 0.4, u * 1.5);
  },
  pot(s, { L, x, y, u, fx, how }) {
    if (L.v === 'kettle') {
      const w = u * 3, h = u * 2.4;
      castShadow(s, x, y, w, h, fx, 0.5);
      fill(s, (g) => { g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.6, y - h, x, y - h); g.quadraticCurveTo(x + w * 0.6, y - h, x + w / 2, y); g.closePath(); }, { col: rgb(L.col), mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.88, grain: 0.4 });
      obj.dome(s, x, y - h * 0.45, w / 2, h * 0.6, 0.5);
      fill(s, poly(x - w * 0.42, y - h * 0.45, x - w * 0.95, y - h * 1.0, x - w * 0.88, y - h * 1.08, x - w * 0.36, y - h * 0.7), { col: rgb(L.col, 0.9), lift: 0.88 });
      for (let i = 0; i < 4; i++) { s.c.fillStyle = 'rgba(20,18,16,0.75)'; s.c.beginPath(); s.c.ellipse(x - w * 0.3 + hash(i + 1) * w * 0.6, y - h * (0.2 + 0.5 * hash(i + 2)), u * 0.22, u * 0.16, 0, 0, 7); s.c.fill(); }
      fill(s, oval(x, y - h, u * 0.45, u * 0.25), { col: 'rgb(40,40,40)', lift: 0.92 });
      ring(s, x, y - h * 0.95, w * 0.4, h * 0.45, th(u, 0.22), 'rgb(40,40,38)', 0.9, Math.PI * 1.08, Math.PI * 1.92);
      return box(x - w * 0.2, y, w * 1.6, h * 1.4);
    }
    if (L.v === 'pan') {
      if (how === 'hang') { fill(s, oval(x, y + u * 3.6, u * 1.9, u * 1.9), { col: rgb(L.col), mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.86 }); obj.rod(s, [x, y + u * 1.7, x, y], u * 0.5, rgb(L.col), 0.9); ring(s, x, y + u * 3.6, u * 1.5, u * 1.5, th(u, 0.2), 'rgba(90,90,96,0.6)', 0.8); return { x: x - u * 2, y, w: u * 4, h: u * 5.6 }; }
      castShadow(s, x, y, u * 4, u * 0.8, fx, 0.4);
      fill(s, oval(x - u * 0.8, y - u * 0.45, u * 1.9, u * 0.45), { col: rgb(L.col), mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.86 });
      obj.rod(s, [x + u * 1, y - u * 0.5, x + u * 3.2, y - u * 0.7], u * 0.45, rgb(L.col), 0.88);
      return box(x + u * 0.4, y, u * 5.6, u * 1);
    }
    if (L.v === 'clay') {
      const w = u * 2.4, h = u * 2.3;
      castShadow(s, x, y, w, h, fx, 0.45);
      fill(s, (g) => { g.moveTo(x - w * 0.36, y); g.quadraticCurveTo(x - w * 0.62, y - h * 0.6, x - w * 0.42, y - h * 0.9); g.lineTo(x + w * 0.42, y - h * 0.9); g.quadraticCurveTo(x + w * 0.62, y - h * 0.6, x + w * 0.36, y); g.closePath(); }, { col: rgb(L.col), mat: 'stone', sx: u * 5, sy: u * 5, lift: 0.86 });
      roundV(s, x - w * 0.55, y - h * 0.9, w * 1.1, h * 0.9, 0.8);
      fill(s, rect(x - w * 0.46, y - h, w * 0.92, u * 0.4, u * 0.15), { col: rgb(L.col, 0.9), lift: 0.9 });
      fill(s, oval(x, y - h - u * 0.15, u * 0.35, u * 0.25), { col: rgb(L.col, 0.85), lift: 0.92 });
      return box(x, y, w * 1.2, h + u * 0.4);
    }
    // the ceaun: black iron, round-bellied, two lugs and a bail
    const w = u * 4.2, h = u * 2.5, by = how === 'hang' ? y + u * 4.2 : y;
    if (how !== 'hang') castShadow(s, x, y, w, h, fx, 0.55);
    fill(s, (g) => { g.moveTo(x - w / 2, by - h); g.quadraticCurveTo(x - w * 0.52, by, x, by); g.quadraticCurveTo(x + w * 0.52, by, x + w / 2, by - h); g.closePath(); }, { col: rgb(L.col), mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.88 });
    obj.dome(s, x, by - h * 0.55, w / 2, h * 0.7, 0.5);
    fill(s, rect(x - w * 0.53, by - h - u * 0.3, w * 1.06, u * 0.45, u * 0.15), { col: 'rgb(36,34,32)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.92 });
    for (const sd of [-1, 1]) fill(s, oval(x + sd * w * 0.52, by - h * 0.75, u * 0.32, u * 0.42), { col: 'rgb(34,32,30)', lift: 0.9 });
    ring(s, x, by - h, w * 0.5, how === 'hang' ? u * 4.2 : h * 0.8, th(u, 0.18), 'rgb(30,28,27)', 0.9, Math.PI, Math.PI * 2);
    return how === 'hang' ? { x: x - w / 2, y, w, h: u * 4.2 + h } : box(x, y, w * 1.1, h * 1.6);
  },
  bucket(s, { L, x, y, u, n, fx }) {
    const galv = L.v === 'galv', w = u * 3.3, w0 = u * 2.7, h = u * 3.3;
    castShadow(s, x, y, w, h, fx, 0.5);
    fill(s, poly(x - w / 2, y - h, x + w / 2, y - h, x + w0 / 2, y, x - w0 / 2, y), { col: galv ? 'rgb(118,122,124)' : 'rgb(96,74,50)', mat: galv ? 'iron' : 'wood', sx: u * (galv ? 5 : 3), sy: u * (galv ? 5 : 12), rot: galv ? 0 : 1.57, lift: 0.86 });
    if (!galv) for (let i = 1; i < 5; i++) groove(s, [x - w / 2 + (i / 5) * w, y - h, x - w0 / 2 + (i / 5) * w0, y], th(u, 0.12), 0.45, 0.4);
    for (const f of galv ? [0.12, 0.88] : [0.2, 0.75]) { const yy = y - h + h * f, hw = (w + (w0 - w) * f) / 2; fill(s, rect(x - hw, yy - u * 0.2, hw * 2, u * 0.4), { col: galv ? 'rgb(140,144,146)' : 'rgb(40,36,34)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.9 }); }
    roundV(s, x - w / 2, y - h, w, h, 0.8);
    // the inside, and the water standing in it: the fuller, the nearer the brim
    const lvl = Math.min(1, n / 6);
    fill(s, oval(x, y - h, w / 2, u * 0.5), { col: galv ? 'rgb(60,62,64)' : 'rgb(40,30,22)', lift: 0.6 });
    const wc = galv ? L.alt : L.col;
    if (n > 0 && wc) { const wy = y - h + u * 0.5 * (1 - lvl) * 0.8; fill(s, oval(x, wy + u * 0.05, w / 2 - u * 0.25, u * 0.38 * (0.6 + 0.4 * lvl)), { col: rgb(wc), lift: 0.55 }); s.c.fillStyle = 'rgba(200,210,214,0.18)'; s.c.fillRect(x - w * 0.25, wy - u * 0.05, w * 0.3, th(u, 0.12)); }
    ring(s, x, y - h, w * 0.52, u * 2, galv ? th(u, 0.14) : th(u, 0.3), galv ? 'rgb(90,92,94)' : 'rgb(110,94,64)', 0.9, Math.PI * 1.05, Math.PI * 1.95);
    return box(x, y, w + u * 0.4, h + u * 2);
  },
  jug(s, { L, x, y, u, n, fx }) {
    const w = u * 2.2, h = u * 3.1;
    castShadow(s, x, y, w, h, fx, 0.45);
    fill(s, (g) => { g.moveTo(x - w * 0.34, y); g.quadraticCurveTo(x - w * 0.62, y - h * 0.5, x - w * 0.2, y - h * 0.82); g.lineTo(x - w * 0.24, y - h); g.lineTo(x + w * 0.24, y - h); g.lineTo(x + w * 0.2, y - h * 0.82); g.quadraticCurveTo(x + w * 0.62, y - h * 0.5, x + w * 0.34, y); g.closePath(); }, { col: rgb(L.col), mat: 'stone', sx: u * 6, sy: u * 6, lift: 0.86, grain: 0.5 });
    roundV(s, x - w * 0.55, y - h, w * 1.1, h, 0.8);
    ring(s, x + w * 0.4, y - h * 0.6, u * 0.6, u * 0.85, th(u, 0.3), rgb(L.col, 0.9), 0.88, -1.4, 1.4);
    if (L.alt && n > 0) fill(s, oval(x, y - h, w * 0.22, u * 0.14), { col: rgb(L.alt), lift: 0.8 });
    return box(x + u * 0.3, y, w * 1.4, h);
  },
  folded(s, { L, x, y, u, n, fx }) {
    castShadow(s, x, y, u * 4, u * 1.4, fx, 0.4);
    if (L.v === 'hide') {
      fill(s, (g) => { g.moveTo(x - u * 2.3, y); g.lineTo(x - u * 2.0, y - u * 1.3); g.quadraticCurveTo(x - u * 0.5, y - u * 1.7, x + u * 1.6, y - u * 1.2); g.lineTo(x + u * 2.4, y - u * 0.2); g.lineTo(x + u * 2.2, y); g.closePath(); }, { col: rgb(L.col), mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.86 });
      roundH(s, x - u * 2.3, y - u * 1.6, u * 4.7, u * 1.6, 0.7);
      return box(x, y, u * 4.8, u * 1.7);
    }
    if (L.v === 'scraps' || L.v === 'pouch') {
      if (L.v === 'pouch') { fill(s, (g) => { g.moveTo(x - u, y); g.quadraticCurveTo(x - u * 1.2, y - u, x - u * 0.3, y - u * 1.1); g.lineTo(x + u * 0.4, y - u * 1.15); g.quadraticCurveTo(x + u * 1.2, y - u, x + u, y); g.closePath(); }, { col: rgb(L.col), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.86 }); groove(s, [x - u * 0.4, y - u * 0.95, x + u * 0.4, y - u * 0.98], th(u, 0.2), 0.5, 0.3); return box(x, y, u * 2.4, u * 1.2); }
      for (let i = 0; i < 5; i++) fill(s, poly(x - u + hash(i) * u, y - u * 0.1 - i * u * 0.15, x + u * (0.2 + hash(i + 1)), y - u * 0.3 - i * u * 0.15, x + u * (0.4 + hash(i + 2) * 0.6), y - i * u * 0.12), { col: vary(L.col, i, 16), lift: 0.84 });
      return box(x, y, u * 2.4, u * 1.1);
    }
    const k = Math.min(5, n), z = L.size, w = u * 4 * z, lh = u * 0.72 * z;
    for (let i = 0; i < k; i++) {
      const off = (hash(i + 31) - 0.5) * u * 0.5, yy = y - lh * (i + 1);
      fill(s, rect(x - w / 2 + off, yy, w, lh, lh * 0.45), { col: vary(L.col, i + 13, 8), mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.84 + 0.01 * i });
      if (L.alt) { s.c.fillStyle = rgb(L.alt); s.c.fillRect(x - w * 0.15 + off, yy + lh * 0.1, w * 0.12, lh * 0.8); }
      roundH(s, x - w / 2 + off, yy, w, lh, 0.6);
    }
    return box(x, y, w + u * 0.6, lh * k);
  },
  roll(s, { L, x, y, u, fx }) {
    const z = L.size, w = u * 5.6 * z, h = u * 1.7 * z;
    castShadow(s, x, y, w, h, fx, 0.5);
    fill(s, rect(x - w / 2, y - h, w, h, h * 0.4), { col: rgb(L.col), mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.86 });
    roundH(s, x - w / 2, y - h, w, h);
    fill(s, oval(x + w / 2 - h * 0.15, y - h / 2, h * 0.28, h * 0.5), { col: rgb(L.col, 0.85), lift: 0.86 });
    s.c.strokeStyle = 'rgba(0,0,0,0.35)'; s.c.lineWidth = th(u, 0.12); s.c.beginPath(); for (let a = 0; a < 12; a += 0.4) { const r = (a / 12) * h * 0.45; s.c.lineTo(x + w / 2 - h * 0.15 + Math.cos(a) * r * 0.55, y - h / 2 + Math.sin(a) * r); } s.c.stroke();
    for (let i = 1; i < 4; i++) groove(s, [x - w / 2 + (i / 4) * w, y - h, x - w / 2 + (i / 4) * w + u * 0.3, y], th(u), 0.2, 0.25);
    return box(x, y, w + u * 0.5, h);
  },
  coat(s, { L, x, y, u, n, fx, how, id }) {
    if (how !== 'hang') return PAINT.folded(s, { L: { ...L, kind: 'folded', v: '', size: 1 }, x, y, u, n: 2, c: 100, fx, how, dir: 1, id });
    const z = L.size, w = u * 5.6 * z, h = u * 14.5 * z, col = rgb(L.col), hem = y + h;
    const body = (g: Ctx): void => { g.moveTo(x - u * 0.6, y); g.quadraticCurveTo(x - w * 0.42, y + u * 0.6, x - w * 0.46, y + u * 2.4); g.lineTo(x - w * 0.5, hem); g.quadraticCurveTo(x, hem + u * 0.6, x + w * 0.5, hem); g.lineTo(x + w * 0.46, y + u * 2.4); g.quadraticCurveTo(x + w * 0.42, y + u * 0.6, x + u * 0.6, y); g.closePath(); };
    for (const sd of [-1, 1]) castShadow(s, x + sd * u, hem, w * 0.4, h, fx, 0.25);
    s.s.fillStyle = 'rgba(255,255,255,0.3)'; s.s.beginPath(); body(s.s); s.s.fill();
    fill(s, body, { col, mat: L.v === 'hide' ? 'grime' : 'cloth', sx: u * 4, sy: u * 4, lift: 0.84 });
    // folds falling from the peg, and the sleeves hanging down the sides
    for (let i = 0; i < 4; i++) groove(s, [x + (i - 1.5) * w * 0.18, y + u * 2.5, x + (i - 1.5) * w * 0.24, hem - u * 0.4], th(u, 0.2), 0.3, 0.5);
    for (const sd of [-1, 1]) fill(s, rect(x + sd * w * 0.36 - u * 0.75, y + u * 2.2, u * 1.5, h * 0.52, u * 0.6), { col: rgb(L.col, 0.92), mat: 'cloth', sx: u * 4, sy: u * 4, lift: 0.88 });
    fill(s, poly(x - u * 0.8, y + u * 0.1, x, y + u * 2.4, x + u * 0.8, y + u * 0.1), { col: rgb(L.col, 0.7), lift: 0.86 });
    if (L.v === 'quilted') for (let i = 1; i < 7; i++) groove(s, [x - w * 0.46, y + u * 2 + i * h * 0.13, x + w * 0.46, y + u * 2 + i * h * 0.13], th(u, 0.12), 0.25, 0.35);
    if (L.v === 'fleece') { s.c.strokeStyle = rgb(L.alt ?? [140, 40, 30]); s.c.lineWidth = th(u, 0.3); s.c.setLineDash([u * 0.4, u * 0.3]); s.c.beginPath(); s.c.moveTo(x - w * 0.47, hem - u * 0.8); s.c.lineTo(x + w * 0.47, hem - u * 0.8); s.c.moveTo(x, y + u * 2.4); s.c.lineTo(x, hem); s.c.stroke(); s.c.setLineDash([]); fill(s, rect(x - w * 0.5, hem - u * 0.5, w, u * 0.7, u * 0.3), { col: 'rgb(200,190,170)', mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.88 }); }
    if (L.v === 'patched') for (let i = 0; i < 3; i++) fill(s, rect(x - w * 0.3 + hash(i) * w * 0.5, y + h * (0.3 + 0.4 * hash(i + 2)), u * 1.4, u * 1.2), { col: vary([110, 96, 70], i, 20), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.86 });
    if (L.v !== 'hide' && L.v !== 'fleece') for (let i = 0; i < 4; i++) fill(s, oval(x + u * 0.25, y + u * 3.4 + i * h * 0.16, u * 0.2, u * 0.2), { col: 'rgb(30,28,26)', lift: 0.9 });
    tint(s, rect(x - w / 2, y, w, h + u), ramp(s.c, 0, y, 0, hem, [0, '#fff'], [1, W(0.65)]));
    return { x: x - w / 2, y, w, h: h + u * 0.6 };
  },
  hat(s, { L, x, y, u, how }) {
    const by = how === 'hang' ? y + u * 2.2 : y, col = rgb(L.col);
    if (L.v === 'scarf') {
      const top = how === 'hang' ? y : y - u * 1.4;
      fill(s, (g) => { g.moveTo(x - u * 1.5, top + u * 0.3); g.quadraticCurveTo(x, top - u * 0.4, x + u * 1.5, top + u * 0.3); g.lineTo(x + u * 0.3, top + u * 3.6); g.lineTo(x - u * 0.2, top + u * 3.4); g.closePath(); }, { col, mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.86 });
      s.c.fillStyle = rgb(L.alt ?? [156, 44, 44]); for (let i = 0; i < 6; i++) { s.c.beginPath(); s.c.arc(x - u + hash(i) * u * 2, top + u * (0.6 + 2.2 * hash(i + 3)) * (1 - 0.3 * hash(i)), u * 0.24, 0, 7); s.c.fill(); }
      return { x: x - u * 1.6, y: top - u * 0.4, w: u * 3.2, h: u * 4 };
    }
    if (L.v === 'tall') {
      fill(s, rect(x - u * 1.25, by - u * 2.8, u * 2.5, u * 2.8, u * 0.6), { col, mat: 'cloth', sx: u * 1.5, sy: u * 1.5, lift: 0.86 });
      for (let i = 0; i < 18; i++) { s.c.fillStyle = 'rgba(80,80,80,0.25)'; s.c.beginPath(); s.c.arc(x - u + hash(i) * u * 2, by - u * 2.6 + hash(i + 7) * u * 2.4, u * 0.18, 0, 7); s.c.fill(); }
      roundV(s, x - u * 1.25, by - u * 2.8, u * 2.5, u * 2.8);
      return box(x, by, u * 2.8, u * 3);
    }
    if (L.v === 'veil') {
      fill(s, oval(x, by - u * 0.3, u * 1.9, u * 0.42), { col, mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.86 });
      fill(s, rect(x - u * 0.9, by - u * 1.4, u * 1.8, u * 1.1, u * 0.4), { col: rgb(L.col, 0.9), lift: 0.88 });
      s.c.fillStyle = 'rgba(14,14,16,0.55)'; s.c.fillRect(x - u * 1.7, by - u * 0.2, u * 3.4, u * 2.6);
      return box(x, by + u * 2.4, u * 3.8, u * 4);
    }
    fill(s, (g) => { g.moveTo(x - u * 1.3, by); g.quadraticCurveTo(x - u * 1.4, by - u * 1.9, x, by - u * 1.9); g.quadraticCurveTo(x + u * 1.4, by - u * 1.9, x + u * 1.3, by); g.closePath(); }, { col, mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
    for (let i = 0; i < 6; i++) groove(s, [x - u * 1.2 + i * u * 0.48, by, x - u * 1.2 + i * u * 0.48, by - u * 0.5], th(u, 0.12), 0.25, 0.3);
    obj.dome(s, x, by - u * 0.9, u * 1.3, u * 1, 0.6);
    return box(x, by, u * 2.8, u * 2);
  },
  boots(s, { L, x, y, u, c, fx }) {
    const hgt = u * (L.v === 'tall' ? 5.2 : L.v === 'low' ? 1.2 : L.v === 'felt' ? 4 : 3.4), worn = c < 30;
    castShadow(s, x, y, u * 4.4, hgt, fx, 0.5);
    for (const [k, dx] of [[0.8, u * 1.1], [1, -u * 0.9]] as [number, number][]) {
      const bx = x + dx, col = rgb(L.col, k);
      fill(s, (g) => { g.moveTo(bx - u * 0.75, y - hgt); g.lineTo(bx + u * 0.65, y - hgt); g.lineTo(bx + u * 0.7, y - u * 1.1); g.quadraticCurveTo(bx + u * 2, y - u * 1, bx + u * 2.1, y - u * 0.2); g.lineTo(bx + u * 2.1, y); g.lineTo(bx - u * 0.85, y); g.closePath(); }, { col, mat: L.v === 'felt' ? 'cloth' : 'grime', sx: u * 3, sy: u * 3, lift: 0.86 });
      roundV(s, bx - u * 0.8, y - hgt, u * 1.5, hgt - u * 0.4, 0.7);
      fill(s, rect(bx - u * 0.9, y - u * 0.35, u * 3.05, u * 0.35), { col: 'rgb(26,22,20)', lift: 0.88 });
      if (L.v === 'low') for (let i = 0; i < 3; i++) groove(s, [bx - u * 0.6 + i * u * 0.8, y - u * 1.1, bx - u * 0.3 + i * u * 0.8, y - u * 0.2], th(u, 0.14), 0.4, 0.3);
      if (!L.v) for (let i = 0; i < 3; i++) groove(s, [bx - u * 0.1, y - hgt + u * (0.6 + i * 0.6), bx + u * 0.5, y - hgt + u * (0.8 + i * 0.6)], th(u, 0.12), 0.4, 0.3);
      if (worn) groove(s, [bx + u * 0.4, y - u * 0.4, bx + u * 1.6, y - u * 0.5], th(u, 0.22), 0.9, 0.8);
    }
    return box(x + u * 0.5, y, u * 4.8, hgt);
  },
  gloves(s, { L, x, y, u, how }) {
    const pair = L.v === 'one' ? [0] : [-u * 0.9, u * 0.9], mitt = L.v === 'mitten';
    for (const dx of pair) {
      const gx = x + dx, gy = how === 'hang' ? y + u * 2.2 : y - u * 0.3;
      if (how === 'hang') groove(s, [x, y, gx, gy - u * 1.2], th(u, 0.1), 0.4, 0.2);
      fill(s, rect(gx - u * 0.6, gy - u * 1.2, u * 1.2, u * 1.6, u * 0.4), { col: rgb(L.col), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
      if (!mitt) for (let i = 0; i < 4; i++) fill(s, rect(gx - u * 0.55 + i * u * 0.3, gy - u * 1.8, u * 0.26, u * 0.8, u * 0.12), { col: rgb(L.col, 0.95), lift: 0.86 });
      fill(s, oval(gx + u * 0.65, gy - u * 0.5, u * 0.25, u * 0.5, 0.5), { col: rgb(L.col, 0.9), lift: 0.86 });
    }
    return { x: x - u * 1.8, y: how === 'hang' ? y : y - u * 2.2, w: u * 3.6, h: u * 2.6 };
  },
  bag(s, { L, x, y, u, fx, how }) {
    const z = L.size, w = u * 4.8 * z, h = u * 5.4 * z, top = how === 'hang' ? y + u * (L.v === 'striped' ? 3 : 1) : y - h, bot = top + h;
    if (how !== 'hang') castShadow(s, x, y, w, h, fx, 0.5);
    if (how === 'hang') { for (const sd of [-1, 1]) groove(s, [x, y, x + sd * w * (L.v === 'striped' ? 0.45 : 0.3), top + u * 0.4], th(u, 0.3), 0.6, 0.3); }
    if (L.v === 'striped') {
      fill(s, rect(x - w * 0.45, top, w * 0.9, h * 0.8, u * 0.3), { col: rgb(L.col), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
      for (let i = 0; i < 5; i++) { s.c.fillStyle = rgb(L.alt ?? [40, 40, 44]); s.c.fillRect(x - w * 0.45, top + h * 0.8 * (i + 0.5) / 5, w * 0.9, u * 0.3); }
      for (let i = 0; i < 6; i++) obj.rod(s, [x - w * 0.4 + i * w * 0.16, top + h * 0.8, x - w * 0.4 + i * w * 0.16, top + h * 0.95], th(u, 0.14), rgb(L.col, 0.8), 0.8);
      return { x: x - w / 2, y: how === 'hang' ? y : top, w, h: bot - (how === 'hang' ? y : top) };
    }
    fill(s, (g) => { g.moveTo(x - w * 0.42, top + u * 0.6); g.quadraticCurveTo(x - w * 0.55, bot, x - w * 0.3, bot); g.lineTo(x + w * 0.3, bot); g.quadraticCurveTo(x + w * 0.55, bot, x + w * 0.42, top + u * 0.6); g.quadraticCurveTo(x, top - u * 0.4, x - w * 0.42, top + u * 0.6); g.closePath(); }, { col: rgb(L.col), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.85 });
    obj.dome(s, x, top + h * 0.55, w * 0.5, h * 0.55, 0.6);
    fill(s, (g) => { g.moveTo(x - w * 0.42, top + u * 0.6); g.quadraticCurveTo(x, top - u * 0.4, x + w * 0.42, top + u * 0.6); g.lineTo(x + w * 0.4, top + h * 0.42); g.quadraticCurveTo(x, top + h * 0.5, x - w * 0.4, top + h * 0.42); g.closePath(); }, { col: rgb(L.col, 0.88), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.9 });
    for (const sd of [-1, 1]) { fill(s, rect(x + sd * w * 0.18 - u * 0.25, top + h * 0.3, u * 0.5, h * 0.35), { col: 'rgb(70,50,32)', lift: 0.92 }); fill(s, rect(x + sd * w * 0.18 - u * 0.3, top + h * 0.52, u * 0.6, u * 0.4), { col: 'rgb(120,110,90)', mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.94 }); }
    if (L.v === 'frame') for (const sd of [-1, 1]) obj.rod(s, [x + sd * w * 0.55, top - u * 0.6, x + sd * w * 0.55, bot + u * 0.2], th(u, 0.35), 'rgb(60,62,64)', 0.92);
    return { x: x - w * 0.6, y: how === 'hang' ? y : top - u * 0.6, w: w * 1.2, h: bot - (how === 'hang' ? y : top - u * 0.6) };
  },
  long(s, { L, x, y, u, fx, dir, c }) {
    const v = L.v, len = u * (({ axe: 13.5, hatchet: 7, stonehatchet: 6.5, shovel: 16, saw: 10, crowbar: 12, cutter: 12, rod: 24, brush: 15, ladder: 30, rifle: 15.5, spear: 19, staff: 20, bar: 10 } as Record<string, number>)[v] ?? 12);
    const a = dir * (v === 'ladder' ? 0.12 : 0.17), wood = rgb(L.col), iron = 'rgb(46,44,42)', tx = x + Math.sin(a) * len;
    castShadow(s, x + Math.sin(a) * len * 0.4, y, u * 2, len, fx, 0.45);
    turned(s, x, y, a, () => {
      const stick = (w: number, from = 0, to = len, col = wood): void => fill(s, rect(-w / 2, -to, w, to - from, w * 0.4), { col, mat: 'wood', sx: u * 3, sy: u * 20, rot: 1.57, lift: 0.86 });
      if (v === 'ladder') { for (const sx of [-u * 1.9, u * 1.9]) fill(s, rect(sx - u * 0.4, -len, u * 0.8, len), { col: wood, mat: 'wood', sx: u * 3, sy: u * 20, rot: 1.57, lift: 0.86 }); for (let i = 1; i < 8; i++) fill(s, rect(-u * 1.9, -len * i / 8 - u * 0.3, u * 3.8, u * 0.55), { col: i === 4 ? 'rgb(150,124,90)' : wood, mat: 'wood', sx: u * 10, sy: u * 3, lift: 0.9 }); return; }
      if (v === 'shovel') { stick(u * 0.6, u * 4.5); fill(s, poly(-u * 1.3, -u * 4.6, u * 1.3, -u * 4.6, u * 1.1, -u * 0.6, 0, 0, -u * 1.1, -u * 0.6), { col: 'rgb(70,66,60)', mat: 'iron', sx: u * 5, sy: u * 5, lift: 0.88 }); fill(s, rect(-u * 1, -len - u * 0.4, u * 2, u * 0.6, u * 0.2), { col: wood, lift: 0.9 }); groove(s, [u * 0.2, -len * 0.55, -u * 0.1, -len * 0.62], th(u, 0.3), 0.5, 0.3); return; }
      if (v === 'saw') { obj.rod(s, [0, 0, 0, -len], th(u, 0.25), 'rgb(150,150,146)', 0.88); fill(s, (g) => { g.moveTo(0, 0); g.quadraticCurveTo(u * 4.6, -len * 0.5, 0, -len); g.quadraticCurveTo(u * 4.0, -len * 0.5, 0, 0); g.closePath(); }, { col: wood, mat: 'wood', sx: u * 3, sy: u * 10, lift: 0.88 }); for (let i = 1; i < 14; i++) groove(s, [-u * 0.1, -len * i / 14, -u * 0.35, -len * (i + 0.5) / 14], th(u, 0.1), 0.5, 0.3); return; }
      if (v === 'rifle') { fill(s, poly(-u * 0.9, 0, u * 0.9, 0, u * 0.5, -u * 4.5, -u * 0.3, -u * 4.5), { col: wood, mat: 'wood', sx: u * 3, sy: u * 10, rot: 1.57, lift: 0.86 }); groove(s, [-u * 0.2, -u * 0.8, u * 0.3, -u * 3], th(u, 0.14), 0.7, 0.5); fill(s, rect(-u * 0.4, -u * 7, u * 0.8, u * 2.6), { col: iron, mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); obj.rod(s, [0, -u * 7, 0, -len], u * 0.32, iron, 0.9); obj.rod(s, [u * 0.4, -u * 6, u * 1, -u * 6.2], u * 0.22, iron, 0.92); return; }
      if (v === 'crowbar' || v === 'bar') { obj.rod(s, [0, 0, 0, -len + u * 1.2], u * 0.45, rgb(L.col), 0.88); if (v === 'crowbar') { ring(s, -u * 0.6, -len + u * 1.2, u * 0.65, u * 1, u * 0.45, rgb(L.col), 0.88, -Math.PI * 0.05, Math.PI * 1.1); } return; }
      if (v === 'cutter') { for (const sd of [-1, 1]) obj.rod(s, [sd * u * 0.35, 0, sd * u * 0.15, -len + u * 2.4], u * 0.4, 'rgb(150,40,30)', 0.86); fill(s, poly(-u * 0.5, -len + u * 2.6, u * 0.5, -len + u * 2.6, u * 0.3, -len, -u * 0.3, -len), { col: iron, mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); return; }
      if (v === 'rod') { obj.rod(s, [0, 0, 0, -len], th(u, 0.3), wood, 0.86); groove(s, [u * 0.15, -len, u * 0.6, -len * 0.4], th(u, 0.06), 0.25, 0.1); return; }
      if (v === 'brush') { stick(u * 0.35, 0, len - u * 1.6, 'rgb(90,80,66)'); for (let i = 1; i < 3; i++) fill(s, rect(-u * 0.3, -len * i / 3, u * 0.6, u * 0.35), { col: 'rgb(110,108,104)', lift: 0.9 }); for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2; obj.rod(s, [0, -len + u * 0.8, Math.cos(an) * u * 1.3, -len + u * 0.8 + Math.sin(an) * u * 1.3], th(u, 0.1), 'rgb(70,70,72)', 0.86); } return; }
      if (v === 'spear') { stick(u * 0.5); fill(s, poly(-u * 0.25, -len, 0, -len - u * 1.2, u * 0.25, -len), { col: 'rgb(30,24,20)', lift: 0.9 }); tint(s, rect(-u * 0.4, -len, u * 0.8, u * 2.2), 'rgba(20,14,10,0.7)'); return; }
      if (v === 'staff') { stick(u * 0.55); for (let i = 0; i < 4; i++) fill(s, oval(0, -len * (0.2 + i * 0.2), u * 0.35, u * 0.22), { col: rgb(L.col, 0.8), lift: 0.9 }); return; }
      // axe, hatchet, stone hatchet: a handle with the head at the top
      const hw = v === 'axe' ? 0.6 : 0.5;
      stick(u * hw, 0, len - u * 0.6);
      if (v === 'stonehatchet') { fill(s, poly(-u * 1.6, -len + u * 0.4, u * 0.4, -len - u * 0.2, u * 0.5, -len + u * 1.6, -u * 1.4, -len + u * 1.2), { col: 'rgb(110,108,102)', mat: 'stone', sx: u * 4, sy: u * 4, lift: 0.9 }); for (let i = 0; i < 3; i++) groove(s, [-u * 0.4, -len + u * (0.2 + i * 0.4), u * 0.4, -len + u * (0.4 + i * 0.4)], th(u, 0.18), 0.5, 0.2); return; }
      const bl = u * (v === 'axe' ? 2.6 : 2);
      fill(s, poly(-u * 0.5, -len + u * 0.3, u * 0.5, -len + u * 0.3, u * 0.6, -len + u * 1.6, -bl * 0.3, -len + u * 1.4, -bl, -len + u * 2.2, -bl * 1.05, -len - u * 0.6, -bl * 0.3, -len), { col: 'rgb(54,52,50)', mat: 'iron', sx: u * 4, sy: u * 4, lift: 0.9 });
      s.c.strokeStyle = c < 30 ? 'rgba(120,110,100,0.4)' : 'rgba(190,190,186,0.55)'; s.c.lineWidth = th(u, 0.16); s.c.beginPath(); s.c.moveTo(-bl, -len + u * 2.1); s.c.lineTo(-bl * 1.04, -len - u * 0.5); s.c.stroke();
    });
    const x0 = Math.min(x, tx) - u * (v === 'saw' || v === 'ladder' ? 3 : 2), x1 = Math.max(x, tx) + u * (v === 'saw' || v === 'ladder' ? 3 : 2);
    return { x: x0, y: y - len * Math.cos(a) - u, w: x1 - x0, h: len * Math.cos(a) + u };
  },
  tool(s, { L, x, y, u, c, fx }) {
    const v = L.v, iron = 'rgb(66,64,62)', steel = c < 30 ? 'rgb(92,84,76)' : 'rgb(132,132,130)', wood = rgb(L.col), yy = y - u * 0.35;
    castShadow(s, x, y, u * 2.6, u * 0.6, fx, 0.25);
    const blade = (x0: number, len: number, w: number): void => { fill(s, poly(x0, yy - w / 2, x0 + len * 0.85, yy - w / 2, x0 + len, yy + w * 0.2, x0, yy + w / 2), { col: steel, mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.88 }); s.c.fillStyle = 'rgba(220,224,226,0.25)'; s.c.fillRect(x0, yy - w / 2, len * 0.85, th(u, 0.08)); };
    const handle = (x0: number, len: number, w: number, col = wood): void => fill(s, rect(x0, yy - w / 2, len, w, w * 0.45), { col, mat: 'wood', sx: u * 6, sy: u * 2, lift: 0.88 });
    switch (v) {
      case 'knife': handle(x - u * 1.4, u * 1.4, u * 0.42); blade(x, u * 1.6 * L.size, u * 0.34); break;
      case 'flintknife': fill(s, poly(x - u * 0.2, yy - u * 0.3, x + u * 1.3, yy - u * 0.1, x - u * 0.2, yy + u * 0.3), { col: rgb(L.col), mat: 'stone', sx: u * 2, sy: u * 2, lift: 0.88 }); handle(x - u * 1.2, u * 1, u * 0.4, 'rgb(130,110,80)'); break;
      case 'hammer': handle(x - u * 1.5, u * 2.6, u * 0.36); fill(s, rect(x + u * 0.9, yy - u * 0.7, u * 0.6, u * 1.4, u * 0.1), { col: iron, mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); break;
      case 'pliers': for (const sd of [-1, 1]) obj.rod(s, [x - u * 1.2, yy + sd * u * 0.25, x + u * 0.2, yy + sd * u * 0.05, x + u * 1, yy], u * 0.3, iron, 0.88); break;
      case 'screwdriver': fill(s, oval(x - u * 0.8, yy, u * 0.7, u * 0.38), { col: wood, mat: 'wood', sx: u * 4, sy: u * 2, lift: 0.88 }); obj.rod(s, [x - u * 0.1, yy, x + u * 1.4, yy], u * 0.18, steel, 0.88); break;
      case 'wrench': obj.rod(s, [x - u * 1.3, yy, x + u * 0.8, yy], u * 0.36, iron, 0.88); ring(s, x + u * 1.15, yy, u * 0.38, u * 0.38, u * 0.3, iron, 0.9, 0.7, 5.6); break;
      case 'file': fill(s, poly(x - u * 0.6, yy - u * 0.22, x + u * 1.5, yy - u * 0.12, x + u * 1.5, yy + u * 0.12, x - u * 0.6, yy + u * 0.22), { col: 'rgb(76,74,70)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.88 }); handle(x - u * 1.5, u * 0.9, u * 0.4); break;
      case 'whetstone': fill(s, rect(x - u * 1.1, yy - u * 0.4, u * 2.2, u * 0.7, u * 0.1), { col: rgb(L.col), mat: 'stone', sx: u * 3, sy: u * 3, lift: 0.86 }); tint(s, oval(x, yy - u * 0.38, u * 0.9, u * 0.12), 'rgba(40,40,44,0.6)'); break;
      case 'awl': fill(s, oval(x - u * 0.5, yy, u * 0.55, u * 0.42), { col: wood, mat: 'wood', sx: u * 3, sy: u * 2, lift: 0.88 }); obj.rod(s, [x, yy, x + u * 1.1, yy], th(u, 0.14), steel, 0.88); break;
      case 'compass': case 'watch': fill(s, oval(x, yy, u * 0.55, u * 0.5), { col: rgb(L.col), mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.9 }); fill(s, oval(x, yy, u * 0.4, u * 0.36), { col: v === 'watch' ? 'rgb(214,206,186)' : 'rgb(190,186,170)', lift: 0.88 }); groove(s, [x, yy, x + u * 0.25, yy - u * 0.2], th(u, 0.1), 0.7, 0.2); if (v === 'watch') ring(s, x + u * 0.9, yy + u * 0.1, u * 0.5, u * 0.2, th(u, 0.1), 'rgb(170,150,90)', 0.86); break;
      case 'binoculars': for (const dy of [-u * 0.28, u * 0.28]) fill(s, rect(x - u * 1.1, yy + dy - u * 0.25, u * 2.2, u * 0.5, u * 0.2), { col: rgb(L.col), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.88 }); break;
      case 'firesteel': ring(s, x, yy, u * 0.7, u * 0.35, u * 0.22, steel, 0.88, 0.4, 5.9); groove(s, [x + u * 0.6, yy, x + u * 1.3, yy + u * 0.2], th(u, 0.2), 0.6, 0.3); break;
      case 'lighter': fill(s, rect(x - u * 0.35, yy - u * 0.55, u * 0.7, u * 0.95, u * 0.1), { col: rgb(L.col), mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.9 }); break;
      case 'picks': for (let i = 0; i < 3; i++) obj.rod(s, [x - u, yy + i * u * 0.15, x + u, yy + i * u * 0.12 - u * 0.1], th(u, 0.08), steel, 0.86); break;
      case 'trowel': fill(s, poly(x - u * 0.2, yy, x + u * 0.8, yy - u * 0.5, x + u * 1.6, yy, x + u * 0.8, yy + u * 0.4), { col: steel, mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.88 }); handle(x - u * 1.4, u * 1.2, u * 0.36); tint(s, rect(x + u * 0.5, yy - u * 0.3, u * 0.6, u * 0.4), 'rgba(220,214,200,0.6)', 'source-over'); break;
      case 'splint': for (const dy of [-u * 0.2, u * 0.2]) handle(x - u * 1.5, u * 3, u * 0.3); groove(s, [x - u * 0.2, yy - u * 0.4, x - u * 0.2, yy + u * 0.4], th(u, 0.3), 0.5, 0.2); break;
      case 'fork': obj.rod(s, [x - u * 1, yy, x - u * 0.1, yy], th(u, 0.18), steel, 0.88); ring(s, x + u * 0.25, yy, u * 0.45, u * 0.25, th(u, 0.14), steel, 0.88, -1.5, 1.5); break;
      default: handle(x - u * 1, u * 2, u * 0.4);
    }
    return box(x, y, u * 3.2, u * 1.2);
  },
  plank(s, { L, x, y, u, n, fx, dir }) {
    const k = Math.min(n, 8), sheet = L.v === 'sheet', len = u * (sheet ? 9 : 17), w = u * (sheet ? 6.5 : 1.7);
    castShadow(s, x - dir * w * k * 0.2, y, w * 1.5, len, fx, 0.5);
    let x0 = x, x1 = x, top = y;
    for (let i = k - 1; i >= 0; i--) {
      const fx0 = x - dir * i * w * (sheet ? 0.25 : 0.45), a = dir * (0.07 + 0.012 * i);
      turned(s, fx0, y, a, () => {
        fill(s, rect(-w / 2, -len, w, len), { col: sheet ? vary(L.col, i, 8) : vary(L.col, i + 40, 14), mat: sheet ? 'iron' : 'wood', sx: u * (sheet ? 6 : 3), sy: u * (sheet ? 6 : 24), rot: sheet ? 0 : 1.57, ox: i * 13, lift: 0.86 + 0.005 * i });
        if (sheet) { for (let j = 1; j < 6; j++) groove(s, [-w / 2 + j * w / 6, -len, -w / 2 + j * w / 6, 0], th(u, 0.18), 0.25, 0.4); tint(s, rect(-w / 2, -len * 0.4, w, len * 0.4), 'rgba(150,80,40,0.35)'); }
        else { groove(s, [-w / 2, -len, w / 2, -len], th(u, 0.16), 0.5, 0.3); fill(s, oval(0, -len * (0.3 + 0.4 * hash(i + 2)), w * 0.15, u * 0.4), { col: 'rgb(50,36,24)', lift: 0.8 }); }
      });
      x0 = Math.min(x0, fx0 - w); x1 = Math.max(x1, fx0 + w + Math.abs(Math.sin(a)) * len); top = Math.min(top, y - len * Math.cos(a));
    }
    return { x: Math.min(x0, x1 - (x1 - x0)), y: top, w: x1 - x0, h: y - top };
  },
  coil(s, { L, x, y, u, n, fx, how }) {
    const z = L.size * (0.85 + 0.1 * Math.min(n, 4)), col = rgb(L.col);
    if (L.v === 'mesh') { fill(s, rect(x - u * 2.2, y - u * 1.7, u * 4.4, u * 1.7, u * 0.8), { col: 'rgb(40,40,40)', lift: 0.8 }); s.c.strokeStyle = col; s.c.lineWidth = th(u, 0.1); for (let i = 0; i < 10; i++) { s.c.beginPath(); s.c.moveTo(x - u * 2.2 + i * u * 0.48, y - u * 1.7); s.c.lineTo(x - u * 2.2 + i * u * 0.48 + u * 0.4, y); s.c.stroke(); } roundH(s, x - u * 2.2, y - u * 1.7, u * 4.4, u * 1.7); return box(x, y, u * 4.6, u * 1.8); }
    const rx = u * 1.7 * z, w = L.v === 'chain' ? u * 0.5 : u * (L.size > 1.1 ? 0.5 : 0.28) * Math.max(0.7, L.size);
    if (how === 'hang') {
      for (let i = 0; i < 5; i++) ring(s, x + (i - 2) * u * 0.15, y + rx * 1.15, rx * (0.9 + 0.04 * i), rx * 1.15, w, vary(L.col, i, 10), 0.86 + 0.01 * i);
      return { x: x - rx - u * 0.5, y, w: rx * 2 + u, h: rx * 2.4 + u * 0.5 };
    }
    castShadow(s, x, y, rx * 2, u * 1.2, fx, 0.35);
    const ry = rx * 0.38, k = L.v === 'snare' ? 3 : 5;
    for (let i = 0; i < k; i++) {
      const cy = y - ry - w / 2 - i * w * 0.55, cx = x + (hash(i + 3) - 0.5) * u * 0.4;
      if (L.v === 'chain') { for (let j = 0; j < 12; j++) { const an = j / 12 * Math.PI * 2; fill(s, oval(cx + Math.cos(an) * rx, cy + Math.sin(an) * ry, u * 0.35, u * 0.22, an), { col: vary(L.col, j + i * 3, 10), mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.88 }); } }
      else ring(s, cx, cy, rx * (1 - 0.05 * i), ry * (1 - 0.05 * i), w, vary(L.col, i, 10), 0.85 + 0.01 * i);
    }
    return box(x, y, rx * 2 + w * 2, ry * 2 + w * k * 0.6 + u * 0.5);
  },
  box(s, { L, x, y, u, n, fx }) {
    const v = L.v, col = rgb(L.col), k = Math.min(3, n);
    castShadow(s, x, y, u * 2, u * 1, fx, 0.3);
    const brick = (x0: number, y0: number, w: number, h: number, c: string, mat?: 'wood' | 'grime' | 'iron' | 'cloth'): void => { fill(s, rect(x0, y0, w, h, u * 0.08), { col: c, mat, sx: u * 3, sy: u * 3, lift: 0.86 }); groove(s, [x0, y0 + h, x0 + w, y0 + h], th(u, 0.1), 0.3, 0.3); };
    switch (v) {
      case 'matches': brick(x - u * 0.8, y - u * 0.55, u * 1.6, u * 0.55, col, 'grime'); s.c.fillStyle = 'rgba(60,30,20,0.8)'; s.c.fillRect(x - u * 0.8, y - u * 0.55, u * 1.6, u * 0.12); break;
      case 'matchbox': brick(x - u * 0.6, y - u * 0.5, u * 1.2, u * 0.5, col, 'iron'); s.c.fillStyle = 'rgba(150,20,20,0.6)'; s.c.fillRect(x - u * 0.5, y - u * 0.5, u * 1, th(u, 0.1)); break;
      case 'kit': brick(x - u * 1, y - u * 0.8, u * 2, u * 0.8, col, 'iron'); break;
      case 'spool': fill(s, rect(x - u * 0.35, y - u * 1.1, u * 0.7, u * 1.1), { col, lift: 0.86 }); for (const yy of [y - u * 1.15, y - u * 0.1]) fill(s, rect(x - u * 0.55, yy, u * 1.1, u * 0.18), { col: 'rgb(140,110,70)', lift: 0.9 }); break;
      case 'cartridges': brick(x - u * 0.8, y - u * 0.9, u * 1.6, u * 0.9, 'rgb(130,110,80)', 'grime'); for (let i = 0; i < 4; i++) fill(s, rect(x - u * 0.6 + i * u * 0.32, y - u * 1.25, u * 0.2, u * 0.4, u * 0.08), { col, lift: 0.9 }); break;
      case 'pack': case 'packet': for (let i = 0; i < k; i++) { const bx = x + (i - (k - 1) / 2) * u * 1.6; brick(bx - u * 0.65, y - u * 1.6, u * 1.3, u * 1.6, col, 'grime'); if (v === 'pack') { s.c.fillStyle = 'rgba(150,30,30,0.7)'; s.c.fillRect(bx - u * 0.65, y - u * 1.2, u * 1.3, u * 0.3); } else groove(s, [bx - u * 0.65, y - u * 1.3, bx + u * 0.65, y - u * 1.3], th(u, 0.12), 0.4, 0.3); } break;
      case 'soap': fill(s, rect(x - u * 0.8, y - u * 0.6, u * 1.6, u * 0.6, u * 0.25), { col, lift: 0.86 }); obj.dome(s, x, y - u * 0.3, u * 0.8, u * 0.3, 0.7); break;
      case 'cassette': fill(s, rect(x - u * 0.9, y - u * 1.1, u * 1.8, u * 1.1, u * 0.1), { col, lift: 0.86 }); for (const dx of [-u * 0.4, u * 0.4]) fill(s, oval(x + dx, y - u * 0.6, u * 0.2, u * 0.2), { col: 'rgb(150,140,120)', lift: 0.8 }); break;
      case 'bar': brick(x - u * 1, y - u * 0.35, u * 2, u * 0.35, col, 'iron'); break;
      case 'roll': fill(s, rect(x - u * 0.8 * L.size, y - u * 1 * Math.min(L.size, 1.2), u * 1.6 * L.size, u * 1 * Math.min(L.size, 1.2), u * 0.45), { col, mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 }); roundH(s, x - u * 0.8 * L.size, y - u * Math.min(L.size, 1.2), u * 1.6 * L.size, u * Math.min(L.size, 1.2)); break;
      case 'strip': brick(x - u * 0.7, y - u * 0.4, u * 1.4, u * 0.4, col, 'grime'); break;
      default: brick(x - u * 1, y - u * 1.1, u * 2, u * 1.1, col, 'wood');
    }
    return box(x, y, u * 2.4, u * 1.8);
  },
  bits(s, { L, x, y, u, n, fx }) {
    const v = L.v, col = rgb(L.col), yy = y - u * 0.4;
    castShadow(s, x, y, u * 2, u * 0.7, fx, 0.25);
    switch (v) {
      case 'clock': fill(s, rect(x - u * 0.9, y - u * 1.6, u * 1.8, u * 1.6, u * 0.1), { col, mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.86 }); for (let i = 0; i < 3; i++) ring(s, x - u * 0.4 + i * u * 0.45, y - u * (0.6 + 0.4 * (i % 2)), u * 0.3, u * 0.3, th(u, 0.14), 'rgb(190,160,80)', 0.9); break;
      case 'padlock': fill(s, rect(x - u * 0.55, y - u * 1, u * 1.1, u * 1, u * 0.15), { col, mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.88 }); ring(s, x, y - u * 1, u * 0.4, u * 0.55, u * 0.2, 'rgb(90,88,84)', 0.88, Math.PI, Math.PI * 2); break;
      case 'ring': ring(s, x, yy, u * 0.35, u * 0.2, th(u, 0.16), col, 0.9); break;
      case 'coins': for (let i = 0; i < Math.min(6, n + 1); i++) fill(s, oval(x - u * 0.8 + hash(i) * u * 1.6, yy + (hash(i + 2) - 0.5) * u * 0.3, u * 0.32, u * 0.14), { col: vary(L.col, i, 14), mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.88 }); break;
      case 'eye': fill(s, oval(x, yy, u * 0.38, u * 0.38), { col, lift: 0.9 }); fill(s, oval(x - u * 0.2, yy, u * 0.16, u * 0.2), { col: 'rgb(110,70,40)', lift: 0.92 }); fill(s, oval(x - u * 0.24, yy, u * 0.07, u * 0.09), { col: 'rgb(10,8,6)', lift: 0.93 }); break;
      case 'nailring': for (let i = 0; i < 9; i++) { const an = i / 9 * Math.PI * 2; obj.rod(s, [x + Math.cos(an) * u * 0.6, yy + Math.sin(an) * u * 0.3, x + Math.cos(an + 0.6) * u * 0.6, yy + Math.sin(an + 0.6) * u * 0.3], th(u, 0.2), i === 0 ? 'rgb(180,180,184)' : vary(L.col, i, 12), 0.88); } break;
      case 'key': { const k = Math.min(3, n); for (let i = 0; i < k; i++) { const kx = x - u * 0.6 + i * u * 0.5, ky = yy - i * u * 0.12; ring(s, kx - u * 0.5, ky, u * 0.32, u * 0.28, th(u, 0.18), col, 0.9); obj.rod(s, [kx - u * 0.2, ky, kx + u * 0.8, ky], th(u, 0.2), col, 0.9); fill(s, rect(kx + u * 0.55, ky, u * 0.22, u * 0.35), { col, lift: 0.9 }); } break; }
      case 'shard': fill(s, poly(x - u * 0.7, y - u * 0.1, x - u * 0.1, y - u * 1.1, x + u * 0.7, y - u * 0.3, x + u * 0.2, y), { col, lift: 0.9 }); glint(s, x - u * 0.2, y - u * 1, u * 0.9, u, 0.4); break;
      case 'lens': fill(s, oval(x, yy, u * 0.45, u * 0.2), { col, lift: 0.9 }); glint(s, x - u * 0.2, yy - u * 0.2, u * 0.4, u, 0.4); break;
      case 'glass': for (let i = 0; i < 5; i++) fill(s, poly(x - u + hash(i) * u * 1.6, y - u * 0.1, x - u * 0.7 + hash(i + 1) * u * 1.6, y - u * 0.6, x - u * 0.4 + hash(i + 2) * u * 1.4, y - u * 0.05), { col: vary(L.col, i, 10), lift: 0.88 }); break;
      default: for (let i = 0; i < Math.min(9, 3 + n); i++) { const px = x - u + hash(i * 1.3) * u * 2 * L.size, py = y - u * 0.2 - hash(i + 4) * u * 0.6, r = u * (0.2 + 0.25 * hash(i + 5)) * L.size; fill(s, poly(px - r, py + r * 0.4, px - r * 0.3, py - r * 0.7, px + r, py - r * 0.2, px + r * 0.5, py + r * 0.6), { col: vary(L.col, i + 9, 16), mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.86 + 0.02 * hash(i) }); }
    }
    return box(x, y, u * 2.6 * L.size, u * 1.6);
  },
  papers(s, { L, x, y, u, n, fx }) {
    const z = L.size, k = Math.min(5, n + (L.v === 'photo' ? 0 : 1)), w = u * 3 * z;
    castShadow(s, x, y, w, u * 0.5, fx, 0.2);
    for (let i = 0; i < k; i++) {
      const off = (hash(i + 17) - 0.5) * u * 0.8, yy = y - u * 0.12 * (i + 1), sk = u * 0.5;
      fill(s, poly(x - w / 2 + off, yy, x + w / 2 + off, yy, x + w / 2 + off + sk, yy - u * 0.45, x - w / 2 + off + sk, yy - u * 0.45), { col: i === k - 1 ? rgb(L.col) : vary([168, 160, 136], i, 10), mat: 'grime', sx: u * 4, sy: u * 4, lift: 0.82 + 0.01 * i, grain: 0.5 });
    }
    const ty = y - u * 0.12 * k - u * 0.22, tx = x + u * 0.25;
    if (L.v === 'map') { s.c.strokeStyle = 'rgba(60,40,30,0.5)'; s.c.lineWidth = th(u, 0.08); s.c.beginPath(); s.c.moveTo(tx - w * 0.4, ty); s.c.quadraticCurveTo(tx, ty - u * 0.2, tx + w * 0.4, ty + u * 0.05); s.c.stroke(); for (let i = 0; i < 9; i++) { const an = i / 9 * Math.PI * 2; s.c.fillStyle = 'rgba(60,30,20,0.6)'; s.c.fillRect(tx + Math.cos(an) * u * 0.5, ty + Math.sin(an) * u * 0.12, th(u, 0.1), th(u, 0.1)); } }
    else if (L.v === 'photo') { s.c.fillStyle = 'rgba(200,196,186,0.8)'; s.c.fillRect(tx - w * 0.45, ty - u * 0.12, w * 0.9, u * 0.3); s.c.fillStyle = rgb(L.col); s.c.fillRect(tx - w * 0.38, ty - u * 0.08, w * 0.76, u * 0.22); }
    else if (L.v === 'envelope') { s.c.fillStyle = 'rgba(140,30,24,0.9)'; s.c.beginPath(); s.c.ellipse(tx, ty, u * 0.22, u * 0.1, 0, 0, 7); s.c.fill(); }
    else if (L.v === 'drawing') { for (const [c, dx] of [['rgba(170,40,30,0.7)', -0.3], ['rgba(40,60,140,0.6)', 0], ['rgba(30,30,30,0.7)', 0.3]] as [string, number][]) { s.c.fillStyle = c; s.c.fillRect(tx + dx * w, ty - u * 0.1, w * 0.18, u * 0.2); } }
    else if (L.v !== 'twist') { s.c.strokeStyle = 'rgba(40,36,30,0.35)'; s.c.lineWidth = th(u, 0.06); for (let j = 0; j < 3; j++) { s.c.beginPath(); s.c.moveTo(tx - w * 0.4, ty - u * 0.12 + j * u * 0.1); s.c.lineTo(tx + w * (0.1 + 0.3 * hash(j)), ty - u * 0.12 + j * u * 0.1); s.c.stroke(); } }
    return box(x + u * 0.3, y, w + u * 1.4, u * 1.1);
  },
  book(s, { L, x, y, u, n, fx, how }) {
    const z = L.size, k = Math.min(4, n);
    if (how === 'lean') {
      // stood on end along a shelf, spines out
      const kk = Math.min(6, n);
      for (let i = 0; i < kk; i++) { const h = u * (3.2 + 0.5 * hash(i + z)) * z, w = u * 0.75 * z, bx = x - (kk * w) / 2 + i * w; fill(s, rect(bx, y - h, w - u * 0.06, h, u * 0.08), { col: vary(L.col, i + 3, 14), mat: 'cloth', sx: u * 3, sy: u * 3, lift: 0.86 }); s.c.fillStyle = 'rgba(190,170,110,0.35)'; s.c.fillRect(bx + w * 0.15, y - h * 0.78, w * 0.6, u * 0.2); roundV(s, bx, y - h, w, h, 0.5); }
      return box(x, y, kk * u * 0.75 * z + u * 0.4, u * 3.8 * z);
    }
    castShadow(s, x, y, u * 3.6 * z, u * k, fx, 0.3);
    for (let i = 0; i < k; i++) {
      const w = u * 3.4 * z, h = u * 0.85 * z, off = (hash(i + 23) - 0.5) * u * 0.5, yy = y - h * (i + 1), c = L.col;
      fill(s, rect(x - w / 2 + off, yy, w, h, u * 0.12), { col: vary(c, i, 12), mat: 'cloth', sx: u * 5, sy: u * 5, lift: 0.82 + 0.01 * i });
      fill(s, rect(x - w / 2 + off + u * 0.2, yy + u * 0.18, w - u * 0.25, h - u * 0.36), { col: 'rgb(168,158,130)', lift: 0.78 });
      fill(s, rect(x - w / 2 + off, yy, u * 0.45, h), { col: vary([c[0] * 0.8, c[1] * 0.8, c[2] * 0.8], i, 8), lift: 0.84 });
    }
    return box(x, y, u * 3.8 * z, u * 0.85 * z * k + u * 0.2);
  },
  lump(s, { L, x, y, u, n, fx }) {
    const v = L.v, col = L.col;
    castShadow(s, x, y, u * 2.4, u * 1, fx, 0.4);
    if (v === 'brick') { const k = Math.min(4, n); for (let i = 0; i < k; i++) { const bx = x - u * 1.2 + (i % 2) * u * 0.3, by = y - u * 0.7 * (i + 1); fill(s, rect(bx, by, u * 2.4, u * 0.68, u * 0.06), { col: vary(col, i, 12), mat: 'stone', sx: u * 4, sy: u * 4, lift: 0.86 + 0.01 * i }); } return box(x, y, u * 2.8, u * 0.7 * k); }
    if (v === 'bone') { for (let i = 0; i < Math.min(4, n + 1); i++) { const yy = y - u * 0.3 - i * u * 0.3; obj.rod(s, [x - u * 1.1, yy, x + u * 1.1, yy - u * 0.1], u * 0.3, vary(col, i, 10), 0.86); fill(s, oval(x - u * 1.15, yy, u * 0.28, u * 0.24), { col: rgb(col), lift: 0.88 }); fill(s, oval(x + u * 1.15, yy - u * 0.1, u * 0.28, u * 0.24), { col: rgb(col), lift: 0.88 }); } return box(x, y, u * 2.8, u * 1.4); }
    if (v === 'tine') { fill(s, (g) => { g.moveTo(x - u * 1.2, y - u * 0.1); g.quadraticCurveTo(x, y - u * 0.9, x + u * 1.3, y - u * 1.1); g.quadraticCurveTo(x + u * 0.2, y - u * 0.3, x - u * 1.1, y + u * 0.15); g.closePath(); }, { col: rgb(col), lift: 0.9 }); return box(x, y, u * 2.8, u * 1.3); }
    if (v === 'wax') { const k = Math.min(3, n); for (let i = 0; i < k; i++) { fill(s, oval(x + (i - (k - 1) / 2) * u * 1.5, y - u * 0.35, u * 0.75, u * 0.35), { col: vary(col, i, 8), lift: 0.86 }); } return box(x, y, u * 1.5 * k + u, u * 0.8); }
    if (v === 'resin') { for (let i = 0; i < Math.min(7, n + 3); i++) { const px = x - u * 0.6 + hash(i) * u * 1.2, py = y - u * 0.25 - hash(i + 1) * u * 0.3; fill(s, oval(px, py, u * 0.22, u * 0.2), { col: vary(col, i, 16), lift: 0.88 }); s.c.fillStyle = 'rgba(255,220,140,0.3)'; s.c.fillRect(px - u * 0.08, py - u * 0.1, th(u, 0.08), th(u, 0.08)); } return box(x, y, u * 1.8, u * 0.8); }
    if (v === 'clay') { fill(s, (g) => { g.moveTo(x - u * 1.2, y); g.quadraticCurveTo(x - u * 1.3, y - u * 1.1, x - u * 0.2, y - u * 1.2); g.quadraticCurveTo(x + u * 1.3, y - u * 1.2, x + u * 1.2, y); g.closePath(); }, { col: rgb(col), mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.86 }); obj.dome(s, x, y - u * 0.5, u * 1.2, u * 0.7, 0.6); glint(s, x - u * 0.6, y - u * 1.1, u * 0.8, u, 0.25); return box(x, y, u * 2.6, u * 1.3); }
    // stones and flints: cobbles, each its own shape
    const k = Math.min(5, n);
    for (let i = 0; i < k; i++) {
      const px = x + (i - (k - 1) / 2) * u * 1.1, py = y - u * 0.5 - (i % 2) * u * 0.25, r = u * (v === 'flint' ? 0.45 : 0.6);
      if (v === 'flint') fill(s, poly(px - r, py + r * 0.5, px - r * 0.2, py - r * 0.8, px + r, py - r * 0.1, px + r * 0.3, py + r * 0.6), { col: vary(col, i, 10), mat: 'stone', sx: u * 2, sy: u * 2, lift: 0.88 });
      else { fill(s, oval(px, py, r * 1.15, r * 0.8, (hash(i) - 0.5) * 0.6), { col: vary(col, i, 14), mat: 'stone', sx: u * 3, sy: u * 3, lift: 0.88 }); obj.dome(s, px, py, r * 1.15, r * 0.8, 0.5); }
    }
    return box(x, y, u * 1.1 * k + u, u * 1.4);
  },
  trap(s, { L, x, y, u, fx }) {
    castShadow(s, x, y, u * 4.4, u * 2.2, fx, 0.4);
    fill(s, (g) => { g.moveTo(x - u * 2.3, y - u * 1.1); g.lineTo(x + u * 2.2, y - u * 2.2); g.lineTo(x + u * 2.2, y); g.closePath(); }, { col: rgb(L.col), mat: 'cloth', sx: u * 1.5, sy: u * 1.5, lift: 0.86 });
    for (let i = 1; i < 7; i++) { const t = i / 7, xx = x - u * 2.3 + t * u * 4.5; groove(s, [xx, y - u * 1.1 - t * u * 1.1, xx, y - u * 1.1 + t * u * 1.1], th(u, 0.14), 0.4, 0.4); }
    fill(s, oval(x + u * 2.2, y - u * 1.1, u * 0.4, u * 1.1), { col: rgb(L.col, 0.6), lift: 0.8 });
    return box(x, y, u * 5, u * 2.4);
  },
  sled(s, { L, x, y, u, fx, dir }) {
    const len = u * 9.5, a = dir * 0.2, wood = rgb(L.col);
    castShadow(s, x + dir * u * 1.5, y, u * 3, len, fx, 0.5);
    turned(s, x, y, a, () => {
      for (const sx of [-u * 1.6, u * 1.6]) { obj.rod(s, [sx, 0, sx, -len + u * 1.5], u * 0.5, 'rgb(150,130,100)', 0.88); ring(s, sx + u * 0.9, -len + u * 1.5, u * 0.9, u * 1.4, u * 0.5, 'rgb(150,130,100)', 0.88, Math.PI, Math.PI * 1.6); }
      for (let i = 0; i < 5; i++) fill(s, rect(-u * 2, -u * (1.5 + i * 1.6), u * 4, u * 1.1), { col: wood, mat: 'wood', sx: u * 8, sy: u * 3, lift: 0.9 });
    });
    return { x: x - u * 3, y: y - len, w: u * 6 + Math.abs(Math.sin(a)) * len, h: len };
  },
  bell(s, { L, x, y, u, fx }) {
    const w = u * 2.4, h = u * 2.2;
    castShadow(s, x, y, w, h, fx, 0.45);
    fill(s, (g) => { g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.35, y - h * 0.3, x - w * 0.3, y - h * 0.8); g.quadraticCurveTo(x, y - h * 1.05, x + w * 0.3, y - h * 0.8); g.quadraticCurveTo(x + w * 0.35, y - h * 0.3, x + w / 2, y); g.closePath(); }, { col: rgb(L.col), mat: 'iron', sx: u * 3, sy: u * 3, lift: 0.88 });
    roundV(s, x - w / 2, y - h, w, h, 0.8);
    fill(s, rect(x - u * 0.3, y - h - u * 1.3, u * 0.6, u * 1.4, u * 0.25), { col: 'rgb(60,44,30)', mat: 'wood', sx: u * 2, sy: u * 4, lift: 0.9 });
    return box(x, y, w + u * 0.4, h + u * 1.4);
  },
  radio(s, { id, x, y, u, fx }) {
    const d = obj.standing(s, x, y, u, 'windup_radio', fx);
    if (id === 'windup_radio_seized') tint(s, rect(d.x, d.y, d.w, d.h), 'rgba(140,90,60,0.5)');
    return d;
  },
  camera(s, { L, x, y, u, fx }) {
    castShadow(s, x, y, u * 3, u * 1.8, fx, 0.35);
    fill(s, rect(x - u * 1.5, y - u * 1.6, u * 3, u * 1.6, u * 0.25), { col: rgb(L.col), mat: 'cloth', sx: u * 2, sy: u * 2, lift: 0.86 });
    fill(s, rect(x - u * 1.5, y - u * 1.9, u * 3, u * 0.4, u * 0.1), { col: 'rgb(160,160,160)', mat: 'iron', sx: u * 2, sy: u * 2, lift: 0.9 });
    fill(s, oval(x, y - u * 0.8, u * 0.65, u * 0.65), { col: 'rgb(20,20,22)', lift: 0.94 });
    fill(s, oval(x, y - u * 0.8, u * 0.4, u * 0.4), { col: 'rgb(60,70,80)', lift: 0.96 });
    return box(x, y, u * 3.2, u * 2);
  },
  emberpot(s, a) {
    const d = PAINT.pot(s, { ...a, L: { ...a.L, v: 'clay' } });
    // a red seam of coals where the lid sits
    s.c.fillStyle = 'rgba(190,60,20,0.85)'; s.c.fillRect(a.x - a.u * 0.9, a.y - a.u * 2.3 - a.u * 0.05, a.u * 1.8, a.u * 0.12);
    return { ...d, glow: [a.x, a.y - a.u * 2.3] };
  },
  lantern(s, { x, y, u, fx }) {
    const d = obj.lamp(s, x, y, u, 'carbide_lamp', 0, fx);
    s.c.fillStyle = 'rgba(60,90,100,0.45)'; s.c.fillRect(x - u * 0.9, y - u * 2.6, u * 1.8, u * 1.2);
    for (let i = 0; i < 3; i++) { s.c.fillStyle = 'rgba(170,190,200,0.4)'; s.c.beginPath(); s.c.ellipse(x - u * 0.8 + i * u * 0.7, y + u * 0.2, u * 0.25, u * 0.08, 0, 0, 7); s.c.fill(); }
    return d;
  },
  horn(s, { L, x, y, u, fx }) {
    castShadow(s, x, y, u * 3.4, u * 1.2, fx, 0.35);
    fill(s, (g) => { g.moveTo(x - u * 1.8, y - u * 0.3); g.quadraticCurveTo(x - u * 0.2, y - u * 1.6, x + u * 1.6, y - u * 1.3); g.lineTo(x + u * 1.7, y - u * 0.4); g.quadraticCurveTo(x, y - u * 0.5, x - u * 1.7, y + u * 0.1); g.closePath(); }, { col: rgb(L.col), mat: 'grime', sx: u * 3, sy: u * 3, lift: 0.88 });
    fill(s, oval(x + u * 1.65, y - u * 0.85, u * 0.3, u * 0.48), { col: 'rgb(120,96,64)', lift: 0.9 });
    return box(x, y, u * 3.8, u * 1.7);
  },
  antler(s, { L, x, y, u, fx }) {
    castShadow(s, x, y, u * 5, u * 1.5, fx, 0.35);
    const col = rgb(L.col);
    obj.rod(s, [x - u * 2.6, y - u * 0.4, x - u * 0.5, y - u * 0.8, x + u * 1.6, y - u * 0.6, x + u * 2.6, y - u * 1.6], u * 0.5, col, 0.86);
    for (const [bx, by, ex, ey] of [[-1.4, -0.6, -1.8, -1.9], [0.2, -0.75, 0.3, -2], [1.4, -0.65, 2.3, -0.4]]) obj.rod(s, [x + bx * u, y + by * u, x + ex * u, y + ey * u], u * 0.32, col, 0.86);
    return box(x, y, u * 5.8, u * 2.4);
  },
  candles(s, { L, x, y, u, n, fx }) {
    const k = Math.min(6, n * 2);
    castShadow(s, x, y, u * 0.9 * k, u, fx, 0.25);
    for (let i = 0; i < k; i++) {
      const cx = x + (i - (k - 1) / 2) * u * 0.85, h = u * (0.7 + 0.6 * hash(i + 2));
      if (i % 3 === 2) { fill(s, rect(cx - h / 2, y - u * 0.45, h, u * 0.42, u * 0.15), { col: vary(L.col, i, 10), lift: 0.84 }); continue; }
      fill(s, rect(cx - u * 0.28, y - h, u * 0.56, h, u * 0.1), { col: vary(L.col, i, 10), lift: 0.86 });
      groove(s, [cx, y - h, cx, y - h - u * 0.3], th(u, 0.12), 0.8, 0.2);
    }
    return box(x, y, u * 0.85 * k + u * 0.3, u * 1.6);
  },
  show(s, { id, x, y, u, fx }) { return obj.standing(s, x, y, u, id, fx); },
  frame(s, { id, x, y, u }) {
    const d = obj.framed(s, x, y - u * 2.8, u, id, false);
    return d;
  },
};
