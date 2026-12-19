"""Export the open lamp scene. An optional directory receives four preview renders."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(bpy.data.filepath).parents[1]
output = root / "src/towns/hollow-pine/assets/pine-knot-lamp.glb"
parts = bpy.data.collections["Lamp"].all_objects
corners = [part.matrix_world @ Vector(v) for part in parts for v in part.bound_box]
for axis, half in enumerate((0.12, 0.12, 0.17)):
    values = [point[axis] for point in corners]
    if abs(min(values) + half) > 0.0001 or abs(max(values) - half) > 0.0001:
        raise ValueError("Keep the lamp centred at the origin and 24 × 24 × 34 cm.")

bpy.ops.export_scene.gltf(
    filepath=str(output),
    collection="Lamp",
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
