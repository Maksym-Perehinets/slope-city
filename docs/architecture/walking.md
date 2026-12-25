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
and a shift by permanent IDs. [places.ts](../../src/sim/places.ts) finds where to
stand, sit and lie from the furniture in the world data.

- [residents.ts](../../src/sim/residents.ts) advances everyone in fixed steps of
  3 clock seconds. Ticks only decide how many steps run, so tick size, speed and
  viewers never change the result. Someone who stands still skips to the next
  change.
- **Needs** come from two saved clock times in [needs.ts](../../src/sim/needs.ts).
  Hunger fills up in 8 hours after a meal. Tiredness fills up in 16 hours awake and
  empties in 8 hours of sleep. Both start to matter at three quarters.
- Every step has three parts. `allowed` in [choice.ts](../../src/sim/choice.ts) lists
  what the clock and the rules permit. `choose` picks one by need and priority.
  `setOut` and `finish` in residents.ts do it. An AI model could later replace `choose`.
- **Priorities**, most important first:
  1. Finish what they started. Only work and quiet things can wait.
  2. The lamp, during the shift and in the first hour after it.
  3. Washing, in the first hour after getting up.
  4. A meal when hungry. No meal starts in the hour before getting ready, dusk or
     closing. A shift has one break.
  5. The front door and then the bar, from 45 minutes before the shift.
  6. Bed when tired, after the shift.
  7. Quiet things before the shift, each once.
- Each record lists its errands with one or more stops. The first free one of a kind
  is used, so a cold meal at the bar follows the kitchen. Only a resident changes a
  lamp in automatic mode, when they reach it.
- The shift gets anyone out of bed. Asleep or on the way to bed, the lamp waits for
  the next shift.
- With no way to something, they tell it once, do the next best thing and try again
  every 5 clock minutes. They stand still only when nothing else is left.
- **Very long gaps:** at the start of each shift the state is compared with the days
  before. Once it repeats, so does everything after it, and whole cycles are skipped
  except the last 10 days. This is exact for any cycle. The barman needs at most
  three days to settle. [needs.mjs](../../tests/needs.mjs) checks that.
- [findRoute](../../src/sim/route.ts) searches a 10 cm grid with `groundAt` and
  `collide`, then keeps the corners. It closes the sides of stairs, because the
  walking rules let a player step under or onto them there. Residents also stay clear of
  the open leaves of inside doors. `doorLeaves` in [walk-map.ts](../../src/sim/walk-map.ts)
  derives them from the 1.3 × 1.8 m clearance around each doorway in `room.keep`.
- Someone without progress for one second on screen looks for another way. A
  resident that cannot reach home when a save loads starts again from the schedule.
- `GET /api/residents` returns the clock, pose, activity, needs in percent and the
  poses of the last three seconds. The [page](../../src/app/live-residents.ts) replays them 1.5 s
  late, and the lamp with them. It never decides anything.

## Trace a blocked route

- The [building loader](../../src/towns/hollow-pine/buildings.ts) copies local
  wall barriers, floor surfaces and stairs from each [JSON layout](../../src/towns/hollow-pine/assets).
  It adds barriers and walkable tops from [solid fixture bounds](interiors.md#changing-a-chair).
  Stacked goods share a footprint. Check `place.data.col` for barriers,
  `surf` for walkable rectangles and `stair` for the climb.
  See [building data](../../src/towns/types.ts) and [tuple definitions](../../src/interior/collision.ts).
- Outdoors, pines and horses are round obstacles from `ctx.trees` and `ctx.obst`.
  Other large things add barriers to `ctx.wcol` through `solidLine`, `solidPost`,
  `solidBox` and `addFence` in [kit.ts](../../src/towns/hollow-pine/kit.ts), from the same
  numbers that place the model. Things below half a metre stay passable. Run
  `npm run world:export` after moving one.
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
