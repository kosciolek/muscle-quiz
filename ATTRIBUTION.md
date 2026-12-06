# Attribution

## 3D anatomy model

`src/assets/models/body.glb` is derived from **Z-Anatomy** — *The libre 3D atlas of anatomy*
(https://github.com/LluisV/Z-Anatomy, https://www.z-anatomy.com), licensed
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), which in turn is based on
**BodyParts3D**, © The Database Center for Life Science (DBCLS), licensed CC BY-SA 2.1 JP.

Changes: converted from FBX to glTF, left/right meshes merged per muscle, non-quizzed
structures merged into context meshes, geometry simplified, quantized and meshopt-compressed,
oblique aponeuroses trimmed over rectus abdominis. See `scripts/model/build.mjs`.

The derived model (`body.glb`) is distributed under the same license, **CC BY-SA 4.0**.

## Code

Application source code: MIT (see `LICENSE`).
