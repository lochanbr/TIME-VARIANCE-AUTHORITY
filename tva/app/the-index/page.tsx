import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TheIndexExperience } from "../components/TheIndexExperience";

export const metadata: Metadata = {
  title: "TVA // THE INDEX — THE 25TH HOUR",
  description:
    "Explore the twelve curated temporal experiences inside THE INDEX archive.",
};

export default function TheIndexPage() {
  return (
    <Suspense
      fallback={
        <main className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#090A08] px-6 text-center text-[#F2E6CF]">
          <Link
            href="/?stage=homepage"
            className="absolute top-5 left-5 inline-flex min-h-[44px] items-center gap-2 rounded border border-[#D58A38]/55 bg-[#120E0A]/85 px-4 py-2 font-mono text-xs font-semibold tracking-[0.14em] text-[#F3EBDD] uppercase"
          >
            ← RETURN TO TIMELINE
          </Link>
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#FFB52E] uppercase">
            TVA // ARCHIVE CHAMBER
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[0.04em] uppercase">
            THE INDEX
          </h1>
          <p className="mt-3 font-mono text-xs tracking-[0.16em] text-[#F5C45E]/80 uppercase">
            SYNCHRONIZING TWELVE ARCHIVES...
          </p>
        </main>
      }
    >
      <TheIndexExperience />
    </Suspense>
  );
}
