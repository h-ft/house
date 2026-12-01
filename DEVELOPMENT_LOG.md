# Development log

## Milestone 1 · Day and Dusk

Day keeps the original scene lighting. Dusk is the default and pairs a lower amber sun with cooler fill and a slate backdrop. The existing fixtures cast warmer pools of light on the walls and deck. The pool keeps its planar reflections with a cooler base and softer highlights. The single scene remains the focal point. The new control uses the existing rectangular buttons and green selection, and the preset applies without a transition. The design dials remain energy 1, rhythm 2 and motion 1.

- Build and Chrome QA passed. The preset buttons worked with mouse, keyboard and emulated touch. Switching a panned, zoomed cutaway preserved all three settings. At 320 and 390 CSS pixels the controls fit without horizontal overflow. Both buttons stayed disabled when WebGL was unavailable.
- The inactive and selected preset labels measured 11.95:1 and 8.45:1 against their backgrounds. The inactive control border measured 3.36:1 against the footer. Keyboard focus was visible on the preset controls.
- Close-zoom browser review confirmed the placement pass below. The south bollard clears the treads, the three bathroom fixtures have separate footprints with about 0.82 m in front of the toilet, and the entry passage remains open. Matched [Day](screenshots/lighting/day.jpg) and [Dusk](screenshots/lighting/dusk.jpg) captures use the default framing.

## Milestone 1 · Placement pass

- Moved the south pool bollard off the third stepping stone and onto the lawn. Moved both east-path lights out of the tread area and moved the intersecting boulders into adjacent planting areas. Tread bases now reach the terrain at their footprints, and the deck fascia closes the gap below the boards.
- Rotated and scaled the bathtub to fit along the bathroom's east wall. Repositioned the toilet between it and the wall-mounted vanity. The rendered bowl now has about 0.82 m of clear floor in front in the scene scale.
- Connected the bedroom landing to the deck and moved its pot to the side. Adjusted plants that entered the bathroom glazing or the bedroom facade, moved the front frangipani root off the deck, and seated loose wall fixtures against their mounting surfaces.
- Reviewed the route from the rear entry through the hall. The 0.95 m passage remains open. The refrigerator makes the kitchen turn tighter, and the partition and wardrobe partly obscure the route from the fixed camera.

Matched Chrome close-ups show the [south light before](screenshots/placement/yard-light-before.png) and [after](screenshots/placement/yard-light-after.png), the [bathroom before](screenshots/placement/bathroom-before.png) and [after](screenshots/placement/bathroom-after.png), and the [east path before](screenshots/placement/east-path-before.png) and [after](screenshots/placement/east-path-after.png). The [entry route](screenshots/placement/entrance-route-after.png) is shown with cutaway enabled.

The production build and Chrome QA passed. The placement close-ups matched camera angles and zoom. Geometry checks found no rock or bollard footprints crossing the path rectangles and confirmed that the relocated toilet rests on the floor. The Antislop interaction gate passed again for cutaway, zoom, drag, reset, keyboard focus, emulated touch and the WebGL fallback. The normal browser console stayed clear of errors.

## Milestone 1 · Visual refinement

The two supplied references guided the warm interior light, cooler shade, layered planting and rougher terrain. This pass kept the original composition and camera angle. The stage backdrop was warmed slightly to support the light on the model. The interface retains the gallery layout and its energy 1, rhythm 2 and motion 1 design dials.

- Lowered the sun to about 24° and raised desktop shadow resolution. A shared sun direction now drives the directional light, environment map and pool highlights.
- Replaced periodic timber and rock patterns with seeded grain, bedding, fissures and relief. The grass and cliff rim now share the same edge elevations, and embedded limestone ledges break up the exposed strata.
- Added broadleaf plants and flowering shrubs to existing beds, spaced the smaller plants around them, and brought out furnishings with single-pane glazing, warmer fixtures and added textile and kitchen details.
- Moved static batching into the viewer so the same wall, roof, floor, opening and asset factories can produce independent render groups.

### Watermark provenance

The repeated diagonal mark is visible in the second supplied reference. Both images were used for visual review only. The repository contains generated screenshots and the production output contains HTML, CSS, JavaScript and local fonts. The test browser recorded zero image, environment-map or model requests. Scene textures are generated in code, so there was no in-game image to replace.

### Verification

