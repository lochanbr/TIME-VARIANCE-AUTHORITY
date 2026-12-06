import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {
  BAY_GLYPHS,
  BLOOM_BLADE_COUNT,
  HALL_LAYOUT,
  WORLD_STATE_START,
  type BayGlyphKind,
  type WorldAtmosphereState,
} from "./orientation.config";
import {
  createAllHourNumeralsAtlas,
  createBayGlyphAtlas,
  createDeferredCardTexture,
  createFloorGlowTexture,
  createGoldBayPlateTexture,
  createSplitFlapDigitAtlas,
  drawHologramCanvas,
  drawUndoneCounterCanvas,
  type HologramScreenState,
} from "./hallAtlases";
import {
  BAY_WALL_FRAGMENT,
  BAY_WALL_VERTEX,
  BLOOM_VEIN_FRAGMENT,
  BLOOM_VEIN_VERTEX,
  FLAP_FRAGMENT,
  FLAP_VERTEX,
  HOLOGRAM_FRAGMENT,
  HOLOGRAM_VERTEX,
  INFINITY_PARTICLE_FRAGMENT,
  INFINITY_PARTICLE_VERTEX,
  INFINITY_RIBBON_FRAGMENT,
  INFINITY_RIBBON_VERTEX,
  RIM_NUMERAL_FRAGMENT,
  RIM_NUMERAL_VERTEX,
  SHAFT_FRAGMENT,
  SHAFT_VERTEX,
  SKY_FRAGMENT,
  SKY_VERTEX,
} from "./hallShaders";

const GLYPH_TO_INDEX: Record<BayGlyphKind, number> = {
  SLEEP: 0,
  MEAL: 1,
  COMMUTE: 2,
  WORK: 3,
  CHORES: 4,
  STUDY: 5,
};

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return x - Math.floor(x);
}

export type HallQualityTier = "high" | "mid" | "low";

export interface HallQualityProfile {
  tier: HallQualityTier;
  dprCap: number;
  enableBloom: boolean;
  enableShafts: boolean;
  dustCount: number;
  isMobile: boolean;
  isPortrait: boolean;
}

