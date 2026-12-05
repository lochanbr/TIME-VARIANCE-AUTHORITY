"use client";

import { useEffect } from "react";
import { TvaRouteErrorFallback } from "../components/navigation/TvaRouteErrorFallback";

export default function UnwrittenTimelineError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[TVA Unwritten Timeline ErrorBoundary]", error);
  }, [error]);

  return (
    <TvaRouteErrorFallback
      title="TEMPORAL LOOM INITIALIZATION FAULT"
      message="The Unwritten Timeline corridor could not be initialized on this attempt. Retry launching the scene or return safely to TVA."
      detail={error?.message}
      onRetry={reset}
    />
  );
}