The TypeScript and Vite build passed. Chrome 158 with hardware WebGL on an Apple M3 Pro passed mouse pan, pointer-wheel zoom, both zoom limits, reset, cutaway, keyboard navigation, emulated touch drag and pinch, and the WebGL fallback. Normal use produced zero console errors. Overview, terrace, furnished cutaway, interior close-up and portrait screenshots were recaptured and visually reviewed. Automated review of the existing in-app tab was blocked by its origin approval gate. Chrome QA used an isolated test server.

Scripted camera pans at 1440 × 1000 produced these measurements. Frame intervals reflect the local display cadence. CPU time measures submission rather than GPU execution.

| View | Zoom | Samples | Median frame | 95th percentile | Median CPU submission |
| --- | ---: | ---: | ---: | ---: | ---: |
| Overview | 1.00× | 46 | 16.7 ms | 16.7 ms | 2.1 ms |
| Terrace | 1.47× | 45 | 16.7 ms | 16.7 ms | 1.8 ms |
| Interior cutaway | 1.85× | 44 | 16.7 ms | 16.7 ms | 2.3 ms |

The antislop delivery gate was rerun for the revised build. Browser checks passed the interaction, focus, layout, reduced motion and error-state checks. The viewport gradient remains behind the geometry, and the text and control colors retain the contrast checks below. The standalone builder checks are recorded in the technical architecture document.

## Milestone 1 · Visual foundation

The repository started empty. Node and Chrome were available. Registry access required a network allowance, and browser QA required permission to bind a loopback listener. The visual brief called for procedural geometry, so the build relies on Three.js and local font packages without Blender, external art pipelines or UI frameworks.

### Implementation plan

1. Define the property model and build the site's terrain, house shell and camera.
2. Furnish the rooms and finish the terrace, pool, landscaping and lighting.
3. Build the minimal viewer, inspect it in Chrome, and capture the overview and detail views.

### Visual direction

The viewer uses a calm architectural presentation for players who want to inspect a model. Antislop design dials are energy 1, rhythm 2 and motion 1.

- Warm paper and muted sage surround the scene so the dark roof, pool and greenery remain the main point of contrast.
- Instrument Serif makes the project name read like an architectural title. Instrument Sans keeps the compact control labels readable.
- The viewport takes most of the page. Matching outer gutters frame it like a model display, and leaving the viewport free of controls gives the island room at every zoom level.
- The stage gradient places the lightest tone behind the house and grades down toward the sides. It sits behind the geometry and never behind labels.
- A single green accent identifies the active cutaway. The square-edged buttons and viewport repeat the geometry of the home's construction details.
- Camera easing tracks user input and stops when the camera settles. The reduced-motion setting jumps to the updated view.

### Visual review notes

The first overview clipped a tall palm. The camera now leaves headroom around the crowns and both ends of the island. The second pass replaced visibly faceted rocks with irregular, smooth-shaded forms sampled against the terrain and shifted the direct light warmer. Cutaway hides suspended fixtures with the roof and keeps their diffuse light active so the interior remains readable.

### Browser verification

The production build passed in Chrome 158 on Apple M3 Pro with hardware WebGL. The test recorded a clean console during normal use. It also forced WebGL 2 to be unavailable and checked that the viewer displayed its fallback message and disabled the controls.

| Interaction | Result |
| --- | --- |
| Cutaway | The roof and near walls switched off and on. The control exposed its pressed state. |
| Zoom + and − | The camera zoomed in and out. The lower stop disabled the minus control. |
| Reset view | Pan and zoom returned to the default overview. |
| Mouse | Drag translated the view and wheel zoom followed the pointer. |
| Keyboard | Focus followed the displayed control order, the camera responded to arrows, + and Home, and R and Space toggled cutaway. |
| Touch emulation | The four controls had 44 CSS-pixel minimum targets. Taps, drag, and pinch worked at 390 CSS pixels. The page had no horizontal overflow at 390 or 320 CSS pixels. |

At 1440 × 1000, a scripted cutaway camera move recorded 44 frame intervals. Both the median and 95th percentile were 16.7 ms. The median CPU time to submit a drawn frame was 1.8 ms. One sampled frame reported 161 draw calls and 755,918 submitted triangles across the main and planar reflection passes. These are local browser measurements from one view on the test machine.

### Antislop delivery gate

#### Hard rules

