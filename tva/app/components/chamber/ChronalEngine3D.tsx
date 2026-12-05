"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import { createSeededRandom } from "./bookCoverTextures";
import type { ArchiveInteractionState } from "./FloatingBook3D";

interface ChronalEngine3DProps {
  active: boolean;
  archiveState: ArchiveInteractionState;
  selectedBookWorldPosRef: MutableRefObject<THREE.Vector3>;
  entranceRef: MutableRefObject<number>;
  isMobile: boolean;
  reducedMotion: boolean;
}

const noopRaycast = () => {};
const TETHER_SEGMENTS = 32;
const CONDUIT_PARTICLES = 44;
const ORBIT_PARTICLES_DESKTOP = 110;
const ORBIT_PARTICLES_MOBILE = 48;

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, "rgba(255, 248, 224, 1)");
  grad.addColorStop(0.28, "rgba(232, 180, 92, 0.72)");
  grad.addColorStop(0.62, "rgba(213, 138, 56, 0.2)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCalloutBadgeTexture(
  label: string,
  highlighted: boolean,
): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  const padX = 28;
  const padY = 26;
  const boxW = w - padX * 2;
  const boxH = h - padY * 2;
  const radius = 12;

  ctx.save();
  if (highlighted) {
    ctx.shadowColor = "rgba(183, 245, 54, 0.45)";
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = highlighted ? "rgba(9, 10, 8, 0.92)" : "rgba(9, 10, 8, 0.68)";
  ctx.beginPath();
  ctx.roundRect(padX, padY, boxW, boxH, radius);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = highlighted
    ? "rgba(183, 245, 54, 0.85)"
    : "rgba(183, 245, 54, 0.38)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(padX, padY, boxW, boxH, radius);
  ctx.stroke();

  ctx.fillStyle = highlighted ? "#B7F536" : "rgba(183, 245, 54, 0.88)";
  ctx.font = '600 22px "Spline Sans Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function ChronalEngine3D({
  active,
  archiveState,
  selectedBookWorldPosRef,
  entranceRef,
  isMobile,
  reducedMotion,
}: ChronalEngine3DProps) {
  const engineRootRef = useRef<THREE.Group>(null);
  const nonHitGroupRef = useRef<THREE.Group>(null);
  const outerRingGroupRef = useRef<THREE.Group>(null);
  const outerApertureSpreadRef = useRef<THREE.Group>(null);
  const secondRingGroupRef = useRef<THREE.Group>(null);
  const innerRingGroupRef = useRef<THREE.Group>(null);
  const armsGroupRef = useRef<THREE.Group>(null);
  const cogsInstancedRef = useRef<THREE.InstancedMesh>(null);
  const subGearARef = useRef<THREE.Mesh>(null);
  const subGearBRef = useRef<THREE.Mesh>(null);

  const coreSphereRef = useRef<THREE.Mesh>(null);
  const coreCoronaRef = useRef<THREE.Mesh>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const extraLimeMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const extraLimeRimMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const hourglassPointsRef = useRef<THREE.Points>(null);
  const orbitPointsRef = useRef<THREE.Points>(null);
  const tetherLineRef = useRef<THREE.Line>(null);
  const conduitPointsRef = useRef<THREE.Points>(null);

  const [hoveredExtraHour, setHoveredExtraHour] = useState(false);

  const speedMultRef = useRef<number>(1);
  const spreadRef = useRef<number>(0);
  const beamStrengthRef = useRef<number>(0);
  const openPulseRef = useRef<number>(0);
  const prevStateRef = useRef<ArchiveInteractionState>(archiveState);

  // Scratch vectors reused inside useFrame (zero GC allocations per frame)
  const scratchRef = useRef({
    origin: new THREE.Vector3(0, 0, 0),
    target: new THREE.Vector3(0, 0, 0),
    ctrl: new THREE.Vector3(0, 0, 0),
    pt: new THREE.Vector3(0, 0, 0),
  });

  const hourglassCount = isMobile ? 420 : 1050;
  const orbitCount = isMobile ? ORBIT_PARTICLES_MOBILE : ORBIT_PARTICLES_DESKTOP;

  const assets = useMemo(() => {
    const rand = createSeededRandom(25060);
    const spriteTex = createGlowSpriteTexture();

    // 1. Lathe hourglass transparent glass profile (smooth dual-bulb silhouette)
    const lathePts: THREE.Vector2[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const s = i / steps; // 0 (bottom) -> 1 (top)
      const y = (s - 0.5) * 1.44; // -0.72 to +0.72
      const normY = Math.abs(y) / 0.72; // 0 at waist -> 1 at caps
      // Smooth flared waist profile: pinch 0.068 at y=0, widening to 0.44 near bulbs
      const r =
        0.068 +
        0.38 * Math.pow(Math.sin(normY * Math.PI * 0.88), 0.78) +
        0.02 * normY;
      lathePts.push(new THREE.Vector2(r, y));
    }
    const hourglassGlassGeom = new THREE.LatheGeometry(lathePts, 36);

    // 2. Hourglass flowing golden/lime particles (pre-allocated buffer + metadata)
    const hgPos = new Float32Array(hourglassCount * 3);
    const hgCol = new Float32Array(hourglassCount * 3);
    const hgPhase = new Float32Array(hourglassCount);
    const hgSpeed = new Float32Array(hourglassCount);
    const hgAngle = new Float32Array(hourglassCount);
    const hgRadial = new Float32Array(hourglassCount);

    const cWhiteGold = new THREE.Color("#FFF4D4");
    const cGold = new THREE.Color("#E8B45C");
    const cAmber = new THREE.Color("#D58A38");
    const cLime = new THREE.Color("#B7F536");

    for (let i = 0; i < hourglassCount; i++) {
      hgPhase[i] = rand();
      hgSpeed[i] = 0.08 + rand() * 0.085;
      hgAngle[i] = rand() * Math.PI * 2;
      hgRadial[i] = 0.25 + rand() * 0.72;

      const pick = rand();
      const c =
        pick > 0.92
          ? cLime
          : pick > 0.65
            ? cWhiteGold
            : pick > 0.28
              ? cGold
              : cAmber;
      hgCol[i * 3] = c.r;
      hgCol[i * 3 + 1] = c.g;
      hgCol[i * 3 + 2] = c.b;
    }
    const hourglassGeom = new THREE.BufferGeometry();
    hourglassGeom.setAttribute("position", new THREE.BufferAttribute(hgPos, 3));
    hourglassGeom.setAttribute("color", new THREE.BufferAttribute(hgCol, 3));

    const hourglassMat = new THREE.PointsMaterial({
      size: isMobile ? 0.042 : 0.036,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // 3. Orbiting engine particles
    const orbPos = new Float32Array(orbitCount * 3);
    const orbCol = new Float32Array(orbitCount * 3);
    const orbMeta = Array.from({ length: orbitCount }, (_, i) => {
      const r = 1.05 + rand() * 1.45;
      const a = (i / orbitCount) * Math.PI * 2 + rand() * 0.3;
      const tilt = (rand() - 0.5) * 1.15;
      const speed = (0.14 + rand() * 0.28) * (i % 3 === 0 ? -1 : 1);
      const c = i % 11 === 0 ? cLime : i % 2 === 0 ? cGold : cAmber;
      orbCol[i * 3] = c.r;
      orbCol[i * 3 + 1] = c.g;
      orbCol[i * 3 + 2] = c.b;
      return { r, a, tilt, speed };
    });

    const orbitGeom = new THREE.BufferGeometry();
    orbitGeom.setAttribute("position", new THREE.BufferAttribute(orbPos, 3));
    orbitGeom.setAttribute("color", new THREE.BufferAttribute(orbCol, 3));

    const orbitMat = new THREE.PointsMaterial({
      size: isMobile ? 0.068 : 0.06,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // 4. Curved Golden Energy Tether Geometry + Streaming Conduit Particles
    const tetherPos = new Float32Array((TETHER_SEGMENTS + 1) * 3);
    const tetherGeom = new THREE.BufferGeometry();
    tetherGeom.setAttribute("position", new THREE.BufferAttribute(tetherPos, 3));
    const tetherMat = new THREE.LineBasicMaterial({
      color: "#FFE3A8",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tetherLineObj = new THREE.Line(tetherGeom, tetherMat);

    const conduitPos = new Float32Array(CONDUIT_PARTICLES * 3);
    const conduitCol = new Float32Array(CONDUIT_PARTICLES * 3);
    for (let i = 0; i < CONDUIT_PARTICLES; i++) {
      const c = i % 6 === 0 ? cLime : i % 2 === 0 ? cWhiteGold : cGold;
      conduitCol[i * 3] = c.r;
      conduitCol[i * 3 + 1] = c.g;
      conduitCol[i * 3 + 2] = c.b;
    }
    const conduitGeom = new THREE.BufferGeometry();
    conduitGeom.setAttribute("position", new THREE.BufferAttribute(conduitPos, 3));
    conduitGeom.setAttribute("color", new THREE.BufferAttribute(conduitCol, 3));
    const conduitMat = new THREE.PointsMaterial({
      size: isMobile ? 0.095 : 0.085,
      map: spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // 5. Instanced cogs around outer gimbal & static pillar / arm transforms
    const cogGeom = new THREE.BoxGeometry(0.11, 0.042, 0.075);
    const cogMat = new THREE.MeshStandardMaterial({
      color: "#D58A38",
      emissive: "#6E3E12",
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.24,
    });

    const timelineNotches = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return {
        key: i,
        x: Math.cos(a) * 2.02,
        y: Math.sin(a) * 2.02,
        rotZ: a,
      };
    });

    const pinJoints = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return {
        key: i,
        x: Math.cos(a) * 1.24,
        y: Math.sin(a) * 1.24,
        rotZ: a,
      };
    });

    const strutAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    const calloutIdleTex = createCalloutBadgeTexture("+60 MINUTES", false);
    const calloutHoverTex = createCalloutBadgeTexture("THE EXTRA HOUR", true);

    return {
      spriteTex,
      calloutIdleTex,
      calloutHoverTex,
      hourglassGlassGeom,
      hourglassGeom,
      hourglassMat,
      hgPhase,
      hgSpeed,
      hgAngle,
      hgRadial,
      orbitGeom,
      orbitMat,
      orbMeta,
      tetherGeom,
      tetherMat,
      tetherLineObj,
      conduitGeom,
      conduitMat,
      cogGeom,
      cogMat,
      timelineNotches,
      pinJoints,
      strutAngles,
    };
  }, [hourglassCount, orbitCount, isMobile]);

  useEffect(() => {
    // Populate 24 instanced bronze gear cogs once in 1 draw call
    if (cogsInstancedRef.current) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 2.18, Math.sin(a) * 2.18, 0);
        dummy.rotation.set(0, 0, a);
        dummy.updateMatrix();
        cogsInstancedRef.current.setMatrixAt(i, dummy.matrix);
      }
      cogsInstancedRef.current.instanceMatrix.needsUpdate = true;
    }

    // All mechanical/hourglass/core/energy meshes must NEVER intercept pointer raycasts meant for the 12 books
    if (nonHitGroupRef.current) {
      nonHitGroupRef.current.traverse((obj) => {
        if (
          (obj as THREE.Mesh).isMesh ||
          (obj as THREE.Points).isPoints ||
          (obj as THREE.Line).isLine
        ) {
          obj.raycast = noopRaycast;
        }
      });
    }

    return () => {
      assets.spriteTex.dispose();
      assets.calloutIdleTex.dispose();
      assets.calloutHoverTex.dispose();
      assets.hourglassGlassGeom.dispose();
      assets.hourglassGeom.dispose();
      assets.hourglassMat.dispose();
      assets.orbitGeom.dispose();
      assets.orbitMat.dispose();
      assets.tetherGeom.dispose();
      assets.tetherMat.dispose();
      assets.conduitGeom.dispose();
      assets.conduitMat.dispose();
      assets.cogGeom.dispose();
      assets.cogMat.dispose();
    };
  }, [assets]);

  useEffect(() => {
    if (archiveState !== "ARCHIVE_IDLE") {
      Promise.resolve().then(() => setHoveredExtraHour(false));
    }
    if (
      archiveState === "BOOK_OPENING" &&
      prevStateRef.current !== "BOOK_OPENING"
    ) {
      openPulseRef.current = 1;
    }
    prevStateRef.current = archiveState;
  }, [archiveState]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    const entrance = entranceRef.current;

    const isSelectingOrOpening =
      archiveState === "BOOK_MOVING_TO_CENTER" ||
      archiveState === "PORTAL_ACTIVATING" ||
      archiveState === "BOOK_OPENING";
    const isRevealed = archiveState === "ACTIVITY_REVEALED";
    const isActiveSelection = isSelectingOrOpening || isRevealed;

    // 1. Reaction parameters smoothly damped
    const targetSpeed = isSelectingOrOpening ? 2.45 : isRevealed ? 1.35 : 1.0;
    const targetSpread = isActiveSelection ? 1.0 : 0.0;
    const targetBeam = isSelectingOrOpening ? 1.0 : isRevealed ? 0.55 : 0.0;

    speedMultRef.current = THREE.MathUtils.damp(
      speedMultRef.current,
      targetSpeed,
      4.2,
      dt,
    );
    spreadRef.current = THREE.MathUtils.damp(
      spreadRef.current,
      targetSpread,
      4.0,
      dt,
    );
    beamStrengthRef.current = THREE.MathUtils.damp(
      beamStrengthRef.current,
      targetBeam,
      4.8,
      dt,
    );
    openPulseRef.current = Math.max(0, openPulseRef.current - dt * 1.45);

    const spd = speedMultRef.current;
    const spread = spreadRef.current;
    const beam = beamStrengthRef.current;
    const pulseWave = openPulseRef.current;

    // 2. Engine framing scale & depth separation when a book approaches foreground
    const baseScale = isMobile ? 0.68 : 0.94;
    if (engineRootRef.current) {
      engineRootRef.current.scale.setScalar(
        baseScale * (0.4 + 0.6 * entrance),
      );
      engineRootRef.current.position.z = THREE.MathUtils.damp(
        engineRootRef.current.position.z,
        isActiveSelection ? -1.75 : -1.25,
        3.8,
        dt,
      );
    }

    if (outerApertureSpreadRef.current) {
      // Rings expand radially & separate in Z during book movement to create space
      outerApertureSpreadRef.current.scale.setScalar(1 + spread * 0.22);
      outerApertureSpreadRef.current.position.z = -spread * 0.35;
    }

    // 3. Independent multi-axis mechanical ring rotations
    if (!reducedMotion) {
      if (outerRingGroupRef.current) {
        outerRingGroupRef.current.rotation.z -= dt * 0.12 * spd; // Clockwise
      }
      if (secondRingGroupRef.current) {
        secondRingGroupRef.current.rotation.z += dt * 0.22 * spd; // Counterclockwise
      }
      if (innerRingGroupRef.current) {
        innerRingGroupRef.current.rotation.z -= dt * 0.34 * spd;
        innerRingGroupRef.current.rotation.x = -0.38 + Math.sin(t * 0.45) * 0.08;
      }
      if (subGearARef.current) subGearARef.current.rotation.y += dt * 0.9 * spd;
      if (subGearBRef.current) subGearBRef.current.rotation.y -= dt * 0.9 * spd;

      if (armsGroupRef.current) {
        armsGroupRef.current.rotation.z += dt * 0.07 * spd;
        armsGroupRef.current.position.z = Math.sin(t * 1.2) * 0.05;
      }
    }

    // 4. Extra 60-minute electric-lime segment illumination pulse
    const periodicLime = reducedMotion
      ? 0.65
      : 0.55 + Math.max(0, Math.sin(t * 1.5)) * 0.65;
    const hoverBoost = hoveredExtraHour ? 1.1 : 0;
    const selectionBoost = isActiveSelection ? 0.9 : 0;
    if (extraLimeMatRef.current) {
      extraLimeMatRef.current.emissiveIntensity =
        periodicLime + hoverBoost + selectionBoost;
    }
    if (extraLimeRimMatRef.current) {
      extraLimeRimMatRef.current.opacity = Math.min(
        1,
        0.55 + (hoveredExtraHour || isActiveSelection ? 0.45 : 0.2),
      );
    }

    // 5. Pulsing energy core + opening shockwave ring
    const coreBreath = reducedMotion ? 1 : 0.92 + Math.sin(t * 2.2) * 0.14;
    if (coreSphereRef.current) {
      coreSphereRef.current.scale.setScalar(
        (1 + (isActiveSelection ? 0.28 : 0) + pulseWave * 0.35) * coreBreath,
      );
    }
    if (coreCoronaRef.current) {
      coreCoronaRef.current.scale.setScalar(
        (1 + spread * 0.35 + pulseWave * 0.75) * coreBreath,
      );
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity =
        (2.4 + (isSelectingOrOpening ? 1.8 : isRevealed ? 1.0 : 0) + pulseWave * 2.2) *
        coreBreath;
    }
    if (pulseRingRef.current) {
      pulseRingRef.current.visible = pulseWave > 0.02;
      const waveProg = 1 - pulseWave;
      pulseRingRef.current.scale.setScalar(0.5 + waveProg * 2.6);
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = pulseWave * 0.65;
    }

    // 6. Central Temporal Hourglass flowing golden particles
    if (hourglassPointsRef.current) {
      const posAttr = hourglassPointsRef.current.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;

      for (let i = 0; i < hourglassCount; i++) {
        const p = reducedMotion
          ? assets.hgPhase[i]
          : (assets.hgPhase[i] + t * assets.hgSpeed[i] * (0.85 + spd * 0.22)) % 1;

        let y: number;
        let maxR: number;
        let twist: number;

        if (p < 0.46) {
          // Upper glass bulb spiraling cleanly downward toward narrow pinch waist
          const u = p / 0.46; // 0 (top) -> 1 (waist)
          y = 0.64 * (1 - u) + 0.025;
          maxR = 0.032 + 0.31 * Math.pow(1 - u, 0.82);
          twist = assets.hgAngle[i] + u * 2.4;
        } else if (p < 0.54) {
          // Brisk luminous stream passing straight through the narrow central waist
          const u = (p - 0.46) / 0.08;
          y = 0.025 - u * 0.05;
          maxR = 0.026;
          twist = assets.hgAngle[i] + 2.4 + u * 1.4;
        } else if (p < 0.94) {
          // Lower chamber gently dispersing outward
          const u = (p - 0.54) / 0.4;
          y = -0.025 - 0.62 * u;
          maxR = 0.032 + 0.32 * Math.pow(u, 0.72);
          twist = assets.hgAngle[i] + 3.8 + u * 1.6;
        } else {
          // Seamless invisible-edge temporal return rise along subtle outer glass rim
          const u = (p - 0.94) / 0.06;
          y = -0.64 + u * 1.28;
          maxR = 0.015;
          twist = assets.hgAngle[i];
        }

        const r = maxR * assets.hgRadial[i];
        arr[i * 3] = Math.cos(twist) * r;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = Math.sin(twist) * r;
      }
      posAttr.needsUpdate = true;
    }

    // 7. Orbiting engine particles
    if (orbitPointsRef.current) {
      const orbAttr = orbitPointsRef.current.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const orbArr = orbAttr.array as Float32Array;
      for (let i = 0; i < orbitCount; i++) {
        const m = assets.orbMeta[i];
        const ang = reducedMotion ? m.a : m.a + t * m.speed * spd;
        const rad = m.r * (1 + spread * 0.18);
        orbArr[i * 3] = Math.cos(ang) * rad;
        orbArr[i * 3 + 1] = Math.sin(ang) * rad * Math.cos(m.tilt);
        orbArr[i * 3 + 2] = Math.sin(ang) * rad * Math.sin(m.tilt);
      }
      orbAttr.needsUpdate = true;
    }

    // 8. Dynamic golden energy connection flowing from Engine Core to live Selected Book position
    if (tetherLineRef.current && conduitPointsRef.current && engineRootRef.current) {
      const tetherMat = tetherLineRef.current.material as THREE.LineBasicMaterial;
      const conduitMat = conduitPointsRef.current.material as THREE.PointsMaterial;

      const showTether = beam > 0.015;
      tetherLineRef.current.visible = showTether;
      conduitPointsRef.current.visible = showTether;
      tetherMat.opacity = beam * 0.72;
      conduitMat.opacity = beam * 0.95;

      if (showTether) {
        const s = scratchRef.current;
        s.origin.copy(engineRootRef.current.position);
        s.target.copy(selectedBookWorldPosRef.current);

        // Curved energy arc sweeping gracefully between core and moving/centered book
        s.ctrl
          .copy(s.origin)
          .lerp(s.target, 0.5)
          .add(s.pt.set(0, 0.55, 0.45));

        const lineAttr = tetherLineRef.current.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        const lineArr = lineAttr.array as Float32Array;

        for (let i = 0; i <= TETHER_SEGMENTS; i++) {
          const u = i / TETHER_SEGMENTS;
          const inv = 1 - u;
          lineArr[i * 3] =
            inv * inv * s.origin.x + 2 * inv * u * s.ctrl.x + u * u * s.target.x;
          lineArr[i * 3 + 1] =
            inv * inv * s.origin.y + 2 * inv * u * s.ctrl.y + u * u * s.target.y;
          lineArr[i * 3 + 2] =
            inv * inv * s.origin.z + 2 * inv * u * s.ctrl.z + u * u * s.target.z;
        }
        lineAttr.needsUpdate = true;

        const condAttr = conduitPointsRef.current.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        const condArr = condAttr.array as Float32Array;
        for (let i = 0; i < CONDUIT_PARTICLES; i++) {
          const u = (i / CONDUIT_PARTICLES + t * 0.75) % 1;
          const inv = 1 - u;
          const jitter = Math.sin(t * 5 + i * 1.7) * 0.045 * Math.sin(u * Math.PI);
          condArr[i * 3] =
            inv * inv * s.origin.x +
            2 * inv * u * s.ctrl.x +
            u * u * s.target.x +
            jitter;
          condArr[i * 3 + 1] =
            inv * inv * s.origin.y +
            2 * inv * u * s.ctrl.y +
            u * u * s.target.y +
            Math.cos(t * 4 + i) * 0.04;
          condArr[i * 3 + 2] =
            inv * inv * s.origin.z + 2 * inv * u * s.ctrl.z + u * u * s.target.z;
        }
        condAttr.needsUpdate = true;
      }
    }
  });

  const handleExtraHourOver = (e: ThreeEvent<PointerEvent>) => {
    if (archiveState !== "ARCHIVE_IDLE") return;
    e.stopPropagation();
    document.body.style.cursor = "pointer";
    setHoveredExtraHour(true);
  };

  const handleExtraHourOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "";
    setHoveredExtraHour(false);
  };

  return (
    <group>
      {/* MAIN CHRONAL ENGINE ASSEMBLY */}
      <group ref={engineRootRef} position={[0, -0.06, -1.25]}>
        {/* Non-raycasted mechanical & visual layers so books are never occluded */}
        <group ref={nonHitGroupRef}>
          {/* Expanding Outer Aperture Spread Group */}
          <group ref={outerApertureSpreadRef}>
            {/* A. OUTER BRONZE GIMBAL RING + INSTANCED COGS + EXTRA 60-MIN SEGMENT */}
            <group ref={outerRingGroupRef}>
              <mesh>
                <torusGeometry args={[2.14, 0.056, 16, 84]} />
                <meshStandardMaterial
                  color="#2A1D12"
                  metalness={0.86}
                  roughness={0.28}
                />
              </mesh>
              <mesh>
                <torusGeometry args={[2.26, 0.014, 12, 84]} />
                <meshStandardMaterial
                  color="#E8B45C"
                  emissive="#D58A38"
                  emissiveIntensity={0.45}
                  metalness={0.78}
                  roughness={0.22}
                />
              </mesh>
              <mesh>
                <torusGeometry args={[2.01, 0.012, 10, 72]} />
                <meshBasicMaterial color="#D58A38" transparent opacity={0.42} />
              </mesh>

              {/* 24 Instanced Mechanical Cogs (1 draw call) */}
              <instancedMesh
                ref={cogsInstancedRef}
                args={[assets.cogGeom, assets.cogMat, 24]}
              />

              {/* 12 Archival Timeline Notches */}
              {assets.timelineNotches.map((n) => (
                <mesh
                  key={n.key}
                  position={[n.x, n.y, 0]}
                  rotation={[0, 0, n.rotZ]}
                >
                  <boxGeometry args={[0.14, 0.028, 0.06]} />
                  <meshStandardMaterial
                    color="#E8B45C"
                    emissive="#D58A38"
                    emissiveIntensity={0.55}
                    metalness={0.75}
                    roughness={0.24}
                  />
                </mesh>
              ))}
            </group>

            {/* SPECIAL EXTRA +60 MINUTES ELECTRIC-LIME SEGMENT (Anchored on upper-right bezel) */}
            <group rotation={[0, 0, 0.42]}>
              <mesh>
                <torusGeometry args={[2.14, 0.066, 16, 32, Math.PI / 5.2]} />
                <meshStandardMaterial
                  ref={extraLimeMatRef}
                  color="#B7F536"
                  emissive="#B7F536"
                  emissiveIntensity={0.75}
                  metalness={0.45}
                  roughness={0.22}
                />
              </mesh>
              <mesh>
                <torusGeometry args={[2.3, 0.016, 10, 32, Math.PI / 5.2]} />
                <meshBasicMaterial
                  ref={extraLimeRimMatRef}
                  color="#D8FF85"
                  transparent
                  opacity={0.72}
                />
              </mesh>
            </group>

            {/* B. SECOND TILTED ORRERY RING + PLANETARY SUB-GEARS */}
            <group ref={secondRingGroupRef} rotation={[0.42, 0.28, 0]}>
              <mesh>
                <torusGeometry args={[1.66, 0.042, 16, 76]} />
                <meshStandardMaterial
                  color="#3D2A18"
                  metalness={0.86}
                  roughness={0.25}
                />
              </mesh>
              <mesh>
                <torusGeometry args={[1.74, 0.011, 10, 76]} />
                <meshBasicMaterial color="#E8B45C" transparent opacity={0.65} />
              </mesh>
              {/* Opposing planetary sub-gears mounted on tilted orrery ring */}
              <mesh
                ref={subGearARef}
                position={[1.66, 0, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.14, 0.14, 0.06, 12]} />
                <meshStandardMaterial
                  color="#E8B45C"
                  metalness={0.84}
                  roughness={0.22}
                />
              </mesh>
              <mesh
                ref={subGearBRef}
                position={[-1.66, 0, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.14, 0.14, 0.06, 12]} />
                <meshStandardMaterial
                  color="#E8B45C"
                  metalness={0.84}
                  roughness={0.22}
                />
              </mesh>
            </group>

            {/* C. THIRD INNER GYROSCOPIC RING + STABILIZER PINS */}
            <group ref={innerRingGroupRef} rotation={[-0.38, 0.48, 0.2]}>
              <mesh>
                <torusGeometry args={[1.24, 0.028, 14, 68]} />
                <meshStandardMaterial
                  color="#D58A38"
                  emissive="#D58A38"
                  emissiveIntensity={0.45}
                  metalness={0.78}
                  roughness={0.22}
                />
              </mesh>
              {assets.pinJoints.map((pin) => (
                <mesh
                  key={pin.key}
                  position={[pin.x, pin.y, 0]}
                  rotation={[0, 0, pin.rotZ]}
                >
                  <cylinderGeometry args={[0.018, 0.018, 0.12, 8]} />
                  <meshStandardMaterial
                    color="#E8B45C"
                    metalness={0.85}
                    roughness={0.2}
                  />
                </mesh>
              ))}
            </group>

            {/* D. ARTICULATED MECHANICAL ARMS LINKING ORRERY TO HOURGLASS */}
            <group ref={armsGroupRef}>
              {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, idx) => (
                <group key={idx} rotation={[0, 0, ang]}>
                  <mesh position={[1.45, 0, 0]}>
                    <boxGeometry args={[0.52, 0.055, 0.065]} />
                    <meshStandardMaterial
                      color="#2C1E13"
                      metalness={0.85}
                      roughness={0.28}
                    />
                  </mesh>
                  <mesh position={[1.18, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.045, 0.045, 0.09, 12]} />
                    <meshStandardMaterial
                      color="#E8B45C"
                      metalness={0.88}
                      roughness={0.2}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          </group>

          {/* E. SUSPENDED CENTRAL TEMPORAL HOURGLASS */}
          <group>
            {/* Upper & Lower Bronze/Gold Frame Caps */}
            <mesh position={[0, 0.74, 0]}>
              <cylinderGeometry args={[0.5, 0.44, 0.09, 28]} />
              <meshStandardMaterial
                color="#2E1F13"
                metalness={0.88}
                roughness={0.24}
              />
            </mesh>
            <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.45, 0.02, 10, 36]} />
              <meshStandardMaterial
                color="#E8B45C"
                emissive="#D58A38"
                emissiveIntensity={0.4}
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>

            <mesh position={[0, -0.74, 0]}>
              <cylinderGeometry args={[0.44, 0.5, 0.09, 28]} />
              <meshStandardMaterial
                color="#2E1F13"
                metalness={0.88}
                roughness={0.24}
              />
            </mesh>
            <mesh position={[0, -0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.45, 0.02, 10, 36]} />
              <meshStandardMaterial
                color="#E8B45C"
                emissive="#D58A38"
                emissiveIntensity={0.4}
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>

            {/* Central Brass Waist Collar */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.11, 0.016, 10, 28]} />
              <meshStandardMaterial
                color="#E8B45C"
                emissive="#D58A38"
                emissiveIntensity={0.65}
                metalness={0.86}
                roughness={0.18}
              />
            </mesh>

            {/* 3 Slender Antique-Gold Vertical Frame Struts */}
            {assets.strutAngles.map((a, idx) => (
              <mesh
                key={idx}
                position={[Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46]}
              >
                <cylinderGeometry args={[0.016, 0.016, 1.44, 10]} />
                <meshStandardMaterial
                  color="#D58A38"
                  metalness={0.86}
                  roughness={0.22}
                />
              </mesh>
            ))}

            {/* Transparent Sculpted Glass Hourglass Chambers */}
            <mesh geometry={assets.hourglassGlassGeom}>
              <meshStandardMaterial
                color="#FFEAD0"
                transparent
                opacity={0.2}
                roughness={0.08}
                metalness={0.18}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>

            {/* Thin Luminous Energy Beam Connecting Upper & Lower Chambers */}
            <mesh>
              <cylinderGeometry args={[0.012, 0.012, 1.24, 10]} />
              <meshBasicMaterial
                color="#FFF3D1"
                transparent
                opacity={0.55}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {/* Flowing Golden & Lime Particles Inside Hourglass */}
            <points
              ref={hourglassPointsRef}
              geometry={assets.hourglassGeom}
              material={assets.hourglassMat}
            />
          </group>

          {/* F. POWERFUL PULSING ENERGY CORE & SHOCKWAVE RING */}
          <group>
            <mesh ref={coreSphereRef}>
              <sphereGeometry args={[0.11, 20, 20]} />
              <meshStandardMaterial
                color="#FFF8E5"
                emissive="#E8B45C"
                emissiveIntensity={2.1}
              />
            </mesh>

            <mesh ref={coreCoronaRef} position={[0, 0, -0.08]}>
              <planeGeometry args={[2.5, 2.5]} />
              <meshBasicMaterial
                map={assets.spriteTex}
                transparent
                opacity={0.78}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            <mesh ref={pulseRingRef} visible={false}>
              <ringGeometry args={[0.92, 1.0, 48]} />
              <meshBasicMaterial
                color="#B7F536"
                transparent
                opacity={0}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {/* Single calibrated core PointLight illuminating engine & surrounding archive */}
            <pointLight
              ref={coreLightRef}
              position={[0, 0, 0.45]}
              color="#E8B45C"
              intensity={2.4}
              distance={14}
            />
          </group>

          {/* G. ORBITING TEMPORAL PARTICLES AROUND ENGINE */}
          <points
            ref={orbitPointsRef}
            geometry={assets.orbitGeom}
            material={assets.orbitMat}
          />
        </group>

        {/* INTERACTIVE HOVER HITBOX STRICTLY FOR THE +60 MINUTES LIME SEGMENT */}
        {archiveState === "ARCHIVE_IDLE" && (
          <mesh
            rotation={[0, 0, 0.42]}
            onPointerOver={handleExtraHourOver}
            onPointerOut={handleExtraHourOut}
          >
            <torusGeometry args={[2.16, 0.14, 8, 18, Math.PI / 5.2]} />
            <meshBasicMaterial
              transparent
              opacity={0}
              depthWrite={false}
              colorWrite={false}
            />
          </mesh>
        )}

        {/* SUBTLE ANCHORED +60 MINUTES / THE EXTRA HOUR CALLOUT */}
        <sprite
          position={[1.88, 1.65, 0.1]}
          visible={
            active &&
            (archiveState === "ARCHIVE_IDLE" ||
              archiveState === "BOOK_MOVING_TO_CENTER")
          }
          scale={hoveredExtraHour ? [1.78, 0.445, 1] : [1.7, 0.425, 1]}
          raycast={noopRaycast}
        >
          <spriteMaterial
            map={hoveredExtraHour ? assets.calloutHoverTex : assets.calloutIdleTex}
            transparent
            depthWrite={false}
            depthTest={false}
          />
        </sprite>
      </group>

      {/* DYNAMIC CURVED GOLDEN ENERGY CONNECTION TO SELECTED BOOK (WORLD SPACE) */}
      <primitive
        ref={tetherLineRef}
        object={assets.tetherLineObj}
        raycast={noopRaycast}
      />
      <points
        ref={conduitPointsRef}
        geometry={assets.conduitGeom}
        material={assets.conduitMat}
        raycast={noopRaycast}
      />
    </group>
  );
}
