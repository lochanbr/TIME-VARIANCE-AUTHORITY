"use client";

import * as THREE from "three";
import type { IndexBook } from "../../data/indexBooks";

/**
 * Deterministic Mulberry32 PRNG so textures & particle layouts never call Math.random during render.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCornerFiligree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + dy * 24);
  ctx.lineTo(x, y);
  ctx.lineTo(x + dx * 24, y);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + dx * 8, y + dy * 8, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawMotifIllustration(
  ctx: CanvasRenderingContext2D,
  book: IndexBook,
  cx: number,
  cy: number,
) {
  const accent = book.accentHex;
  const gold = "#E8B45C";
  const amber = "#D58A38";
  const ivory = "#F3EBDD";
  const lime = "#B7F536";

  ctx.save();

  // Radial medallion backdrop
  const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 132);
  halo.addColorStop(0, `${accent}4D`);
  halo.addColorStop(0.55, "rgba(213,138,56,0.14)");
  halo.addColorStop(1, "rgba(9,10,8,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 132, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed archival reticle
  ctx.strokeStyle = `${accent}55`;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 7]);
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = `${gold}44`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();

  switch (book.motif) {
    case "family": {
      // Radiant clock + three warm silhouettes standing in unity
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy - 16, 62, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx, cy - 56);
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx + 30, cy - 2);
      ctx.stroke();

      const figs = [
        { x: cx - 34, y: cy + 32, r: 12, bodyW: 24, color: gold },
        { x: cx + 34, y: cy + 34, r: 11, bodyW: 22, color: amber },
        { x: cx, y: cy + 48, r: 8.5, bodyW: 16, color: lime },
      ];
      for (const f of figs) {
        ctx.fillStyle = ivory;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.moveTo(f.x - f.bodyW, cy + 84);
        ctx.quadraticCurveTo(f.x, f.y + f.r + 4, f.x + f.bodyW, cy + 84);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case "dreams": {
      // Slightly ajar arched doorway spilling golden horizon light
      ctx.strokeStyle = `${gold}80`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 104, cy + 78);
      ctx.lineTo(cx + 104, cy + 78);
      ctx.stroke();

      ctx.fillStyle = "rgba(232,180,92,0.22)";
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 46, cy + 78);
      ctx.lineTo(cx - 46, cy - 38);
      ctx.arc(cx, cy - 38, 46, Math.PI, 0, false);
      ctx.lineTo(cx + 46, cy + 78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden rising sun inside doorway
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(cx + 6, cy + 22, 22, 0, Math.PI * 2);
      ctx.fill();

      // Ajar dark bronze door panel
      ctx.fillStyle = "#2A1C12";
      ctx.strokeStyle = amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 46, cy - 38);
      ctx.lineTo(cx - 14, cy - 26);
      ctx.lineTo(cx - 14, cy + 70);
      ctx.lineTo(cx - 46, cy + 78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case "pages": {
      // Open illuminated antique volume with upward rays
      ctx.fillStyle = ivory;
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 86, cy + 44);
      ctx.quadraticCurveTo(cx - 44, cy + 28, cx, cy + 50);
      ctx.quadraticCurveTo(cx + 44, cy + 28, cx + 86, cy + 44);
      ctx.lineTo(cx + 76, cy - 26);
      ctx.quadraticCurveTo(cx + 38, cy - 38, cx, cy - 16);
      ctx.quadraticCurveTo(cx - 38, cy - 38, cx - 76, cy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx, cy + 50);
      ctx.stroke();

      // Light beams ascending from pages
      const rays = [-38, -16, 0, 16, 38];
      for (const rx of rays) {
        ctx.strokeStyle = rx === 0 ? lime : gold;
        ctx.lineWidth = rx === 0 ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 18);
        ctx.lineTo(cx + rx * 1.4, cy - 88);
        ctx.stroke();
      }
      break;
    }

    case "becoming": {
      // Precision clockwork compass & geometric nodes
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 50, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = lime;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, 35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Clock hands
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 32);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 24, cy + 6);
      ctx.stroke();

      // Surrounding nodes
      const angles = [0.4, 2.1, 3.8, 5.2];
      for (const a of angles) {
        const nx = cx + Math.cos(a) * 76;
        const ny = cy + Math.sin(a) * 76;
        ctx.fillStyle = a > 3 ? lime : gold;
        ctx.beginPath();
        ctx.arc(nx, ny, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case "creative": {
      // Glowing artistic sunburst & calligraphic nib/prism
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.strokeStyle = i % 3 === 0 ? lime : gold;
        ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
        ctx.lineTo(cx + Math.cos(a) * 82, cy + Math.sin(a) * 82);
        ctx.stroke();
      }
      ctx.fillStyle = "#1B130B";
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 52);
      ctx.lineTo(cx + 28, cy + 16);
      ctx.lineTo(cx, cy + 54);
      ctx.lineTo(cx - 28, cy + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = amber;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "outside": {
      // Compass rose & mountain horizon
      ctx.strokeStyle = gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.stroke();

      // Compass cardinal diamond
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 78);
      ctx.lineTo(cx + 12, cy);
      ctx.lineTo(cx, cy + 78);
      ctx.lineTo(cx - 12, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ivory;
      ctx.beginPath();
      ctx.moveTo(cx - 78, cy);
      ctx.lineTo(cx, cy - 10);
      ctx.lineTo(cx + 78, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#090A08";
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "fitness": {
      // Kinetic pulse wave intersecting balanced concentric rings
      ctx.strokeStyle = amber;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 64, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = lime;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - 88, cy + 8);
      ctx.lineTo(cx - 42, cy + 8);
      ctx.lineTo(cx - 24, cy - 38);
      ctx.lineTo(cx - 2, cy + 44);
      ctx.lineTo(cx + 20, cy - 52);
      ctx.lineTo(cx + 42, cy + 18);
      ctx.lineTo(cx + 58, cy + 8);
      ctx.lineTo(cx + 88, cy + 8);
      ctx.stroke();

      ctx.fillStyle = ivory;
      ctx.beginPath();
      ctx.arc(cx + 20, cy - 52, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "quiet": {
      // Serene crescent moon & ripples of stillness
      ctx.strokeStyle = `${gold}66`;
      ctx.lineWidth = 1.6;
      for (const r of [38, 56, 74]) {
        ctx.beginPath();
        ctx.arc(cx, cy + 28, r, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }

      // Crescent moon
      ctx.fillStyle = ivory;
      ctx.beginPath();
      ctx.arc(cx - 6, cy - 14, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = book.spineTint;
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 22, 30, 0, Math.PI * 2);
      ctx.fill();

      // Single star
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(cx + 42, cy - 46, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "friends": {
      // Two overlapping illuminated timeline rings sharing a luminous intersection
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx - 26, cy, 48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = amber;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(cx + 26, cy, 48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = ivory;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = lime;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case "future": {
      // Ascending architectural steps toward an electric-lime beacon
      for (let i = 0; i < 5; i++) {
        const w = 112 - i * 18;
        const x = cx - w / 2;
        const y = cy + 62 - i * 24;
        ctx.fillStyle = i === 4 ? lime : i % 2 === 0 ? gold : amber;
        ctx.fillRect(x, y, w, 12);
      }
      ctx.fillStyle = ivory;
      ctx.beginPath();
      ctx.arc(cx, cy - 64, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lime;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy - 64, 22, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case "melody": {
      // Harmonic arc strings & glowing golden note crest
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i === 0 ? gold : `${amber}88`;
        ctx.lineWidth = i === 0 ? 2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 82, cy + i * 16);
        ctx.bezierCurveTo(
          cx - 28,
          cy + i * 16 - 24,
          cx + 28,
          cy + i * 16 + 24,
          cx + 82,
          cy + i * 16,
        );
        ctx.stroke();
      }
      ctx.fillStyle = ivory;
      ctx.beginPath();
      ctx.ellipse(cx - 12, cy + 22, 16, 11, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + 2, cy + 20);
      ctx.lineTo(cx + 2, cy - 48);
      ctx.quadraticCurveTo(cx + 34, cy - 40, cx + 28, cy - 12);
      ctx.stroke();
      break;
    }

    case "memories": {
      // Luminous hourglass framing captured golden sparks
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 48, cy - 62);
      ctx.lineTo(cx + 48, cy - 62);
      ctx.lineTo(cx + 6, cy);
      ctx.lineTo(cx + 48, cy + 62);
      ctx.lineTo(cx - 48, cy + 62);
      ctx.lineTo(cx - 6, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = "rgba(232,180,92,0.55)";
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy + 56);
      ctx.lineTo(cx + 32, cy + 56);
      ctx.lineTo(cx, cy + 16);
      ctx.closePath();
      ctx.fill();

      const sparks = [
        [0, -28],
        [-14, -40],
        [16, -36],
        [0, 6],
        [0, 26],
      ];
      for (const [sx, sy] of sparks) {
        ctx.fillStyle = sy > 0 ? lime : ivory;
        ctx.beginPath();
        ctx.arc(cx + sx, cy + sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }

  ctx.restore();
}

export interface BookTextureBundle {
  frontMap: THREE.CanvasTexture;
  spineMap: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  dispose: () => void;
}

const BOOK_TEXTURE_CACHE = new Map<string, BookTextureBundle>();
let SHARED_BACK_TEXTURE: THREE.CanvasTexture | null = null;

function getSharedBackTexture(): THREE.CanvasTexture {
  if (SHARED_BACK_TEXTURE) return SHARED_BACK_TEXTURE;
  const backCanvas = document.createElement("canvas");
  backCanvas.width = 256;
  backCanvas.height = 365;
  const bctx = backCanvas.getContext("2d")!;
  bctx.fillStyle = "#120D08";
  bctx.fillRect(0, 0, 256, 365);
  bctx.strokeStyle = "rgba(213,138,56,0.45)";
  bctx.lineWidth = 2;
  bctx.strokeRect(16, 16, 224, 333);
  bctx.strokeStyle = "rgba(232,180,92,0.32)";
  bctx.beginPath();
  bctx.arc(128, 182, 42, 0, Math.PI * 2);
  bctx.stroke();
  bctx.textAlign = "center";
  bctx.font = '600 12px "Spline Sans Mono", monospace';
  bctx.fillStyle = "rgba(232,180,92,0.7)";
  bctx.fillText("TVA TEMPORAL ARCHIVE", 128, 326);

  SHARED_BACK_TEXTURE = new THREE.CanvasTexture(backCanvas);
  SHARED_BACK_TEXTURE.colorSpace = THREE.SRGBColorSpace;
  return SHARED_BACK_TEXTURE;
}

export function createBookTextures(book: IndexBook): BookTextureBundle {
  const cached = BOOK_TEXTURE_CACHE.get(book.id);
  if (cached) return cached;

  const rand = createSeededRandom(parseInt(book.archiveNumber, 10) * 9173 + 13);

  // ------------------------------------------------------------------
  // 1. FRONT HARDCOVER TEXTURE (scaled 0.75x to 384 x 548 for fast GPU upload)
  // ------------------------------------------------------------------
  const frontCanvas = document.createElement("canvas");
  frontCanvas.width = 384;
  frontCanvas.height = 548;
  const fctx = frontCanvas.getContext("2d")!;
  fctx.scale(0.75, 0.75);

  // Rich cloth-dyed leather background gradient
  const bgGrad = fctx.createLinearGradient(0, 0, 512, 730);
  bgGrad.addColorStop(0, book.spineTint);
  bgGrad.addColorStop(0.52, "#17110B");
  bgGrad.addColorStop(1, "#0B0806");
  fctx.fillStyle = bgGrad;
  fctx.fillRect(0, 0, 512, 730);

  // Subtle woven leather vertical grain
  for (let i = 0; i < 160; i++) {
    const gx = rand() * 512;
    const gy = rand() * 730;
    fctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.08)";
    fctx.fillRect(gx, gy, 1.8, 18 + rand() * 32);
  }

  // Spine crease shadow on the left edge
  const crease = fctx.createLinearGradient(0, 0, 34, 0);
  crease.addColorStop(0, "rgba(0,0,0,0.65)");
  crease.addColorStop(0.6, "rgba(0,0,0,0.18)");
  crease.addColorStop(1, "rgba(0,0,0,0)");
  fctx.fillStyle = crease;
  fctx.fillRect(0, 0, 34, 730);

  // Embossed double metallic gold border
  fctx.strokeStyle = "rgba(232,180,92,0.58)";
  fctx.lineWidth = 2.5;
  fctx.strokeRect(26, 26, 460, 678);

  fctx.strokeStyle = "rgba(213,138,56,0.28)";
  fctx.lineWidth = 1;
  fctx.strokeRect(36, 36, 440, 658);

  drawCornerFiligree(fctx, 42, 42, 1, 1, "#E8B45C");
  drawCornerFiligree(fctx, 470, 42, -1, 1, "#E8B45C");
  drawCornerFiligree(fctx, 42, 688, 1, -1, "#E8B45C");
  drawCornerFiligree(fctx, 470, 688, -1, -1, "#E8B45C");

  // Top metallic TVA strip
  fctx.fillStyle = "rgba(9,10,8,0.55)";
  fctx.fillRect(36, 36, 440, 56);
  fctx.strokeStyle = "rgba(213,138,56,0.38)";
  fctx.beginPath();
  fctx.moveTo(36, 92);
  fctx.lineTo(476, 92);
  fctx.stroke();

  fctx.font = '600 18px "Spline Sans Mono", monospace';
  fctx.fillStyle = "#E8B45C";
  fctx.textAlign = "left";
  fctx.fillText(`TVA // ${book.archiveNumber}`, 56, 70);

  fctx.fillStyle = book.accentHex;
  fctx.beginPath();
  fctx.arc(448, 64, 5.5, 0, Math.PI * 2);
  fctx.fill();

  // Bespoke centerpiece illustration
  drawMotifIllustration(fctx, book, 256, 286);

  // Divider rule above title
  const divGrad = fctx.createLinearGradient(64, 0, 448, 0);
  divGrad.addColorStop(0, "rgba(213,138,56,0)");
  divGrad.addColorStop(0.5, "rgba(232,180,92,0.75)");
  divGrad.addColorStop(1, "rgba(213,138,56,0)");
  fctx.strokeStyle = divGrad;
  fctx.lineWidth = 1.6;
  fctx.beginPath();
  fctx.moveTo(64, 470);
  fctx.lineTo(448, 470);
  fctx.stroke();

  // Category tag
  fctx.textAlign = "center";
  fctx.font = '600 15px "Spline Sans Mono", monospace';
  fctx.fillStyle = "#D58A38";
  fctx.fillText(book.category, 256, 506);

  // Embossed book title
  fctx.font = '700 32px "Wix Madefor Display", sans-serif';
  const titleLines = wrapLines(fctx, book.title, 390);
  const startY = titleLines.length > 2 ? 550 : 566;
  fctx.fillStyle = "#F3EBDD";
  titleLines.forEach((line, idx) => {
    fctx.fillText(line, 256, startY + idx * 40);
  });

  // Bottom TVA seal
  fctx.font = '500 13px "Spline Sans Mono", monospace';
  fctx.fillStyle = "rgba(232,180,92,0.7)";
  fctx.fillText("ARCHIVE VOLUME // 60 MIN", 256, 672);

  const frontMap = new THREE.CanvasTexture(frontCanvas);
  frontMap.colorSpace = THREE.SRGBColorSpace;
  frontMap.anisotropy = 4;

  // ------------------------------------------------------------------
  // 2. SPINE TEXTURE (scaled 0.75x to 96 x 548)
  // ------------------------------------------------------------------
  const spineCanvas = document.createElement("canvas");
  spineCanvas.width = 96;
  spineCanvas.height = 548;
  const sctx = spineCanvas.getContext("2d")!;
  sctx.scale(0.75, 0.75);

  const spineGrad = sctx.createLinearGradient(0, 0, 128, 0);
  spineGrad.addColorStop(0, "#120C08");
  spineGrad.addColorStop(0.5, book.spineTint);
  spineGrad.addColorStop(1, "#1C130C");
  sctx.fillStyle = spineGrad;
  sctx.fillRect(0, 0, 128, 730);

  sctx.strokeStyle = "rgba(232,180,92,0.5)";
  sctx.lineWidth = 3;
  sctx.strokeRect(10, 18, 108, 694);

  // Gold horizontal spine ribs
  for (const ry of [82, 114, 616, 648]) {
    sctx.fillStyle = "#E8B45C";
    sctx.fillRect(14, ry, 100, 3);
  }

  sctx.textAlign = "center";
  sctx.font = '700 20px "Spline Sans Mono", monospace';
  sctx.fillStyle = "#E8B45C";
  sctx.fillText(book.archiveNumber, 64, 62);

  sctx.save();
  sctx.translate(64, 365);
  sctx.rotate(-Math.PI / 2);
  sctx.font = '600 21px "Wix Madefor Display", sans-serif';
  sctx.fillStyle = "#F3EBDD";
  sctx.fillText(book.title, 0, 7);
  sctx.restore();

  sctx.fillStyle = book.accentHex;
  sctx.beginPath();
  sctx.arc(64, 682, 6, 0, Math.PI * 2);
  sctx.fill();

  const spineMap = new THREE.CanvasTexture(spineCanvas);
  spineMap.colorSpace = THREE.SRGBColorSpace;
  spineMap.anisotropy = 4;

  // ------------------------------------------------------------------
  // 3. SHARED BACK HARDCOVER TEXTURE
  // ------------------------------------------------------------------
  const backMap = getSharedBackTexture();

  const bundle: BookTextureBundle = {
    frontMap,
    spineMap,
    backMap,
    dispose: () => {
      // Cached globally so reopening THE INDEX is instantaneous
    },
  };
  BOOK_TEXTURE_CACHE.set(book.id, bundle);
  return bundle;
}

/**
 * Incrementally prewarms book textures during browser idle time so opening THE INDEX has zero lag.
 */
