# Find a task

Pick the closest row. Follow the links or search for the named symbol.
Use the [browser checklist](workflows/testing.md) for all game changes.

| Task | Start here | Also check |
|---|---|---|
| Startup or loading | [Entry](../src/main.ts) → [loadModels](../src/engine/model.ts) → [openTown](../src/app/town-view.ts) → [build](../src/app/scene.ts) | [Viewer state](../src/app/state.ts), first shot and console |
| UI, fullscreen or input | [Markup](../index.html), [CSS](../src/styles/main.css), [controls](../src/app/controls.ts) | [Walk input](../src/app/walk-input.ts), keyboard and touch |
| Camera or cutaway | [Shots](../src/app/town-view.ts), [framing](../src/app/framing.ts), [setInside](../src/app/buildings.ts) | [Baked layers](architecture/rendering.md), both floors |
| Following a resident | [Camera](../src/app/follow.ts), [sinking walls](../src/app/see-through.ts), [buttons](../src/app/live-residents.ts) | [Follow test](../tests/follow.mjs), both moods and a phone page |
| Light, mood or pixels | [setMood](../src/app/scene.ts), [renderer](../src/engine/renderer.ts) | [Rendering](architecture/rendering.md), both moods |
| Road, river, bridge or foundation | [Valley layout](../src/towns/hollow-pine/terrain.ts), [ground heights](../src/towns/hollow-pine/ground.ts), [covered bridge](../src/towns/hollow-pine/landmarks.ts), [heights](../src/engine/heights.ts) | [Terrain](architecture/terrain.md), bridge approaches and floor heights |
| Shared clock and lamp | [Local service](../server/world.mjs), [clock](../server/clock.mjs), [controls](../src/app/porch.ts) | [World tests](../tests/porch.mjs), [local demo](../README.md#local-shared-lamp-and-clock) |
| Town data for the server | [Format](../src/world/format.ts), [Node loader](../server/town.mjs), [export](../scripts/export-world.mjs) | [When to re-export](architecture/interiors.md#world-data-for-the-server), [tests](../tests/world.mjs) |
| Residents in the simulation | [Who and when](../src/world/residents.ts), [needs](../src/sim/needs.ts), [choices](../src/sim/choice.ts), [doing it](../src/sim/residents.ts), [places](../src/sim/places.ts), [route finding](../src/sim/route.ts), [drawing](../src/app/live-residents.ts) | [Rules](architecture/walking.md#residents), [day](../tests/residents.mjs), [errand](../tests/errands.mjs) and [needs tests](../tests/needs.mjs), [browser test](../tests/barman.mjs) |
| Pine Knot porch lamp | [Blender export and preview](../art/README.md), [GLB loader](../src/engine/model.ts) | [Door lamps](../src/towns/hollow-pine/placements.ts), both moods |
| Trees, people or street props | [Vegetation](../src/engine/vegetation.ts), [figures](../src/engine/figures.ts), [props](../src/engine/props.ts), [horse model](../art/README.md#horses), [people](../art/README.md#townspeople) | [Town scenery](../src/towns/hollow-pine/scenery.ts), paths and seed |
| Water wheel, mine, antler circle or graveyard | [Landmarks](../src/towns/hollow-pine/landmarks.ts) | [Valley layout](../src/towns/hollow-pine/terrain.ts), [collision](architecture/walking.md) |
| Blender building or interior | [Edit and export](../art/README.md#building-scenes), [load the layout](../src/towns/hollow-pine/buildings.ts) | [Floor plan](../src/app/floorplan.ts), [walk test](../tests/walk.ts) |
| Building, door or stairs | [Blender scenes](../art/README.md#building-scenes), [structural layouts](../src/towns/hollow-pine/assets), [placement](../src/towns/hollow-pine/placements.ts) | [Interiors](architecture/interiors.md), [walking](architecture/walking.md) |
| Furniture or room text | [Chair example](architecture/interiors.md#changing-a-chair), [fixture bounds](../src/towns/hollow-pine/buildings.ts), [room descriptions](../src/towns/hollow-pine/interiors.ts) | [Floor plan](../src/app/floorplan.ts), [collision](../src/interior/collision.ts), [walk test](../tests/walk.ts) |
| Residents, beds or visitors | [Interior data](../src/towns/hollow-pine/interiors.ts), [residents](../src/app/residents.ts) | [Building specs](../src/towns/hollow-pine/placements.ts), [room data](architecture/interiors.md) |
| Movement or collision | [Walking rules](../src/sim/movement.ts), [player](../src/app/walk.ts), [collision data](../src/interior/collision.ts) | [Walking](architecture/walking.md), [walk test](../tests/walk.ts) |
| Town map | [Plan](../src/app/plan.ts), [relief](../src/engine/relief.ts) | Building numbers, orientation and camera marker |

For data shapes, see [building and room types](../src/engine/types.ts),
[town and shot types](../src/towns/types.ts) or [viewer types](../src/app/types.ts).

## Planning

- [Design decisions and open questions](DESIGN.md) explain why the town works this way.
- [Roadmap](ROADMAP.md) tracks planned features and review criteria.
- [Task briefs, handoffs and effort levels](workflows/tasks.md) support coordination.
