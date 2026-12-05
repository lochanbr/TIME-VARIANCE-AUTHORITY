"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { INDEX_BOOKS, type IndexBook } from "../data/indexBooks";
import {
  createConfirmedInvoiceRecord,
  markInvoiceProtocolCompleted,
  setActiveInvoiceRecord,
  type TemporalInvoiceRecord,
} from "../data/temporalInvoice";
import { tvaAudio } from "../utils/tvaAudioEngine";
import { prewarmBookTextures } from "./chamber/bookCoverTextures";
import { AuthorizationProtocol } from "./invoice/AuthorizationProtocol";
import { CustomerIdentification } from "./invoice/CustomerIdentification";
import { TemporalInvoice } from "./invoice/TemporalInvoice";
import { useSafeNavigation } from "./navigation/useSafeNavigation";
import { savePersistedTemporalSession } from "./TemporalSession";
import { TheIndexSection } from "./TheIndexSection";

export function TheIndexExperience() {
  const searchParams = useSearchParams();
  const { navigate, prefetch, isTransitioning } = useSafeNavigation();

  const bookQuery = searchParams.get("book");

  const [initialBookId, setInitialBookId] = useState<string | null>(bookQuery);
  const [autoSelectInitialBook, setAutoSelectInitialBook] = useState<boolean>(
    Boolean(bookQuery),
  );
  const [reducedMotion, setReducedMotion] = useState(false);
  const [entered, setEntered] = useState(false);

  const [pendingBookingBook, setPendingBookingBook] =
    useState<IndexBook | null>(null);
  const [transitionRecord, setTransitionRecord] =
    useState<TemporalInvoiceRecord | null>(null);
  const [activeInvoiceRecord, setActiveInvoiceState] =
    useState<TemporalInvoiceRecord | null>(null);

  useEffect(() => {
    prefetch("/?stage=homepage");
    prefetch("/temporal-session");

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);

    let storedBook: string | null = null;
    try {
      window.sessionStorage.setItem("tva_intro_done", "1");
      storedBook = window.sessionStorage.getItem("tva:select-book");
      if (storedBook) {
        window.sessionStorage.removeItem("tva:select-book");
      }
    } catch {
      // Ignore storage access restrictions
    }

    const effectiveBook = bookQuery ?? storedBook;
    Promise.resolve().then(() => {
      syncMotion();
      if (effectiveBook && INDEX_BOOKS.some((b) => b.id === effectiveBook)) {
        setInitialBookId(effectiveBook);
        setAutoSelectInitialBook(true);
      }
      setEntered(true);
    });

    mq.addEventListener("change", syncMotion);
    const stopPrewarm = prewarmBookTextures(INDEX_BOOKS);

    return () => {
      mq.removeEventListener("change", syncMotion);
      stopPrewarm();
    };
  }, [bookQuery, prefetch]);

  const handleCloseIndex = useCallback(() => {
    navigate("/?stage=homepage", {
      beforeNavigate: () => {
        try {
          window.sessionStorage.setItem("tva_intro_done", "1");
        } catch {
          // Ignore storage error
        }
      },
    });
  }, [navigate]);

  const handleChooseBookFromIndex = useCallback((book: IndexBook) => {
    setInitialBookId(book.id);
    setAutoSelectInitialBook(false);
    setPendingBookingBook(book);
  }, []);

  const handleRegisterVisitorRecord = useCallback(
    (fullName: string): TemporalInvoiceRecord => {
      if (!pendingBookingBook) {
        throw new Error("No selected archive service for registration.");
      }
      tvaAudio.unlock();
      return createConfirmedInvoiceRecord(pendingBookingBook, fullName);
    },
    [pendingBookingBook],
  );

  const handleRegistrationComplete = useCallback(
    (record: TemporalInvoiceRecord) => {
      setPendingBookingBook(null);
      setTransitionRecord(record);
    },
    [],
  );

  const handleBackFromIdentification = useCallback(() => {
    setPendingBookingBook(null);
  }, []);

  const handleTransitionComplete = useCallback(() => {
    if (!transitionRecord) return;
    const finalized =
      markInvoiceProtocolCompleted(transitionRecord.invoiceNumber) ?? {
        ...transitionRecord,
        protocolCompleted: true,
      };
    setActiveInvoiceState(finalized);
    setTransitionRecord(null);
  }, [transitionRecord]);

  const handleAbortProtocol = useCallback(() => {
    setTransitionRecord(null);
  }, []);

  const handleReturnFromInvoice = useCallback(() => {
    setActiveInvoiceRecord(null);
    setActiveInvoiceState(null);
    navigate("/?stage=homepage");
  }, [navigate]);

  const handleStartSessionFromInvoice = useCallback(() => {
    if (!activeInvoiceRecord) return;
    const matchedBook = INDEX_BOOKS.find(
      (b) => b.id === activeInvoiceRecord.bookId,
    );
    if (!matchedBook) return;

    savePersistedTemporalSession({
      bookId: matchedBook.id,
      phase: "running",
      startedAtMs: Date.now(),
      accumulatedElapsedMs: 0,
      completedStages: [],
      endedAtMs: null,
    });
    setActiveInvoiceRecord(null);
    setActiveInvoiceState(null);
    navigate(`/temporal-session?book=${encodeURIComponent(matchedBook.id)}`);
  }, [activeInvoiceRecord, navigate]);

  const showingOverlay =
    Boolean(pendingBookingBook) ||
    Boolean(transitionRecord) ||
    Boolean(activeInvoiceRecord);

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#090A08] text-[#F2E6CF]">
      <TheIndexSection
        active={!showingOverlay}
        onClose={handleCloseIndex}
        onChooseBook={handleChooseBookFromIndex}
        initialBookId={initialBookId}
        autoSelectInitialBook={autoSelectInitialBook}
      />

      {pendingBookingBook && (
        <div className="print:hidden">
          <CustomerIdentification
            book={pendingBookingBook}
            reducedMotion={reducedMotion}
            onRegisterRecord={handleRegisterVisitorRecord}
            onRegistrationComplete={handleRegistrationComplete}
            onBack={handleBackFromIdentification}
          />
        </div>
      )}

      {transitionRecord && (
        <div className="print:hidden">
          <AuthorizationProtocol
            record={transitionRecord}
            reducedMotion={reducedMotion}
            initialScene={2}
            onComplete={handleTransitionComplete}
            onAbortToIdentification={handleAbortProtocol}
          />
        </div>
      )}

      {activeInvoiceRecord && (
        <TemporalInvoice
          record={activeInvoiceRecord}
          reducedMotion={reducedMotion}
          onReturnToTva={handleReturnFromInvoice}
          onStartTemporalSession={handleStartSessionFromInvoice}
        />
      )}

      {/* Smooth non-blocking entrance/exit veil */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 bg-[#090A08] transition-opacity duration-350 ease-out ${
          !entered || isTransitioning ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
