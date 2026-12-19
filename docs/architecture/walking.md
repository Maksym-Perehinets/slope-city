# Walking and collision

[walkTick](../../src/app/walk.ts) moves the walker, resolves obstacles with
`collide` and finds the highest reachable surface with `groundAt`.
[Input](../../src/app/walk-input.ts) and the [render loop](../../src/app/loop.ts)
drive it. The player radius is 0.38 m and the step limit is 0.55 m. Walking
and running speeds are 3.2 and 6.2 m/s. Jump speed is 6.2 m/s and gravity
is 20 m/s².

## Trace a blocked route

- [Building shells](../../src/engine/building.ts), [partitions and stairs](../../src/interior/fitout.ts)
  and [furniture](../../src/interior/rooms.ts) produce building-local data.
  `g.userData.col` holds barriers, `surf` holds walkable rectangles and
  `stair` describes the climb. See [tuple definitions](../../src/interior/collision.ts).
- [Town geometry](../../src/towns/hollow-pine/town.ts) supplies world barriers
  in `ctx.wcol` and surfaces in `ctx.wsurf`. Bridge rails and deck need both.
- `walkData` transforms local barriers and caches the result in `st.walk`.
  Reload after edits. Check the [local axes](terrain.md#coordinates) if the
  rendered doorway and the walkable opening disagree.
- Check both approaches to a doorway and both directions on a stair. Verify
  that a player jumping onto low furniture can get off again.

Run the [route check](../workflows/testing.md#route-check). For a specific
failure, `window.__walk` exposes `WK`, `walkStart`, `S()` and `spawnAt`.
Keep new debug switches in [debug.ts](../../src/app/debug.ts).
