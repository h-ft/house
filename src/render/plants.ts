import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Exterior, Property, Rect, Surface } from '../model/types';
import { box, cylinder, horizontalSurface, instances, placeAssets, rng, rod, shape } from './geometry';
import type { AssetLibrary, Palette } from './geometry';
import { makeContactTexture } from './materials';
import { deckSurfaceY } from './terrain';

const tau = Math.PI * 2;
const UP = new T.Vector3(0, 1, 0);
const foliage = new T.MeshStandardMaterial({
  name: 'Waxed foliage', side: T.DoubleSide, vertexColors: true, roughness: .63, envMapIntensity: .9,
});
const stem = new T.MeshStandardMaterial({ name: 'Green stem', color: 0x626f3a, roughness: .8 });
const bark = new T.MeshStandardMaterial({ name: 'Palm bark', vertexColors: true, roughness: .88 });
const branch = new T.MeshStandardMaterial({ name: 'Tree bark', color: 0x81745b, roughness: .89 });
const grassColors = [0x667b38, 0x738845, 0x88924d, 0x526d3d, 0x405e34, 0x7d8444, 0x385738].map((code) => new T.Color(code));
const fanColors = [0x768944, 0x7f9561, 0x637f4d, 0x608274, 0x85a363].map((code) => new T.Color(code));
const blossomColors = [0xf4e8ac, 0xffe9c0, 0xf1cb81, 0xe89e73].map((code) => new T.Color(code));
const bractColors = [0xb9543b, 0xcb7250, 0xdb843f, 0x9e4546].map((code) => new T.Color(code));
const shrubFlowers = [0x9e4e58, 0xb95768, 0xcb7880, 0xd9a69a].map((code) => new T.Color(code));

class Leaves {
  private positions: number[] = [];
  private indices: number[] = [];
  private colors: number[] = [];

  blade(a: T.Vector3, b: T.Vector3, c: T.Vector3, width: number, color: T.Color, lengthwise = 5, profile = 1) {
    const curve = new T.QuadraticBezierCurve3(a, b, c);
    const start = this.positions.length / 3;
    const overall = c.clone().sub(a);
    const side = new T.Vector3(overall.z, 0, -overall.x).normalize();
    if (side.lengthSq() < .01) side.set(1, 0, 0);
    for (let i = 0; i <= lengthwise; i++) {
      const t = i / lengthwise;
      const point = curve.getPoint(t);
      const span = Math.max(.008, Math.pow(Math.sin(Math.PI * t), profile)) * width / 2;
      for (const wing of [-1, 0, 1]) {
        const p = point.clone().addScaledVector(side, span * wing);
        p.y -= Math.abs(wing) * span * .34;
        this.positions.push(p.x, p.y, p.z);
        const colorValue = (wing === 0 ? 1.24 : wing < 0 ? .87 : 1.01) * (.78 + t * .26);
        this.colors.push(color.r * colorValue, color.g * colorValue, color.b * colorValue);
      }
      if (i === lengthwise) continue;
      const k = start + i * 3;
      this.indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5);
    }
  }

  add(group: T.Group, shadows = true) {
    if (!this.positions.length) return;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    shape(group, geometry, foliage).castShadow = shadows;
  }
}

