"use client";

import { ContactShadows, useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import {
  MISS_MINUTES_GLB_PATH,
  type MissMinutesClipName,
  type MissMinutesProps,
  ONE_SHOT_CLIPS,
  POSE_TO_CLIP_NAME,
} from "../types/character3d";

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

interface MissMinutes3DProps extends MissMinutesProps {
  onFallback: () => void;
}

function applyMorphTarget(
  mesh: THREE.Mesh,
  name: string,
  target: number,
  lambda: number,
  delta: number
) {
  const dict = mesh.morphTargetDictionary;
  const infl = mesh.morphTargetInfluences;
  if (!dict || !infl) return;
  const idx = dict[name];
  if (idx !== undefined) {
    infl[idx] = THREE.MathUtils.damp(infl[idx], target, lambda, delta);
  }
}

function MissMinutesRig({
  pose,
  facing,
  expression = "cheerful",
  pointAngleDeg = 0,
  isSpeaking = false,
  speakPhase = 0,
  squashX = 1,
  squashY = 1,
}: MissMinutesProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(MISS_MINUTES_GLB_PATH);

  // Clone scene graph cleanly so replays never share mutated bone state
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  // Imperative Three.js refs (AnimationMixer, clips, morph meshes, clock-hand bones)
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsMapRef = useRef<Record<string, THREE.AnimationAction>>({});
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);
  const morphMeshesRef = useRef<THREE.Mesh[]>([]);
  const hourHandBoneRef = useRef<THREE.Object3D | null>(null);
  const minuteHandBoneRef = useRef<THREE.Object3D | null>(null);
  const blinkTimerRef = useRef({ nextBlink: 2.2, blinkingUntil: -1, elapsed: 0 });

  // Initialize AnimationMixer, actions, morph targets, and disposal
  useEffect(() => {
    const meshes: THREE.Mesh[] = [];
    let hourBone: THREE.Object3D | null = null;
    let minuteBone: THREE.Object3D | null = null;

    clonedScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
          meshes.push(obj);
        }
      }
      if (obj.name === "ClockHand_Hour") hourBone = obj;
      if (obj.name === "ClockHand_Minute") minuteBone = obj;
    });

    morphMeshesRef.current = meshes;
    hourHandBoneRef.current = hourBone;
    minuteHandBoneRef.current = minuteBone;

    const mixer = new THREE.AnimationMixer(clonedScene);
    const clipActions: Record<string, THREE.AnimationAction> = {};
    for (const clip of animations) {
      const action = mixer.clipAction(clip);
      if (ONE_SHOT_CLIPS.has(clip.name as MissMinutesClipName)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.clampWhenFinished = false;
      }
      clipActions[clip.name] = action;
    }

    mixerRef.current = mixer;
    actionsMapRef.current = clipActions;

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(clonedScene);
      mixerRef.current = null;
      actionsMapRef.current = {};
      activeActionRef.current = null;
      morphMeshesRef.current = [];
      hourHandBoneRef.current = null;
      minuteHandBoneRef.current = null;

      clonedScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (!mat) continue;
            for (const value of Object.values(mat)) {
              if (value instanceof THREE.Texture) {
                value.dispose();
              }
            }
            mat.dispose();
          }
        }
      });
    };
  }, [animations, clonedScene]);

  // AnimationClip state machine crossfade blending
  useEffect(() => {
    const actionsMap = actionsMapRef.current;
    const desiredClip: MissMinutesClipName =
      isSpeaking && pose === "idle" && actionsMap.Speak ? "Speak" : POSE_TO_CLIP_NAME[pose];

    const nextAction =
      actionsMap[desiredClip] ?? actionsMap.Idle ?? Object.values(actionsMap)[0] ?? null;
    if (!nextAction) return;

    const prevAction = activeActionRef.current;
    if (prevAction === nextAction) return;

    nextAction.reset().fadeIn(0.24).play();
    if (prevAction) {
      prevAction.fadeOut(0.24);
    }
    activeActionRef.current = nextAction;
  }, [isSpeaking, pose]);

  // Per-frame mixer advance, smooth yaw turning, squash/stretch, blinking, speech morphs, clock hands
  useFrame((_, delta) => {
    mixerRef.current?.update(delta);

    const group = groupRef.current;
    if (!group) return;

    // 1. Smooth character turning toward direction or target
    let targetYaw = 0;
    if (facing === "right") targetYaw = 0.42;
    if (facing === "left") targetYaw = -0.42;
    if (pose === "point") {
      const normalized = ((pointAngleDeg % 360) + 360) % 360;
      targetYaw = normalized > 90 && normalized < 270 ? -0.48 : 0.48;
    }
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetYaw, 7, delta);

    // 2. Squash & stretch recovery
    group.scale.x = THREE.MathUtils.damp(group.scale.x, squashX, 14, delta);
    group.scale.y = THREE.MathUtils.damp(group.scale.y, squashY, 14, delta);
    group.scale.z = THREE.MathUtils.damp(group.scale.z, squashX, 14, delta);

    // 3. Natural blinking & speech facial morph targets
    const b = blinkTimerRef.current;
    b.elapsed += delta;
    if (b.elapsed >= b.nextBlink) {
      b.blinkingUntil = b.elapsed + 0.14;
      b.nextBlink = b.elapsed + 2.3 + Math.random() * 2.2;
    }
    const blinkVal = b.elapsed <= b.blinkingUntil ? 1 : 0;
    const talkOpenVal = isSpeaking ? Math.max(0, Math.sin(speakPhase) * 0.75 + 0.2) : 0;
    const smileVal = expression === "surprised" ? 0 : expression === "encouraging" ? 1 : 0.75;
    const ohVal = expression === "surprised" ? 0.85 : 0;
    const browVal = isSpeaking ? 0.35 + Math.abs(Math.sin(speakPhase * 0.5)) * 0.35 : 0.1;

    for (const mesh of morphMeshesRef.current) {
      applyMorphTarget(mesh, "Blink_L", blinkVal, 32, delta);
      applyMorphTarget(mesh, "Blink_R", blinkVal, 32, delta);
      applyMorphTarget(mesh, "Mouth_Open", talkOpenVal, 26, delta);
      applyMorphTarget(mesh, "Smile", smileVal, 12, delta);
      applyMorphTarget(mesh, "Mouth_Oh", ohVal, 18, delta);
      applyMorphTarget(mesh, "Brow_Up", browVal, 12, delta);
    }

    // 4. Subtle live clock hand sweep
    if (minuteHandBoneRef.current) {
      minuteHandBoneRef.current.rotation.z -= delta * 0.12;
    }
    if (hourHandBoneRef.current) {
      hourHandBoneRef.current.rotation.z -= delta * 0.01;
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.08, 0]}>
      <primitive object={clonedScene} />
    </group>
  );
}

