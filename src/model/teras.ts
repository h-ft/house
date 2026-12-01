import type { Opening, Placement, Property, Exterior } from './types';

const sliding = (offset: number, width: number, panels = 3): Opening =>
  ({ kind: 'sliding-door', offset, width, sill: .05, height: 2.46, panels });
const passage = (offset: number): Opening =>
  ({ kind: 'passage', offset, width: .95, sill: 0, height: 2.18 });
const planting = (asset: Exterior, at: readonly [number, number], scale = 1, angle = 0): Placement<Exterior> =>
  ({ asset, at, scale, angle });

export const teras: Property = {
  name: 'Teras House',
  terrain: { width: 19.2, depth: 14.1, thickness: 3.1, seed: 3017 },
  buildings: [{
    id: 'house',
    floors: [{
      elevation: .35,
      height: 2.78,
      rooms: [
        {
          id: 'living', name: 'Living room', surface: { bounds: [-6.55, -4.7, -2.72, .72], material: 'floor', pattern: 'tile' },
          furniture: [
            { asset: 'rug', at: [-4.65, -1.33] },
            { asset: 'sofa', at: [-4.85, -2.1] },
            { asset: 'coffee-table', at: [-4.78, -.98] },
            { asset: 'armchair', at: [-3.35, -.9], angle: -1.34 },
            { asset: 'sideboard', at: [-4.92, -4.30] },
            { asset: 'art', at: [-4.92, -4.594] },
            { asset: 'plant', at: [-6.1, .16], scale: 1.1 },
          ],
          lights: [
            { kind: 'recessed', at: [-4.82, -1.66], y: 2.69, radius: 4, power: 15 },
            { kind: 'sconce', at: [-4.93, -4.568], y: 2.21, radius: 3, power: 6 },
          ],
        },
        {
          id: 'kitchen', name: 'Kitchen and dining', surface: { bounds: [-2.72, -4.7, 1.65, .72], material: 'floor', pattern: 'tile' },
          furniture: [
            { asset: 'kitchen-run', at: [-.47, -4.28] },
            { asset: 'island', at: [-.45, -2.87] },
            { asset: 'stool', at: [-1.02, -2.09] },
            { asset: 'stool', at: [.13, -2.09] },
            { asset: 'dining-table', at: [-.35, -.5] },
            { asset: 'chair', at: [-1.48, -.52], angle: -Math.PI / 2 },
            { asset: 'chair', at: [.78, -.52], angle: Math.PI / 2 },
            { asset: 'chair', at: [-.81, .22] },
            { asset: 'chair', at: [.06, .22] },
          ],
          lights: [
            { kind: 'pendant', at: [-.35, -.52], y: 1.95, radius: 3.4, power: 17 },
            { kind: 'recessed', at: [-.52, -3.39], y: 2.67, radius: 3.8, power: 16 },
          ],
        },
        {
          id: 'bedroom', name: 'Bedroom', surface: { bounds: [1.65, -3.09, 5.96, -.17], material: 'oak', pattern: 'plank' },
          furniture: [
            { asset: 'bed', at: [4.04, -1.84] },
            { asset: 'nightstand', at: [2.85, -2.58] },
            { asset: 'nightstand', at: [5.22, -2.58] },
            { asset: 'wardrobe', at: [1.99, -2.43], angle: Math.PI / 2 },
            { asset: 'plant', at: [5.42, -.71], scale: .65 },
          ],
          lights: [{ kind: 'recessed', at: [4.34, -1.26], y: 2.53, radius: 3.5, power: 16 }],
        },
        {
          id: 'bath', name: 'Bathroom', surface: { bounds: [3.06, -4.7, 5.96, -3.09], material: 'tile', pattern: 'tile' },
          furniture: [
            { asset: 'bath', at: [5.44, -3.87], angle: Math.PI / 2, scale: .85 },
            { asset: 'vanity', at: [3.62, -4.352] },
            { asset: 'toilet', at: [4.47, -4.33], scale: .90 },
          ],
          lights: [{ kind: 'recessed', at: [4.77, -3.93], y: 2.51, radius: 2.8, power: 9 }],
        },
        {
          id: 'hall', name: 'Entry hall', surface: { bounds: [1.65, -4.7, 3.06, -3.09], material: 'oak', pattern: 'plank' },
          furniture: [],
          lights: [{ kind: 'recessed', at: [2.38, -3.87], y: 2.51, radius: 2.3, power: 5 }],
        },
      ],
      walls: [
        { from: [-6.55, -4.7], to: [1.65, -4.7], material: 'plaster', openings: [{ kind: 'window', offset: .40, width: .73, sill: 2.06, height: .37 }] },
        { from: [1.65, -4.7], to: [5.96, -4.7], material: 'stone', height: 2.61, openings: [{ kind: 'entry-door', offset: .23, width: .96, sill: 0, height: 2.32 }, { kind: 'window', offset: 2.12, width: 1.78, sill: 1.5, height: .65, panels: 2 }] },
        { from: [-6.55, -4.7], to: [-6.55, .72], material: 'stone', openings: [sliding(2.11, 2.88, 2)] },
        { from: [-6.55, .72], to: [1.65, .72], material: 'plaster', openings: [sliding(.30, 3.48), sliding(4.05, 3.77)], cutaway: true },
        { from: [1.65, .72], to: [1.65, -.17], material: 'slats', cutaway: true },
        { from: [1.65, -.17], to: [5.96, -.17], material: 'plaster', height: 2.61, openings: [sliding(.89, 2.96)], cutaway: true },
        { from: [5.96, -.17], to: [5.96, -4.7], material: 'stone', height: 2.61, openings: [sliding(.41, 2.19, 2), { kind: 'window', offset: 3.22, width: .82, sill: 1.45, height: .77 }], cutaway: true },
        { from: [1.65, -4.7], to: [1.65, -.17], material: 'slats', openings: [passage(.42), passage(2.9)] },
        { from: [3.06, -4.7], to: [3.06, -3.09], material: 'plaster', height: 2.61, openings: [passage(.3)], cutaway: true },
        { from: [1.65, -3.09], to: [5.96, -3.09], material: 'plaster', height: 2.61, openings: [passage(.36)], cutaway: true },
      ],
    }],
    roofs: [
      { bounds: [-7.21, -5.43, 1.83, 1.64], eave: 3.31, rise: 1.23, material: 'roof', style: 'gable' },
      { bounds: [1.49, -5.15, 6.52, .42], eave: 3.06, rise: .16, material: 'plaster', style: 'flat' },
    ],
    landings: [
      { bounds: [1.76, -5.17, 2.97, -4.67], height: .27, material: 'stone' },
      { bounds: [-6.88, .61, 1.42, .93], height: .315, material: 'stone' },
      { bounds: [2.38, -.175, 5.98, .725], height: .288, material: 'stone' },
    ],
  }],
  exterior: {
    pool: [-.99, 1.71, 6.10, 4.52],
    deck: [-7.04, .72, 7.62, 5.13],
    paths: [[-2.63, 5.12, -1.08, 6.54], [6.01, -3.3, 8.78, -2.14], [7.58, -2.15, 8.78, 3.16], [1.85, -6.12, 3.17, -4.7]],
    beds: [
      [-7.55, 1.5, .75, 2.8], [-7.2, -3.55, 1.44, 1.92], [6.76, -1.0, .74, 1.1],
      [7.05, -4.52, 1.41, 1.4], [7.47, 4.96, 1.23, .94], [3.79, 5.48, 2.75, .73],
      [-5.23, 5.31, 2.31, .83], [-7.27, 4.75, 1.0, 1.2], [-3.49, -5.75, 3.6, .58],
    ],
    boulderClusters: [
      [-7.52, 5.18, .78, .50], [6.64, 5.51, .83, .46], [8.49, 3.97, .49, 1.10],
      [-8.23, 2.94, .46, .80], [8.20, -4.79, .55, .68], [-5.9, -6, .9, .44],
    ],
    assets: [
      planting('palm', [-7.57, -3.64], 1.09, .5),
      planting('palm', [-8.08, -1.71], .88, 2.7),
      planting('palm', [7.15, -4.32], 1.14, 1.85),
      planting('palm', [8.06, -4.77], .83, .3),
      planting('palm', [7.74, 4.96], .82, 3.46),
      planting('fan-palm', [-7.73, 2.7], .95, 1.1),
      planting('fan-palm', [7.1, -.84], .69, 2.1),
      planting('frangipani', [-6.5, 5.34], .95, .25),
      planting('frangipani', [4.56, -6.24], .88, 3.3),
      planting('ginger', [-7.21, 3.9], 1.3, .4),
      planting('ginger', [6.96, -1.98], 1.06, 2),
      planting('ginger', [6.66, 5.21], 1.09, 3.7),
      planting('ginger', [-8.1, -4.37], .91, .7),
      planting('broadleaf', [-8.11, .43], .96, 1.1),
      planting('broadleaf', [7.92, -3.71], .86, -1.25),
      planting('broadleaf', [-6.08, 5.42], .56, 1.5),
      planting('flowering-shrub', [-7.38, 3.67], .88, .4),
      planting('flowering-shrub', [2.06, 5.48], .69, -.6),
      planting('flowering-shrub', [7.13, 5.27], .70, .83),
      planting('flowering-shrub', [6.85, -3.81], .73, 1.63),
      planting('lounge', [-3.02, 3.72], 1, -.16),
      planting('lounge', [-4.09, 3.56], 1, -.16),
      planting('umbrella', [-4.77, 3.13], 1, .4),
      planting('bench', [-5.99, 1.38], 1, .23),
      planting('pot', [-.8, 1.13], .8),
      planting('pot', [6.36, .99], 1.05, 1.5),
      planting('bollard', [-.78, 5.86]),
      planting('bollard', [-6.56, 4.95]),
      planting('bollard', [6.54, 4.83]),
      planting('bollard', [7.38, 1.12]),
      planting('bollard', [9.02, -1.32]),
    ],
  },
};
