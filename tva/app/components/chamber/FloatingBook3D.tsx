"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import type { IndexBook } from "../../data/indexBooks";
import {
  createBookTextures,
  createSeededRandom,
} from "./bookCoverTextures";

export type ArchiveInteractionState =
  | "ARCHIVE_IDLE"
  | "BOOK_MOVING_TO_CENTER"
  | "PORTAL_ACTIVATING"
  | "BOOK_OPENING"
  | "ACTIVITY_REVEALED"
  | "RETURNING_TO_ARCHIVE";

interface FloatingBook3DProps {
  book: IndexBook;
  index: number;
  totalCount: number;
  ringOrbitRef: MutableRefObject<number>;
  entranceRef: MutableRefObject<number>;
  archiveState: ArchiveInteractionState;
  isSelected: boolean;
  isHovered: boolean;
  anyHovered: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  wasDraggedRef: MutableRefObject<boolean>;
  selectedBookWorldPosRef: MutableRefObject<THREE.Vector3>;
  pageEdgeMap: THREE.CanvasTexture;
  openPageMap: THREE.CanvasTexture;
  sparkMap: THREE.CanvasTexture;
  onHoverChange: (book: IndexBook | null) => void;
  onSelect: (book: IndexBook) => void;
  onArrivedAtCenter: (book: IndexBook) => void;
  onReturnedToArchive: (book: IndexBook) => void;
}

