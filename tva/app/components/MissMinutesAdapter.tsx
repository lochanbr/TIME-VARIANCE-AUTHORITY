"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { MISS_MINUTES_GLB_PATH, type MissMinutesProps } from "../types/character3d";
import { MissMinutesCharacter } from "./MissMinutesCharacter";

const LazyMissMinutes3D = dynamic(
  () => import("./MissMinutes3D").then((m) => m.MissMinutes3D),
  { ssr: false }
);

function supportsWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * Selects the full rigged 3D GLB Miss Minutes renderer when WebGL is supported and
 * `/models/miss-minutes.glb` is available; otherwise falls back cleanly to the
 * existing 2D MissMinutesCharacter without breaking any scene or animation timing.
 */
export function MissMinutesAdapter(props: MissMinutesProps) {
  const [use3D, setUse3D] = useState(false);

  useEffect(() => {
    let active = true;
    if (!supportsWebGL()) return;

    fetch(MISS_MINUTES_GLB_PATH, { method: "HEAD" })
      .then((res) => {
        if (!active) return;
        const contentType = res.headers.get("content-type") ?? "";
        if (res.ok && !contentType.includes("text/html")) {
          setUse3D(true);
        }
      })
      .catch(() => {
        // Keep 2D fallback
      });

    return () => {
      active = false;
    };
  }, []);

  if (use3D) {
    return <LazyMissMinutes3D {...props} onFallback={() => setUse3D(false)} />;
  }

  return <MissMinutesCharacter {...props} />;
}
