import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Property, Rect, Surface } from '../model/types';
import { box, horizontalSurface, instances, rng, shape } from './geometry';
import type { Palette } from './geometry';
import { makeContactTexture } from './materials';
import { noise } from './noise';

const count = 144;
const tau = Math.PI * 2;

function perimeter(angle: number, width: number, depth: number) {
  const x = Math.cos(angle), z = Math.sin(angle);
  const blend = 1 + .035 * Math.sin(angle * 3 + .8) + .027 * Math.sin(angle * 5 - .8) + .014 * Math.sin(angle * 11);
  return new T.Vector2(
    Math.sign(x) * Math.pow(Math.abs(x), .56) * width * .5 * blend,
    Math.sign(z) * Math.pow(Math.abs(z), .60) * depth * .5 * blend,
  );
}

function groundTexture(seed: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(size, size);
  const random = rng(seed);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x / size, py = y / size;
      const cloud = (noise(px * 8, py * 8, seed, 8, 8) - .5) * 20
        + (noise(px * 29, py * 29, seed + 67, 29, 29) - .5) * 9;
      const spot = random() * 21;
      const i = (y * size + x) * 4;
      image.data[i] = 91 + cloud + spot;
      image.data[i + 1] = 106 + cloud + spot * .8;
      image.data[i + 2] = 55 + cloud * .72 + spot * .7;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

function rockTextures(seed: number) {
  const width = 1024, height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const relief = canvas.cloneNode() as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const reliefContext = relief.getContext('2d')!;
  const image = ctx.createImageData(width, height);
  const heights = reliefContext.createImageData(width, height);
  const random = rng(seed + 904);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width, v = y / height;
      const large = noise(u * 36, v * 5, seed, 36);
      const fine = noise(u * 156, v * 19, seed + 11, 156);
      const grain = noise(u * 376, v * 63, seed + 81, 376);
      const grainFine = (random() - .5) * 12;
      const bed = v * 8 + (large - .5) * .76 + (fine - .5) * .16;
      const seam = 1 - T.MathUtils.smoothstep(Math.abs(bed - Math.round(bed)), .022, .093);
      const breakField = noise(u * 86 + v * .95, v * 5, seed + 127, 86);
      const fissure = (1 - T.MathUtils.smoothstep(Math.abs(breakField - .49), .008, .044))
        * T.MathUtils.smoothstep(fine, .30, .71);
      const tone = 184 + large * 44 + fine * 25 + grain * 14 + grainFine
        - seam * (13 + 19 * large) - fissure * 28;
      const weathering = T.MathUtils.smoothstep(large * .65 + fine * .35, .42, .81);
      const i = (y * width + x) * 4;
      image.data.set([tone, tone - 10 * weathering, tone - 21 * weathering, 255], i);
      const elevation = 109 + large * 43 + fine * 33 + grain * 19 - seam * 28 - fissure * 27;
      heights.data.set([elevation, elevation, elevation, 255], i);
    }
  }
  ctx.putImageData(image, 0, 0);
  reliefContext.putImageData(heights, 0, 0);
  const map = new T.CanvasTexture(canvas);
  const bumpMap = new T.CanvasTexture(relief);
  map.colorSpace = T.SRGBColorSpace;
  for (const texture of [map, bumpMap]) {
    texture.anisotropy = 8;
    texture.wrapS = T.RepeatWrapping;
  }
  return { map, bumpMap };
}

function addLimestoneLedges(group: T.Group, cliffPoints: number[], palette: T.Color[], seed: number) {
  const stone = new T.IcosahedronGeometry(1, 2);
  const points = stone.getAttribute('position');
  const tones: number[] = [];
  const tint = new T.Color();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    const chip = .9 + .19 * noise(x * 3 + z * 2.7, y * 4 + z * 1.8, seed + 39);
    points.setXYZ(i, x * chip, Math.min(.74 + .17 * x, Math.max(-.70, y)) * chip, z * chip);
    const layer = noise(x * 1.8 + z * .6, y * 4 - x * .6, seed + 18);
    tint.setScalar(.75 + layer * .33);
    tones.push(tint.r, tint.g, tint.b);
  }
  stone.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  stone.deleteAttribute('normal');
  stone.deleteAttribute('uv');
  const geometry = mergeVertices(stone);
  stone.dispose();
  geometry.computeVertexNormals();
  const rock = new T.MeshStandardMaterial({ name: 'Embedded limestone ledges', vertexColors: true, roughness: .95 });
  const fragments: Parameters<typeof instances>[3][number][] = [];
  const random = rng(seed + 306);
  for (let i = 0; i < count; i += 6 + Math.floor(random() * 7)) {
    const row = 4 + Math.floor(random() * 7);
    const index = (row * (count + 1) + i) * 3;
    const x = cliffPoints[index], y = cliffPoints[index + 1], z = cliffPoints[index + 2];
    const width = .35 + random() * .34;
    const face = new T.Vector2(cliffPoints[index + 3] - x, cliffPoints[index + 5] - z).normalize();
    const color = palette[row].clone().multiplyScalar(.74 + random() * .07);
    fragments.push({
      at: [x - face.y * .14, y, z + face.x * .14],
      size: [width, .22 + random() * .17, .17 + random() * .12],
      angle: Math.atan2(face.y, -face.x), tilt: (random() - .5) * .32, color,
    });
  }
  instances(group, geometry, rock, fragments);
}

