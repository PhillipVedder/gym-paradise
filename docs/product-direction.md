# Why I built Gym Paradise

I want to own a private gym one day. Whenever I find a machine I like, I think about where I would put it, what I’d want beside it and how much space I’d have left. I wanted to take those photos, lay out the equipment and walk through the room before buying a single plate.

[![The mirrored wall at the end of the training lane](images/mirror.jpg)](README.md)

## The first design problem

Drawing a layout and judging it at eye level need different controls. In an early build, I could zoom into a corner but couldn’t pan across it. Adding a machine meant finding it at the back of the room and dragging it into place.

I added **Pan** and an overhead **Plan** view alongside **Orbit**. A translucent preview now follows the pointer from the equipment tray. On a phone, a horizontal swipe browses the catalogue and a vertical drag begins placement. Tapping gives an alternative when a precise drag is difficult.

## Two ways to check the room

In **After Hours**, the 33-piece starting gym, the violet lane runs towards the mirrors. The lighting draws your eye to the same place the camera can walk.

In **Paradise showcase**, the 44-piece example, the challenge is circulation. There’s a boxing ring, a long cable crossover and three adjustable benches alongside the other stations. [A half-metre grid search](architecture.md#testing-a-walkable-floor-plan) checks that each one has a reachable approach from the entrance.

## Keeping the real machine in the picture

A product name and a 3D asset are different pieces of information. When I save a photo from a gym, I want to keep the exact make and model even if I only have a similar shape available in the editor. Collection entries store those notes separately from the equipment type used for placement. Optional recognition helps narrow the choice. I confirm the match.

The same idea carries into training. A weight on one machine can feel different on another, even for the same exercise. The log compares sets for the same machine, exercise and unit. A layout export leaves that history behind.

## Deciding what to build next

I want to see how the largest example performs on a physical iPhone while recording a portrait tour. I also want to test whether someone can place and adjust equipment without dragging on the canvas. Those checks take priority over adding more kinds of rooms.

[Visual tour](README.md) · [Design decisions](design.md) · [Roadmap](roadmap.md) · [Project home](../README.md)
