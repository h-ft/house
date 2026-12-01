import * as T from 'three';
import type { Surface } from '../model/types';
import { rng } from './geometry';
import { noise } from './noise';

type Pixel = (x: number, y: number, speckle: number) => readonly [number, number, number];

function map(sample: Pixel, resolution = 192, color = true) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = resolution;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(resolution, resolution);
  const random = rng(83);
  for (let y = 0; y < resolution; y++) {
    for (let x = 0; x < resolution; x++) {
      const index = (y * resolution + x) * 4;
      const [r, g, b] = sample(x / resolution, y / resolution, random() - .5);
      image.data[index] = r;
      image.data[index + 1] = g;
      image.data[index + 2] = b;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const mono = (value: number) => [value, value, value] as const;
const tau = Math.PI * 2;

export function createMaterials() {
  const grit = map((x, y, n) => mono(157 + n * 46 + 9 * Math.cos(x * tau * 7) * Math.sin(y * tau * 9)), 128, false);
  const timber = map((x, y, n) => {
    const warping = (noise(x * 4, y * 7, 83, 4, 7) - .5) * .018;
    const across = y + warping;
    const bands = noise(x * 4, across * 26, 62, 4, 26);
    const grain = noise(x * 9, across * 91, 19, 9, 91);
    const pores = noise(x * 22, across * 178, 102, 22, 178);
    const v = 211 + bands * 20 + grain * 12 - Math.pow(pores, 5) * 13 + n * 7;
    return [v, v - 7, v - 16];
  }, 256);
  const plaster = map((x, y, n) => {
    const cloud = noise(x * 7, y * 9, 16, 7, 9) + .35 * noise(x * 23, y * 31, 32, 23, 31);
    return mono(218 + 22 * cloud + n * 11);
  });
  const stone = map((x, y, n) => {
    const row = Math.floor(y * 9);
    const u = (x * 5 + row * .47) % 1;
    const v = (y * 9) % 1;
    const mortar = u < .023 || v < .035 || u > .986 || v > .98;
    const variation = Math.cos((Math.floor(x * 5 + row * .47) + row * 2.81) * 51.3) * 10;
    const relief = noise(x * 35, y * 33, 108, 35, 33) * 19 + noise(x * 88, y * 78, 10, 88, 78) * 9;
    return mono(mortar ? 151 + n * 12 : 198 + variation + relief + n * 19);
  }, 256);
  const weave = map((x, y, n) => mono(233 + (Math.cos(tau * x * 39) + Math.cos(tau * y * 43)) * 7 + n * 12));
  const porcelain = map((x, y, n) => {
    const vein = Math.sin(tau * (x * 2 + y * 2 + .22 * Math.cos(y * tau)));
    return mono(246 - Math.pow(Math.abs(vein), 31) * 17 + n * 5);
  });
  const mosaic = map((x, y, n) => {
    const u = (x * 28) % 1, v = (y * 14) % 1;
    if (u < .038 || v < .038) return [159, 198, 185];
    const tone = 11 * Math.cos(Math.floor(x * 28) * 18.1 + Math.floor(y * 14) * 84.3) + n * 6;
    return [109 + tone, 169 + tone, 159 + tone];
  }, 512);

  const standard = (name: string, color: number, roughness: number, extra: T.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ name, color, roughness, ...extra });

  const surfaces = {
    plaster: standard('Sand plaster', 0xe8d9bb, .86, { map: plaster, bumpMap: grit, bumpScale: .011 }),
    stone: standard('Split limestone', 0xb0a289, .88, { map: stone, bumpMap: stone, bumpScale: .026 }),
    oak: standard('Smoked oak', 0xb88b5c, .63, { map: timber, bumpMap: grit, bumpScale: .009 }),
    teak: standard('Oiled teak', 0x9b6843, .66, { map: timber, bumpMap: grit, bumpScale: .009 }),
    slats: standard('Timber screen', 0x906041, .7, { map: timber }),
    metal: standard('Dark bronze', 0x35342b, .49, { metalness: .56 }),
    floor: standard('Honed travertine', 0xe1c6a2, .72, { map: porcelain, bumpMap: grit, bumpScale: .006 }),
    tile: standard('Pale terrazzo', 0xcccbb2, .69, { map: plaster }),
    fabric: standard('Natural upholstery', 0xd4b98e, .93, { map: weave, bumpMap: grit, bumpScale: .004 }),
    olive: standard('Olive cloth', 0x777f51, .97, { map: weave }),
    linen: standard('Ivory cloth', 0xf0e0bf, .93, { map: weave, bumpMap: grit, bumpScale: .004 }),
    clay: standard('Rust ceramic', 0xab674b, .7, { map: plaster }),
    marble: standard('Ivory stone', 0xf1e6cd, .43, { map: porcelain }),
    poolTile: standard('Celadon pool mosaic', 0xd7eed4, .64, { map: mosaic }),
    brass: standard('Brushed brass', 0xbb9056, .44, { metalness: .65 }),
    soil: standard('Garden earth', 0x5c4a2c, .99, { bumpMap: grit, bumpScale: .018 }),
    roof: standard('Patinated standing seam', 0x606763, .62, { metalness: .24, map: plaster, bumpMap: grit, bumpScale: .008 }),
    lamp: standard('Lamp diffuser', 0xffd39a, .37, { emissive: 0xffa64f, emissiveIntensity: 1.4 }),
    glass: new T.MeshPhysicalMaterial({
      name: 'Clear glazing', color: 0xc4d5d8, roughness: .14, metalness: .29,
      transparent: true, opacity: .12, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
    }),
  } satisfies Record<Surface, T.Material>;

  return surfaces;
}

export function makeEnvironment(sunPosition: T.Vector3, dusk: boolean) {
  const width = 256, height = 128;
  const data = new Float32Array(width * height * 4);
  const sun = sunPosition.clone().normalize();
  const base = dusk ? [.07, .09, .15] : [.13, .14, .18];
  const zenith = dusk ? [.14, .23, .50] : [.20, .30, .52];
  const glow = dusk ? [1.30, .49, .19] : [1.30, .68, .28];
  for (let y = 0; y < height; y++) {
    const elevation = (y / (height - 1) - .5) * Math.PI;
    const up = Math.sin(elevation);
    for (let x = 0; x < width; x++) {
      const azimuth = (x / width - .5) * tau;
      const dx = Math.cos(azimuth) * Math.cos(elevation);
      const dz = Math.sin(azimuth) * Math.cos(elevation);
      const dot = dx * sun.x + up * sun.y + dz * sun.z;
      const softSun = Math.pow(Math.max(dot, 0), 21) * .94;
      const sky = T.MathUtils.smoothstep(up, -.19, .95);
      const horizon = Math.exp(-Math.abs(up - .05) * 4);
      const index = (y * width + x) * 4;
      data[index] = base[0] + sky * zenith[0] + horizon * .34 + softSun * glow[0];
      data[index + 1] = base[1] + sky * zenith[1] + horizon * .24 + softSun * glow[1];
      data[index + 2] = base[2] + sky * zenith[2] + horizon * .27 + softSun * glow[2];
      data[index + 3] = 1;
    }
  }
  const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

export function makeContactTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(.29, '#ffffffcd');
  gradient.addColorStop(.57, '#ffffff62');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
