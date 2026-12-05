"use client";

import { useCallback, useEffect, useState } from "react";
import { HomepageHero } from "./components/HomepageHero";
import { InitialLoader } from "./components/InitialLoader";
import { loadPersistedTemporalSession } from "./components/TemporalSession";
import { TvaIntroduction } from "./components/TvaIntroduction";

type ExperienceStage = "loader" | "tva-intro" | "homepage";

export default function Home() {
  const [stage, setStage] = useState<ExperienceStage>("loader");

  // Restore directly into the homepage hero if a Temporal Session is active in localStorage
  useEffect(() => {
    const persisted = loadPersistedTemporalSession();
    if (!persisted) return;
    Promise.resolve().then(() => {
      setStage("homepage");
    });
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setStage("tva-intro");
  }, []);

  const handleProceedToHomepage = useCallback(() => {
    setStage("homepage");
  }, []);

  return (
    <div id="app-root" className="relative min-h-screen w-full bg-black">
      {stage === "loader" && <InitialLoader onComplete={handleLoaderComplete} />}
      {stage === "tva-intro" && (
        <TvaIntroduction onProceed={handleProceedToHomepage} />
      )}
      {stage === "homepage" && <HomepageHero />}
    </div>
  );
}
