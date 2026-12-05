"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useState, type ReactNode } from "react";
import { TvaRouteErrorFallback } from "../navigation/TvaRouteErrorFallback";

class LoomClientErrorBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { error: Error | null }
> {
  constructor(props: { children: ReactNode; onRetry: () => void }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("[UnwrittenTimeline ErrorBoundary]", error);
  }

  render() {
    if (this.state.error) {
      return (
        <TvaRouteErrorFallback
          title="TEMPORAL LOOM INITIALIZATION FAULT"
          message="The Unwritten Timeline encountered an initialization error. Retry loading the temporal corridor or return safely to TVA."
          detail={this.state.error.message}
          onRetry={() => {
            this.setState({ error: null });
            this.props.onRetry();
          }}
        />
      );
    }
    return this.props.children;
  }
}

const DynamicUnwrittenTimeline = dynamic(() => import("./UnwrittenTimeline"), {
  ssr: false,
  loading: () => (
    <div className="relative flex h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#050403] px-4 py-3.5 text-[#F2E6CF] sm:px-8 sm:py-5">
      <div className="flex w-full flex-col items-center">
        <header className="flex w-full items-center justify-between gap-3">
          <Link
            href="/?stage=homepage"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#C48A3E]/50 bg-[#0E0C09]/85 px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase"
          >
            ← BACK TO TVA
          </Link>
          <div className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#C48A3E]/35 bg-[#0E0C09]/82 px-3.5 py-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#B7F536]" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F5C45E] uppercase">
              THE UNWRITTEN TIMELINE // SYNCHRONIZING
            </span>
          </div>
        </header>

        <div className="mx-auto mt-3 max-w-3xl text-center">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#FFB52E] uppercase">
            TVA // POSSIBILITY VISUALIZATION DEPARTMENT
          </p>
          <h1 className="mt-1 font-display text-[clamp(1.45rem,3.4vw,3.15rem)] leading-[1.08] font-bold tracking-[0.025em] text-[#F2E6CF] uppercase">
            THE UNWRITTEN TIMELINE
          </h1>
          <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-[#F2E6CF]/85 sm:text-sm">
            Every moment holds a possibility. Every possibility creates a
            different timeline.
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-3">
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[#C48A3E]/45 bg-[#0E0C09]/90 px-5 py-2.5">
          <span className="h-2 w-2 animate-ping rounded-full bg-[#B7F536]" />
          <span className="font-mono text-xs tracking-[0.16em] text-[#F5C45E] uppercase">
            LOADING TEMPORAL ENVIRONMENT...
          </span>
        </div>
      </div>

      <footer className="flex justify-center pb-11 sm:pb-2">
        <Link
          href="/the-index"
          className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#D9FF84]/75 bg-[#B7F536] px-7 py-3.5 font-mono text-xs font-bold tracking-[0.14em] text-[#131F00] uppercase"
        >
          <span>EXPLORE THE INDEX</span>
          <span aria-hidden="true">→</span>
        </Link>
      </footer>
    </div>
  ),
});

export function UnwrittenTimelineClientShell() {
  const [mountKey, setMountKey] = useState(0);

  return (
    <LoomClientErrorBoundary onRetry={() => setMountKey((k) => k + 1)}>
      <DynamicUnwrittenTimeline key={mountKey} />
    </LoomClientErrorBoundary>
  );
}
