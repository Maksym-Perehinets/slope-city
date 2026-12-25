# Hollow Pine: design notes and history

Read this before a big change. It records what the owner asked for, what was decided and why.

## The vision
- A Weird West town with an old-school RPG look, like the early Elder Scrolls games: low-poly 3D, pixel textures, low render resolution, dithering.
- Hollow Pine is the chosen town. The owner likes it because it is cozy: snow, warm lit windows, smoke from every chimney, a dark pine valley.
- The long-term goal is a small game built from this town. A move to Godot is possible later. A .glb export of the town is a planned step.
- Each world will start with the same handcrafted town. The simulation will keep running without viewers. The [roadmap](ROADMAP.md) covers the first three phases and the backlog for residents, local AI and town growth.
- The weird element must stay small and specific. Hollow Pine has one: the antler circle with the bone figure in the woods east of the river. The rest of the town is a normal, living town.

## Owner's requests so far (in order)
1. A city plan plus pixel 3D concept shots.
2. Every building different, with its own style and more detail, but one shared style.
3. Elevation that makes sense: no floating or buried buildings, flat pads, stone bases on slopes, level bridges and boardwalks.
4. Outsides that are not flat: depth from trim, eaves, rafter tails, porches, frames, sills, shutters.
5. About 30 people at first. Hollow Pine now has 37 beds after the saloon and the sheriff were added.
6. For each building: what goes where inside and why the building stands where it does.
7. Full screen preview.
8. Better spacing between buildings, and more buildings: saloon, sheriff, doctor, school, livery, assay office.
9. Furnished 3D interiors for every building, with lots of detail.
10. First-person walk mode: WASD, mouse look, Space to jump, walk inside.

