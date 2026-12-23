# Game verification

Use the [project checks](../../AGENTS.md#verification) and [npm scripts](../../package.json).
For first-time setup see the [README](../../README.md#start).

## Automated QA

On a fresh worktree run `npm run qa:setup` once. It runs `npm ci` and installs
the Chromium headless shell. Reuse an up-to-date install. After a Playwright
upgrade run `npx playwright install --only-shell chromium`. On a fresh Linux
runner add `--with-deps`.

Run **`npm run qa`** locally. It runs the build (including TypeScript), lint,
formatting, [workflow tests](../../tests/workflow.mjs), [resident tests](../../tests/residents.mjs) and
three browser scripts, [QA](../../tests/qa.mjs), [porch](../../tests/porch.mjs) and
[barman](../../tests/barman.mjs). No running preview,
browser profile or credentials are needed. Vite uses a free loopback port
and Playwright launches isolated headless Chromium. Local macOS runs prefer
the GPU with SwiftShader available as a fallback. CI keeps software WebGL.

The [world data](../architecture/interiors.md#world-data-for-the-server) must
match the town within 0.1 mm. When QA says it is out of date, run
`npm run world:export`, review the diff and commit it. QA lists the changed
buildings and fields. It also compares the server's ground heights with the
browser's. [Node tests](../../tests/world.mjs) check the saved totals.

The first load checks rendering and placements. Reload serves one corrupt
GLB, then Retry must fetch it again and open the town. Both mood controls
run the route check below. Unexpected console errors, exceptions and failed
requests fail the run. Keep manual checks for appearance and changed controls.
Use the verified site totals and final JSON summary in the task report.
Skipped steps need verification. Fix the first failure before running again.

### Pull request CI

The [Game QA workflow](../../.github/workflows/qa.yml) runs `npm run qa` with
read-only repository access when a pull request within
`Maksym-Perehinets/slope-city` is opened, reopened or updated with new commits.

In browser tests use `waitUntil` from [browser.mjs](../../tests/browser.mjs) for
checks that import a module. Playwright's `waitForFunction` accepts the promise
of an async check as true and does not wait.

### Adding placement coverage

In [placements.ts](../../tests/placements.ts), add a `sites` entry keyed by
the GLB filename without its extension. For each intended site list a short
diagnostic label and approximate world x, y, z in metres. Take these from
the approved layout independently of the placement loop. Review changes
to this list alongside intentional moves.

The QA page inspects visible meshes before baking. Each site must contain
one copy of every template geometry within one metre of its centre. Extra
meshes outside the sites also fail. This suits compact props with separate
sites. For larger assets adjust the spatial check to fit the model.

### Texture and fixture overlaps

`npm run qa` runs [overlap checks](../../tests/overlaps.ts) on the visible
town before baking. The [open contacts](../../tests/known-overlaps.txt) are
unresolved findings. QA prints the count and fails on new, changed or stale
entries. A passing run means the list still matches.

Each row identifies the site, reason, mesh pair or fixture, first sampled
world position in metres, triangle pair count and summed area in m². Areas
can count the same patch more than once. Failures also give zero-based
triangle indices for the first new sample. Use the site and mesh names in
the GLB, or the world centres after `@` for procedural boxes. Inspect both
moods and shift the camera slightly. Fix the source and remove the resolved
rows. Review changes individually, including after a mesh reorder.

- **Depth conflicts.** A 2 m grid narrows the search. Triangle clipping tests
  shared area on the same plane within 0.05 mm, including faces in the same
  mesh. At least one surface must have a texture. Duplicate faces require
  1 cm². For partial contacts the centroid needs half a texel of clearance
  from each edge at 16 px/m. Shared edges, opposite one-sided faces, depth
  offsets and overlays without depth testing or writing do not compete.
- **Exposure.** A ray must reach the sample from a room centre or one of
  eight exterior positions per building. Elsewhere the sample must be above
  ground with a metre clear along its normal. This samples the initial
  scene. It can miss narrow, partly hidden, cutaway-only or moving contacts.
  It skips instanced vegetation and rocks. Identical shading can make even
  an exposed duplicate hard to see.
- **Wall fixtures.** Project the facing triangles of hooks, pictures, pots,
  rifles, notices, snowshoes, saddles, clocks and antlers onto nearby window
  panes, curtains and shutters. The red inside panels are called `curt` in
  the kit. The check allows 15 cm behind and 50 cm in front of the panel
  for mounts and projecting parts. It assumes aligned walls and authored
  fixture axes. Angled shutters and other furniture need manual inspection.

#### Existing contacts

At `87513ce` there are 77 groups, including 5 duplicate and 68 partial
surface groups and 4 panel contacts involving 2 fixtures. These are
geometry findings. Only some visibly flicker.

- Check the 13 remaining washstand mirrors across 10 buildings in both
  moods. An 8 cm camera shift exposed stripes on similar mirrors before
  the lodge, store and Pine Knot fixes.
- The assay rifles and Widow Carr’s `picture-02` reach panes and curtains.
- The water wheel repeats full-diameter spokes at opposite angles.
  [Fence construction](../../src/engine/props.ts) repeats posts at two
  corners each in the livery yard and chapel graveyard.
- Inspect the remaining joins before changing art. They include roof ends
  on all 15 buildings, porch and stair trim, the lodge sign and racks,
  Pine Knot card table seating, bridge ridge, grave crosses and livery sled.
  The list gives the exact sites. Flicker has not been confirmed on every join.

#### Regression evidence

In a disposable Vite run, cloning the Bunkhouse `ground-Sign` in place
failed as a duplicate (2 triangle pairs). Cloning the sheriff’s sign
0.45 m along local x failed as a partial overlap (3 pairs). Moving both
copies 2 mm along local +z passed. The permanent controls also cover
adjacent faces, an opposed join, a depth-biased overlay and a hidden seam.

Serving the seven pre-fix building GLBs from `9aa33ee` through Playwright
added 26 failures, one pane and one curtain for each moved fixture in
the lodge, store, sheriff, schoolhouse, livery, Olsens’ and Pete’s cabins.
In both moods Pete’s old rack crossed the window and the current rack
sat on solid logs. Current assets pass without those 26 contacts.
Routine QA needs no Git history or test asset downloads.

## Every game change

1. Run `npm run qa` once on the final change. For visual work use
   `npm run qa:visual` during iteration. It runs the town checks and prints
   a temporary folder with matching morning and evening views. Inspect them.
2. Exercise the changed behavior and the relevant checks below. Use isolated
   Playwright for repeatable checks. For interactive review start
   `npm run dev -- --host 127.0.0.1`. Use a fresh Playwright MCP tab only in
   the verified AI Chrome profile (`Profile 2`). Confirm its URL before input.
3. If the profile is unavailable, report it once to the manager. Share that
   result across the batch and continue in isolated Chromium. Record any
   remaining gaps. Close your tab and stop temporary servers after testing.

| Change | Check |
|---|---|
| Geometry, placement or movement | Inspect Main street, Cutaway and Stand inside. Walk through a door and climb a stair. Run the route check below. |
| Buildings or terrain | Inspect foundations against terrain and water, porch access and both bridge approaches. |
| Furniture or room text | Compare the floor plan with the 3D room. Verify beds, blocked areas, doorways and landings. |
| Lighting or materials | Compare the same camera view in Frost morning and Snowy evening. |
| Controls | Exercise the affected keyboard, pointer or touch behavior in normal and fullscreen views. |

## Route check

In the Vite page console run the existing [walk test](../../tests/walk.ts).

```js
(await import('/tests/walk.ts')).checkWalk()
```

Expect an empty `issues` list. Inspect any failing building or route.
Reload afterwards to reset the camera. The check covers display settings,
foundations, furniture, 15 entrances, 55 accessible rooms, two locked cells,
four climbs, eight rail edges, 37 sleeping places and both bridge approaches.
It cannot tell whether a visible mesh matches its collision shape.
