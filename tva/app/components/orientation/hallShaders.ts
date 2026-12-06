export const SKY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uDawn;
  uniform float uHallLight;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    float y = clamp(vUv.y, 0.0, 1.0);

    // dawn = 0: deep atmospheric slate sky with subtle horizon haze
    float cloud = noise(vec2(vUv.x * 3.2 + uTime * 0.03, vUv.y * 4.5 - uTime * 0.02));
    vec3 greyTop = vec3(0.055, 0.065, 0.085);
    vec3 greyHorizon = vec3(0.145, 0.165, 0.205);
    vec3 monoSky = mix(greyHorizon, greyTop, pow(y, 0.68)) + (cloud - 0.5) * 0.025;

    // dawn = 1: #1a0f06 (top) > #7a4a1c (mid) > #ffcf80 (horizon) + soft drifting timeline glow
    vec3 colBot = vec3(0.950, 0.720, 0.390);
    vec3 colMid = vec3(0.420, 0.245, 0.095);
    vec3 colTop = vec3(0.085, 0.048, 0.020);
    vec3 dawnGrad = y < 0.36
      ? mix(colBot, colMid, y / 0.36)
      : mix(colMid, colTop, (y - 0.36) / 0.64);

    float streakCoord = vUv.x * 2.4 - uTime * 0.04;
    float streakA = exp(-pow((y - 0.28 - 0.04 * sin(streakCoord * 1.8)) * 14.0, 2.0));
    dawnGrad += vec3(1.0, 0.84, 0.50) * (streakA * 0.08);

    vec3 finalCol = mix(monoSky, dawnGrad, clamp(uDawn, 0.0, 1.0));
    finalCol *= (0.48 + 0.42 * clamp(uHallLight, 0.0, 1.0));

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export const SHAFT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHAFT_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uDawn;
  uniform float uHallLight;
  uniform float uWarm;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    float edgeX = pow(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 3.4);
    float falloffZ = pow(clamp(vUv.y, 0.0, 1.0), 1.8) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
    float beamNoise = 0.82 + 0.18 * noise(vec2(vUv.x * 4.0 + uTime * 0.03, vUv.y * 2.0 - uTime * 0.04));

    vec3 coolCol = vec3(0.36, 0.40, 0.48);
    vec3 warmCol = vec3(0.95, 0.72, 0.36);
    vec3 col = mix(coolCol, warmCol, clamp(uWarm * 0.35 + uDawn * 0.65, 0.0, 1.0));

    float alpha = edgeX * falloffZ * beamNoise * mix(0.022, 0.065, clamp(uDawn * 0.75 + uHallLight * 0.25, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.085));
  }
`;

export const BAY_WALL_VERTEX = /* glsl */ `
  attribute float aGlyphIndex;
  attribute float aLit;
  varying vec2 vUv;
  varying float vGlyphIndex;
  varying float vLit;

  void main() {
    vUv = uv;
    vGlyphIndex = aGlyphIndex;
    vLit = aLit;
    vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const BAY_WALL_FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uChroma;
  uniform float uWarm;
  uniform float uGoldPower;
  varying vec2 vUv;
  varying float vGlyphIndex;
  varying float vLit;

  void main() {
    float idx = floor(vGlyphIndex + 0.5);
    float colIdx = mod(idx, 4.0);
    float rowIdx = floor(idx / 4.0);
    vec2 tileUv = vec2(
      (colIdx + vUv.x) * 0.25,
      1.0 - (rowIdx + (1.0 - vUv.y)) * 0.5
    );
    vec4 tex = texture2D(uAtlas, tileUv);

    vec3 unlitCol = vec3(0.08, 0.07, 0.06);
    vec3 litGrey = vec3(0.55, 0.50, 0.42);
    vec3 litAmber = vec3(1.00, 0.71, 0.22);
    vec3 tintCol = mix(litGrey, litAmber, clamp(uChroma * 0.65 + uWarm * 0.35, 0.0, 1.0));

    float glow = (0.14 + 0.86 * clamp(vLit, 0.0, 1.0)) * (0.65 + 0.45 * uGoldPower);
    vec3 finalCol = mix(unlitCol, tintCol * (0.35 + 1.1 * tex.rgb), glow);

    // Subtle recessed arch edge darkening
    float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) *
                 smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
    finalCol *= (0.45 + 0.55 * edge);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export const FLAP_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FLAP_FRAGMENT = /* glsl */ `
  uniform sampler2D uDigitAtlas;
  uniform float uDigit;
  uniform float uHalf; // 0 = top half (vUv 0.5..1), 1 = bottom half (vUv 0..0.5)
  uniform float uFlipInvert;
  uniform float uChroma;
  uniform float uAccentLime;
  varying vec2 vUv;

  void main() {
    float idx = mod(floor(uDigit + 0.5), 10.0);
    float colIdx = mod(idx, 5.0);
    float rowIdx = floor(idx / 5.0);

    float vy = uFlipInvert > 0.5 ? (1.0 - vUv.y) : vUv.y;
    float localY = uHalf < 0.5
      ? mix(0.5, 1.0, vy)
      : mix(0.0, 0.5, vy);

    vec2 tileUv = vec2(
      (colIdx + vUv.x) * 0.2,
      1.0 - (rowIdx + (1.0 - localY)) * 0.5
    );
    vec4 tex = texture2D(uDigitAtlas, tileUv);

    vec3 bg = vec3(0.038, 0.028, 0.020);
    vec3 digitWarm = mix(vec3(0.82, 0.70, 0.44), vec3(0.98, 0.80, 0.38), uChroma);
    vec3 digitLime = vec3(0.718, 0.961, 0.212);
    vec3 digitCol = mix(digitWarm, digitLime, clamp(uAccentLime, 0.0, 1.0));

    vec3 col = mix(bg, digitCol * 1.15, tex.r);
    // Thin dark mechanical split gap along seam
    float seamDist = uHalf < 0.5 ? vy : (1.0 - vy);
    col *= smoothstep(0.0, 0.05, seamDist);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const HOLOGRAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const HOLOGRAM_FRAGMENT = /* glsl */ `
  uniform sampler2D uScreenTex;
  uniform vec3 uHandPos;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float distToHand = distance(vWorldPos, uHandPos);
    float handInfluence = 1.0 - smoothstep(0.0, 0.5, distToHand);
    float ripple = sin(distToHand * 28.0 - uTime * 8.0) * 0.012 * handInfluence;

    vec2 uv = clamp(vUv + vec2(ripple, ripple * 0.5), 0.002, 0.998);
    vec4 tex = texture2D(uScreenTex, uv);

    float scanline = 0.88 + 0.12 * sin(vUv.y * 180.0 + uTime * 3.0);
    vec3 col = tex.rgb * scanline;
    col += vec3(0.718, 0.961, 0.212) * handInfluence * 0.35;

    float edgeFade = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x) *
                     smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
    gl_FragColor = vec4(col, tex.a * edgeFade * uOpacity);
  }
