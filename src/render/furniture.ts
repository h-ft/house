import * as T from 'three';
import type { Furniture, Surface } from '../model/types';
import { box, cylinder, rod, shape } from './geometry';
import type { AssetLibrary, Palette } from './geometry';
import { pottedPlant } from './plants';

export function furnitureLibrary(m: Palette<Surface>): AssetLibrary<Furniture> {
  const enamel = new T.MeshStandardMaterial({ color: 0xe7dfcc, roughness: .27, name: 'Glazed porcelain' });
  const black = new T.MeshStandardMaterial({ color: 0x242820, roughness: .37, name: 'Appliance glass' });
  const mirror = new T.MeshStandardMaterial({ color: 0xb5c1b4, metalness: .84, roughness: .19, name: 'Mirror' });
  const olive = new T.MeshStandardMaterial({ color: 0x9a8a56, roughness: .9, name: 'Pattern ochre' });
  const felt = new T.MeshStandardMaterial({ color: 0x978469, roughness: 1, name: 'Natural jute' });
  const picture = new T.MeshStandardMaterial({ color: 0x63735a, roughness: .91, name: 'Artwork' });
  const darkClay = new T.MeshStandardMaterial({ color: 0x633f2d, roughness: .87, name: 'Terracotta glaze' });

  const object = (build: (item: T.Group) => void) => () => {
    const item = new T.Group();
    build(item);
    return item;
  };

  function feet(item: T.Group, w: number, d: number, h: number, material = m.teak) {
    for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) {
      cylinder(item, material, x, h / 2, z, .032, .023, h, 9);
    }
  }

  function faucet(item: T.Group, x: number, y: number, z: number) {
    const end = new T.Vector3(x, y + .17, z + .15);
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(x, y, z), new T.Vector3(x, y + .20, z),
      new T.Vector3(x, y + .23, z + .11), end,
    ]);
    shape(item, new T.TubeGeometry(curve, 15, .014, 7, false), m.brass);
    cylinder(item, m.brass, x, y + .008, z, .031, .032, .018, 10);
  }

  return {
    sofa: object((item) => {
      feet(item, 2.32, .65, .14);
      box(item, m.teak, 0, .17, 0, 2.61, .075, .93, .025);
      box(item, m.fabric, 0, .27, 0, 2.64, .19, .99, .071);
      box(item, m.fabric, 0, .56, -.386, 2.62, .53, .24, .09).rotation.x = -.12;
      for (const x of [-.80, 0, .80]) {
        box(item, m.linen, x, .408, .055, .785, .16, .70, .073);
        box(item, m.fabric, x, .655, -.275, .773, .41, .195, .084).rotation.x = -.11;
      }
      for (const x of [-1.24, 1.24]) box(item, m.linen, x, .51, .04, .22, .35, .91, .10);
      const pillow = box(item, m.olive, -.96, .635, -.04, .37, .36, .13, .061);
      pillow.rotation.set(-.34, -.12, .24);
      box(item, m.fabric, -.52, .622, -.071, .29, .31, .12, .060).rotation.set(-.37, .12, -.21);
      box(item, m.clay, .95, .62, -.025, .37, .31, .12, .055).rotation.set(-.38, .19, -.17);
      box(item, m.olive, .98, .491, .27, .29, .035, .30, .015).rotation.y = .075;
      box(item, m.olive, .971, .408, .413, .289, .167, .026, .012).rotation.z = -.026;
      for (let i = 0; i < 10; i++) {
        box(item, m.fabric, .845 + i * .028, .318, .422, .008, .038, .009);
      }
    }),
    'coffee-table': object((item) => {
      const base = cylinder(item, m.teak, 0, .17, 0, .29, .34, .34);
      base.scale.z = .72;
      const top = cylinder(item, m.marble, 0, .367, 0, .63, .62, .071, 36);
      top.scale.z = .61;
      box(item, m.olive, .21, .415, .005, .30, .032, .22, .006).rotation.y = -.31;
      box(item, m.linen, .20, .438, .003, .26, .023, .19, .006).rotation.y = -.47;
      cylinder(item, m.clay, -.23, .45, -.02, .095, .071, .077);
      cylinder(item, darkClay, -.23, .491, -.02, .074, .074, .007);
    }),
    armchair: object((item) => {
      feet(item, .59, .61, .23);
      box(item, m.teak, 0, .245, 0, .69, .085, .70, .04);
      box(item, m.olive, 0, .335, .027, .64, .17, .67, .072);
      box(item, m.olive, 0, .574, -.261, .64, .47, .15, .064).rotation.x = -.23;
      for (const x of [-.36, .36]) {
        box(item, m.teak, x, .55, -.02, .06, .055, .71, .019);
        box(item, m.teak, x, .398, .267, .043, .28, .048);
      }
      box(item, m.linen, .09, .52, -.11, .275, .24, .092, .042).rotation.set(-.27, .14, -.17);
    }),
    rug: object((item) => {
      box(item, felt, 0, .015, 0, 3.22, .028, 2.09, .012);
      box(item, m.fabric, 0, .031, 0, 3.02, .009, 1.91);
      for (const sign of [-1, 1]) {
        for (const offset of [0, .053]) {
          box(item, olive, sign * (1.43 - offset), .037, 0, .018, .003, 1.87);
          box(item, olive, 0, .037, sign * (.90 - offset), 2.88, .003, .018);
        }
        for (let i = 0; i < 28; i++) {
          box(item, m.linen, sign * 1.65, .007, -.96 + i * .07, .09, .008, .026);
        }
      }
    }),
    'dining-table': object((item) => {
      for (const x of [-.53, .53]) {
        box(item, m.teak, x, .37, 0, .18, .69, .46, .043);
      }
      box(item, m.oak, 0, .765, 0, 1.72, .085, .93, .039);
      for (const x of [-.46, .46]) {
        cylinder(item, m.linen, x, .823, .23, .117, .103, .025);
        cylinder(item, m.clay, x - .15, .854, .10, .036, .03, .081, 14);
      }
      cylinder(item, m.clay, -.025, .916, -.08, .066, .089, .23);
      for (const x of [-.09, -.025, .043]) {
        rod(item, m.olive, new T.Vector3(-.025, .99, -.08), new T.Vector3(x, 1.18 - x, -.09), .009);
      }
    }),
    chair: object((item) => {
      feet(item, .324, .33, .46);
      box(item, m.teak, 0, .447, 0, .438, .06, .435, .026);
      box(item, m.fabric, 0, .487, -.023, .393, .043, .373, .021);
      for (const x of [-.182, .182]) box(item, m.teak, x, .61, .186, .041, .37, .044, .01).rotation.x = .075;
      box(item, m.teak, 0, .774, .205, .453, .126, .045, .022);
      box(item, m.olive, 0, .693, .186, .32, .104, .025, .009);
    }),
    'kitchen-run': object((item) => {
      for (let i = 0; i < 5; i++) {
        const x = -1.31 + i * .54;
        box(item, m.oak, x, .434, 0, .532, .84, .60, .009);
        box(item, i === 3 ? black : m.teak, x, .471, .313, .516, .64, .031, .008);
        box(item, m.brass, x, .733, .342, .128, .015, .016, .006);
      }
      box(item, m.marble, -.23, .888, 0, 2.75, .07, .65, .017);
      box(item, m.marble, -.22, 1.133, -.30, 2.75, .436, .078);
      for (let i = 0; i < 4; i++) {
        const x = -1.23 + i * .62;
        box(item, m.olive, x, 1.86, -.159, .61, .61, .36, .012);
        box(item, m.brass, x + .18, 1.64, .034, .01, .10, .017);
      }
      box(item, black, .30, .931, .035, .52, .024, .37, .011);
      for (const dx of [-.13, .13]) for (const z of [-.044, .11]) {
        const ring = new T.TorusGeometry(.075, .007, 6, 20).rotateX(-Math.PI / 2);
        shape(item, ring, m.metal).position.set(.30 + dx, .949, z);
      }
      box(item, m.metal, -1.008, .925, .01, .39, .020, .34, .012);
      box(item, black, -1.008, .938, .025, .32, .012, .26, .016);
      faucet(item, -1.008, .94, -.187);
      box(item, m.olive, 1.34, 1.13, -.003, .48, 2.25, .65, .013);
      box(item, m.brass, 1.18, 1.43, .342, .024, .34, .023, .009);
      box(item, m.brass, 1.18, .45, .342, .024, .24, .023, .009);
      box(item, m.metal, 1.34, .678, .333, .46, .016, .018);
      box(item, m.lamp, -.31, 1.55, -.074, 2.33, .012, .034).castShadow = false;
      box(item, m.oak, -.40, 1.285, -.125, .77, .052, .29, .011);
      for (const [x, radius, height, material] of [
        [-.68, .054, .13, m.linen], [-.54, .060, .14, m.clay], [-.38, .047, .10, m.linen],
        [-.18, .062, .17, m.olive],
      ] as const) {
        cylinder(item, material, x, 1.311 + height / 2, -.10, radius * .94, radius, height, 16);
        cylinder(item, m.oak, x, 1.317 + height, -.10, radius, radius * .98, .018, 16);
      }
      box(item, m.oak, .81, .935, -.13, .24, .034, .26, .012).rotation.y = -.19;
      cylinder(item, m.clay, .81, 1.02, -.11, .061, .039, .14, 18);
    }),
    island: object((item) => {
      box(item, m.teak, 0, .455, -.04, 1.70, .9, .70, .022);
      for (let i = 0; i < 24; i++) {
        box(item, m.oak, -.804 + i * .07, .466, .319, .036, .80, .027, .007);
      }
      box(item, m.marble, 0, .95, .04, 1.85, .105, .92, .02);
      box(item, m.marble, -.855, .475, .041, .113, .90, .92, .016);
      box(item, m.marble, .855, .475, .041, .113, .90, .92, .016);
      box(item, m.oak, .30, 1.019, -.12, .395, .029, .27, .015).rotation.y = .19;
      cylinder(item, m.clay, -.34, 1.062, .045, .168, .108, .102, 22);
      cylinder(item, darkClay, -.34, 1.118, .045, .145, .145, .012, 22);
      for (const [x, z] of [[-.40, .06], [-.31, .10], [-.28, -.01], [-.41, -.03]]) {
        const fruit = shape(item, new T.SphereGeometry(.045, 9, 7), olive);
        fruit.position.set(x, 1.145, z);
      }
    }),
    stool: object((item) => {
      feet(item, .26, .25, .61, m.metal);
      box(item, m.metal, 0, .255, .115, .28, .036, .025);
      cylinder(item, m.oak, 0, .63, 0, .198, .178, .089);
      cylinder(item, m.fabric, 0, .687, 0, .179, .192, .041);
    }),
    bed: object((item) => {
      feet(item, 1.54, 1.72, .17);
      box(item, m.teak, 0, .238, 0, 1.8, .21, 2.19, .036);
      box(item, m.linen, 0, .435, .04, 1.72, .26, 2.06, .091);
      box(item, m.oak, 0, .583, -1.01, 1.86, .90, .146, .043);
      box(item, m.fabric, 0, .70, -.92, 1.68, .55, .09, .043);
      for (const x of [-.41, .41]) {
        box(item, m.linen, x, .591, -.66, .65, .15, .394, .070).rotation.y = x * .12;
        box(item, m.clay, x * .87, .604, -.43, .36, .12, .251, .052).rotation.y = -x * .21;
      }
      box(item, m.olive, 0, .568, .333, 1.76, .093, 1.30, .043);
      box(item, m.olive, 0, .447, 1.035, 1.77, .261, .081, .037);
      box(item, m.fabric, .067, .625, .71, 1.53, .049, .433, .022).rotation.y = -.04;
      for (const x of [-.72, -.68, .81, .85]) box(item, m.linen, x, .652, .71, .014, .005, .41);
    }),
    nightstand: object((item) => {
      feet(item, .32, .27, .16);
      box(item, m.oak, 0, .299, 0, .439, .35, .415, .035);
      box(item, m.brass, 0, .305, .216, .122, .014, .018, .005);
      cylinder(item, m.brass, -.011, .50, -.033, .080, .098, .04);
      cylinder(item, m.brass, -.011, .59, -.033, .019, .026, .16);
      cylinder(item, m.lamp, -.011, .71, -.033, .10, .151, .169, 22).castShadow = false;
    }),
    wardrobe: object((item) => {
      box(item, m.oak, 0, 1.09, 0, 1.2, 2.18, .49, .015);
      for (const x of [-.297, .297]) {
        box(item, m.teak, x, 1.14, .262, .58, 2.04, .045, .013);
        box(item, m.brass, x * .24, 1.07, .296, .021, .31, .024, .008);
      }
    }),
    bath: object((item) => {
      box(item, m.tile, 0, .08, 0, 1.49, .16, .77, .075);
      box(item, enamel, 0, .25, 0, 1.59, .37, .84, .13);
      box(item, m.tile, 0, .447, 0, 1.367, .046, .63, .021);
      box(item, enamel, 0, .476, -.365, 1.50, .085, .125, .04);
      box(item, enamel, 0, .476, .365, 1.50, .085, .125, .04);
      for (const x of [-.716, .716]) box(item, enamel, x, .475, 0, .144, .088, .731, .04);
      cylinder(item, m.metal, .513, .475, .022, .032, .032, .012);
      faucet(item, .39, .517, -.37);
    }),
    vanity: object((item) => {
      box(item, m.teak, 0, .507, .022, .67, .58, .49, .022);
      box(item, m.marble, 0, .831, .022, .70, .074, .50, .019);
      const sink = cylinder(item, enamel, 0, .910, .065, .203, .169, .115, 27);
      sink.scale.z = .73;
      const inset = cylinder(item, m.tile, 0, .969, .067, .161, .161, .014, 27);
      inset.scale.z = .72;
      faucet(item, 0, .916, -.167);
      const frame = cylinder(item, m.brass, 0, 1.47, -.211, .267, .267, .034, 36);
      frame.rotation.x = Math.PI / 2;
      const disc = cylinder(item, mirror, 0, 1.47, -.187, .244, .244, .021, 36);
      disc.rotation.x = Math.PI / 2;
    }),
    toilet: object((item) => {
      cylinder(item, enamel, 0, .13, .087, .141, .136, .26);
      box(item, enamel, 0, .39, -.137, .40, .60, .193, .057);
      const seat = cylinder(item, enamel, 0, .375, .113, .218, .153, .23, 24);
      seat.scale.z = 1.22;
      const center = cylinder(item, m.tile, 0, .495, .115, .173, .173, .012, 24);
      center.scale.z = 1.16;
      cylinder(item, m.brass, .105, .696, -.138, .018, .018, .013);
    }),
    plant: (seed) => pottedPlant(m, seed),
    sideboard: object((item) => {
      feet(item, 1.34, .29, .24);
      box(item, m.teak, 0, .459, 0, 1.53, .48, .42, .039);
      box(item, m.oak, 0, .696, 0, 1.58, .069, .463, .019);
      for (const x of [-.49, 0, .49]) {
        box(item, m.oak, x, .454, .218, .476, .41, .039, .009);
        box(item, m.brass, x, .57, .246, .15, .015, .018, .006);
      }
      cylinder(item, m.clay, -.53, .81, -.04, .077, .095, .201);
      cylinder(item, m.linen, -.43, .789, .078, .064, .063, .143);
      box(item, olive, .49, .749, .018, .32, .032, .25, .008).rotation.y = .17;
      box(item, m.linen, .49, .777, .012, .28, .022, .23, .006).rotation.y = -.08;
    }),
    art: object((item) => {
      box(item, m.teak, 0, 1.49, 0, 1.26, .80, .048, .012);
      box(item, m.linen, 0, 1.49, .029, 1.178, .717, .016);
      const sun = cylinder(item, m.clay, -.22, 1.64, .043, .139, .139, .009, 27);
      sun.rotation.x = Math.PI / 2;
      box(item, picture, .08, 1.393, .041, .83, .122, .012).rotation.z = .052;
      box(item, olive, -.20, 1.309, .043, .53, .09, .012);
    }),
  };
}
