import * as THREE from 'three';
import { BLOCKS, BLOCK_COUNT, B, isOccluder } from '../world/blocks';
import { PAINT_PALETTE } from '../world/constants';
import { ATLAS_COLS, TILE, buildAtlas } from './textures';
import type { BlockTable } from './mesher';

let atlasTexture: THREE.DataTexture | null = null;

export function getAtlasTexture(): THREE.DataTexture {
  if (atlasTexture) return atlasTexture;
  const a = buildAtlas();
  const tex = new THREE.DataTexture(new Uint8Array(a.data.buffer.slice(0)), a.width, a.height, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  atlasTexture = tex;
  return tex;
}

export function buildBlockTable(): BlockTable {
  const atlas = buildAtlas();
  const n = BLOCK_COUNT;
  const t: BlockTable = {
    tiles: new Int16Array(n * 3),
    render: new Uint8Array(n),
    pass: new Uint8Array(n),
    cullSame: new Uint8Array(n),
    emissive: new Uint8Array(n),
    occluder: new Uint8Array(n),
    water: B.Water,
    palette: new Uint8Array(PAINT_PALETTE.length * 3),
  };
  for (const d of BLOCKS) {
    for (let k = 0; k < 3; k++) t.tiles[d.id * 3 + k] = atlas.index.get(d.tiles[k]) ?? 0;
    t.render[d.id] = d.render === 'cube' ? 1 : d.render === 'cross' ? 2 : 0;
    t.pass[d.id] = d.pass === 'opaque' ? 0 : d.pass === 'cutout' ? 1 : 2;
    t.cullSame[d.id] = d.cullSame ? 1 : 0;
    t.emissive[d.id] = d.emissive ? 1 : 0;
    t.occluder[d.id] = isOccluder(d.id) ? 1 : 0;
  }
  PAINT_PALETTE.forEach((h, i) => {
    if (!h) return;
    t.palette[i * 3] = parseInt(h.slice(1, 3), 16);
    t.palette[i * 3 + 1] = parseInt(h.slice(3, 5), 16);
    t.palette[i * 3 + 2] = parseInt(h.slice(5, 7), 16);
  });
  return t;
}

const vertex = /* glsl */ `
attribute float aTile;
attribute float aLight;
attribute vec4 aPaint;
varying vec2 vUv;
varying float vTile;
varying float vLight;
varying vec4 vPaint;
varying float vFogDepth;
void main() {
  vUv = uv;
  vTile = aTile;
  vLight = aLight;
  vPaint = aPaint;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vFogDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D atlas;
uniform vec2 atlasSize;
uniform float daylight;
uniform vec3 fogColor;
uniform float fogNear;
uniform float fogFar;
uniform float alphaCut;
uniform float alphaMul;
varying vec2 vUv;
varying float vTile;
varying float vLight;
varying vec4 vPaint;
varying float vFogDepth;
void main() {
  vec2 f = fract(vUv);
  float tx = floor(f.x * ${TILE}.0);
  float ty = ${TILE - 1}.0 - floor(f.y * ${TILE}.0);
  float tile = floor(vTile + 0.5);
  float col = mod(tile, ${ATLAS_COLS}.0);
  float row = floor((tile + 0.5) / ${ATLAS_COLS}.0);
  vec2 st = (vec2(col * ${TILE}.0 + tx, row * ${TILE}.0 + ty) + 0.5) / atlasSize;
  vec4 tex = texture2D(atlas, st);
  if (tex.a < alphaCut) discard;
  float emit = step(5.0, vLight);
  float shade = vLight - emit * 10.0;
  vec3 base = tex.rgb;
  if (vPaint.a > 0.5) {
    float l = dot(base, vec3(0.3, 0.59, 0.11));
    base = vPaint.rgb * (0.35 + l * 1.0);
  }
  float light = mix(daylight, 1.0, emit);
  vec3 c = base * shade * light;
  float fog = smoothstep(fogNear, fogFar, vFogDepth);
  gl_FragColor = vec4(mix(c, fogColor, fog), tex.a * alphaMul);
  #include <colorspace_fragment>
}`;

export interface BlockMaterials {
  solid: THREE.ShaderMaterial;
  transparent: THREE.ShaderMaterial;
  setFog(color: THREE.Color, near: number, far: number): void;
  setDaylight(d: number): void;
}

export function createBlockMaterials(): BlockMaterials {
  const atlas = getAtlasTexture();
  const shared = {
    atlas: { value: atlas },
    atlasSize: { value: new THREE.Vector2(atlas.image.width, atlas.image.height) },
    daylight: { value: 1 },
    fogColor: { value: new THREE.Color('#9fd8ff') },
    fogNear: { value: 40 },
    fogFar: { value: 80 },
  };
  const solid = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { ...shared, alphaCut: { value: 0.5 }, alphaMul: { value: 1 } },
  });
  const transparent = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: { ...shared, alphaCut: { value: 0.02 }, alphaMul: { value: 1 } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return {
    solid,
    transparent,
    setFog(color, near, far) {
      shared.fogColor.value.copy(color);
      shared.fogNear.value = near;
      shared.fogFar.value = far;
    },
    setDaylight(d) {
      shared.daylight.value = d;
    },
  };
}
