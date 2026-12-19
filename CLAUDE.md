# Hollow Pine

A Weird West log town in a snowy river valley, built as a pixel 3D preview in the browser.
The goal is a small game: walk the town, enter every building, meet about 37 residents.
Read `docs/DESIGN.md` before a big change: it holds the owner's requests, the decisions and the open tasks.
After a big change, add one line to the decisions or open tasks in `docs/DESIGN.md`.

## Run
No build step. Serve the folder with any static server and open http://localhost:8000:
- `python3 -m http.server 8000`, or
- `npx serve .`
three.js r128 loads from the jsDelivr CDN (needs internet).

## Files
| File | What it holds | Size |
|---|---|---|
| `index.html` | Page markup and CSS only | small |
| `src/app.js` | Page logic: viewer loop, plan SVG, shots, residents table, 2D floor plans, cutaway / stand inside, full screen, walk mode (WASD, collisions, stairs) | ~38 KB |
| `src/engine.js` | `window.WWE`: seeded random, pixel textures, materials, terrain, pads, building kit `E.house`, props, trees, sky, pixel post pass, baking, relief map | ~45 KB |
| `src/interior3d.js` | `E.F` furniture factories, `E.rooms` room layout, `E.fitout` (partitions, stairs, upper floor, furniture, collision data) | ~30 KB |
| `src/town.js` | `window.WWV=[hollow]`: terrain function, street, every building spec, props, shots, moods | ~20 KB |
| `src/interiors.js` | `window.WWI.hollow`: rooms, contents text, beds, "why it stands here", visitors | ~9 KB |

Load order: engine.js, interior3d.js, town.js, interiors.js, app.js.
Do not read the big files whole. Use grep for the function you need: `E.house=`, `E.fitout=`, `function fill(`, `function walkTick(`, `build(ctx)`.

## Conventions
- Units are metres. x is east, z is south, north is -z. y is up.
- A building's local front faces +z. `rotation.y = ry` maps local +z to world `(sin ry, cos ry)`.
- Local to world: `x' = lx*cos + lz*sin`, `z' = -lx*sin + lz*cos`. Helper: `E.rot2`.
- Textures: 32 px tile = 2 m (16 px per metre), nearest filter, no mipmaps. Keep this on every new texture.
- Materials are keyed strings: `'plank:#7a5636'`, `'log:#6b4a2e'`, `'clap:#..'`, `'col:#..'` (plain), `'flat:#..'` (flat shaded), `'glow:#..'` (unlit). See `E.m`.
- The render is low resolution (384 x 216 default) plus a posterize and dither shader. Do not add smoothing or mipmaps.

## Terrain and elevation rules
- `H0(x,z)` in town.js is the base height. `ctx.H` adds the street levelling and the building pads.
- Every building with `gy` gets a flat pad (`k.pads`). Floor height = `gy + gh`. Never place a building without a pad or piles.
- The river surface is `ws(z)`. Keep pads away from the channel (east row pads use falloff `f:2`).

## Building and interior data
- Building spec: `B(name, beds, who, side, z, opts)` in town.js. side -1 = west row (faces east), +1 = east row (faces west).
- Interiors come from `WWI.hollow[name]` (same name as the spec). Floors -> rows (front row first) -> rooms `[name, widthShare, contentsText, beds]`.
- `interior3d.js` picks furniture from keywords in the room name and text. Important keywords:
  `bar room`, `dining`, `shop`, `post office`, `front desk`, `cell`, `office`, `assay`, `kitchen`, `forge`, `saw floor`, `class`, `nave`, `stall`, `tack`, `barber`, `surgery`, `drying`, `card room`, `cloak`, storage words (`store`, `lumber`, `coal`, `linen`, `box room`, `filing`), and in the text: `wide` (double bed), `bunk`, `hearth`, `stove`, `loom`, `rifle`, `cradle`, `stairs` / `ladder` (puts the stairs in that room).
- Beds in the data must add up to the bed count in the spec.

## Walk mode
- Collision segments come from `g.userData.col` (local, per building) plus `ctx.wcol` (world). Walkable surfaces come from `g.userData.surf`, `g.userData.stair` and `ctx.wsurf`.
- Player radius 0.38 m, step-up 0.55 m, jump 6.2 m/s, gravity 20 m/s^2, walk 3.2 m/s, run 6.2 m/s.
- `window.__walk` exposes the walker for tests.

## Testing
- Check the page in the browser after each change. Watch the console for errors.
- When you change geometry, look at: the main street shot, one cutaway, one "Stand inside", and walk through one door and up one stair.

## Style of written text on the page
Short sentences, simple words, one idea per sentence (ASD-STE100 style).
