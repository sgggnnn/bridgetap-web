import * as THREE from 'three';
import blocks from './node_modules/minecraft-data/minecraft-data/data/pc/1.8/blocks.json';
import collision from './node_modules/minecraft-data/minecraft-data/data/pc/1.8/blockCollisionShapes.json';

import atlas from './andesine-tiles.json';
const names = new Map(blocks.map(block => [block.id, block.name]));
const full = [[0, 0, 0, 1, 1, 1]];
const dyes = [0xe8e5da, 0xd98024, 0xb64cc5, 0x669bd4, 0xe9ce3d, 0x7ab82e, 0xe08ba8, 0x45494b,
  0x96948e, 0x419898, 0x7c44b8, 0x39499b, 0x785337, 0x51682d, 0xa43d35, 0x2a292c];
const materials = {
  stone: 0x858585, grass: 0x759c45, dirt: 0x8b6348, cobblestone: 0x777777,
  planks: 0xb69058, sand: 0xe1d2a3, sandstone: 0xd9c589, red_sandstone: 0xb96c39,
  log: 0x795b3b, log2: 0x795b3b, leaves: 0x557c3a, leaves2: 0x557c3a,
  brick_block: 0xa76859, quartz_block: 0xe3ded3, obsidian: 0x373044, bedrock: 0x535353,
  water: 0x436fc0, flowing_water: 0x436fc0, ice: 0x9abbee, glass: 0xb5d5d8
};
const variants = {
  stone: [0x858585, 0xa47865, 0xa87863, 0xb7b6b5, 0xbab9b8, 0x858381, 0x888684],
  planks: [0xb69058, 0x7b5636, 0xcebd84, 0xa87652, 0xa3613b, 0x55402b],
  sand: [0xe1d2a3, 0xbd763f]
};

export function blockStyle(id, meta) {
  const name = names.get(id) ?? '';
  if (!id) return {boxes: [], tint: 0};
  const shape = collision.blocks[name];
  const index = Array.isArray(shape) ? shape[meta] : shape;
  // Pressure plates have no collision box. Their visible model is inset and only one pixel high.
  const plate = name.endsWith('_pressure_plate') ? [[1/16, 0, 1/16, 15/16, meta ? .5/16 : 1/16, 15/16]] : null;
  const family = name.replace(/^(double_)?stone_slab.*$|^sandstone_stairs$/, 'sandstone')
    .replace(/^(wooden_slab|double_wooden_slab|oak_stairs)$/, 'planks');
  const dyed = ['wool', 'stained_hardened_clay', 'stained_glass', 'stained_glass_pane', 'carpet'].includes(name);
  return {
    boxes: plate ?? (collision.shapes[index]?.length ? collision.shapes[index] : full),
    faces: blockFaces(name, meta),
    tint: dyed ? dyes[meta] : variants[family]?.[meta] ?? materials[family] ?? 0x969b99
  };
}

const dyeNames = ['white','orange','magenta','light_blue','yellow','lime','pink','gray',
  'silver','cyan','purple','blue','brown','green','red','black'];
const wood = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'big_oak'];
const stone = ['stone', 'stone_granite', 'stone_granite_smooth', 'stone_diorite',
  'stone_diorite_smooth', 'stone_andesite', 'stone_andesite_smooth'];
const aliases = {brick_block:'brick', mossy_cobblestone:'cobblestone_mossy',
  stonebrick:'stonebrick', packed_ice:'ice_packed', lit_redstone_ore:'redstone_ore',
  light_weighted_pressure_plate:'gold_block', heavy_weighted_pressure_plate:'iron_block',
  stone_pressure_plate:'stone', wooden_pressure_plate:'planks_oak',
  flowing_water:'water_flow', water:'water_still', flowing_lava:'lava_flow', lava:'lava_still'};

function blockFaces(name, data) {
  const tile = key => atlas.tiles[key] ?? 0;
  const sides = (side, top = side, bottom = top) => [side, side, top, bottom, side, side].map(tile);
  const dye = dyeNames[data];
  const plank = variant => 'planks_' + wood[variant];
  if (name === 'grass') return sides('grass_side', 'grass_block_top', 'dirt');
  if (name === 'stone') return sides(stone[data] ?? 'stone');
  if (name === 'wool' || name === 'carpet') return sides('wool_colored_' + dye);
  if (name === 'stained_hardened_clay') return sides('hardened_clay_stained_' + dye);
  if (name === 'stained_glass' || name === 'stained_glass_pane') return sides('glass_' + dye);
  if (name === 'glass_pane') return sides('glass');
  if (name === 'planks') return sides(plank(data));
  if (name === 'wooden_slab' || name === 'double_wooden_slab') return sides(plank(data & 7));
  if (name === 'sand' && data === 1) return sides('red_sand');
  if (name === 'sandstone' || name === 'red_sandstone' || name === 'sandstone_stairs' || name === 'red_sandstone_stairs') {
    const base = name.replace('_stairs', '');
    return sides(data === 1 && !name.endsWith('_stairs') ? base + '_carved' :
      data === 2 && !name.endsWith('_stairs') ? base + '_smooth' : base + '_normal', base + '_top', base + '_bottom');
  }
  if (name === 'stone_slab' || name === 'double_stone_slab') {
    if ((data & 7) === 1) return sides('sandstone_normal', 'sandstone_top', 'sandstone_bottom');
    if ((data & 7) === 0) return sides('stone_slab_side', 'stone_slab_top');
    return sides([null, null, plank(0), 'cobblestone', 'brick', 'stonebrick', 'nether_brick', 'quartz_block_side'][data & 7]);
  }
  if (name === 'log' || name === 'log2') {
    const variant = wood[(data & 3) + (name === 'log2' ? 4 : 0)] ?? wood[0];
    const bark = tile('log_' + variant), cap = tile('log_' + variant + '_top');
    if ((data & 12) === 4) return [cap, cap, bark, bark, bark, bark];
    if ((data & 12) === 8) return [bark, bark, bark, bark, cap, cap];
    return (data & 12) === 12 ? Array(6).fill(bark) : [bark, bark, cap, cap, bark, bark];
  }
  if (name === 'leaves' || name === 'leaves2') {
    return sides('leaves_' + wood[(data & 3) + (name === 'leaves2' ? 4 : 0)]);
  }
  if (name.endsWith('_stairs')) {
    const base = name.slice(0, -7);
    if (wood.includes(base) || base === 'dark_oak') return sides('planks_' + (base === 'dark_oak' ? 'big_oak' : base));
    return sides({stone:'cobblestone', stone_brick:'stonebrick', quartz:'quartz_block_side'}[base] ?? base);
  }
  return sides(aliases[name] ?? name);
}

export function voxelTexture() {
  const texture = new THREE.TextureLoader().load('/andesine/blocks.png');
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

export function texturedBox(faces) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const tile = faces[Math.floor(i / 4)];
    const col = tile % atlas.columns, row = Math.floor(tile / atlas.columns);
    uv.setXY(i, (col + (.01 + uv.getX(i) * .98)) / atlas.columns,
      1 - (row + (.99 - uv.getY(i) * .98)) / atlas.rows);
  }
  return geometry;
}
