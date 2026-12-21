# Testing and validation

## Automated checks

GitHub Actions runs this sequence on pushes to `main` and pull requests:

```bash
npm ci
npm run check
npm run build
npm run test:api
```

The workflow uses read-only repository permissions and pinned action revisions. It has no hosted database credentials and does not deploy the app. Dependency-update pull requests are grouped and scheduled monthly.

| Layer                         | Coverage                                                                                                              | Important limit                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| TypeScript / Oxlint / Oxfmt   | Strict types, correctness rules, shared formatting across maintained source                                           | Static checks do not prove interaction quality       |
| Pure logic tests              | Camera maths, placement, room resizing, record validation, safe exports, example layout                               | They do not render pixels                            |
| Babylon NullEngine            | Finite geometry, mesh disposal, mirror planes, room changes                                                           | No physical GPU or Safari renderer                   |
| Demo proxy tests              | Fixed identity, credential stripping, same-origin requests, hostile Host/Origin rejection                             | Local tooling is not internet authentication         |
| Production Worker integration | Revision conflicts, owner isolation, image storage/access, record round trips, rejected input and cross-origin writes | Local emulation, not hosted gateway end-to-end tests |

API integration tests apply the same Wrangler migrations as the demo, then serve the built Worker directly in Miniflare with temporary D1 and R2 storage. This avoids development server restarts during writes. Every request runs once, and the runner disposes of the Worker and removes the temporary state on exit. No test fixture is sent to the hosted site.

## Portfolio checks

The [showcase suite](../tests/gym-example.test.mjs) verifies the 44 reachable stations, checks each step on the computed routes and compares the published diagram with the generated SVG. The [model suite](../tests/product-models.test.mjs) reads the four binary STLs, checks their structure and verifies their bounds against the catalogue. Update these files with `npm run render:previews`.

## Browser checks

Desktop Chromium and phone-sized Chromium touch emulation have been used to inspect:

- Loading the complete showcase and switching between Build and Explore.
- Preview placement, collision feedback, cancelling, bin deletion and Undo.
- Orbit/pan, zoom, two-finger gestures, and room/art resizing.
- Customisation dialogs, layout persistence and the mobile catalogue.
- Mural selection and undo at both widths. Shader compilation errors reported to the browser console fail the smoke test.
- Visual review of the four presets in Explore, including the mirrored wall, floor and machine contact shadows.

The [browser smoke test](../scripts/test-browser.mjs) exercises the production build with a separate temporary local account. It checks desktop dragging, touch placement, rotation, undo and redo, favourites, delayed saves, named copies, reloads and mode changes. See [development](development.md) for browser setup. Run `npm run test:browser` after `npm run build`. This is an optional local check outside the default CI workflow.

Screenshots in the README are captures from the running app. Visual quality, native share sheets and video playback still need manual review.

## Physical iPhone verification still required

Test on actual Safari before claiming full iPhone support. Record the device, iOS version, room contents and reproduction steps. Check sustained frame rate, heat/memory pressure, camera image formats, multi-touch, optional model downloads, and screenshot/video exports.

Open validation work includes sustained frame timing, a full accessibility audit, penetration testing and production load tests. See the [roadmap](roadmap.md) for the next checks.
