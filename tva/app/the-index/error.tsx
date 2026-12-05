"use client";

import { useEffect } from "react";
import { TvaRouteErrorFallback } from "../components/navigation/TvaRouteErrorFallback";

export default function TheIndexError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[TVA The Index ErrorBoundary]", error);
  }, [error]);

  return (
    <TvaRouteErrorFallback
      title="THE INDEX // ARCHIVE FAULT"
      message="THE INDEX chamber could not be initialized cleanly. Retry opening the archive or return safely to TVA."
      detail={error?.message}
      onRetry={reset}
    />
  );
}
