"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { markSoftReturnToHomepage } from "../../utils/appBootState";

interface NavigateOptions {
  delayMs?: number;
  beforeNavigate?: () => void;
}

/**
 * Single-flight navigation hook preventing duplicate route pushes on rapid clicks,
 * ensuring deterministic navigation even if visual exit transitions fail, and
 * guaranteeing clean timer disposal on unmount.
 */
export function useSafeNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const lockedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const safetyUnlockRef = useRef<number | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    lockedRef.current = false;
    const t = window.setTimeout(() => setIsTransitioning(false), 0);
    return () => {
      window.clearTimeout(t);
    };
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (safetyUnlockRef.current !== null)
        window.clearTimeout(safetyUnlockRef.current);
    };
  }, []);

  const navigate = useCallback(
    (href: string, options?: NavigateOptions) => {
      if (lockedRef.current) return false;
      lockedRef.current = true;
      setIsTransitioning(true);

      const isHomeReturn =
        href === "/" || href.startsWith("/?stage=homepage");
      const targetHref = href.startsWith("/?stage=homepage") ? "/" : href;

      if (isHomeReturn) {
        markSoftReturnToHomepage();
      }

      try {
        options?.beforeNavigate?.();
      } catch (err) {
        console.error("[TVA Navigation] beforeNavigate callback failed:", err);
      }

      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const delay = reduced ? 120 : (options?.delayMs ?? 360);

      // Guaranteed route completion even if visual animation stalls
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        try {
          router.push(targetHref);
        } catch (err) {
          console.error("[TVA Navigation] router.push failed, falling back:", err);
          if (typeof window !== "undefined") {
            window.location.assign(targetHref);
          }
        }
      }, Math.max(0, delay));

      // Safety unlock in case target equals current route or navigation is cancelled
      if (safetyUnlockRef.current !== null)
        window.clearTimeout(safetyUnlockRef.current);
      safetyUnlockRef.current = window.setTimeout(() => {
        lockedRef.current = false;
        setIsTransitioning(false);
      }, 2500);

      return true;
    },
    [router],
  );

  const prefetch = useCallback(
    (href: string) => {
      try {
        router.prefetch(href);
      } catch {
        // Ignore prefetch error safely
      }
    },
    [router],
  );

  return {
    navigate,
    prefetch,
    isTransitioning,
  };
}
