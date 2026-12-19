# Hollow Pine

A Weird West log town in a snowy river valley, built as a pixel 3D preview in the browser.
The goal is a small game: walk the town, enter every building, meet about 37 residents.
Read `docs/DESIGN.md` before substantial changes. Record each major decision
there in one line with the reason and any key trade-off. List unresolved
questions under open tasks. Skip routine edits.

## Replies and code comments

- The owner prefers short, clear replies. Lead with the result, say each point once and add detail only when useful.
- Simplify the code first. Comment only when a hidden constraint or tricky decision needs explaining. Keep it brief and skip obvious steps.

**Example reply** — “Fixed the doctor’s doorway. All 15 entrances passed.”

**Useful comment** — `// Keep the roof separate so cutaway mode can hide it.`

**Skip** — `// Hide the roof` above `roof.visible = false`.

## AI reasoning effort

When choosing an effort level for a task or thread, use the lowest level that covers the decisions still open. Follow the owner's explicit choice. These defaults guide selection and do not change a running session's settings.

| Work | Effort | Hollow Pine examples |
|---|---|---|
| Documentation and planning | Low | Record an agreed design, outline a PR or turn known steps into a test checklist. |
| UI and straightforward changes | Low | Rename a button, adjust spacing, fix a tooltip or update an existing shortcut hint. |
| Asset integration | Medium | Import a chair with an established workflow and verify its scale, materials and placement. |
| Standard implementation | Medium | Add a control that synchronizes walk mode, keyboard input and fullscreen state. |
| Complex geometry and physics | High | Diagnose why a stair landing blocks movement or why jumping traps the player in furniture. |
| Major architectural decisions | High | Choose the engine or design how saved changes survive revisions to the town. |

Use the same distinction when planning. Sketching a toolbar with known controls is Low. Deciding how those controls interact across input modes is Medium. A room description can drive furniture placement, so check what consumes the text before treating it as a copy edit.

Set a clear finish condition and run the relevant checks. Record unrelated findings for later. When a difficult decision is settled, use the appropriate lower effort for routine follow-up work.

## Run
Vite + TypeScript. Node 20.19 or newer.
- `npm install` once, then `npm run dev` and open the URL it prints.
- `npm run build`: type check, then a static build in `dist/` (relative paths, any static host works).
- Checks before a commit: `npm run typecheck`, `npm run lint`, `npm run format:check`.
three.js r128 comes from npm (`three@0.128`), so the page works offline.

## Files
| Path | What it holds |
|---|---|
| `index.html` | Page markup only. Loads `src/main.ts`. |
| `src/main.ts` | Start the viewer directly on Hollow Pine’s first shot. |
| `src/styles/main.css` | All page CSS. |
| `src/engine/` | Was `window.WWE`. Seeded random, pixel textures, materials, geometry helpers, terrain, pads, building kit `house()`, props, figures, trees, sky, renderer with the pixel post pass, baking, relief map. `index.ts` is the public barrel: import it as `import * as E from '../engine'`. |
| `src/engine/types.ts` | Building and interior data types: `HouseOpts`, `Interior`, `FloorSpec`, `RoomSpec`, `Room`. |
| `src/interior/` | Furniture factories `F` (`furniture.ts`), room layout `rooms()`, room fill by keywords `fill()`, `fitout()` (partitions, stairs, upper floor, collision data). |
| `src/towns/` | Hollow Pine data. `index.ts` re-exports types. `types.ts` has `TownDef`, `TownCtx`, `Place`, `Shot`, `Mood`. |
| `src/towns/hollow-pine/town.ts` | Terrain function, street, every building spec, props, shots, moods. |
| `src/towns/hollow-pine/interiors.ts` | Rooms, contents text, beds, "why it stands here" (under `buildings`), and visitors. |
| `src/app/` | Page logic. `state.ts` (renderer, camera, open town), `scene.ts` (build, mood, animate, draw), `plan.ts`, `framing.ts`, `buildings.ts` (panel, cutaway, stand inside), `floorplan.ts` (2D SVG plans), `residents.ts`, `town-view.ts` (initial view, shots), `controls.ts`, `walk.ts` + `walk-input.ts` (walk mode), `loop.ts`. |

