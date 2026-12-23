# Walking and collision

[stepWalker](../../src/sim/movement.ts) moves one walker, resolves obstacles with
`collide` and finds the highest reachable surface with `groundAt`. The browser
and Node share these rules. Each walker keeps its own state.

[walkTick](../../src/app/walk.ts) turns [input](../../src/app/walk-input.ts) into
a direction and speed on each [frame](../../src/app/loop.ts), then sets the
camera and room lights. The body radius is 0.38 m and the step limit is 0.55 m.
Walking and running speeds are 3.2 and 6.2 m/s. Jump speed is 6.2 m/s and
gravity is 20 m/s².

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
