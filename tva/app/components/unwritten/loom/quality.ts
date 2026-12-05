export type QualityTier = "high" | "medium" | "low";

export interface QualityProfile {
  tier: QualityTier;
  isMobile: boolean;
  isCompactViewport: boolean;
  saveData: boolean;
  dprCap: number;
  dustCount: number;
  enableBloom: boolean;
  enableShaftNoise: boolean;
  enableEmbers: boolean;
  allowHdTextures: boolean;
}

export function detectInitialQuality(
  viewportWidth: number,
  viewportHeight: number,
): QualityProfile {
  const isMobile = viewportWidth < 700;
  const isTablet = viewportWidth >= 700 && viewportWidth < 1100;
  const isLandscapePhone = viewportHeight <= 500 && viewportWidth > viewportHeight;
  const isCompactViewport = isMobile || isTablet || isLandscapePhone;

  let saveData = false;
  let deviceMemory = 8;
  let cores = 8;

  if (typeof navigator !== "undefined") {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    saveData = Boolean(conn?.saveData);
    deviceMemory =
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    cores = navigator.hardwareConcurrency ?? 8;
  }

  let tier: QualityTier = "high";
  if (isMobile || saveData || deviceMemory <= 4 || cores <= 4) {
    tier = "low";
  } else if (isTablet || isLandscapePhone) {
    tier = "medium";
  }

  return {
    tier,
    isMobile,
    isCompactViewport,
    saveData,
    dprCap: isMobile ? 1.5 : 1.75,
    dustCount: isMobile ? 260 : 600,
    enableBloom: tier === "high",
    enableShaftNoise: tier !== "low",
    enableEmbers: tier === "high",
    allowHdTextures: !isMobile && !saveData,
  };
}

/**
 * Tracks 2-second rolling frame times and steps down rendering features cleanly
 * if frame time exceeds 22 ms. Never steps back up within the same session.
 */
export class AdaptiveTierMonitor {
  private accumMs = 0;
  private frames = 0;
  private stepIndex = 0; // 0: full -> 1: no bloom -> 2: 50% dust -> 3: dpr 1.25 -> 4: simple shaft

  public sample(frameDeltaMs: number, profile: QualityProfile): boolean {
    if (this.stepIndex >= 4) return false;
    this.accumMs += frameDeltaMs;
    this.frames += 1;

    if (this.accumMs < 2000 || this.frames < 12) return false;

    const avgMs = this.accumMs / this.frames;
    this.accumMs = 0;
    this.frames = 0;

    if (avgMs <= 22) return false;

    this.stepIndex += 1;
    if (this.stepIndex === 1) {
      profile.enableBloom = false;
      return true;
    }
    if (this.stepIndex === 2) {
      profile.dustCount = Math.floor(profile.dustCount * 0.5);
      return true;
    }
    if (this.stepIndex === 3) {
      profile.dprCap = Math.min(profile.dprCap, 1.25);
      return true;
    }
    if (this.stepIndex === 4) {
      profile.enableShaftNoise = false;
      profile.tier = "low";
      return true;
    }
    return false;
  }
}
