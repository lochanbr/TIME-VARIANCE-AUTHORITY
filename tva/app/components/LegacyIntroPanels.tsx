"use client";

/**
 * @deprecated Legacy three-panel intro copy & CTA retired from the active render path
 * in favor of THE TEMPORAL ORIENTATION (Chronometer Hall) per Phase 0/3 specification.
 * Kept in the repository unreferenced per preservation rules.
 */
export function LegacyIntroPanels({
  panel1Visible,
  panel2Visible,
  panel3Visible,
  finalStageVisible,
  isDesktop,
  onProceed,
}: {
  panel1Visible: boolean;
  panel2Visible: boolean;
  panel3Visible: boolean;
  finalStageVisible: boolean;
  isDesktop: boolean;
  onProceed: () => void;
}) {
  return (
    <>
      {!finalStageVisible && (panel1Visible || panel2Visible || panel3Visible) && (
        <div
          className={
            isDesktop
              ? "fixed top-6 left-8 right-8 bottom-[258px] z-20 flex items-center justify-center"
              : "relative z-20 w-full px-5 pt-8 pb-16"
          }
        >
          <div
            className={
              isDesktop
                ? "w-full max-w-[1400px] grid grid-cols-3 gap-7 xl:gap-10 items-start"
                : "w-full max-w-2xl mx-auto flex flex-col gap-10"
            }
          >
            <div className="min-h-[1px]">
              {panel1Visible && (
                <article className="relative border-l border-white/20 pl-5 xl:pl-6 pr-4 py-3 rounded-r-2xl bg-[#050608]/52 backdrop-blur-[2px]">
                  <h2 className="font-display font-bold tracking-tight leading-[1.03] mb-4">
                    <span className="block text-2xl sm:text-3xl xl:text-[34px] text-white">
                      WHERE DID YOUR
                    </span>
                    <span className="block text-3xl sm:text-4xl xl:text-[42px] text-[#B7F536]">
                      DAY GO?
                    </span>
                  </h2>
                  <p className="font-body text-sm xl:text-[15.5px] text-white/90 leading-[1.75]">
                    Between work, studies, and everyday responsibilities, our 24 hours disappear faster than we realize.
                  </p>
                </article>
              )}
            </div>

            <div className="min-h-[1px]">
              {panel2Visible && (
                <article className="relative border-l border-white/20 pl-5 xl:pl-6 pr-4 py-3 rounded-r-2xl bg-[#050608]/52 backdrop-blur-[2px]">
                  <h2 className="font-display font-bold tracking-tight leading-[1.03] mb-4">
                    <span className="block text-2xl sm:text-3xl xl:text-[31px] text-white">
                      IMAGINE WHAT
                    </span>
                    <span className="block text-3xl sm:text-4xl xl:text-[42px] text-[#B7F536]">
                      60 MINUTES
                    </span>
                    <span className="block text-2xl sm:text-3xl xl:text-[31px] text-white">
                      COULD CHANGE.
                    </span>
                  </h2>
                  <p className="font-body text-sm xl:text-[15.5px] text-white/90 leading-[1.75]">
                    One extra hour can open doors to new possibilities.
                  </p>
                </article>
              )}
            </div>

            <div className="min-h-[1px]">
              {panel3Visible && (
                <article className="relative border-l-2 border-[#B7F536] pl-5 xl:pl-6 pr-4 py-3 rounded-r-2xl backdrop-blur-[2px]">
                  <h2 className="font-display font-bold tracking-tight leading-[1.04] mb-4">
                    <span className="block text-2xl sm:text-3xl xl:text-[34px] text-white">
                      YOUR MISSING HOUR
                    </span>
                    <span className="block text-2xl sm:text-3xl xl:text-[34px] text-white">
                      HAS FINALLY ARRIVED.
                    </span>
                  </h2>
                  <p className="font-body text-sm xl:text-[16px] text-white/95 leading-[1.75]">
                    Finished your 24 hours and still have more dreams to chase?
                  </p>
                </article>
              )}
            </div>
          </div>
        </div>
      )}

      {finalStageVisible && (
        <div
          className={
            isDesktop
              ? "fixed inset-x-8 top-10 bottom-[260px] z-20 flex flex-col items-center justify-center text-center px-6"
              : "relative z-20 flex flex-col items-center justify-center text-center px-6 pt-10 pb-16"
          }
        >
          <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-[1.08] max-w-4xl mb-10">
            <span className="block text-white">SO... ARE YOU READY</span>
            <span className="block text-white">TO MEET YOUR</span>
            <span className="block text-[#B7F536]">25TH HOUR?</span>
          </h1>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onProceed();
            }}
            className="inline-flex items-center justify-center gap-3 px-8 sm:px-10 py-4 rounded-full bg-[#090C06] border border-[#B7F536] text-white font-label text-sm sm:text-base font-semibold tracking-wider uppercase"
          >
            <span>PROCEED TO THE 25TH HOUR →</span>
          </button>
        </div>
      )}
    </>
  );
}
