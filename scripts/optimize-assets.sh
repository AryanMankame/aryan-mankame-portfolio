#!/usr/bin/env bash
# Compress Blender exports (blender/raw/*.glb) into public/models with Draco.
# Flags keep named nodes (animated parts), UVs (canvas-texture screens) and the authored
# low-poly geometry intact — see README "Asset pipeline".
set -euo pipefail
cd "$(dirname "$0")/.."
for f in hero bank query factory mongo labrow kit; do
  npx gltf-transform optimize "blender/raw/$f.glb" "public/models/$f.glb" \
    --compress draco --join false --flatten false --instance false \
    --simplify false --palette false --texture-compress false --prune-attributes false
done
ls -l public/models
