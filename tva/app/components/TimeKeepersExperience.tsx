"use client";

import { useCallback, useEffect } from "react";
import { useSafeNavigation } from "./navigation/useSafeNavigation";
import { TimeKeepersSection } from "./TimeKeepersSection";

export function TimeKeepersExperience() {
  const { navigate, prefetch, isTransitioning } = useSafeNavigation();

  useEffect(() => {
    prefetch("/?stage=homepage");
    try {
      window.sessionStorage.setItem("tva_intro_done", "1");
    } catch {
      // Ignore storage access errors
    }
  }, [prefetch]);

  const handleClose = useCallback(() => {
    navigate("/?stage=homepage");
  }, [navigate]);

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#08090B]">
      <TimeKeepersSection onClose={handleClose} />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 bg-[#08090B] transition-opacity duration-350 ease-out ${
          isTransitioning ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
