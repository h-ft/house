import * as T from 'three';

const minimumZoom = .76;
const maximumZoom = 3.65;
const direction = new T.Vector3(10.8, 12.3, 17.8).normalize();
const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), direction).normalize();
const up = new T.Vector3().crossVectors(direction, right).normalize();

type View = { x: number; y: number; zoom: number };
type Pixel = { x: number; y: number };
const home = (): View => ({ x: 0, y: 0, zoom: 1 });

export function makeCamera(host: HTMLElement, requestFrame: () => void, toggleCutaway: () => void) {
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, .1, 105);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const target = home(), now = home();
  const pointers = new Map<number, Pixel>();
  const center = new T.Vector3();
  const siteCenter = new T.Vector3(0, .60, 0).addScaledVector(right, .67).addScaledVector(up, .53);
  let span = 15.4, width = 1, height = 1;
  let dirty = true;

  function resize(w: number, h: number) {
    width = Math.max(w, 1);
    height = Math.max(h, 1);
    const ratio = width / height;
    span = Math.max(16.55, 25.4 / ratio);
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.right = camera.top * ratio;
    camera.left = -camera.right;
    dirty = true;
  }

  function move(x: number, y: number) {
    target.x = T.MathUtils.clamp(target.x + x, -11, 11);
    target.y = T.MathUtils.clamp(target.y + y, -7.5, 7.5);
    requestFrame();
  }

  function pan(dx: number, dy: number) {
    const worldPerPixel = span / (height * target.zoom);
    move(-dx * worldPerPixel, dy * worldPerPixel);
  }

  function zoom(multiplier: number, anchor?: Pixel) {
    const next = T.MathUtils.clamp(target.zoom * multiplier, minimumZoom, maximumZoom);
    if (anchor) {
      const scale = span / height * (1 / target.zoom - 1 / next);
      move((anchor.x - width / 2) * scale, (height / 2 - anchor.y) * scale);
    }
    target.zoom = next;
    requestFrame();
  }

  function reset() {
    Object.assign(target, home());
    requestFrame();
  }

  function midpoint([a, b]: Pixel[]) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  function pixel(event: MouseEvent) {
    const rect = host.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  host.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    zoom(Math.exp(T.MathUtils.clamp(-event.deltaY * factor * .00165, -.44, .44)), pixel(event));
  }, { passive: false });

  host.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    pointers.set(event.pointerId, pixel(event));
    host.setPointerCapture(event.pointerId);
  });

  host.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const next = pixel(event);
    if (pointers.size === 1 && !host.hasAttribute('data-dragging')
      && Math.hypot(next.x - previous.x, next.y - previous.y) < 3) return;
    const before = [...pointers.values()];
    pointers.set(event.pointerId, next);
    host.setAttribute('data-dragging', '');
    if (pointers.size === 1) {
      pan(next.x - previous.x, next.y - previous.y);
    } else {
      const after = [...pointers.values()];
      const oldCenter = midpoint(before), newCenter = midpoint(after);
      const oldDistance = Math.hypot(before[0].x - before[1].x, before[0].y - before[1].y);
      const newDistance = Math.hypot(after[0].x - after[1].x, after[0].y - after[1].y);
      pan(newCenter.x - oldCenter.x, newCenter.y - oldCenter.y);
      if (oldDistance > 1) zoom(newDistance / oldDistance, newCenter);
    }
  });

  function release(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) host.removeAttribute('data-dragging');
  }

  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) host.addEventListener(name, release);

  function onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const offset = event.shiftKey ? 105 : 42;
    switch (event.key) {
      case 'ArrowLeft': pan(offset, 0); break;
      case 'ArrowRight': pan(-offset, 0); break;
      case 'ArrowUp': pan(0, offset); break;
      case 'ArrowDown': pan(0, -offset); break;
      case '+':
      case '=': zoom(1.24); break;
      case '-': zoom(1 / 1.24); break;
      case 'Home': reset(); break;
      case 'r':
      case 'R': if (!event.repeat) toggleCutaway(); break;
      default: return;
    }
    event.preventDefault();
  }

  host.addEventListener('keydown', onKey);

  function update(dt: number) {
    const blend = reduced.matches ? 1 : 1 - Math.exp(-dt * 17);
    let moving = false;
    for (const key of ['x', 'y', 'zoom'] as const) {
      const diff = target[key] - now[key];
      if (Math.abs(diff) > .0008) {
        now[key] += diff * blend;
        moving = true;
      } else if (diff !== 0) {
        now[key] = target[key];
        dirty = true;
      }
    }
    if (!dirty && !moving) return { changed: false, moving };

    center.copy(siteCenter).addScaledVector(right, now.x).addScaledVector(up, now.y);
    camera.position.copy(center).addScaledVector(direction, 35);
    camera.lookAt(center);
    camera.zoom = now.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dirty = false;
    return { changed: true, moving: moving && !reduced.matches };
  }

  return {
    camera, resize, update, zoom, reset,
    zoomState: () => ({ canIn: target.zoom < maximumZoom, canOut: target.zoom > minimumZoom }),
    snapshot: () => ({ ...now }),
  };
}
