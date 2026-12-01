import * as T from 'three';
import type { Building, FloorSurface, LightSpec, Opening, Roof, Surface, Wall } from '../model/types';
import { box, cylinder, horizontalSurface, instances, placeAssets, rng, shape } from './geometry';
import type { Palette } from './geometry';
import { furnitureLibrary } from './furniture';
import { makeContactTexture } from './materials';

export function makeOpeningInsert(spec: Opening, materials: Palette<Surface>) {
  const { width, height, kind } = spec;
  const group = new T.Group();
  group.name = kind;
  if (kind === 'passage') return group;
  const frame = .063;
  for (const side of [-1, 1]) {
    box(group, materials.metal, side * (width - frame) / 2, 0, 0, frame, height, .144);
    box(group, materials.metal, 0, side * (height - frame) / 2, 0, width, frame, .144);
  }

  if (kind === 'entry-door') {
    box(group, materials.oak, 0, 0, 0, width - .13, height - .13, .085);
    for (let i = 0; i < 7; i++) {
      box(group, materials.slats, (i - 3) * width * .109, 0, -.054, width * .078, height - .14, .024);
    }
    box(group, materials.brass, width * .29, .10, -.092, .025, .38, .038, .009);
    return group;
  }

  const panels = Math.max(1, Math.round(spec.panels ?? 1));
  const panel = width / panels;
  for (let i = 0; i < panels; i++) {
    const middle = (i + .5) * panel - width / 2;
    const track = (i % 2) * .03 - .015;
    const glass = shape(group, new T.PlaneGeometry(panel - .045, height - .10), materials.glass);
    glass.position.set(middle, 0, track);
    glass.castShadow = false;
    if (i > 0) box(group, materials.metal, middle - panel / 2, 0, track, .061, height - .08, .074);
    if (kind === 'sliding-door' && i === panels - 1) {
      const handleX = middle - panel * .38;
      box(group, materials.brass, handleX, -.10, track + .056, .019, .21, .029, .006);
      box(group, materials.brass, handleX, -.10, track - .046, .018, .19, .024, .006);
    }
  }
  return group;
}

export function makeWall(wall: Wall, floorY: number, floorHeight: number, materials: Palette<Surface>) {
  const group = new T.Group();
  group.name = 'Wall';
  const dx = wall.to[0] - wall.from[0], dz = wall.to[1] - wall.from[1];
  const length = Math.hypot(dx, dz);
  const height = wall.height ?? floorHeight;
  const thick = wall.thickness ?? (wall.material === 'stone' ? .25 : .165);
  group.position.set(wall.from[0], floorY, wall.from[1]);
  group.rotation.y = -Math.atan2(dz, dx);
  function infill(start: number, bottom: number, end: number, top: number) {
    if (end - start < .008 || top - bottom < .008) return;
    box(group, materials[wall.material], (start + end) / 2, (top + bottom) / 2, 0, end - start, top - bottom, thick);
    if (wall.material === 'slats' && top - bottom > 2) {
      for (let x = start + .06; x < end - .035; x += .135) {
        box(group, materials.oak, x, (top + bottom) / 2, thick / 2, .057, top - bottom, .046, .008);
      }
    }
    if (bottom === 0) {
      box(group, materials.teak, (start + end) / 2, .043, -thick / 2 - .01, end - start, .075, .021);
    }
  }
  let previous = 0;
  for (const spec of [...(wall.openings ?? [])].sort((a, b) => a.offset - b.offset)) {
    const end = spec.offset + spec.width;
    infill(previous, 0, spec.offset, height);
    infill(spec.offset, 0, end, spec.sill);
    infill(spec.offset, spec.sill + spec.height, end, height);
    const insert = makeOpeningInsert(spec, materials);
    insert.position.set(spec.offset + spec.width / 2, spec.sill + spec.height / 2, 0);
    group.add(insert);
    previous = end;
  }
  infill(previous, 0, length, height);
  return group;
}

