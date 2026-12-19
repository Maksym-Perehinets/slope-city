# Pine Knot porch lamp

Edit [the Blender source](pine-knot-lamp.blend). The three meshes in **Lamp**
share a centre at the origin. One unit is one metre. The door faces −Y and
the lamp measures 24 × 24 × 34 cm, including the folded corners. **Preview**
holds the cameras and studio lights. They stay out of the game.

Keep flat faces and broad amber panes. Check the outline from the steps before
adding detail. Name each Blender material with its [game key](../src/engine/materials.ts).
The loader uses the name for colour and shading. Keep glass `glow:#ffa040`,
iron `col:#2e2e32` and copper `col:#80593a`. This lamp needs no texture.
For textured props, use 16 pixels per metre, nearest filtering and no mipmaps.

## Export and review

Save the source, then run this from the repository root with Blender 5.3.
On macOS the executable is `/Applications/Blender.app/Contents/MacOS/Blender`.

```sh
blender -b --factory-startup art/pine-knot-lamp.blend --python-exit-code 1 \
  -P art/export.py -- /tmp/pine-knot-review
npm run dev -- --host 127.0.0.1
```

The script checks the bounds, writes the [GLB](../src/towns/hollow-pine/assets/pine-knot-lamp.glb)
and renders four PNGs. Omit `-- /tmp/pine-knot-review` for export alone.
Commit the source and GLB together. Keep `pine-knot-porch-lamp` on the existing
[point light](../src/towns/hollow-pine/town.ts) across replacements.

In the printed Vite URL, walk to the saloon or use the following console
snippet on a fresh page. Switch between Frost morning and Snowy evening.
Compare the same 560 × 315 frame with reduced colours and dither enabled.
Then run the [route check](../docs/workflows/testing.md).

```js
const { town, cam } = await import('/src/app/state.ts')
const porch = town.ctx.places.find(p => p.lampId === 'pine-knot-porch-lamp').g
const local = (...v) => porch.localToWorld(cam.position.clone().set(...v))
cam.position.copy(local(-0.78, 1.72, 9.13))
cam.lookAt(local(0, 2.61, 8))
```
