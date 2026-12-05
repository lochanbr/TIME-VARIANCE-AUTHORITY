import * as THREE from "three";

export const LOOM_CORE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const LOOM_CORE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIgnite;
  uniform float uLimePulse;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec3(0.13, 0.27, 0.19);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.3);
    float swirl = fbm(vLocalPos * 2.1 + vec3(uTime * 0.35, -uTime * 0.28, uTime * 0.22));

    vec3 hotCore = vec3(1.0, 0.953, 0.769);  // #FFF3C4
    vec3 amber = vec3(1.0, 0.710, 0.180);    // #FFB52E
    vec3 bronze = vec3(0.541, 0.353, 0.169); // #8A5A2B
    vec3 lime = vec3(0.718, 0.961, 0.212);   // #B7F536

    vec3 col = mix(hotCore, amber, clamp(swirl * 0.95, 0.0, 1.0));
    col = mix(col, bronze * 0.65, fresnel * 0.85);
    col += lime * uLimePulse * (0.45 + fresnel * 0.7);
    col *= (1.15 + swirl * 0.35) * uIgnite;

    gl_FragColor = vec4(col, clamp(uIgnite, 0.0, 1.0));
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
  uniform float uEnableNoise;
  uniform float uIntensity;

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
    // vUv.y: 0 near camera, 1 at Loom core
    float u = 1.0 - vUv.y;
    float baseAlpha = pow(max(1.0 - u, 0.0), 2.0) * 0.10 * uIntensity;
    float n = uEnableNoise > 0.5
      ? 0.72 + 0.38 * noise(vec2(vUv.x * 6.0 + uTime * 0.08, vUv.y * 3.5 - uTime * 0.14))
      : 1.0;

    vec3 col = mix(vec3(0.96, 0.77, 0.37), vec3(1.0, 0.90, 0.65), 1.0 - u);
    gl_FragColor = vec4(col, clamp(baseAlpha * n, 0.0, 0.14));
  }
`;

export const THREAD_VERTEX = /* glsl */ `
  attribute float aProgress;
  attribute float aSide;
  attribute vec3 aPrevPos;
  attribute vec3 aNextPos;

  uniform float uWidth;
  uniform float uReveal;

  varying float vProgress;
  varying float vSide;
  varying float vVisible;

  void main() {
    vProgress = aProgress;
    vSide = aSide;
    vVisible = step(aProgress, uReveal);

    vec4 mvCur = modelViewMatrix * vec4(position, 1.0);
    vec4 mvPrev = modelViewMatrix * vec4(aPrevPos, 1.0);
    vec4 mvNext = modelViewMatrix * vec4(aNextPos, 1.0);

    vec2 dir = normalize(mvNext.xy - mvPrev.xy + vec2(0.0001));
    vec2 perp = vec2(-dir.y, dir.x);

    mvCur.xy += perp * aSide * uWidth;
    gl_Position = projectionMatrix * mvCur;
  }
`;

export const THREAD_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uPulseColor;
  uniform float uPulseU;
  uniform float uHot;
  uniform float uAlpha;

  varying float vProgress;
  varying float vSide;
  varying float vVisible;

  void main() {
    if (vVisible < 0.5 || uAlpha <= 0.005) discard;

    float edge = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
    float endFade = smoothstep(0.0, 0.14, vProgress);
    float pulseDist = abs(vProgress - uPulseU);
    float pulseGlow = exp(-pulseDist * pulseDist * 85.0);

    vec3 col = mix(uColor, uPulseColor, clamp(pulseGlow * 0.9 + uHot * 0.35, 0.0, 1.0));
    col *= (1.0 + uHot * 0.75 + pulseGlow * 1.4);

    float alpha = edge * endFade * uAlpha * (0.42 + uHot * 0.48 + pulseGlow * 0.4);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

export const WINDOW_VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vUv;
  varying vec3 vObjViewDir;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vec3 camObjPos = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    vObjViewDir = normalize(camObjPos - position);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

export const WINDOW_FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>

  uniform sampler2D uMap;
  uniform float uLoaded;
  uniform float uHover;
  uniform float uDim;
  uniform float uOpen;
  uniform float uPrune;
  uniform float uAlpha;
  uniform float uPulse;
  uniform vec3 uTint;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vObjViewDir;

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash2(i);
    float b = hash2(i + vec2(1.0, 0.0));
    float c = hash2(i + vec2(0.0, 1.0));
    float d = hash2(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    // Parallax offset proportional to hover / open state
    vec3 v = normalize(vObjViewDir);
    vec2 par = (v.xy / max(abs(v.z), 0.25)) * (0.03 + 0.05 * uOpen + 0.015 * uHover);
    vec2 uv = (vUv - 0.5) / 1.10 + 0.5 - par;
    uv = clamp(uv, 0.005, 0.995);

    // Unloaded state: warm dark plate with soft tint aura, then 0.6 s fade on load
    vec3 placeholder = mix(vec3(0.03, 0.025, 0.02), uTint * 0.22, 1.0 - smoothstep(0.0, 0.75, distance(vUv, vec2(0.5))));
    vec3 texCol = texture2D(uMap, uv).rgb;
    vec3 col = mix(placeholder, texCol, uLoaded);

    // Shared archival grade
    col = mix(col, col * vec3(1.08, 0.98, 0.86), 0.18);
    col = col * 0.94 + 0.03;

    // Vignette & 6% recessed edge shadow
    col *= 1.0 - smoothstep(0.45, 0.95, distance(vUv, vec2(0.5))) * 0.55;
    float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    col *= smoothstep(0.0, 0.06, edgeDist) * 0.65 + 0.35;

    // Soft glass streak shifting with view angle (<= 6%)
    float streakCoord = (vUv.x * 0.7 + vUv.y * 0.55) + v.x * 0.25;
    float streak = smoothstep(0.42, 0.50, streakCoord) * (1.0 - smoothstep(0.50, 0.58, streakCoord));
    col += mix(vec3(1.0, 0.96, 0.88), uTint, 0.45) * streak * 0.06;

    // Hover lift & neighbor dimming & pulse glints
    col *= (1.0 + 0.25 * uHover + 0.12 * uPulse) * mix(1.0, 0.55, uDim);

    // Prune dissolve with --ember (#FF7A1A) burning boundary
    float n = noise2(vUv * 11.0 + vec2(uTime * 0.1, 0.0));
    float pruneEdge = smoothstep(uPrune - 0.10, uPrune, n);
    if (uPrune > 0.001 && n < uPrune - 0.10) {
      discard;
    }
    vec3 emberCol = vec3(1.0, 0.478, 0.102);
    float edgeBand = uPrune > 0.001 ? (1.0 - pruneEdge) : 0.0;
    col = mix(col, emberCol * 2.2, edgeBand);

    float outAlpha = uAlpha * (uPrune > 0.001 ? clamp(1.0 - uPrune * 0.35, 0.0, 1.0) : 1.0);
    gl_FragColor = vec4(col, outAlpha);
    #include <fog_fragment>
  }
`;

export function createWindowShaderMaterial(
  tintHex: string,
  placeholderTex: THREE.Texture,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WINDOW_VERTEX,
    fragmentShader: WINDOW_FRAGMENT,
    transparent: true,
    depthWrite: true,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uMap: { value: placeholderTex },
        uLoaded: { value: 0 },
        uHover: { value: 0 },
        uDim: { value: 0 },
        uOpen: { value: 0 },
        uPrune: { value: 0 },
        uAlpha: { value: 0 },
        uPulse: { value: 0 },
        uTint: { value: new THREE.Color(tintHex) },
        uTime: { value: 0 },
      },
    ]),
  });
}