function woodyTrunk(group: T.Group, curve: T.CatmullRomCurve3, width: number) {
  const points: number[] = [], colors: number[] = [], indices: number[] = [];
  const rows = 84, edges = 10;
  const color = new T.Color(0x8d7c5c);
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const center = curve.getPoint(t);
    const radius = width * (1.08 - .38 * t + .42 * Math.exp(-t * 26)) * (row % 3 === 0 ? .97 : 1);
    for (let edge = 0; edge < edges; edge++) {
      const angle = edge / edges * tau;
      points.push(center.x + Math.cos(angle) * radius, center.y + Math.sin(angle * 2) * .023, center.z + Math.sin(angle) * radius);
      const value = (row % 3 === 0 ? .64 : 1.01) + Math.sin(angle * 3 + row * .46) * .10;
      colors.push(color.r * value, color.g * value, color.b * value);
      if (row === rows) continue;
      const a = row * edges + edge, b = row * edges + (edge + 1) % edges;
      indices.push(a, a + edges, b, b, a + edges, b + edges);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  shape(group, geo, bark);
}

function palm(seed: number) {
  const group = new T.Group();
  const random = rng(seed);
  const leaves = new Leaves();
  const h = 3.96 + random() * .50;
  const lean = .67 + random() * .16;
  const crown = new T.Vector3(lean, h, .26);
  woodyTrunk(group, new T.CatmullRomCurve3([
    new T.Vector3(0, -.05, 0), new T.Vector3(-.11, h * .21, .015),
    new T.Vector3(.16, h * .58, .09), crown,
  ]), .128);
  cylinder(group, stem, crown.x, crown.y - .05, crown.z, .162, .104, .35, 12);

  for (let f = 0; f < 16; f++) {
    const az = f * 2.399 + random() * .26;
    const reach = 1.42 + random() * .86;
    const side = new T.Vector3(-Math.sin(az), 0, Math.cos(az));
    const direction = new T.Vector3(Math.cos(az), 0, Math.sin(az));
    const middle = crown.clone().addScaledVector(direction, reach * .455);
    middle.y += .54 + (f % 4) * .17;
    const end = crown.clone().addScaledVector(direction, reach);
    end.y += .37 - (f % 5) * .28;
    const spine = new T.QuadraticBezierCurve3(crown, middle, end);
    shape(group, new T.TubeGeometry(spine, 13, .012, 5, false), stem);
    for (let j = 0; j < 17; j++) {
      const t = .14 + j * .049;
      const origin = spine.getPoint(t);
      const taper = Math.sin(Math.PI * t) ** .81;
      for (const sign of [-1, 1]) {
        const length = (.29 + random() * .25) * taper;
        const control = origin.clone().addScaledVector(side, sign * length * .58).addScaledVector(direction, length * .24);
        control.y += .042;
        const tip = origin.clone().addScaledVector(side, sign * length).addScaledVector(direction, length * .63);
        tip.y -= length * (.42 + random() * .51);
        const tint = grassColors[(f + (j % 4)) % grassColors.length];
        leaves.blade(origin, control, tip, .090 * taper, tint, 5, .72);
      }
    }
  }
  leaves.add(group);
  return group;
}

function fans(seed: number) {
  const group = new T.Group();
  const random = rng(seed), leaves = new Leaves();
  for (let f = 0; f < 11; f++) {
    const angle = f * 2.399 + random() * .4;
    const outward = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const reach = .29 + random() * .50;
    const joint = outward.clone().multiplyScalar(reach);
    joint.y = .58 + random() * 1.09;
    rod(group, stem, new T.Vector3(0, -.03, 0), joint, .024, .011);
    for (let blade = 0; blade < 11; blade++) {
      const fraction = (blade - 5) / 5;
      const spread = angle + fraction * 1.33;
      const vector = new T.Vector3(Math.cos(spread), 0, Math.sin(spread));
      const length = (.48 + random() * .17) * (1 - Math.abs(fraction) * .23);
      const mid = joint.clone().addScaledVector(vector, length * .70).addScaledVector(UP, .32);
      const tip = joint.clone().addScaledVector(vector, length).addScaledVector(UP, .17 + (1 - Math.abs(fraction)) * .14);
      leaves.blade(joint, mid, tip, .106, fanColors[(f + blade) % 5], 5, .47);
    }
  }
  leaves.add(group);
  return group;
}

function frangipani(seed: number) {
  const group = new T.Group();
  const random = rng(seed), leaves = new Leaves();
  const main = new T.CatmullRomCurve3([
    new T.Vector3(0, -.04, 0), new T.Vector3(-.10, .62, .08),
    new T.Vector3(.13, 1.37, .04), new T.Vector3(.37, 2.18, -.06),
  ]);
  shape(group, new T.TubeGeometry(main, 12, .087, 10, false), branch);
  const clusters: T.Vector3[] = [];
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.399 + random() * .35;
    const base = main.getPoint(.43 + i * .066);
    const mid = new T.Vector3(Math.cos(angle) * .56, 1.43 + random() * .42, Math.sin(angle) * .57);
    const tip = new T.Vector3(Math.cos(angle) * (1 + random() * .32), 1.91 + random() * .55, Math.sin(angle) * 1.02);
    rod(group, branch, base, mid, .055, .034);
    rod(group, branch, mid, tip, .034, .015);
    clusters.push(tip, mid.clone().lerp(tip, .63));
  }
  for (const [i, root] of clusters.entries()) {
    for (let j = 0; j < 12; j++) {
      const dir = new T.Vector3(Math.cos(j * 2.399 + i), 0, Math.sin(j * 2.399 + i));
      const length = .25 + random() * .32;
      const start = root.clone().addScaledVector(dir, random() * .16);
      const mid = start.clone().addScaledVector(dir, length * .54).addScaledVector(UP, .19);
      const end = start.clone().addScaledVector(dir, length).addScaledVector(UP, random() * .28 - .09);
      leaves.blade(start, mid, end, .085 + random() * .073, grassColors[(i + j) % 7], 6, .65);
    }
    if (i % 2 === 1 && random() > .18) continue;
    for (let pos = 0; pos < 6; pos++) {
      const flower = root.clone().add(new T.Vector3((random() - .5) * .42, .16 + random() * .13, (random() - .5) * .40));
      for (let p = 0; p < 5; p++) {
        const angle = p / 5 * tau + pos;
        const v = new T.Vector3(Math.cos(angle), .28, Math.sin(angle));
        const mid = flower.clone().addScaledVector(v, .084).addScaledVector(UP, .039);
        const end = flower.clone().addScaledVector(v, .129);
        leaves.blade(flower, mid, end, .064, blossomColors[(i + pos) % 4], 4, .49);
      }
    }
  }
  leaves.add(group);
  return group;
}

