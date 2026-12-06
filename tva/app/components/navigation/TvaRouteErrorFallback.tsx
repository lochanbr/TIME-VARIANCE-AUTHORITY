"use client";

import Link from "next/link";
import { markSoftReturnToHomepage } from "../../utils/appBootState";

interface TvaRouteErrorFallbackProps {
  title?: string;
  message: string;
  detail?: string;
  onRetry?: () => void;
  homeHref?: string;
}

export function TvaRouteErrorFallback({
  title = "TEMPORAL INTERFACE INTERRUPTION",
  message,
  detail,
  onRetry,
  homeHref = "/?stage=homepage",
}: TvaRouteErrorFallbackProps) {
  return (
    <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#050403] px-6 py-12 text-[#F2E6CF]">
      <div className="relative w-full max-w-lg rounded-lg border border-[#C48A3E]/50 bg-[#0E0C09]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[#B7F536]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#B7F536]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#B7F536]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[#B7F536]"
        />

        <p className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#FFB52E] uppercase">
          TVA // TIMELINE DIAGNOSTICS
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-[0.02em] text-[#F2E6CF] uppercase sm:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#F2E6CF]/85">
          {message}
        </p>

        {detail && (
          <pre className="mt-3 max-h-28 overflow-auto rounded border border-[#8A5A2B]/40 bg-[#050403] p-2.5 font-mono text-[11px] text-[#F5C45E]/80 whitespace-pre-wrap">
            {detail}
          </pre>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md bg-[#B7F536] px-5 py-2.5 font-mono text-xs font-bold tracking-[0.14em] text-[#131F00] uppercase transition-colors hover:bg-[#C6FA58] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
            >
              RETRY
            </button>
          )}
          <Link
            href={homeHref === "/?stage=homepage" ? "/" : homeHref}
            onClick={() => markSoftReturnToHomepage()}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#C48A3E]/55 bg-[#16120D] px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.14em] text-[#F5C45E] uppercase transition-colors hover:border-[#B7F536] hover:text-[#B7F536] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B7F536]"
          >
            RETURN TO TVA →
          </Link>
        </div>
      </div>
    </main>
  );
}
