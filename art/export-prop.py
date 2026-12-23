"""Export the Model collection of the open prop scene. An optional directory receives four preview renders."""

import sys
from pathlib import Path

import bpy

source = Path(bpy.data.filepath)
output = source.parents[1] / f"src/towns/hollow-pine/assets/{source.stem}.glb"
bpy.ops.export_scene.gltf(
    filepath=str(output),
    collection="Model",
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
