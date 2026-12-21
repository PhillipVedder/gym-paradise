# Building the room around the machines

In **Layouts → After Hours**, switch to **Explore** and follow the purple lane. Watch the edges of the overhead lights move across the frames as you walk. At the end of the lane, turn towards the dumbbells. The mirror shows the equipment behind you and the entrance at the far end.

![First-person view near the end of the lane, facing the illuminated mural and mirrored dumbbell zone](images/mirror.jpg)

## References and decisions

[![The same camera angle with four lighting and material presets](images/finishes.jpg)](README.md)

The starting point was a set of Fitness Cartel photographs. They showed nested violet and white lights, exposed roof services, long free-weight walls and artwork extending above the mirrors. The table separates that visual brief from the other clubs that informed the room.

| Reference                                                                                                                       | What stood out                                                              | Interpretation in Gym Paradise                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [Fitness Cartel Albion Park, lighting installer](https://fitnessaudioshop.com.au/blogs/case-studies/fitness-cartel-albion-park) | The spin and boxing rooms use different lighting arrangements.              | Separate controls for fixtures, white light and colour intensity.                                        |
| [Gold’s Gym Venice](https://www.goldsgym.com/locations/ca/venice/)                                                              | Long runs of free weights, repeated stations and clear sightlines.          | Two dumbbell racks at the end of the lane, backed by a continuous reflection.                            |
| [Warehouse Gym Springs, Dubai](https://www.vshd.net/projects/whg-springs/)                                                      | VSHD uses mirrors and recessed lighting to give a room more apparent depth. | A shared reflection across glass panels, with a choice of slim joints, exposed frames or light channels. |
| [Warehouse Gym D3, Dubai](https://www.vshd.net/projects/whg-d3/)                                                                | Suspended lights establish a rhythm across the ceiling.                     | Repeating bays measured from the current room, including hanging brackets and housings.                  |
| [Third Space City, London](https://www.thirdspace.london/clubs/city/)                                                           | The functional training area has a rig and a 15 m sled track.               | A resizable strip of textured turf, with ticks every metre and optional labels every five metres.        |

## How to change the look

In **Style**, a preset changes finishes while retaining machine positions. Use **Layouts → Save copy** first to keep a favourite combination.

- **Lighting** sets the fixture shape, white light, accent colour, accent intensity and overall brightness. Set accent intensity to zero to check the room under white lighting.
- **Walls, floor & mirrors** controls surfaces and mirror placement. Try rubber with visible seams in a free-weight room, or concrete with overhead panels for a brighter studio.
- **Wall art & signage** offers a panoramic composition, two individual paintings, the original Paradise mural and personal uploads. Full wall uses separate side portraits where space permits. Artwork retains its proportions as the room changes. Use the high position to clear the mirror in a low room.
- **Room & architecture** includes a roof preview. Explore restores the full ceiling. Plan hides it to keep the floor clear.

## Rendering choices

**One fixture layout.** [Ceiling geometry](../lib/gym-ceiling.ts) and [material shaders](../lib/room-lighting.ts) share a [grid in metres](../lib/gym-design.ts). A surface samples its nearest bay for diffuse light and projects a view ray towards the ceiling for highlights. This bounds the shading work as the room grows. The calculations approximate spill and reflections. They do not simulate light transport, occlusion by every beam or measured illuminance.

**One live mirror.** [The room renderer](../lib/gym-room.ts) uses a single planar reflection for the selected wall, excludes the glass and placement guides, and follows the canvas aspect ratio. The reflection targets roughly 0.63 megapixels on coarse pointers and 1.54 megapixels elsewhere at most. In Build, cutaway walls change what the mirror can see.

**Materials at a consistent scale.** Concrete colour, surface relief and roughness share texture coordinates. Rubber and grass use separate colour and normal maps. The floor shader draws seams in world space and softens them with distance. [The lane](../lib/gym-surfaces.ts) shares a single atlas for marks and numbers. [Contact shadows](../lib/gym-contact.ts) project each machine’s lowest faces into a small reusable texture. It moves with the machine and is released when its last copy leaves.

## Verification

[Room tests](../tests/gym-room.test.mjs) check geometry bounds, the mirror plane, low ceilings, material reuse and texture scale. [Browser tests](../scripts/test-browser.mjs) switch and undo a mural on laptop and phone layouts and flag shader compilation errors. Compare the [Build](images/build.jpg), [Plan](images/plan.jpg) and [Explore](images/explore.jpg) captures of the same room. Physical iPhone Safari performance still needs a device test.

[Asset sources](assets.md) · [Controls](user-guide.md) · [Architecture](architecture.md)
