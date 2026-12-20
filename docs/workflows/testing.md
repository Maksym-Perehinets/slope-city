# Game verification

Use the [project checks](../../AGENTS.md#verification) and [npm scripts](../../package.json).
For first-time setup see the [README](../../README.md#start).

## Automated QA

After `npm ci`, run `npx playwright install --only-shell chromium` once and
again after Playwright upgrades. On a fresh Linux runner add `--with-deps`.

Run **`npm run qa`** locally. It runs the build (including TypeScript), lint,
formatting and [browser checks](../../tests/qa.mjs). No running preview,
browser profile or credentials are needed. Vite uses a free loopback port
and Playwright launches isolated headless Chromium with software WebGL.

The first load checks rendering and placements. Reload serves one corrupt
GLB, then Retry must fetch it again and open the town. Both mood controls
run the route check below. Unexpected console errors, exceptions and failed
requests fail the run. Keep manual checks for appearance and changed controls.

### Pull request CI

The [workflow template](qa.yml) runs the same command with read-only
repository access for same-repository pull requests. To activate it, move
the file to `.github/workflows/qa.yml` in a workflow-authorized commit.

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

## Every game change

1. Run `npm run dev -- --host 127.0.0.1`. Open the printed URL in a fresh
   WebGL-capable tab using the dedicated profile. Check the console, confirm
   the town renders and exercise the changed behavior.
2. Run the relevant checks below. A successful build alone cannot verify
   the scene. Keep screenshots outside the repo unless requested.
3. Close the test tab and stop your temporary server after testing.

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