| Rule | Result and evidence |
| --- | --- |
| R-02 | PASS. A source scan found no em dashes in authored copy or documentation. |
| R-03 | PASS. The portrait capture and 320- and 390-pixel Chrome checks showed controls within the viewport. Each target measured at least 44 pixels. |
| R-17 | PASS. The viewer contains a property title, interaction hints and controls. Reported measurements come from browser verification. |
| R-18 | PASS. The interface contains zero testimonials. |
| R-23 | PASS. The brief explicitly requests generated scene geometry. A text title identifies the property. |
| R-24 | PASS. The control group operates on the current viewport and includes zero destination links. |
| R-25 | PASS. The muted hint measured 6.86:1 against the shell and the active cutaway label measured 8.45:1. Other enabled text combinations measured at least 10.68:1. |
| R-26 | PASS. The Chrome checks recorded effects for Cutaway, both zoom buttons and Reset view. |
| R-27 | PASS. The viewer has messages for loading, an empty property, unavailable WebGL and a lost graphics context. Chrome exercised unavailable WebGL. |
| R-28 | PASS. The footer is reserved for actual camera instructions. |
| R-32 | PASS. Keyboard checks confirmed visible focus, reverse tab order and camera and cutaway shortcuts. |
| R-33 | PASS. The interface and its behavior are authored in HTML, CSS and TypeScript. |
| R-34 | PASS. The gallery has one art-directed palette shared by the scene and controls. |
| R-35 | PASS. TypeScript and Vite built the app, and the interactive checks above ran on the production build. |
| R-36 | PASS. Performance measurements name the hardware, viewport and sample size. |
| R-37 | PASS. The tropical diorama brief and design dials guided the interface before implementation. |
| R-38 | PASS. The UI describes the actual viewer and the authored fictional property. |
| R-39 | PASS. Controls are native, named and styled for focus, hover, press and disabled states. The test exercised keyboard and reduced-motion touch. |
| R-40 | PASS. The scene has a reserved viewport and assets load from local Vite chunks. |

#### Purpose rules

| Rule | Result and evidence |
| --- | --- |
| R-01 | PASS. The stage gradient places its lightest point behind the house. |
| R-04 | PASS. Plus and minus are the only control glyphs and correspond to zoom. |
| R-06 | PASS. Instrument Serif provides an architectural title and Instrument Sans fits the camera labels. |
| R-07 | PASS. The stage background is a plain tonal field. |
| R-08 | PASS. Controls use text or conventional zoom glyphs. |
| R-09 | PASS. Cutaway uses a pressed state on its own button. |
| R-10 | PASS. The interface surfaces are matte. Simulated glass belongs to the house. |
| R-12 | PASS. The broad stage shadow anchors the floating model in depth. |
| R-13 | PASS. Emissive materials belong to modeled light fixtures. |
| R-14 | PASS. The viewport and control strip follow their distinct functions. |
| R-19 | PASS. Easing accompanies direct interaction and reduced motion applies changes immediately. |
| R-22 | PASS. The Three.js property is the working scene and the sole visual subject. |

#### Visual character and quality

| Check | Result and evidence |
| --- | --- |
| Dials declared | PASS. Energy 1, rhythm 2 and motion 1. |
| Dial fidelity | PASS. One large scene, small controls and motion linked to input. |
| Focal point | PASS. The house and grounds occupy the framed central viewport. |
| Whitespace | PASS. Outer gutters frame the scene and keep the controls from occluding it. |
| Accent | PASS. Dark green identifies the active cutaway. |
| Motif | PASS. Tight rectangular corners appear on the viewport and control surfaces. |
| Direction declared | PASS. The visual direction guided the build from the start. |
| C-1 | PASS. The visual direction above gives reasons for the frame, palette, type and control placement. |
| C-2 | PASS. Every visible control passed its browser interaction check. |
| C-3 | PASS. The layout consists of the project label, viewer and camera controls. |
| C-4 | PASS. Keyboard, touch and narrow viewport tests passed, and WebGL failure kept controls disabled. |
| C-5 | PASS. The UI states only the project title and available interactions. |
| R-05 | PASS. The scene fills a single display surface with its own control strip. |
| R-11 | PASS. The frame and controls use 4- to 5-pixel corners. |
| R-15 | PASS. Cutaway and Reset view name their actions directly. |
| R-16 | PASS. The viewer copy is limited to names, instructions and graphics status. |
| R-20 | PASS. The procedural tropical house establishes the visual identity. |
| R-21 | PASS. The paper-and-sage palette belongs to the fixed scene presentation. |
| R-29 | PASS. Warm neutral surround, dark text and sage accents define the UI palette. |
| R-30 | PASS. The shell was designed around the single original property scene. |
| R-31 | PASS. The written visual rationale records the major design choices. |
