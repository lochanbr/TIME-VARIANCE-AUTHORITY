"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { INDEX_BOOKS, type IndexBook } from "../data/indexBooks";
import type { PersistedTemporalSession } from "../data/temporalPlans";
import { TvaRouteErrorFallback } from "./navigation/TvaRouteErrorFallback";
import { useSafeNavigation } from "./navigation/useSafeNavigation";
import {
  clearPersistedTemporalSession,
  loadPersistedTemporalSession,
  TemporalSession,
} from "./TemporalSession";

export function TemporalSessionExperience() {
  const searchParams = useSearchParams();
  const { navigate, prefetch, isTransitioning } = useSafeNavigation();
  const bookParam = searchParams.get("book");

  const [resolved, setResolved] = useState<{
    checked: boolean;
    book: IndexBook | null;
    session: PersistedTemporalSession | null;
  }>({
    checked: false,
    book: null,
    session: null,
  });

  useEffect(() => {
    prefetch("/the-index");
    prefetch("/?stage=homepage");

    try {
      window.sessionStorage.setItem("tva_intro_done", "1");
    } catch {
      // Ignore storage access errors
    }

    const persisted = loadPersistedTemporalSession();
    const matchedPersistedBook = persisted
      ? INDEX_BOOKS.find((b) => b.id === persisted.bookId) ?? null
      : null;
    const matchedQueryBook = bookParam
      ? INDEX_BOOKS.find((b) => b.id === bookParam) ?? null
      : null;

    const chosenBook = matchedQueryBook ?? matchedPersistedBook;
    const chosenSession =
      persisted && chosenBook && persisted.bookId === chosenBook.id
        ? persisted
        : null;

    Promise.resolve().then(() => {
      setResolved({
        checked: true,
        book: chosenBook,
        session: chosenSession,
      });
    });
  }, [bookParam, prefetch]);

  const handleExploreAnother = useCallback(
    (bookId: string) => {
      clearPersistedTemporalSession();
      navigate(`/the-index?book=${encodeURIComponent(bookId)}`);
    },
    [navigate],
  );

  const handleReturnHome = useCallback(() => {
    clearPersistedTemporalSession();
    navigate("/?stage=homepage");
  }, [navigate]);

  if (!resolved.checked) {
    return (
      <main className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#050403] px-6 text-center text-[#F2E6CF]">
        <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#FFB52E] uppercase">
          TVA // TEMPORAL SESSION
        </p>
        <p className="mt-3 font-mono text-xs tracking-[0.16em] text-[#F5C45E]/85 uppercase">
          RESTORING ACTIVE TIMELINE...
        </p>
      </main>
    );
  }

  if (!resolved.book) {
    return (
      <TvaRouteErrorFallback
        title="NO ACTIVE TEMPORAL SESSION"
        message="No running or scheduled 60-minute Temporal Session was found for this timeline. Select an archive in THE INDEX to initiate a session."
        homeHref="/?stage=homepage"
      />
    );
  }

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#050403]">
      <TemporalSession
        book={resolved.book}
        initialSession={resolved.session}
        onExploreAnother={handleExploreAnother}
        onReturnHome={handleReturnHome}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 bg-[#050403] transition-opacity duration-350 ease-out ${
          isTransitioning ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
