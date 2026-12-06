"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { HomepageHero } from "./components/HomepageHero";
import { InitialLoader } from "./components/InitialLoader";
import { TvaIntroduction } from "./components/TvaIntroduction";
import {
  clearSoftReturnToHomepage,
  peekSoftReturnToHomepage,
} from "./utils/appBootState";

type ExperienceStage = "loader" | "tva-intro" | "homepage" | "redirecting";

function HomeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const openParam = searchParams.get("open");
  const bookParam = searchParams.get("book");

  // Always start at the InitialLoader on fresh open or Chrome refresh.
  // Only enter "homepage" directly when returning via an in-app route push.
  const [stage, setStage] = useState<ExperienceStage>(() =>
    peekSoftReturnToHomepage() ? "homepage" : "loader",
  );

  useEffect(() => {
    clearSoftReturnToHomepage();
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

    if (stage === "loader") {
      try {
        window.sessionStorage.removeItem("tva_intro_done");
        window.sessionStorage.removeItem("tva_return_to_homepage");
      } catch {
        // Ignore storage access restrictions
      }
    }

    // Strip any ?stage=homepage query from URL so refreshing stays cleanly on "/"
    if (window.location.search.includes("stage=homepage")) {
      window.history.replaceState(null, "", "/");
    }
  }, [bookParam, openParam, router, stage]);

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
