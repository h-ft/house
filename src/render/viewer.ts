import * as T from 'three';
import type { Property } from '../model/types';
import { makeCamera } from './camera';
import { batchStatic } from './geometry';
import { makeBuilding } from './house';
import { createMaterials, makeEnvironment } from './materials';
import { makeGarden } from './plants';
import { makePool } from './pool';
import { makePatio, makeTerrain } from './terrain';

type FrameStats = { timestamp: number; calls: number; triangles: number; cpuMs: number; frameMs: number };

const lighting = {
  day: {
    sun: { color: 0xffc18c, intensity: 2.85, position: [-8.7, 5.6, 9.4] },
    sky: { color: 0xcbd9ee, ground: 0x8c745e, intensity: .71 },
    bounce: { color: 0xf7e3da, intensity: .20 },
    environment: .55,
    diffuser: 1.4,
    fixtures: { indoor: 1, outdoor: 1, outdoorRange: 1 },
  },
  dusk: {
    sun: { color: 0xffa15f, intensity: 1.85, position: [-10, 3.1, 11.5] },
    sky: { color: 0x9eb8ff, ground: 0x625d7b, intensity: .57 },
    bounce: { color: 0x9cadf0, intensity: .19 },
    environment: .39,
    diffuser: 1.8,
    fixtures: { indoor: 1.18, outdoor: 2.45, outdoorRange: 1.55 },
  },
} as const;

export type LightingPreset = keyof typeof lighting;

export function makeViewer(
  host: HTMLElement, property: Property,
  onCutaway: (active: boolean) => void,
  onZoomLimits: (limits: { canIn: boolean; canOut: boolean }) => void,
  onContext: (lost: boolean) => void,
  onReady: () => void,
  diagnostics: boolean,
) {
  const compact = matchMedia('(max-width: 600px), (pointer: coarse)').matches;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.55 : 1.85));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new T.Scene();
  const sun = new T.DirectionalLight();
  let preset: LightingPreset = 'dusk';
  const environments = new Map<LightingPreset, T.WebGLRenderTarget>();
  function setEnvironment() {
    let target = environments.get(preset);
    if (!target) {
      const environment = makeEnvironment(sun.position, preset === 'dusk');
      const pmrem = new T.PMREMGenerator(renderer);
      target = pmrem.fromEquirectangular(environment);
      environments.set(preset, target);
      environment.dispose();
      pmrem.dispose();
    }
    scene.environment = target.texture;
    scene.environmentIntensity = lighting[preset].environment;
  }

  sun.castShadow = true;
  sun.shadow.mapSize.set(compact ? 1536 : 3072, compact ? 1536 : 3072);
  Object.assign(sun.shadow.camera, { left: -13.2, right: 13.2, top: 9, bottom: -9, near: .1, far: 33 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .021;
  sun.shadow.bias = -.00015;
  sun.shadow.radius = 2.7;
  const sky = new T.HemisphereLight();
  const bounce = new T.DirectionalLight();
  bounce.position.set(4, 2.4, 8);
  scene.add(sun, sky, bounce);

  const m = createMaterials();
  const { exterior, terrain } = property;
  const terrainModel = makeTerrain(terrain, exterior.pool);
  const patio = makePatio(exterior, m, terrain.seed, terrainModel.heightAt);
  batchStatic(patio);
  const pool = makePool(exterior.pool, m, compact);
  const footprint = property.buildings.flatMap(({ floors }) => floors[0]?.rooms.map(({ surface }) => surface.bounds) ?? []);
  const garden = makeGarden(exterior, m, terrain.seed, terrainModel.heightAt, footprint);
  const buildings = property.buildings.map((building) => makeBuilding(building, m));
  batchStatic(garden);
  for (const { structure, shell } of buildings) {
    batchStatic(structure);
    batchStatic(shell);
  }
  scene.add(terrainModel.group, patio, pool.group, garden, ...buildings.map(({ group }) => group));

  const fixtures: { light: T.PointLight; intensity: number; distance: number; outdoors: boolean }[] = [];
  for (const root of [garden, ...buildings.map(({ group }) => group)]) {
    root.traverse((object) => {
      if (!(object instanceof T.PointLight)) return;
      fixtures.push({ light: object, intensity: object.intensity, distance: object.distance, outdoors: root === garden });
    });
  }

  let waiting = false, cutaway = false, dirty = true, updateShadows = true, contextLost = false;
  let lastFrame = 0, ready = false;
  const frames: FrameStats[] = [];
  const camera = makeCamera(host, requestFrame, toggleCutaway);
  applyLighting();

  function applyLighting() {
    const level = lighting[preset];
    sun.color.setHex(level.sun.color);
    sun.intensity = level.sun.intensity;
    sun.position.fromArray(level.sun.position);
    sky.color.setHex(level.sky.color);
    sky.groundColor.setHex(level.sky.ground);
    sky.intensity = level.sky.intensity;
    bounce.color.setHex(level.bounce.color);
    bounce.intensity = level.bounce.intensity;
    m.lamp.emissiveIntensity = level.diffuser;
    for (const { light, intensity, distance, outdoors } of fixtures) {
      light.intensity = intensity * (outdoors ? level.fixtures.outdoor : level.fixtures.indoor);
      light.distance = outdoors ? distance * level.fixtures.outdoorRange : distance;
    }
    setEnvironment();
    pool.setLighting(sun.position, preset === 'dusk');
  }

  function setLighting(next: LightingPreset) {
    if (contextLost || next === preset) return;
    preset = next;
    applyLighting();
    updateShadows = dirty = true;
    requestFrame();
  }

  function requestFrame() {
    if (waiting || contextLost) return;
    waiting = true;
    requestAnimationFrame(render);
  }

  function toggleCutaway() {
    if (contextLost) return;
    cutaway = !cutaway;
    buildings.forEach(({ shell }) => { shell.visible = !cutaway; });
    onCutaway(cutaway);
    updateShadows = dirty = true;
    requestFrame();
  }

  function render(timestamp: number) {
    waiting = false;
    if (contextLost) return;
    const interval = timestamp - lastFrame;
    const view = camera.update(Math.min(.05, (interval || 16) / 1000));
    lastFrame = timestamp;
    if (dirty || view.changed) {
      const start = performance.now();
      renderer.info.reset();
      if (updateShadows) {
        renderer.shadowMap.needsUpdate = true;
        renderer.render(scene, camera.camera);
        updateShadows = false;
      }
      pool.reflect(renderer, scene, camera.camera);
      renderer.render(scene, camera.camera);
      dirty = false;
      if (diagnostics) {
        frames.push({ timestamp, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, cpuMs: performance.now() - start, frameMs: interval });
        if (frames.length > 240) frames.shift();
      }
    }
    if (!ready) {
      ready = true;
      onReady();
    }
    onZoomLimits(camera.zoomState());
    if (view.moving) requestFrame();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.resize(width, height);
    dirty = true;
    requestFrame();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextLost = true;
    onContext(true);
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    for (const target of environments.values()) target.dispose();
    environments.clear();
    setEnvironment();
    dirty = updateShadows = true;
    onContext(false);
    requestFrame();
  });

  return {
    zoomIn: () => camera.zoom(1.28),
    zoomOut: () => camera.zoom(1 / 1.28),
    reset: camera.reset,
    toggleCutaway,
    setLighting,
    readDiagnostics: () => ({
      ...camera.snapshot(), cutaway, preset, frames: frames.slice(),
      drawingBuffer: renderer.getDrawingBufferSize(new T.Vector2()).toArray(),
    }),
  };
}
