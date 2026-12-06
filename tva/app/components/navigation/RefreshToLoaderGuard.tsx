"use client";

import { useEffect } from "react";

/**
 * Ensures any hard Chrome Refresh (F5 / Ctrl+R / Reload) anywhere across the app
 * cleanly resets session intro markers and returns to "/" so the loading screen
 * (InitialLoader) always runs from the beginning.
 */
export function RefreshToLoaderGuard() {
  useEffect(() => {
    try {
      const navEntries = performance.getEntriesByType?.(
        "navigation",
      ) as PerformanceNavigationTiming[] | undefined;
      const navType = navEntries?.[0]?.type;
      if (navType !== "reload") return;

      const params = new URLSearchParams(window.location.search);
      if (params.has("orient_preview") || params.has("orient_time")) return;

      window.sessionStorage.removeItem("tva_intro_done");
      window.sessionStorage.removeItem("tva_return_to_homepage");

      if (window.location.pathname !== "/" || params.has("stage")) {
        window.location.replace("/");
      }
    } catch {
      // Ignore navigation timing or storage access restrictions gracefully
    }
  }, []);

  return null;
}
