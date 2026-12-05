# Miss Minutes 3D Character & Rigging Pipeline

The frontend 3D architecture is implemented in:
- `tva/app/types/character3d.ts` — Rig, bone, morph-target, and animation clip contract.
- `tva/app/components/MissMinutes3D.tsx` — React Three Fiber + Drei + `THREE.AnimationMixer` renderer with warm amber TVA 3-point lighting, floor `ContactShadows`, smooth clip crossfade blending, morph-target facial control, resource disposal, and WebGL error handling.
- `tva/app/components/MissMinutesAdapter.tsx` — Runtime detector that automatically activates `MissMinutes3D` when `/models/miss-minutes.glb` and WebGL are present, and falls back cleanly to `MissMinutesCharacter.tsx` (2D SVG) otherwise.

## Target Asset Path
Place the exported rigged character at:
```
tva/public/models/miss-minutes.glb
```

## 1. Modeling & Material Specifications
- **Geometry**: Circular retro orange clock disc body with chamfered bezel edge, embossed/recessed dial tick marks, sculpted 3D eyes/eyelashes, rubber-hose arms with 3 wrist cuff stripes, 4-fingered cartoon gloves, articulated legs, and chunky orange boots.
- **Scale & Origin**:
  - Real-world scale: total height `~2.15 m`, pivot origin `(0, 0, 0)` directly between the soles of both boots (`+Y` up, `+Z` facing camera).
  - Target polygon budget: `15,000 – 35,000` triangles (`< 50k` max).
- **PBR Materials** (avoid plastic gloss):
  - Orange clock casing: warm satin enamel (`roughness: 0.42–0.52`, `metalness: 0.05`, subtle brushed/baked AO texture).
  - Cream gloves & eye sclera: soft matte/fabric (`roughness: 0.68–0.78`, `metalness: 0.0`).
  - Dark brown legs & cuff outlines: satin rubber/ink (`roughness: 0.55`).
  - Orange boots: matte-satin leather (`roughness: 0.48–0.58`).
- **Textures**: `1024×1024` or `2048×2048` packed ORM (Occlusion/Roughness/Metallic) + BaseColor + Normal maps.

## 2. Skeletal Hierarchy (Required Bone Names)
`MissMinutes3D.tsx` binds secondary motion (clock hands, head turning) to these bone names:
- `Root` → `Pelvis` → `ClockBody`
- `ClockBody` → `Shoulder_L` → `UpperArm_L` → `Forearm_L` → `Hand_L` (+ finger chains)
- `ClockBody` → `Shoulder_R` → `UpperArm_R` → `Forearm_R` → `Hand_R` (+ finger chains)
- `Pelvis` → `Thigh_L` → `Shin_L` → `Foot_L` → `Toe_L`
- `Pelvis` → `Thigh_R` → `Shin_R` → `Foot_R` → `Toe_R`
- `ClockBody` → `Eye_L`, `Eye_R`, `Eyelid_L`, `Eyelid_R`, `ClockHand_Hour`, `ClockHand_Minute`

## 3. Morph Targets (Blendshapes)
Facial expressions and lip-sync drive these exact morph target names:
- `Blink_L`, `Blink_R`
- `Smile`
- `Mouth_Open`
- `Mouth_Oh`
- `Brow_Up`

## 4. Animation Clips (Embedded in GLB)
Export all clips in-place (root stays at `(0, 0)` horizontally so `TvaIntroduction.tsx` controls stage traversal cleanly without foot sliding):
- **One-shot (`LoopOnce`, clamped)**: `Fall`, `Land`, `GetUp`, `Point`
- **Looping (`LoopRepeat`)**: `Idle`, `DustOff`, `Wave`, `Speak`, `BoardHold`, `Walk`, `Celebrate`

## 5. Export & Compression
From Blender 4.x (`glTF 2.0`):
- Format: `.glb` (Binary), `+Y Up`, Apply Modifiers, Bake Animation (`24` or `30 fps`), Export Shape Keys & Skinning.
- Optional post-optimization:
  ```bash
  npx @gltf-transform/cli optimize miss-minutes-raw.glb tva/public/models/miss-minutes.glb --compress draco --texture-compress webp
  ```
