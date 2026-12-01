# Teras House

Teras House is the first visual study for a browser-based architectural sandbox. A modern tropical house sits on a floating garden with a teak pool terrace. The main pavilion holds the living room, kitchen and dining area. The lower wing houses the bedroom and bathroom.

![Teras House in the default Dusk view](screenshots/lighting/dusk.jpg)

## Run locally

Use Node.js 20.19+ within the 20.x series, or 22.12 or later. The viewer needs WebGL 2.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For the production build and local preview, run:

```sh
npm run build
npm run preview
```

## Camera controls

| Action | Mouse or touch | Keyboard while the scene has focus |
| --- | --- | --- |
| Pan | Drag with the primary pointer | Arrow keys, with Shift for larger steps |
| Zoom | Scroll, pinch, or use the + and − buttons | + and − |
| Show the rooms | Cutaway | R |
| Return to the overview | Reset view | Home |

Cutaway hides the roof and the walls nearest the camera. The camera direction stays fixed. Reset view returns the camera to its initial framing and preserves the cutaway setting.

The viewer opens in Dusk. Use Day and Dusk to switch the lighting while keeping the current pan, zoom and cutaway.

## Milestone files

- [Matching Day view](screenshots/lighting/day.jpg)
- [Furnished cutaway](screenshots/cutaway.png)
- [Pool terrace detail](screenshots/terrace-detail.png)
- [Interior detail](screenshots/interior-detail.png)
- [Portrait viewport](screenshots/mobile.png)
- [Technical architecture](TECHNICAL_ARCHITECTURE.md)
- [Development log and verification](DEVELOPMENT_LOG.md)
- [Known issues and recommended improvements](KNOWN_ISSUES.md)

With Google Chrome available, run `npm run build` and `npm run test:browser` to verify the production build. Append `-- --screenshots` to capture the default overview, cutaway, terrace, interior and portrait views. The test serves the build on a temporary loopback port.
