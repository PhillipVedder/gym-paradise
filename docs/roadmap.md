# Roadmap

The next milestone is a complete session on a physical iPhone, from a new layout to a saved tour. The browser editor and local demo are available now.

## Next checks

| Question                                                   | How to check it                                                                                                                                        |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Does the largest example stay responsive on iPhone Safari? | Load all 44 pieces, explore near the mirror and record a portrait tour. Record device, iOS version, frame timing, memory behaviour and export results. |
| Can someone build a gym without precise dragging?          | Complete placement, rotation, selection, removal and undo with the keyboard and screen reader. Document remaining canvas-only steps.                   |
| Where does rendering time go?                              | Compare the same camera path with and without the mirror, shadows and lighting effects. Profile before changing mobile quality limits.                 |
| Is local review reproducible on Windows?                   | Start with a fresh checkout and run the documented demo, browser checks and integration tests.                                                         |

## Design questions

- **Equipment fidelity.** Compare model measurements with verified product records. Evaluate third-party meshes for download rights, redistribution, scale and rendering cost before adding them.
- **More room shapes.** Explore separate wall segments, training zones and mirror runs. Irregular floor plans also need new collision, camera and wall-placement rules.
- **Sharing.** Evaluate revocable, read-only visitor links. The current layout export already excludes private photo references and training records. A hosted visitor view would need its own access checks.

## Shipped milestones

| Milestone                              | What changed                                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [Gym interiors](gym-interiors.md)      | Shared fixture lighting, live mirrors, textured rubber and concrete, turf markings, machine contact shadows and original murals. |
| [Equipment library](product-models.md) | 42 original models with dimensions, product studies, interactive inspection and standalone GLB exports.                          |
| [Editing and tours](design.md)         | Overhead planning, keyboard and touch placement, named copies, favourites and vertical walkthroughs.                             |
| [Saved gyms](architecture.md)          | Validated account state, revision checks, recovery drafts, private media, collection entries and training logs.                  |
| [Local review](development.md)         | A local account, emulated database and object storage, automated checks and browser exercises.                                   |

[Project home](../README.md) · [Test coverage](testing.md)
