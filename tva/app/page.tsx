"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { HomepageHero } from "./components/HomepageHero";
import { InitialLoader } from "./components/InitialLoader";
import { loadPersistedTemporalSession } from "./components/TemporalSession";
import { TvaIntroduction } from "./components/TvaIntroduction";

type ExperienceStage = "loader" | "tva-intro" | "homepage" | "redirecting";

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const stageParam = searchParams.get("stage");
  const openParam = searchParams.get("open");
  const bookParam = searchParams.get("book");

  const [stage, setStage] = useState<ExperienceStage>(() =>
    stageParam === "homepage" ? "homepage" : "loader",
  );

  useEffect(() => {
    router.prefetch("/unwritten-timeline");
    router.prefetch("/the-index");
    router.prefetch("/time-keepers");

    // Legacy compatibility: redirect ?open=index cleanly to /the-index without erasing browser history
    if (openParam === "index") {
      const target = bookParam
        ? `/the-index?book=${encodeURIComponent(bookParam)}`
        : "/the-index";
      Promise.resolve().then(() => setStage("redirecting"));
      router.replace(target);
      return;
    }

    let introDone = false;
    let skipFromNav = false;
    try {
      introDone = window.sessionStorage.getItem("tva_intro_done") === "1";
      skipFromNav =
        window.sessionStorage.getItem("tva_return_to_homepage") === "1";
    } catch {
      // Ignore storage access restrictions
    }

    // If user explicitly wants homepage (via query, previous nav, or already completed intro), render Homepage cleanly
    if (stageParam === "homepage" || skipFromNav || introDone) {
      Promise.resolve().then(() => setStage("homepage"));
      return;
    }

    // Only auto-resume an active Temporal Session when launching cold into "/" (not when returning home)
    const persisted = loadPersistedTemporalSession();
    const hasRestorableSession = Boolean(
      persisted &&
        (persisted.phase === "running" ||
          persisted.phase === "paused" ||
          persisted.phase === "completed" ||
          persisted.phase === "ended_early"),
    );

    if (hasRestorableSession && persisted) {
      Promise.resolve().then(() => setStage("redirecting"));
      router.replace(
        `/temporal-session?book=${encodeURIComponent(persisted.bookId)}`,
      );
    }
  }, [bookParam, openParam, router, stageParam]);

  const handleLoaderComplete = useCallback(() => {
    setStage("tva-intro");
  }, []);

  const handleProceedToHomepage = useCallback(() => {
    try {
      window.sessionStorage.setItem("tva_intro_done", "1");
    } catch {
      // Ignore storage restrictions
    }
    setStage("homepage");
  }, []);

  return (
    <div
      id="app-root"
      className="relative min-h-screen w-full bg-black print:min-h-0 print:h-auto print:w-[80mm] print:bg-white"
    >
      {stage === "redirecting" && (
        <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#08090B] text-[#F2E6CF]">
          <p className="font-mono text-xs tracking-[0.18em] text-[#FFB52E] uppercase">
            TVA // SYNCHRONIZING DESTINATION...
          </p>
        </main>
      )}
      {stage === "loader" && <InitialLoader onComplete={handleLoaderComplete} />}
      {stage === "tva-intro" && (
        <TvaIntroduction onProceed={handleProceedToHomepage} />
      )}
      {stage === "homepage" && <HomepageHero />}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div
          id="app-root"
          className="flex min-h-screen w-full items-center justify-center bg-black text-[#F5C45E]"
        >
          <span className="font-mono text-xs tracking-[0.18em] uppercase">
            THE 25TH HOUR // INITIALIZING...
          </span>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
