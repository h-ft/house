export type Point = readonly [x: number, z: number];
export type Rect = readonly [west: number, north: number, east: number, south: number];

export type Surface =
  | 'plaster' | 'stone' | 'oak' | 'teak' | 'slats' | 'metal' | 'glass'
  | 'floor' | 'tile' | 'fabric' | 'olive' | 'linen' | 'clay' | 'marble'
  | 'poolTile' | 'brass' | 'soil' | 'roof' | 'lamp';

interface OpeningDimensions {
  offset: number;
  width: number;
  sill: number;
  height: number;
}

export type Opening = OpeningDimensions & (
  | { kind: 'window' | 'sliding-door'; panels?: number }
  | { kind: 'entry-door' }
  | { kind: 'passage' }
);

export interface Wall {
  from: Point;
  to: Point;
  material: Surface;
  openings?: readonly Opening[];
  cutaway?: boolean;
  height?: number;
  thickness?: number;
}

export interface Placement<T extends string> {
  asset: T;
  at: Point;
  angle?: number;
  scale?: number;
  elevation?: number;
}

export type Furniture =
  | 'sofa' | 'coffee-table' | 'armchair' | 'rug' | 'dining-table' | 'chair'
  | 'kitchen-run' | 'island' | 'stool' | 'bed' | 'nightstand' | 'wardrobe'
  | 'bath' | 'vanity' | 'toilet' | 'plant' | 'sideboard' | 'art';

export type Exterior =
  | 'palm' | 'fan-palm' | 'frangipani' | 'ginger' | 'grass' | 'fern' | 'flowering-shrub' | 'broadleaf'
  | 'lounge' | 'umbrella' | 'bollard' | 'pot' | 'rocks' | 'bench';

export interface LightSpec {
  kind: 'pendant' | 'recessed' | 'sconce';
  at: Point;
  y: number;
  angle?: number;
  radius: number;
  power: number;
}

export interface FloorSurface {
  bounds: Rect;
  material: Surface;
  pattern: 'tile' | 'plank';
}

export interface Room {
  id: string;
  name: string;
  surface: FloorSurface;
  furniture: readonly Placement<Furniture>[];
  lights?: readonly LightSpec[];
}

export interface Floor {
  elevation: number;
  height: number;
  rooms: readonly Room[];
  walls: readonly Wall[];
}

export interface Roof {
  bounds: Rect;
  eave: number;
  rise: number;
  material: Surface;
  style: 'gable' | 'flat';
}

export interface Building {
  id: string;
  floors: readonly Floor[];
  roofs: readonly Roof[];
  landings: readonly { bounds: Rect; height: number; material: Surface }[];
}

export interface Property {
  name: string;
  terrain: { width: number; depth: number; thickness: number; seed: number };
  buildings: readonly Building[];
  exterior: {
    pool: Rect;
    deck: Rect;
    paths: readonly Rect[];
    beds: readonly (readonly [x: number, z: number, radiusX: number, radiusZ: number])[];
    boulderClusters: readonly (readonly [x: number, z: number, spreadX: number, spreadZ: number])[];
    assets: readonly Placement<Exterior>[];
  };
}
