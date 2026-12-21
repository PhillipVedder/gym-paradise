# Asset provenance

The app loads equipment, room textures and typography from the repository. No manufacturer CAD, Sketchfab meshes or personal reference photos appear in the distribution. The [equipment guide](product-models.md) lists sources and dimensions for each independent model.

## Portfolio media

The [screenshots and walkthrough](images/README.md) come from the application and its scene renderer. The cover and project graphics use the app’s original wordmark, colour palette and equipment renders. The [four STL previews](models/) come from the same factory as the editor.

## Artwork

`public/art/paradise-mural.png` is the original AI-generated comic mural. The art direction called for adult athletes, inked outlines, charcoal shadows and violet and cyan highlights in a wide composition. The two newer murals and their use in the panoramic setting are described below.

## Catalogue and typography

The 42 images in `public/equipment` are transparent WebP renders of the project's own procedural machines. The [catalogue generator](../scripts/render-catalogue.mjs) uses the same geometry factory as the editor and a separate studio camera. The interface uses self-hosted Manrope and Barlow Condensed. [Font licences](../THIRD_PARTY_NOTICES.md#fonts) are included with the project.

## Studio reflections

`public/environments/studio.env`: BabylonJS Assets, https://github.com/BabylonJS/Assets/blob/master/environments/studio.env. CC BY 4.0; original license retained at `public/environments/LICENSE.txt`. File used unchanged for physically based material reflections; attribution also appears in the app Research tab. Downloaded 6 September 2026.

## Sketchfab sourcing review

The review covered two models by [Mike · 3D Muscle Model](https://sketchfab.com/mikeshortall1991) on 6 September 2026.

The public metadata reported `isDownloadable: false` and no licence for either file at the time of review. The app links to the listings for reference.

- [Hip Thrust Glute Drive Machine](https://sketchfab.com/3d-models/hip-thrust-glute-drive-machine-plate-loaded-24a2f90f299c456b8668d4b0b0855fb9): 13,186 triangles, 6,917 vertices. Creator describes a standalone plate-loaded gym machine. Strong candidate if a suitable download and reuse licence become available.
- [Dual Functional Trainer](https://sketchfab.com/3d-models/dual-functional-trainer-gym-fitness-machine-21bc1760bef745f7b4b966727a3733e6): 80,228 triangles, 40,265 vertices. Creator says it is inspired by Prime's functional trainer. Requires a mobile asset/performance review as well as a licence and downloadable file.

## Gym interiors

The [room study](gym-interiors.md) records the architectural references. The app serves the following assets locally.

- `public/art/instinct.webp` and `velocity.webp` are original AI-generated paintings created for this project. Instinct pairs a boxer with a tiger. Velocity pairs strength and sprinting figures. Full wall combines both. `paradise.webp` is a smaller delivery copy of the original Paradise painting.
- Rubber granules, turf fibres and folded roof panels use project-generated colour and normal maps. Wall washes, signage, lane markings and equipment contact shadows use drawing code at runtime.
- The floor uses colour, packed occlusion/roughness/metalness and OpenGL normal maps from [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001). The walls use colour and OpenGL normal maps from [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007). Both sets are [Poly Haven CC0 assets](https://polyhaven.com/license). The wall colour map was converted to WebP.