function ginger(seed: number, compact = false) {
  const group = new T.Group();
  const random = rng(seed), leaves = new Leaves();
  const count = compact ? 11 : 16;
  for (let i = 0; i < count; i++) {
    const az = i * 2.399 + random() * .7;
    const out = new T.Vector3(Math.cos(az), 0, Math.sin(az));
    const offset = random() * (compact ? .14 : .37);
    const base = out.clone().multiplyScalar(offset);
    const start = base.clone().addScaledVector(out, .15);
    start.y = .16 + random() * (compact ? .30 : .66);
    const ext = (.27 + random() * .40) * (compact ? .78 : 1);
    const mid = start.clone().addScaledVector(out, ext * .62).addScaledVector(UP, ext * 1.34);
    const end = start.clone().addScaledVector(out, ext).addScaledVector(UP, ext * (.70 + random() * .50));
    rod(group, stem, base, start, .017, .009, 6);
    leaves.blade(start, mid, end, ext * .48, grassColors[i % 7], 7, .72);
    if (!compact && i % 3 === 0) {
      const top = base.clone().addScaledVector(out, .21);
      top.y = .69 + random() * .65;
      rod(group, stem, base, top, .016, .010, 7);
      for (let j = 0; j < 6; j++) {
        const root = top.clone().addScaledVector(UP, (j - 3) * .074);
        const direction = out.clone().multiplyScalar(j % 2 === 0 ? 1 : -1);
        const length = .22 - j * .023;
        const mid = root.clone().addScaledVector(direction, length * .6).addScaledVector(UP, .055);
        const point = root.clone().addScaledVector(direction, length).addScaledVector(UP, .128);
        leaves.blade(root, mid, point, .086 - j * .008, bractColors[j % 4], 5, .86);
      }
    }
  }
  leaves.add(group);
  return group;
}

