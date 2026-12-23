# Terrain and placement

## Coordinates

Metres. East is +x, south is +z and up is +y. Local +z faces out the front.
[rot2](../../src/engine/geometry.ts) rotates a local offset by the building's
`ry`. Add the building origin to get world coordinates.

```text
x = originX + lx * cos(ry) + lz * sin(ry)
z = originZ - lx * sin(ry) + lz * cos(ry)
```

## Foundations and water

[placements.ts](../../src/towns/hollow-pine/placements.ts) lists every building.
`streetBuilding(name, beds, who, side, z, house, extra)` places one on the street.
The `WEST` row faces east and the `EAST` row faces west.
[terrain.ts](../../src/towns/hollow-pine/terrain.ts) holds the river, street and heights.

- `naturalHeight` is the base height. `ctx.H` includes street levelling and
  [building pads](../../src/engine/heights.ts). Use it to place ground props.
- Give buildings a pad or piles. `buildingPads` includes porches for buildings with
  `gy` unless pads are disabled. The floor is normally `gy + gh`. An explicit
  `floor` overrides it.
- `ctx.W` uses `waterHeight(z)` for the river. Keep pads clear of the channel. The east
  row uses a shorter falloff of 2 m.
- Check [terrain meshes](../../src/engine/terrain.ts), foundation corners,
  porch steps and the [bridge deck and rails](walking.md) together.
