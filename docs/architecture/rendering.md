# Rendering and lighting

[build](../../src/app/scene.ts) seeds the world, builds the town, adds lights
and bakes static meshes. [The loop](../../src/app/loop.ts) updates movement,
animation and camera transitions. Use the [engine exports](../../src/engine/index.ts)
from app code. Keep new scenery deterministic with the existing
[random helpers](../../src/engine/random.ts). Extra draws from the shared
random stream can shift later objects.

## Pixel style

- Keep the [canvas](../../index.html) and [render target](../../src/engine/renderer.ts)
  at 560 × 315. Keep posterization and dithering active in both moods.
- A 32 px [texture](../../src/engine/textures.ts) covers 2 m. Use 16 px per metre,
  nearest filtering and no mipmaps or smoothing.
- [Material keys](../../src/engine/materials.ts) include `plank:#7a5636`,
  `log:#6b4a2e`, `clap:#7a8a98`, `col:` for plain colours, `flat:` for flat
  shading and `glow:` for unlit surfaces.

## Lighting and cutaways

[The town](../../src/towns/hollow-pine/town.ts) defines moods and shots. [Placements](../../src/towns/hollow-pine/placements.ts) hold the door lamps.
`setMood` updates [sky](../../src/engine/sky.ts), light and shader settings.
Check Frost morning and Snowy evening from the same camera.

[Static batching](../../src/engine/bake.ts) merges meshes by material and
layer. Preserve separate `roof` and `up` layers so [setInside](../../src/app/buildings.ts)
can hide them. `userData.keep` on an object or ancestor skips batching.
Keep only render flags on `userData`. Put building and world data in the
[typed fields](../../src/towns/types.ts).
Verify visibility again after leaving Cutaway.