function broadleaf(seed: number) {
  const group = new T.Group();
  const random = rng(seed), leaves = new Leaves();
  for (let i = 0; i < 10; i++) {
    const azimuth = i * 2.399 + random() * .42;
    const direction = new T.Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));
    const reach = .62 + random() * .39;
    const joint = direction.clone().multiplyScalar(.14 + .14 * random());
    joint.y = .41 + random() * .64;
    const base = direction.clone().multiplyScalar(.07);
    rod(group, stem, base, joint, .026, .017, 7);
    const crest = joint.clone().addScaledVector(direction, reach * .46).addScaledVector(UP, .49);
    const tip = joint.clone().addScaledVector(direction, reach).addScaledVector(UP, .06 + random() * .34);
    leaves.blade(joint, crest, tip, .25 + random() * .15, fanColors[i % fanColors.length], 10, .61);
  }
  leaves.add(group);
  return group;
}

function floweringShrub(seed: number) {
  const group = new T.Group();
  const random = rng(seed), leaves = new Leaves();
  for (let i = 0; i < 10; i++) {
    const angle = i * 2.399 + random() * .52;
    const direction = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const base = direction.clone().multiplyScalar(.09);
    const elbow = direction.clone().multiplyScalar(.20 + random() * .24).addScaledVector(UP, .25 + random() * .30);
    const tip = elbow.clone().addScaledVector(direction, .13 + random() * .10).addScaledVector(UP, .10 + random() * .26);
    rod(group, branch, base, elbow, .018, .011, 6);
    rod(group, branch, elbow, tip, .011, .006, 6);
    for (let j = 0; j < 13; j++) {
      const azimuth = j * 2.399 + angle;
      const out = new T.Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));
      const origin = elbow.clone().lerp(tip, random());
      const reach = .095 + random() * .125;
      leaves.blade(origin,
        origin.clone().addScaledVector(out, reach * .5).addScaledVector(UP, .082),
        origin.clone().addScaledVector(out, reach).addScaledVector(UP, .012 + random() * .052),
        .05 + random() * .062, grassColors[(i + j) % grassColors.length], 4, .62);
      if (j % 3 === 0 && i % 5 !== 1) {
        const blossom = origin.addScaledVector(out, .085).addScaledVector(UP, .07 + random() * .07);
        for (let petal = 0; petal < 3; petal++) {
          const a = azimuth + petal * tau / 3;
          const direction = new T.Vector3(Math.cos(a), 0, Math.sin(a));
          leaves.blade(blossom,
            blossom.clone().addScaledVector(direction, .042).addScaledVector(UP, .044),
            blossom.clone().addScaledVector(direction, .074).addScaledVector(UP, .031),
            .056, shrubFlowers[(i + j) % shrubFlowers.length], 3, .64);
        }
      }
    }
  }
  leaves.add(group);
  return group;
}

function grasses(seed: number, fern: boolean) {
  const item = new T.Group();
  const random = rng(seed), leaves = new Leaves();
  for (let i = 0; i < (fern ? 9 : 29); i++) {
    const angle = i * 2.399 + random() * .47;
    const ring = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const base = ring.clone().multiplyScalar(random() * .105);
    const reach = (fern ? .37 : .12) + random() * (fern ? .32 : .41);
    const h = .16 + random() * (fern ? .41 : .58);
    const center = base.clone().addScaledVector(ring, reach * .37).addScaledVector(UP, h * 1.38);
    const end = base.clone().addScaledVector(ring, reach).addScaledVector(UP, h * .79);
    const color = grassColors[(i + seed) % 7];
    if (!fern) {
      leaves.blade(base, center, end, .018 + random() * .020, color, 5, .55);
      continue;
    }
    const curve = new T.QuadraticBezierCurve3(base, center, end);
    const tangent = new T.Vector3(ring.z, 0, -ring.x);
    leaves.blade(base, center, end, .021, color, 8);
    for (let j = 0; j < 10; j++) {
      const t = .18 + j * .081;
      const root = curve.getPoint(t);
      const size = Math.sin(t * Math.PI) * (.105 + random() * .048);
      for (const side of [-1, 1]) {
        const middle = root.clone().addScaledVector(tangent, side * size * .7).addScaledVector(UP, .035);
        const tip = root.clone().addScaledVector(tangent, side * size).addScaledVector(ring, size * .53);
        leaves.blade(root, middle, tip, .044, grassColors[(i + j) % 7], 3, .70);
      }
    }
  }
  leaves.add(item);
  return item;
}

