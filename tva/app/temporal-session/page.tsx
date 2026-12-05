import type { Metadata } from "next";
import { Suspense } from "react";
import { TemporalSessionExperience } from "../components/TemporalSessionExperience";

export const metadata: Metadata = {
  title: "TVA // TEMPORAL SESSION — THE 25TH HOUR",
  description:
    "Your 60-minute curated Temporal Session inside THE 25TH HOUR.",
};

export default function TemporalSessionPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#050403] px-6 text-center text-[#F2E6CF]">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#FFB52E] uppercase">
            TVA // TEMPORAL SESSION
          </p>
          <p className="mt-3 font-mono text-xs tracking-[0.16em] text-[#F5C45E]/85 uppercase">
            INITIALIZING CHRONOMETER...
          </p>
        </main>
      }
    >
      <TemporalSessionExperience />
    </Suspense>
  );
}
