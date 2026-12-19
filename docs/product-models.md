# Six machines in detail

In **Equipment**, filter by **Hammer Strength** or **Technogym**. The cube button opens a studio view. Drag to rotate, pinch or scroll to zoom, or use the camera buttons. Choose **Preview on gym floor** to try a position. A card tap goes straight to placement.

These are independently constructed, static visual approximations. Model names identify the real products that informed the designs. The manufacturers did not supply or certify the geometry. No brand logos, manufacturer meshes or downloaded community meshes are included.

<table>
<tr>
<td width="50%"><img src="images/leg-press.png" alt="The model inspector showing the Hammer Strength Linear Leg Press with inclined rails and a loaded sled"></td>
<td width="50%"><img src="images/skillmill.png" alt="The model inspector showing the Technogym Skillmill with a curved belt and two handle positions"></td>
</tr>
</table>

## Dimensions and files

The table lists published **length × width × height** in centimetres. In the editor the X axis spans the width and Z spans the length. Rotation also rotates the collision footprint. The dimensions describe the machine itself. A real installation also needs clearance for movement, access and maintenance.

| Product and manufacturer source                                                                                                                              | Dimensions (cm)    | Details modelled                                                                                          | GLB file                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| [Hammer Strength Iso-Lateral Incline Press](https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-incline-press) | 117 × 140 × 191    | Twin press arms, seat adjustment and six storage horns                                                    | [Incline press](../public/models/hsincline.glb) |
| [Hammer Strength Iso-Lateral Row](https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-iso-lateral-row)                     | 155 × 127 × 132    | Chest support, four grip positions per side and two loading sleeves                                       | [Row](../public/models/hsrow.glb)               |
| [Hammer Strength Linear Leg Press](https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-linear-leg-press)                   | 241 × 165 × 145    | Guide rails, sled, footplate, racking levers and four storage horns                                       | [Leg press](../public/models/hslinear.glb)      |
| [Technogym Skillmill](https://www.technogym.com/en-INT/product/skillmill_DJK0.html)                                                                          | 191 × 89 × 154     | Curved treads, rail system and resistance lever                                                           | [Skillmill](../public/models/tgskillmill.glb)   |
| [Technogym Adjustable Bench Pure](https://www.technogym.com/en-US/product/adjustable-bench_PG04.html)                                                        | 132.8 × 51 × 131.8 | Incline ladder, contoured pads, handle and wheels. The displayed incline is lower than the listed height. | [Bench](../public/models/tgpure.glb)            |
| [Technogym Ride](https://www.technogym.com/en-US/product/technogym-ride_DGC03U.html)                                                                         | 154.5 × 64.2 × 142 | Opposed crank arms, drop bars, flywheel housing and landscape display                                     | [Ride](../public/models/tgride.glb)             |

## Model sourcing

A community model would need an accessible file, a verifiable match to a product, permission for interactive use and redistribution, and a reasonable rendering cost on phones.

- [Hammer Strength Plateloaded 01](https://embed-3dwarehouse-classic.sketchup.com/model/97bcc015-80f6-4d35-9ad6-f4bebc8212d6/Hammer-Strength-Plateloaded-01) and [Technogym Personal Line](https://3dwarehouse.sketchup.com/model/c8540cb8-0e82-4bb5-a0bd-62cc0290cfd5/Technogym-Personal-Line) are on 3D Warehouse. The [SketchUp FAQ](https://help.sketchup.com/en/3d-warehouse/3d-warehouse-terms-use-faq) calls for individual developer approval for aggregation on a site.
- [Technogym Run Artis Unity](https://3dsky.org/3dmodels/show/technogym_run_artis_unity) is listed on 3dsky. [Sections 10.5.3–10.5.5](https://3dsky.org/faq/115/show) restrict distribution through libraries and online repositories.
- [Technogym Curved Treadmill](https://www.meshy.ai/pt-BR/posts/019f0389-c976-783d-b52b-a58ae14de584) appeared in search as a CC0 AI-generated asset with 654,844 triangles. Direct access returned HTTP 403. Its exact model identity, file and licence could not be verified.

These listings are research leads only. The project's existing rights reservation applies to the original work in this repository.

## Implementation

- [Catalogue metadata](../lib/product-catalogue.ts) supplies footprints, label aliases, source links and heights. A matching model label can suggest a product before broader category suggestions. Users still confirm their choice.
- [Hammer Strength](../lib/hammer-strength.ts) and [Technogym](../lib/technogym.ts) use [shared parts](../lib/machine-parts.ts) for shaped padding, metal frames, bearings, grips and cast plates. The [machine factory](../lib/gym-machines.ts) merges parts by material so frame and upholstery colours remain editable. A new placement reuses the room's finish materials.
- The room, [inspector](../lib/product-viewer.ts) and [exporter](../scripts/catalogue-scene.js) build the same geometry. The browser builds the editable version directly. It never has to fetch the six GLBs to open the editor. The GLBs are separate, self-contained glTF 2.0 exports for inspection in a 3D tool.
- [Tests](../tests/product-models.test.mjs) check floor contact, scale distortion, dimensions, selection IDs, a limit of six mesh groups and fewer than 32,000 triangles per machine. [Browser checks](../scripts/test-browser.mjs) also cover the inspector, placement, undo and reloading the full showcase. These budgets are regression guards. Physical iPhone frame rates remain unmeasured.

To regenerate just this set with the project dependencies and a Playwright browser installed, run `npm run render:catalogue -- --products`. Review and commit both the thumbnails and GLBs. The full catalogue command includes these six exports as well.