export function pottedPlant(m: Palette<Surface>, seed: number) {
  const item = new T.Group();
  cylinder(item, m.clay, 0, .196, 0, .228, .154, .392, 26);
  cylinder(item, m.clay, 0, .385, 0, .235, .234, .046, 26);
  cylinder(item, m.soil, 0, .413, 0, .211, .215, .021, 26);
  const plant = ginger(seed, true);
  plant.position.y = .41;
  item.add(plant);
  return item;
}

const rockMaterial = new T.MeshStandardMaterial({ name: 'Garden boulders', vertexColors: true, roughness: .91 });
const unmergedRock = new T.IcosahedronGeometry(1, 4);
const rockPosition = unmergedRock.getAttribute('position');
const rockColors: number[] = [];
const rockColor = new T.Color(0xa89b7c);
for (let i = 0; i < rockPosition.count; i++) {
  const x = rockPosition.getX(i), y = rockPosition.getY(i), z = rockPosition.getZ(i);
  const strata = Math.sin(y * 17 + x * 5 + z * 4);
  const wave = 1 + .07 * Math.sin(x * 8 + y * 7 + z * 8) + .12 * Math.sin(x * 5 - z * 5);
  const tint = .93 + Math.sin(x * 7 - y * 6 + z * 4) * .16 + strata * .08;
  rockPosition.setXYZ(i, x * wave, Math.min(.73 + x * .10, y * wave), z * wave);
  rockColors.push(rockColor.r * tint, rockColor.g * tint, rockColor.b * tint);
}
unmergedRock.deleteAttribute('uv');
unmergedRock.deleteAttribute('normal');
unmergedRock.setAttribute('color', new T.Float32BufferAttribute(rockColors, 3));
const rockGeometry = mergeVertices(unmergedRock);
unmergedRock.dispose();
rockGeometry.computeVertexNormals();
rockGeometry.computeBoundingBox();

function rocks(seed: number) {
  const item = new T.Group(), random = rng(seed);
  for (let i = 0; i < 3; i++) {
    const rock = shape(item, rockGeometry, rockMaterial);
    const s = .16 + random() * .22;
    rock.position.set((random() - .5) * .91, s * .22, (random() - .5) * .60);
    rock.scale.set(s * 1.55, s * .78, s);
    rock.rotation.set(random() - .5, random() * tau, random() * .5);
  }
  return item;
}

