"""Export the open building with room and cutaway properties."""

from pathlib import Path

import bpy

source = Path(bpy.data.filepath)
root = source.parents[2]
target = root / "src/towns/hollow-pine/assets" / source.with_suffix(".glb").name
if not target.with_suffix(".json").is_file():
    raise ValueError(f"Missing layout for {source.stem}")

seen = set()
for part in bpy.data.collections["Building"].all_objects:
    key = part.get("hpId")
    if not key or key in seen or part.get("hpLayer") not in {"ground", "roof", "up"}:
        raise ValueError(f"Check hpId and hpLayer on {part.name}")
    seen.add(key)

bpy.ops.export_scene.gltf(
    filepath=str(target),
    collection="Building",
    export_format="GLB",
    export_yup=True,
    export_extras=True,
    export_image_format="NONE",
)
