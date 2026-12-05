"use client";

import { useEffect, useRef } from "react";

interface FinalTimelineVisualizationProps {
  elapsedMs: number;
  durationMs: number;
  spentFormatted: string;
  isCompleted: boolean;
  completedStages: string[];
  animateFill: boolean;
  reducedMotion: boolean;
  glowColor: string;
}

const MILESTONE_NODES = [
  { stageNumber: "01", pct: 25, label: "15M" },
  { stageNumber: "02", pct: 50, label: "30M" },
  { stageNumber: "03", pct: 75, label: "45M" },
  { stageNumber: "04", pct: 100, label: "60M" },
];

export function FinalTimelineVisualization({
  elapsedMs,
  durationMs,
  spentFormatted,
  isCompleted,
  completedStages,
  animateFill,
  reducedMotion,
  glowColor,
}: FinalTimelineVisualizationProps) {
  const ratio = isCompleted
    ? 1
    : Math.max(0, Math.min(1, elapsedMs / durationMs));
  const investedPct = Number((ratio * 100).toFixed(2));
  const displayedPct = animateFill ? investedPct : 0;
  const roundedPct = Math.round(ratio * 100);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Flowing golden light particles travelling strictly inside the illuminated track
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const activeSpanRatio = animateFill ? Math.max(0.015, ratio) : 0;
    const count = isCompleted ? 34 : 20;
    const particles = Array.from({ length: count }, (_, i) => ({
      offsetRatio: i / count,
      speed: (isCompleted ? 0.0038 : 0.0024) + (i % 4) * 0.00045,
      size: 1.2 + (i % 3) * 0.75,
      yOffset: ((i % 5) - 2) * 3.2,
      alpha: 0.45 + (i % 3) * 0.18,
    }));

    let rafId = 0;

    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const maxX = w * activeSpanRatio;
      const centerY = h / 2;

      if (maxX > 2) {
        for (const p of particles) {
          if (!reducedMotion) {
            p.offsetRatio = (p.offsetRatio + p.speed) % 1;
          }
          const px = p.offsetRatio * maxX;
          const py = centerY + p.yOffset;
          const fadeNearEdge =
            p.offsetRatio > 0.88 ? (1 - p.offsetRatio) / 0.12 : 1;
          const a = Number((p.alpha * Math.max(0.2, fadeNearEdge)).toFixed(3));

          ctx.fillStyle = `rgba(255, 222, 148, ${a})`;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion && animateFill) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [animateFill, isCompleted, ratio, reducedMotion]);

  return (
    <div
      className="relative w-full select-none"
      aria-label={`Final Timeline: ${spentFormatted} invested (${roundedPct}% of 60 minutes)`}
    >
      {/* Volumetric Center Golden Light Source */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl transition-opacity duration-1000"
        style={{
          background: `radial-gradient(ellipse at center, ${glowColor} 0%, rgba(213,138,56,0.08) 58%, transparent 100%)`,
          opacity: animateFill ? (isCompleted ? 1 : 0.78) : 0.15,
        }}
      />

      {/* Mechanical TVA Bronze Endcap Brackets & Track */}
      <div className="relative rounded-md border border-[#D58A38]/30 bg-[#0D0905]/72 px-4 py-6 backdrop-blur-md sm:px-7 sm:py-7">
        {/* Top Calibration Scale Labels */}
        <div className="mb-3 flex items-center justify-between font-mono text-[9px] tracking-[0.18em] text-[#9E8562] uppercase sm:text-[10px]">
          <span>00:00 // ORIGIN</span>
          <span className="text-[#E8B45C]">
            {isCompleted
              ? "FULL HORIZON ILLUMINATED // 60:00"
              : `${spentFormatted} INVESTED // ${roundedPct}%`}
          </span>
          <span>60:00 // HORIZON</span>
        </div>

        {/* Main Horizontal Golden Timeline Axis */}
        <div className="relative h-14 w-full sm:h-16">
          {/* End Terminal Vertical Anchors */}
          <div className="absolute left-0 top-1/2 h-6 w-[2px] -translate-y-1/2 bg-[#E8B45C]/75" />
          <div className="absolute right-0 top-1/2 h-6 w-[2px] -translate-y-1/2 bg-[#9E8562]/45" />

          {/* Fine Background Timeline Ruler Ticks (12 five-minute ticks) */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-[1px]">
            {Array.from({ length: 25 }).map((_, idx) => {
              const tickPct = (idx / 24) * 100;
              const lit = animateFill && tickPct <= investedPct + 0.05;
              const isMajor = idx % 6 === 0;
              return (
                <span
                  key={idx}
                  className="block w-[1px] transition-colors duration-700"
                  style={{
                    height: isMajor ? "14px" : "7px",
                    backgroundColor: lit
                      ? "rgba(255,214,132,0.75)"
                      : "rgba(180,140,86,0.22)",
                  }}
                />
              );
            })}
          </div>

          {/* Dim Uninvested Full Track */}
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[#3A2B18]/75" />

          {/* Illuminated Active Invested Portion */}
          <div
            className="absolute left-0 top-1/2 h-[4px] -translate-y-1/2 rounded-full transition-[width] ease-out"
            style={{
              width: `${displayedPct}%`,
              transitionDuration: reducedMotion ? "0ms" : "1500ms",
              background: isCompleted
                ? "linear-gradient(90deg, #D58A38 0%, #FFE08E 45%, #B7F536 100%)"
                : "linear-gradient(90deg, #D58A38 0%, #F7C768 75%, #FFE7AB 100%)",
              boxShadow: isCompleted
                ? "0 0 18px rgba(255, 214, 120, 0.8), 0 0 28px rgba(183, 245, 54, 0.35)"
                : "0 0 16px rgba(246, 194, 94, 0.65)",
            }}
          />

          {/* Completion Energy Wave Pulse across Full Track */}
          {isCompleted && animateFill && !reducedMotion && (
            <div
              className="pointer-events-none absolute inset-x-0 top-1/2 h-[6px] -translate-y-1/2 rounded-full opacity-55"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,244,200,0.85) 50%, transparent 100%)",
                animation: "tvaSlotScan 3.2s ease-in-out infinite",
              }}
            />
          )}

          {/* Flowing Golden Timeline Particle Stream */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          />

          {/* Milestone Nodes (ONLY highlighted if genuinely recorded in completedStages) */}
          {MILESTONE_NODES.map((node) => {
            const milestoneCompleted = completedStages.includes(
              node.stageNumber,
            );
            const timeReached = animateFill && investedPct >= node.pct;
            return (
              <div
                key={node.stageNumber}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${node.pct}%` }}
                title={
                  milestoneCompleted
                    ? `Milestone ${node.stageNumber} Completed`
                    : `${node.label} Marker`
                }
              >
                <span
                  className="block h-3 w-3 rotate-45 border transition-all duration-700"
                  style={{
                    borderColor: milestoneCompleted
                      ? "#B7F536"
                      : timeReached
                        ? "#F2C46D"
                        : "rgba(180,140,86,0.38)",
                    backgroundColor: milestoneCompleted
                      ? "#B7F536"
                      : timeReached
                        ? "#5E3F19"
                        : "#18120B",
                    boxShadow: milestoneCompleted
                      ? "0 0 12px rgba(183,245,54,0.85)"
                      : "none",
                  }}
                />
                <span
                  className="mt-5 font-mono text-[8px] tracking-[0.12em] uppercase"
                  style={{
                    color: milestoneCompleted
                      ? "#B7F536"
                      : timeReached
                        ? "#D8B98A"
                        : "#756145",
                  }}
                >
                  {node.label}
                </span>
              </div>
            );
          })}

          {/* Glowing Endpoint Temporal Marker */}
          {animateFill && (
            <div
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] ease-out"
              style={{
                left: `${Math.max(1, displayedPct)}%`,
                transitionDuration: reducedMotion ? "0ms" : "1500ms",
              }}
            >
              {!reducedMotion && (
                <span
                  className="pointer-events-none absolute inset-[-7px] rounded-full border border-[#FFE19C]/75"
                  style={{
                    animation: "tvaPulseOut 2.4s ease-out infinite",
                  }}
                />
              )}
              <span
                className="relative block h-4 w-4 rounded-full border-2 border-[#161008]"
                style={{
                  backgroundColor: isCompleted ? "#B7F536" : "#FFE29A",
                  boxShadow: isCompleted
                    ? "0 0 18px rgba(183,245,54,0.9)"
                    : "0 0 18px rgba(255,226,154,0.9)",
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
