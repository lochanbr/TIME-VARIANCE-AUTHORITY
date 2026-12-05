"use client";

import type { IndexBook } from "../data/indexBooks";

interface ArchiveBookArtworkProps {
  book: IndexBook;
}

/**
 * Renders bespoke TVA-inspired archival artwork for each of the 12 hardback volumes.
 */
export function ArchiveBookArtwork({ book }: ArchiveBookArtworkProps) {
  const { motif, accentHex } = book;

  return (
    <svg
      viewBox="0 0 200 185"
      className="w-full h-full select-none pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`glow-${book.id}`} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor={accentHex} stopOpacity="0.32" />
          <stop offset="60%" stopColor="#D58A38" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#090A08" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`bronze-${book.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E8B45C" />
          <stop offset="55%" stopColor="#D58A38" />
          <stop offset="100%" stopColor="#7C4D1E" />
        </linearGradient>
      </defs>

      {/* Atmospheric glow behind illustration */}
      <rect x="0" y="0" width="200" height="185" fill={`url(#glow-${book.id})`} />

      {/* Subtle archival geometric frame */}
      <circle cx="100" cy="92" r="68" fill="none" stroke={accentHex} strokeOpacity="0.22" strokeWidth="0.9" strokeDasharray="3 5" />
      <circle cx="100" cy="92" r="56" fill="none" stroke="#E8B45C" strokeOpacity="0.16" strokeWidth="0.7" />

      {/* 01: Warm family silhouettes & glowing clock */}
      {motif === "family" && (
        <g>
          <circle cx="100" cy="82" r="42" fill="none" stroke={`url(#bronze-${book.id})`} strokeWidth="2.4" />
          <line x1="100" y1="82" x2="100" y2="54" stroke="#E8B45C" strokeWidth="2" strokeLinecap="round" />
          <line x1="100" y1="82" x2="120" y2="92" stroke="#D58A38" strokeWidth="2" strokeLinecap="round" />
          {/* Three warm silhouettes standing together */}
          <circle cx="78" cy="112" r="8" fill="#F3EBDD" opacity="0.9" />
          <path d="M 64 150 C 64 130 92 130 92 150 Z" fill="#E8B45C" opacity="0.88" />
          <circle cx="122" cy="114" r="7.5" fill="#F3EBDD" opacity="0.88" />
          <path d="M 108 150 C 108 131 136 131 136 150 Z" fill="#D58A38" opacity="0.88" />
          <circle cx="100" cy="124" r="5.5" fill="#F3EBDD" />
          <path d="M 90 150 C 90 137 110 137 110 150 Z" fill="#B7F536" opacity="0.82" />
        </g>
      )}

      {/* 02: Old doorway opening towards a golden horizon */}
      {motif === "dreams" && (
        <g>
          <line x1="28" y1="146" x2="172" y2="146" stroke="#E8B45C" strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M 68 146 L 68 62 A 32 32 0 0 1 132 62 L 132 146 Z" fill="#1C140C" stroke={`url(#bronze-${book.id})`} strokeWidth="2.4" />
          <path d="M 75 146 L 75 65 A 25 25 0 0 1 125 65 L 125 146 Z" fill="#E8B45C" opacity="0.24" />
          {/* Sun / golden horizon inside door */}
          <circle cx="100" cy="112" r="15" fill="#E8B45C" opacity="0.85" />
          <polygon points="84,146 100,118 116,146" fill="#F3EBDD" opacity="0.32" />
          {/* Slightly ajar door panel */}
          <polygon points="75,65 92,72 92,142 75,146" fill="#302216" stroke="#D58A38" strokeWidth="1.5" />
          <circle cx="88" cy="108" r="2" fill="#E8B45C" />
        </g>
      )}

      {/* 03: Antique open book with illuminated pages */}
      {motif === "pages" && (
        <g>
          <path d="M 38 128 Q 70 116 100 132 Q 130 116 162 128 L 156 76 Q 128 66 100 82 Q 72 66 44 76 Z" fill="#2A1E13" stroke="#E8B45C" strokeWidth="2" />
          <path d="M 46 122 Q 72 112 100 126 L 100 82 Q 74 70 50 78 Z" fill="#F3EBDD" opacity="0.92" />
          <path d="M 154 122 Q 128 112 100 126 L 100 82 Q 126 70 150 78 Z" fill="#E9DEC9" opacity="0.9" />
          {/* Light rays rising from open pages */}
          <line x1="100" y1="82" x2="76" y2="38" stroke="#E8B45C" strokeOpacity="0.65" strokeWidth="1.5" />
          <line x1="100" y1="82" x2="100" y2="30" stroke="#B7F536" strokeOpacity="0.7" strokeWidth="1.5" />
          <line x1="100" y1="82" x2="124" y2="38" stroke="#E8B45C" strokeOpacity="0.65" strokeWidth="1.5" />
          <circle cx="100" cy="48" r="3" fill="#F3EBDD" />
        </g>
      )}

      {/* 04: Mechanical clock surrounded by symbols of learning */}
      {motif === "becoming" && (
        <g>
          <circle cx="100" cy="92" r="34" fill="none" stroke={`url(#bronze-${book.id})`} strokeWidth="3" />
          <circle cx="100" cy="92" r="24" fill="none" stroke="#B7F536" strokeWidth="1.4" strokeDasharray="4 4" />
          <line x1="100" y1="92" x2="100" y2="68" stroke="#F3EBDD" strokeWidth="2" strokeLinecap="round" />
          <line x1="100" y1="92" x2="116" y2="92" stroke="#B7F536" strokeWidth="2" strokeLinecap="round" />
          {/* Geometric compass, prism, & orbital atom nodes */}
          <polygon points="50,52 60,36 70,52" fill="none" stroke="#E8B45C" strokeWidth="1.6" />
          <rect x="134" y="42" width="16" height="16" rx="2" fill="none" stroke="#B7F536" strokeWidth="1.5" transform="rotate(20 142 50)" />
          <circle cx="52" cy="134" r="7" fill="none" stroke="#D58A38" strokeWidth="1.5" />
          <path d="M 134 134 L 146 122 L 154 134 Z" fill="#E8B45C" opacity="0.8" />
        </g>
      )}

      {/* 05: Artistic composition of sketches & creative objects */}
      {motif === "creative" && (
        <g>
          {/* Drafting compass / nib / sweeping bezier curves */}
          <path d="M 42 132 C 62 66 138 118 158 52" fill="none" stroke="#E8B45C" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 48 64 C 86 48 114 136 152 122" fill="none" stroke="#D58A38" strokeWidth="1.6" strokeDasharray="5 4" />
          {/* Stylized fountain nib in center */}
          <polygon points="100,44 118,86 106,128 94,128 82,86" fill="#2A1D12" stroke="#E8B45C" strokeWidth="2" />
          <line x1="100" y1="44" x2="100" y2="90" stroke="#E8B45C" strokeWidth="1.6" />
          <circle cx="100" cy="92" r="4" fill="#B7F536" />
          <circle cx="56" cy="112" r="4" fill="#F3EBDD" opacity="0.7" />
          <circle cx="144" cy="72" r="4" fill="#E8B45C" opacity="0.85" />
        </g>
      )}

      {/* 06: Mysterious landscape with illuminated pathway */}
      {motif === "outside" && (
        <g>
          {/* Layered horizon mountains */}
          <path d="M 28 138 L 68 84 L 100 112 L 134 74 L 172 138 Z" fill="#251A10" stroke="#D58A38" strokeWidth="1.5" />
          {/* Rising golden sun/moon */}
          <circle cx="100" cy="64" r="16" fill="#E8B45C" opacity="0.85" />
          {/* Illuminated winding pathway */}
          <path d="M 100 100 Q 86 122 104 138 Q 112 146 88 154" fill="none" stroke="#F3EBDD" strokeWidth="3" strokeLinecap="round" />
          <path d="M 100 100 Q 112 122 96 142" fill="none" stroke="#B7F536" strokeOpacity="0.6" strokeWidth="1.4" />
        </g>
      )}

      {/* 07: Silhouette in motion with subtle energy patterns */}
      {motif === "fitness" && (
        <g>
          {/* Dynamic kinetic rings */}
          <ellipse cx="100" cy="96" rx="54" ry="22" fill="none" stroke="#B7F536" strokeOpacity="0.55" strokeWidth="1.5" transform="rotate(-22 100 96)" />
          <ellipse cx="100" cy="96" rx="46" ry="18" fill="none" stroke="#E8B45C" strokeOpacity="0.6" strokeWidth="1.5" transform="rotate(18 100 96)" />
          {/* Stylized runner silhouette */}
          <circle cx="108" cy="58" r="8" fill="#F3EBDD" />
          <path d="M 104 68 L 94 100 L 76 132 M 94 100 L 118 122 L 128 144 M 102 76 L 126 84 M 100 76 L 78 88" fill="none" stroke="#E8B45C" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {/* 08: Peaceful sanctuary illuminated by warm light */}
      {motif === "quiet" && (
        <g>
          <circle cx="100" cy="84" r="30" fill="#E8B45C" opacity="0.22" />
          <circle cx="100" cy="84" r="18" fill="#E8B45C" opacity="0.72" />
          {/* Calm concentric water/light ripples */}
          <ellipse cx="100" cy="126" rx="52" ry="8" fill="none" stroke="#E8B45C" strokeOpacity="0.7" strokeWidth="1.6" />
          <ellipse cx="100" cy="134" rx="36" ry="5.5" fill="none" stroke="#D58A38" strokeOpacity="0.55" strokeWidth="1.3" />
          <ellipse cx="100" cy="142" rx="20" ry="3.5" fill="none" stroke="#F3EBDD" strokeOpacity="0.5" strokeWidth="1.1" />
        </g>
      )}

      {/* 09: Two silhouettes connected by a glowing timeline */}
      {motif === "friends" && (
        <g>
          <circle cx="66" cy="82" r="10" fill="#F3EBDD" opacity="0.9" />
          <path d="M 48 136 C 48 108 84 108 84 136 Z" fill="#D58A38" opacity="0.9" />
          <circle cx="134" cy="82" r="10" fill="#F3EBDD" opacity="0.9" />
          <path d="M 116 136 C 116 108 152 108 152 136 Z" fill="#E8B45C" opacity="0.9" />
          {/* Glowing timeline bridge */}
          <path d="M 66 96 Q 100 66 134 96" fill="none" stroke="#B7F536" strokeWidth="2.2" />
          <circle cx="100" cy="81" r="4.5" fill="#B7F536" />
        </g>
      )}

      {/* 10: Futuristic staircase leading towards a bright horizon */}
      {motif === "future" && (
        <g>
          <circle cx="100" cy="54" r="18" fill="#B7F536" opacity="0.24" />
          <circle cx="100" cy="54" r="9" fill="#B7F536" opacity="0.9" />
          {/* Ascending architectural steps */}
          <polygon points="56,144 144,144 136,132 64,132" fill="#302216" stroke="#D58A38" strokeWidth="1.2" />
          <polygon points="66,128 134,128 127,116 73,116" fill="#3E2B1B" stroke="#E8B45C" strokeWidth="1.2" />
          <polygon points="76,112 124,112 118,100 82,100" fill="#463324" stroke="#E8B45C" strokeWidth="1.2" />
          <polygon points="85,96 115,96 110,84 90,84" fill="#593F2B" stroke="#B7F536" strokeWidth="1.4" />
        </g>
      )}

      {/* 11: Musical & artistic elements emerging from a clock mechanism */}
      {motif === "melody" && (
        <g>
          <circle cx="96" cy="110" r="28" fill="none" stroke={`url(#bronze-${book.id})`} strokeWidth="2.8" />
          <circle cx="96" cy="110" r="14" fill="none" stroke="#E8B45C" strokeWidth="1.2" strokeDasharray="3 3" />
          {/* Musical eighth-note & flowing waves emerging upward */}
          <path d="M 102 106 L 102 48 L 136 42 L 136 92" fill="none" stroke="#E8B45C" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="94" cy="108" rx="9" ry="6.5" fill="#F3EBDD" transform="rotate(-18 94 108)" />
          <ellipse cx="128" cy="94" rx="9" ry="6.5" fill="#E8B45C" transform="rotate(-18 128 94)" />
          <path d="M 52 72 Q 72 58 84 72" fill="none" stroke="#B7F536" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {/* 12: Collection of meaningful moments & aperture star */}
      {motif === "memories" && (
        <g>
          <rect x="52" y="54" width="60" height="46" rx="2" fill="#2A1D12" stroke="#D58A38" strokeWidth="1.6" transform="rotate(-8 82 77)" />
          <rect x="86" y="76" width="64" height="50" rx="2" fill="#302216" stroke="#E8B45C" strokeWidth="1.8" transform="rotate(6 118 101)" />
          {/* Glowing star / memory spark inside frame */}
          <path d="M 118 86 L 122 98 L 134 102 L 122 106 L 118 118 L 114 106 L 102 102 L 114 98 Z" fill="#F3EBDD" />
          <circle cx="76" cy="74" r="6" fill="#E8B45C" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}
