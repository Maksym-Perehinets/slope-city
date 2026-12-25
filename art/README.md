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

## Shared loading and placement

Put self-contained GLBs in [the town assets folder](../src/towns/hollow-pine/assets).
The viewer discovers them automatically and loads them in parallel before building.
A failed request shows the filename and **Retry**. Successful loads stay cached.

Use `model('pine-knot-lamp')` from [the engine](../src/engine/index.ts) during
construction. The filename stem selects a fresh group. Move the group freely
and treat shared geometry and materials as read-only. Palette keys resolve in
placement order. Attach the group to its parent before baking so it inherits
the correct cutaway layer and shadow settings.

Check `o.assetId === 'pine-knot'` for saloon-specific placement. Keep props
out of the town import list and use the same building ID for all of them.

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
[point light](../src/towns/hollow-pine/placements.ts) across replacements.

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

## Livery sleigh and trough

Edit [the sleigh](livery-sleigh.blend) or [the trough](livery-trough.blend).
Keep the meshes in **Model** with the snow surface at z = 0. The sleigh's dash
faces −Y. Its shafts reach 22 cm below zero because the yard falls away there.
Export either one with the shared script.

```sh
blender -b --factory-startup art/livery-sleigh.blend --python-exit-code 1 -P art/export-prop.py
```

## Horses

Edit [the horse](horse.blend). It stands on z = 0 and faces −Y. All four town
horses share it. Keep the object names. [The game](../src/engine/figures.ts)
picks one pose and removes the other.

- Head, bridle and bit come as **up** and **low**. The low pose also uses
  **Hind leg left resting**. Previews show the upright pose.
- Legs, tail and head pivot at their joints for later animation.
- Three materials change with the horse: `flat:#8a5a36` is the coat,
  `flat:#d8d0c4` the blaze and `flat:#1e1610` the mane, tail and stockings.
  Keep UVs at 2 m per tile for the hair texture.
- The reins are built in the town from the **Bit** empties to the rail.

Export with `art/export-prop.py` as above.

## Townspeople

Edit [the townsfolk kit](townsfolk.blend). Every part is modelled in place on
one body that stands on z = 0 and faces −Y. Keep the object names.
[The game](../src/engine/figures.ts) dresses each person from them. The crowd
wears coats or dresses. The barman wears the shirt and apron.

- Only one example outfit is visible at first. Show the parts you need.
- Arms and legs pivot at the shoulders and hips. **Forearm**, **Shin** and
  **Boot** pivot at the elbows and knees. A round cap inside the joint fills the
  gap when it bends. Women use slimmer arms set closer in.
- **Apron skirt**, **Skirt** and **Coat tails** pivot at the waist. The apron
  follows the leading leg. **Skirt seated** replaces the skirt on a chair.
  Under a dress only the boots exist. They stand in front of the hips.
- **Eyes** pivot at the lower lid and flatten to a line in sleep.
- `poseFigure` in the game sets walking, sitting and lying from plain values.
  Check a changed part in all three.
- These materials change with the person. `flat:#4a3a2c` is the coat or dress,
  `flat:#3a3430` the trousers, `flat:#c89a7a` skin, `flat:#3a2416` hair, beard
  and fur, `flat:#5a4a36` the hat, `flat:#7a2a20` the scarf or shawl and
  `flat:#d8ceb8` the apron. Keep UVs at 2 m per tile for the wool texture.
- Faces that no outfit shows are cut away. Check for holes after adding a part.

Export with `art/export-prop.py` as above.

## Building scenes

Each converted building has an editable scene in `art/buildings` and a matching
GLB and JSON file in `src/towns/hollow-pine/assets`. The first files preserve
the existing town's geometry. Edit the Blender scene for future changes.
Materials use game palette keys. The studio preview shows base colours.
The game adds pixel textures, sign lettering, lighting and dithering.

Move a chair in its room collection, save and export from the repository root.

```sh
blender -b --factory-startup art/buildings/pine-knot-saloon.blend --python-exit-code 1 -P art/export-building.py
```

- Keep the Building collection and its flat object hierarchy. Preview cameras
  stay out of the GLB. One Blender unit equals one metre.
- Preserve each object's unique `hpId`, its `hpLayer` (ground, up or roof)
  and its `hpKind`. Furniture uses `hpRoom` for floor, row and column, starting
  at zero. Update that address when moving an item into another room.
- `hpSolid` enables collision. `hpSleeps` counts sleeping places. Stacked goods
  share an `hpPlacement`. Chairs move independently of their tables.
- `hpModel` selects a separately reviewed GLB at this object's transform when
  available. Edit that asset for detail and the building scene for placement.
- The JSON holds wall and stair collision, room bounds, clearances and smoke
  anchors. Update those when changing the structure. Furniture bounds come
  from the GLB. Keep the texture order and random draw count stable so a
  furniture edit does not move the forest or change other buildings.

Run the [walk check](../docs/workflows/testing.md) and compare the plan and
cutaway. Check doorways, stairs, both moods and both floors where applicable.
