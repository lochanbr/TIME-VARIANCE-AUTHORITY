"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { createSeededRandom } from "./bookCoverTextures";

interface ArchiveEnvironmentProps {
  entranceRef: MutableRefObject<number>;
  hasSelectionRef: MutableRefObject<boolean>;
  isMobile: boolean;
  reducedMotion: boolean;
}

function createSoftGlowDiscTexture(
  innerColor: string,
  midColor: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const noopRaycast = () => {};

export function ArchiveEnvironment({
  entranceRef,
  hasSelectionRef,
  isMobile,
  reducedMotion,
}: ArchiveEnvironmentProps) {
  const envRootRef = useRef<THREE.Group>(null);
  const dustPointsRef = useRef<THREE.Points>(null);
  const beamGroupRef = useRef<THREE.Group>(null);

  const columnCount = isMobile ? 6 : 10;
  const particleCount = isMobile ? 55 : 140;

  const assets = useMemo(() => {
    const rand = createSeededRandom(4207);

    // Soft radial glow texture for dust particle embers
    const sparkTex = createSoftGlowDiscTexture(
      "rgba(255, 240, 200, 1)",
      "rgba(232, 180, 92, 0.45)",
    );

    // Column transforms around distant chamber perimeter
    const columns = Array.from({ length: columnCount }, (_, i) => {
      const angle = ((i + 0.5) / columnCount) * Math.PI * 2;
      const radius = 11.2 + (i % 2) * 1.4;
      return {
        key: i,
        x: Math.sin(angle) * radius,
        z: Math.cos(angle) * radius - 1.5,
        rotY: angle,
      };
    });

    // Dust particle positions
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    const cGold = new THREE.Color("#E8B45C");
    const cAmber = new THREE.Color("#D58A38");
    const cLime = new THREE.Color("#B7F536");

    for (let i = 0; i < particleCount; i++) {
      const r = 1.8 + rand() * 9.5;
      const theta = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = -2.2 + rand() * 7.2;
      positions[i * 3 + 2] = Math.sin(theta) * r - 1.0;
      speeds[i] = 0.08 + rand() * 0.16;

      const pick = rand();
      const c = pick > 0.88 ? cLime : pick > 0.42 ? cGold : cAmber;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const dustGeom = new THREE.BufferGeometry();
    dustGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    dustGeom.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const dustMat = new THREE.PointsMaterial({
      size: isMobile ? 0.085 : 0.075,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return {
      sparkTex,
      columns,
      dustGeom,
      dustMat,
      speeds,
    };
  }, [columnCount, particleCount, isMobile]);

  useEffect(() => {
    // Decorative chamber structures must never intercept pointer raycasts meant for books
    if (envRootRef.current) {
      envRootRef.current.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          obj.raycast = noopRaycast;
        }
      });
    }
    return () => {
      assets.sparkTex.dispose();
      assets.dustGeom.dispose();
      assets.dustMat.dispose();
    };
  }, [assets]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const entrance = entranceRef.current;
    const hasSel = hasSelectionRef.current;

    if (beamGroupRef.current) {
      const targetOpacityScale = entrance * (hasSel ? 0.45 : 1);
      beamGroupRef.current.visible = targetOpacityScale > 0.02;
    }

    if (dustPointsRef.current && !reducedMotion) {
      const posAttr = assets.dustGeom.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        let y = arr[i * 3 + 1] + assets.speeds[i] * dt;
        if (y > 4.8) y = -2.2;
        arr[i * 3 + 1] = y;
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group ref={envRootRef}>
      {/* Distant chamber atmospheric fog */}
      <fog attach="fog" args={["#090A08", 8, 22]} />

      {/* =========================================================
          CHAMBER ARCHITECTURAL COLUMNS (DARK BRONZE & AMBER STRIPS)
         ========================================================= */}
      <group>
        {assets.columns.map((col) => (
          <group
            key={col.key}
            position={[col.x, 0.8, col.z]}
            rotation={[0, col.rotY, 0]}
          >
            {/* Dark bronze column monolith */}
            <mesh>
              <boxGeometry args={[0.72, 10.5, 0.72]} />
              <meshStandardMaterial
                color="#17120D"
                metalness={0.78}
                roughness={0.34}
              />
            </mesh>
            {/* Vertical warm amber architectural light inlay */}
            <mesh position={[0, 0, -0.37]}>
              <planeGeometry args={[0.07, 8.8]} />
              <meshBasicMaterial
                color="#D58A38"
                transparent
                opacity={0.35}
              />
            </mesh>
            {/* Column bronze base & crown rings */}
            <mesh position={[0, -3.1, 0]}>
              <boxGeometry args={[0.98, 0.4, 0.98]} />
              <meshStandardMaterial
                color="#261B12"
                metalness={0.82}
                roughness={0.28}
              />
            </mesh>
          </group>
        ))}

        {/* Overhead vaulted bronze halo beam */}
        <mesh position={[0, 4.4, -1.5]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[8.8, 0.13, 12, 72]} />
          <meshStandardMaterial
            color="#261B12"
            metalness={0.85}
            roughness={0.28}
          />
        </mesh>
      </group>

      {/* =========================================================
          POLISHED REFLECTIVE METALLIC FLOOR & TIMELINE INLAYS
         ========================================================= */}
      <group position={[0, -2.35, -1.0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[18, 64]} />
          <meshStandardMaterial
            color="#0C0A08"
            metalness={0.84}
            roughness={0.24}
          />
        </mesh>

        {/* Subtle luminous timeline rings embedded in the floor */}
        {[2.4, 3.8, 5.5, 7.6].map((radius, idx) => (
          <mesh
            key={radius}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.005, 0]}
          >
            <ringGeometry args={[radius - 0.015, radius + 0.015, 84]} />
            <meshBasicMaterial
              color={idx === 1 ? "#B7F536" : "#D58A38"}
              transparent
              opacity={idx === 1 ? 0.16 : 0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* Subtle volumetric light shafts above central archive */}
      <group ref={beamGroupRef} position={[0, 1.5, -1.5]}>
        <mesh rotation={[0, 0, 0.14]}>
          <coneGeometry args={[3.6, 8.5, 24, 1, true]} />
          <meshBasicMaterial
            color="#E8B45C"
            transparent
            opacity={0.032}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* =========================================================
          FLOATING GOLDEN DUST MOTES
         ========================================================= */}
      <points
        ref={dustPointsRef}
        geometry={assets.dustGeom}
        material={assets.dustMat}
      />
    </group>
  );
}
