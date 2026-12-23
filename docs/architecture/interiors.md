# Buildings and furniture

## Keep the data in sync

The name in [placements.ts](../../src/towns/hollow-pine/placements.ts) selects
`interiors.buildings[name]` in [interiors.ts](../../src/towns/hollow-pine/interiors.ts).
Its `building` ID must match both the GLB and the JSON in
[town assets](../../src/towns/hollow-pine/assets). A missing pair or incomplete
layout stops construction and identifies the building.

[RoomSpec](../../src/engine/types.ts) holds a name, width share, description
and optional bed count. Rows run from front to back. The [floor plan](../../src/app/floorplan.ts)
uses row depth and width shares for room outlines. Names and beds affect room
colours. Descriptions appear in the room list. Keep the building bed count,
room capacities and total `hpSleeps` in sync.

## Blender buildings

Follow the [scene export guide](../../art/README.md#building-scenes). The GLB
supplies the shell and furniture. The matching JSON supplies room bounds,
clearances, structural collision, stairs and smoke anchors. When moving a door
or wall, update the matching layout, town dimensions and plan shares as needed.
Keep `draws` and the order of `textures` stable so later objects and materials
stay reproducible.

The [loader](../../src/towns/hollow-pine/buildings.ts) joins rooms by floor,
row and column and measures fixtures before the [static bake](../../src/engine/bake.ts).
It checks the `hp*` fields once and stops on an invalid or missing one. Only
`hpModel` and `hpSleeps` are optional.
Each `BuildingPlace` keeps the result as plain `data` and Three.js `model`
groups. See the [types](../../src/towns/types.ts).
Static meshes batch by material, layer and attribute layout. Parts that cannot
merge stay in their cutaway layer.

## Changing a chair

- Move the chair in Blender. Keep its unique `hpId` and update `hpRoom` and
  `hpLayer` if it changes rooms or floors. Save and export the building.
- The chair's measured bounds set its plan symbol. With `hpSolid` enabled,
  the same bounds define barriers and a walkable top. Check `room.keep` for
  passages and `room.used` for occupied space.
- Compare the plan and cutaway. Check [walking](walking.md) around the chair
  and run the [route check](../workflows/testing.md#route-check). For intentional
  fixture count changes, update the expected total in [walk.ts](../../tests/walk.ts).
- Run `npm run world:export` and commit the updated world data.

## World data for the server

[hollow-pine.json](../../src/world/hollow-pine.json) holds the plain town data
that Node needs: buildings, rooms, fixtures, collision, stairs, ground pads,
the bridge, trees, horses, named lamps and the spawn point. Never edit it by hand.

- Run `npm run world:export` after changing a building GLB or layout JSON,
  a placement, a room name or bed count, the bridge, trees, horses, pads
  or a lamp with an ID. Review the diff and commit it with the change.
  Descriptions, textures and other lamps are not in the file.
- [format.ts](../../src/world/format.ts) defines and checks the fields. Names
  match the [town types](../../src/towns/types.ts). A fixture's `id` is its
  Blender `hpId`, unique within the building. Keep it when moving the item,
  because the simulation will refer to it.
- `loadTown()` in [town.mjs](../../server/town.mjs) reads the file in Node.
  Vite compiles the shared TypeScript. `land.H(x, z)` gives the ground height
  from the same [formulas](../../src/towns/hollow-pine/ground.ts) as the
  browser. Keep Three.js out of the files it imports.
