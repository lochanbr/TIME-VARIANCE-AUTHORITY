"use client";

import dynamic from "next/dynamic";

const DynamicUnwrittenTimeline = dynamic(() => import("./UnwrittenTimeline"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[100dvh] w-full items-center justify-center bg-[#050403] font-mono text-xs tracking-[0.18em] text-[#F5C45E] uppercase">
      TVA // INITIALIZING TEMPORAL LOOM...
    </div>
  ),
});

export function UnwrittenTimelineClientShell() {
  return <DynamicUnwrittenTimeline />;
}
