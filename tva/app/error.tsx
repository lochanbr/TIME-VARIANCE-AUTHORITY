"use client";

import { useEffect } from "react";
import { TvaRouteErrorFallback } from "./components/navigation/TvaRouteErrorFallback";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[TVA Root ErrorBoundary]", error);
  }, [error]);

  return (
    <TvaRouteErrorFallback
      title="THE 25TH HOUR // RECOVERY MODE"
      message="A temporal interface fault interrupted this view. No session data was discarded. Retry initializing the experience or return to TVA."
      detail={error?.message}
      onRetry={reset}
    />
  );
}
