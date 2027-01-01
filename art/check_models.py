"""Run from the project root with blender -b --factory-startup --python-exit-code 1 -P art/check_models.py."""
from pathlib import Path
from math import isfinite

import bpy

models = sorted((Path(__file__).resolve().parents[1] / "public/models").glob("*.glb"))
if not models:
    raise RuntimeError("No GLB models found")

faces = 0
for path in models:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    if not bpy.data.meshes:
        raise ValueError(f"{path.name} contains no meshes")
    for mesh in bpy.data.meshes:
        if not mesh.vertices or not mesh.polygons:
            raise ValueError(f"{path.name} contains an empty mesh {mesh.name}")
        if not all(isfinite(x) for vertex in mesh.vertices for x in vertex.co):
            raise ValueError(f"{path.name} has invalid coordinates in {mesh.name}")
        faces += len(mesh.polygons)
print(f"Imported {len(models)} models with {faces} faces")
