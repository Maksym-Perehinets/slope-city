# Walking and collision

[stepWalker](../../src/sim/movement.ts) moves one walker, resolves obstacles with
`collide` and finds the highest reachable surface with `groundAt`. The browser
and Node share these rules. Each walker keeps its own state.

[walkTick](../../src/app/walk.ts) turns [input](../../src/app/walk-input.ts) into
a direction and speed on each [frame](../../src/app/loop.ts), then sets the
camera and room lights. The body radius is 0.38 m and the step limit is 0.55 m.
Walking and running speeds are 3.2 and 6.2 m/s. Jump speed is 6.2 m/s and
gravity is 20 m/s².

## Residents

The [server](../../server/world.mjs) moves residents with the same `stepWalker`.
The [records](../../src/world/residents.ts) link each one to a bed, a workplace
and a shift by permanent IDs.

- [residents.ts](../../src/sim/residents.ts) advances everyone in fixed steps of
  3 clock seconds. Ticks only decide how many steps run, so tick size, speed and
  viewers never change the result. Someone who stands still skips to the next
  change. After a very long gap most whole days are skipped.
- Each record lists its errands. A `door` errand is one stop on the way to work.
  A `lamp` errand keeps a lamp lit from dusk until the end of the shift. Someone
  walks there, stays two clock minutes and goes on. Only a resident changes a lamp
  in automatic mode, when they reach it. The world data has the lamp's position.
- Lamp errands start during the shift or right at its end. Asleep or on the way to
  bed, the lamp waits for the next shift. With no way free after closing, they try
  for one hour and then go to bed. The lamp stays as it is.
- [findRoute](../../src/sim/route.ts) searches a 10 cm grid with `groundAt` and
  `collide`, then keeps the corners. It closes the sides of stairs, because the
  walking rules let a player step under or onto them there. Residents also stay clear of
  the open leaves of inside doors. `doorLeaves` in [walk-map.ts](../../src/sim/walk-map.ts)
  derives them from the 1.3 × 1.8 m clearance around each doorway in `room.keep`.
- Someone without progress for one second on screen looks for another way. With
  no way free, they wait and try again every 5 clock minutes. A resident that
  cannot reach home when a save loads starts again from the schedule.
- `GET /api/residents` returns the clock, pose, activity and the poses of the last
  three seconds. The [page](../../src/app/live-residents.ts) replays them 1.5 s
  late, and the lamp with them. It never decides anything.

## Trace a blocked route

- The [building loader](../../src/towns/hollow-pine/buildings.ts) copies local
  wall barriers, floor surfaces and stairs from each [JSON layout](../../src/towns/hollow-pine/assets).
  It adds barriers and walkable tops from [solid fixture bounds](interiors.md#changing-a-chair).
  Stacked goods share a footprint. Check `place.data.col` for barriers,
  `surf` for walkable rectangles and `stair` for the climb.
  See [building data](../../src/towns/types.ts) and [tuple definitions](../../src/interior/collision.ts).
- Pines and horses are round obstacles from `ctx.trees` and `ctx.obst`.
- The [covered bridge](../../src/towns/hollow-pine/landmarks.ts) supplies world barriers
  in `ctx.wcol` and surfaces in `ctx.wsurf`. Bridge rails and deck need both.
- [buildWalkMap](../../src/sim/walk-map.ts) transforms local barriers to world
  metres. `walkData` caches the result in `st.walk`. Reload after edits. Check the [local axes](terrain.md#coordinates) if the
  rendered doorway and the walkable opening disagree.
- Check both approaches to a doorway and both directions on a stair. Verify
  that a player jumping onto low furniture can get off again.

Run the [route check](../workflows/testing.md#route-check). For a specific
failure, `window.__walk` exposes `WK`, `walkStart`, `S()` and `spawnAt`.
Keep new debug switches in [debug.ts](../../src/app/debug.ts).
