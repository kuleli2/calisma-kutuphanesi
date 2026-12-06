/**
 * Block registry. Pure data: ids, Turkish names, render/physics flags and which
 * texture tile each face uses. Textures themselves are generated in render/textures.ts.
 */
export enum B {
  Air = 0, Grass, Dirt, Stone, Sand, Log, Leaves, Planks, Glass, Brick, Snow, Ice, Water,
  Cobble, Gold,
  WoolRed, WoolOrange, WoolYellow, WoolGreen, WoolBlue, WoolPurple, WoolPink, WoolWhite,
  FlowerRed, FlowerYellow, TallGrass, Cactus,
  Balloon, Mushroom, PortalPurple, PortalOrange, PortalBlue, PortalGreen,
  GlowStone, Bedrock, SnowGrass,
}

export type RenderKind = 'none' | 'cube' | 'cross';
export type Pass = 'opaque' | 'cutout' | 'transparent';

export interface BlockDef {
  id: number;
  key: string;
  name: string;
  /** Texture tile names per face: [top, bottom, side]. */
  tiles: [string, string, string];
  render: RenderKind;
  pass: Pass;
  solid: boolean;
  liquid?: boolean;
  /** Faces against an identical neighbour are hidden (glass, water, leaves). */
  cullSame?: boolean;
  emissive?: boolean;
  /** Hidden from the block panel. */
  hidden?: boolean;
  unbreakable?: boolean;
  /** Representative colour (minimap, particles, icons fallback). */
  color: string;
  portal?: string;
}

const defs: BlockDef[] = [];
function def(id: number, key: string, name: string, tiles: string | [string, string, string], color: string, extra: Partial<BlockDef> = {}) {
  const t: [string, string, string] = typeof tiles === 'string' ? [tiles, tiles, tiles] : tiles;
  defs[id] = { id, key, name, tiles: t, render: 'cube', pass: 'opaque', solid: true, color, ...extra };
}

def(B.Air, 'air', 'Hava', 'stone', '#000000', { render: 'none', solid: false, hidden: true });
def(B.Grass, 'grass', 'Çimen', ['grass_top', 'dirt', 'grass_side'], '#6cc24a');
def(B.Dirt, 'dirt', 'Toprak', 'dirt', '#8b5a35');
def(B.Stone, 'stone', 'Taş', 'stone', '#8e8e96');
def(B.Sand, 'sand', 'Kum', 'sand', '#f2d68a');
def(B.Log, 'log', 'Odun', ['log_top', 'log_top', 'log_side'], '#8a5a2b');
def(B.Leaves, 'leaves', 'Yaprak', 'leaves', '#3f9e3a', { pass: 'cutout', cullSame: true });
def(B.Planks, 'planks', 'Tahta', 'planks', '#c98d4c');
def(B.Glass, 'glass', 'Cam', 'glass', '#cfeefc', { pass: 'transparent', cullSame: true });
def(B.Brick, 'brick', 'Tuğla', 'brick', '#c0503c');
def(B.Snow, 'snow', 'Kar', 'snow', '#f7fbff');
def(B.Ice, 'ice', 'Buz', 'ice', '#a9dcff', { pass: 'transparent', cullSame: true });
def(B.Water, 'water', 'Su', 'water', '#3a8ee6', { pass: 'transparent', solid: false, liquid: true, cullSame: true });
def(B.Cobble, 'cobble', 'Kaya Taşı', 'cobble', '#7a7a80');
def(B.Gold, 'gold', 'Altın', 'gold', '#ffcf3a');
const wools: [number, string, string, string][] = [
  [B.WoolRed, 'wool_red', 'Kırmızı Yün', '#e8434a'],
  [B.WoolOrange, 'wool_orange', 'Turuncu Yün', '#f28b30'],
  [B.WoolYellow, 'wool_yellow', 'Sarı Yün', '#f7d44a'],
  [B.WoolGreen, 'wool_green', 'Yeşil Yün', '#5cc25a'],
  [B.WoolBlue, 'wool_blue', 'Mavi Yün', '#3f7fe0'],
  [B.WoolPurple, 'wool_purple', 'Mor Yün', '#9257d6'],
  [B.WoolPink, 'wool_pink', 'Pembe Yün', '#f27cb4'],
  [B.WoolWhite, 'wool_white', 'Beyaz Yün', '#f3f0ea'],
];
for (const [id, key, name, color] of wools) def(id, key, name, key, color);
def(B.FlowerRed, 'flower_red', 'Gelincik', 'flower_red', '#ff4040', { render: 'cross', pass: 'cutout', solid: false });
def(B.FlowerYellow, 'flower_yellow', 'Papatya', 'flower_yellow', '#ffe14d', { render: 'cross', pass: 'cutout', solid: false });
def(B.TallGrass, 'tall_grass', 'Ot', 'tall_grass', '#69b84a', { render: 'cross', pass: 'cutout', solid: false });
def(B.Cactus, 'cactus', 'Kaktüs', ['cactus_top', 'cactus_top', 'cactus_side'], '#3f9a4a');
def(B.Balloon, 'balloon', 'Balon', ['balloon_top', 'balloon_top', 'balloon_side'], '#ff6fa8');
def(B.Mushroom, 'mushroom', 'Zıp Zıp Mantar', ['mushroom_top', 'mushroom_bottom', 'mushroom_side'], '#ff4f6d');
const portals: [number, string, string, string, string][] = [
  [B.PortalPurple, 'portal_purple', 'Mor Kapı', '#a45bff', 'purple'],
  [B.PortalOrange, 'portal_orange', 'Turuncu Kapı', '#ff9a2e', 'orange'],
  [B.PortalBlue, 'portal_blue', 'Mavi Kapı', '#3db2ff', 'blue'],
  [B.PortalGreen, 'portal_green', 'Yeşil Kapı', '#4fe07a', 'green'],
];
for (const [id, key, name, color, portal] of portals) def(id, key, name, key, color, { emissive: true, portal, solid: false });
def(B.GlowStone, 'glow', 'Işık Taşı', 'glow', '#ffe9a8', { emissive: true });
def(B.Bedrock, 'bedrock', 'Ana Kaya', 'bedrock', '#3b3b44', { hidden: true, unbreakable: true });
def(B.SnowGrass, 'snow_grass', 'Karlı Çimen', ['snow', 'dirt', 'snow_side'], '#eef6ff');

export const BLOCKS: readonly BlockDef[] = defs;
export const BLOCK_COUNT = defs.length;

export function blockDef(id: number): BlockDef {
  return defs[id] ?? defs[0];
}

/** Does this block fully hide the face of a neighbour? */
export function isOccluder(id: number): boolean {
  const d = defs[id];
  return !!d && d.render === 'cube' && d.pass === 'opaque';
}

export function isSolid(id: number): boolean {
  return defs[id]?.solid ?? false;
}

/** Blocks shown in the selection panel, in a friendly order. */
export const PANEL_BLOCKS: readonly number[] = defs.filter((d) => !d.hidden).map((d) => d.id);

/** Default hotbar for a new world. */
export const DEFAULT_HOTBAR: number[] = [B.Grass, B.Planks, B.Brick, B.Glass, B.Stone, B.WoolRed, B.Balloon, B.Mushroom, B.PortalPurple];

export const ALL_TILE_NAMES: readonly string[] = Array.from(new Set(defs.flatMap((d) => d.tiles)));
