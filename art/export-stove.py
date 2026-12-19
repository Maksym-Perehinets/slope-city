"""Export the open stove scene. An optional directory receives four preview renders."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(bpy.data.filepath).parents[1]
output = root / "src/towns/hollow-pine/assets/pine-knot-stove.glb"
parts = bpy.data.collections["Stove"].all_objects
corners = [part.matrix_world @ Vector(v) for part in parts for v in part.bound_box]
for axis, (low, high) in enumerate(((-0.45, 0.45), (-0.9, -0.07), (0, 3.4))):
    values = [point[axis] for point in corners]
    if abs(min(values) - low) > 0.0001 or abs(max(values) - high) > 0.0001:
        raise ValueError("Keep the stove at the original wall offset, footprint and ceiling height.")

bpy.ops.export_scene.gltf(
    filepath=str(output),
    collection="Stove",
    export_format="GLB",
    export_yup=True,
)

if "--" in sys.argv:
    preview = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
    scene = bpy.context.scene
    for name in ("Front", "Side", "Rear", "Quarter"):
        scene.camera = bpy.data.objects[name]
        scene.render.filepath = str(preview / f"{name}.png")
        bpy.ops.render.render(write_still=True)
