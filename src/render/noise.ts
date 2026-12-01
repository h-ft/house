function lattice(x: number, y: number, seed: number) {
  let hash = Math.imul(x + seed * 37, 0x85ebca6b) ^ Math.imul(y - seed * 19, 0xc2b2ae35);
  hash = Math.imul(hash ^ (hash >>> 13), 0x27d4eb2d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 4294967295;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const wrap = (value: number, period: number) => period ? ((value % period) + period) % period : value;

export function noise(x: number, y: number, seed: number, periodX = 0, periodY = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(x - ix), fy = smooth(y - iy);
  const left = wrap(ix, periodX), right = wrap(ix + 1, periodX);
  const top = wrap(iy, periodY), bottom = wrap(iy + 1, periodY);
  return mix(mix(lattice(left, top, seed), lattice(right, top, seed), fx),
    mix(lattice(left, bottom, seed), lattice(right, bottom, seed), fx), fy);
}