export function makeTerrain(spec: Property['terrain'], pool: Rect) {
  const group = new T.Group();
  group.name = 'Landform';
  const { width, depth, thickness, seed } = spec;
  const outer = Array.from({ length: count }, (_, i) => perimeter(i / count * tau, width, depth));
  const rimY = (angle: number) => -.035 + .10 * Math.sin(angle * 4 + 1.17)
    + .045 * Math.cos(angle * 9) + .033 * Math.sin(angle * 15);
  const key = (x: number, z: number) => `${Math.fround(x)}/${Math.fround(z)}`;
  const heights = new Map(outer.map(({ x, y }, i) => [key(x, y), rimY(i / count * tau)]));
  const [west, north, east, south] = pool;
  const land = new T.Shape(outer);
  land.holes.push(new T.Path([
    new T.Vector2(west, north), new T.Vector2(west, south), new T.Vector2(east, south), new T.Vector2(east, north),
  ]));
  const topGeometry = new T.ShapeGeometry(land);
  const top = topGeometry.getAttribute('position');
  const uvTop = topGeometry.getAttribute('uv');
  for (let i = 0; i < top.count; i++) {
    const x = top.getX(i), z = top.getY(i);
    top.setXYZ(i, x, heights.get(key(x, z)) ?? -.055, z);
    uvTop.setXY(i, x / 10, z / 10);
  }
  const index = topGeometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1);
    index.setX(i + 1, index.getX(i + 2));
    index.setX(i + 2, b);
  }
  topGeometry.computeVertexNormals();
  const grass = new T.MeshStandardMaterial({ name: 'Turf', map: groundTexture(seed), roughness: 1 });
  const surface = shape(group, topGeometry, grass);
  surface.castShadow = false;

  const rings = [0, .08, .18, .30, .45, .63, .83, 1.05, 1.30, 1.55, 1.83, 2.12, 2.40, 2.65, 2.85, 3.04, 3.19];
  const inset = [1, 1.001, .995, .987, .994, .978, .954, .964, .942, .913, .918, .885, .858, .817, .784, .695, .52];
  const palette = ['#71804d','#75744d','#857051','#947e64','#a28b70','#86745c','#7c6c58','#a39078',
    '#95816a','#8a7760','#927e65','#81715d','#756653','#6c5b4c','#665749','#574a41','#4a3d35'].map((color) => new T.Color(color));
  const moss = new T.Color(0x626a39);
  const color = new T.Color();
  const points: number[] = [], colors: number[] = [], uv: number[] = [], faces: number[] = [];
  for (let row = 0; row < rings.length; row++) {
    const progress = row / (rings.length - 1);
    for (let i = 0; i <= count; i++) {
      const angle = i / count * tau;
      const point = outer[i % count];
      const u = i / count;
      const plates = noise(u * 37 + .25 * progress, progress * 3.8, seed, 37);
      const joints = noise(u * 77 - progress * .65, progress * 2.1, seed + 11, 77);
      const weather = noise(u * 11, progress * 2.3, seed + 4, 11);
      const erosion = .072 * (plates - .5) - .024 * Math.pow(joints, 3) + .021 * Math.sin(angle * 8 - row * .49);
      const r = inset[row] + erosion * Math.min(1, row / 4);
      const ripple = ((weather - .5) * .46 + (plates - .5) * .17) * Math.sin(progress * Math.PI);
      points.push(point.x * r - progress * .29, rimY(angle) - rings[row] * thickness / 3.1 + ripple, point.y * r + progress * .22);
      const mossAmount = Math.max(0, 1 - rings[row] / .93) * T.MathUtils.smoothstep(plates * .65 + weather * .35, .37, .83);
      color.copy(palette[row]).lerp(moss, mossAmount * .81).multiplyScalar(.79 + .35 * plates + .16 * weather);
      colors.push(color.r, color.g, color.b);
      uv.push(u, rings[row] / rings[rings.length - 1]);
      if (i < count && row < rings.length - 1) {
        const a = row * (count + 1) + i, c = a + count + 1;
        faces.push(a, a + 1, c, c, a + 1, c + 1);
      }
    }
  }
  points.push(-.29, -thickness - .23, .22);
  colors.push(.06, .043, .03);
  uv.push(0, 0);
  const last = (rings.length - 1) * (count + 1);
  const center = points.length / 3 - 1;
  for (let i = 0; i < count; i++) faces.push(last + i, last + i + 1, center);
  const cliff = new T.BufferGeometry();
  cliff.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  cliff.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  cliff.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  cliff.setIndex(faces);
  cliff.computeVertexNormals();
  const cliffMaterial = new T.MeshStandardMaterial({
    name: 'Fractured limestone and weathered soil', vertexColors: true,
    ...rockTextures(seed), bumpScale: .10, roughness: .93,
  });
  shape(group, cliff, cliffMaterial);
  addLimestoneLedges(group, points, palette, seed);

  const contact = new T.MeshBasicMaterial({ map: makeContactTexture(), color: 0x4f513b, transparent: true, opacity: .33, depthWrite: false, toneMapped: false });
  const shadow = new T.Mesh(horizontalSurface(24, 17), contact);
  shadow.position.set(.65, -4.05, .52);
  group.add(shadow);
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0), 0, 12);
  function heightAt(x: number, z: number) {
    ray.ray.origin.set(x, 3, z);
    return ray.intersectObject(surface, false)[0]?.point.y;
  }
  return { group, heightAt };
}

