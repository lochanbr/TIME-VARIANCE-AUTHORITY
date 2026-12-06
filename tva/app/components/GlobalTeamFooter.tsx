"use client";

/**
 * Persistent subtle TVA hackathon footer displayed across the entire application.
 * Hidden automatically during thermal/standard print layouts (`print:hidden`).
 */
export function GlobalTeamFooter() {
  return (
    <footer
      aria-label="Hackathon Team Information"
      className="print:hidden pointer-events-none fixed inset-x-0 bottom-0 z-50 border-t border-[#C48A3E]/20 bg-[#050403]/82 px-3 py-1 text-center backdrop-blur-sm"
    >
      <p className="font-mono text-[9px] sm:text-[10px] tracking-[0.15em] text-[#F2E6CF]/75 uppercase">
        <span>
          TEAM NAME: <span className="font-semibold text-[#F5C45E]">BRAINWARE</span>
        </span>
        <span className="mx-2 text-[#C48A3E]/60" aria-hidden="true">
          •
        </span>
        <span>
          TEAM ID: <span className="font-semibold text-[#B7F536]">TEAM-26-0050</span>
        </span>
      </p>
    </footer>
  );
}
