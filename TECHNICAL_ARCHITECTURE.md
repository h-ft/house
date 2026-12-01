# Technical architecture

Teras House uses TypeScript, Vite and Three.js WebGL 2. The viewer has four buttons and one interactive scene, so the DOM shell uses native controls. It serves the renderer and its fonts from the local build.

## Property data

`src/model/types.ts` defines properties, terrain, buildings, floors, floor surfaces, wall segments, opening types, placements, surface identifiers and light fixtures. `src/model/teras.ts` supplies the first property independently of Three.js.

Coordinates follow Three.js convention. X and Z describe the site plan in meter-like units. Y describes elevation. An opening's offset is measured along its wall segment and its sill is measured above the floor. Placements reference asset keys and can carry scale, elevation and yaw. Roof bounds and exterior landings are authored in property data.

## Reusable objects

| Component | Representation and reuse |
| --- | --- |
| Walls | A `Wall` records two endpoints, material, optional height or thickness, and its openings. `makeWall` builds the segment and places inserts in offset order. |
| Roof sections | A `Roof` supplies bounds, eave, rise, style and material. `makeRoofSection` builds each roof independently. The gable's two slopes are separate local groups. |
| Floors | A `Floor` sets the storey elevation. A `FloorSurface` supplies a rectangular slab, material and tile or plank pattern. `makeFloorSurface` can build it independently of furniture or a room. |
| Windows | A `window` opening specifies its dimensions and panel count. `makeOpeningInsert` builds a centered window with its own frame and panes. |
| Doors | A `sliding-door` or `entry-door` opening selects the corresponding centered insert. A `passage` leaves an open cutout. |
| Furniture | `furnitureLibrary` resolves each asset key to a factory. Room placements carry the instance transforms. |
| Landscaping objects | `exteriorAssetLibrary` exposes individual plants and terrace objects. Authored placements and terrain-aware bed scatter call the same library. |
| Materials | `Surface` keys resolve through `createMaterials`. Color and relief are generated in code. An individual material can be changed in the registry independently of its geometry. |

Standalone factory checks built a wall at a second location with windows and doors supplied out of order, both roof styles, an oak tile surface, a sofa and a flowering shrub.

## Rendering

| Code | Responsibility |
| --- | --- |
| `src/main.ts` | Connects the HTML controls to the viewer and reports startup or graphics availability. |
| `src/render/viewer.ts` | Assembles the property, prepares the environment map, and schedules draws when the view changes. |
| `src/render/house.ts` | Builds walls around openings, creates slabs and roofs, and assembles interiors and fixtures. |
| `src/render/terrain.ts` | Builds the planted top with a pool opening, layered cliff sides, boardwalk and paved paths. Its height query anchors landscape objects. |
| `src/render/materials.ts` | Resolves surface identifiers to materials and generates repeatable texture maps. |
| `src/render/furniture.ts`, `src/render/plants.ts` | Register replaceable procedural asset factories. |
| `src/render/pool.ts` | Builds the pool and renders an orthographic reflection into a lower-resolution target. A water shader mixes the reflection, ripples and submerged pool tiles. |
| `src/render/camera.ts` | Maps drag, pinch, wheel and keyboard input to translation and zoom on a fixed axis. |

A placement goes through an asset library keyed by its model identifier. Each procedural factory returns a local scene group. A later GLB pipeline can load and cache a model against the same key, normalize its origin and scale, and hand the renderer a clone. The placement records can keep their transforms.

The building and garden builders return their individual groups first. The viewer then merges opaque static meshes by material, attribute layout and shadow behavior within each render layer. Decking, floor surfaces and rock clusters use GPU instancing. The cutaway shell has its own batch, so the roof and near walls can disappear together. A construction viewer can use the unbatched builders for picking, then rebuild affected display batches after edits. Editable elements still need persistent instance IDs and validation for wall connections, opening fit and surface dimensions.

## Light and camera

A low amber key casts a cached PCF shadow, with a cooler procedural sky and hemisphere fill in shade. Interior point lights are paired with modeled fixtures. The reflection pass clips below the pool's surface, uses the same orthographic projection as the viewer, and runs when the water intersects the camera frustum. The viewer draws on demand while the camera moves. Reduced-motion mode applies camera updates immediately.

The camera pans in its own image plane and zooms around the wheel or pinch location. Drag handling uses the primary pointer and a movement threshold.
