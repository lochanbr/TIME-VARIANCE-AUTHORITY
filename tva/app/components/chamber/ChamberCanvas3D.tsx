"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from "react";
import * as THREE from "three";
import type { IndexBook } from "../../data/indexBooks";
import { ArchiveEnvironment } from "./ArchiveEnvironment";
import {
  createOpenPageTexture,
  createPageEdgeTexture,
} from "./bookCoverTextures";
import { ChronalEngine3D } from "./ChronalEngine3D";
import {
  FloatingBook3D,
  type ArchiveInteractionState,
} from "./FloatingBook3D";

class ChamberErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onError: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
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

function createSharedSparkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,244,214,0.95)");
  grad.addColorStop(0.38, "rgba(232,180,92,0.5)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type OrbitCommand =
  | { type: "delta"; steps: number; version: number }
  | { type: "focusIndex"; index: number; version: number };

interface ChamberSceneContentProps {
  active: boolean;
  books: IndexBook[];
  initialIndex: number;
  selectedBook: IndexBook | null;
  hoveredBookId: string | null;
  archiveState: ArchiveInteractionState;
  orbitCommand: OrbitCommand | null;
  dragDeltaRef: MutableRefObject<number>;
  isDraggingRef: MutableRefObject<boolean>;
  wasDraggedRef: MutableRefObject<boolean>;
  isMobile: boolean;
  reducedMotion: boolean;
  onActiveFrontIndexChange: (idx: number) => void;
  onHoverBook: (book: IndexBook | null) => void;
  onSelectBook: (book: IndexBook) => void;
  onArrivedAtCenter: (book: IndexBook) => void;
  onReturnedToArchive: (book: IndexBook) => void;
}

function SceneWarmup() {
  const { gl, scene, camera, invalidate } = useThree();
  const warmedRef = useRef(false);

  useEffect(() => {
    if (warmedRef.current) return;
    warmedRef.current = true;
    // Compile all 3D shaders and upload book textures while the chamber is pre-mounted behind Hero
    const id = requestAnimationFrame(() => {
      gl.compile(scene, camera);
      gl.render(scene, camera);
      invalidate();
    });
    return () => cancelAnimationFrame(id);
  }, [gl, scene, camera, invalidate]);

  return null;
}

function ChamberSceneContent({
  active,
  books,
  initialIndex,
  selectedBook,
  hoveredBookId,
  archiveState,
  orbitCommand,
  dragDeltaRef,
  isDraggingRef,
  wasDraggedRef,
  isMobile,
  reducedMotion,
  onActiveFrontIndexChange,
  onHoverBook,
  onSelectBook,
  onArrivedAtCenter,
  onReturnedToArchive,
}: ChamberSceneContentProps) {
  const entranceRef = useRef<number>(1);
  const hasSelectionRef = useRef<boolean>(Boolean(selectedBook));
  const ringOrbitRef = useRef<number>(
    (initialIndex / Math.max(1, books.length)) * Math.PI * 2,
  );
  const targetAngleRef = useRef<number | null>(null);
  const lastCmdVersionRef = useRef<number>(-1);
  const lastFrontIndexRef = useRef<number>(initialIndex);
  const pointerParallaxRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const selectedBookWorldPosRef = useRef<THREE.Vector3>(
    new THREE.Vector3(0, 0, 1.7),
  );

  const sharedTextures = useMemo(() => {
    const pageEdgeMap = createPageEdgeTexture();
    const openPageMap = createOpenPageTexture();
    const sparkMap = createSharedSparkTexture();
    return { pageEdgeMap, openPageMap, sparkMap };
  }, []);

  useEffect(() => {
    return () => {
      sharedTextures.pageEdgeMap.dispose();
      sharedTextures.openPageMap.dispose();
      sharedTextures.sparkMap.dispose();
    };
  }, [sharedTextures]);

  const prevActiveRef = useRef<boolean>(active);

  useEffect(() => {
    hasSelectionRef.current = archiveState !== "ARCHIVE_IDLE";
  }, [archiveState]);

  useEffect(() => {
    // Snap cleanly to ready formation whenever THE INDEX becomes active without transition delay
    if (active && !prevActiveRef.current) {
      entranceRef.current = 1;
      ringOrbitRef.current =
        (initialIndex / Math.max(1, books.length)) * Math.PI * 2;
      targetAngleRef.current = null;
      lastFrontIndexRef.current = initialIndex;
    }
    prevActiveRef.current = active;
  }, [active, initialIndex, books.length]);

  useEffect(() => {
    if (!orbitCommand || orbitCommand.version === lastCmdVersionRef.current) {
      return;
    }
    lastCmdVersionRef.current = orbitCommand.version;
    const twoPi = Math.PI * 2;
    if (orbitCommand.type === "delta") {
      const base = targetAngleRef.current ?? ringOrbitRef.current;
      targetAngleRef.current =
        base + (orbitCommand.steps * twoPi) / Math.max(1, books.length);
    } else {
      const desired = (orbitCommand.index / Math.max(1, books.length)) * twoPi;
      let diff = ((desired - ringOrbitRef.current) % twoPi + twoPi) % twoPi;
      if (diff > Math.PI) diff -= twoPi;
      targetAngleRef.current = ringOrbitRef.current + diff;
    }
  }, [orbitCommand, books.length]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerParallaxRef.current.x = nx;
      pointerParallaxRef.current.y = ny;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const cam = state.camera;

    // 1. Snappy entrance progression
    if (reducedMotion) {
      entranceRef.current = 1;
    } else {
      entranceRef.current = THREE.MathUtils.damp(
        entranceRef.current,
        1,
        4.6,
        dt,
      );
    }

    // 2. Smooth ring orbit + drag/step interpolation
    if (isDraggingRef.current) {
      targetAngleRef.current = null;
      ringOrbitRef.current += dragDeltaRef.current;
      dragDeltaRef.current = 0;
    } else if (targetAngleRef.current !== null) {
      const diff = targetAngleRef.current - ringOrbitRef.current;
      if (Math.abs(diff) < 0.004) {
        ringOrbitRef.current = targetAngleRef.current;
        targetAngleRef.current = null;
      } else {
        ringOrbitRef.current += diff * Math.min(1, dt * 6.5);
      }
    } else if (!hasSelectionRef.current && !reducedMotion) {
      // Continuous slow forward orbit left-to-right (01 -> 02 -> 03 ... -> 12)
      ringOrbitRef.current += dt * 0.11;
    }

    // 3. Report which book is closest to front center (only when not mid-step toward a target)
    if (!hasSelectionRef.current && targetAngleRef.current === null) {
      const N = books.length;
      let bestIdx = 0;
      let bestCos = -2;
      for (let i = 0; i < N; i++) {
        const a = -(i / N) * Math.PI * 2 + ringOrbitRef.current;
        const c = Math.cos(a);
        if (c > bestCos) {
          bestCos = c;
          bestIdx = i;
        }
      }
      if (bestIdx !== lastFrontIndexRef.current) {
        lastFrontIndexRef.current = bestIdx;
        onActiveFrontIndexChange(bestIdx);
      }
    }

    // 4. Cinematic camera entrance dolly + selection focus + subtle parallax
    const ent = entranceRef.current;
    const baseZ = isMobile ? 7.6 : 6.7;
    const focusedZ = isMobile ? 6.5 : 5.75;
    const dollyZ = (1 - ent) * 1.8;
    const targetCamZ =
      (hasSelectionRef.current ? focusedZ : baseZ) + dollyZ;

    const parallaxAmp = hasSelectionRef.current ? 0.14 : 0.32;
    const targetCamX = pointerParallaxRef.current.x * parallaxAmp;
    const targetCamY =
      (hasSelectionRef.current ? 0.14 : 0.28) -
      pointerParallaxRef.current.y * (parallaxAmp * 0.6);

    cam.position.x = THREE.MathUtils.damp(
      cam.position.x,
      targetCamX,
      3.8,
      dt,
    );
    cam.position.y = THREE.MathUtils.damp(
      cam.position.y,
      targetCamY,
      3.8,
      dt,
    );
    cam.position.z = THREE.MathUtils.damp(
      cam.position.z,
      targetCamZ,
      3.6,
      dt,
    );
    cam.lookAt(0, hasSelectionRef.current ? 0.06 : 0.02, 0);
  });

  return (
    <>
      <SceneWarmup />
      <ambientLight intensity={0.42} color="#E8B45C" />
      <directionalLight position={[4, 6, 5]} intensity={1.9} color="#FFE7C2" />
      <directionalLight
        position={[-5, 2, 4]}
        intensity={1.15}
        color="#D58A38"
      />
      <directionalLight
        position={[0, -3, 3]}
        intensity={0.45}
        color="#B7F536"
      />

      <ArchiveEnvironment
        entranceRef={entranceRef}
        hasSelectionRef={hasSelectionRef}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      <ChronalEngine3D
        active={active}
        archiveState={archiveState}
        selectedBookWorldPosRef={selectedBookWorldPosRef}
        entranceRef={entranceRef}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />

      {books.map((book, idx) => (
        <FloatingBook3D
          key={book.id}
          book={book}
          index={idx}
          totalCount={books.length}
          ringOrbitRef={ringOrbitRef}
          entranceRef={entranceRef}
          archiveState={archiveState}
          isSelected={selectedBook?.id === book.id}
          isHovered={hoveredBookId === book.id}
          anyHovered={Boolean(hoveredBookId)}
          isMobile={isMobile}
          reducedMotion={reducedMotion}
          wasDraggedRef={wasDraggedRef}
          selectedBookWorldPosRef={selectedBookWorldPosRef}
          pageEdgeMap={sharedTextures.pageEdgeMap}
          openPageMap={sharedTextures.openPageMap}
          sparkMap={sharedTextures.sparkMap}
          onHoverChange={onHoverBook}
          onSelect={onSelectBook}
          onArrivedAtCenter={onArrivedAtCenter}
          onReturnedToArchive={onReturnedToArchive}
        />
      ))}
    </>
  );
}

