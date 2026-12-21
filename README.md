<div align="center">

# Gym Paradise

**Design a private gym and walk through it in 3D.**

A phone and desktop editor built with TypeScript, React and Babylon.js.

[![CI](https://github.com/PhillipVedder/gym-paradise/actions/workflows/ci.yml/badge.svg)](https://github.com/PhillipVedder/gym-paradise/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Babylon.js](https://img.shields.io/badge/3D-Babylon.js-BB464B)

[Try locally](#try-it-locally) · [Design review](docs/design.md) · [Architecture](docs/architecture.md) · [Development](docs/development.md) · [Roadmap](docs/roadmap.md)

</div>

![Gym Paradise editor showing the After Hours template](docs/images/build.jpg)

## Why I built this

Owning a private gym is a long-term ambition of mine. I wanted to put the machines I enjoy using in one room, stand at the entrance and see how it would feel to train there. That idea became a browser-based editor with two views of the same space.

## What you can do

- **Build** from 42 equipment types. Drag a preview onto the floor, rotate it, check the fit and keep up to 12 named layouts. Switch to Plan to check spacing from above.
- **Inspect** [all 42 models](docs/product-models.md) in 3D. Find a Hammer Strength or Technogym machine by product code, rotate it and check the footprint before placing it.
- **Style** the [gym interior](docs/gym-interiors.md) with suspended lights, live mirrors, measured turf, rubber or concrete flooring, and your own wall art.
- **Explore** at eye level with touch controls or a keyboard. Record a walk-through in landscape or vertical 9:16, review it and download or share it on supported devices.
- **Collect** a real machine using a photo and model notes. Optional text recognition and image suggestions help match it with a similar model.
- **Train** by tapping a nearby machine to log your sets. Compare weight and reps for the same exercise and unit over time.

<table>
<tr>
<td width="70%"><img src="docs/images/explore.jpg" alt="First-person view of the gym's equipment and lighting" /></td>
<td width="30%"><img src="docs/images/mobile.jpg" alt="Phone-sized gym editor with equipment catalogue and touch controls" /></td>
</tr>
<tr><td>First-person exploration</td><td>Phone-sized layout</td></tr>
</table>

Captured in the local demo with the After Hours layout. The phone view uses Chromium touch emulation. [See the overhead plan](docs/images/plan.jpg).

## Try it locally

Use **Node.js 22.13+ within the 22.x release line** and npm. No paid API key, cloud account, or database installation is needed. You need internet access to install dependencies. Optional recognition tools download models on request.

```bash
git clone https://github.com/PhillipVedder/gym-paradise.git
cd gym-paradise
npm ci
npm run demo
```

Open **http://127.0.0.1:3000**. Choose **Layouts → Paradise showcase → Load example gym** to explore all 42 catalogue types in a 44-piece warehouse layout. Try dragging a machine from the library, change the lighting in Style, then switch to Explore.

The command builds the app, applies migrations to local emulated storage, and starts a local demo account. Saves stay in `.wrangler/demo`. Stop with Ctrl+C. See [development instructions](docs/development.md) for controls, troubleshooting, and the hosted authentication boundary.

The hosted app is private. The local demo lets reviewers run the full editor with isolated storage.

## Engineering highlights

| Challenge                           | Implementation                                                                                             | Evidence                                                                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Detailed equipment on a phone       | Merge parts by finish and share geometry between copies while retaining individual colours and selection   | [Machine factory](lib/gym-machines.ts), [geometry tests](tests/product-models.test.mjs) |
| Predictable 3D editing              | Shared layout validation, preview placement, room bounds, overlap checks, and undo/redo                    | [Layout logic](lib/gym-data.ts), [tests](tests/gym-data.test.mjs)                       |
| Comfortable navigation              | Separate orbit/pan tools, cursor-centred zoom, touch gestures, and bounded render resolution               | [Camera maths](lib/gym-camera.ts), [tests](tests/gym-camera.test.mjs)                   |
| Safe saves across devices           | Revision-based conditional writes reject stale updates instead of overwriting them                         | [State API](app/api/state/route.ts), [integration checks](tests/api-smoke.mjs)          |
| Private photos and portable layouts | Owner-scoped media access; shared exports remove private references                                        | [Storage boundary](lib/server-store.ts), [record validation](lib/gym-records.ts)        |
| Responsive optional recognition     | Lazy-loaded OCR and image-category inference; image inference runs in a worker and needs user confirmation | [Matching](lib/machine-match.ts), [worker](workers/machine-vision.ts)                   |
| Maintainable room graphics          | Geometry lifecycle tests check disposal, finite bounds, and mirror planes without needing a GPU            | [Room tests](tests/gym-room.test.mjs)                                                   |

**Stack:** TypeScript · React 19 · Babylon.js · Tailwind CSS · Vinext / Vite · Cloudflare Workers, D1 and R2 · Drizzle schema/migrations · Node test runner · Oxlint / Oxfmt.

[Architecture and trade-offs →](docs/architecture.md)

## Verify the project

```bash
npm run check      # formatting, strict types, lint, unit/geometry tests
npm run build      # browser bundles and production Worker
npm run test:api   # isolated local D1/R2 integration tests; cleans up afterwards
```

GitHub Actions runs the same commands on pushes and pull requests. There are no cloud credentials in CI. [Testing scope and limitations →](docs/testing.md)

## What's next

Physical iPhone Safari testing, accessible alternatives to more canvas interactions, and manufacturer validation of the equipment models are the next priorities. Exact manufacturer meshes, automatic exact-machine identification, public visitor links, and arbitrary floor plans are **not implemented**. Equipment geometry is an original visual approximation, not a purchasing or architectural specification. See the [prioritised roadmap](docs/roadmap.md).

## Project notes

- [User guide](docs/user-guide.md) — controls and current feature boundaries.
- [Equipment research](docs/equipment-research.md) — primary-source examples from 23 gym chains and destinations.
- [Gym interiors](docs/gym-interiors.md) — how real clubs informed the room, lighting and materials.
- [Asset provenance](docs/assets.md) — equipment geometry, murals, scanned surfaces and reflections.
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Third-party notices](THIRD_PARTY_NOTICES.md).

Built by **[Phillip Vedder](https://github.com/PhillipVedder)** through iterative, AI-assisted development. This repository records the implementation, design decisions, tests, and remaining limitations.

Original project code is published for review with **all rights reserved**. Third-party components and assets retain their own licences. See [LICENSE](LICENSE).
