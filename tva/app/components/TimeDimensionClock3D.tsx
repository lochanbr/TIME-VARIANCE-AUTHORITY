"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

interface ErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ClockErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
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

interface ClockSceneProps {
  onHoverChange: (hovered: boolean) => void;
  isMobile: boolean;
}

function createArcWedgeGeometry(innerR: number, outerR: number, startAngle: number, endAngle: number, depth: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.lineTo(Math.cos(endAngle) * innerR, Math.sin(endAngle) * innerR);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 36,
  });
  geom.translate(0, 0, -depth / 2);
  return geom;
}

function createGearGeometry(innerR: number, outerR: number, teeth: number, depth: number) {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.25;
    const a2 = a0 + step * 0.45;
    const a3 = a0 + step * 0.72;
    const baseR = outerR - 0.065;
    if (i === 0) {
      shape.moveTo(Math.cos(a0) * baseR, Math.sin(a0) * baseR);
    } else {
      shape.lineTo(Math.cos(a0) * baseR, Math.sin(a0) * baseR);
    }
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * baseR, Math.sin(a3) * baseR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  geom.translate(0, 0, -depth / 2);
  return geom;
}

function ClockMechanism({ onHoverChange, isMobile }: ClockSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Group>(null);
  const secondRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const gearsRef = useRef<THREE.Mesh[]>([]);
  const hourHandRef = useRef<THREE.Group>(null);
  const minuteHandRef = useRef<THREE.Group>(null);
  const secondHandRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const coronaRef = useRef<THREE.Mesh>(null);
  const limeMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const limeEdgeMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const limeLightRef = useRef<THREE.PointLight>(null);
  const orbitPointsRef = useRef<THREE.Points>(null);

  const hoveredRef = useRef(false);
  const elapsedRef = useRef(0);
  const hoverStrengthRef = useRef(0);

  // Build precision geometries & materials once
  const assets = useMemo(() => {
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: "#151719",
      metalness: 0.86,
      roughness: 0.3,
    });
    const bronzeMetalMat = new THREE.MeshStandardMaterial({
      color: "#2B2118",
      metalness: 0.82,
      roughness: 0.36,
    });
    const amberGlowMat = new THREE.MeshStandardMaterial({
      color: "#FFB347",
      emissive: "#FF8A35",
      emissiveIntensity: 1.45,
      metalness: 0.4,
      roughness: 0.25,
    });
    const orangeGlowMat = new THREE.MeshStandardMaterial({
      color: "#FF8A35",
      emissive: "#FF8A35",
      emissiveIntensity: 1.15,
      metalness: 0.35,
      roughness: 0.28,
    });
    const limeSegmentMat = new THREE.MeshStandardMaterial({
      color: "#B7F536",
      emissive: "#B7F536",
      emissiveIntensity: 0.1,
      metalness: 0.35,
      roughness: 0.22,
    });
    const limeEdgeMat = new THREE.MeshBasicMaterial({
      color: "#B7F536",
      transparent: true,
      opacity: 0.15,
    });

    const outerTorusGeom = new THREE.TorusGeometry(2.48, 0.075, 20, 96);
    const outerRimGeom = new THREE.TorusGeometry(2.58, 0.012, 12, 96);
    const secondRingGeom = new THREE.TorusGeometry(2.04, 0.048, 16, 84);
    const secondGlowGeom = new THREE.TorusGeometry(1.94, 0.011, 12, 84);
    const innerTorusGeom = new THREE.TorusGeometry(1.48, 0.045, 16, 72);
    const innerRimGeom = new THREE.TorusGeometry(1.36, 0.01, 12, 72);

    const tickGeom = new THREE.BoxGeometry(0.028, 0.14, 0.06);
    const majorTickGeom = new THREE.BoxGeometry(0.045, 0.24, 0.085);
    const gearTeethGeom = new THREE.BoxGeometry(0.055, 0.085, 0.06);

    const planetGearGeom = createGearGeometry(0.09, 0.24, 12, 0.05);
    const fragmentArcGeom1 = createArcWedgeGeometry(2.64, 2.74, 0.2, 1.05, 0.035);
    const fragmentArcGeom2 = createArcWedgeGeometry(2.66, 2.75, 2.8, 3.6, 0.035);

    // Extra 60-minute (25th Hour) wedge at top-right (between 12 and 1 o'clock)
    const extra60Geom = createArcWedgeGeometry(2.12, 2.4, Math.PI * 0.29, Math.PI * 0.45, 0.095);
    const extra60HitGeom = createArcWedgeGeometry(1.95, 2.65, Math.PI * 0.25, Math.PI * 0.49, 0.24);
    const extra60HitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

    const coreGeom = new THREE.SphereGeometry(0.24, 28, 28);
    const coronaGeom = new THREE.SphereGeometry(0.38, 24, 24);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: "#FF8A35",
      transparent: true,
      opacity: 0.24,
    });

    // Orbiting energy particles
    const count = isMobile ? 90 : 170;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cAmber = new THREE.Color("#FFB347");
    const cOrange = new THREE.Color("#FF8A35");
    const cLime = new THREE.Color("#B7F536");

    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution so useMemo remains pure
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);

      const a = (i / count) * Math.PI * 2 + r1 * 0.3;
      const r = 1.35 + r2 * 1.65;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = Math.sin(a) * r;
      positions[i * 3 + 2] = (r3 - 0.5) * 0.65;
      const c = i % 10 === 0 ? cLime : i % 2 === 0 ? cAmber : cOrange;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return {
      darkMetalMat,
      bronzeMetalMat,
      amberGlowMat,
      orangeGlowMat,
      limeSegmentMat,
      limeEdgeMat,
      outerTorusGeom,
      outerRimGeom,
      secondRingGeom,
      secondGlowGeom,
      innerTorusGeom,
      innerRimGeom,
      tickGeom,
      majorTickGeom,
      gearTeethGeom,
      planetGearGeom,
      fragmentArcGeom1,
      fragmentArcGeom2,
      extra60Geom,
      extra60HitGeom,
      extra60HitMat,
      coreGeom,
      coronaGeom,
      coronaMat,
      particleGeom,
      particleMat,
    };
  }, [isMobile]);

  useEffect(() => {
    limeMatRef.current = assets.limeSegmentMat;
    limeEdgeMatRef.current = assets.limeEdgeMat;

    return () => {
      for (const item of Object.values(assets)) {
        if (item instanceof THREE.BufferGeometry || item instanceof THREE.Material) {
          item.dispose();
        }
      }
      limeMatRef.current = null;
      limeEdgeMatRef.current = null;
    };
  }, [assets]);

  const outerTicks = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const angle = (i / 24) * Math.PI * 2;
        const isMajor = i % 2 === 0;
        const r = isMajor ? 2.26 : 2.31;
        return {
          key: i,
          isMajor,
          x: Math.cos(angle) * r,
          y: Math.sin(angle) * r,
          rotZ: angle - Math.PI / 2,
        };
      }),
    []
  );

  const gearTeeth = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const angle = (i / 36) * Math.PI * 2;
        const r = 2.09;
        return {
          key: i,
          x: Math.cos(angle) * r,
          y: Math.sin(angle) * r,
          rotZ: angle - Math.PI / 2,
        };
      }),
    []
  );

  const planetaryPositions = useMemo(
    () => [
      { x: Math.cos(0.4) * 1.15, y: Math.sin(0.4) * 1.15, dir: 1 },
      { x: Math.cos(2.5) * 1.15, y: Math.sin(2.5) * 1.15, dir: -1 },
      { x: Math.cos(4.6) * 1.15, y: Math.sin(4.6) * 1.15, dir: 1 },
    ],
    []
  );

  // Continuous 60 FPS loop (never depends on React re-renders)
  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    // 1. Concentric rings rotating at distinct speeds & directions
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += dt * 0.065;
    }
    if (secondRingRef.current) {
      secondRingRef.current.rotation.z -= dt * 0.125;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z += dt * 0.195;
    }

    // 2. Planetary mechanical sub-gears
    gearsRef.current.forEach((gear, idx) => {
      if (!gear) return;
      const dir = idx % 2 === 0 ? -1 : 1;
      gear.rotation.z += dt * 0.65 * dir;
    });

    // 3. Continuous clock hands
    if (hourHandRef.current) {
      hourHandRef.current.rotation.z -= dt * 0.024;
    }
    if (minuteHandRef.current) {
      minuteHandRef.current.rotation.z -= dt * 0.16;
    }
    if (secondHandRef.current) {
      secondHandRef.current.rotation.z -= dt * 0.62;
    }

    // 4. Gently pulsing luminous core
    if (coreRef.current) {
      const s = 1 + Math.sin(t * 2.1) * 0.06;
      coreRef.current.scale.setScalar(s);
    }
    if (coronaRef.current) {
      const s = 1 + Math.sin(t * 2.1 + 0.6) * 0.14;
      coronaRef.current.scale.setScalar(s);
    }

    // 5. Gradual illumination of 60-minute segment + smooth hover glow (NO speed change!)
    const introIllum = Math.min(1, t / 1.8);
    const hoverTarget = hoveredRef.current ? 1 : 0;
    hoverStrengthRef.current = THREE.MathUtils.damp(hoverStrengthRef.current, hoverTarget, 8, dt);

    const pulse = 0.88 + 0.12 * Math.sin(t * 2.4);
    const baseEmissive = 1.25 * introIllum * pulse;
    const hoverBoost = hoverStrengthRef.current * 1.85;

    if (limeMatRef.current) {
      limeMatRef.current.emissiveIntensity = baseEmissive + hoverBoost;
    }
    if (limeEdgeMatRef.current) {
      limeEdgeMatRef.current.opacity = Math.min(1, 0.45 * introIllum + hoverStrengthRef.current * 0.55);
    }
    if (limeLightRef.current) {
      limeLightRef.current.intensity = 1.2 * introIllum + hoverStrengthRef.current * 2.4;
    }

    // 6. Orbiting energy particles
    if (orbitPointsRef.current) {
      orbitPointsRef.current.rotation.z += dt * 0.095;
    }

    // 7. Subtle 3D breathing tilt
    if (rootRef.current) {
      rootRef.current.rotation.x = 0.14 + Math.sin(t * 0.45) * 0.03;
      rootRef.current.rotation.y = -0.22 + Math.cos(t * 0.35) * 0.04;
    }
  });

  return (
    <group ref={rootRef} rotation={[0.14, -0.22, 0]} scale={isMobile ? 0.88 : 1}>
      {/* Outermost Ring (Clockwise) */}
      <group ref={outerRingRef} position={[0, 0, -0.14]}>
        <mesh geometry={assets.outerTorusGeom} material={assets.darkMetalMat} />
        <mesh geometry={assets.outerRimGeom} material={assets.orangeGlowMat} />
        <mesh geometry={assets.fragmentArcGeom1} material={assets.amberGlowMat} position={[0, 0, 0.08]} />
        <mesh geometry={assets.fragmentArcGeom2} material={assets.orangeGlowMat} position={[0, 0, -0.06]} />
        {outerTicks.map((tk) => (
          <mesh
            key={tk.key}
            geometry={tk.isMajor ? assets.majorTickGeom : assets.tickGeom}
            material={tk.isMajor ? assets.amberGlowMat : assets.bronzeMetalMat}
            position={[tk.x, tk.y, 0.03]}
            rotation={[0, 0, tk.rotZ]}
          />
        ))}
      </group>

      {/* Second Ring (Counterclockwise) */}
      <group ref={secondRingRef} position={[0, 0, 0.02]}>
        <mesh geometry={assets.secondRingGeom} material={assets.bronzeMetalMat} />
        <mesh geometry={assets.secondGlowGeom} material={assets.amberGlowMat} />
        {gearTeeth.map((gt) => (
          <mesh
            key={gt.key}
            geometry={assets.gearTeethGeom}
            material={assets.darkMetalMat}
            position={[gt.x, gt.y, 0]}
            rotation={[0, 0, gt.rotZ]}
          />
        ))}
      </group>

      {/* Special Highlighted 60-Minute Extra Segment (25th Hour) */}
      <group position={[0, 0, 0.18]}>
        <mesh geometry={assets.extra60Geom} material={assets.limeSegmentMat} />
        <mesh geometry={assets.extra60Geom} material={assets.limeEdgeMat} scale={[1.015, 1.015, 1.1]} />
        <pointLight ref={limeLightRef} position={[1.1, 1.9, 0.6]} color="#B7F536" intensity={1.2} distance={3.5} />
        {/* Interactive hit target */}
        <mesh
          geometry={assets.extra60HitGeom}
          material={assets.extra60HitMat}
          onPointerOver={(e) => {
            e.stopPropagation();
            hoveredRef.current = true;
            document.body.style.cursor = "pointer";
            onHoverChange(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            hoveredRef.current = false;
            document.body.style.cursor = "";
            onHoverChange(false);
          }}
        />
      </group>

      {/* Innermost Mechanical Ring & Planetary Gears */}
      <group ref={innerRingRef} position={[0, 0, 0.1]}>
        <mesh geometry={assets.innerTorusGeom} material={assets.darkMetalMat} />
        <mesh geometry={assets.innerRimGeom} material={assets.orangeGlowMat} />
        {planetaryPositions.map((pos, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              if (el) gearsRef.current[idx] = el;
            }}
            geometry={assets.planetGearGeom}
            material={assets.bronzeMetalMat}
            position={[pos.x, pos.y, -0.04]}
          />
        ))}
      </group>

      {/* Continuous 3D Clock Hands */}
      <group position={[0, 0, 0.24]}>
        <group ref={hourHandRef} rotation={[0, 0, 0.55]}>
          <mesh position={[0, 0.45, 0]} material={assets.darkMetalMat}>
            <boxGeometry args={[0.09, 0.96, 0.04]} />
          </mesh>
          <mesh position={[0, 0.86, 0.022]} material={assets.amberGlowMat}>
            <boxGeometry args={[0.03, 0.22, 0.015]} />
          </mesh>
        </group>

        <group ref={minuteHandRef} rotation={[0, 0, -0.8]}>
          <mesh position={[0, 0.72, 0.03]} material={assets.darkMetalMat}>
            <boxGeometry args={[0.06, 1.5, 0.035]} />
          </mesh>
          <mesh position={[0, 1.38, 0.05]} material={assets.orangeGlowMat}>
            <boxGeometry args={[0.022, 0.28, 0.015]} />
          </mesh>
        </group>

        <group ref={secondHandRef} rotation={[0, 0, 1.8]}>
          <mesh position={[0, 0.82, 0.06]} material={assets.limeSegmentMat}>
            <boxGeometry args={[0.018, 1.86, 0.014]} />
          </mesh>
        </group>
      </group>

      {/* Luminous Pulsing Central Core */}
      <group position={[0, 0, 0.24]}>
        <mesh ref={coreRef} geometry={assets.coreGeom} material={assets.amberGlowMat} />
        <mesh ref={coronaRef} geometry={assets.coronaGeom} material={assets.coronaMat} />
        <pointLight position={[0, 0, 0.4]} color="#FFB347" intensity={2.2} distance={5} />
      </group>

      {/* Orbiting Golden & Lime Particles */}
      <points ref={orbitPointsRef} geometry={assets.particleGeom} material={assets.particleMat} />
    </group>
  );
}

interface TimeDimensionClock3DProps {
  paused?: boolean;
  onHoverChange: (hovered: boolean) => void;
  onFallback: () => void;
}

export function TimeDimensionClock3D({
  paused = false,
  onHoverChange,
  onFallback,
}: TimeDimensionClock3DProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 768);
    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <ClockErrorBoundary onError={onFallback}>
      <Canvas
        frameloop={paused ? "never" : "always"}
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 0, 6.8], fov: 44 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
        }}
        onCreated={({ gl }) => {
          const handleLost = (e: Event) => {
            e.preventDefault();
            onFallback();
          };
          gl.domElement.addEventListener("webglcontextlost", handleLost);
        }}
      >
        <ambientLight intensity={0.45} color="#FFB347" />
        <directionalLight position={[4, 5, 5]} intensity={2.4} color="#FFE0B2" />
        <directionalLight position={[-4, -3, 3]} intensity={1.3} color="#FF8A35" />
        <ClockMechanism onHoverChange={onHoverChange} isMobile={isMobile} />
      </Canvas>
    </ClockErrorBoundary>
  );
}