## Decisions and the reasons
- [Coordinated tasks](workflows/tasks.md) share two implementation slots and exclusive path and PR claims across local worktrees to reduce conflicts. Separate clones need manual coordination.
- Use isolated Chromium for repeatable QA and matched screenshots to avoid shared-tab failures. Interactive checks still need the dedicated profile.
- [Overlap QA](workflows/testing.md#texture-and-fixture-overlaps) clips placed triangles before baking and samples visibility to catch depth conflicts without tying tests to a GPU. It can miss contacts visible only from other angles.
- One local service advances elapsed time without viewers. It saves every 30 seconds, on changes and at shutdown to limit disk writes. A crash can lose up to one checkpoint of clock progress. Downtime adds nothing.
- Start at 17:00 and advance one or ten minutes per second so a fast test reaches dusk at 18:00 and dawn at 06:00 in 78 seconds. Moods remain local.
- Keep old booleans as manual overrides. The lamp file atomically stores settings, time, residents and the latest 40 changes together so a restart cannot replay a saved transition. That covers more than four days. Older history expires.
- A private link grants edits for one server run. The viewer removes its fragment and keeps the token in memory so refresh returns to observer mode. Remote sign-in is still open.
- Pine Knot glass gets one extra baked material so the switch can darken it without changing other lanterns. Zero base intensity keeps flicker and mood changes in sync.
- The mine rails and cart share a graded snow pad to keep the track grounded across the 2 m terrain grid. The grade follows the existing downhill run.
- Shorter lamp ranges keep snow cool between porches. Walking and both interior views share three room lights with shorter reach in small rooms to limit spill through walls.
- QA compares visible GLB geometry before baking with independently listed sites so a duplicate cannot hide a missing prop. Intentional moves require a site update.
- The Pine Knot sign joins the false front before baking so it shares the roof cutaway and casts shadows from the first frame.
- The [Pine Knot lamp](../art/README.md) keeps its identity and flicker on the point light while its GLB joins the normal static bake for shadows.
- Each stove uses the Pine Knot GLB at its building transform. Only the flue and its joints adapt to the original pipe height so the hearth and collision stay aligned.
- Town GLBs load together before building so missing props can be retried. The first shot waits for the slowest model.
- Measure Pine Knot tables and chairs separately so the walker lands on the tabletop at its actual height.
- Resolve Blender material names to town shaders at placement so network order cannot change seeded textures.
- **Agent guidance** lives in one shared [guide](../AGENTS.md) to avoid duplicate instructions. The [task index](INDEX.md) needs updates when code or checks move.
- **Two rows along one street**, 12 m of clear street between the porches, about 5 m between buildings. The rows follow the curve of the river.
- **West row (uphill side):** lodge, store and post office, sheriff and jail, doctor and barber, schoolhouse, livery stable.
- **East row (river side):** Pine Knot saloon, assay and mine office, smithy, bunkhouse, sawmill (with water wheel), Widow Carr's cabin.
- **The saloon faces the sheriff** across the street, on purpose: the sheriff watches the saloon door.
- **The lodge is the first big house from the north road**, so travellers see its windows first. The livery is at the south end by the bridge road.
- **The chapel is across the river** with the graveyard. The founders wanted the dead on the far side of the water.
- **Cabins (Olsens, Swede Pete) are up the west slope** on their own pads, near the mine path.
- The six outhouses share a sloped roof and fitted snow. They sit closer to the houses on level pads, with Pete’s door turned across the slope to clear the snow.
- The livery sleigh tilts with the snow but the trough stays level so its water looks right. The sleepers hide the gap on the low side.
- The town horses share one Blender model with two poses. Code tints the coat and uses its own noise for the hair, so the seeded textures and forest stay the same.
- The townspeople and the barman share one Blender kit. Outfits follow from the existing arm-angle draw, so the seeded forest stays the same.
- Knees and elbows are rigid parts with a round cap, not skinned meshes, so decorative people still bake together. Each living person costs a few more draw calls.
- **The mine** is up the west slope. **The antler circle** is in the pines on the east slope.
- **Visitors** keep the saloon, store and lodge busy: miners on Saturdays, the mail sled weekly, loggers in winter, a fur buyer and a circuit judge. They have no beds in town.
- All 15 buildings require a [GLB and matching layout](architecture/interiors.md) so missing art cannot silently change collision or floor plans. Replay the recorded draws and texture order to preserve the landscape and palette.
- [Static meshes](../src/engine/bake.ts) batch by material, layer and attribute layout. Keep unmergeable parts in their layer to preserve visibility at the cost of more draw calls.
- The [town](../src/towns/hollow-pine/town.ts) calls its terrain, placement, landmark and scenery modules in a fixed order so each part is easy to change. Reordering the calls shifts the random sequence and textures.
- Buildings and world data are [typed fields](../src/towns/types.ts) on places and the town context, with plain data apart from Three.js objects so a simulation can use it without rendering. Render flags and Blender `hp*` fields stay on `userData`.
- The server reads the town from a [committed JSON file](architecture/interiors.md#world-data-for-the-server) exported by the real browser loader, so furniture is measured in one place. Ground heights come from shared [formulas](../src/towns/hollow-pine/ground.ts) and the exported pads, because a 2 m height grid is up to 1.1 m off at pad edges. The cost is a re-export after layout changes, which QA enforces.
- Use TypeScript strict mode including `noImplicitAny` to catch missing parameter types across town code and tests.
- Walking rules live in [src/sim](../src/sim/movement.ts) as plain functions with explicit state, so the player and server residents obey the same walls, stairs and bridge. Lint keeps that folder free of three.js, page and town code.
- Residents move on the server in [fixed steps of clock time](architecture/walking.md#residents), so ticks and viewers cannot change a day. Long gaps skip whole days only once his state repeats exactly, which takes at most three days. Random choices would require another limit.
- Routes come from a grid search over the real collision data, so moved furniture needs no hand-made paths. A search takes about 0.2 s and is remembered for the current walls.
- The page replays the server's last steps 1.5 s late instead of predicting. That stays correct when residents make their own choices. The cost is a small delay after Pause and Fast.
- The barman works 14:00 to 01:00, so a new world at 17:00 opens with him behind the bar. He stands near the end of the bottle shelf because the gap in front of it is 2 cm too narrow for a body.
- Automatic lamps have no timer. The barman lights the porch lamp after dusk and puts it out after closing, so the light always has a cause. If he cannot get there, it stays as it is.
- He never gets up for the lamp. If the owner picks Automatic while he sleeps or walks to bed, it waits for his next shift. After closing he tries a blocked way for one hour, then goes to bed.
- Hunger and tiredness are worked out from the last meal and the last rest, so ticks cannot add rounding errors. Hunger grows during sleep too, which keeps it to one number.
- He is hungry 6 hours after a meal and tired after 12 hours awake. With those numbers the free hours, the lamp and closing give breakfast, one break and supper every day.
- Work comes before needs, but a meal or an errand is always finished first, so he never goes back and forth. The cost is a lamp that can wait about half an hour when the owner selects Automatic during a meal.
- With the kitchen blocked he has a cold meal at the bar instead of going hungry. Needs have no other effect yet: at the top they stop rising.
- Allowed, wanted and done are three separate steps, so a local AI model can later choose from the allowed actions. The priorities stay the fallback.
- He gets ready 45 minutes before the shift because the way from bed to the front door and the bar takes 39. The open kitchen door closes the aisle behind the bar, so he goes around through the storeroom.
- The world data includes the position of named lamps, so moving the lamp also moves the spot where he stands. The cost is a re-export.
- The page changes an automatic lamp when he is seen there, a moment after the status text. Owner switches show at once.
- **Follow** is a local view of what the page draws, 1.5 s behind the server. Every other camera move ends it.
- While following, walls between the camera and him sink to 1.2 m, so the door, partitions and porch work from every side without turning the camera. The town shaders carry one extra test for it. Pixels are unchanged while the walls stand.
- Following turns panning off, because two fingers always slide a little while they zoom and would lose him. Zoom stays between 2 and 16 m.
- **Show** looks steeply at him instead of at the whole house, and from the back when he is near the front wall. Partitions and the front wall hid him in the kitchen and at the door.
- Walls also sink when they hide the table in front of him, because a meal without a table looks like sitting on the floor.
- Switching Follow off inside closes the roof and steps back to the front of the house. Outside, the camera stays where it is.
- With reduced motion the camera rests until he is 2.5 m from the middle, then cuts to him.
- **Cutaway** hides the roof (and the upper floor for a ground-floor view). This needs per-building baking layers (`roof`, `up`).
- **Two moods:** Frost morning (A) and Snowy evening (B). The owner likes the cozy evening look.
- Snowy evening uses one repeating field of depth-tested points with its own seed. Conservative shelter bounds keep porches dry at the cost of a little clear air around roof edges.
- Snowy evening has a pale moon to the north, above the river, so its light path shows from the bridge and both banks. Its light is weak to keep the evening dark.
- River glints are computed in the water shader from the moon and camera directions, without a reflection pass. A main light with more blue than red counts as the moon.
- **Doorways stay clear:** a door never opens onto a wall end or the stairs. Check furniture against the clearances in the layout for entrances, stair feet and landings. Interior doors have open leaves. Jail cells have solid side walls.
- **Stairs and ladders:** stairs stand against a side wall without a door, with a clear foot and a landing at the top. A ladder leans into its hatch, not through the wall.
- **TypeScript and Vite:** the five global scripts became ES modules in `src/engine`, `src/interior`, `src/towns`, `src/app`. three.js comes from npm, not the CDN. Behaviour did not change.

- Hollow Pine opens directly at 560 × 315 with mood dithering always on. The doctor’s door opens into the barber shop, landing rails stop the walker and furniture placement uses the same bounds as collision.

## Residents (37 beds)
Lodge 6, store 3, sheriff 2, doctor 2, school 1, livery 1, saloon 3, assay 1, smithy 2, bunkhouse 5, sawmill 0, Widow Carr 3, Olsens 4, Swede Pete 2, chapel 2.

## Known limits and open tasks
- Fix [outstanding overlaps](workflows/testing.md#existing-contacts) in the art and prop builders. Only partial joins remain, such as roof ends and trim.
- Furniture groups use rectangular collision footprints. Rugs and small decorations stay passable.
- Stairs are steep (about 45 degrees).
- The player can wade into the river.
- Door leaves are fixed open. There are no door interactions yet.
- The barman and the player walk through each other. He always sits on the same kitchen chair.
- Ideas not started: whole-town .glb export, residents besides the barman, interaction (talk, open, pick up), sound, day and night cycle, the mine interior, the inside of the antler circle story.

## Reference
The original online page (all four towns: Black Bayou, Red Gate, Hollow Pine, Sulfur Springs) stays on claude.ai as an artifact. This repo is now the main copy of Hollow Pine only.
