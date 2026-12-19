# Buildings and furniture

## Keep the data in sync

The name in [town.ts](../../src/towns/hollow-pine/town.ts) selects
`interiors.buildings[name]` in [interiors.ts](../../src/towns/hollow-pine/interiors.ts).
Keep names, occupants and bed counts aligned. Each building's beds must match
the sum of room capacities and the sleeping places actually present.

[RoomSpec](../../src/engine/types.ts) holds a name, width share, contents text
and optional bed count. Rows run from the front of the building to the back.
[rooms](../../src/interior/rooms.ts) converts those shares into local bounds.
[fitout](../../src/interior/fitout.ts) adds partitions, doors and upper floors.

## Blender buildings

Follow the [scene export guide](../../art/README.md#building-scenes). The
[building loader](../../src/towns/hollow-pine/buildings.ts) reads the room
and object data before the static bake. Changing prose cannot move a chair.
A building without a layout file still uses the original rules below.

## Legacy room text and geometry

Check the matching branch of [fill](../../src/interior/fill.ts) before editing
prose. Order matters. For example, a barber shop must avoid the general shop
branch. Bedrooms use bed count first. A bunk sleeps two and an odd bed becomes
a single. `wide` selects a double when capacity allows. Words such as `stove`,
`hearth`, `loom`, `rifle` and `cradle` can add objects. On the ground floor,
`stair` or `ladder` in the description guides stair placement.

## Changing a chair

- [F.chair and F.table](../../src/interior/furniture.ts) define the meshes.
  Chairs can belong to a table group, so its bounds include them.
- [wallPut and midPut](../../src/interior/rooms.ts) measure the rotated group
  before baking. Check `room.keep` for reserved passages and `room.used` for
  occupied space. An item without a valid placement can be omitted.
- [furn](../../src/app/floorplan.ts) draws schematic symbols separately.
  Verify both the plan and the rendered room.
- Check [collision and walkable tops](walking.md) and run the
  [route check](../workflows/testing.md#route-check).
