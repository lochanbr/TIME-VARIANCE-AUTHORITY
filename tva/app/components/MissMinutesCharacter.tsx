"use client";

import { useEffect, useState } from "react";
import type {
  CharacterExpression,
  CharacterFacing,
  CharacterPose,
  MissMinutesProps,
} from "../types/character3d";

export type { CharacterExpression, CharacterFacing, CharacterPose, MissMinutesProps };

const TICKS = Array.from({ length: 12 }, (_, i) => {
  const angleDeg = i * 30 - 90;
  const rad = (angleDeg * Math.PI) / 180;
  const isCardinal = i % 3 === 0;
  const rOuter = 82;
  const rInner = isCardinal ? 62 : 70;
  return {
    i,
    isCardinal,
    x1: Math.cos(rad) * rInner,
    y1: Math.sin(rad) * rInner,
    x2: Math.cos(rad) * rOuter,
    y2: Math.sin(rad) * rOuter,
  };
});

export function MissMinutesCharacter({
  pose,
  facing,
  expression = "cheerful",
  pointAngleDeg = 0,
  walkPhase = 0,
  isSpeaking = false,
  speakPhase = 0,
  squashX = 1,
  squashY = 1,
  showBoard = false,
  className = "",
}: MissMinutesProps) {
  const [isBlinking, setIsBlinking] = useState(false);

  // Natural periodic blinking
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    let blinkTimeoutId: ReturnType<typeof setTimeout>;

    const scheduleBlink = () => {
      const waitMs = 2200 + Math.random() * 2000;
      timeoutId = setTimeout(() => {
        setIsBlinking(true);
        blinkTimeoutId = setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, waitMs);
    };

    scheduleBlink();
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(blinkTimeoutId);
    };
  }, []);

  // Subtle 3D head-turn perspective shift
  const faceShiftX = facing === "right" ? 7 : facing === "left" ? -7 : 0;
  const discRimOffsetX = facing === "right" ? -9 : facing === "left" ? 9 : -4;
  const pupilLookX = facing === "right" ? 4.5 : facing === "left" ? -4.5 : 0;
  const pupilLookY =
    pose === "falling"
      ? 3.5
      : pose === "point" && pointAngleDeg < -20
        ? -3
        : pose === "point" && pointAngleDeg > 20
          ? 3
          : isSpeaking
            ? Math.sin(speakPhase * 0.4) * 1.2
            : 0;

  // Walking & celebrating kinematics (boots stay anchored on ground baseline)
  const isWalking = pose === "walk";
  const isCelebrating = pose === "celebrate";

  const legStride = isWalking ? Math.sin(walkPhase) : 0;
  const oppStride = isWalking ? Math.sin(walkPhase + Math.PI) : 0;
  const walkBobY = isWalking
    ? Math.abs(Math.sin(walkPhase)) * -4.5
    : isCelebrating
      ? Math.abs(Math.sin(walkPhase * 1.4)) * -5
      : pose === "wave"
        ? Math.sin(walkPhase * 0.7) * -1.5
        : 0;
  const walkTiltDeg = isWalking
    ? Math.sin(walkPhase) * 2.6
    : isCelebrating
      ? Math.sin(walkPhase * 0.9) * 4.5
      : pose === "wave"
        ? Math.sin(walkPhase * 0.7) * 2.2
        : 0;

  // Determine which arm points when pose === "point"
  const normalizedAngle = ((pointAngleDeg % 360) + 360) % 360;
  const pointingTowardLeft = normalizedAngle > 90 && normalizedAngle < 270;

  // Left & Right arm rotations
  let leftArmRot = 18;
  let rightArmRot = -18;

  if (pose === "falling") {
    leftArmRot = 122 + Math.sin(walkPhase * 2) * 14;
    rightArmRot = -122 - Math.sin(walkPhase * 2) * 14;
  } else if (pose === "impact") {
    leftArmRot = 58;
    rightArmRot = -58;
  } else if (pose === "getup") {
    leftArmRot = 36;
    rightArmRot = -36;
  } else if (pose === "dustoff") {
    leftArmRot = -14 + Math.sin(walkPhase * 3.2) * 20;
    rightArmRot = 14 - Math.sin(walkPhase * 3.2) * 20;
  } else if (pose === "wave") {
    leftArmRot = 20;
    rightArmRot = -104 + Math.sin(walkPhase * 2.4) * 22;
  } else if (pose === "walk") {
    leftArmRot = 18 + oppStride * 24;
    rightArmRot = -18 + legStride * 24;
  } else if (pose === "celebrate") {
    leftArmRot = 88 + Math.sin(walkPhase * 1.6) * 16;
    rightArmRot = -96 + Math.cos(walkPhase * 2.2) * 20;
  } else if (pose === "point") {
    if (pointingTowardLeft) {
      leftArmRot = pointAngleDeg - 180;
      rightArmRot = -22;
    } else {
      rightArmRot = pointAngleDeg;
      leftArmRot = 22;
    }
  } else if (isSpeaking) {
    leftArmRot = 24 + Math.sin(speakPhase * 0.55) * 6;
    rightArmRot = -26 - Math.cos(speakPhase * 0.55) * 8;
  }

  // Leg rotation & vertical step lift (one foot planted on ground at all times while walking)
  let leftLegRot = 0;
  let rightLegRot = 0;
  let leftFootY = 0;
  let rightFootY = 0;

  if (pose === "falling") {
    leftLegRot = 18;
    rightLegRot = -20;
  } else if (pose === "impact") {
    leftLegRot = 22;
    rightLegRot = -22;
  } else if (pose === "walk") {
    leftLegRot = legStride * 25;
    rightLegRot = oppStride * 25;
    leftFootY = Math.max(0, -Math.cos(walkPhase)) * -9;
    rightFootY = Math.max(0, -Math.cos(walkPhase + Math.PI)) * -9;
  } else if (pose === "celebrate") {
    leftLegRot = Math.sin(walkPhase * 1.4) * 9;
    rightLegRot = -Math.sin(walkPhase * 1.4) * 9;
    leftFootY = Math.max(0, Math.sin(walkPhase * 1.4)) * -5;
    rightFootY = Math.max(0, -Math.sin(walkPhase * 1.4)) * -5;
  }

  const eyeOpenScaleY = isBlinking ? 0.08 : 1;
  const mouthOpenNow = isSpeaking && Math.sin(speakPhase) > -0.15;
  const lashLiftY = isSpeaking ? -2 - Math.abs(Math.sin(speakPhase * 0.6)) * 1.5 : 0;

  return (
    <div
      className={`relative select-none pointer-events-none ${className}`}
      style={{
        transform: `translateY(${walkBobY.toFixed(1)}px) rotate(${walkTiltDeg.toFixed(2)}deg) scale(${squashX.toFixed(3)}, ${squashY.toFixed(3)})`,
        transformOrigin: "50% 94%",
      }}
    >
      <svg
        viewBox="-60 -20 440 375"
        preserveAspectRatio="xMidYMax meet"
        className="w-full h-full overflow-visible drop-shadow-[0_14px_24px_rgba(0,0,0,0.85)]"
        role="img"
        aria-label="Miss Minutes animated character"
      >
        <defs>
          <radialGradient id="mmLokiBody" cx="38%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFA74A" />
            <stop offset="45%" stopColor="#EE6E1A" />
            <stop offset="85%" stopColor="#D14E0A" />
            <stop offset="100%" stopColor="#9C3104" />
          </radialGradient>

          <linearGradient id="mmLokiSideRim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F8C86A" />
            <stop offset="50%" stopColor="#DC6418" />
            <stop offset="100%" stopColor="#8E2D04" />
          </linearGradient>

          <linearGradient id="mmBootGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FA8834" />
            <stop offset="65%" stopColor="#DE5C12" />
            <stop offset="100%" stopColor="#A53906" />
          </linearGradient>

          <linearGradient id="mmGloveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBF4E4" />
            <stop offset="100%" stopColor="#DFD2B8" />
          </linearGradient>
        </defs>

        {/* Realistic ground contact shadow anchored under boots */}
        <ellipse
          cx="160"
          cy="347"
          rx={pose === "falling" ? 34 : 68}
          ry={pose === "falling" ? 5 : 11}
          fill="rgba(18, 9, 2, 0.42)"
        />
        <ellipse
          cx="160"
          cy="347"
          rx={pose === "falling" ? 22 : 46}
          ry={pose === "falling" ? 3.5 : 7}
          fill="rgba(0, 0, 0, 0.78)"
        />

        {/* =========================
            LEGS & CARTOON BOOTS
           ========================= */}
        <g transform={`translate(136, 232) rotate(${leftLegRot.toFixed(1)}) translate(0, ${leftFootY.toFixed(1)})`}>
          <path d="M 0 0 Q -5 44 -2 92" fill="none" stroke="#3C1605" strokeWidth="7.5" strokeLinecap="round" />
          <g transform="translate(-2, 90)">
            <path
              d={
                facing === "right"
                  ? "M -12 0 L 10 0 Q 14 14 28 18 Q 34 22 30 27 L -14 27 Q -18 22 -14 12 Z"
                  : "M -10 0 L 12 0 Q 15 12 14 27 L -28 27 Q -34 22 -28 17 Q -14 13 -12 0 Z"
              }
              fill="url(#mmBootGrad)"
              stroke="#3C1605"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={facing === "right" ? "M -10 10 L 9 10" : "M -9 10 L 10 10"}
              stroke="#3C1605"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </g>

        <g transform={`translate(184, 232) rotate(${rightLegRot.toFixed(1)}) translate(0, ${rightFootY.toFixed(1)})`}>
          <path d="M 0 0 Q 5 44 2 92" fill="none" stroke="#3C1605" strokeWidth="7.5" strokeLinecap="round" />
          <g transform="translate(2, 90)">
            <path
              d={
                facing === "left"
                  ? "M -10 0 L 12 0 Q 15 12 14 27 L -28 27 Q -34 22 -28 17 Q -14 13 -12 0 Z"
                  : "M -12 0 L 10 0 Q 14 14 28 18 Q 34 22 30 27 L -14 27 Q -18 22 -14 12 Z"
              }
              fill="url(#mmBootGrad)"
              stroke="#3C1605"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d={facing === "left" ? "M -9 10 L 10 10" : "M -10 10 L 9 10"}
              stroke="#3C1605"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* =========================
            LEFT ARM
           ========================= */}
        {!showBoard && (
          <g transform={`translate(72, 160) rotate(${leftArmRot.toFixed(1)})`}>
            {pose === "point" && pointingTowardLeft ? (
              <>
                <path d="M 0 0 Q -32 -4 -64 0" fill="none" stroke="#3C1605" strokeWidth="12" strokeLinecap="round" />
                <path d="M 0 0 Q -32 -4 -64 0" fill="none" stroke="#ED6B19" strokeWidth="7.5" strokeLinecap="round" />
                <g transform="translate(-54, 0) rotate(90)">
                  <line x1="-6" y1="-4" x2="6" y2="-4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-6" y1="4" x2="6" y2="4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                </g>
                <g transform="translate(-68, 0)">
                  <path
                    d="M 6 -8 C -4 -12 -14 -8 -16 -2 L -44 -2 C -49 -2 -49 6 -44 6 L -16 6 C -14 13 -6 17 2 14 C 10 12 12 0 6 -8 Z"
                    fill="url(#mmGloveGrad)"
                    stroke="#3C1605"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path d="M -12 8 C -18 11 -16 17 -10 15" fill="none" stroke="#3C1605" strokeWidth="2" strokeLinecap="round" />
                </g>
              </>
            ) : (
              <>
                <path d="M 0 0 Q -34 24 -56 54" fill="none" stroke="#3C1605" strokeWidth="12" strokeLinecap="round" />
                <path d="M 0 0 Q -34 24 -56 54" fill="none" stroke="#ED6B19" strokeWidth="7.5" strokeLinecap="round" />
                <g transform="translate(-48, 43) rotate(-52)">
                  <line x1="-6" y1="-4" x2="6" y2="-4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-6" y1="4" x2="6" y2="4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                </g>
                <g transform="translate(-58, 56) rotate(-28)">
                  <path
                    d="M -6 -8 C -16 -6 -22 4 -18 14 C -16 18 -11 18 -10 13 C -8 20 -2 21 0 15 C 3 21 9 20 10 13 C 14 14 18 10 14 4 C 12 -2 -4 -10 -6 -8 Z"
                    fill="url(#mmGloveGrad)"
                    stroke="#3C1605"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                </g>
              </>
            )}
          </g>
        )}

        {/* =========================
            ICONIC ORANGE CLOCK BODY
           ========================= */}
        <ellipse
          cx={160 + discRimOffsetX}
          cy="145"
          rx="95"
          ry="98"
          fill="url(#mmLokiSideRim)"
          stroke="#3C1605"
          strokeWidth="3.5"
        />
        <ellipse
          cx="160"
          cy="145"
          rx="93"
          ry="98"
          fill="url(#mmLokiBody)"
          stroke="#3C1605"
          strokeWidth="3.5"
        />
        <path
          d="M 88 92 A 84 88 0 0 1 220 74"
          fill="none"
          stroke="#FFD296"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />

        {/* Inner Clock Face */}
        <g transform={`translate(${faceShiftX}, 0)`}>
          <g transform="translate(160, 145)">
            {TICKS.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="#4D1C05"
                strokeWidth={t.isCardinal ? 5.5 : 2.8}
                strokeLinecap="round"
                opacity={t.isCardinal ? 0.92 : 0.78}
              />
            ))}
          </g>

          <g id="loki-eyes">
            <g transform={`translate(131, ${130 + lashLiftY * 0.4})`}>
              <ellipse cx="0" cy="0" rx="18" ry={27 * eyeOpenScaleY} fill="#F7EED8" stroke="#3C1605" strokeWidth="3" />
              {!isBlinking && (
                <>
                  <ellipse cx={pupilLookX + 2} cy={pupilLookY + 2} rx="9.5" ry="15.5" fill="#4A1B07" />
                  <circle cx={pupilLookX + 4.5} cy={pupilLookY - 4} r="3.6" fill="#FFFFFF" />
                  <circle cx={pupilLookX - 1} cy={pupilLookY + 7} r="1.6" fill="#FFFFFF" opacity="0.85" />
                </>
              )}
              <g transform={`translate(0, ${lashLiftY.toFixed(1)})`}>
                <path d="M -13 -22 Q -18 -29 -21 -33" fill="none" stroke="#3C1605" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M -6 -26 Q -9 -34 -10 -38" fill="none" stroke="#3C1605" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M 3 -27 Q 3 -35 4 -39" fill="none" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                <path d="M 11 -23 Q 14 -30 17 -33" fill="none" stroke="#3C1605" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            </g>

            <g transform={`translate(189, ${130 + lashLiftY * 0.4})`}>
              <ellipse cx="0" cy="0" rx="18" ry={27 * eyeOpenScaleY} fill="#F7EED8" stroke="#3C1605" strokeWidth="3" />
              {!isBlinking && (
                <>
                  <ellipse cx={pupilLookX - 2} cy={pupilLookY + 2} rx="9.5" ry="15.5" fill="#4A1B07" />
                  <circle cx={pupilLookX + 1.5} cy={pupilLookY - 4} r="3.6" fill="#FFFFFF" />
                  <circle cx={pupilLookX - 4} cy={pupilLookY + 7} r="1.6" fill="#FFFFFF" opacity="0.85" />
                </>
              )}
              <g transform={`translate(0, ${lashLiftY.toFixed(1)})`}>
                <path d="M -11 -23 Q -14 -30 -17 -33" fill="none" stroke="#3C1605" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M -3 -27 Q -3 -35 -4 -39" fill="none" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                <path d="M 6 -26 Q 9 -34 10 -38" fill="none" stroke="#3C1605" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M 13 -22 Q 18 -29 21 -33" fill="none" stroke="#3C1605" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </g>
          </g>

          <circle cx="160" cy="147" r="5" fill="#521E06" />

          {/* Expressive Mouth (falling surprised / talking animated / cheerful smile) */}
          {expression === "surprised" ? (
            <ellipse cx="160" cy="177" rx="10" ry="13" fill="#4A1608" stroke="#3C1605" strokeWidth="2.8" />
          ) : mouthOpenNow ? (
            <g>
              <path
                d="M 135 168 Q 160 174 185 168 Q 181 193 160 193 Q 139 193 135 168 Z"
                fill="#4A1608"
                stroke="#3C1605"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path d="M 146 186 Q 160 180 174 186 Q 165 192 160 192 Q 155 192 146 186 Z" fill="#E45A5A" />
              <path d="M 142 170 Q 160 174 178 170 L 175 176 Q 160 179 145 176 Z" fill="#F7EED8" />
            </g>
          ) : (
            <g>
              <path
                d={
                  expression === "encouraging"
                    ? "M 132 169 Q 160 190 188 169 Q 182 184 160 184 Q 138 184 132 169 Z"
                    : "M 134 171 Q 160 185 186 171 Q 178 179 160 179 Q 142 179 134 171 Z"
                }
                fill="#F7EED8"
                stroke="#4D1C05"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path d="M 130 168 Q 133 172 136 169" fill="none" stroke="#4D1C05" strokeWidth="2" strokeLinecap="round" />
              <path d="M 184 169 Q 187 172 190 168" fill="none" stroke="#4D1C05" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}
        </g>

        {/* =========================
            RIGHT ARM
           ========================= */}
        {!showBoard && (
          <g transform={`translate(248, 160) rotate(${rightArmRot.toFixed(1)})`}>
            {pose === "point" && !pointingTowardLeft ? (
              <>
                <path d="M 0 0 Q 32 -4 64 0" fill="none" stroke="#3C1605" strokeWidth="12" strokeLinecap="round" />
                <path d="M 0 0 Q 32 -4 64 0" fill="none" stroke="#ED6B19" strokeWidth="7.5" strokeLinecap="round" />
                <g transform="translate(54, 0) rotate(90)">
                  <line x1="-5" y1="-4" x2="5" y2="-4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-5" y1="0" x2="5" y2="0" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-5" y1="4" x2="5" y2="4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                </g>
                <g transform="translate(68, 0)">
                  <path
                    d="M -6 -8 C 4 -12 14 -8 16 -2 L 44 -2 C 49 -2 49 6 44 6 L 16 6 C 14 13 6 17 -2 14 C -10 12 -12 0 -6 -8 Z"
                    fill="url(#mmGloveGrad)"
                    stroke="#3C1605"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path d="M 12 8 C 18 11 16 17 10 15" fill="none" stroke="#3C1605" strokeWidth="2" strokeLinecap="round" />
                </g>
              </>
            ) : (
              <>
                <path d="M 0 0 Q 34 20 62 34" fill="none" stroke="#3C1605" strokeWidth="12" strokeLinecap="round" />
                <path d="M 0 0 Q 34 20 62 34" fill="none" stroke="#ED6B19" strokeWidth="7.5" strokeLinecap="round" />
                <g transform="translate(52, 29) rotate(26)">
                  <line x1="-5" y1="-4" x2="5" y2="-4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-5" y1="0" x2="5" y2="0" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                  <line x1="-5" y1="4" x2="5" y2="4" stroke="#3C1605" strokeWidth="2.3" strokeLinecap="round" />
                </g>
                <g transform="translate(65, 36) rotate(24)">
                  <path
                    d="M 6 -8 C 16 -6 22 4 18 14 C 16 18 11 18 10 13 C 8 20 2 21 0 15 C -3 21 -9 20 -10 13 C -14 14 -18 10 -14 4 C -12 -2 -4 -10 6 -8 Z"
                    fill="url(#mmGloveGrad)"
                    stroke="#3C1605"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                </g>
              </>
            )}
          </g>
        )}

        {/* =========================
            ARMS REACHING TO HOLD THE HTML/CSS WHITEBOARD
           ========================= */}
        {showBoard && (
          <g className="animate-[fadeInScale_320ms_cubic-bezier(0.22,1,0.36,1)_forwards]">
            <path d="M 68 164 Q -12 198 -68 242" fill="none" stroke="#3C1605" strokeWidth="12" strokeLinecap="round" />
            <path d="M 68 164 Q -12 198 -68 242" fill="none" stroke="#ED6B19" strokeWidth="7.5" strokeLinecap="round" />
            <path d="M 252 164 Q 332 198 388 242" fill="none" stroke="#3C1605" strokeWidth="12" strokeLinecap="round" />
            <path d="M 252 164 Q 332 198 388 242" fill="none" stroke="#ED6B19" strokeWidth="7.5" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}
