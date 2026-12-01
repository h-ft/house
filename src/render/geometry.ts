import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Placement } from '../model/types';

export type Palette<K extends string> = Record<K, T.Material>;
export type AssetLibrary<K extends string> = Record<K, (seed: number) => T.Group>;

const unitBox = new T.BoxGeometry();
const roundBoxes = new Map<string, T.BufferGeometry>();
const cylinders = new Map<string, T.BufferGeometry>();
const dummy = new T.Object3D();

export function rng(seed: number) {
  let state = seed | 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return (state >>> 0) / 4294967296;
  };
}

export function box(
  group: T.Object3D, material: T.Material,
  x: number, y: number, z: number, w: number, h: number, d: number, radius = 0,
) {
  let geometry: T.BufferGeometry = unitBox;
  if (radius > 0) {
    const key = [w, h, d, radius].join();
    geometry = roundBoxes.get(key) ?? new RoundedBoxGeometry(w, h, d, radius >= .045 ? 2 : 1, radius);
    roundBoxes.set(key, geometry);
  }
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (radius === 0) mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

export function cylinder(
  parent: T.Object3D, material: T.Material,
  x: number, y: number, z: number, r1: number, r2: number, h: number, sides = 20,
) {
  const key = [r1, r2, h, sides].join();
  const geometry = cylinders.get(key) ?? new T.CylinderGeometry(r1, r2, h, sides);
  cylinders.set(key, geometry);
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function rod(parent: T.Object3D, material: T.Material, start: T.Vector3, end: T.Vector3, r: number, r2 = r, sides = 9) {
  const axis = end.clone().sub(start);
  const center = start.clone().addScaledVector(axis, .5);
  const mesh = cylinder(parent, material, center.x, center.y, center.z, r2, r, axis.length(), sides);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
  return mesh;
}

export function shape(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material) {
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function placeAssets<K extends string>(
  parent: T.Object3D, placements: readonly Placement<K>[], library: AssetLibrary<K>, elevation = 0,
) {
  placements.forEach(({ at, asset, angle = 0, scale = 1, elevation: lift = 0 }, index) => {
    const item = library[asset](index + 241);
    item.position.set(at[0], elevation + lift, at[1]);
    item.rotation.y = angle;
    item.scale.setScalar(scale);
    item.name = asset;
    parent.add(item);
  });
}

type Instance = { at: readonly [number, number, number]; size: readonly [number, number, number]; angle?: number; tilt?: number; color?: T.Color };

export function instances(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, entries: readonly Instance[], castShadow = true) {
  if (entries.length === 0) return;
  const mesh = new T.InstancedMesh(geometry, material, entries.length);
  entries.forEach(({ at, size, angle = 0, tilt = 0, color }, index) => {
    dummy.position.set(...at);
    dummy.scale.set(...size);
    dummy.rotation.set(0, angle, tilt);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (color) mesh.setColorAt(index, color);
  });
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

export function batchStatic(group: T.Group) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert();
  const batches = new Map<string, { meshes: T.Mesh[]; material: T.Material }>();
  group.traverse((node) => {
    if (!(node instanceof T.Mesh) || node instanceof T.InstancedMesh || Array.isArray(node.material) || node.material.transparent || node.userData.noBatch) return;
    const key = [node.material.id, +node.castShadow, +node.receiveShadow, Object.keys(node.geometry.attributes).sort().join()].join(':');
    const batch = batches.get(key) ?? { meshes: [] as T.Mesh[], material: node.material };
    batch.meshes.push(node);
    batches.set(key, batch);
  });
  for (const { meshes, material } of batches.values()) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => {
      const geo: T.BufferGeometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    });
    const merged = mergeGeometries(geometries);
    geometries.forEach((geometry) => geometry.dispose());
    if (!merged) continue;
    const batch = new T.Mesh(merged, material);
    batch.castShadow = meshes[0].castShadow;
    batch.receiveShadow = meshes[0].receiveShadow;
    batch.name = 'Batch ' + material.name;
    meshes.forEach((mesh) => mesh.removeFromParent());
    group.add(batch);
  }
}

export function horizontalSurface(width: number, depth: number) {
  return new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
}
