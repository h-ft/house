import * as T from 'three';
import type { Rect, Surface } from '../model/types';
import { batchStatic, box, cylinder, rod } from './geometry';
import type { Palette } from './geometry';

export function makePool(bounds: Rect, m: Palette<Surface>, compact: boolean) {
  const group = new T.Group();
  group.name = 'Swimming pool';
  const [west, north, east, south] = bounds;
  const x = (west + east) / 2, z = (north + south) / 2;
  const width = east - west, depth = south - north;
  const waterY = .107;
  box(group, m.poolTile, x, -.92, z, width, .13, depth);
  for (const edge of [west, east]) {
    box(group, m.poolTile, edge, -.366, z, .15, 1.09, depth + .15);
    box(group, m.marble, edge, .212, z, .23, .128, depth + .23, .017);
  }
  for (const edge of [north, south]) {
    box(group, m.poolTile, x, -.366, edge, width, 1.09, .15);
    box(group, m.marble, x, .212, edge, width - .22, .128, .23, .017);
  }
  for (let i = 0; i < 3; i++) {
    box(group, m.poolTile, east - .22 - i * .218, -.441 - i * .21, z - .24, .325, .657 - i * .13, depth - .63, .018);
    box(group, m.marble, east - .22 - i * .218, -.10 - i * .274, z - .24, .335, .051, depth - .63, .013);
  }
  for (const offset of [-.23, .23]) {
    const railZ = z + .48 + offset;
    const hoop = new T.CatmullRomCurve3([
      new T.Vector3(west - .24, .22, railZ), new T.Vector3(west - .23, .65, railZ),
      new T.Vector3(west - .02, .74, railZ), new T.Vector3(west + .27, .58, railZ),
      new T.Vector3(west + .35, -.58, railZ),
    ]);
    const tube = new T.Mesh(new T.TubeGeometry(hoop, 18, .026, 8, false), m.brass);
    tube.castShadow = true;
    group.add(tube);
    cylinder(group, m.brass, west - .24, .226, railZ, .065, .065, .019, 15);
  }
  for (const y of [-.19, -.44]) {
    rod(group, m.brass, new T.Vector3(west + .335, y, z + .25), new T.Vector3(west + .335, y, z + .71), .021);
  }
  for (const offset of [-1.8, 1.8]) {
    const lamp = cylinder(group, m.lamp, x + offset, -.27, north + .079, .082, .083, .019, 18);
    lamp.rotation.x = Math.PI / 2;
    lamp.castShadow = false;
  }
  batchStatic(group);

  const target = new T.WebGLRenderTarget(compact ? 384 : 896, compact ? 256 : 576, { type: T.HalfFloatType });
  const reflectionMatrix = new T.Matrix4();
  const surface = new T.ShaderMaterial({
    name: 'Pool water',
    transparent: true,
    depthWrite: false,
    uniforms: {
      reflection: { value: target.texture },
      reflectionMatrix: { value: reflectionMatrix },
      sun: { value: new T.Vector3() },
      deepColor: { value: new T.Vector3() },
      skyColor: { value: new T.Vector3() },
      glintColor: { value: new T.Vector3() },
      glintStrength: { value: new T.Vector2() },
      mirrorStrength: { value: .23 },
    },
    vertexShader: /* glsl */ `
      uniform mat4 reflectionMatrix;
      varying vec3 vWorld;
      varying vec4 vReflected;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.0);
        vWorld = p.xyz;
        vReflected = reflectionMatrix * p;
        gl_Position = projectionMatrix * viewMatrix * p;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D reflection;
      uniform vec3 sun;
      uniform vec3 deepColor;
      uniform vec3 skyColor;
      uniform vec3 glintColor;
      uniform vec2 glintStrength;
      uniform float mirrorStrength;
      varying vec3 vWorld;
      varying vec4 vReflected;

      float waves(vec2 p) {
        return sin(p.x * 12.0 + sin(p.y * 7.0) * 1.6)
             + sin(dot(p, vec2(10.4, -14.4))) * 0.58
             + cos(p.y * 24.5 + sin(p.x * 7.7) * 2.0) * 0.38;
      }

      void main() {
        vec2 p = vWorld.xz;
        float wave = waves(p);
        vec2 slope = vec2(waves(p + vec2(0.025, 0.0)) - wave, waves(p + vec2(0.0, 0.025)) - wave);
        vec3 normal = normalize(vec3(-slope.x * 0.22, 1.0, -slope.y * 0.22));
        vec2 lookup = vReflected.xy / vReflected.w * 0.5 + 0.5 + slope * 0.006;
        vec4 mirror = texture2D(reflection, clamp(lookup, vec2(0.002), vec2(0.998)));
        vec3 viewDirection = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
        float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 3.0);
        float sheen = pow(max(dot(normal, normalize(viewDirection + sun)), 0.0), 13.0);
        float glint = pow(max(0.0, sin(wave * 1.6 + p.y * 9.0)), 11.0);
        vec3 reflections = mix(skyColor, mirror.rgb, mirror.a);
        vec3 water = mix(deepColor, reflections, 0.15 + fresnel * 0.44 + mirror.a * mirrorStrength);
        water += glintColor * (sheen * glintStrength.x + glint * glintStrength.y);
        gl_FragColor = vec4(water, 0.48 + fresnel * 0.43 + mirror.a * 0.19);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const water = new T.Mesh(new T.PlaneGeometry(width - .125, depth - .125), surface);
  water.rotation.x = -Math.PI / 2;
  water.position.set(x, waterY, z);
  water.renderOrder = 2;
  group.add(water);

  const virtualCamera = new T.OrthographicCamera();
  const looking = new T.Vector3();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -waterY);
  const clip = [plane];
  const viewProjection = new T.Matrix4();
  const frustum = new T.Frustum();
  const surfaceBounds = new T.Box3(
    new T.Vector3(west, waterY, north), new T.Vector3(east, waterY, south),
  );

  function setLighting(sunPosition: T.Vector3, dusk: boolean) {
    const uniforms = surface.uniforms;
    uniforms.sun.value.copy(sunPosition).normalize();
    uniforms.deepColor.value.fromArray(dusk ? [.018, .11, .145] : [.025, .236, .224]);
    uniforms.skyColor.value.fromArray(dusk ? [.20, .23, .35] : [.44, .50, .55]);
    uniforms.glintColor.value.fromArray(dusk ? [.88, .43, .25] : [.72, .58, .46]);
    uniforms.glintStrength.value.fromArray(dusk ? [.07, .010] : [.11, .031]);
    uniforms.mirrorStrength.value = dusk ? .19 : .23;
  }

  function reflect(renderer: T.WebGLRenderer, scene: T.Scene, source: T.OrthographicCamera) {
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(source.projectionMatrix, source.matrixWorldInverse));
    if (!frustum.intersectsBox(surfaceBounds)) return;
    virtualCamera.left = source.left;
    virtualCamera.right = source.right;
    virtualCamera.top = source.top;
    virtualCamera.bottom = source.bottom;
    virtualCamera.near = source.near;
    virtualCamera.far = source.far;
    virtualCamera.zoom = source.zoom;
    virtualCamera.updateProjectionMatrix();
    virtualCamera.position.copy(source.position);
    virtualCamera.position.y = waterY * 2 - source.position.y;
    source.getWorldDirection(looking);
    looking.y *= -1;
    virtualCamera.up.set(0, -1, 0);
    virtualCamera.lookAt(looking.add(virtualCamera.position));
    virtualCamera.updateMatrixWorld();
    reflectionMatrix.multiplyMatrices(virtualCamera.projectionMatrix, virtualCamera.matrixWorldInverse);

    const previousTarget = renderer.getRenderTarget();
    const previousClipping = renderer.clippingPlanes;
    water.visible = false;
    renderer.clippingPlanes = clip;
    renderer.setRenderTarget(target);
    try {
      renderer.render(scene, virtualCamera);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.clippingPlanes = previousClipping;
      water.visible = true;
    }
  }

  return { group, reflect, setLighting };
}