interface ChamberCanvas3DProps {
  active: boolean;
  books: IndexBook[];
  initialIndex: number;
  selectedBook: IndexBook | null;
  hoveredBookId: string | null;
  archiveState: ArchiveInteractionState;
  orbitCommand: OrbitCommand | null;
  isMobile: boolean;
  reducedMotion: boolean;
  onActiveFrontIndexChange: (idx: number) => void;
  onHoverBook: (book: IndexBook | null) => void;
  onSelectBook: (book: IndexBook) => void;
  onArrivedAtCenter: (book: IndexBook) => void;
  onReturnedToArchive: (book: IndexBook) => void;
  onSwipeNavigate: (direction: -1 | 1) => void;
  onFallback: () => void;
}

export function ChamberCanvas3D({
  active,
  books,
  initialIndex,
  selectedBook,
  hoveredBookId,
  archiveState,
  orbitCommand,
  isMobile,
  reducedMotion,
  onActiveFrontIndexChange,
  onHoverBook,
  onSelectBook,
  onArrivedAtCenter,
  onReturnedToArchive,
  onSwipeNavigate,
  onFallback,
}: ChamberCanvas3DProps) {
  const dragDeltaRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const wasDraggedRef = useRef<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pointerStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    lastX: number;
    moved: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    moved: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    wasDraggedRef.current = false;
    isDraggingRef.current = false;
    pointerStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      moved: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStateRef.current.active) return;
    const dx = e.clientX - pointerStateRef.current.lastX;
    pointerStateRef.current.lastX = e.clientX;
    const dist = Math.hypot(
      e.clientX - pointerStateRef.current.startX,
      e.clientY - pointerStateRef.current.startY,
    );
    pointerStateRef.current.moved = Math.max(pointerStateRef.current.moved, dist);

    // Only treat as a drag once pointer moves beyond tap tolerance (8px)
    if (pointerStateRef.current.moved > 8) {
      wasDraggedRef.current = true;
      if (archiveState === "ARCHIVE_IDLE") {
        isDraggingRef.current = true;
        if (wrapperRef.current) wrapperRef.current.style.cursor = "grabbing";
        dragDeltaRef.current += dx * (isMobile ? 0.0085 : 0.0058);
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStateRef.current.active) return;
    const totalDx = e.clientX - pointerStateRef.current.startX;
    pointerStateRef.current.active = false;
    isDraggingRef.current = false;
    if (wrapperRef.current) wrapperRef.current.style.cursor = "";

    if (pointerStateRef.current.moved > 8) {
      wasDraggedRef.current = true;
      window.setTimeout(() => {
        wasDraggedRef.current = false;
      }, 60);
    }

    // Swipe navigation when a book activity is revealed
    if (archiveState === "ACTIVITY_REVEALED" && Math.abs(totalDx) > 54) {
      onSwipeNavigate(totalDx < 0 ? 1 : -1);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (archiveState !== "ARCHIVE_IDLE") return;
    const dominant =
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominant) < 4) return;
    dragDeltaRef.current += dominant * 0.0022;
  };

  return (
    <ChamberErrorBoundary onError={onFallback}>
      <div
        ref={wrapperRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onWheel={handleWheel}
        className={`absolute inset-0 z-10 touch-pan-y select-none ${
          archiveState !== "ARCHIVE_IDLE" ? "cursor-default" : "cursor-grab"
        }`}
      >
        <Canvas
          frameloop={active ? "always" : "never"}
          dpr={isMobile ? [1, 1.35] : [1, 1.5]}
          camera={{ position: [0, 0.25, isMobile ? 7.6 : 6.7], fov: 44 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (ev) => {
              ev.preventDefault();
              onFallback();
            });
          }}
        >
          <ChamberSceneContent
            active={active}
            books={books}
            initialIndex={initialIndex}
            selectedBook={selectedBook}
            hoveredBookId={hoveredBookId}
            archiveState={archiveState}
            orbitCommand={orbitCommand}
            dragDeltaRef={dragDeltaRef}
            isDraggingRef={isDraggingRef}
            wasDraggedRef={wasDraggedRef}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            onActiveFrontIndexChange={onActiveFrontIndexChange}
            onHoverBook={onHoverBook}
            onSelectBook={onSelectBook}
            onArrivedAtCenter={onArrivedAtCenter}
            onReturnedToArchive={onReturnedToArchive}
          />
        </Canvas>
      </div>
    </ChamberErrorBoundary>
  );
}