export function detectHallQuality(w: number, h: number): HallQualityProfile {
  const isMobile = w < 700;
  const isPortrait = h > w;
  if (isMobile) {
    return {
      tier: "mid",
      dprCap: 1.5,
      enableBloom: false,
      enableShafts: true,
      dustCount: 300,
      isMobile: true,
      isPortrait,
    };
  }
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 8 : 8;
  const mem =
    typeof navigator !== "undefined"
      ? (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
      : 8;
  if (cores <= 4 || mem <= 4) {
    return {
      tier: "mid",
      dprCap: 1.5,
      enableBloom: false,
      enableShafts: true,
      dustCount: 300,
      isMobile: false,
      isPortrait,
    };
  }
  return {
    tier: "high",
    dprCap: 2.0,
    enableBloom: true,
    enableShafts: true,
    dustCount: 600,
    isMobile: false,
    isPortrait,
  };
}

interface FlapDigitUnit {
  topMat: THREE.ShaderMaterial;
  botMat: THREE.ShaderMaterial;
  flapMat: THREE.ShaderMaterial;
  flapPivot: THREE.Group;
  currentVal: number;
}

export class HallScene {
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private resizeObserver: ResizeObserver | null = null;

  public quality: HallQualityProfile;
  private disposed = false;
  private contextLost = false;
  private contextLostCb: (() => void) | null = null;
  private boundContextLost: ((e: Event) => void) | null = null;

  // Performance adaptive monitor
  private frameAccumMs = 0;
  private frameSampleCount = 0;

  // Disposal registries (strictly owned ONLY by Orientation)
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];
  private envTarget: THREE.WebGLRenderTarget | null = null;

  // Required 11 scene groups
  public readonly grpArchitecture = new THREE.Group();
  public readonly grpChronometer = new THREE.Group();
  public readonly grpConsole = new THREE.Group();
  public readonly grpTube = new THREE.Group();
  public readonly grpPile = new THREE.Group();
  public readonly grpGantry = new THREE.Group();
  public readonly grpGoldBay = new THREE.Group();
  public readonly grpBloom = new THREE.Group();
  public readonly grpInfinity = new THREE.Group();
  public readonly grpWindows = new THREE.Group();
  public readonly grpDust = new THREE.Group();

  // Lights
  private coreLight: THREE.PointLight | null = null;
  private fillLight: THREE.PointLight | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private ambientLight: THREE.AmbientLight | null = null;
  private infinityLight: THREE.PointLight | null = null;

  // Shared materials / uniforms / interactive handles
  private skyMat: THREE.ShaderMaterial | null = null;
  private shaftMat: THREE.ShaderMaterial | null = null;
  private bayWallMat: THREE.ShaderMaterial | null = null;
  private numeralMat: THREE.ShaderMaterial | null = null;
  private hologramMat: THREE.ShaderMaterial | null = null;
  private hologramCanvas: HTMLCanvasElement | null = null;
  private hologramTex: THREE.CanvasTexture | null = null;
  private currentHoloState: HologramScreenState = "REQUEST";
  private undoneCanvas: HTMLCanvasElement | null = null;
  private undoneTex: THREE.CanvasTexture | null = null;
  private undoneCount = 12;

  private bayShellInst: THREE.InstancedMesh | null = null;
  private bayWallInst: THREE.InstancedMesh | null = null;
  private lampInst: THREE.InstancedMesh | null = null;
  private numeralInst: THREE.InstancedMesh | null = null;
  private floorTicksInst: THREE.InstancedMesh | null = null;
  private floorGoldTick: THREE.Mesh | null = null;
  private floorGlowMat: THREE.MeshBasicMaterial | null = null;

  private bayLitAttr: THREE.InstancedBufferAttribute | null = null;
  private outerGearMesh: THREE.Group | null = null;
  private innerGearMesh: THREE.Group | null = null;
  private handPivot: THREE.Group | null = null;
  private coreDigits: [FlapDigitUnit, FlapDigitUnit] | null = null;
  private energyRingMesh: THREE.Mesh | null = null;

  // Gantry + Gold Bay handles
  private hatchIrisBlades: THREE.Mesh[] = [];
  private carriageGroup: THREE.Group | null = null;
  private lockPins: THREE.Mesh[] = [];
  private goldTickInst: THREE.InstancedMesh | null = null;
  private goldBayRoot: THREE.Group | null = null;
  private trunkMesh: THREE.Mesh | null = null;

  // Console handles
  private leverPivot: THREE.Group | null = null;
  private keyInst: THREE.InstancedMesh | null = null;

  // Tube / Pile / Cards
  private cardInst: THREE.InstancedMesh | null = null;
  private flyingCardMesh: THREE.Mesh | null = null;
  private stampArmPivot: THREE.Group | null = null;
  private tubeCurve: THREE.CatmullRomCurve3 | null = null;
  private moundTransforms: { pos: THREE.Vector3; rot: THREE.Euler }[] = [];

  // Temporal Bloom (10 articulated mechanical blades + anticipation embers)
  private bloomBlades: {
    armPivot: THREE.Group;
    telescopicVane: THREE.Group;
    wingLeft: THREE.Mesh;
    wingRight: THREE.Mesh;
    veinMat: THREE.ShaderMaterial;
    limePip: THREE.Mesh;
  }[] = [];
  private bloomCoreEmbers: THREE.Points | null = null;
  private bloomEmberMat: THREE.ShaderMaterial | null = null;

  // Temporal Infinity (3D figure-8 energy ribbon + continuous orbital particles)
  private infinityCurve: THREE.CatmullRomCurve3 | null = null;
  private infinityCoreMat: THREE.ShaderMaterial | null = null;
  private infinityAuraMat: THREE.ShaderMaterial | null = null;
  private infinityParticlesPos: Float32Array | null = null;
  private infinityParticlesAlpha: Float32Array | null = null;
  private infinityParticlesBaseU: Float32Array | null = null;
  private infinityParticlesSpeed: Float32Array | null = null;
  private infinityParticlesPosAttr: THREE.BufferAttribute | null = null;
  private infinityParticlesAlphaAttr: THREE.BufferAttribute | null = null;
  private infinityParticleCount = 0;

  // Reusable math scratch (zero per-frame allocations)
  private readonly tmpMat4 = new THREE.Matrix4();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpEuler = new THREE.Euler();
  private readonly tmpScale = new THREE.Vector3();
  private readonly tmpCol = new THREE.Color();
  private readonly lookAtVec = new THREE.Vector3(0, 10.2, -26);

  private bronzeMat: THREE.MeshStandardMaterial | null = null;
  private bronzeDarkMat: THREE.MeshStandardMaterial | null = null;
  private goldMat: THREE.MeshStandardMaterial | null = null;
  private basaltMat: THREE.MeshStandardMaterial | null = null;

  constructor() {
    const w = typeof window !== "undefined" ? window.innerWidth : 1440;
    const h = typeof window !== "undefined" ? window.innerHeight : 900;
    this.quality = detectHallQuality(w, h);

    this.grpArchitecture.name = "Architecture";
    this.grpChronometer.name = "Chronometer";
    this.grpConsole.name = "Console";
    this.grpTube.name = "Tube";
    this.grpPile.name = "Pile";
    this.grpGantry.name = "Gantry";
    this.grpGoldBay.name = "GoldBay";
    this.grpBloom.name = "TemporalBloom";
    this.grpInfinity.name = "TemporalInfinity";
    this.grpWindows.name = "Windows";
    this.grpDust.name = "Dust";
  }

  public onContextLost(cb: () => void): void {
    this.contextLostCb = cb;
  }

  public getRendererMemoryInfo(): THREE.WebGLInfo["memory"] | null {
    return this.renderer?.info.memory ?? null;
  }

  public getCamera(): THREE.PerspectiveCamera | null {
    return this.camera;
  }

  public projectWorldToScreen(
    worldPos: THREE.Vector3,
    outPx: { x: number; y: number },
  ): boolean {
    if (!this.camera || !this.container) return false;
    this.tmpPos.copy(worldPos).project(this.camera);
    const inFront = this.tmpPos.z < 1;
    outPx.x = (this.tmpPos.x * 0.5 + 0.5) * this.container.clientWidth;
    outPx.y = (-this.tmpPos.y * 0.5 + 0.5) * this.container.clientHeight;
    return inFront;
  }

  public init(container: HTMLElement): boolean {
    if (this.disposed) return false;
    this.container = container;

    const w = Math.max(
      1,
      container.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 1440),
    );
    const h = Math.max(
      1,
      container.clientHeight || (typeof window !== "undefined" ? window.innerHeight : 900),
    );
    this.quality = detectHallQuality(w, h);

    const canvas = document.createElement("canvas");
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);
    this.canvas = canvas;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch (err) {
      console.error("[HallScene] WebGLRenderer init failed:", err);
      this.dispose();
      this.contextLostCb?.();
      return false;
    }

    try {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.dprCap));
      renderer.setSize(w, h, false);
      this.renderer = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050403);
      scene.fog = new THREE.FogExp2(0x050403, 0.011);
      this.scene = scene;

      const baseFov = this.quality.isMobile ? 56 : w < 1100 ? 44 : 40;
      const camera = new THREE.PerspectiveCamera(baseFov, w / h, 0.2, 160);
      camera.position.set(-0.6, 4.0, -4.5);
      camera.lookAt(0, 9.0, -26);
      this.camera = camera;

      if (this.quality.enableBloom) {
        const composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(
          new THREE.Vector2(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5))),
          0.3,
          0.55,
          0.9,
        );
        composer.addPass(bloom);
        this.composer = composer;
        this.bloomPass = bloom;
      }

      this.buildSharedMaterials(renderer);
      this.buildLights(scene);

      scene.add(
        this.grpArchitecture,
        this.grpWindows,
        this.grpChronometer,
        this.grpConsole,
        this.grpTube,
        this.grpPile,
        this.grpGantry,
        this.grpGoldBay,
        this.grpBloom,
        this.grpInfinity,
        this.grpDust,
      );

      this.buildArchitecture();
      this.buildWindowsAndShafts();
      this.buildChronometer();
      this.buildConsole();
      this.buildTubeAndPile();
      this.buildGantryAndGoldBay();
      this.buildTemporalBloom();
      this.buildTemporalInfinity();
      this.buildDust();

      this.applyAtmosphere(WORLD_STATE_START, 0);
      this.updateRingLayout(0);
      this.updateHandAngle(0);
      this.updateCoreDigits(24, 24, 0);

      renderer.compile(scene, camera);
      this.attachEvents(container, canvas);
      this.render();
      return true;
    } catch (err) {
      console.error("[HallScene] Setup error:", err);
      this.dispose();
      this.contextLostCb?.();
      return false;
    }
  }

  private buildSharedMaterials(renderer: THREE.WebGLRenderer): void {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b0806);
    const cardGeo = new THREE.PlaneGeometry(16, 6);
    const matA = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb52e).multiplyScalar(2.2), side: THREE.DoubleSide });
    const matB = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc48a3e).multiplyScalar(1.4), side: THREE.DoubleSide });
    const p1 = new THREE.Mesh(cardGeo, matA);
    p1.position.set(10, 8, -8);
    p1.lookAt(0, 0, 0);
    const p2 = new THREE.Mesh(cardGeo, matB);
    p2.position.set(-10, -4, 6);
    p2.lookAt(0, 0, 0);
    envScene.add(p1, p2);
    this.envTarget = pmrem.fromScene(envScene, 0.04);
    cardGeo.dispose();
    matA.dispose();
    matB.dispose();
    pmrem.dispose();

    const envMap = this.envTarget.texture;

    this.bronzeMat = new THREE.MeshStandardMaterial({
      color: 0x8a5a2b,
      metalness: 0.85,
      roughness: 0.38,
      envMap,
      envMapIntensity: 1.35,
    });
    this.bronzeDarkMat = new THREE.MeshStandardMaterial({
      color: 0x3b2812,
      metalness: 0.82,
      roughness: 0.44,
      envMap,
      envMapIntensity: 1.05,
    });
    this.goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5c45e,
      emissive: 0x6e4309,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.25,
      envMap,
      envMapIntensity: 1.5,
    });
    this.basaltMat = new THREE.MeshStandardMaterial({
      color: 0x0b0a09,
      metalness: 0.25,
      roughness: 0.28,
      envMap,
      envMapIntensity: 0.85,
    });

    this.materials.push(this.bronzeMat, this.bronzeDarkMat, this.goldMat, this.basaltMat);
  }

  private buildLights(scene: THREE.Scene): void {
    this.coreLight = new THREE.PointLight(0xffb52e, 72, 68, 1.65);
    this.coreLight.position.set(0, 10.2, -16.5);
    scene.add(this.coreLight);

    this.fillLight = new THREE.PointLight(0xf5c45e, 18, 38, 1.5);
    this.fillLight.position.set(2, 5.5, -2);
    scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xffcf80, 0.85);
    this.rimLight.position.set(-10, 18, -28);
    scene.add(this.rimLight);

    this.ambientLight = new THREE.AmbientLight(0x3b2812, 0.58);
    scene.add(this.ambientLight);

    this.infinityLight = new THREE.PointLight(0xffbf44, 0, 32, 1.45);
    this.infinityLight.position.set(0, 10.2, -23.5);
    scene.add(this.infinityLight);
  }

  private buildArchitecture(): void {
    if (!this.bronzeMat || !this.bronzeDarkMat || !this.basaltMat || !this.goldMat) return;

    // Obsidian basalt floor (y = 0, radius 34)
    const floorGeo = new THREE.CircleGeometry(HALL_LAYOUT.hallRadius, 64);
    floorGeo.rotateX(-Math.PI / 2);
    this.geometries.push(floorGeo);
    const floorMesh = new THREE.Mesh(floorGeo, this.basaltMat);
    this.grpArchitecture.add(floorMesh);

    // Subtle faked emissive floor glow under Chronometer
    const glowTex = createFloorGlowTexture();
    this.textures.push(glowTex);
    const glowGeo = new THREE.PlaneGeometry(18, 14);
    glowGeo.rotateX(-Math.PI / 2);
    this.geometries.push(glowGeo);
    this.floorGlowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.materials.push(this.floorGlowMat);
    const glowMesh = new THREE.Mesh(glowGeo, this.floorGlowMat);
    glowMesh.position.set(0, 0.02, -23.5);
    this.grpArchitecture.add(glowMesh);

    // Hour Strip inlay (z=+6 to z=-18, 1m wide, 24 tick bars at 1m pitch)
    const stripGeo = new THREE.PlaneGeometry(1.0, 24.5);
    stripGeo.rotateX(-Math.PI / 2);
    this.geometries.push(stripGeo);
    const stripMat = new THREE.MeshStandardMaterial({
      color: 0x16110b,
      roughness: 0.35,
      metalness: 0.65,
    });
    this.materials.push(stripMat);
    const stripMesh = new THREE.Mesh(stripGeo, stripMat);
    stripMesh.position.set(0, 0.015, -6);
    this.grpArchitecture.add(stripMesh);

    const tickGeo = new THREE.BoxGeometry(0.76, 0.02, 0.14);
    this.geometries.push(tickGeo);
    const tickMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.materials.push(tickMat);
    const floorTicks = new THREE.InstancedMesh(tickGeo, tickMat, 24);
    for (let i = 0; i < 24; i += 1) {
      this.tmpPos.set(0, 0.025, 5.5 - i * 1.0);
      this.tmpQuat.identity();
      this.tmpScale.set(1, 1, 1);
      this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      floorTicks.setMatrixAt(i, this.tmpMat4);
      floorTicks.setColorAt(i, this.tmpCol.setHex(0x8a5a2b));
    }
    floorTicks.instanceMatrix.needsUpdate = true;
    if (floorTicks.instanceColor) floorTicks.instanceColor.needsUpdate = true;
    this.grpArchitecture.add(floorTicks);
    this.floorTicksInst = floorTicks;

    // 25th gold floor tick at dial base (appears at lock)
    const goldTickGeo = new THREE.BoxGeometry(0.9, 0.03, 0.24);
    this.geometries.push(goldTickGeo);
    const goldTickMat = new THREE.MeshBasicMaterial({
      color: 0xf5c45e,
      transparent: true,
      opacity: 0,
    });
    this.materials.push(goldTickMat);
    const goldFloorTick = new THREE.Mesh(goldTickGeo, goldTickMat);
    goldFloorTick.position.set(0, 0.03, -18.8);
    this.grpArchitecture.add(goldFloorTick);
    this.floorGoldTick = goldFloorTick;

    // Cylindrical hall wall & dome ceiling (y = 28)
    const wallGeo = new THREE.CylinderGeometry(
      HALL_LAYOUT.hallRadius,
      HALL_LAYOUT.hallRadius,
      HALL_LAYOUT.hallHeight,
      48,
      1,
      true,
    );
    this.geometries.push(wallGeo);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x0b0806,
      roughness: 0.72,
      metalness: 0.25,
      side: THREE.BackSide,
    });
    this.materials.push(wallMat);
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(0, HALL_LAYOUT.hallHeight / 2, -6);
    this.grpArchitecture.add(wallMesh);

    const domeGeo = new THREE.SphereGeometry(
      HALL_LAYOUT.hallRadius,
      36,
      16,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2,
    );
    this.geometries.push(domeGeo);
    const domeMesh = new THREE.Mesh(domeGeo, wallMat);
    domeMesh.scale.set(1, 0.35, 1);
    domeMesh.position.set(0, 18, -6);
    this.grpArchitecture.add(domeMesh);

    // 16 Full-Height Wall Pilasters (skipping window openings) + Ceiling Vault Arches
    const pilasterGeo = new THREE.BoxGeometry(0.55, HALL_LAYOUT.hallHeight, 0.65);
    const domeRibGeo = new THREE.TorusGeometry(HALL_LAYOUT.hallRadius - 0.5, 0.28, 8, 48, Math.PI);
    this.geometries.push(pilasterGeo, domeRibGeo);
    const wallR = HALL_LAYOUT.hallRadius - 1.1;
    const winAngAbs = Math.atan2(17, 26.2); // Azimuth of x=±17, z=-32.2 from center (0,0,-6)
    for (let i = 0; i < HALL_LAYOUT.archRibCount; i += 1) {
      const ang = (i / HALL_LAYOUT.archRibCount) * Math.PI * 2;
      const dx = Math.sin(ang);
      const dz = Math.cos(ang);
      // Skip pilasters directly overlapping left/right window planes on back half (dz < 0)
      const az = Math.atan2(Math.abs(dx), -dz);
      if (dz < 0 && Math.abs(az - winAngAbs) < 0.22) continue;
      const pilaster = new THREE.Mesh(pilasterGeo, this.bronzeDarkMat);
      pilaster.position.set(dx * wallR, HALL_LAYOUT.hallHeight / 2, -6 + dz * wallR);
      pilaster.rotation.y = ang;
      this.grpArchitecture.add(pilaster);
    }
    for (let i = 0; i < 8; i += 1) {
      const arch = new THREE.Mesh(domeRibGeo, this.bronzeDarkMat);
      arch.position.set(0, 18, -6);
      arch.scale.set(1, 0.35, 1);
      arch.rotation.y = (i / 8) * Math.PI;
      this.grpArchitecture.add(arch);
    }

    // Ceiling Hatch Ring at (0, 27, -26), radius 1.6
    const hatchRingGeo = new THREE.TorusGeometry(HALL_LAYOUT.hatchRadius + 0.25, 0.28, 12, 48);
    hatchRingGeo.rotateX(Math.PI / 2);
    this.geometries.push(hatchRingGeo);
    const hatchRing = new THREE.Mesh(hatchRingGeo, this.bronzeMat);
    hatchRing.position.set(...HALL_LAYOUT.hatchCenter);
    this.grpArchitecture.add(hatchRing);
  }

  private buildWindowsAndShafts(): void {
    if (!this.bronzeDarkMat) return;

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uDawn: { value: 0 },
        uHallLight: { value: 0.5 },
      },
    });
    this.materials.push(this.skyMat);

    const skyGeo = new THREE.PlaneGeometry(5.6, 13.6);
    const frameGeo = new THREE.BoxGeometry(6.3, 14.3, 0.45);
    const mullionVGeo = new THREE.BoxGeometry(0.18, 13.8, 0.26);
    const mullionHGeo = new THREE.BoxGeometry(5.8, 0.2, 0.26);
    this.geometries.push(skyGeo, frameGeo, mullionVGeo, mullionHGeo);

    const shaftGeo = new THREE.CylinderGeometry(2.4, 5.6, 22, 20, 1, true);
    shaftGeo.rotateX(Math.PI / 2);
    this.geometries.push(shaftGeo);

    this.shaftMat = new THREE.ShaderMaterial({
      vertexShader: SHAFT_VERTEX,
      fragmentShader: SHAFT_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uDawn: { value: 0 },
        uHallLight: { value: 0.5 },
        uWarm: { value: 0.35 },
      },
    });
    this.materials.push(this.shaftMat);

    for (const xPos of [-17, 17]) {
      const winHolder = new THREE.Group();
      winHolder.position.set(xPos, 11.2, -31.8);
      winHolder.lookAt(0, 9.0, -6);

      const backing = new THREE.Mesh(frameGeo, this.bronzeDarkMat);
      backing.position.z = -0.26;
      winHolder.add(backing);

      const pane = new THREE.Mesh(skyGeo, this.skyMat);
      winHolder.add(pane);

      // Slotted architectural bronze mullions (3 vertical window bays x 4 tiers)
      for (const mx of [-2.85, -0.95, 0.95, 2.85]) {
        const barV = new THREE.Mesh(mullionVGeo, this.bronzeDarkMat);
        barV.position.set(mx, 0, 0.14);
        winHolder.add(barV);
      }
      for (const my of [-6.8, -2.3, 2.3, 6.8]) {
        const barH = new THREE.Mesh(mullionHGeo, this.bronzeDarkMat);
        barH.position.set(0, my, 0.14);
        winHolder.add(barH);
      }

      if (this.quality.enableShafts) {
        const shaft = new THREE.Mesh(shaftGeo, this.shaftMat);
        shaft.position.set(0, -1.8, 11.2);
        winHolder.add(shaft);
      }

      this.grpWindows.add(winHolder);
    }
  }

  private buildChronometer(): void {
    if (!this.bronzeMat || !this.bronzeDarkMat || !this.goldMat) return;
    this.grpChronometer.position.set(...HALL_LAYOUT.dialCenter);

    // Outer backing structural ring (r = 9.0)
    const rimTorusGeo = new THREE.TorusGeometry(8.95, 0.35, 12, 96);
    this.geometries.push(rimTorusGeo);
    const rimTorus = new THREE.Mesh(rimTorusGeo, this.bronzeDarkMat);
    rimTorus.position.z = -0.4;
    this.grpChronometer.add(rimTorus);

    // 24 Bays InstancedMesh (shell + backlit Path2D glyph wall)
    const bayShellGeo = new THREE.BoxGeometry(1.75, 2.75, 2.2);
    this.geometries.push(bayShellGeo);
    const bayShellInst = new THREE.InstancedMesh(bayShellGeo, this.bronzeMat, 24);
    this.grpChronometer.add(bayShellInst);
    this.bayShellInst = bayShellInst;

    const glyphAtlas = createBayGlyphAtlas();
    this.textures.push(glyphAtlas);

    const bayWallGeo = new THREE.PlaneGeometry(1.42, 2.38);
    const glyphIndices = new Float32Array(24);
    const litStates = new Float32Array(24);
    for (let i = 0; i < 24; i += 1) {
      glyphIndices[i] = GLYPH_TO_INDEX[BAY_GLYPHS[i]];
      litStates[i] = 0;
    }
    bayWallGeo.setAttribute("aGlyphIndex", new THREE.InstancedBufferAttribute(glyphIndices, 1));
    const litAttr = new THREE.InstancedBufferAttribute(litStates, 1);
    litAttr.setUsage(THREE.DynamicDrawUsage);
    bayWallGeo.setAttribute("aLit", litAttr);
    this.bayLitAttr = litAttr;
    this.geometries.push(bayWallGeo);

    this.bayWallMat = new THREE.ShaderMaterial({
      vertexShader: BAY_WALL_VERTEX,
      fragmentShader: BAY_WALL_FRAGMENT,
      uniforms: {
        uAtlas: { value: glyphAtlas },
        uChroma: { value: 0.45 },
        uWarm: { value: 0.35 },
        uGoldPower: { value: 0 },
      },
    });
    this.materials.push(this.bayWallMat);
    const bayWallInst = new THREE.InstancedMesh(bayWallGeo, this.bayWallMat, 24);
    this.grpChronometer.add(bayWallInst);
    this.bayWallInst = bayWallInst;

    // Outer lamp ring (r = 9.2): 24 amber + 1 25th lime lamp at index 24
    const lampGeo = new THREE.SphereGeometry(0.19, 10, 10);
    this.geometries.push(lampGeo);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    this.materials.push(lampMat);
    const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, 25);
    this.grpChronometer.add(lampInst);
    this.lampInst = lampInst;

    // Hour numerals 01..24 on rim (r = 8.75) in 1 single draw call
    const numAtlas = createAllHourNumeralsAtlas();
    this.textures.push(numAtlas);
    const numGeo = new THREE.PlaneGeometry(0.84, 0.42);
    const hourIndices = new Float32Array(24);
    for (let i = 0; i < 24; i += 1) hourIndices[i] = i;
    numGeo.setAttribute("aHourIndex", new THREE.InstancedBufferAttribute(hourIndices, 1));
    this.geometries.push(numGeo);

    this.numeralMat = new THREE.ShaderMaterial({
      vertexShader: RIM_NUMERAL_VERTEX,
      fragmentShader: RIM_NUMERAL_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uAtlas: { value: numAtlas },
        uGoldPower: { value: 0 },
      },
    });
    this.materials.push(this.numeralMat);
    const numInst = new THREE.InstancedMesh(numGeo, this.numeralMat, 24);
    this.grpChronometer.add(numInst);
    this.numeralInst = numInst;

    // Two mid counter-rotating gear rings (48 teeth r=5.0, 36 teeth r=3.6)
    const buildGear = (radius: number, teeth: number, z: number) => {
      const grp = new THREE.Group();
      grp.position.z = z;
      const ringGeo = new THREE.TorusGeometry(radius, 0.16, 10, 64);
      const toothGeo = new THREE.BoxGeometry(0.24, 0.34, 0.22);
      this.geometries.push(ringGeo, toothGeo);
      grp.add(new THREE.Mesh(ringGeo, this.bronzeMat!));
      const tInst = new THREE.InstancedMesh(toothGeo, this.bronzeDarkMat!, teeth);
      for (let i = 0; i < teeth; i += 1) {
        const ang = (i / teeth) * Math.PI * 2;
        this.tmpPos.set(Math.cos(ang) * (radius + 0.18), Math.sin(ang) * (radius + 0.18), 0);
        this.tmpEuler.set(0, 0, ang);
        this.tmpQuat.setFromEuler(this.tmpEuler);
        this.tmpScale.set(1, 1, 1);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        tInst.setMatrixAt(i, this.tmpMat4);
      }
      tInst.instanceMatrix.needsUpdate = true;
      grp.add(tInst);
      return grp;
    };

    this.outerGearMesh = buildGear(5.0, 48, 0.2);
    this.innerGearMesh = buildGear(3.6, 36, 0.45);
    this.grpChronometer.add(this.outerGearMesh, this.innerGearMesh);

    // Core Housing (radius 2.9) + Split-Flap 2-digit counter (2.1 x 3.2, 0.2 gap)
    const coreCasingGeo = new THREE.CylinderGeometry(2.9, 2.9, 1.4, 36);
    coreCasingGeo.rotateX(Math.PI / 2);
    this.geometries.push(coreCasingGeo);
    const coreCasing = new THREE.Mesh(coreCasingGeo, this.bronzeDarkMat);
    coreCasing.position.z = -0.15;
    this.grpChronometer.add(coreCasing);

    const coreRimGeo = new THREE.TorusGeometry(2.9, 0.18, 12, 48);
    this.geometries.push(coreRimGeo);
    const coreRim = new THREE.Mesh(coreRimGeo, this.bronzeMat);
    coreRim.position.z = 0.56;
    this.grpChronometer.add(coreRim);

    const digitAtlas = createSplitFlapDigitAtlas();
    this.textures.push(digitAtlas);

    const createDigitUnit = (offsetX: number): FlapDigitUnit => {
      const halfW = 1.98;
      const halfH = 1.44;
      const halfGeo = new THREE.PlaneGeometry(halfW, halfH);
      this.geometries.push(halfGeo);

      const makeMat = (halfVal: number) => {
        const m = new THREE.ShaderMaterial({
          vertexShader: FLAP_VERTEX,
          fragmentShader: FLAP_FRAGMENT,
          side: THREE.DoubleSide,
          uniforms: {
            uDigitAtlas: { value: digitAtlas },
            uDigit: { value: 2 },
            uHalf: { value: halfVal },
            uFlipInvert: { value: 0 },
            uChroma: { value: 0.45 },
            uAccentLime: { value: 0 },
          },
        });
        this.materials.push(m);
        return m;
      };

      const topMat = makeMat(0);
      const botMat = makeMat(1);
      const flapMat = makeMat(0);

      const unitGrp = new THREE.Group();
      unitGrp.position.set(offsetX, 0, 0.56);

      const topMesh = new THREE.Mesh(halfGeo, topMat);
      topMesh.position.y = halfH / 2 + 0.03;
      unitGrp.add(topMesh);

      const botMesh = new THREE.Mesh(halfGeo, botMat);
      botMesh.position.y = -halfH / 2 - 0.03;
      unitGrp.add(botMesh);

      const flapPivot = new THREE.Group();
      flapPivot.position.set(0, 0, 0.04);
      const flapMesh = new THREE.Mesh(halfGeo, flapMat);
      flapMesh.position.y = halfH / 2 + 0.03;
      flapPivot.add(flapMesh);
      unitGrp.add(flapPivot);

      this.grpChronometer.add(unitGrp);
      return { topMat, botMat, flapMat, flapPivot, currentVal: 2 };
    };

    this.coreDigits = [createDigitUnit(-1.12), createDigitUnit(1.12)];

    // Chronometer Hand (positioned at z=+2.16 so forward-swinging flaps clear cleanly behind it)
    const handPivot = new THREE.Group();
    handPivot.position.z = 2.16;
    const barGeo = new THREE.BoxGeometry(0.32, 5.65, 0.14);
    barGeo.translate(0, 2.55, 0);
    const tipGeo = new THREE.SphereGeometry(0.22, 12, 10);
    tipGeo.translate(0, 5.42, 0.08);
    this.geometries.push(barGeo, tipGeo);
    handPivot.add(new THREE.Mesh(barGeo, this.goldMat));
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xffb52e, toneMapped: false });
    this.materials.push(tipMat);
    handPivot.add(new THREE.Mesh(tipGeo, tipMat));
    this.grpChronometer.add(handPivot);
    this.handPivot = handPivot;

    // Expanding Energy Ring (thin razor-sharp pulse when lock & 25th flip triggers)
    const eGeo = new THREE.TorusGeometry(1.0, 0.015, 10, 72);
    this.geometries.push(eGeo);
    const eMat = new THREE.MeshBasicMaterial({
      color: 0xf5c45e,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.materials.push(eMat);
    const eMesh = new THREE.Mesh(eGeo, eMat);
    eMesh.position.z = 1.4;
    this.grpChronometer.add(eMesh);
    this.energyRingMesh = eMesh;
  }

  private buildConsole(): void {
    if (!this.bronzeMat || !this.bronzeDarkMat || !this.goldMat) return;
    this.grpConsole.position.set(...HALL_LAYOUT.consolePos);

    // Front faces M2 (2.8, 0, -9.6) rotated 20 deg toward camera
    const dirX = HALL_LAYOUT.marks.M2[0] - HALL_LAYOUT.consolePos[0];
    const dirZ = HALL_LAYOUT.marks.M2[2] - HALL_LAYOUT.consolePos[2];
    const yawToM2 = Math.atan2(dirX, dirZ);
    this.grpConsole.rotation.y = yawToM2 - (20 * Math.PI) / 180;

    // Bronze lectern 1.3m tall
    const pedGeo = new THREE.BoxGeometry(0.85, 1.25, 0.65);
    const deckGeo = new THREE.BoxGeometry(1.1, 0.14, 0.85);
    const slotGeo = new THREE.BoxGeometry(0.36, 0.05, 0.16);
    this.geometries.push(pedGeo, deckGeo, slotGeo);

    const ped = new THREE.Mesh(pedGeo, this.bronzeDarkMat);
    ped.position.y = 0.625;
    this.grpConsole.add(ped);

    const deck = new THREE.Mesh(deckGeo, this.bronzeMat);
    deck.position.set(0, 1.26, 0.05);
    deck.rotation.x = 0.32;
    this.grpConsole.add(deck);

    // Card intake slot
    const slotMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
    this.materials.push(slotMat);
    const slotMesh = new THREE.Mesh(slotGeo, slotMat);
    slotMesh.position.set(-0.28, 1.34, 0.25);
    slotMesh.rotation.x = 0.32;
    this.grpConsole.add(slotMesh);

    // 12 instanced console keys
    const keyGeo = new THREE.BoxGeometry(0.08, 0.04, 0.08);
    this.geometries.push(keyGeo);
    const keyMat = new THREE.MeshBasicMaterial({ color: 0xf5c45e });
    this.materials.push(keyMat);
    const keyInst = new THREE.InstancedMesh(keyGeo, keyMat, 12);
    for (let i = 0; i < 12; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      this.tmpPos.set(-0.08 + col * 0.13, 1.35 - row * 0.03, -0.08 + row * 0.12);
      this.tmpEuler.set(0.32, 0, 0);
      this.tmpQuat.setFromEuler(this.tmpEuler);
      this.tmpScale.set(1, 1, 1);
      this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      keyInst.setMatrixAt(i, this.tmpMat4);
    }
    keyInst.instanceMatrix.needsUpdate = true;
    this.grpConsole.add(keyInst);
    this.keyInst = keyInst;

    // Chunky override lever (handle height ~1.2m)
    const leverPivot = new THREE.Group();
    leverPivot.position.set(0.56, 1.05, 0.02);
    const armGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8);
    armGeo.translate(0, 0.19, 0);
    const handleGeo = new THREE.BoxGeometry(0.18, 0.07, 0.07);
    handleGeo.translate(0, 0.36, 0);
    this.geometries.push(armGeo, handleGeo);
    leverPivot.add(new THREE.Mesh(armGeo, this.bronzeMat));
    leverPivot.add(new THREE.Mesh(handleGeo, this.goldMat));
    leverPivot.rotation.x = -0.35;
    this.grpConsole.add(leverPivot);
    this.leverPivot = leverPivot;

    // Hologram screen 1.8m x 1.1m above console
    const holoCanvas = document.createElement("canvas");
    holoCanvas.width = 768;
    holoCanvas.height = 468;
    drawHologramCanvas(holoCanvas, "REQUEST");
    this.hologramCanvas = holoCanvas;
    const holoTex = new THREE.CanvasTexture(holoCanvas);
    holoTex.colorSpace = THREE.SRGBColorSpace;
    this.hologramTex = holoTex;
    this.textures.push(holoTex);

    const holoGeo = new THREE.PlaneGeometry(1.8, 1.1);
    this.geometries.push(holoGeo);
    this.hologramMat = new THREE.ShaderMaterial({
      vertexShader: HOLOGRAM_VERTEX,
      fragmentShader: HOLOGRAM_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uScreenTex: { value: holoTex },
        uHandPos: { value: new THREE.Vector3(2.8, 1.2, -9.6) },
        uTime: { value: 0 },
        uOpacity: { value: 0.92 },
      },
    });
    this.materials.push(this.hologramMat);
    const holoMesh = new THREE.Mesh(holoGeo, this.hologramMat);
    holoMesh.position.set(0, 2.28, -0.15);
    this.grpConsole.add(holoMesh);
  }

  private buildTubeAndPile(): void {
    if (!this.bronzeMat || !this.bronzeDarkMat) return;

    const pileX = 6.15;
    const pileZ = -10.55;

    // Swept brass/glass pneumatic curve from dial pedestal to deferred collection hopper
    const pStart = new THREE.Vector3(...HALL_LAYOUT.tubeStart);
    const pMid1 = new THREE.Vector3(4.8, 5.1, -19.2);
    const pMid2 = new THREE.Vector3(6.0, 4.1, -13.8);
    const pEnd = new THREE.Vector3(pileX, 1.45, pileZ - 0.15);
    const curve = new THREE.CatmullRomCurve3([pStart, pMid1, pMid2, pEnd]);
    this.tubeCurve = curve;

    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.22, 12, false);
    this.geometries.push(tubeGeo);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xf5c45e,
      roughness: 0.2,
      metalness: 0.15,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    this.materials.push(glassMat);
    this.grpTube.add(new THREE.Mesh(tubeGeo, glassMat));

    // Brass collar rings + DEFERRED stamp arm at mid-tube
    const collarGeo = new THREE.TorusGeometry(0.25, 0.04, 8, 20);
    this.geometries.push(collarGeo);
    for (const u of [0.1, 0.5, 0.92]) {
      const pt = curve.getPoint(u);
      const tan = curve.getTangent(u);
      const collar = new THREE.Mesh(collarGeo, this.bronzeMat);
      collar.position.copy(pt);
      collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      this.grpTube.add(collar);
    }

    const midPt = curve.getPoint(0.5);
    const stampPivot = new THREE.Group();
    stampPivot.position.set(midPt.x + 0.45, midPt.y + 0.15, midPt.z);
    const armGeo = new THREE.BoxGeometry(0.45, 0.12, 0.12);
    const headGeo = new THREE.BoxGeometry(0.18, 0.22, 0.18);
    headGeo.translate(-0.22, -0.1, 0);
    this.geometries.push(armGeo, headGeo);
    stampPivot.add(new THREE.Mesh(armGeo, this.bronzeMat));
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
    this.materials.push(emberMat);
    stampPivot.add(new THREE.Mesh(headGeo, emberMat));
    this.grpTube.add(stampPivot);
    this.stampArmPivot = stampPivot;

    // Collection Tray beside console (separated from main hologram sightline)
    const trayGeo = new THREE.CylinderGeometry(1.18, 1.32, 0.34, 24);
    this.geometries.push(trayGeo);
    const trayMesh = new THREE.Mesh(trayGeo, this.bronzeDarkMat);
    trayMesh.position.set(pileX, 0.17, pileZ);
    this.grpPile.add(trayMesh);

    // 12 Deferred Paper Cards InstancedMesh stacked clearly in tray
    const cardTex = createDeferredCardTexture();
    this.textures.push(cardTex);
    const cardGeo = new THREE.BoxGeometry(0.42, 0.028, 0.54);
    this.geometries.push(cardGeo);
    const cardMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      roughness: 0.65,
      metalness: 0.05,
    });
    this.materials.push(cardMat);
    const cardInst = new THREE.InstancedMesh(cardGeo, cardMat, 12);

    this.moundTransforms = [];
    for (let i = 0; i < 12; i += 1) {
      const ang = seededRandom(i + 10) * Math.PI * 2;
      const rad = seededRandom(i + 30) * 0.58;
      const layer = Math.floor(i / 3) * 0.075;
      const pos = new THREE.Vector3(
        pileX + Math.cos(ang) * rad,
        0.37 + layer,
        pileZ + Math.sin(ang) * rad,
      );
      const rot = new THREE.Euler(
        (seededRandom(i + 50) - 0.5) * 0.25,
        seededRandom(i + 70) * Math.PI * 2,
        (seededRandom(i + 90) - 0.5) * 0.25,
      );
      this.moundTransforms.push({ pos, rot });
      this.tmpQuat.setFromEuler(rot);
      this.tmpScale.set(1, 1, 1);
      this.tmpMat4.compose(pos, this.tmpQuat, this.tmpScale);
      cardInst.setMatrixAt(i, this.tmpMat4);
    }
    cardInst.instanceMatrix.needsUpdate = true;
    this.grpPile.add(cardInst);
    this.cardInst = cardInst;

    const flyingCard = new THREE.Mesh(cardGeo, cardMat);
    flyingCard.visible = false;
    this.grpTube.add(flyingCard);
    this.flyingCardMesh = flyingCard;

    // UNDONE // 0012 hologram sign positioned cleanly over tray to the right of main console
    const uCanvas = document.createElement("canvas");
    uCanvas.width = 512;
    uCanvas.height = 112;
    drawUndoneCounterCanvas(uCanvas, this.undoneCount);
    this.undoneCanvas = uCanvas;
    const uTex = new THREE.CanvasTexture(uCanvas);
    uTex.colorSpace = THREE.SRGBColorSpace;
    this.undoneTex = uTex;
    this.textures.push(uTex);

    const uGeo = new THREE.PlaneGeometry(1.45, 0.32);
    this.geometries.push(uGeo);
    const uMat = new THREE.MeshBasicMaterial({
      map: uTex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    this.materials.push(uMat);
    const uMesh = new THREE.Mesh(uGeo, uMat);
    uMesh.position.set(pileX, 1.05, pileZ);
    uMesh.lookAt(0, 1.2, 0);
    this.grpPile.add(uMesh);
  }

  private buildGantryAndGoldBay(): void {
    if (!this.bronzeMat || !this.bronzeDarkMat || !this.goldMat) return;

    // Ceiling Hatch Iris Blades at (0, 27, -26)
    const bladeGeo = new THREE.BoxGeometry(1.7, 0.14, 1.7);
    this.geometries.push(bladeGeo);
    this.hatchIrisBlades = [];
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, this.bronzeDarkMat);
      blade.position.set(
        HALL_LAYOUT.hatchCenter[0] + Math.cos(ang) * 0.75,
        HALL_LAYOUT.hatchCenter[1],
        HALL_LAYOUT.hatchCenter[2] + Math.sin(ang) * 0.75,
      );
      blade.rotation.y = ang;
      this.grpGantry.add(blade);
      this.hatchIrisBlades.push(blade);
    }

    // Bronze Gantry Carriage + 2 steel cables
    const carGrp = new THREE.Group();
    carGrp.position.set(0, 28.4, -26);
    const beamGeo = new THREE.BoxGeometry(2.6, 0.35, 1.2);
    const cableGeo = new THREE.CylinderGeometry(0.03, 0.03, 10, 6);
    this.geometries.push(beamGeo, cableGeo);
    carGrp.add(new THREE.Mesh(beamGeo, this.bronzeMat));
    for (const cx of [-0.9, 0.9]) {
      const cab = new THREE.Mesh(cableGeo, this.bronzeDarkMat);
      cab.position.set(cx, -5, 0);
      carGrp.add(cab);
    }
    this.grpGantry.add(carGrp);
    this.carriageGroup = carGrp;

    // 25th Gold Bay segment (initially parked at hatch y=27, descends to y=17.2)
    const bayRoot = new THREE.Group();
    bayRoot.position.set(0, 27.2, -26);

    const frameGeo = new THREE.BoxGeometry(1.9, 2.9, 2.35);
    const backWallGeo = new THREE.PlaneGeometry(1.55, 2.5);
    this.geometries.push(frameGeo, backWallGeo);
    bayRoot.add(new THREE.Mesh(frameGeo, this.goldMat));

    const goldGlowMat = new THREE.MeshBasicMaterial({ color: 0xa66b1a });
    this.materials.push(goldGlowMat);
    const wall = new THREE.Mesh(backWallGeo, goldGlowMat);
    wall.position.z = 1.19;
    bayRoot.add(wall);

    // +60:00 emblem plate (crisp gold on deep bronze background)
    const plateTex = createGoldBayPlateTexture();
    this.textures.push(plateTex);
    const plateGeo = new THREE.PlaneGeometry(1.52, 0.8);
    this.geometries.push(plateGeo);
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex, transparent: true });
    this.materials.push(plateMat);
    const plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.position.set(0, 0.16, 1.24);
    bayRoot.add(plateMesh);

    // 60 instanced tick bars across top arc
    const tickGeo = new THREE.BoxGeometry(0.018, 0.24, 0.08);
    this.geometries.push(tickGeo);
    const tickMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.materials.push(tickMat);
    const goldTicks = new THREE.InstancedMesh(tickGeo, tickMat, 60);
    for (let i = 0; i < 60; i += 1) {
      const fx = -0.82 + (i / 59) * 1.64;
      this.tmpPos.set(fx, 1.24, 1.24);
      this.tmpQuat.identity();
      this.tmpScale.set(1, 1, 1);
      this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      goldTicks.setMatrixAt(i, this.tmpMat4);
      goldTicks.setColorAt(i, this.tmpCol.setHex(0x8a5a2b));
    }
    goldTicks.instanceMatrix.needsUpdate = true;
    if (goldTicks.instanceColor) goldTicks.instanceColor.needsUpdate = true;
    bayRoot.add(goldTicks);
    this.goldTickInst = goldTicks;

    // 4 bronze shutter plates + 4 locking pins
    const pinGeo = new THREE.BoxGeometry(0.45, 0.18, 0.3);
    this.geometries.push(pinGeo);
    this.lockPins = [];
    const pinOffsets: [number, number][] = [
      [-1.12, 0.9],
      [1.12, 0.9],
      [-1.12, -0.9],
      [1.12, -0.9],
    ];
    for (const [px, py] of pinOffsets) {
      const pin = new THREE.Mesh(pinGeo, this.bronzeMat);
      pin.position.set(px, py, 0.5);
      bayRoot.add(pin);
      this.lockPins.push(pin);
    }

    this.grpGoldBay.add(bayRoot);
    this.goldBayRoot = bayRoot;
  }

  private buildTemporalBloom(): void {
    if (!this.bronzeMat || !this.bronzeDarkMat || !this.goldMat || !this.basaltMat) return;
    this.grpBloom.position.set(...HALL_LAYOUT.dialCenter);

    // Structural mounting ring & dark core baffle behind dial (occludes center behind-pass)
    const chassisGeo = new THREE.TorusGeometry(8.1, 0.44, 12, 64);
    const baffleGeo = new THREE.CircleGeometry(5.8, 48);
    const trunnionGeo = new THREE.CylinderGeometry(0.24, 0.24, 1.05, 10);
    trunnionGeo.rotateZ(Math.PI / 2);
    this.geometries.push(chassisGeo, baffleGeo, trunnionGeo);

    const chassisMesh = new THREE.Mesh(chassisGeo, this.bronzeDarkMat);
    chassisMesh.position.z = -1.55;
    this.grpBloom.add(chassisMesh);

    const baffleMesh = new THREE.Mesh(baffleGeo, this.basaltMat);
    baffleMesh.position.z = -1.42;
    this.grpBloom.add(baffleMesh);

    // Tapered mechanical TVA turbine shield blade (ExtrudeGeometry)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.78, 0);
    bladeShape.lineTo(0.78, 0);
    bladeShape.lineTo(1.28, 3.0);
    bladeShape.lineTo(0.86, 5.4);
    bladeShape.lineTo(0.32, 6.75);
    bladeShape.lineTo(0.0, 6.15);
    bladeShape.lineTo(-0.32, 6.75);
    bladeShape.lineTo(-0.86, 5.4);
    bladeShape.lineTo(-1.28, 3.0);
    bladeShape.closePath();

    const shieldGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    shieldGeo.translate(0, 0, -0.09);

    // Inner telescopic spine vane & flanking winglets
    const vaneGeo = new THREE.BoxGeometry(0.38, 4.9, 0.22);
    vaneGeo.translate(0, 2.85, 0.14);
    const wingGeo = new THREE.BoxGeometry(0.32, 2.6, 0.12);
    wingGeo.translate(0, 2.2, 0.12);
    const veinGeo = new THREE.PlaneGeometry(0.26, 5.8);
    veinGeo.translate(0, 3.3, 0.27);
    const pipGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.1, 12);
    pipGeo.rotateX(Math.PI / 2);

    this.geometries.push(shieldGeo, vaneGeo, wingGeo, veinGeo, pipGeo);

    const bladeBodyMat = new THREE.MeshStandardMaterial({
      color: 0x764c23,
      emissive: 0x221205,
      emissiveIntensity: 0.45,
      metalness: 0.86,
      roughness: 0.34,
      envMap: this.bronzeMat.envMap,
      envMapIntensity: 1.5,
    });
    const bladeRimMat = new THREE.MeshStandardMaterial({
      color: 0xb97e38,
      emissive: 0x3b2207,
      emissiveIntensity: 0.5,
      metalness: 0.9,
      roughness: 0.28,
      envMap: this.bronzeMat.envMap,
      envMapIntensity: 1.6,
    });
    const limePipMat = new THREE.MeshBasicMaterial({ color: 0xb7f536, toneMapped: false });
    this.materials.push(bladeBodyMat, bladeRimMat, limePipMat);

    this.bloomBlades = [];
    for (let i = 0; i < BLOOM_BLADE_COUNT; i += 1) {
      // Offset 18° from 12 o'clock so two sentinel blades frame +60:00 bay symmetrically
      const deg = 18 + (i / BLOOM_BLADE_COUNT) * 360;
      const rad = (deg * Math.PI) / 180;

      const hingePivot = new THREE.Group();
      hingePivot.position.set(Math.sin(rad) * 7.95, Math.cos(rad) * 7.95, -1.55);
      hingePivot.rotation.z = -rad;

      hingePivot.add(new THREE.Mesh(trunnionGeo, this.bronzeMat));

      const armPivot = new THREE.Group();
      armPivot.rotation.x = -1.42; // Folded cleanly behind Chronometer initially
      hingePivot.add(armPivot);

      armPivot.add(new THREE.Mesh(shieldGeo, bladeBodyMat));

      const telescopicVane = new THREE.Group();
      telescopicVane.add(new THREE.Mesh(vaneGeo, bladeRimMat));

      const wingLeft = new THREE.Mesh(wingGeo, bladeRimMat);
      wingLeft.position.set(-0.48, 0.9, 0);
      const wingRight = new THREE.Mesh(wingGeo, bladeRimMat);
      wingRight.position.set(0.48, 0.9, 0);
      telescopicVane.add(wingLeft, wingRight);

      const veinMat = new THREE.ShaderMaterial({
        vertexShader: BLOOM_VEIN_VERTEX,
        fragmentShader: BLOOM_VEIN_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uEnergy: { value: 0 },
          uTime: { value: 0 },
        },
      });
      this.materials.push(veinMat);
      const veinMesh = new THREE.Mesh(veinGeo, veinMat);
      telescopicVane.add(veinMesh);

      const limePip = new THREE.Mesh(pipGeo, limePipMat);
      limePip.position.set(0, 2.55, 0.28);
      limePip.scale.setScalar(0.001);
      telescopicVane.add(limePip);

      armPivot.add(telescopicVane);
      this.grpBloom.add(hingePivot);

      this.bloomBlades.push({
        armPivot,
        telescopicVane,
        wingLeft,
        wingRight,
        veinMat,
        limePip,
      });
    }

    // Core Anticipation Embers (subtle golden sparks around center when lock triggers)
    const emberCount = 48;
    const emberPos = new Float32Array(emberCount * 3);
    const emberSize = new Float32Array(emberCount);
    const emberAlpha = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i += 1) {
      const a = (i / emberCount) * Math.PI * 2;
      const r = 1.2 + seededRandom(i + 200) * 2.5;
      emberPos[i * 3 + 0] = Math.cos(a) * r;
      emberPos[i * 3 + 1] = Math.sin(a) * r;
      emberPos[i * 3 + 2] = 0.8 + seededRandom(i + 300) * 0.6;
      emberSize[i] = 0.16 + seededRandom(i + 400) * 0.18;
      emberAlpha[i] = 0;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
    emberGeo.setAttribute("aSize", new THREE.BufferAttribute(emberSize, 1));
    emberGeo.setAttribute("aAlpha", new THREE.BufferAttribute(emberAlpha, 1));
    this.geometries.push(emberGeo);

    this.bloomEmberMat = new THREE.ShaderMaterial({
      vertexShader: INFINITY_PARTICLE_VERTEX,
      fragmentShader: INFINITY_PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.materials.push(this.bloomEmberMat);
    const emberPts = new THREE.Points(emberGeo, this.bloomEmberMat);
    this.grpBloom.add(emberPts);
    this.bloomCoreEmbers = emberPts;
  }

  private buildRibbonGeometry(
    curve: THREE.CatmullRomCurve3,
    segments: number,
    baseHalfWidth: number,
  ): THREE.BufferGeometry {
    const positions = new Float32Array((segments + 1) * 2 * 3);
    const uvs = new Float32Array((segments + 1) * 2 * 2);
    const indices: number[] = [];

    const camForward = new THREE.Vector3(0, 0, 1);
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();
    const p = new THREE.Vector3();

    for (let i = 0; i <= segments; i += 1) {
      const u = i / segments;
      curve.getPointAt(u, p);
      curve.getTangentAt(u, tangent);

      side.crossVectors(tangent, camForward);
      if (side.lengthSq() < 0.001) {
        side.set(1, 0, 0);
      } else {
        side.normalize();
      }

      // Slightly taper ribbon narrower when weaving behind core, wider across wings
      const wingFactor = 0.65 + 0.55 * Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI * 2);
      const hw = baseHalfWidth * wingFactor;

      const vIdx = i * 2;
      positions[(vIdx + 0) * 3 + 0] = p.x - side.x * hw;
      positions[(vIdx + 0) * 3 + 1] = p.y - side.y * hw;
      positions[(vIdx + 0) * 3 + 2] = p.z - side.z * hw;

      positions[(vIdx + 1) * 3 + 0] = p.x + side.x * hw;
      positions[(vIdx + 1) * 3 + 1] = p.y + side.y * hw;
      positions[(vIdx + 1) * 3 + 2] = p.z + side.z * hw;

      uvs[(vIdx + 0) * 2 + 0] = u;
      uvs[(vIdx + 0) * 2 + 1] = 0;
      uvs[(vIdx + 1) * 2 + 0] = u;
      uvs[(vIdx + 1) * 2 + 1] = 1;

      if (i < segments) {
        const a = vIdx;
        const b = vIdx + 1;
        const c = vIdx + 2;
        const d = vIdx + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  private buildTemporalInfinity(): void {
    this.grpInfinity.position.set(...HALL_LAYOUT.dialCenter);

    // Closed 3D figure-8 Lemniscate: crosses behind solid core (z=-3.6), sweeps in front on outer wings (z=+2.8)
    const pts: THREE.Vector3[] = [];
    const sampleCount = 128;
    for (let i = 0; i < sampleCount; i += 1) {
      const th = (i / sampleCount) * Math.PI * 2;
      const x = 15.8 * Math.sin(th);
      const y = 8.1 * Math.sin(2 * th);
      const z = -3.6 + 6.4 * Math.pow(Math.sin(th), 2);
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.5);
    this.infinityCurve = curve;

    const coreGeo = this.buildRibbonGeometry(curve, 240, 0.25);
    const auraGeo = this.buildRibbonGeometry(curve, 240, 0.72);
    this.geometries.push(coreGeo, auraGeo);

    this.infinityCoreMat = new THREE.ShaderMaterial({
      vertexShader: INFINITY_RIBBON_VERTEX,
      fragmentShader: INFINITY_RIBBON_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uGrow: { value: 0 },
        uFlowTime: { value: 0 },
        uIntensity: { value: 1.15 },
      },
    });
    this.infinityAuraMat = new THREE.ShaderMaterial({
      vertexShader: INFINITY_RIBBON_VERTEX,
      fragmentShader: INFINITY_RIBBON_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uGrow: { value: 0 },
        uFlowTime: { value: 0 },
        uIntensity: { value: 0.42 },
      },
    });
    this.materials.push(this.infinityCoreMat, this.infinityAuraMat);

    this.grpInfinity.add(
      new THREE.Mesh(auraGeo, this.infinityAuraMat),
      new THREE.Mesh(coreGeo, this.infinityCoreMat),
    );

    // 96 Energy Spark Particles flowing continuously along the 3D Infinity Curve
    const pCount = 96;
    this.infinityParticleCount = pCount;
    const pPos = new Float32Array(pCount * 3);
    const pSize = new Float32Array(pCount);
    const pAlpha = new Float32Array(pCount);
    const pBaseU = new Float32Array(pCount);
    const pSpeed = new Float32Array(pCount);

    for (let i = 0; i < pCount; i += 1) {
      pBaseU[i] = i / pCount + (seededRandom(i + 500) - 0.5) * 0.015;
      pSpeed[i] = 0.065 + seededRandom(i + 600) * 0.045;
      pSize[i] = 0.14 + seededRandom(i + 700) * 0.22;
      pAlpha[i] = 0;
      const pt = curve.getPointAt(((pBaseU[i] % 1) + 1) % 1);
      pPos[i * 3 + 0] = pt.x;
      pPos[i * 3 + 1] = pt.y;
      pPos[i * 3 + 2] = pt.z;
    }

    const pGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pPos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const alphaAttr = new THREE.BufferAttribute(pAlpha, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    pGeo.setAttribute("position", posAttr);
    pGeo.setAttribute("aSize", new THREE.BufferAttribute(pSize, 1));
    pGeo.setAttribute("aAlpha", alphaAttr);
    this.geometries.push(pGeo);

    this.infinityParticlesPos = pPos;
    this.infinityParticlesAlpha = pAlpha;
    this.infinityParticlesBaseU = pBaseU;
    this.infinityParticlesSpeed = pSpeed;
    this.infinityParticlesPosAttr = posAttr;
    this.infinityParticlesAlphaAttr = alphaAttr;

    const pMat = new THREE.ShaderMaterial({
      vertexShader: INFINITY_PARTICLE_VERTEX,
      fragmentShader: INFINITY_PARTICLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
    });
    this.materials.push(pMat);
    this.grpInfinity.add(new THREE.Points(pGeo, pMat));
  }

  private buildDust(): void {
    const count = this.quality.dustCount;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3 + 0] = (seededRandom(i * 3 + 1) - 0.5) * 28;
      pos[i * 3 + 1] = 0.6 + seededRandom(i * 3 + 2) * 22;
      pos[i * 3 + 2] = -28 + seededRandom(i * 3 + 3) * 32;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.geometries.push(geo);

    const mat = new THREE.PointsMaterial({
      color: 0xffc65c,
      size: 0.12,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.materials.push(mat);
    this.grpDust.add(new THREE.Points(geo, mat));
  }

  public applyAtmosphere(world: WorldAtmosphereState, simTime: number): void {
    if (this.skyMat) {
      this.skyMat.uniforms.uTime.value = simTime;
      this.skyMat.uniforms.uDawn.value = world.dawn;
      this.skyMat.uniforms.uHallLight.value = world.hallLight;
    }
    if (this.shaftMat) {
      this.shaftMat.uniforms.uTime.value = simTime;
      this.shaftMat.uniforms.uDawn.value = world.dawn;
      this.shaftMat.uniforms.uHallLight.value = world.hallLight;
      this.shaftMat.uniforms.uWarm.value = world.warm;
    }
    if (this.bayWallMat) {
      this.bayWallMat.uniforms.uChroma.value = world.chroma;
      this.bayWallMat.uniforms.uWarm.value = world.warm;
      this.bayWallMat.uniforms.uGoldPower.value = world.goldPower;
    }
    if (this.numeralMat) {
      this.numeralMat.uniforms.uGoldPower.value = world.goldPower;
    }
    if (this.hologramMat) {
      this.hologramMat.uniforms.uTime.value = simTime;
    }
    if (this.coreDigits) {
      for (const unit of this.coreDigits) {
        unit.topMat.uniforms.uChroma.value = world.chroma;
        unit.botMat.uniforms.uChroma.value = world.chroma;
        unit.flapMat.uniforms.uChroma.value = world.chroma;
      }
    }
    if (this.coreLight) {
      this.coreLight.intensity = lerp(42, 92, world.goldPower);
    }
    if (this.fillLight) {
      this.fillLight.intensity = lerp(12, 26, world.hallLight);
    }
    if (this.ambientLight) {
      this.ambientLight.intensity = lerp(0.38, 0.72, world.hallLight);
    }
    if (this.floorGlowMat) {
      this.floorGlowMat.opacity = lerp(0.28, 0.65, world.goldPower);
    }
  }

  /** Positions all 24 bays, numerals & 25 lamps cleanly (openT 0 -> 1 opens the 14.4° top gap) */
  public updateRingLayout(openT: number, limeLampLit = false, litBayCount = 24): void {
    const t = clamp(openT, 0, 1);

    if (this.bayShellInst && this.bayWallInst && this.numeralInst && this.lampInst) {
      for (let i = 1; i <= 24; i += 1) {
        const idx = i - 1;
        const closedDeg = 15 * i - 7.5;
        const openDeg = 14.4 * i;
        const angDeg = lerp(closedDeg, openDeg, t);
        const rad = (angDeg * Math.PI) / 180;

        // Bay shell at r = 7.0
        this.tmpPos.set(Math.sin(rad) * 7.0, Math.cos(rad) * 7.0, 0);
        this.tmpEuler.set(0, 0, -rad);
        this.tmpQuat.setFromEuler(this.tmpEuler);
        this.tmpScale.set(1, 1, 1);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.bayShellInst.setMatrixAt(idx, this.tmpMat4);

        // Bay backlit glyph wall just proud of shell front (+Z = 1.12)
        this.tmpPos.set(Math.sin(rad) * 7.0, Math.cos(rad) * 7.0, 1.13);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.bayWallInst.setMatrixAt(idx, this.tmpMat4);

        // Rim numeral at r = 8.75
        this.tmpPos.set(Math.sin(rad) * 8.75, Math.cos(rad) * 8.75, 0.55);
        this.tmpEuler.set(0, 0, -rad);
        this.tmpQuat.setFromEuler(this.tmpEuler);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.numeralInst.setMatrixAt(idx, this.tmpMat4);

        // Outer amber lamp at r = 9.2
        this.tmpPos.set(Math.sin(rad) * 9.2, Math.cos(rad) * 9.2, 0.55);
        this.tmpQuat.identity();
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.lampInst.setMatrixAt(idx, this.tmpMat4);
        const isLit = i <= litBayCount;
        this.lampInst.setColorAt(idx, this.tmpCol.setHex(isLit ? 0xffb52e : 0x5c3c14));

        if (this.bayLitAttr) {
          this.bayLitAttr.setX(idx, isLit ? 1 : 0);
        }
      }

      // 25th Lime Lamp at top seam (index 24)
      this.tmpPos.set(0, 9.2, 0.55);
      this.tmpQuat.identity();
      this.tmpScale.setScalar(limeLampLit ? 1.3 : 0.9);
      this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.lampInst.setMatrixAt(24, this.tmpMat4);
      this.lampInst.setColorAt(24, this.tmpCol.setHex(limeLampLit ? 0xb7f536 : 0x3b4d22));

      this.bayShellInst.instanceMatrix.needsUpdate = true;
      this.bayWallInst.instanceMatrix.needsUpdate = true;
      this.numeralInst.instanceMatrix.needsUpdate = true;
      this.lampInst.instanceMatrix.needsUpdate = true;
      if (this.lampInst.instanceColor) this.lampInst.instanceColor.needsUpdate = true;
      if (this.bayLitAttr) this.bayLitAttr.needsUpdate = true;
    }
  }

  public updateHandAngle(clockwiseRad: number): void {
    if (this.handPivot) {
      this.handPivot.rotation.z = -clockwiseRad;
    }
  }

  public spinGears(dt: number, speedMult = 1.0): void {
    if (this.outerGearMesh) this.outerGearMesh.rotation.z += 0.12 * speedMult * dt;
    if (this.innerGearMesh) this.innerGearMesh.rotation.z -= 0.12 * speedMult * dt;
  }

  public setClockAnticipationVibration(amp: number, timeSec: number): void {
    const [cx, cy, cz] = HALL_LAYOUT.dialCenter;
    if (amp <= 0.0005) {
      this.grpChronometer.position.set(cx, cy, cz);
      return;
    }
    this.grpChronometer.position.set(
      cx + Math.sin(timeSec * 65) * amp,
      cy + Math.cos(timeSec * 82) * amp,
      cz,
    );
  }

  public updateCoreDigits(
    displayValue: number,
    prevValue: number,
    flapAngleRad: number,
    limeHighlight: boolean | number = 0,
  ): void {
    if (!this.coreDigits) return;
    const tNow = Math.floor(displayValue / 10) % 10;
    const oNow = displayValue % 10;
    const tPrev = Math.floor(prevValue / 10) % 10;
    const oPrev = prevValue % 10;
    const limeAmt =
      typeof limeHighlight === "number"
        ? clamp(limeHighlight, 0, 1)
        : limeHighlight
          ? 1
          : 0;

    const applyUnit = (u: FlapDigitUnit, cur: number, prv: number) => {
      const angle = clamp(flapAngleRad, 0, Math.PI);
      const doneOrStatic =
        cur === prv || angle <= 0.001 || angle >= Math.PI - 0.001;
      const restingDigit = angle >= Math.PI - 0.001 ? cur : cur === prv ? cur : prv;

      if (doneOrStatic) {
        u.topMat.uniforms.uDigit.value = restingDigit;
        u.botMat.uniforms.uDigit.value = restingDigit;
        u.flapPivot.visible = false;
        u.flapPivot.rotation.x = 0;
        u.flapMat.uniforms.uFlipInvert.value = 0;
      } else {
        const pastHalf = angle >= Math.PI / 2;
        u.topMat.uniforms.uDigit.value = cur;
        u.botMat.uniforms.uDigit.value = prv;
        u.flapMat.uniforms.uDigit.value = pastHalf ? cur : prv;
        u.flapMat.uniforms.uHalf.value = pastHalf ? 1 : 0;
        u.flapMat.uniforms.uFlipInvert.value = pastHalf ? 1 : 0;
        u.flapPivot.visible = true;
        // Positive rotation around +X swings top half FORWARD (+Z) and smoothly down onto bottom half
        u.flapPivot.rotation.x = angle;
      }

      u.topMat.uniforms.uAccentLime.value = limeAmt;
      u.botMat.uniforms.uAccentLime.value = limeAmt;
      u.flapMat.uniforms.uAccentLime.value = limeAmt;
    };

    applyUnit(this.coreDigits[0], tNow, tNow === tPrev ? tNow : tPrev);
    applyUnit(this.coreDigits[1], oNow, oNow === oPrev ? oNow : oPrev);
  }

  public setHologramState(state: HologramScreenState): void {
    if (this.currentHoloState === state) return;
    this.currentHoloState = state;
    if (this.hologramCanvas && this.hologramTex) {
      drawHologramCanvas(this.hologramCanvas, state);
      this.hologramTex.needsUpdate = true;
    }
  }

  public setUndoneCount(count: number): void {
    if (this.undoneCount === count) return;
    this.undoneCount = count;
    if (this.undoneCanvas && this.undoneTex) {
      drawUndoneCounterCanvas(this.undoneCanvas, count);
      this.undoneTex.needsUpdate = true;
    }
  }

  public setHandRipplePos(pos: THREE.Vector3): void {
    if (this.hologramMat) {
      (this.hologramMat.uniforms.uHandPos.value as THREE.Vector3).copy(pos);
    }
  }

  public setGoldBayState(
    descentT: number,
    pinsLockedCount: number,
    goldTicksSweep: number,
    hatchOpenT: number,
  ): void {
    // Hatch iris blades swing outward
    for (let i = 0; i < this.hatchIrisBlades.length; i += 1) {
      const blade = this.hatchIrisBlades[i];
      const ang = (i / 4) * Math.PI * 2;
      const rad = 0.75 + clamp(hatchOpenT, 0, 1) * 1.1;
      blade.position.set(
        HALL_LAYOUT.hatchCenter[0] + Math.cos(ang) * rad,
        HALL_LAYOUT.hatchCenter[1],
        HALL_LAYOUT.hatchCenter[2] + Math.sin(ang) * rad,
      );
    }

    const yPos = lerp(27.2, HALL_LAYOUT.dialCenter[1] + 7.0, clamp(descentT, 0, 1));
    if (this.goldBayRoot) {
      this.goldBayRoot.position.y = yPos;
    }
    if (this.carriageGroup) {
      this.carriageGroup.position.y = yPos + 5.2;
    }

    for (let i = 0; i < this.lockPins.length; i += 1) {
      const pin = this.lockPins[i];
      const side = i % 2 === 0 ? -1 : 1;
      const locked = i < pinsLockedCount;
      pin.position.x = side * (locked ? 0.96 : 1.24);
    }

    if (this.goldTickInst) {
      const activeTicks = Math.round(clamp(goldTicksSweep, 0, 1) * 60);
      for (let i = 0; i < 60; i += 1) {
        this.goldTickInst.setColorAt(
          i,
          this.tmpCol.setHex(i < activeTicks ? 0xf5c45e : 0x3b2812),
        );
      }
      if (this.goldTickInst.instanceColor) this.goldTickInst.instanceColor.needsUpdate = true;
    }
  }

  public setFloorProgress(litCount: number, show25thTick: boolean): void {
    if (this.floorTicksInst) {
      for (let i = 0; i < 24; i += 1) {
        this.floorTicksInst.setColorAt(
          i,
          this.tmpCol.setHex(i < litCount ? 0xffb52e : 0x3b2812),
        );
      }
      if (this.floorTicksInst.instanceColor) {
        this.floorTicksInst.instanceColor.needsUpdate = true;
      }
    }
    if (this.floorGoldTick) {
      const mat = this.floorGoldTick.material as THREE.MeshBasicMaterial;
      mat.opacity = show25thTick ? 1 : 0;
    }
  }

  public setLeverPull(pullT: number): void {
    if (this.leverPivot) {
      this.leverPivot.rotation.x = lerp(-0.35, 0.55, clamp(pullT, 0, 1));
    }
  }

  public setEnergyRing(radius: number, opacity: number, limeEdge = false): void {
    if (!this.energyRingMesh) return;
    this.energyRingMesh.scale.setScalar(Math.max(0.01, radius));
    const mat = this.energyRingMesh.material as THREE.MeshBasicMaterial;
    mat.opacity = clamp(opacity, 0, 1);
    mat.color.setHex(limeEdge ? 0xb7f536 : 0xf5c45e);
  }

  public setDeferredCardsState(
    landedCount: number,
    flyingU: number | null,
    stampPulse = 0,
  ): void {
    if (this.cardInst) {
      const clampedCount = Math.max(0, Math.min(12, Math.floor(landedCount)));
      for (let i = 0; i < this.moundTransforms.length; i += 1) {
        const tf = this.moundTransforms[i];
        this.tmpPos.copy(tf.pos);
        this.tmpQuat.setFromEuler(tf.rot);
        this.tmpScale.setScalar(i < clampedCount ? 1 : 0.0001);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.cardInst.setMatrixAt(i, this.tmpMat4);
      }
      this.cardInst.instanceMatrix.needsUpdate = true;
    }

    if (this.flyingCardMesh && this.tubeCurve) {
      if (flyingU !== null && flyingU >= 0 && flyingU <= 1) {
        const u = clamp(flyingU, 0, 1);
        const pt = this.tubeCurve.getPointAt(u);
        const tan = this.tubeCurve.getTangentAt(u);
        this.flyingCardMesh.visible = true;
        this.flyingCardMesh.position.copy(pt);
        this.flyingCardMesh.lookAt(pt.clone().add(tan));
        this.flyingCardMesh.rotateX(Math.PI * 0.5);
        this.flyingCardMesh.rotateZ(u * 3.5);
      } else {
        this.flyingCardMesh.visible = false;
      }
    }

    if (this.stampArmPivot) {
      this.stampArmPivot.rotation.z = -0.45 * clamp(stampPulse, 0, 1);
    }
  }

  /** Stage 1-3: Drives the 10-blade articulated Temporal Bloom around the Chronometer */
  public setTemporalBloomState(
    bladeUnfoldArr: ArrayLike<number>,
    veinEnergyArr: ArrayLike<number>,
    anticipationGlow: number,
    continuousSec: number,
  ): void {
    for (let i = 0; i < this.bloomBlades.length; i += 1) {
      const b = this.bloomBlades[i];
      const u = clamp(bladeUnfoldArr[i] ?? 0, 0, 1);
      const e = clamp(veinEnergyArr[i] ?? 0, 0, 1);

      // Hinge swings from folded behind (-1.42) to open slightly forward dish (+0.12)
      b.armPivot.rotation.x = lerp(-1.42, 0.12, u);
      const extend = Math.max(0, (u - 0.35) / 0.65);
      b.telescopicVane.position.y = lerp(0, 1.35, extend);
      b.wingLeft.rotation.z = lerp(0, 0.28, extend);
      b.wingRight.rotation.z = -lerp(0, 0.28, extend);

      b.veinMat.uniforms.uEnergy.value = e;
      b.veinMat.uniforms.uTime.value = continuousSec;
      b.limePip.scale.setScalar(e > 0.2 ? clamp((e - 0.2) * 1.4, 0.001, 1.0) : 0.001);
    }

    if (this.bloomCoreEmbers) {
      const alphaAttr = this.bloomCoreEmbers.geometry.attributes.aAlpha as THREE.BufferAttribute;
      const g = clamp(anticipationGlow, 0, 1);
      for (let i = 0; i < alphaAttr.count; i += 1) {
        const twinkle = 0.55 + 0.45 * Math.sin(continuousSec * 5.0 + i * 1.3);
        alphaAttr.setX(i, g * twinkle);
      }
      alphaAttr.needsUpdate = true;
      this.bloomCoreEmbers.rotation.z = continuousSec * 0.45;
    }
  }

  /** Stage 4+: Drives the 3D Infinity Energy Ribbon & orbiting spark particles cleanly */
  public setTemporalInfinityState(
    growT: number,
    intensity: number,
    continuousSec: number,
  ): void {
    const g = clamp(growT, 0, 1);
    if (this.infinityCoreMat) {
      this.infinityCoreMat.uniforms.uGrow.value = g;
      this.infinityCoreMat.uniforms.uFlowTime.value = continuousSec;
      this.infinityCoreMat.uniforms.uIntensity.value = intensity;
    }
    if (this.infinityAuraMat) {
      this.infinityAuraMat.uniforms.uGrow.value = g;
      this.infinityAuraMat.uniforms.uFlowTime.value = continuousSec;
      this.infinityAuraMat.uniforms.uIntensity.value = intensity * 0.42;
    }

    if (
      this.infinityCurve &&
      this.infinityParticlesPos &&
      this.infinityParticlesAlpha &&
      this.infinityParticlesBaseU &&
      this.infinityParticlesSpeed &&
      this.infinityParticlesPosAttr &&
      this.infinityParticlesAlphaAttr
    ) {
      for (let i = 0; i < this.infinityParticleCount; i += 1) {
        const uRaw =
          (((this.infinityParticlesBaseU[i] + continuousSec * this.infinityParticlesSpeed[i]) % 1) +
            1) %
          1;
        this.infinityCurve.getPointAt(uRaw, this.tmpPos);
        this.infinityParticlesPos[i * 3 + 0] = this.tmpPos.x;
        this.infinityParticlesPos[i * 3 + 1] = this.tmpPos.y;
        this.infinityParticlesPos[i * 3 + 2] = this.tmpPos.z;

        const revealed = g >= 0.99 ? 1.0 : uRaw <= g ? 1.0 : 0.0;
        const pulse = 0.55 + 0.45 * Math.sin(continuousSec * 4.5 + i);
        this.infinityParticlesAlpha[i] = revealed * (g > 0.02 ? pulse * Math.min(1, g * 2) : 0);
      }
      this.infinityParticlesPosAttr.needsUpdate = true;
      this.infinityParticlesAlphaAttr.needsUpdate = true;

      if (this.infinityLight) {
        const headU = g < 0.99 ? g : (continuousSec * 0.19) % 1;
        this.infinityCurve.getPointAt(clamp(headU, 0, 0.9999), this.tmpPos);
        this.infinityLight.position.set(
          HALL_LAYOUT.dialCenter[0] + this.tmpPos.x,
          HALL_LAYOUT.dialCenter[1] + this.tmpPos.y,
          HALL_LAYOUT.dialCenter[2] + this.tmpPos.z + 1.2,
        );
        this.infinityLight.intensity = g > 0.02 ? 24 * intensity * Math.min(1, g * 2.5) : 0;
      }
    }
  }

  /** Static Phase 2 inspection presets: "wide" | "dial" | "console" */
  public applyStaticPreviewPreset(preset: "wide" | "dial" | "console"): void {
    if (!this.camera) return;
    if (preset === "wide") {
      this.applyAtmosphere({ chroma: 1, warm: 1, dawn: 1, goldPower: 1, hallLight: 1 }, 1.2);
      this.updateRingLayout(1, true, 24);
      this.updateHandAngle(0);
      this.updateCoreDigits(25, 25, 0, true);
      this.setGoldBayState(1, 4, 1, 1);
      this.setFloorProgress(24, true);
      this.setHologramState("READY25");
      this.setTemporalBloomState(
        new Array(BLOOM_BLADE_COUNT).fill(1),
        new Array(BLOOM_BLADE_COUNT).fill(1),
        0.5,
        1.2,
      );
      this.setTemporalInfinityState(1, 1.15, 1.2);
      this.camera.position.set(-0.6, 5.2, 8.2);
      this.camera.fov = 48;
      this.camera.lookAt(0, 11.4, -26);
      this.camera.updateProjectionMatrix();
    } else if (preset === "dial") {
      this.applyAtmosphere(WORLD_STATE_START, 0.5);
      this.updateRingLayout(0, false, 18);
      this.updateHandAngle((18 / 24) * Math.PI * 2);
      this.updateCoreDigits(18, 18, 0, false);
      this.setGoldBayState(0, 0, 0, 0);
      this.setFloorProgress(18, false);
      this.setHologramState("REQUEST");
      this.setTemporalBloomState(
        new Array(BLOOM_BLADE_COUNT).fill(0),
        new Array(BLOOM_BLADE_COUNT).fill(0),
        0,
        0.5,
      );
      this.setTemporalInfinityState(0, 0, 0.5);
      this.camera.position.set(-1.2, 4.6, -1.5);
      this.camera.fov = 44;
      this.camera.lookAt(0, 9.5, -26);
      this.camera.updateProjectionMatrix();
    } else {
      this.applyAtmosphere({ chroma: 0.52, warm: 0.5, dawn: 0, goldPower: 0.55, hallLight: 0.78 }, 0.8);
      this.updateRingLayout(0, false, 24);
      this.updateCoreDigits(24, 24, 0, false);
      this.setHologramState("FULL");
      this.setUndoneCount(12);
      this.setFloorProgress(24, false);
      this.setTemporalBloomState(
        new Array(BLOOM_BLADE_COUNT).fill(0),
        new Array(BLOOM_BLADE_COUNT).fill(0),
        0,
        0.8,
      );
      this.setTemporalInfinityState(0, 0, 0.8);
      this.camera.position.set(1.5, 2.35, -5.7);
      this.camera.fov = 38;
      this.camera.lookAt(4.95, 1.4, -10.7);
      this.camera.updateProjectionMatrix();
    }
    this.render();
  }

  public setCameraPose(pos: THREE.Vector3, target: THREE.Vector3, fov: number): void {
    if (!this.camera) return;
    this.camera.position.copy(pos);
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.lookAtVec.copy(target);
    this.camera.lookAt(this.lookAtVec);
  }

  public sampleAdaptiveQuality(frameMs: number): void {
    this.frameAccumMs += frameMs;
    this.frameSampleCount += 1;
    if (this.frameAccumMs >= 2000) {
      const avg = this.frameAccumMs / this.frameSampleCount;
      this.frameAccumMs = 0;
      this.frameSampleCount = 0;
      if (avg > 22 && this.quality.tier !== "low") {
        if (this.quality.tier === "high") {
          this.quality.tier = "mid";
          this.quality.enableBloom = false;
          this.quality.dprCap = 1.5;
        } else {
          this.quality.tier = "low";
          this.quality.enableShafts = false;
          this.quality.dprCap = 1.25;
        }
        if (this.renderer) {
          this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.dprCap));
        }
      }
    }
  }

  public render(): void {
    if (!this.renderer || !this.scene || !this.camera || this.contextLost || this.disposed) return;
    try {
      if (this.quality.enableBloom && this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch (err) {
      console.error("[HallScene] Render error:", err);
      this.contextLost = true;
      this.contextLostCb?.();
    }
  }

  private attachEvents(container: HTMLElement, canvas: HTMLCanvasElement): void {
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.renderer || !this.camera || this.disposed) return;
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      this.quality.isMobile = rw < 700;
      this.quality.isPortrait = rh > rw;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.dprCap));
      this.renderer.setSize(rw, rh, false);
      this.camera.aspect = rw / rh;
      this.camera.updateProjectionMatrix();
      if (this.composer && this.bloomPass) {
        this.composer.setSize(rw, rh);
        this.bloomPass.setSize(Math.max(1, Math.floor(rw * 0.5)), Math.max(1, Math.floor(rh * 0.5)));
      }
    });
    this.resizeObserver.observe(container);

    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.contextLostCb?.();
    };
    canvas.addEventListener("webglcontextlost", this.boundContextLost);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.resizeObserver?.disconnect();

    if (this.canvas && this.boundContextLost) {
      this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    }

    this.composer?.dispose();
    this.envTarget?.dispose();

    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();

    this.geometries = [];
    this.materials = [];
    this.textures = [];

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    if (this.canvas && this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
    this.canvas = null;
  }
}
