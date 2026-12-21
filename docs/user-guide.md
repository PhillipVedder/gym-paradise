# User guide

## Your first room

New accounts open **After Hours**, a 33-piece gym with a violet training lane. Existing accounts open their last saved room. Select the name in the top bar to rename it.

- Open **Equipment** and search by machine name, category or description. The heart on each card saves a favourite in this browser. Use the heart beside the filter to show favourites.
- On a phone, swipe across the tray to browse. Tap the active tab again to hide it and give the room more space. On a laptop the same tabs sit on the left.
- Select the dimensions above the room to open the room list. Select a machine there to centre the camera on it.
- Choose **Layouts → Save copy** to keep the current arrangement. Each account has space for up to 12 copies alongside the working room. Changes to the working room leave copies alone. Opening a copy or template changes the working room. Undo restores the previous room during the session.
- **Empty room** keeps the current finishes. **Starter gym** opens the earlier 15-piece layout.

## Room customisation

- Dimensions: width and length 6–500 m, height 3.5–10 m. Resizing never removes machines; invalid shrinks are rejected. Placement, walking and the camera use the current dimensions.
- Four adjustable visual presets: After hours, Bright club, Orange iron and Electric blue.
- **Room & architecture** offers industrial, tiled or open ceilings and optional window panels. Use **Preview roof in Build** or enter **Explore** to see the fixtures.
- **Lighting** offers LED frames, strips and panels. Set warm, neutral or cool white, then adjust the accent colour and intensity separately from room brightness.
- Individual wall colours, paint/concrete/brick surfaces, rubber/concrete flooring, floor colour and seams, a live mirror with lit, framed or seamless panels on any one wall.
- Choose **Wall art & signage** to place Full wall, Instinct, Velocity, Paradise or an upload on any wall. Adjust width, height and position without stretching the image. Set the position to 90% or higher to reserve space for a mirror below. You can also choose the text, colour and wall for a personal sign.
- Movable, resizable coloured turf with metre marks and optional distance labels every five metres, default and per-piece frame/upholstery colours. Boxing ring, heavy bag stand, plyometric boxes and accessory storage added.
- Customisation is validated in browser and Worker, saved with the gym, included in undo/redo and retained in portable layout exports. Existing private media remains account-bound.
- The Sketchfab creator supplied by the user is documented under Research. Two relevant candidates are not downloadable and return no licence in the public API; no files from that collection are bundled.

The current room remains rectangular, with one mural, one mirror wall and one turf lane. Window panels provide a visual daylight treatment, not openings to a navigable outside world. These controls do not yet include arbitrary floor plans, multiple storeys or custom imported 3D assets.

## Example gym

Choose **Layouts → Paradise showcase → Load example gym**. Paradise showcase is a 32 × 36 m warehouse with all 42 catalogue types, 44 pieces including four adjustable benches, six training zones, a clear central walkway, a sled lane, purple lighting and a mirrored mural wall. The dialog includes a floor-plan preview and a portable example download. Loading uses normal layout history and cloud saves; Undo restores the previous layout during the session. Collection and workout data is preserved.

## Inspect equipment

Filter by brand under **All types**, or search for a name or model code such as `HSSM` or `MB43`. Tap the cube to rotate, zoom and check dimensions. Use **Product specs** or **Retailer specs** to open the reference. Choose **Preview on gym floor** to start placement. [See all 42 models and sources](product-models.md).

Old layouts keep the same positions. An elliptical, T-bar row or boxing ring that needs the earlier footprint can appear with **Scaled to fit saved layout**. Place a fresh copy to use its full dimensions.

## Camera and placement controls

