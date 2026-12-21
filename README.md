<h1 align="center"><img src="docs/images/cover.jpg" width="100%" alt="Gym Paradise · 3D gym builder. Design, explore and share." /></h1>

<p align="center">
  <strong><a href="docs/README.md">Watch the tour</a></strong> &nbsp;·&nbsp;
  <strong><a href="docs/models/smith.stl">3D models</a></strong> &nbsp;·&nbsp;
  <strong><a href="#try-it-locally">Run locally</a></strong> &nbsp;·&nbsp;
  <strong><a href="docs/architecture.md">Architecture</a></strong>
</p>

**What would it feel like to walk into a gym I designed myself?** I started with a list of machines I’d love to own. Then I built a browser editor where I could arrange them, stand at the entrance and walk between them.

Gym Paradise runs on a phone or laptop. Build a room with **42 equipment types**, switch to first person, log a set at a machine or record a vertical tour to share.

[![Build, test and API checks](https://github.com/PhillipVedder/gym-paradise/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/PhillipVedder/gym-paradise/actions/workflows/ci.yml) &nbsp; **TypeScript** · React · Babylon.js · Cloudflare Workers · D1 · R2

[![The same After Hours gym in the desktop editor and a phone-sized browser, with a violet turf lane and a mirrored free-weight wall](docs/images/studio.jpg)](docs/README.md)

## From floor plan to first person

**Build.** Drag a translucent machine onto the floor, rotate it and check its clearance. Switch to Plan for an overhead view. Save up to 12 layouts to compare ideas.

**Explore.** Walk the room at eye level. Try a different ceiling, adjust white and coloured light independently, or put your own art above a live mirror. Record a walkthrough in landscape or vertical 9:16.

**Train.** Save a real machine from a photo. Optional label reading and image matching suggest a catalogue entry for you to confirm. Keep the exact model on your wishlist, place a similar one and track weight and reps by exercise.

## Inspect the equipment

I built the catalogue from published dimensions and product references. It includes **25 Hammer Strength** and **14 Technogym** studies, plus a ring, heavy bag and sled. The same geometry powers the editor, product viewer, thumbnails and 3D exports.

[![Four original models from the catalogue, showing a Smith machine, dual pulley, linear leg press and rower](docs/images/lineup.jpg)](docs/product-models.md)

<p align="center">
  <a href="docs/models/smith.stl">Smith Machine</a> &nbsp;·&nbsp;
  <a href="docs/models/cable.stl">Dual Pulley</a> &nbsp;·&nbsp;
  <a href="docs/models/hslinear.stl">Linear Leg Press</a> &nbsp;·&nbsp;
  <a href="docs/models/rower.stl">Skillrow</a>
</p>

Open any of the four geometry previews above to rotate it on GitHub. The [full catalogue](docs/product-models.md) includes dimensions, sources and colour GLBs for all 42 models. These are independent approximations for visual planning.

## Can you reach every machine?

A floor plan can pass every overlap check and still trap a bench behind a row of racks. I wanted to catch that before someone started a tour.

The [showcase test](tests/gym-example.test.mjs) starts at the entrance and searches the floor in half-metre steps using the same collision rules as the first-person camera. It checks for a reachable spot beside each of the **44 stations**. The white line below traces one route to the Smith machine.

[![The six-zone Paradise showcase floor plan. All 44 stations have a reachable approach on a half-metre grid.](docs/images/routes.svg)](docs/architecture.md#testing-a-walkable-floor-plan)

[How the search works](docs/architecture.md#testing-a-walkable-floor-plan) · [Layout data](lib/gym-example.ts) · [Route calculation](scripts/showcase-paths.mjs)

## Engineering decisions

| Problem                                                                   | Approach                                                                                                    | Implementation                                                               |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| A row of identical machines still needs individual selection and colours. | Share geometry buffers and keep each station’s identity and finishes separate.                              | [Mesh factory](lib/gym-machines.ts) · [Tests](tests/product-models.test.mjs) |
| Changing the ceiling lights should affect the floor and steel.            | Derive the ceiling and shader highlights from one fixture grid. Cap the mirror resolution on touch devices. | [Room renderer](docs/gym-interiors.md) · [Shaders](lib/room-lighting.ts)     |
| Two devices can edit an old copy of a room.                               | Check the saved revision on write. Preserve a recovery draft when the server rejects a stale edit.          | [Save hook](hooks/use-gym-storage.ts) · [API tests](tests/api-smoke.mjs)     |
| A shared layout could expose personal records.                            | Export the room separately, removing photo and collection references. Keep account backups private.         | [Export logic](lib/gym-records.ts) · [Tests](tests/gym-records.test.mjs)     |

## Try it locally

Use **Node.js 22.13 or later in the 22.x line**, npm and a WebGL browser. The hosted gym is private. The local demo runs the full editor with an isolated account and local storage, without cloud credentials or paid API keys.

```bash
git clone https://github.com/PhillipVedder/gym-paradise.git
cd gym-paradise
npm ci
npm run demo
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). Start with **After Hours** and choose **Explore**. To see every model, choose **Layouts → Paradise showcase → Load example gym**. Stop the demo with Ctrl+C. Saves stay in `.wrangler/demo`.

<details>
<summary><strong>Run the checks and regenerate previews</strong></summary>

```bash
npm run check
npm run build
npm run test:api
```

GitHub Actions checks formatting, types, lint, logic, geometry, the production build and API isolation. For the separate desktop and touch flows, install Chromium with `npx playwright install chromium` and run `npm run test:browser` after the build.

Run `npm run render:previews` to regenerate the four STL files and the floor plan. See [development](docs/development.md) for setup, [testing](docs/testing.md) for coverage and [the roadmap](docs/roadmap.md) for open work, including physical iPhone Safari testing.

</details>

## Project notes

[Product story](docs/product-direction.md) · [User guide](docs/user-guide.md) · [UX decisions](docs/design.md) · [Gym research](docs/equipment-research.md) · [Asset credits](docs/assets.md)

Built by [Phillip Vedder](https://github.com/PhillipVedder) with AI-assisted development. Original work is available for review with [all rights reserved](LICENSE). [Third-party notices](THIRD_PARTY_NOTICES.md) · [Feedback](CONTRIBUTING.md) · [Security](SECURITY.md)