`;

export const RIM_NUMERAL_VERTEX = /* glsl */ `
  attribute float aHourIndex;
  varying vec2 vUv;
  varying float vHourIndex;
  void main() {
    vUv = uv;
    vHourIndex = aHourIndex;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

export const RIM_NUMERAL_FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uGoldPower;
  varying vec2 vUv;
  varying float vHourIndex;
  void main() {
    float idx = floor(vHourIndex + 0.5);
    float colIdx = mod(idx, 6.0);
    float rowIdx = floor(idx / 6.0);
    vec2 tileUv = vec2(
      (colIdx + vUv.x) / 6.0,
      1.0 - (rowIdx + (1.0 - vUv.y)) * 0.25
    );
    vec4 tex = texture2D(uAtlas, tileUv);
    if (tex.a < 0.05) discard;
    vec3 col = tex.rgb * (0.7 + 0.5 * uGoldPower);
    gl_FragColor = vec4(col, tex.a);
  }
`;

export const BLOOM_VEIN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const BLOOM_VEIN_FRAGMENT = /* glsl */ `
  uniform float uEnergy;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float act = clamp(uEnergy, 0.0, 1.0);
    if (act <= 0.01 || vUv.y > act) discard;

    float pulse = 0.72 + 0.28 * sin(vUv.y * 12.0 - uTime * 3.8);
    float head = exp(-pow((act - vUv.y) * 16.0, 2.0));
    float tipAccent = smoothstep(0.82, 0.96, vUv.y);

    vec3 amber = vec3(1.0, 0.72, 0.22);
    vec3 hotGold = vec3(1.0, 0.94, 0.72);
    vec3 lime = vec3(0.718, 0.961, 0.212);

    vec3 baseCol = mix(amber, lime, tipAccent * 0.55);
    vec3 col = mix(baseCol * pulse, hotGold * 1.35, head * 0.85);
    float edgeFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);

    gl_FragColor = vec4(col, clamp((0.65 + 0.35 * head) * edgeFade, 0.0, 1.0));
  }
`;

export const INFINITY_RIBBON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const INFINITY_RIBBON_FRAGMENT = /* glsl */ `
  uniform float uGrow;
  uniform float uFlowTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    float g = clamp(uGrow, 0.0, 1.0);
    if (g <= 0.005 || vUv.x > g) discard;

    // Cross-width ribbon glow profile (hot narrow core + softer luminous skirt)
    float distAcross = abs(vUv.y - 0.5) * 2.0;
    float coreMask = smoothstep(0.45, 0.0, distAcross);
    float auraMask = pow(smoothstep(1.0, 0.0, distAcross), 1.65);

    // Subtle traveling energy pulses around the continuous orbital loop
    float flow = fract(vUv.x - uFlowTime * 0.19);
    float waveA = exp(-pow((flow - 0.5) * 9.0, 2.0));
    float flowB = fract(vUv.x - uFlowTime * 0.19 + 0.5);
    float waveB = exp(-pow((flowB - 0.5) * 9.0, 2.0));
    float dualPulse = max(waveA, waveB);

    // Growing comet front before loop seals at 1.0
    float comet = (1.0 - smoothstep(0.95, 1.0, g)) * exp(-pow((g - vUv.x) * 24.0, 2.0));

    vec3 gold = vec3(1.00, 0.74, 0.24);
    vec3 limeHint = vec3(0.76, 0.96, 0.36);
    vec3 whiteHot = vec3(1.00, 0.96, 0.82);

    vec3 col = mix(gold, limeHint, 0.18 * dualPulse);
    col = mix(col, whiteHot, clamp(coreMask * 0.72 + dualPulse * 0.35 + comet, 0.0, 1.0));
    col *= (0.78 + 0.48 * dualPulse + 0.9 * comet) * uIntensity;

    float alpha = (auraMask * 0.62 + coreMask * 0.38) * smoothstep(0.0, 0.04, g);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

export const INFINITY_PARTICLE_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * (340.0 / max(1.0, -mvPos.z)), 2.0, 18.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const INFINITY_PARTICLE_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.01) discard;
    float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
    if (d > 1.0) discard;
    float radial = pow(1.0 - d, 2.2);
    vec3 col = mix(vec3(1.0, 0.76, 0.28), vec3(1.0, 0.96, 0.82), radial);
    gl_FragColor = vec4(col * 1.25, radial * vAlpha);
  }
`;