export function exteriorAssetLibrary(m: Palette<Surface>): AssetLibrary<Exterior> {
  const object = (builder: (item: T.Group) => void) => () => {
    const part = new T.Group();
    builder(part);
    return part;
  };
  const canopy = m.linen.clone();
  canopy.side = T.DoubleSide;
  return {
    palm,
    'fan-palm': fans,
    frangipani,
    broadleaf,
    'flowering-shrub': floweringShrub,
    ginger: (seed) => ginger(seed),
    grass: (seed) => grasses(seed, false),
    fern: (seed) => grasses(seed, true),
    pot: (seed) => pottedPlant(m, seed),
    rocks,
    lounge: object((item) => {
      for (const x of [-.281, .281]) {
        box(item, m.teak, x, .178, 0, .045, .346, 1.76, .011);
        box(item, m.teak, x, .382, -.555, .045, .055, .825, .012).rotation.x = .51;
      }
      box(item, m.linen, 0, .31, .274, .545, .108, 1.16, .039);
      box(item, m.linen, 0, .508, -.546, .545, .110, .77, .044).rotation.x = .51;
      box(item, m.olive, .009, .621, -.728, .449, .088, .233, .032).rotation.x = .51;
      box(item, m.teak, 0, .125, .47, .57, .054, .082, .013);
      box(item, m.teak, 0, .125, -.55, .57, .054, .082, .013);
    }),
    umbrella: object((item) => {
      cylinder(item, m.stone, 0, .055, 0, .258, .32, .11);
      cylinder(item, m.teak, 0, 1.135, 0, .028, .036, 2.27, 14);
      const positions: number[] = [0, 2.345, 0];
      const indices: number[] = [], uvs = [.5, .5];
      const sides = 8, segments = 5;
      for (let ring = 1; ring <= segments; ring++) {
        const fraction = ring / segments;
        for (let i = 0; i < sides * 4; i++) {
          const angle = i / (sides * 4) * tau;
          const rip = Math.sin(i % 4 / 4 * Math.PI);
          const radius = 1.16 * fraction * (1 - rip * .045);
          positions.push(Math.cos(angle) * radius, 2.32 - .33 * fraction - .06 * rip * fraction, Math.sin(angle) * radius);
          uvs.push(.5 + Math.cos(angle) * fraction * .5, .5 + Math.sin(angle) * fraction * .5);
          const a = 1 + i + (ring - 1) * sides * 4, b = 1 + (i + 1) % (sides * 4) + (ring - 1) * sides * 4;
          if (ring === 1) indices.push(0, b, a);
          else indices.push(a - sides * 4, b, a, a - sides * 4, b - sides * 4, b);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      shape(item, geo, canopy);
      for (let i = 0; i < sides; i++) {
        const angle = i / sides * tau;
        const tip = new T.Vector3(Math.cos(angle) * 1.16, 1.985, Math.sin(angle) * 1.16);
        rod(item, m.teak, new T.Vector3(0, 2.315, 0), tip, .013, .012);
      }
      cylinder(item, m.teak, 0, 2.345, 0, .036, .053, .097, 12);
    }),
    bollard: object((item) => {
      box(item, m.metal, 0, .24, 0, .10, .48, .10, .01);
      box(item, m.lamp, 0, .383, 0, .079, .076, .107, .009).castShadow = false;
      box(item, m.metal, 0, .452, 0, .129, .055, .133, .013);
      const light = new T.PointLight(0xffb266, 1.35, .96, 1.8);
      light.position.y = .355;
      item.add(light);
    }),
    bench: object((item) => {
      for (const x of [-.59, .59]) box(item, m.stone, x, .21, 0, .18, .42, .37, .022);
      for (const z of [-.15, 0, .15]) box(item, m.teak, 0, .443, z, 1.61, .063, .134, .012);
    }),
  };
}

export function makeGarden(
  exterior: Property['exterior'], m: Palette<Surface>, seed: number,
  groundAt: (x: number, z: number) => number | undefined, footprints: readonly Rect[],
) {
  const group = new T.Group();
  group.name = 'Planted garden';
  const library = exteriorAssetLibrary(m);
  const [w, n, e, s] = exterior.deck;
  const random = rng(seed);
  const onDeck = (x: number, z: number) => x >= w && x <= e && z >= n && z <= s;
  const assets = exterior.assets.map((item) => {
    const [x, z] = item.at;
    const soilInset = item.asset === 'bollard' ? .003 : .011;
    return { ...item, elevation: onDeck(x, z) ? deckSurfaceY : (groundAt(x, z) ?? -.055) - soilInset };
  });
  placeAssets(group, assets, library);
  const scatter: typeof assets = [];
  const mulch = m.soil.clone() as T.MeshStandardMaterial;
  mulch.name = 'Mulched planting beds';
  const shade = new T.MeshBasicMaterial({ map: makeContactTexture(), color: 0x524b30, transparent: true, opacity: .40, depthWrite: false });
  const bedGeometry = new T.SphereGeometry(1, 19, 10);
  for (const [x, z, rx, rz] of exterior.beds) {
    const base = shape(group, bedGeometry, mulch);
    base.castShadow = false;
    base.scale.set(rx, .038, rz);
    base.position.set(x, -.041, z);
    const count = Math.floor(rx * rz * 9 + 13);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.399 + random() * .35;
      const radius = Math.sqrt(random()) * .93;
      const tx = x + Math.cos(angle) * rx * radius;
      const tz = z + Math.sin(angle) * rz * radius;
      if (tx > w && tx < e && tz > n && tz < s) continue;
      if (exterior.paths.some(([left, north, right, south]) => tx > left - .07 && tx < right + .07 && tz > north - .07 && tz < south + .07)) continue;
      if (footprints.some(([left, north, right, south]) => tx > left - .54 && tx < right + .54 && tz > north - .54 && tz < south + .54)) continue;
      const elevation = groundAt(tx, tz);
      if (elevation === undefined) continue;
      if (i % 3 === 0 && assets.some(({ asset, at }) => (asset === 'broadleaf' || asset === 'flowering-shrub')
        && Math.hypot(at[0] - tx, at[1] - tz) < .60)) continue;
      const name: Exterior = i % 10 === 0 ? 'rocks' : i % 4 === 0 ? 'fern' : 'grass';
      const scale = (.42 + random() * .81) * (name === 'rocks' ? 1.06 : 1);
      scatter.push({ asset: name, at: [tx, tz], angle, scale, elevation });
    }
    const contact = new T.Mesh(horizontalSurface(rx * 2.5, rz * 2.4), shade);
    contact.position.set(x, .001, z);
    group.add(contact);
  }
  const pathClearance = .035;
  function rockPosition(x: number, y: number, z: number, bounds: T.Box3) {
    const overlaps = ([left, north, right, south]: Rect, dx: number, dz: number) =>
      bounds.min.x + dx < right + pathClearance && bounds.max.x + dx > left - pathClearance
      && bounds.min.z + dz < south + pathClearance && bounds.max.z + dz > north - pathClearance;
    const obstructed = exterior.paths.filter((path) => overlaps(path, 0, 0));
    if (!obstructed.length) return new T.Vector3(x, y, z);

    const offsets = obstructed.flatMap(([left, north, right, south]) => [
      [left - pathClearance - bounds.max.x, 0], [right + pathClearance - bounds.min.x, 0],
      [0, north - pathClearance - bounds.max.z], [0, south + pathClearance - bounds.min.z],
    ]);
    offsets.sort(([ax, az], [bx, bz]) => Math.abs(ax) + Math.abs(az) - Math.abs(bx) - Math.abs(bz));
    for (const [dx, dz] of offsets) {
      const tx = x + dx, tz = z + dz;
      const elevation = groundAt(tx, tz);
      if (elevation === undefined || onDeck(tx, tz)) continue;
      if (footprints.some(([left, north, right, south]) =>
        bounds.min.x + dx < right && bounds.max.x + dx > left
        && bounds.min.z + dz < south && bounds.max.z + dz > north)) continue;
      if (exterior.paths.some((path) => overlaps(path, dx, dz))) continue;
      return new T.Vector3(tx, elevation, tz);
    }
  }

  const scattered = new T.Group();
  placeAssets(scattered, scatter, library);
  for (const item of [...scattered.children]) {
    if (item.name !== 'rocks') continue;
    const { x, y, z } = item.position;
    const at = rockPosition(x, y, z, new T.Box3().setFromObject(item, true));
    if (!at) item.removeFromParent();
    else item.position.copy(at);
  }
  group.add(scattered);

  const stones: Parameters<typeof instances>[3][number][] = [];
  const rockTransform = new T.Object3D();
  for (const [x, z, sx, sz] of exterior.boulderClusters) {
    for (let i = 0; i < 6; i++) {
      const size = .19 + random() * .40;
      const tx = x + (random() - .5) * sx * 1.7, tz = z + (random() - .5) * sz * 1.7;
      const elevation = groundAt(tx, tz);
      if (elevation === undefined) continue;
      const dimensions = [size * 1.45, size * (.51 + random() * .35), size] as const;
      const angle = random() * tau, tilt = (random() - .5) * .36;
      const color = new T.Color().setScalar(.57 + random() * .51);
      rockTransform.position.set(tx, elevation, tz);
      rockTransform.scale.set(...dimensions);
      rockTransform.rotation.set(0, angle, tilt);
      rockTransform.updateMatrix();
      const bounds = rockGeometry.boundingBox!.clone().applyMatrix4(rockTransform.matrix);
      const at = rockPosition(tx, elevation, tz, bounds);
      if (!at) continue;
      stones.push({ at: [at.x, at.y + size * .13, at.z], size: dimensions, angle, tilt, color });
    }
  }
  instances(group, rockGeometry, rockMaterial, stones);
  return group;
}