const BOOK_W = 0.88;
const BOOK_H = 1.24;
const COVER_T = 0.022;
const PAGE_THICK = 0.14;
const noopRaycast = () => {};

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function FloatingBook3D({
  book,
  index,
  totalCount,
  ringOrbitRef,
  entranceRef,
  archiveState,
  isSelected,
  isHovered,
  anyHovered,
  isMobile,
  reducedMotion,
  wasDraggedRef,
  selectedBookWorldPosRef,
  pageEdgeMap,
  openPageMap,
  sparkMap,
  onHoverChange,
  onSelect,
  onArrivedAtCenter,
  onReturnedToArchive,
}: FloatingBook3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const frontCoverPivotRef = useRef<THREE.Group>(null);
  const leaf1PivotRef = useRef<THREE.Group>(null);
  const leaf2PivotRef = useRef<THREE.Group>(null);
  const leaf3PivotRef = useRef<THREE.Group>(null);
  const hoverHaloRef = useRef<THREE.Mesh>(null);
  const openGlowPlaneRef = useRef<THREE.Mesh>(null);
  const openSparksRef = useRef<THREE.Points>(null);

  const frontMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const backMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const spineMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pageBlockMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const openLightMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const moveLinearRef = useRef<number>(0);
  const openAmountRef = useRef<number>(0);
  const bgRecedeRef = useRef<number>(0);
  const hoverBlendRef = useRef<number>(0);
  const spreadVisRef = useRef<number>(1);

  const arrivedNotifiedRef = useRef<boolean>(false);
  const returnedNotifiedRef = useRef<boolean>(false);
  const pointerDownOnSelfRef = useRef<boolean>(false);

  const hasSelection = archiveState !== "ARCHIVE_IDLE";
  const textures = useMemo(() => createBookTextures(book), [book]);

  // Escaping luminous particles when the book opens
  const sparkCount = 28;
  const sparkAssets = useMemo(() => {
    const rand = createSeededRandom(parseInt(book.archiveNumber, 10) * 317 + 7);
    const positions = new Float32Array(sparkCount * 3);
    const velocities = new Float32Array(sparkCount);
    const phases = new Float32Array(sparkCount);

    for (let i = 0; i < sparkCount; i++) {
      positions[i * 3] = (rand() - 0.5) * 0.95;
      positions[i * 3 + 1] = (rand() - 0.5) * 0.9;
      positions[i * 3 + 2] = 0.08 + rand() * 0.35;
      velocities[i] = 0.25 + rand() * 0.38;
      phases[i] = rand() * Math.PI * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.065,
      map: sparkMap,
      color: "#E8B45C",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return { geom, mat, velocities, phases };
  }, [book.archiveNumber, sparkMap]);

  useEffect(() => {
    // Non-body glow meshes & particles must never intercept raycasts for neighbor books
    if (hoverHaloRef.current) hoverHaloRef.current.raycast = noopRaycast;
    if (openGlowPlaneRef.current) openGlowPlaneRef.current.raycast = noopRaycast;
    if (openSparksRef.current) openSparksRef.current.raycast = noopRaycast;

    return () => {
      textures.dispose();
      sparkAssets.geom.dispose();
      sparkAssets.mat.dispose();
    };
  }, [textures, sparkAssets]);

  // Reset per-cycle notification guards when returning to idle or starting a new selection
  useEffect(() => {
    if (archiveState === "ARCHIVE_IDLE") {
      arrivedNotifiedRef.current = false;
      returnedNotifiedRef.current = false;
      pointerDownOnSelfRef.current = false;
    } else if (archiveState === "BOOK_MOVING_TO_CENTER") {
      returnedNotifiedRef.current = false;
    } else if (archiveState === "RETURNING_TO_ARCHIVE") {
      arrivedNotifiedRef.current = false;
    }
  }, [archiveState]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    const entrance = entranceRef.current;

    // 1. Open progress: cover & pages open ONLY in BOOK_OPENING / ACTIVITY_REVEALED
    const targetOpen =
      isSelected &&
      (archiveState === "BOOK_OPENING" || archiveState === "ACTIVITY_REVEALED")
        ? 1
        : 0;

    if (reducedMotion) {
      openAmountRef.current = targetOpen;
    } else {
      openAmountRef.current = THREE.MathUtils.damp(
        openAmountRef.current,
        targetOpen,
        archiveState === "RETURNING_TO_ARCHIVE" ? 10.5 : 5.4,
        dt,
      );
    }

    // 2. Travel progress (power3.inOut / easeInOutCubic) to center and back
    if (isSelected) {
      if (archiveState === "RETURNING_TO_ARCHIVE") {
        // Wait until front cover & pages have nearly finished closing before gliding back
        if (openAmountRef.current < 0.14) {
          if (reducedMotion) {
            moveLinearRef.current = 0;
          } else {
            moveLinearRef.current = Math.max(0, moveLinearRef.current - dt / 0.48);
          }
        }
        if (moveLinearRef.current <= 0.001 && !returnedNotifiedRef.current) {
          moveLinearRef.current = 0;
          returnedNotifiedRef.current = true;
          onReturnedToArchive(book);
        }
      } else {
        if (reducedMotion) {
          moveLinearRef.current = 1;
        } else {
          moveLinearRef.current = Math.min(1, moveLinearRef.current + dt / 0.56);
        }
        if (
          archiveState === "BOOK_MOVING_TO_CENTER" &&
          moveLinearRef.current >= 0.999 &&
          !arrivedNotifiedRef.current
        ) {
          moveLinearRef.current = 1;
          arrivedNotifiedRef.current = true;
          onArrivedAtCenter(book);
        }
      }
    } else {
      moveLinearRef.current = Math.max(0, moveLinearRef.current - dt / 0.35);
    }

    const sel = easeInOutCubic(moveLinearRef.current);
    const openAmt = openAmountRef.current;

    // Smooth surrounding background recession & hover feedback
    const targetRecede =
      hasSelection && !isSelected && archiveState !== "RETURNING_TO_ARCHIVE"
        ? 1
        : 0;
    bgRecedeRef.current = THREE.MathUtils.damp(
      bgRecedeRef.current,
      targetRecede,
      5.0,
      dt,
    );
    const recede = bgRecedeRef.current;

    const targetHover = !hasSelection && isHovered ? 1 : 0;
    hoverBlendRef.current = THREE.MathUtils.damp(
      hoverBlendRef.current,
      targetHover,
      8.0,
      dt,
    );
    const hov = hoverBlendRef.current;

    // 3. Circular amphitheater formation around central mechanism
    // Negative baseAngle + positive orbit moves books left-to-right advancing 01 -> 02 -> ... -> 12
    const baseAngle = -(index / totalCount) * Math.PI * 2;
    const angle = baseAngle + ringOrbitRef.current;

    const ringRadiusX = isMobile ? 2.75 : 4.25;
    const ringRadiusZ = isMobile ? 1.85 : 2.55;
    const ringCenterZ = -0.85;

    const entryExpansion = 1.6 - 0.6 * entrance;
    const selExpand = 1 + recede * 0.18;

    const ringX = Math.sin(angle) * ringRadiusX * entryExpansion * selExpand;
    const ringZ =
      ringCenterZ +
      Math.cos(angle) * ringRadiusZ * entryExpansion * selExpand -
      recede * 1.45 +
      hov * 0.55;

    // Subtle amphitheater elevation: rear books rise cleanly above the central mechanism so all 12 are clickable
    const rearLift = (1 - Math.cos(angle)) * (isMobile ? 0.32 : 0.48);
    const heightWave = Math.sin(index * 1.45) * (isMobile ? 0.14 : 0.22);
    const floatBob = reducedMotion
      ? 0
      : Math.sin(t * 0.9 + index * 0.85) * 0.08 * (1 - sel);
    const ringY =
      -0.18 + rearLift + heightWave + floatBob - (1 - entrance) * 0.8 + hov * 0.1;

    // Gentle tangential orientation so covers face outward/viewer cleanly
    const ringRotY = Math.sin(angle) * -0.42 * (1 - hov * 0.65);
    const ringRotX = reducedMotion
      ? 0
      : Math.cos(t * 0.65 + index) * 0.045 * (1 - hov * 0.7);
    const ringRotZ = reducedMotion
      ? 0
      : Math.sin(t * 0.5 + index * 1.2) * 0.03 * (1 - hov * 0.8);

    // 4. Center-stage focus coordinates + parabolic arc clearance during flight
    const arcClearance = Math.sin(sel * Math.PI);
    const centerX = BOOK_W * 0.44 * openAmt;
    const centerY =
      (isMobile ? 0.28 : 0.04) +
      (reducedMotion ? 0 : Math.sin(t * 1.1) * 0.025);
    const centerZ = isMobile ? 2.0 : 2.25;

    const targetSpreadVis =
      isSelected && archiveState === "ACTIVITY_REVEALED" ? 0 : 1;
    spreadVisRef.current = THREE.MathUtils.damp(
      spreadVisRef.current,
      targetSpreadVis,
      isSelected && archiveState === "ACTIVITY_REVEALED" ? 7.5 : 14,
      dt,
    );

    if (rootRef.current) {
      rootRef.current.visible = spreadVisRef.current > 0.04;
      rootRef.current.position.x = THREE.MathUtils.lerp(ringX, centerX, sel);
      rootRef.current.position.y =
        THREE.MathUtils.lerp(ringY, centerY, sel) + arcClearance * 0.24;
      rootRef.current.position.z =
        THREE.MathUtils.lerp(ringZ, centerZ, sel) + arcClearance * 0.68;

      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        ringRotX,
        -0.08 * openAmt,
        sel,
      );
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        ringRotY,
        0.04 * openAmt,
        sel,
      );
      rootRef.current.rotation.z = THREE.MathUtils.lerp(ringRotZ, 0, sel);

      const depthNorm = THREE.MathUtils.clamp(
        (ringZ - (ringCenterZ - ringRadiusZ)) / (ringRadiusZ * 2),
        0,
        1,
      );
      const ringScale =
        (isMobile ? 0.72 : 0.84) + depthNorm * 0.2 + hov * 0.14;
      const selectedScale = isMobile ? 0.68 : 1.06;
      const finalScale =
        entrance * THREE.MathUtils.lerp(ringScale, selectedScale, sel);
      rootRef.current.scale.setScalar(Math.max(0.001, finalScale));

      if (isSelected) {
        selectedBookWorldPosRef.current.set(
          rootRef.current.position.x - BOOK_W * 0.44 * openAmt,
          rootRef.current.position.y,
          rootRef.current.position.z,
        );
      }
    }

    // 5. Hinged front cover & turning parchment leaves
    if (frontCoverPivotRef.current) {
      frontCoverPivotRef.current.rotation.y = -Math.PI * 0.84 * openAmt;
    }
    if (leaf1PivotRef.current) {
      leaf1PivotRef.current.rotation.y = -Math.PI * 0.79 * openAmt;
    }
    if (leaf2PivotRef.current) {
      const midCurve =
        Math.sin(openAmt * Math.PI * 0.5) * 0.62 + openAmt * 0.18;
      leaf2PivotRef.current.rotation.y = -Math.PI * 0.68 * midCurve;
    }
    if (leaf3PivotRef.current) {
      leaf3PivotRef.current.rotation.y = -Math.PI * 0.14 * openAmt;
    }

    // 6. Lighting / prominence modulation
    let brightness = entrance;
    if (recede > 0.01) {
      brightness *= 1 - recede * 0.66;
    } else if (!hasSelection && anyHovered && !isHovered) {
      brightness *= 0.58;
    } else if (isHovered || isSelected) {
      brightness *= 1.16;
    }

    if (frontMatRef.current) {
      frontMatRef.current.emissiveIntensity =
        0.06 + hov * 0.3 + sel * 0.2;
      frontMatRef.current.color.setScalar(brightness);
    }
    if (backMatRef.current) {
      backMatRef.current.color.setScalar(brightness);
    }
    if (spineMatRef.current) {
      spineMatRef.current.color.setScalar(brightness);
    }
    if (pageBlockMatRef.current) {
      pageBlockMatRef.current.emissiveIntensity = 0.04 + openAmt * 0.42;
      pageBlockMatRef.current.color.setScalar(
        Math.min(1.2, brightness + openAmt * 0.22),
      );
    }

    // Hover golden halo
    if (hoverHaloRef.current) {
      hoverHaloRef.current.visible = hov > 0.02 && !hasSelection;
      hoverHaloRef.current.scale.setScalar(1 + hov * 0.24);
      const mat = hoverHaloRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = hov * 0.52;
    }

    if (openLightMatRef.current) {
      openLightMatRef.current.opacity = openAmt * 0.56;
    }

    if (openSparksRef.current) {
      const sparkMat = openSparksRef.current.material as THREE.PointsMaterial;
      sparkMat.opacity = openAmt * 0.78;
      if (openAmt > 0.05 && !reducedMotion) {
        const posAttr = openSparksRef.current.geometry.getAttribute(
          "position",
        ) as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < sparkCount; i++) {
          let y = arr[i * 3 + 1] + sparkAssets.velocities[i] * dt;
          if (y > 0.85) y = -0.55;
          arr[i * 3 + 1] = y;
          arr[i * 3] += Math.sin(t * 2 + sparkAssets.phases[i]) * 0.0018;
        }
        posAttr.needsUpdate = true;
      }
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (hasSelection) return;
    e.stopPropagation();
    document.body.style.cursor = "pointer";
    onHoverChange(book);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (hasSelection) return;
    e.stopPropagation();
    document.body.style.cursor = "";
    onHoverChange(null);
  };

  const handlePointerDownBook = (e: ThreeEvent<PointerEvent>) => {
    if (hasSelection) return;
    e.stopPropagation();
    pointerDownOnSelfRef.current = true;
  };

  const triggerSelectionIfCleanTap = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    e.stopPropagation();
    if (hasSelection || wasDraggedRef.current || !pointerDownOnSelfRef.current) {
      return;
    }
    pointerDownOnSelfRef.current = false;
    onSelect(book);
  };

  return (
    <group ref={rootRef}>
      {/* Hover Golden Glow Backdrop (non-raycasted) */}
      <mesh ref={hoverHaloRef} position={[0, 0, -0.18]} visible={false}>
        <planeGeometry args={[1.45, 1.85]} />
        <meshBasicMaterial
          map={sparkMap}
          color="#E8B45C"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* INTERACTIVE BOOK BODY & PER-BOOK HITBOX */}
      <group
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onPointerDown={handlePointerDownBook}
        onPointerUp={triggerSelectionIfCleanTap}
        onClick={triggerSelectionIfCleanTap}
      >
        {/* Invisible tight physical hit-volume covering front cover, spine, & thickness */}
        {!hasSelection && (
          <mesh position={[-0.01, 0, 0]}>
            <boxGeometry
              args={[BOOK_W + 0.14, BOOK_H + 0.14, PAGE_THICK + COVER_T * 2 + 0.14]}
            />
            <meshBasicMaterial
              transparent
              opacity={0}
              depthWrite={false}
              colorWrite={false}
            />
          </mesh>
        )}

        {/* BACK HARDCOVER */}
        <mesh position={[0, 0, -(PAGE_THICK / 2 + COVER_T / 2)]}>
          <boxGeometry args={[BOOK_W, BOOK_H, COVER_T]} />
          <meshStandardMaterial
            ref={backMatRef}
            map={textures.backMap}
            metalness={0.35}
            roughness={0.5}
          />
        </mesh>

        {/* CURVED / CHAMFERED HARDCOVER SPINE */}
        <mesh position={[-BOOK_W / 2 - COVER_T * 0.42, 0, 0]}>
          <boxGeometry
            args={[COVER_T * 1.15, BOOK_H, PAGE_THICK + COVER_T * 2]}
          />
          <meshStandardMaterial
            ref={spineMatRef}
            map={textures.spineMap}
            metalness={0.4}
            roughness={0.42}
          />
        </mesh>

        {/* RIGHT PAGE BLOCK (VISIBLE PAGE THICKNESS & ILLUMINATED FACE) */}
        <group position={[0.008, 0, 0]}>
          <mesh>
            <boxGeometry args={[BOOK_W - 0.04, BOOK_H - 0.055, PAGE_THICK]} />
            <meshStandardMaterial
              map={pageEdgeMap}
              roughness={0.82}
              metalness={0.05}
            />
          </mesh>
          <mesh position={[0, 0, PAGE_THICK / 2 + 0.002]}>
            <planeGeometry args={[BOOK_W - 0.045, BOOK_H - 0.06]} />
            <meshStandardMaterial
              ref={pageBlockMatRef}
              map={openPageMap}
              emissive="#E8B45C"
              emissiveIntensity={0.04}
              roughness={0.78}
              metalness={0.04}
            />
          </mesh>
        </group>

        {/* HINGED FRONT COVER GROUP (OPENS AROUND SPINE EDGE) */}
        <group
          ref={frontCoverPivotRef}
          position={[-BOOK_W / 2, 0, PAGE_THICK / 2 + COVER_T / 2]}
        >
          <mesh position={[BOOK_W / 2, 0, 0]}>
            <boxGeometry args={[BOOK_W, BOOK_H, COVER_T]} />
            <meshStandardMaterial
              color="#261B12"
              metalness={0.62}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[BOOK_W / 2, 0, COVER_T / 2 + 0.001]}>
            <planeGeometry args={[BOOK_W - 0.005, BOOK_H - 0.005]} />
            <meshStandardMaterial
              ref={frontMatRef}
              map={textures.frontMap}
              emissive="#D58A38"
              emissiveIntensity={0.06}
              metalness={0.32}
              roughness={0.42}
            />
          </mesh>
          <mesh
            position={[BOOK_W / 2, 0, -COVER_T / 2 - 0.001]}
            rotation={[0, Math.PI, 0]}
          >
            <planeGeometry args={[BOOK_W - 0.03, BOOK_H - 0.04]} />
            <meshStandardMaterial
              color="#261A10"
              metalness={0.3}
              roughness={0.65}
            />
          </mesh>
        </group>

        {/* 3 ARTICULATED TURNING PARCHMENT LEAVES */}
        <group
          ref={leaf1PivotRef}
          position={[-BOOK_W / 2 + 0.015, 0, PAGE_THICK / 2 - 0.01]}
        >
          <mesh position={[(BOOK_W - 0.05) / 2, 0, 0]}>
            <boxGeometry args={[BOOK_W - 0.05, BOOK_H - 0.06, 0.028]} />
            <meshStandardMaterial
              map={openPageMap}
              emissive="#E8B45C"
              emissiveIntensity={0.22}
              roughness={0.78}
            />
          </mesh>
        </group>

        <group
          ref={leaf2PivotRef}
          position={[-BOOK_W / 2 + 0.018, 0, PAGE_THICK / 2 - 0.006]}
        >
          <mesh position={[(BOOK_W - 0.055) / 2, 0, 0]}>
            <planeGeometry args={[BOOK_W - 0.055, BOOK_H - 0.065]} />
            <meshStandardMaterial
              map={openPageMap}
              emissive="#D58A38"
              emissiveIntensity={0.18}
              side={THREE.DoubleSide}
              roughness={0.8}
            />
          </mesh>
        </group>

        <group
          ref={leaf3PivotRef}
          position={[-BOOK_W / 2 + 0.02, 0, PAGE_THICK / 2 - 0.002]}
        >
          <mesh position={[(BOOK_W - 0.06) / 2, 0, 0]}>
            <planeGeometry args={[BOOK_W - 0.06, BOOK_H - 0.07]} />
            <meshStandardMaterial
              map={openPageMap}
              emissive="#E8B45C"
              emissiveIntensity={0.22}
              side={THREE.DoubleSide}
              roughness={0.8}
            />
          </mesh>
        </group>
      </group>

      {/* WARM GOLDEN LIGHT & SPARKS EMERGING FROM OPEN PAGES (non-raycasted) */}
      <group position={[-BOOK_W / 2 + 0.05, 0, 0.24]}>
        <mesh ref={openGlowPlaneRef}>
          <planeGeometry args={[1.35, 1.45]} />
          <meshBasicMaterial
            ref={openLightMatRef}
            map={sparkMap}
            color="#E8B45C"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <points
          ref={openSparksRef}
          geometry={sparkAssets.geom}
          material={sparkAssets.mat}
        />
      </group>
    </group>
  );
}