export function MissMinutes3D({
  onFallback,
  officeRevealed = false,
  visible = true,
  className = "",
  ...rigProps
}: MissMinutes3DProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 768);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div className={`relative w-full h-full pointer-events-none ${className}`}>
      <CanvasErrorBoundary onError={onFallback}>
        <Canvas
          shadows
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          frameloop={visible ? "always" : "never"}
          camera={{ position: [0, 0.2, 4.15], fov: 36 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: officeRevealed ? 1.04 : 0.94,
          }}
          onCreated={({ gl }) => {
            const handleLost = (e: Event) => {
              e.preventDefault();
              onFallback();
            };
            gl.domElement.addEventListener("webglcontextlost", handleLost);
          }}
        >
          {/* Warm amber TVA office 3-point lighting */}
          <ambientLight intensity={officeRevealed ? 0.55 : 0.35} color="#FFD7A3" />
          <hemisphereLight args={["#FFE0B2", "#261409", officeRevealed ? 0.92 : 0.48]} />
          <directionalLight
            position={[2.8, 4.5, 3.2]}
            intensity={officeRevealed ? 2.35 : 1.5}
            color="#FFBE73"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <directionalLight
            position={[-3.2, 2.4, -2.0]}
            intensity={officeRevealed ? 1.35 : 0.8}
            color="#F27B29"
          />

          <Suspense fallback={null}>
            <MissMinutesRig {...rigProps} officeRevealed={officeRevealed} visible={visible} />
          </Suspense>

          <ContactShadows
            position={[0, -1.08, 0]}
            opacity={officeRevealed ? 0.62 : 0.45}
            scale={3.6}
            blur={2.2}
            far={2.4}
            color="#120802"
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