export function makeRoofSection(roof: Roof, m: Palette<Surface>) {
  const group = new T.Group();
  group.name = roof.style === 'gable' ? 'Gable roof' : 'Flat roof';
  const [w, n, e, s] = roof.bounds;
  const x = (w + e) / 2, z = (n + s) / 2;
  const width = e - w, depth = s - n;
  if (roof.style === 'flat') {
    box(group, m.teak, x, roof.eave - .09, z, width - .09, .13, depth - .09);
    box(group, m.plaster, x, roof.eave + .011, z, width, .19, depth, .025);
    box(group, m.roof, x, roof.eave + .124, z, width - .18, .035, depth - .18, .012);
    for (const side of [-1, 1]) {
      box(group, m[roof.material], x + side * (width - .13) / 2, roof.eave + roof.rise, z, .135, .16, depth, .022);
      box(group, m[roof.material], x, roof.eave + roof.rise, z + side * (depth - .13) / 2, width, .16, .135, .022);
    }
    return group;
  }

  const angle = Math.atan2(roof.rise, depth / 2);
  const slope = Math.hypot(roof.rise, depth / 2);
  for (const side of [-1, 1]) {
    const face = new T.Group();
    face.name = side < 0 ? 'North slope' : 'South slope';
    const middle = z + side * depth * .25;
    const y = roof.eave + roof.rise / 2;
    box(face, m.teak, x, y - .08, middle, width - .09, .16, slope).rotation.x = side * angle;
    box(face, m[roof.material], x, y + .024, middle, width, .102, slope + .05, .01).rotation.x = side * angle;
    const seams = Math.max(1, Math.round(width / .279));
    for (let i = 0; i <= seams; i++) {
      const seamX = w + .032 + (width - .064) * i / seams;
      box(face, m.roof, seamX, y + .096, middle, .026, .049, slope + .014).rotation.x = side * angle;
      if (i % 2 === 0) {
        box(face, m.oak, seamX, y - .174, middle, .065, .078, slope - .09).rotation.x = side * angle;
      }
    }
    box(face, m.metal, x, roof.eave - .022, z + side * depth * .5, width + .09, .156, .12, .014);
    group.add(face);
  }
  box(group, m.roof, x, roof.eave + roof.rise + .073, z, width + .07, .08, .19, .028);

  for (const side of [-1, 1]) {
    const end = x + side * (width / 2 - .53);
    const gable = new T.Shape().moveTo(-depth / 2 + .28, 0).lineTo(depth / 2 - .28, 0)
      .lineTo(0, roof.rise - .04).closePath();
    const geo = new T.ExtrudeGeometry(gable, { depth: .078, bevelEnabled: false }).rotateY(Math.PI / 2);
    shape(group, geo, m.slats).position.set(end - .039, roof.eave - .15, z);
    for (let zz = z - depth / 2 + .38; zz < z + depth / 2 - .36; zz += .128) {
      const h = (1 - Math.abs(zz - z) / (depth / 2 - .12)) * roof.rise;
      box(group, m.oak, end + side * .048, roof.eave - .125 + h / 2, zz, .088, h, .071, .006);
    }
  }
  return group;
}

export function makeFloorSurface(surface: FloorSurface, base: number, m: Palette<Surface>) {
  const group = new T.Group();
  group.name = 'Floor surface';
  const [w, n, e, s] = surface.bounds;
  box(group, m.plaster, (w + e) / 2, base - .145, (n + s) / 2, e - w, .28, s - n, .012);
  const tile = surface.pattern === 'tile';
  if (!tile) {
    const subfloor = box(group, m.teak, (w + e) / 2, base - .016, (n + s) / 2, e - w, .024, s - n);
    subfloor.castShadow = false;
  }
  const rows = Math.ceil((s - n) / (tile ? .67 : .16));
  const cols = Math.ceil((e - w) / (tile ? .67 : 1.53));
  const dz = (s - n) / rows, dx = (e - w) / cols;
  const gap = tile ? .012 : .008;
  const random = rng(Math.round((w * 59 + n * 127 + e * 191 + s * 251) * 100));
  const entries: Parameters<typeof instances>[3][number][] = [];
  for (let row = 0; row < rows; row++) {
    const split = tile ? 0 : (row % 3) * dx / 3;
    const stops = [w, ...Array.from({ length: cols }, (_, i) => w + dx * i + split).filter((x) => x > w + .01), e];
    for (let col = 1; col < stops.length; col++) {
      const start = stops[col - 1], end = stops[col];
      entries.push({
        at: [(start + end) / 2, base - .027, n + (row + .5) * dz],
        size: [end - start - gap, .054, dz - gap],
        color: new T.Color().setScalar(.82 + random() * .24),
      });
    }
  }
  instances(group, new T.BoxGeometry(), m[surface.material], entries, false);
  return group;
}