export const deckSurfaceY = .209;

export function makePatio(
  exterior: Property['exterior'], materials: Palette<Surface>, seed: number,
  groundAt: (x: number, z: number) => number | undefined,
) {
  const group = new T.Group();
  group.name = 'Terraces and paths';
  const [a, b, c, d] = exterior.deck;
  const [pw, pn, pe, ps] = exterior.pool;
  const random = rng(seed);
  const boards: Parameters<typeof instances>[3][number][] = [];
  const boardWidth = .217;
  for (let x = a; x < c - .02; x += boardWidth) {
    const width = Math.min(boardWidth, c - x);
    const inPool = x + width > pw - .09 && x < pe + .09;
    const sections = inPool ? [[b, pn - .095], [ps + .095, d]] : [[b, d]];
    for (const [start, end] of sections) {
      const long = end - start > 2.9;
      const breaks = long ? [start, start + (end - start) * (.30 + random() * .40), end] : [start, end];
      for (let i = 1; i < breaks.length; i++) {
        const color = new T.Color().setScalar(.67 + random() * .44);
        boards.push({
          at: [x + width / 2, deckSurfaceY - .055, (breaks[i - 1] + breaks[i]) / 2],
          size: [width - .011, .11, breaks[i] - breaks[i - 1] - .011], color,
        });
      }
    }
  }
  const slats = materials.teak.clone() as T.MeshStandardMaterial;
  slats.name = 'Teak decking';
  if (slats.map) {
    slats.map = slats.map.clone();
    slats.map.center.set(.5, .5);
    slats.map.rotation = Math.PI / 2;
  }
  instances(group, new T.BoxGeometry(), slats, boards);
  const fasciaBase = -.15;
  box(group, materials.teak, (a + c) / 2, (.202 + fasciaBase) / 2, d - .007, c - a, .202 - fasciaBase, .078, .01);
  for (const x of [a + .016, c - .016]) {
    box(group, materials.teak, x, (.1905 + fasciaBase) / 2, (b + d) / 2, .10, .1905 - fasciaBase, d - b);
  }

  for (const [west, north, east, south] of exterior.paths) {
    const alongZ = south - north > east - west;
    const count = Math.max(2, Math.round((alongZ ? south - north : east - west) / .49));
    for (let i = 0; i < count; i++) {
      const x = alongZ ? (west + east) / 2 : west + (east - west) * (i + .5) / count;
      const z = alongZ ? north + (south - north) * (i + .5) / count : (north + south) / 2;
      const width = alongZ ? east - west : (east - west) / count - .076;
      const depth = alongZ ? (south - north) / count - .076 : south - north;
      const angle = (random() - .5) * .035;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const ground = [groundAt(x, z)];
      for (const dx of [-width / 2, width / 2]) {
        for (const dz of [-depth / 2, depth / 2]) {
          ground.push(groundAt(x + dx * cos + dz * sin, z - dx * sin + dz * cos));
        }
      }
      const supported = ground.filter((height) => height !== undefined);
      if (supported.length === 0) continue;
      const bottom = Math.min(-.013, Math.min(...supported) - .018);
      const top = Math.max(.087, Math.max(...supported) + .035);
      const step = box(group, materials.plaster, x, (top + bottom) / 2, z, width, top - bottom, depth, .021);
      step.rotation.y = angle;
    }
  }
  return group;
}
