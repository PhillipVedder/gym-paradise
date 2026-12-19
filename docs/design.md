# Designing for the first walk through a gym

The starting point was a personal ambition. If you could own a private gym, which machines would you keep, and what would it feel like to walk in? The test for the editor is whether someone can answer both questions on a phone.

![After Hours seen through the first-person camera](images/explore.jpg)

## Review of the earlier build

These are observations from reviewing the earlier editor, its code, the project brief and the gym references. They are design judgements, with no claim of a formal user study.

| Friction                                                                                     | Decision                                                                                              | How to check it                                                                         |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Identical dumbbell symbols made it hard to recognise a station.                              | Render each machine with the real geometry factory. Show its approximate footprint below the picture. | Compare the cable station and bench cards with their translucent previews.              |
| The phone panel covered much of the room.                                                    | Move browsing into a horizontal tray. Reserve the vertical gesture for dragging onto the floor.       | Swipe across the catalogue, drag up to place, then tap Equipment to fold the tray away. |
| A distant view worked for planning but left the room feeling empty.                          | Start with a closer perspective and add a separate overhead projection.                               | Select Plan to line up stations, then return to Orbit.                                  |
| The camera could end up behind a wall. The mirror discarded the room side of its clip plane. | Batch each wall separately, hide the nearest walls while editing and reverse the clipping normals.    | Orbit behind the room. Switch to Explore and face the mirror.                           |
| Trying a new template put the current arrangement at risk.                                   | Keep named copies in the account, retain session undo and offer a portable JSON export.               | Save a copy, open an empty room and restore the copy after a reload.                    |
| A laptop walkthrough made an awkward starting point for a vertical clip.                     | Resize the actual 3D viewport before recording and capture just the canvas.                           | Enable 9:16, walk down the lane and check the downloaded video.                         |

## Visual direction

The user’s reference gyms had prominent murals, mirrored dumbbell rows, exposed ceilings and strong violet accents. After Hours organises the stations along a central turf lane. The lane gives the eye-level camera a destination and gives a first-time visitor a clear route through the room. A placement test samples this path from entrance to mirror.

In the editor, charcoal panels and compact tool labels leave the brightest colours in the room. The condensed italic wordmark carries the identity. Manrope handles dimensions, controls and workout entries. Selected modes use text, a highlighted background and a programmatic pressed state.

## GitHub references

- [Impeccable](https://github.com/pbakaus/impeccable) informed the critique of competing controls. The revised workspace removes prototype labels, the duplicate footer and repeated instructions.
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) informed the review of small-screen controls, focus states and reduced motion. The interface includes tap alternatives to dragging and a room list for selecting hard-to-reach machines.
- [Anthropic’s frontend design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design) informed the typography and the decision to make the interactive 3D scene the first thing a visitor sees.

These projects informed the review. The interface, renderer and equipment thumbnails live in this repository. The [test notes](testing.md) distinguish automated coverage, browser checks and physical device work that remains.