function lighting(parent: T.Group, fixtures: T.Group, spec: LightSpec, base: number, m: Palette<Surface>) {
  const [x, z] = spec.at;
  const y = base + spec.y;
  // Broad falloff approximates reflected light below small, modeled fixtures.
  const light = new T.PointLight(0xffbd81, spec.power, spec.radius, 1.82);
  light.position.set(x, y - .16, z + (spec.kind === 'sconce' ? .24 : 0));
  parent.add(light);
  if (spec.kind === 'recessed') {
    cylinder(fixtures, m.metal, x, y + .005, z, .101, .103, .036, 18).castShadow = false;
    cylinder(fixtures, m.lamp, x, y - .015, z, .071, .071, .015, 18).castShadow = false;
  } else if (spec.kind === 'pendant') {
    for (const dx of [-.31, .31]) {
      cylinder(fixtures, m.metal, x + dx, y + .52, z, .008, .008, .84, 7);
      cylinder(fixtures, m.teak, x + dx, y + .03, z, .086, .156, .207, 21);
      cylinder(fixtures, m.lamp, x + dx, y - .063, z, .128, .128, .022, 21).castShadow = false;
    }
  } else {
    box(parent, m.brass, x, y, z, .205, .34, .10, .027);
    box(parent, m.lamp, x, y, z + .062, .156, .257, .054, .019).castShadow = false;
  }
}

export function makeBuilding(building: Building, materials: Palette<Surface>) {
  const group = new T.Group();
  group.name = building.id;
  const cut = new T.Group();
  cut.name = 'Roof and cutaway walls';
  const solid = new T.Group();
  solid.name = 'House structure and furniture';
  const library = furnitureLibrary(materials);
  const contact = new T.MeshBasicMaterial({ color: 0x51372b, map: makeContactTexture(), transparent: true, opacity: .27, depthWrite: false });
  for (const floor of building.floors) {
    for (const room of floor.rooms) {
      const roomGroup = new T.Group();
      roomGroup.name = room.name;
      roomGroup.add(makeFloorSurface(room.surface, floor.elevation, materials));
      placeAssets(roomGroup, room.furniture, library, floor.elevation);
      room.furniture.forEach((item) => {
        if (!['sofa', 'bed', 'island', 'dining-table', 'armchair'].includes(item.asset)) return;
        const wide = item.asset === 'sofa' || item.asset === 'bed';
        const shadow = new T.Mesh(horizontalSurface(wide ? 2.5 : 1.5, item.asset === 'bed' ? 2.4 : 1.17), contact);
        shadow.position.set(item.at[0], floor.elevation + .009, item.at[1]);
        roomGroup.add(shadow);
      });
      for (const lamp of room.lights ?? []) lighting(roomGroup, cut, lamp, floor.elevation, materials);
      solid.add(roomGroup);
    }
    for (const wall of floor.walls) {
      const built = makeWall(wall, floor.elevation, floor.height, materials);
      (wall.cutaway ? cut : solid).add(built);
    }
  }
  for (const roof of building.roofs) cut.add(makeRoofSection(roof, materials));
  for (const { bounds: [w, n, e, s], height, material } of building.landings) {
    const base = -.12;
    box(solid, materials[material], (w + e) / 2, (height + base) / 2, (n + s) / 2, e - w, height - base, s - n, .018);
  }
  group.add(solid, cut);
  return { group, structure: solid, shell: cut };
}
