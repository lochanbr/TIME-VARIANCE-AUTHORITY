"use client";

import { useCallback, useEffect, useState } from "react";
import { HomepageHero } from "./components/HomepageHero";
import { InitialLoader } from "./components/InitialLoader";
import { loadPersistedTemporalSession } from "./components/TemporalSession";
import { TvaIntroduction } from "./components/TvaIntroduction";

type ExperienceStage = "loader" | "tva-intro" | "homepage";

export default function Home() {
  const [stage, setStage] = useState<ExperienceStage>("loader");
  const [initialIndexOpen, setInitialIndexOpen] = useState<boolean>(false);
  const [initialIndexBookId, setInitialIndexBookId] = useState<string | null>(
    null,
  );

  // Restore into running/paused/ending sessions OR smooth return navigation from /unwritten-timeline
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const stageParam = params.get("stage");
    const openParam = params.get("open");
    const bookParam = params.get("book");
    let skipFromNav = false;
    let storedSelectBook: string | null = null;
    try {
      skipFromNav =
        window.sessionStorage.getItem("tva_return_to_homepage") === "1";
      if (skipFromNav) {
        window.sessionStorage.removeItem("tva_return_to_homepage");
      }
      storedSelectBook = window.sessionStorage.getItem("tva:select-book");
      if (storedSelectBook) {
        window.sessionStorage.removeItem("tva:select-book");
      }
    } catch {
      // Ignore storage access restrictions
    }

    const effectiveBookParam = bookParam ?? storedSelectBook;

    const persisted = loadPersistedTemporalSession();
    const hasRestorableSession = Boolean(
      persisted &&
        (persisted.phase === "running" ||
          persisted.phase === "paused" ||
          persisted.phase === "completed" ||
          persisted.phase === "ended_early"),
    );

    if (
      !hasRestorableSession &&
      stageParam !== "homepage" &&
      openParam !== "index" &&
      !skipFromNav
    ) {
      return;
    }

    Promise.resolve().then(() => {
      setStage("homepage");
      if (openParam === "index") {
        setInitialIndexOpen(true);
        if (effectiveBookParam) {
          setInitialIndexBookId(effectiveBookParam);
        }
        // Clean URL query neatly without triggering reload
        window.history.replaceState({}, "", "/");
      } else if (stageParam === "homepage") {
        window.history.replaceState({}, "", "/");
      }
    });
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setStage("tva-intro");
  }, []);

  const handleProceedToHomepage = useCallback(() => {
    setStage("homepage");
  }, []);

  return (
    <div
      id="app-root"
      className="relative min-h-screen w-full bg-black print:min-h-0 print:h-auto print:w-[80mm] print:bg-white"
    >
      {stage === "loader" && <InitialLoader onComplete={handleLoaderComplete} />}
      {stage === "tva-intro" && (
        <TvaIntroduction onProceed={handleProceedToHomepage} />
      )}
      {stage === "homepage" && (
        <HomepageHero
          initialShowIndex={initialIndexOpen}
          initialSelectedBookId={initialIndexBookId}
        />
      )}
    </div>
  );
}