export function prewarmBookTextures(books: IndexBook[]): () => void {
  let cancelled = false;
  let cursor = 0;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const step = () => {
    if (cancelled) return;
    while (cursor < books.length && BOOK_TEXTURE_CACHE.has(books[cursor].id)) {
      cursor += 1;
    }
    if (cursor < books.length) {
      createBookTextures(books[cursor]);
      cursor += 1;
      timerId = setTimeout(step, 24);
    }
  };

  timerId = setTimeout(step, 60);
  return () => {
    cancelled = true;
    if (timerId !== null) clearTimeout(timerId);
  };
}

/**
 * Generates shared stacked-paper edge texture for visible 3D page thickness.
 */
export function createPageEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#EDE2CB";
  ctx.fillRect(0, 0, 64, 256);

  for (let x = 0; x < 64; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? "#D7C7A8" : "#F3EBDD";
    ctx.fillRect(x, 0, 1, 256);
  }

  // Warm bronze edge tinting near top/bottom
  const edgeShade = ctx.createLinearGradient(0, 0, 0, 256);
  edgeShade.addColorStop(0, "rgba(48,34,22,0.22)");
  edgeShade.addColorStop(0.12, "rgba(48,34,22,0)");
  edgeShade.addColorStop(0.88, "rgba(48,34,22,0)");
  edgeShade.addColorStop(1, "rgba(48,34,22,0.22)");
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates warm illuminated parchment surface for inside open book pages.
 */
export function createOpenPageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(128, 180, 12, 128, 180, 210);
  grad.addColorStop(0, "#FFF7E8");
  grad.addColorStop(0.6, "#F3E6CE");
  grad.addColorStop(1, "#D8C19A");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 360);

  // Subtle archival ruled lines & margin frame
  ctx.strokeStyle = "rgba(180,126,64,0.16)";
  ctx.lineWidth = 1;
  ctx.strokeRect(18, 20, 220, 320);
  for (let y = 44; y < 320; y += 18) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(228, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