Use grep for the function you need: `export const house`, `export function fitout`, `export function fill`, `export function walkTick`, `build: (ctx`.

## Conventions
- Units are metres. x is east, z is south, north is -z. y is up.
- A building's local front faces +z. `rotation.y = ry` maps local +z to world `(sin ry, cos ry)`.
- Local to world: `x' = lx*cos + lz*sin`, `z' = -lx*sin + lz*cos`. Helper: `E.rot2`.
- Textures: 32 px tile = 2 m (16 px per metre), nearest filter, no mipmaps. Keep this on every new texture.
- Materials are keyed strings: `'plank:#7a5636'`, `'log:#6b4a2e'`, `'clap:#..'`, `'col:#..'` (plain), `'flat:#..'` (flat shaded), `'glow:#..'` (unlit). See `material()` in `src/engine/materials.ts`.
- The render is low resolution (fixed at 560 × 315) with the mood’s posterize and dither shader always on. Do not add smoothing or mipmaps.

## Terrain and elevation rules
- `H0(x,z)` in `town.ts` is the base height. `ctx.H` adds the street levelling and the building pads.
- Every building with `gy` gets a flat pad (`k.pads`). Floor height = `gy + gh`. Never place a building without a pad or piles.
- The river surface is `ws(z)`. Keep pads away from the channel (east row pads use falloff `f:2`).

## Building and interior data
- Building spec: `B(name, beds, who, side, z, opts)` in `town.ts`. side -1 = west row (faces east), +1 = east row (faces west).
- Interiors come from `interiors.buildings[name]` in `interiors.ts` (same name as the spec). Floors -> rows (front row first) -> rooms `[name, widthShare, contentsText, beds]`.
- `src/interior/fill.ts` picks furniture from keywords in the room name and text. Important keywords:
  `bar room`, `dining`, `shop`, `post office`, `front desk`, `cell`, `office`, `assay`, `kitchen`, `forge`, `saw floor`, `class`, `nave`, `stall`, `tack`, `barber`, `surgery`, `drying`, `card room`, `cloak`, storage words (`store`, `lumber`, `coal`, `linen`, `box room`, `filing`), and in the text: `wide` (double bed), `bunk`, `hearth`, `stove`, `loom`, `rifle`, `cradle`, `stairs` / `ladder` (puts the stairs in that room).
- Beds in the data must add up to the bed count in the spec.
- Furniture placement: `wallPut` / `midPut` in `src/interior/rooms.ts` keep `room.keep` boxes (doorways, front door, stair foot and landing) clear and avoid `room.used`. Bunks hold two; an odd bed left over becomes a single bed.

## Walk mode
- Collision segments come from `g.userData.col` (local, per building) plus `ctx.wcol` (world). Walkable surfaces come from `g.userData.surf`, `g.userData.stair` and `ctx.wsurf`.
- Player radius 0.38 m, step-up 0.55 m, jump 6.2 m/s, gravity 20 m/s^2, walk 3.2 m/s, run 6.2 m/s.
- `window.__walk` exposes the walker for tests: `{ WK, walkStart, S, spawnAt }`.

## Testing
- `npm run build` must pass (type check included).
- Run `(await import('/tests/walk.ts')).checkWalk()` in the Vite page console. Expect an empty issues list. Reload afterwards to reset the camera.
- Check the page in the browser after each change. Watch the console for errors.
- When you change geometry, look at: the main street shot, one cutaway, one "Stand inside", and walk through one door and up one stair.

## Style of written text on the page
Short sentences, simple words, one idea per sentence (ASD-STE100 style).

## Code style
- TypeScript, ES modules, one topic per file. Prettier formats the code (`npm run format`). ESLint must pass.
- Type new code. `noImplicitAny` is still off while old untyped parameters remain; do not add new ones.
- No globals. Shared page state lives in `src/app/state.ts`. Debug switches live on `window` through `src/app/debug.ts`.
