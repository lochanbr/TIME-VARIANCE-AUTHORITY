"use client";

import { memo, useEffect, useRef, useState } from "react";

interface TvaOfficeEnvironmentProps {
  /** Whether the office environment has started revealing (ONLY after Miss Minutes lands & gets up). */
  revealed: boolean;
  /** Whether text panels are currently displayed (adds subtle top-mid contrast scrim). */
  hasActiveText: boolean;
  /** Whether final scene is active (adds subtle depth-of-field rack focus). */
  isFinalScene: boolean;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export const TvaOfficeEnvironment = memo(function TvaOfficeEnvironment({
  revealed,
  hasActiveText,
  isFinalScene,
}: TvaOfficeEnvironmentProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const checkEnv = () => {
      setIsMobile(window.innerWidth < 768);
      setReducedMotion(
        Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      );
    };
    checkEnv();
    window.addEventListener("resize", checkEnv);
    return () => window.removeEventListener("resize", checkEnv);
  }, []);

  // Ensure continuous muted playback once ready; pause cleanly if reduced-motion is active.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;

    video.muted = true;
    video.defaultMuted = true;

    if (reducedMotion) {
      video.pause();
      return;
    }

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Autoplay policy fallback handled gracefully without visible UI error
      });
    }
  }, [revealed, reducedMotion, videoFailed]);

  // Subtle floating dust motes on desktop/tablet only (skipped on mobile & reduced motion)
  useEffect(() => {
    if (!revealed || isMobile || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const motes: DustMote[] = Array.from({ length: 22 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * 0.78,
      r: 0.7 + Math.random() * 1.1,
      vx: (Math.random() - 0.35) * 0.12,
      vy: -0.04 - Math.random() * 0.1,
      alpha: 0.08 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
    }));

    const tick = (ts: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const m of motes) {
        m.x += m.vx + Math.sin(ts * 0.0006 + m.phase) * 0.04;
        m.y += m.vy;
        if (m.y < -8) m.y = canvas.height * 0.8;
        if (m.x < -8) m.x = canvas.width + 8;
        if (m.x > canvas.width + 8) m.x = -8;

        const shimmer = 0.6 + 0.4 * Math.sin(ts * 0.0015 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 214, 140, ${(m.alpha * shimmer).toFixed(3)})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [revealed, isMobile, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#000000]"
    >
      {/* LAYER 1: Seamless-looping 1080p TVA Office Video (fades in ONLY after Miss Minutes lands & gets up) */}
      <div
        className={`absolute inset-0 transition-all duration-[2200ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          revealed ? "opacity-100 brightness-100" : "opacity-0 brightness-[0.15]"
        }`}
      >
        <div
          className={`relative w-full h-full transition-[filter,transform] duration-1000 ${
            isFinalScene ? "blur-[2px] scale-[1.03]" : "blur-0 scale-100"
          }`}
        >
          {/* Fallback dark amber gradient if the video fails to load */}
          {videoFailed && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 45%, rgba(62, 34, 12, 0.72) 0%, rgba(16, 10, 6, 0.92) 55%, #000000 100%)",
              }}
            />
          )}

          {/* Continuous seamless-looping 1080p H.264 TVA office video */}
          {!videoFailed && (
            <video
              ref={videoRef}
              autoPlay={!reducedMotion}
              loop
              muted
              playsInline
              disablePictureInPicture
              preload="auto"
              onLoadedData={() => setVideoReady(true)}
              onCanPlay={() => setVideoReady(true)}
              onError={() => setVideoFailed(true)}
              className={`absolute inset-0 w-full h-full object-cover object-center md:object-[50%_58%] select-none transition-opacity duration-500 ${
                videoReady ? "opacity-100" : "opacity-0"
              }`}
            >
              <source src="/videos/tva-office.mp4" type="video/mp4" />
            </video>
          )}
        </div>
      </div>

      {/* Warm initial illumination bloom during black -> office reveal */}
      <div
        className={`absolute inset-0 transition-opacity duration-[1800ms] ${
          revealed ? "opacity-20" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(242, 168, 72, 0.14) 0%, rgba(120, 62, 18, 0.06) 45%, rgba(0,0,0,0) 75%)",
        }}
      />

      {/* Subtle golden dust motes on desktop/tablet */}
      {!isMobile && !reducedMotion && (
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full transition-opacity duration-[1800ms] ${
            revealed ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Subtle 35mm cinema vignette */}
      <div
        className={`absolute inset-0 transition-opacity duration-[1600ms] ${
          revealed ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(ellipse at 50% 58%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.48) 84%, rgba(0,0,0,0.78) 100%)",
        }}
      />

      {/* Readability scrim in upper-middle zone ONLY when information or final text is shown */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${
          revealed && hasActiveText ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background: isFinalScene
            ? "linear-gradient(180deg, rgba(4,4,6,0.72) 0%, rgba(4,4,6,0.64) 55%, rgba(4,4,6,0.22) 80%, rgba(0,0,0,0.06) 100%)"
            : "linear-gradient(180deg, rgba(4,4,6,0.8) 0%, rgba(4,4,6,0.7) 52%, rgba(4,4,6,0.16) 76%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Ultra-subtle 35mm cinema grain */}
      <div
        className={`absolute inset-0 mix-blend-overlay transition-opacity duration-1000 ${
          revealed ? "opacity-[0.025]" : "opacity-0"
        }`}
        style={{
          backgroundImage:
            "repeating-radial-gradient(circle at 17% 32%, rgba(255,255,255,0.4) 0px, rgba(0,0,0,0.4) 1px, transparent 2px)",
          backgroundSize: "3px 3px",
        }}
      />
    </div>
  );
});
