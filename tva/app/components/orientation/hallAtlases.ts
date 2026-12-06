import * as THREE from "three";

/**
 * 4x2 Path2D canvas atlas for the 6 recurring BayGlyphKind icons:
 * 0: SLEEP, 1: MEAL, 2: COMMUTE, 3: WORK, 4: CHORES, 5: STUDY
 */
export function createBayGlyphAtlas(): THREE.CanvasTexture {
  const tileW = 256;
  const tileH = 256;
  const canvas = document.createElement("canvas");
  canvas.width = tileW * 4;
  canvas.height = tileH * 2;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#080604";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawTile = (idx: number, drawer: (c: CanvasRenderingContext2D) => void) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      ctx.save();
      ctx.translate(col * tileW, row * tileH);

      // Subtle grid lines
      ctx.strokeStyle = "rgba(245, 196, 94, 0.18)";
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, tileW - 36, tileH - 36);

      ctx.strokeStyle = "#F5C45E";
      ctx.fillStyle = "#F5C45E";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      drawer(ctx);
      ctx.restore();
    };

    // 0: SLEEP (crescent + Z / pillow)
    drawTile(0, (c) => {
      const moon = new Path2D("M 150 72 A 52 52 0 1 0 190 166 A 40 40 0 1 1 150 72 Z");
      c.fill(moon);
      const star = new Path2D("M 168 88 L 174 102 L 188 108 L 174 114 L 168 128 L 162 114 L 148 108 L 162 102 Z");
      c.fill(star);
    });

    // 1: MEAL (plate + dome cloche / fork-knife)
    drawTile(1, (c) => {
      const dome = new Path2D("M 64 156 A 64 64 0 0 1 192 156 Z");
      c.stroke(dome);
      const knob = new Path2D("M 122 88 A 6 6 0 1 0 134 88 A 6 6 0 1 0 122 88");
      c.fill(knob);
      const base = new Path2D("M 52 172 L 204 172");
      c.stroke(base);
    });

    // 2: COMMUTE (streamlined transit cab + rails)
    drawTile(2, (c) => {
      const body = new Path2D("M 74 72 H 182 Q 196 72 196 86 V 150 H 60 V 86 Q 60 72 74 72 Z");
      c.stroke(body);
      const win = new Path2D("M 76 88 H 180 V 122 H 76 Z");
      c.stroke(win);
      const rails = new Path2D("M 82 154 L 62 190 M 174 154 L 194 190");
      c.stroke(rails);
    });

    // 3: WORK (chronometer briefcase + terminal frame)
    drawTile(3, (c) => {
      const casePath = new Path2D("M 58 96 H 198 V 182 H 58 Z M 98 96 V 74 H 158 V 96");
      c.stroke(casePath);
      const bar = new Path2D("M 58 134 H 198");
      c.stroke(bar);
    });

    // 4: CHORES (checklist / utility emblem)
    drawTile(4, (c) => {
      const box = new Path2D("M 70 64 H 186 V 192 H 70 Z");
      c.stroke(box);
      const lines = new Path2D("M 92 100 H 164 M 92 132 H 164 M 92 164 H 142");
      c.stroke(lines);
    });

    // 5: STUDY (open book / desk lamp arc)
    drawTile(5, (c) => {
      const book = new Path2D("M 56 84 Q 96 74 128 96 Q 160 74 200 84 V 176 Q 160 164 128 184 Q 96 164 56 176 Z M 128 96 V 184");
      c.stroke(book);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** 10-digit (0..9) backlit split-flap atlas laid out 5x2 */
export function createSplitFlapDigitAtlas(): THREE.CanvasTexture {
  const tileW = 192;
  const tileH = 256;
  const canvas = document.createElement("canvas");
  canvas.width = tileW * 5;
  canvas.height = tileH * 2;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 184px "Spline Sans Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let d = 0; d < 10; d += 1) {
      const col = d % 5;
      const row = Math.floor(d / 5);
      const cx = col * tileW + tileW / 2;
      const cy = row * tileH + tileH / 2 + 6;
      ctx.fillText(String(d), cx, cy);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** 01..24 outer rim numerals packed in a 6x4 atlas for 1 instanced draw call */
export function createAllHourNumeralsAtlas(): THREE.CanvasTexture {
  const tileW = 128;
  const tileH = 64;
  const canvas = document.createElement("canvas");
  canvas.width = tileW * 6;
  canvas.height = tileH * 4;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '600 34px "Spline Sans Mono", monospace';
    ctx.fillStyle = "#F5C45E";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let h = 1; h <= 24; h += 1) {
      const idx = h - 1;
      const col = idx % 6;
      const row = Math.floor(idx / 6);
      ctx.fillText(
        String(h).padStart(2, "0"),
        col * tileW + tileW / 2,
        row * tileH + tileH / 2 + 1,
      );
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export type HologramScreenState = "REQUEST" | "FULL" | "OVERRIDE" | "READY25";

export function drawHologramCanvas(
  canvas: HTMLCanvasElement,
  state: HologramScreenState,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle =
    state === "FULL"
      ? "rgba(42, 14, 6, 0.92)"
      : state === "READY25"
        ? "rgba(18, 28, 8, 0.90)"
        : "rgba(14, 10, 6, 0.92)";
  ctx.fillRect(0, 0, w, h);

  const accent =
    state === "FULL"
      ? "#FF7A1A"
      : state === "READY25"
        ? "#B7F536"
        : "#FFB52E";

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.font = '600 26px "Spline Sans Mono", monospace';
  ctx.fillStyle = accent;
  ctx.textAlign = "left";
  ctx.fillText("TVA // CHRONO-ALLOCATOR", 38, 62);

  ctx.fillStyle = "#F2E6CF";
  ctx.font = '700 44px "Spline Sans Mono", monospace';
  if (state === "REQUEST") {
    ctx.fillText("ALLOCATION REQUEST", 38, 146);
    ctx.fillStyle = "#FFB52E";
    ctx.font = '600 34px "Spline Sans Mono", monospace';
    ctx.fillText("FORM 25-H // CAPACITY 24/24", 38, 210);
  } else if (state === "FULL") {
    ctx.fillStyle = "#FF7A1A";
    ctx.font = '700 66px "Spline Sans Mono", monospace';
    ctx.fillText("24/24 FULL", 38, 168);
    ctx.fillStyle = "#F2E6CF";
    ctx.font = '600 28px "Spline Sans Mono", monospace';
    ctx.fillText("DEFERRED // INTAKE REJECTED", 38, 232);
  } else if (state === "OVERRIDE") {
    ctx.fillStyle = "#FFB52E";
    ctx.fillText("OVERRIDE AUTHORISED", 38, 146);
    ctx.fillStyle = "#F2E6CF";
    ctx.font = '600 34px "Spline Sans Mono", monospace';
    ctx.fillText("MISS MINUTES // +60:00", 38, 210);
  } else {
    ctx.fillStyle = "#B7F536";
    ctx.font = '700 62px "Spline Sans Mono", monospace';
    ctx.fillText("CAPACITY 25/25", 38, 168);
    ctx.fillStyle = "#F2E6CF";
    ctx.font = '600 28px "Spline Sans Mono", monospace';
    ctx.fillText("TWELVE BRANCHES OPEN", 38, 232);
  }

  // Telemetry waveform bar
  ctx.fillStyle = accent;
  for (let i = 0; i < 16; i += 1) {
    const bh = 16 + ((i * 23) % 44);
    ctx.fillRect(38 + i * 42, h - 42 - bh, 24, bh);
  }
}

export function drawUndoneCounterCanvas(
  canvas: HTMLCanvasElement,
  count: number,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(18, 11, 6, 0.90)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#FF7A1A";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.font = '700 44px "Spline Sans Mono", monospace';
  ctx.fillStyle = "#FF7A1A";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `UNDONE // ${String(count).padStart(4, "0")}`,
    canvas.width / 2,
    canvas.height / 2 + 2,
  );
}

/** Shared FORM 25-H paper card texture */
export function createDeferredCardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#EDE0C4";
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = "#8A5A2B";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 304);

    ctx.fillStyle = "#3B2812";
    ctx.font = '700 22px "Spline Sans Mono", monospace';
    ctx.fillText("FORM 25-H", 24, 46);
    ctx.fillRect(24, 62, 208, 4);

    ctx.fillStyle = "#6B4E2D";
    ctx.font = '500 16px "Spline Sans Mono", monospace';
    ctx.fillText("TEMPORAL REQUEST", 24, 96);
    ctx.fillRect(24, 120, 180, 10);
    ctx.fillRect(24, 144, 152, 10);
    ctx.fillRect(24, 168, 196, 10);

    // Ember DEFERRED stamp box
    ctx.save();
    ctx.translate(128, 242);
    ctx.rotate(-0.16);
    ctx.strokeStyle = "#FF7A1A";
    ctx.lineWidth = 5;
    ctx.strokeRect(-86, -24, 172, 48);
    ctx.fillStyle = "#FF7A1A";
    ctx.font = '700 26px "Spline Sans Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DEFERRED", 0, 2);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFloorGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      6,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, "rgba(255, 196, 86, 0.45)");
    grad.addColorStop(0.45, "rgba(196, 138, 62, 0.18)");
    grad.addColorStop(1, "rgba(5, 4, 3, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGoldBayPlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#2E1C07";
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = "#F5C45E";
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = "#B7F536";
    ctx.font = '700 54px "Spline Sans Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+60:00", 128, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