- Use Orbit to rotate the room. Choose Plan for an overhead view with parallel edges. Drag empty floor to pan in Plan. Switch back to Orbit to restore the earlier perspective. Pan moves the view without changing its angles. Two fingers pan/pinch on touch screens; right-drag, Shift-drag or Space-drag pans on a laptop. Scroll zooms toward the cursor; resizing the browser preserves the zoom. Reset view restores the room framing.
- Drag from the phone catalogue vertically; horizontal swipes continue to browse it. A green footprint marks valid placement, red marks overlaps or room boundaries. Drops outside the canvas discard a new preview; cancelled existing drags restore their original position.
- Tap a card to preview, tap/drag on the floor to position, then Place. With the canvas focused, arrows move a preview by 0.5 m, R rotates, Enter places and Escape cancels.
- Rendering uses corrected HiDPI scaling, filtered subtle floor textures, bounded render resolution and balanced lighting to reduce grain and shimmer.

## Capture and share

Open **Share** to take a photo of the current view or prepare a clean walkthrough. To capture a portrait video, enable **Frame walkthroughs in vertical 9:16** first. Record up to 60 seconds without audio. Stop recording to preview the clip. Choose Download, or Share to apps if the browser supports sending the file to another app. Check any personal signs or uploaded artwork visible in the scene.

**Export layout** saves the current room as JSON without private photo references, collections or training records. It includes the room name and sign text. A **private account backup** includes the saved copies and your records. Restore it with Import layout on the original account to keep using uploaded images.

## Current experience

- 42 original equipment types, covering strength, cables, free weights, cardio and functional training. Searchable catalogue, up to 48 placements; drag a translucent 3D preview from the library, drop onto a clear floor position, or discard into the bin. Tap-to-preview, Place/Rotate/Cancel and keyboard placement are also available. Existing pieces can be dragged into the bin; undo/redo restores changes.
- Warehouse, original comic mural, mirror wall, physically based metal/upholstery materials, studio reflections, shadow maps, lighting themes, floor and frame finishes, and private custom wall art.
- First-person keyboard/touch walking with collision checks. Tap nearby equipment to open its training log.
- A private photo collection with exact real-world brand/model notes and source links. Wishlist records stay linked to similar 3D representations.
- On-demand Tesseract OCR and optional CLIP machine-category suggestions in a browser worker. Model downloads happen only when requested. User confirmation is required; no exact SKU or licensed-mesh search is fabricated. No paid AI API key is needed.
- Workout records, date, kg/lb, reps, exercise/settings, last set, maximum logged load, daily load chart and JSON export. Comparisons stay within machine, exercise and unit.
- D1 saves for layout, collection and training; R2 private photo bytes with ownership metadata. The trusted Sites user header scopes every request. Optimistic revisions reject concurrent overwrites. Browser storage holds recoverable drafts and supports migration from the previous local layout.
- Photos, clean first-person tour mode, and capability-detected video downloads (up to 60 seconds; MP4/WebM depending on browser). Manual screen recording remains the fallback.
- Shareable layout files strip private photo and collection references. Separate private account backups preserve records and account-bound image references.
- In-app Research tab and [equipment benchmark](equipment-research.md) cover 23 gym chains/destinations, with primary sources and explicit inventory limitations.

## Current boundaries

These are improved original visual approximations, not verified manufacturer replicas or accurate purchasing footprints. Automatic exact-machine identification and licensed exact-model retrieval need a verified brand/model catalogue and an asset pipeline. Account-authenticated Sketchfab candidates are documented, but no third-party machine model is bundled. Public visitor links, social profiles and published tour feeds are not enabled. The hosted site remains private.

Cloud saves load when the app opens. An open second device detects conflicting writes instead of silently overwriting them; refresh to read its newest cloud save. Keep a private backup before replacing a conflicting draft. Videos are exported, not retained in a cloud gallery. A private backup references images in the same account; it does not embed their bytes.

Real iPhone validation is still required for graphics speed, memory pressure, camera formats, OCR / CLIP downloads, and Safari MediaRecorder. Static checks and local API tests do not establish device compatibility. The CLIP worker and its approximately 22.5 MB WASM runtime are lazy loaded; model weights require a substantial separate first download. Weak devices may need manual type selection. Research confirms published examples, not every branch's complete inventory or commercial success.

For setup and verification, see [Development](development.md) and [Testing](testing.md).
