import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  LOOM_TIMELINES,
  type UnwrittenTimelineItem,
} from "../../../data/timelines";
import {
  createFramePlateTexture,
  createFrameTopTagTexture,
  createGlowSpriteTexture,
  createLoomMaterials,
  createStatorNumeralAtlasTexture,
  type LoomMaterialSet,
} from "./materials";
import {
  AdaptiveTierMonitor,
  detectInitialQuality,
  type QualityProfile,
} from "./quality";
import {
  createWindowShaderMaterial,
  LOOM_CORE_FRAGMENT,
  LOOM_CORE_VERTEX,
  SHAFT_FRAGMENT,
  SHAFT_VERTEX,
  THREAD_FRAGMENT,
  THREAD_VERTEX,
} from "./shaders";

export type LoomViewState =
  | "BOOT"
  | "INTRO"
  | "OVERVIEW"
  | "EXPLORE"
  | "THREADING"
  | "FOCUS"
  | "RELEASING"
  | "FOLDING"
  | "NAVIGATING";

export interface HoveredFrameTelemetry {
  id: string;
  code: string;
  title: string;
  activity: string;
  tint: string;
  screenX: number;
  screenY: number;
  widthPx: number;
  heightPx: number;
}

const Z_FAR = -58;
const Z_NEAR = 4;
const CORRIDOR_LEN = Z_NEAR - Z_FAR; // 62
const CRUISE_SPEED = 1.1;
const THREAD_SAMPLES = 48;
const RIB_COUNT = 14;
const RIB_PERIOD = 5.0; // loop length = 70 (z = -66 .. +4)
const RIB_LOOP_LEN = RIB_COUNT * RIB_PERIOD;
const EMBER_PER_FRAME = 40;
const MAX_EMBERS = 11 * EMBER_PER_FRAME;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

function easeOutExpo(x: number): number {
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutQuad(x: number): number {
  const t = clamp(x, 0, 1);
  return 1 - (1 - t) * (1 - t);
}

function easeOutCubic(x: number): number {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function easeOutQuart(x: number): number {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 4);
}

function easeInOutCubic(x: number): number {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function buildMergedBezelGeometry(w: number, h: number): THREE.BufferGeometry {
  const outerW = w + 0.34;
  const outerH = h + 0.34;
  const barT = 0.17;
  const depth = 0.22;

  const parts: THREE.BufferGeometry[] = [];

  const topBar = new THREE.BoxGeometry(outerW, barT, depth);
  topBar.translate(0, h / 2 + barT / 2, 0.04);
  parts.push(topBar);

  const botBar = new THREE.BoxGeometry(outerW, barT, depth);
  botBar.translate(0, -(h / 2 + barT / 2), 0.04);
  parts.push(botBar);

  const leftBar = new THREE.BoxGeometry(barT, h, depth);
  leftBar.translate(-(w / 2 + barT / 2), 0, 0.04);
  parts.push(leftBar);

  const rightBar = new THREE.BoxGeometry(barT, h, depth);
  rightBar.translate(w / 2 + barT / 2, 0, 0.04);
  parts.push(rightBar);

  const backPlate = new THREE.BoxGeometry(outerW, outerH, 0.06);
  backPlate.translate(0, 0, -0.11);
  parts.push(backPlate);

  const clampCoords: [number, number][] = [
    [-w / 2 - 0.1, h / 2 + 0.1],
    [w / 2 + 0.1, h / 2 + 0.1],
    [-w / 2 - 0.1, -h / 2 - 0.1],
    [w / 2 + 0.1, -h / 2 - 0.1],
  ];
  for (const [cx, cy] of clampCoords) {
    const clampGeo = new THREE.BoxGeometry(0.24, 0.24, 0.26);
    clampGeo.translate(cx, cy, 0.05);
    parts.push(clampGeo);
  }

  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? new THREE.BoxGeometry(outerW, outerH, depth);
}

function buildInnerLampStripGeometry(w: number, h: number): THREE.BufferGeometry {
  const t = 0.038;
  const d = 0.04;
  const parts: THREE.BufferGeometry[] = [];

  const top = new THREE.BoxGeometry(w + t * 2, t, d);
  top.translate(0, h / 2 + t / 2, 0.06);
  parts.push(top);

  const bot = new THREE.BoxGeometry(w + t * 2, t, d);
  bot.translate(0, -(h / 2 + t / 2), 0.06);
  parts.push(bot);

  const left = new THREE.BoxGeometry(t, h, d);
  left.translate(-(w / 2 + t / 2), 0, 0.06);
  parts.push(left);

  const right = new THREE.BoxGeometry(t, h, d);
  right.translate(w / 2 + t / 2, 0, 0.06);
  parts.push(right);

  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged ?? new THREE.BoxGeometry(w, h, 0.02);
}

interface FrameRuntime {
  item: UnwrittenTimelineItem;
  group: THREE.Group;
  windowMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  bezelMesh: THREE.Mesh;
  lampMat: THREE.MeshBasicMaterial;
  plateMat: THREE.MeshBasicMaterial;
  plateTex: THREE.Texture;
  topTagMat: THREE.MeshBasicMaterial;
  topTagTex: THREE.Texture;
  hitMesh: THREE.Mesh;
  textureLoadedAt: number | null;
  stdTexture: THREE.Texture | null;
  hdTexture: THREE.Texture | null;
  hdLoading: boolean;
  threadMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  threadPosAttr: THREE.BufferAttribute;
  threadPrevAttr: THREE.BufferAttribute;
  threadNextAttr: THREE.BufferAttribute;
  hoverAmount: number;
  dimAmount: number;
  pruneAmount: number;
  openAmount: number;
  u: number;
  worldPos: THREE.Vector3;
  normalVec: THREE.Vector3;
}

interface RibRuntime {
  group: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  baseZOffset: number;
}

export class LoomScene {
  private container: HTMLElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private materials: LoomMaterialSet | null = null;
  private glowTexture: THREE.Texture | null = null;
  private texturesToDispose: THREE.Texture[] = [];
  private geometriesToDispose: THREE.BufferGeometry[] = [];
  private materialsToDispose: THREE.Material[] = [];

  private loomGroup: THREE.Group | null = null;
  private coreMat: THREE.ShaderMaterial | null = null;
  private coreGlowSprite: THREE.Sprite | null = null;
  private hazeSprite: THREE.Sprite | null = null;
  private rings: { mesh: THREE.Object3D; omega: number }[] = [];
  private lampRingMesh: THREE.InstancedMesh | null = null;
  private statorLugs: { mat: THREE.MeshStandardMaterial }[] = [];
  private ribs: RibRuntime[] = [];
  private shaftMat: THREE.ShaderMaterial | null = null;
  private dustPoints: THREE.Points | null = null;
  private dustBase: Float32Array | null = null;
  private frames: FrameRuntime[] = [];

  // Selection pulse packet + prune ember burst points
  private packetSprite: THREE.Sprite | null = null;
  private emberPoints: THREE.Points | null = null;
  private emberMat: THREE.PointsMaterial | null = null;
  private emberVelocities: Float32Array | null = null;
  private emberOriginals: Float32Array | null = null;
  private emberBurstElapsed = -1;

  private quality: QualityProfile;
  private tierMonitor = new AdaptiveTierMonitor();
  private viewState: LoomViewState = "BOOT";
  private reducedMotion = false;
  private documentHidden = false;
  private contextLost = false;
  private disposed = false;

  // Motion state (updated outside React)
  private rafId = 0;
  private lastTickMs = 0;
  private simTime = 0;
  private autoOffset = 0;
  private userOffset = 0;
  private userTarget = 0;
  private flowSpeed = 0;
  private timeScale = 1;
  private pointerLeaveStamp = 0;

  // Intro & Explore state
  private introElapsed = 0;
  private introDuration = 2.6;
  private introSpeedMult = 1;
  private warmupTimerId: number | null = null;
  private exploreDolly = 0;
  private exploreBoostTimer = 0;

  // Summon animation state
  private summonActive = false;
  private summonElapsed = 0;
  private summonDuration = 1.2;
  private summonStartTarget = 0;
  private summonEndTarget = 0;
  private summonTargetId: string | null = null;

  // Threading / Focus / Release camera transitions
  private focusedIdx = -1;
  private threadingElapsed = 0;
  private releasingElapsed = 0;
  private camStartPos = new THREE.Vector3();
  private camEndPos = new THREE.Vector3();
  private lookStartPos = new THREE.Vector3();
  private lookEndPos = new THREE.Vector3();
  private fovStart = 46;
  private fovEnd = 46;
  private focusProgress = 0;
  private queuedSelectAfterReleaseId: string | null = null;

  // Pulse wave state
  private pulseTime = 0;
  private pulseIndex = 0;

  // Input tracking
  private pointerNdc = new THREE.Vector2(99, 99);
  private pointerSmooth = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private raycastFrameToggle = 0;
  private hoveredId: string | null = null;
  private hoveredDurationMs = 0;
  private railHoverId: string | null = null;
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragTriggered = false;

  // Reusable math scratch (zero per-frame allocations)
  private readonly tmpVecA = new THREE.Vector3();
  private readonly tmpVecB = new THREE.Vector3();
  private readonly tmpVecC = new THREE.Vector3();
  private readonly tmpVec2 = new THREE.Vector2();
  private readonly lookAtTarget = new THREE.Vector3(0, 0.2, -60);

  private resizeObserver: ResizeObserver | null = null;
  private textureLoader = new THREE.TextureLoader();

  // Callbacks
  private hoverCb: ((info: HoveredFrameTelemetry | null) => void) | null =
    null;
  private readyCb: (() => void) | null = null;
  private selectCb: ((item: UnwrittenTimelineItem) => void) | null = null;
  private stateCb: ((state: LoomViewState) => void) | null = null;
  private focusReadyCb:
    | ((item: UnwrittenTimelineItem, centerPct: { x: number; y: number }) => void)
    | null = null;
  private backgroundClickCb: (() => void) | null = null;
  private contextLostCb: (() => void) | null = null;

  private boundWheel: ((e: WheelEvent) => void) | null = null;
  private boundPointerMove: ((e: PointerEvent) => void) | null = null;
  private boundPointerDown: ((e: PointerEvent) => void) | null = null;
  private boundPointerUp: (() => void) | null = null;
  private boundVisibility: (() => void) | null = null;
  private boundContextLost: ((e: Event) => void) | null = null;

  constructor() {
    const w = typeof window !== "undefined" ? window.innerWidth : 1440;
    const h = typeof window !== "undefined" ? window.innerHeight : 900;
    this.quality = detectInitialQuality(w, h);
  }

  public onHover(cb: (info: HoveredFrameTelemetry | null) => void): void {
    this.hoverCb = cb;
  }

  public onSelect(cb: (item: UnwrittenTimelineItem) => void): void {
    this.selectCb = cb;
  }

  public onStateChange(cb: (state: LoomViewState) => void): void {
    this.stateCb = cb;
  }

  public onFocusReady(
    cb: (
      item: UnwrittenTimelineItem,
      centerPct: { x: number; y: number },
    ) => void,
  ): void {
    this.focusReadyCb = cb;
  }

  public onBackgroundClick(cb: () => void): void {
    this.backgroundClickCb = cb;
  }

  public onReady(cb: () => void): void {
    this.readyCb = cb;
  }

  public onContextLost(cb: () => void): void {
    this.contextLostCb = cb;
  }

  public setRailHover(id: string | null): void {
    this.railHoverId = id;
  }

  public setReducedMotion(flag: boolean): void {
    this.reducedMotion = flag;
    if (flag) {
      this.introElapsed = this.introDuration;
      this.flowSpeed = 0;
    }
  }

  public setState(next: LoomViewState, isReturningVisit = false): void {
    const prev = this.viewState;
    this.viewState = next;
    this.stateCb?.(next);

    if (next === "INTRO") {
      this.introElapsed = 0;
      this.introDuration = 2.6;
      this.introSpeedMult = isReturningVisit ? 2.6 / 1.2 : 1;
    } else if (next === "OVERVIEW") {
      this.introElapsed = this.introDuration;
      this.flowSpeed = CRUISE_SPEED;
    } else if (next === "EXPLORE") {
      this.introElapsed = this.introDuration;
      if (prev === "OVERVIEW") {
        this.exploreBoostTimer = 1.2;
      }
    }
  }

  public skipIntro(): void {
    if (this.viewState === "INTRO") {
      this.introSpeedMult = 6.0;
    }
  }

  public summon(id: string): void {
    const frame = this.frames.find((f) => f.item.id === id);
    if (!frame) return;

    if (this.viewState === "OVERVIEW" || this.viewState === "INTRO") {
      this.introElapsed = this.introDuration;
      this.setState("EXPLORE");
    }

    const totalOffset = this.autoOffset + this.userTarget;
    const curU = fract(frame.item.phase + totalOffset / CORRIDOR_LEN);
    let deltaU = 0.76 - curU;
    if (deltaU > 0.5) deltaU -= 1;
    if (deltaU < -0.5) deltaU += 1;

    this.summonStartTarget = this.userTarget;
    this.summonEndTarget = this.userTarget + deltaU * CORRIDOR_LEN;
    this.summonElapsed = 0;
    this.summonActive = true;
    this.summonTargetId = id;
    this.hoveredId = id;
    this.hoveredDurationMs = 0;
  }

  public select(id: string): void {
    const idx = this.frames.findIndex((f) => f.item.id === id);
    if (idx < 0 || !this.camera) return;

    // If currently focused on another frame, release cleanly then select neighbor
    if (
      (this.viewState === "FOCUS" || this.viewState === "THREADING") &&
      this.focusedIdx !== idx
    ) {
      this.queuedSelectAfterReleaseId = id;
      this.release();
      return;
    }

    this.summonActive = false;
    this.focusedIdx = idx;
    this.threadingElapsed = 0;
    this.focusProgress = 0;
    this.emberBurstElapsed = -1;

    const focused = this.frames[idx];
    this.loadHdTexture(focused);

    // Prepare Focus camera glide endpoints from current camera pose
    this.camStartPos.copy(this.camera.position);
    this.lookStartPos.copy(this.lookAtTarget);
    this.fovStart = this.camera.fov;
    this.fovEnd = this.quality.isMobile ? 54 : 44;

    const framePos = focused.group.position;
    const focusFovRad = (this.fovEnd * Math.PI) / 180;
    const heightRatio = this.quality.isMobile ? 0.44 : 0.58;
    const focusDist =
      (focused.item.h * (this.quality.isMobile ? 0.62 : 1.0)) /
      heightRatio /
      (2 * Math.tan(focusFovRad / 2));

    focused.normalVec.set(0, 0, 1).applyQuaternion(focused.group.quaternion);
    this.camEndPos
      .copy(framePos)
      .addScaledVector(focused.normalVec, focusDist);
    this.lookEndPos.copy(framePos);

    this.setState("THREADING");
  }

  public release(): void {
    if (!this.camera) return;
    if (this.viewState !== "FOCUS" && this.viewState !== "THREADING") return;

    const focused =
      this.focusedIdx >= 0 ? this.frames[this.focusedIdx] : undefined;
    if (focused) {
      this.unloadHdTexture(focused);
    }

    this.camStartPos.copy(this.camera.position);
    this.lookStartPos.copy(this.lookAtTarget);
    this.fovStart = this.camera.fov;
    this.fovEnd = this.quality.isMobile ? 62 : 50;

    this.camEndPos.set(
      this.pointerSmooth.x * 0.9,
      0.5 + this.pointerSmooth.y * 0.5,
      -4.5,
    );
    this.lookEndPos.set(this.pointerSmooth.x * 0.3, 0.2, -60);

    this.releasingElapsed = 0;
    this.setState("RELEASING");
  }

  public getFocusedCenterPercent(): { x: number; y: number } {
    if (!this.camera || !this.container || this.focusedIdx < 0) {
      return { x: 50, y: 50 };
    }
    const f = this.frames[this.focusedIdx];
    this.tmpVecB.copy(f.group.position).project(this.camera);
    return {
      x: clamp((this.tmpVecB.x * 0.5 + 0.5) * 100, 10, 90),
      y: clamp((-this.tmpVecB.y * 0.5 + 0.5) * 100, 10, 90),
    };
  }

  private loadHdTexture(frame: FrameRuntime): void {
    if (!this.quality.allowHdTextures || frame.hdTexture || frame.hdLoading) {
      return;
    }
    frame.hdLoading = true;
    const maxAniso = Math.min(
      4,
      this.renderer?.capabilities.getMaxAnisotropy() ?? 4,
    );
    this.textureLoader.load(
      frame.item.artHd,
      (tex) => {
        frame.hdLoading = false;
        if (this.disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
        frame.hdTexture = tex;
        if (
          this.hoveredId === frame.item.id ||
          (this.focusedIdx >= 0 && this.frames[this.focusedIdx]?.item.id === frame.item.id)
        ) {
          frame.windowMesh.material.uniforms.uMap.value = tex;
        }
      },
      undefined,
      () => {
        frame.hdLoading = false;
      },
    );
  }

  private unloadHdTexture(frame: FrameRuntime): void {
    if (frame.hdTexture) {
      if (frame.stdTexture) {
        frame.windowMesh.material.uniforms.uMap.value = frame.stdTexture;
      }
      frame.hdTexture.dispose();
      frame.hdTexture = null;
    }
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
    this.quality = detectInitialQuality(w, h);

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
      console.error("[LoomScene] WebGLRenderer creation failed:", err);
      this.dispose();
      this.contextLostCb?.();
      return false;
    }

    try {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, this.quality.dprCap),
      );
      renderer.setSize(w, h, false);
      this.renderer = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050403);
      scene.fog = new THREE.FogExp2(0x050403, 0.017);
      this.scene = scene;

      const fov = this.quality.isMobile
        ? 62
        : this.quality.isCompactViewport
          ? 50
          : 46;
      const camera = new THREE.PerspectiveCamera(fov, w / h, 0.2, 180);
      camera.position.set(0, 0.5, 0);
      camera.lookAt(this.lookAtTarget);
      this.applyCameraOffset(w, h, 0);
      this.camera = camera;

      if (this.quality.enableBloom) {
        const composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(
          new THREE.Vector2(
            Math.max(1, Math.floor(w * 0.5)),
            Math.max(1, Math.floor(h * 0.5)),
          ),
          0.48,
          0.66,
          0.84,
        );
        composer.addPass(bloom);
        this.composer = composer;
        this.bloomPass = bloom;
      }

      this.materials = createLoomMaterials(renderer);
      this.glowTexture = createGlowSpriteTexture();
      this.texturesToDispose.push(this.glowTexture);

      this.buildLights(scene);
      this.buildLoomMachine(scene);
      this.buildRibs(scene);
      this.buildLightShaft(scene);
      this.buildDust(scene);
      this.buildFramesAndThreads(scene);
      this.buildSelectionPacketAndEmbers(scene);

      if (typeof document !== "undefined" && document.fonts) {
        void document.fonts.ready.then(() => {
          if (!this.disposed) this.populateStatorNumerals();
        });
      } else {
        this.populateStatorNumerals();
      }

      // Precompile shaders up-front inside guarded init block
      renderer.compile(scene, camera);

      this.attachEvents(container, canvas);

      let revealed = false;
      const revealNow = () => {
        if (revealed || this.disposed) return;
        revealed = true;
        if (this.warmupTimerId !== null) {
          window.clearTimeout(this.warmupTimerId);
          this.warmupTimerId = null;
        }
        this.introElapsed = this.viewState === "INTRO" ? 0 : this.introDuration;
        this.lastTickMs = performance.now();
        this.updateScene(0.016);
        this.renderFrame();
        this.readyCb?.();
        this.rafId = requestAnimationFrame(this.loop);
      };

      // Stage 2 -> Stage 3 safety ceiling: never stall UI past 320 ms
      this.warmupTimerId = window.setTimeout(revealNow, 320);
      this.loadTimelineTexturesStaged(revealNow);
      return true;
    } catch (err) {
      console.error("[LoomScene] Scene initialization failed:", err);
      this.dispose();
      this.contextLostCb?.();
      return false;
    }
  }

  private applyCameraOffset(w: number, h: number, focusBlend: number): void {
    if (!this.camera) return;
    // Overview/Explore vanishing point: 52% height desktop (40% mobile)
    // Focus framing on desktop places focused frame at 34% viewport width (offset X rightwards shifts target left!)
    const defaultVpY = this.quality.isMobile ? 0.4 : 0.52;
    const focusVpY = this.quality.isMobile ? 0.3 : this.quality.isCompactViewport ? 0.34 : 0.5;
    const vpY = lerp(defaultVpY, focusVpY, focusBlend);

    const vpX =
      !this.quality.isCompactViewport && !this.quality.isMobile
        ? lerp(0.5, 0.34, focusBlend)
        : 0.5;

    const xOffset = Math.round((0.5 - vpX) * w);
    const yOffset = Math.round((0.5 - vpY) * h);
    this.camera.setViewOffset(w, h, xOffset, yOffset, w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private buildLights(scene: THREE.Scene): void {
    // Primary core light radiating into concentric bronze rings & frames with natural distance falloff
    const loomLight = new THREE.PointLight(0xffb52e, 185, 92, 1.78);
    loomLight.position.set(0, 0, -52);
    scene.add(loomLight);

    // Inner gear kicker casting soft golden reflections across inner bronze rings & stator lugs
    const innerRingKicker = new THREE.PointLight(0xffe194, 42, 24, 1.7);
    innerRingKicker.position.set(0, 0, -56.5);
    scene.add(innerRingKicker);

    // Restrained warm edge fill for foreground metallic frame bezels without washing out dark recesses
    const camFill = new THREE.PointLight(0xf5c45e, 0.32, 34, 1.6);
    camFill.position.set(0, 1.2, 1.5);
    scene.add(camFill);

    const ambient = new THREE.AmbientLight(0x2b1b0c, 0.36);
    scene.add(ambient);
  }

  private buildLoomMachine(scene: THREE.Scene): void {
    if (!this.materials || !this.glowTexture) return;

    const loomGroup = new THREE.Group();
    scene.add(loomGroup);
    this.loomGroup = loomGroup;

    const coreGeo = new THREE.SphereGeometry(1.25, 48, 36);
    this.geometriesToDispose.push(coreGeo);

    const coreMat = new THREE.ShaderMaterial({
      vertexShader: LOOM_CORE_VERTEX,
      fragmentShader: LOOM_CORE_FRAGMENT,
      fog: false,
      toneMapped: false,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uIgnite: { value: 1 },
        uLimePulse: { value: 0 },
      },
    });
    this.materialsToDispose.push(coreMat);
    this.coreMat = coreMat;

    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.set(0, 0, -60);
    loomGroup.add(coreMesh);

    const glowMat = new THREE.SpriteMaterial({
      map: this.glowTexture,
      color: 0xffcf6e,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.materialsToDispose.push(glowMat);
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.scale.set(16, 16, 1);
    glowSprite.position.set(0, 0, -60);
    loomGroup.add(glowSprite);
    this.coreGlowSprite = glowSprite;

    const makeToothedRing = (
      z: number,
      r: number,
      tube: number,
      teethCount: number,
      omega: number,
    ) => {
      const holder = new THREE.Group();
      holder.position.set(0, 0, z);

      const torusGeo = new THREE.TorusGeometry(r, tube, 14, 96);
      this.geometriesToDispose.push(torusGeo);
      holder.add(new THREE.Mesh(torusGeo, this.materials!.bronzeMat));

      if (teethCount > 0) {
        const toothGeo = new THREE.BoxGeometry(tube * 1.4, tube * 2.2, tube * 1.6);
        this.geometriesToDispose.push(toothGeo);
        const teethMesh = new THREE.InstancedMesh(
          toothGeo,
          this.materials!.bezelClampMat,
          teethCount,
        );
        const dummy = new THREE.Object3D();
        for (let i = 0; i < teethCount; i += 1) {
          const ang = (i / teethCount) * Math.PI * 2;
          dummy.position.set(
            Math.cos(ang) * (r + tube * 1.15),
            Math.sin(ang) * (r + tube * 1.15),
            0,
          );
          dummy.rotation.set(0, 0, ang);
          dummy.updateMatrix();
          teethMesh.setMatrixAt(i, dummy.matrix);
        }
        teethMesh.instanceMatrix.needsUpdate = true;
        holder.add(teethMesh);
      }

      loomGroup.add(holder);
      this.rings.push({ mesh: holder, omega });
    };

    makeToothedRing(-59, 2.4, 0.12, 24, +0.32);
    makeToothedRing(-57, 3.6, 0.16, 36, -0.21);

    const r3Holder = new THREE.Group();
    r3Holder.position.set(0, 0, -55);
    const arcSpan = (100 * Math.PI) / 180;
    for (let k = 0; k < 3; k += 1) {
      const arcGeo = new THREE.TorusGeometry(5.2, 0.22, 14, 42, arcSpan);
      this.geometriesToDispose.push(arcGeo);
      const arcMesh = new THREE.Mesh(arcGeo, this.materials.bronzeMat);
      arcMesh.rotation.z = k * ((120 * Math.PI) / 180);
      r3Holder.add(arcMesh);
    }
    loomGroup.add(r3Holder);
    this.rings.push({ mesh: r3Holder, omega: +0.13 });

    makeToothedRing(-52, 7.2, 0.2, 60, -0.08);

    const bulbGeo = new THREE.SphereGeometry(0.18, 12, 10);
    this.geometriesToDispose.push(bulbGeo);
    const bulbMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      fog: false,
      toneMapped: false,
    });
    this.materialsToDispose.push(bulbMat);

    const lampMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, 25);
    lampMesh.position.set(0, 0, -50.5);
    const lampDummy = new THREE.Object3D();
    const amberCol = new THREE.Color(0xffb52e);
    const limeCol = new THREE.Color(0xb7f536);

    for (let i = 0; i < 25; i += 1) {
      const ang = (i / 25) * Math.PI * 2;
      lampDummy.position.set(Math.sin(ang) * 9.0, Math.cos(ang) * 9.0, 0);
      lampDummy.updateMatrix();
      lampMesh.setMatrixAt(i, lampDummy.matrix);
      lampMesh.setColorAt(i, i === 0 ? limeCol : amberCol);
    }
    lampMesh.instanceMatrix.needsUpdate = true;
    if (lampMesh.instanceColor) lampMesh.instanceColor.needsUpdate = true;
    loomGroup.add(lampMesh);
    this.lampRingMesh = lampMesh;
    this.rings.push({ mesh: lampMesh, omega: +0.03 });

    const statorGeo = new THREE.TorusGeometry(10.0, 0.3, 14, 96);
    this.geometriesToDispose.push(statorGeo);
    const statorMesh = new THREE.Mesh(statorGeo, this.materials.bronzeDarkMat);
    statorMesh.position.set(0, 0, -50);
    loomGroup.add(statorMesh);

    const lugGeo = new THREE.BoxGeometry(0.9, 0.5, 0.5);
    this.geometriesToDispose.push(lugGeo);
    for (const item of LOOM_TIMELINES) {
      const ang = item.dialAngleRad;
      const lugMat = new THREE.MeshStandardMaterial({
        color: 0x3b2812,
        metalness: 0.78,
        roughness: 0.35,
        emissive: new THREE.Color(item.tint),
        emissiveIntensity: 0.55,
      });
      this.materialsToDispose.push(lugMat);
      const lugMesh = new THREE.Mesh(lugGeo, lugMat);
      lugMesh.position.set(Math.sin(ang) * 10.0, Math.cos(ang) * 10.0, -50);
      lugMesh.rotation.z = -ang;
      loomGroup.add(lugMesh);
      this.statorLugs.push({ mat: lugMat });
    }
  }

  private populateStatorNumerals(): void {
    if (!this.loomGroup) return;
    const atlas = createStatorNumeralAtlasTexture();
    this.texturesToDispose.push(atlas);

    for (let i = 0; i < 12; i += 1) {
      const item = LOOM_TIMELINES[i];
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cellTex = atlas.clone();
      cellTex.needsUpdate = true;
      cellTex.repeat.set(0.25, 1 / 3);
      cellTex.offset.set(col * 0.25, 1 - (row + 1) / 3);
      this.texturesToDispose.push(cellTex);

      const spMat = new THREE.SpriteMaterial({
        map: cellTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        fog: false,
      });
      this.materialsToDispose.push(spMat);
      const sp = new THREE.Sprite(spMat);
      sp.scale.set(1.1, 1.1, 1);
      sp.position.set(
        Math.sin(item.dialAngleRad) * 11.2,
        Math.cos(item.dialAngleRad) * 11.2,
        -49.9,
      );
      this.loomGroup.add(sp);
    }
  }

  private buildRibs(scene: THREE.Scene): void {
    if (!this.materials) return;

    const thinGeo = new THREE.TorusGeometry(13.5, 0.16, 10, 72);
    const thickGeo = new THREE.TorusGeometry(13.5, 0.3, 12, 72);
    const glowLineGeo = new THREE.TorusGeometry(13.18, 0.03, 8, 72);
    const bracketGeo = new THREE.BoxGeometry(0.42, 0.42, 0.65);
    this.geometriesToDispose.push(thinGeo, thickGeo, glowLineGeo, bracketGeo);

    for (let i = 0; i < RIB_COUNT; i += 1) {
      const ribGroup = new THREE.Group();
      const isThick = i % 2 === 0;
      const ribMesh = new THREE.Mesh(
        isThick ? thickGeo : thinGeo,
        this.materials.bronzeDarkMat,
      );
      ribGroup.add(ribMesh);

      if (isThick) {
        const bracketInst = new THREE.InstancedMesh(
          bracketGeo,
          this.materials.bronzeMat,
          8,
        );
        const dummy = new THREE.Object3D();
        for (let b = 0; b < 8; b += 1) {
          const ang = (b / 8) * Math.PI * 2;
          dummy.position.set(Math.cos(ang) * 13.5, Math.sin(ang) * 13.5, 0);
          dummy.rotation.set(0, 0, ang);
          dummy.updateMatrix();
          bracketInst.setMatrixAt(b, dummy.matrix);
        }
        bracketInst.instanceMatrix.needsUpdate = true;
        ribGroup.add(bracketInst);
      }

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffb52e,
        transparent: true,
        opacity: 0.45,
        fog: true,
      });
      this.materialsToDispose.push(ringMat);
      ribGroup.add(new THREE.Mesh(glowLineGeo, ringMat));

      const baseZOffset = (i / RIB_COUNT) * RIB_LOOP_LEN;
      ribGroup.position.set(0, 0, -66 + baseZOffset);
      scene.add(ribGroup);

      this.ribs.push({ group: ribGroup, ringMat, baseZOffset });
    }
  }

  private buildLightShaft(scene: THREE.Scene): void {
    // Soft radial corona with gentle volumetric rays centered strictly inside the Loom rings (no conical edge polygon)
    const coronaGeo = new THREE.PlaneGeometry(38, 38);
    this.geometriesToDispose.push(coronaGeo);

    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: SHAFT_VERTEX,
      fragmentShader: SHAFT_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uEnableNoise: { value: this.quality.enableShaftNoise ? 1 : 0 },
        uIntensity: { value: 1 },
      },
    });
    this.materialsToDispose.push(coronaMat);
    this.shaftMat = coronaMat;

    const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
    coronaMesh.position.set(0, 0, -59.6);
    scene.add(coronaMesh);

    if (this.glowTexture) {
      const hazeMat = new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: 0xd58a38,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      this.materialsToDispose.push(hazeMat);
      const hazeSprite = new THREE.Sprite(hazeMat);
      hazeSprite.scale.set(42, 42, 1);
      hazeSprite.position.set(0, 0, -58);
      scene.add(hazeSprite);
      this.hazeSprite = hazeSprite;
    }
  }

  private buildDust(scene: THREE.Scene): void {
    const count = this.quality.dustCount;
    const pos = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);

    for (let i = 0; i < count; i += 1) {
      const s1 = fract(Math.sin((i + 1) * 12.9898) * 43758.5453);
      const s2 = fract(Math.sin((i + 1) * 78.233) * 28411.1923);
      const s3 = fract(Math.sin((i + 1) * 39.425) * 19283.7311);
      const angle = s1 * Math.PI * 2;
      const radius = 1.6 + s2 * 10.8;

      base[i * 3 + 0] = Math.cos(angle) * radius;
      base[i * 3 + 1] = Math.sin(angle) * radius;
      base[i * 3 + 2] = s3 * CORRIDOR_LEN;

      pos[i * 3 + 0] = base[i * 3 + 0];
      pos[i * 3 + 1] = base[i * 3 + 1];
      pos[i * 3 + 2] = Z_FAR + base[i * 3 + 2];
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.geometriesToDispose.push(geo);

    const mat = new THREE.PointsMaterial({
      color: 0xffc65c,
      map: this.glowTexture ?? undefined,
      size: 0.22,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      depthWrite: false,
    });
    this.materialsToDispose.push(mat);

    const pts = new THREE.Points(geo, mat);
    scene.add(pts);
    this.dustPoints = pts;
    this.dustBase = base;
  }

  private buildSelectionPacketAndEmbers(scene: THREE.Scene): void {
    if (!this.glowTexture) return;

    const pktMat = new THREE.SpriteMaterial({
      map: this.glowTexture,
      color: 0xb7f536,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.materialsToDispose.push(pktMat);
    const sprite = new THREE.Sprite(pktMat);
    sprite.scale.set(2.4, 2.4, 1);
    sprite.visible = false;
    scene.add(sprite);
    this.packetSprite = sprite;

    const emberPos = new Float32Array(MAX_EMBERS * 3);
    const emberVel = new Float32Array(MAX_EMBERS * 3);
    const emberOrig = new Float32Array(MAX_EMBERS * 3);

    for (let i = 0; i < MAX_EMBERS; i += 1) {
      const s1 = fract(Math.sin((i + 1) * 23.14) * 31415.92);
      const s2 = fract(Math.sin((i + 1) * 51.73) * 27182.81);
      const s3 = fract(Math.sin((i + 1) * 91.19) * 16180.33);
      emberVel[i * 3 + 0] = (s1 - 0.5) * 3.8;
      emberVel[i * 3 + 1] = 0.8 + s2 * 3.4;
      emberVel[i * 3 + 2] = (s3 - 0.5) * 2.4;
    }

    const emberGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(emberPos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    emberGeo.setAttribute("position", posAttr);
    this.geometriesToDispose.push(emberGeo);

    const emberMat = new THREE.PointsMaterial({
      color: 0xff7a1a,
      size: 0.22,
      transparent: true,
      opacity: 0,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.materialsToDispose.push(emberMat);

    const emberPts = new THREE.Points(emberGeo, emberMat);
    emberPts.visible = false;
    emberPts.frustumCulled = false;
    scene.add(emberPts);

    this.emberPoints = emberPts;
    this.emberMat = emberMat;
    this.emberVelocities = emberVel;
    this.emberOriginals = emberOrig;
  }

  private buildFramesAndThreads(scene: THREE.Scene): void {
    if (!this.materials) return;

    for (const item of LOOM_TIMELINES) {
      const group = new THREE.Group();

      const bezelGeo = buildMergedBezelGeometry(item.w, item.h);
      this.geometriesToDispose.push(bezelGeo);
      const bezelMesh = new THREE.Mesh(bezelGeo, this.materials.bronzeMat);
      group.add(bezelMesh);

      const winGeo = new THREE.PlaneGeometry(item.w, item.h);
      this.geometriesToDispose.push(winGeo);
      const winMat = createWindowShaderMaterial(
        item.tint,
        this.materials.fallbackWhiteTex,
      );
      this.materialsToDispose.push(winMat);
      const windowMesh = new THREE.Mesh(winGeo, winMat);
      windowMesh.position.z = 0.02;
      group.add(windowMesh);

      const lampGeo = buildInnerLampStripGeometry(item.w, item.h);
      this.geometriesToDispose.push(lampGeo);
      const lampMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(item.tint),
        transparent: true,
        opacity: 0.65,
      });
      this.materialsToDispose.push(lampMat);
      group.add(new THREE.Mesh(lampGeo, lampMat));

      const plateTex = createFramePlateTexture(item.code, item.title, item.tint);
      this.texturesToDispose.push(plateTex);
      const plateGeo = new THREE.PlaneGeometry(
        Math.min(item.w * 0.96, 4.4),
        0.54,
      );
      this.geometriesToDispose.push(plateGeo);
      const plateMat = new THREE.MeshBasicMaterial({
        map: plateTex,
        transparent: true,
        opacity: 0,
      });
      this.materialsToDispose.push(plateMat);
      const plateMesh = new THREE.Mesh(plateGeo, plateMat);
      plateMesh.position.set(0, -item.h / 2 - 0.36, 0.08);
      group.add(plateMesh);

      const topTagTex = createFrameTopTagTexture(item.code, item.tint);
      this.texturesToDispose.push(topTagTex);
      const topTagGeo = new THREE.PlaneGeometry(
        Math.min(item.w * 0.86, 3.8),
        0.32,
      );
      this.geometriesToDispose.push(topTagGeo);
      const topTagMat = new THREE.MeshBasicMaterial({
        map: topTagTex,
        transparent: true,
        opacity: 0,
      });
      this.materialsToDispose.push(topTagMat);
      const topTagMesh = new THREE.Mesh(topTagGeo, topTagMat);
      topTagMesh.position.set(0, item.h / 2 + 0.25, 0.08);
      group.add(topTagMesh);

      const hitGeo = new THREE.PlaneGeometry(item.w + 0.5, item.h + 0.5);
      this.geometriesToDispose.push(hitGeo);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      this.materialsToDispose.push(hitMat);
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { timelineId: item.id };
      hitMesh.position.z = 0.1;
      group.add(hitMesh);

      scene.add(group);

      const vertCount = THREAD_SAMPLES * 2;
      const posArr = new Float32Array(vertCount * 3);
      const prevArr = new Float32Array(vertCount * 3);
      const nextArr = new Float32Array(vertCount * 3);
      const progArr = new Float32Array(vertCount);
      const sideArr = new Float32Array(vertCount);
      const idxArr: number[] = [];

      for (let s = 0; s < THREAD_SAMPLES; s += 1) {
        const p = s / (THREAD_SAMPLES - 1);
        progArr[s * 2] = p;
        progArr[s * 2 + 1] = p;
        sideArr[s * 2] = -1;
        sideArr[s * 2 + 1] = 1;
        if (s < THREAD_SAMPLES - 1) {
          const i0 = s * 2;
          idxArr.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
        }
      }

      const threadGeo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(posArr, 3);
      const prevAttr = new THREE.BufferAttribute(prevArr, 3);
      const nextAttr = new THREE.BufferAttribute(nextArr, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      prevAttr.setUsage(THREE.DynamicDrawUsage);
      nextAttr.setUsage(THREE.DynamicDrawUsage);

      threadGeo.setAttribute("position", posAttr);
      threadGeo.setAttribute("aPrevPos", prevAttr);
      threadGeo.setAttribute("aNextPos", nextAttr);
      threadGeo.setAttribute("aProgress", new THREE.BufferAttribute(progArr, 1));
      threadGeo.setAttribute("aSide", new THREE.BufferAttribute(sideArr, 1));
      threadGeo.setIndex(idxArr);
      this.geometriesToDispose.push(threadGeo);

      const baseGold = new THREE.Color(0xf5c45e);
      const branchTint = new THREE.Color(item.tint);
      const mixedCol = baseGold.lerp(branchTint, 0.35);

      const threadMat = new THREE.ShaderMaterial({
        vertexShader: THREAD_VERTEX,
        fragmentShader: THREAD_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        uniforms: {
          uWidth: { value: 0.035 },
          uReveal: { value: 1 },
          uColor: { value: mixedCol },
          uPulseColor: { value: new THREE.Color(0xfff3c4) },
          uPulseU: { value: 0 },
          uHot: { value: 0 },
          uAlpha: { value: 0.7 },
        },
      });
      this.materialsToDispose.push(threadMat);

      const threadMesh = new THREE.Mesh(threadGeo, threadMat);
      threadMesh.frustumCulled = false;
      scene.add(threadMesh);

      this.frames.push({
        item,
        group,
        windowMesh,
        bezelMesh,
        lampMat,
        plateMat,
        plateTex,
        topTagMat,
        topTagTex,
        hitMesh,
        textureLoadedAt: null,
        stdTexture: null,
        hdTexture: null,
        hdLoading: false,
        threadMesh,
        threadPosAttr: posAttr,
        threadPrevAttr: prevAttr,
        threadNextAttr: nextAttr,
        hoverAmount: 0,
        dimAmount: 0,
        pruneAmount: 0,
        openAmount: 0,
        u: item.phase,
        worldPos: new THREE.Vector3(),
        normalVec: new THREE.Vector3(0, 0, 1),
      });
    }
  }

  private loadTimelineTexturesStaged(onForegroundDone?: () => void): void {
    const maxAniso = Math.min(
      4,
      this.renderer?.capabilities.getMaxAnisotropy() ?? 4,
    );

    const loadBatch = (indices: number[], onDone?: () => void) => {
      let remaining = indices.length;
      if (remaining === 0) {
        onDone?.();
        return;
      }
      for (const idx of indices) {
        const frame = this.frames[idx];
        if (!frame) continue;
        this.textureLoader.load(
          frame.item.art,
          (tex) => {
            if (this.disposed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = maxAniso;
            tex.generateMipmaps = true;
            tex.needsUpdate = true;
            this.texturesToDispose.push(tex);
            frame.stdTexture = tex;
            frame.windowMesh.material.uniforms.uMap.value = tex;
            frame.textureLoadedAt = this.simTime;
            remaining -= 1;
            if (remaining === 0) onDone?.();
          },
          undefined,
          () => {
            if (!this.disposed && !frame.stdTexture) {
              const fbTex = createFramePlateTexture(
                frame.item.code,
                frame.item.title,
                frame.item.tint,
              );
              this.texturesToDispose.push(fbTex);
              frame.stdTexture = fbTex;
              frame.windowMesh.material.uniforms.uMap.value = fbTex;
              frame.textureLoadedAt = this.simTime;
            }
            remaining -= 1;
            if (remaining === 0) onDone?.();
          },
        );
      }
    };

    // Foreground panels nearest camera first, then deeper corridor panels
    loadBatch([7, 8, 9, 10, 11, 6], () => {
      onForegroundDone?.();
      if (!this.disposed) {
        loadBatch([5, 4, 3, 2, 1, 0]);
      }
    });
  }

  private attachEvents(container: HTMLElement, canvas: HTMLCanvasElement): void {
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.renderer || !this.camera || this.disposed) return;
      const rw = Math.max(1, container.clientWidth);
      const rh = Math.max(1, container.clientHeight);
      this.quality = detectInitialQuality(rw, rh);
      this.renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, this.quality.dprCap),
      );
      this.renderer.setSize(rw, rh, false);
      this.applyCameraOffset(rw, rh, this.focusProgress);
      if (this.composer && this.bloomPass) {
        this.composer.setSize(rw, rh);
        this.bloomPass.setSize(
          Math.max(1, Math.floor(rw * 0.5)),
          Math.max(1, Math.floor(rh * 0.5)),
        );
      }
    });
    this.resizeObserver.observe(container);

    this.boundWheel = (e: WheelEvent) => {
      if (
        this.reducedMotion ||
        (this.viewState !== "EXPLORE" && this.viewState !== "OVERVIEW")
      ) {
        return;
      }
      e.preventDefault();
      this.summonActive = false;
      this.userTarget += e.deltaY * 0.0045;
    };
    canvas.addEventListener("wheel", this.boundWheel, { passive: false });

    this.boundPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1),
      );

      if (
        this.dragging &&
        (this.viewState === "EXPLORE" || this.viewState === "OVERVIEW")
      ) {
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (dist > 6) {
          this.dragTriggered = true;
          this.summonActive = false;
          const mult = e.pointerType === "touch" ? 0.03 : 0.02;
          const signed = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
          this.userTarget += signed * mult;
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
        }
      }
    };
    canvas.addEventListener("pointermove", this.boundPointerMove);

    this.boundPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        this.pointerNdc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -(((e.clientY - rect.top) / rect.height) * 2 - 1),
        );
      }
      this.dragging = true;
      this.dragTriggered = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
    };
    canvas.addEventListener("pointerdown", this.boundPointerDown);

    this.boundPointerUp = () => {
      if (this.dragging && !this.dragTriggered) {
        if (this.viewState === "FOCUS") {
          // Raycast focused mesh; if clicked away from the focused frame, release back to Loom
          if (this.camera) {
            this.raycaster.setFromCamera(this.pointerNdc, this.camera);
            const focused = this.frames[this.focusedIdx];
            const hits = focused
              ? this.raycaster.intersectObject(focused.hitMesh, false)
              : [];
            if (hits.length === 0) {
              this.backgroundClickCb?.();
            }
          }
        } else if (
          this.viewState === "EXPLORE" ||
          this.viewState === "OVERVIEW"
        ) {
          // Check click target (important for mobile touch where hover isn't active)
          let targetId = this.hoveredId;
          if (!targetId && this.camera) {
            this.raycaster.setFromCamera(this.pointerNdc, this.camera);
            const hitMeshes = this.frames
              .filter((f) => f.windowMesh.material.uniforms.uAlpha.value >= 0.3)
              .map((f) => f.hitMesh);
            const hits = this.raycaster.intersectObjects(hitMeshes, false);
            if (hits.length > 0) {
              targetId = hits[0].object.userData.timelineId as string;
            }
          }
          if (targetId) {
            const found = this.frames.find((f) => f.item.id === targetId);
            if (found) {
              this.selectCb?.(found.item);
            }
          }
        }
      }
      this.dragging = false;
      this.dragTriggered = false;
    };
    window.addEventListener("pointerup", this.boundPointerUp);

    this.boundVisibility = () => {
      this.documentHidden = document.hidden;
      if (!this.documentHidden) {
        this.lastTickMs = performance.now();
      }
    };
    document.addEventListener("visibilitychange", this.boundVisibility);

    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.contextLostCb?.();
    };
    canvas.addEventListener("webglcontextlost", this.boundContextLost);
  }

  private loop = (nowMs: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    if (this.documentHidden || this.contextLost) return;

    const rawDtMs = nowMs - this.lastTickMs;
    this.lastTickMs = nowMs;
    const dt = clamp(rawDtMs / 1000, 0.001, 0.05);

    if (this.tierMonitor.sample(rawDtMs, this.quality)) {
      if (this.shaftMat) {
        this.shaftMat.uniforms.uEnableNoise.value = this.quality.enableShaftNoise
          ? 1
          : 0;
      }
      if (this.renderer) {
        this.renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, this.quality.dprCap),
        );
      }
    }

    this.updateScene(dt);
    this.renderFrame();
  };

  private triggerEmberBurst(): void {
    if (
      !this.quality.enableEmbers ||
      !this.emberPoints ||
      !this.emberOriginals
    ) {
      return;
    }
    const posAttr = this.emberPoints.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    let slot = 0;

    for (let i = 0; i < this.frames.length; i += 1) {
      if (i === this.focusedIdx) continue;
      const f = this.frames[i];
      for (let p = 0; p < EMBER_PER_FRAME; p += 1) {
        const idx = slot * 3;
        const rx = fract(Math.sin((p + 1) * 17.13) * 4375.54) - 0.5;
        const ry = fract(Math.sin((p + 1) * 31.71) * 2941.19) - 0.5;
        const ox = f.group.position.x + rx * f.item.w * 0.85;
        const oy = f.group.position.y + ry * f.item.h * 0.85;
        const oz = f.group.position.z;

        this.emberOriginals[idx + 0] = ox;
        this.emberOriginals[idx + 1] = oy;
        this.emberOriginals[idx + 2] = oz;
        arr[idx + 0] = ox;
        arr[idx + 1] = oy;
        arr[idx + 2] = oz;
        slot += 1;
      }
    }
    posAttr.needsUpdate = true;
    this.emberPoints.visible = true;
    this.emberBurstElapsed = 0;
  }

  private updateScene(dt: number): void {
    const cam = this.camera;
    if (!cam) return;

    this.simTime += dt;

    // 1. Master Intro Timing (supports 6x smooth skip-ahead)
    if (this.viewState === "INTRO" && !this.reducedMotion) {
      this.introElapsed = Math.min(
        this.introDuration,
        this.introElapsed + dt * this.introSpeedMult,
      );
      if (this.introElapsed >= this.introDuration) {
        this.introSpeedMult = 1;
        this.viewState = "OVERVIEW";
        this.stateCb?.("OVERVIEW");
      }
    }

    const introSec = this.reducedMotion ? 2.6 : this.introElapsed;
    const introCore = this.reducedMotion
      ? 1
      : easeOutExpo(clamp((introSec - 0.12) / 0.65, 0, 1));
    const introRingSpin = this.reducedMotion
      ? 1
      : smoothstep(0.18, 0.85, introSec);
    const introThreads = this.reducedMotion
      ? 1
      : smoothstep(0.55, 1.35, introSec);
    const introFrames = this.reducedMotion
      ? 1
      : smoothstep(0.75, 1.65, introSec);

    // 2. Summon target easing over 1.2 s
    if (this.summonActive) {
      this.summonElapsed += dt;
      const p = easeOutCubic(clamp(this.summonElapsed / this.summonDuration, 0, 1));
      this.userTarget = lerp(this.summonStartTarget, this.summonEndTarget, p);
      if (this.summonElapsed >= this.summonDuration) {
        this.summonActive = false;
      }
    }

    // 3. Threading & Releasing state machines
    const isLockedMode =
      this.viewState === "THREADING" ||
      this.viewState === "FOCUS" ||
      this.viewState === "FOLDING" ||
      this.viewState === "NAVIGATING";

    if (this.viewState === "THREADING") {
      this.threadingElapsed += dt;
      if (this.threadingElapsed >= 0.1 && this.emberBurstElapsed < 0) {
        this.triggerEmberBurst();
      }
      if (this.threadingElapsed >= 1.25) {
        this.focusProgress = 1;
        this.viewState = "FOCUS";
        this.stateCb?.("FOCUS");
        if (this.focusedIdx >= 0) {
          this.focusReadyCb?.(
            this.frames[this.focusedIdx].item,
            this.getFocusedCenterPercent(),
          );
        }
      }
    } else if (this.viewState === "RELEASING") {
      this.releasingElapsed += dt;
      if (this.releasingElapsed >= 1.0) {
        this.focusedIdx = -1;
        this.focusProgress = 0;
        const queued = this.queuedSelectAfterReleaseId;
        this.queuedSelectAfterReleaseId = null;
        this.viewState = "EXPLORE";
        this.stateCb?.("EXPLORE");
        if (queued) {
          this.select(queued);
        }
      }
    }

    // 4. Explore Dolly & Time-Slip
    const dollyTarget =
      this.viewState === "EXPLORE" || isLockedMode ? 1 : 0;
    this.exploreDolly = lerp(
      this.exploreDolly,
      dollyTarget,
      1 - Math.exp(-dt / 0.55),
    );
    if (this.exploreBoostTimer > 0) {
      this.exploreBoostTimer = Math.max(0, this.exploreBoostTimer - dt);
    }

    const sinceLeaveMs = performance.now() - this.pointerLeaveStamp;
    const desiredScale = isLockedMode
      ? 0
      : this.hoveredId !== null
        ? 0.12
        : sinceLeaveMs < 250
          ? this.timeScale
          : 1.0;
    this.timeScale = lerp(
      this.timeScale,
      desiredScale,
      1 - Math.exp(-dt / 0.35),
    );

    const speedBoost = this.exploreBoostTimer > 0 ? 2.6 : 1.0;
    const targetFlow = this.reducedMotion
      ? 0
      : CRUISE_SPEED * this.timeScale * introFrames * speedBoost;
    this.flowSpeed = lerp(this.flowSpeed, targetFlow, 1 - Math.exp(-dt / 0.45));

    this.autoOffset += this.flowSpeed * dt;
    this.userOffset = lerp(
      this.userOffset,
      this.userTarget,
      1 - Math.exp(-dt / 0.36),
    );
    const offset = this.autoOffset + this.userOffset;

    // 5. Global Pulse Front & Ring Spin
    this.pulseTime += dt;
    if (this.pulseTime >= 2.5) {
      this.pulseTime -= 2.5;
      this.pulseIndex += 1;
    }
    const pulseProgress = (this.pulseTime * 24) / CORRIDOR_LEN;
    const isLimePulse = this.pulseIndex % 10 === 0;

    if (this.coreMat) {
      this.coreMat.uniforms.uTime.value = this.simTime;
      this.coreMat.uniforms.uIgnite.value = introCore;
      this.coreMat.uniforms.uLimePulse.value =
        isLimePulse && pulseProgress < 0.25 ? 1 - pulseProgress / 0.25 : 0;
    }
    if (this.coreGlowSprite) {
      this.coreGlowSprite.material.opacity = 0.68 * introCore;
    }
    if (this.hazeSprite) {
      this.hazeSprite.material.opacity = 0.22 * introCore;
    }

    const ringSpinFactor =
      (1 + 0.4 * (this.flowSpeed / CRUISE_SPEED)) * introRingSpin;
    if (!this.reducedMotion) {
      for (const r of this.rings) {
        r.mesh.rotation.z += r.omega * ringSpinFactor * dt;
      }
    }

    // 6. Ribs synced with stream offset
    for (let i = 0; i < this.ribs.length; i += 1) {
      const rib = this.ribs[i];
      const ribIntro = this.reducedMotion
        ? 1
        : smoothstep(1.0 + i * 0.045, 1.45 + i * 0.045, introSec);
      const ribZ = -66 + ((rib.baseZOffset + offset) % RIB_LOOP_LEN);
      const uRib = clamp((ribZ - -66) / RIB_LOOP_LEN, 0, 1);
      const pulseHit = Math.exp(-Math.pow((uRib - pulseProgress) * 9, 2));

      rib.group.position.z = ribZ;
      rib.ringMat.color.setHex(
        isLimePulse && pulseHit > 0.25 ? 0xb7f536 : 0xffb52e,
      );
      rib.ringMat.opacity =
        (0.25 + 0.75 * Math.pow(1 - uRib, 1.2) + pulseHit * 0.4) * ribIntro;
    }

    if (this.shaftMat) {
      this.shaftMat.uniforms.uTime.value = this.simTime;
      this.shaftMat.uniforms.uIntensity.value = introCore;
    }

    if (this.dustPoints && this.dustBase) {
      const posAttr = this.dustPoints.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const count = this.quality.dustCount;
      for (let i = 0; i < count; i += 1) {
        const zLocal =
          (this.dustBase[i * 3 + 2] + offset * 0.85) % CORRIDOR_LEN;
        arr[i * 3 + 2] = Z_FAR + zLocal;
      }
      posAttr.needsUpdate = true;
    }

    // 7. Ember Prune Burst Update (1.2 s lifetime)
    if (
      this.emberBurstElapsed >= 0 &&
      this.emberPoints &&
      this.emberMat &&
      this.emberVelocities &&
      this.emberOriginals
    ) {
      this.emberBurstElapsed += dt;
      const eT = clamp(this.emberBurstElapsed / 1.2, 0, 1);
      const posAttr = this.emberPoints.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < MAX_EMBERS; i += 1) {
        const idx = i * 3;
        arr[idx + 0] =
          this.emberOriginals[idx + 0] +
          this.emberVelocities[idx + 0] * this.emberBurstElapsed;
        arr[idx + 1] =
          this.emberOriginals[idx + 1] +
          this.emberVelocities[idx + 1] * this.emberBurstElapsed;
        arr[idx + 2] =
          this.emberOriginals[idx + 2] +
          this.emberVelocities[idx + 2] * this.emberBurstElapsed;
      }
      posAttr.needsUpdate = true;
      this.emberMat.opacity = Math.sin((1 - eT) * Math.PI * 0.5);
      if (eT >= 1) {
        this.emberPoints.visible = false;
        this.emberBurstElapsed = -1;
      }
    }

    // 8. Camera Pose (Overview/Explore vs Threading/Focus vs Releasing)
    if (!this.reducedMotion) {
      const px = clamp(this.pointerNdc.x, -1, 1);
      const py = clamp(this.pointerNdc.y, -1, 1);
      this.pointerSmooth.lerp(
        this.tmpVec2.set(px, py),
        1 - Math.exp(-dt / 0.25),
      );
    } else {
      this.pointerSmooth.set(0, 0);
    }

    if (this.viewState === "THREADING") {
      const camT = clamp((this.threadingElapsed - 0.2) / 1.05, 0, 1);
      const posEased = easeOutQuart(camT);
      const lookEased = easeOutQuad(camT);
      const fovEased = easeOutCubic(camT);

      cam.position.lerpVectors(this.camStartPos, this.camEndPos, posEased);
      this.lookAtTarget.lerpVectors(
        this.lookStartPos,
        this.lookEndPos,
        lookEased,
      );
      cam.fov = lerp(this.fovStart, this.fovEnd, fovEased);
      this.focusProgress = posEased;
      if (this.container) {
        this.applyCameraOffset(
          this.container.clientWidth,
          this.container.clientHeight,
          this.focusProgress,
        );
      }
    } else if (this.viewState === "FOCUS" || this.viewState === "FOLDING") {
      const swayX = this.pointerSmooth.x * 0.35;
      const swayY = this.pointerSmooth.y * 0.25;
      cam.position.set(
        this.camEndPos.x + swayX,
        this.camEndPos.y + swayY,
        this.camEndPos.z,
      );
      this.lookAtTarget.copy(this.lookEndPos);
    } else if (this.viewState === "RELEASING") {
      const relT = clamp(this.releasingElapsed / 0.9, 0, 1);
      const posEased = easeOutQuart(relT);
      const lookEased = easeOutQuad(relT);
      const fovEased = easeOutCubic(relT);

      cam.position.lerpVectors(this.camStartPos, this.camEndPos, posEased);
      this.lookAtTarget.lerpVectors(
        this.lookStartPos,
        this.lookEndPos,
        lookEased,
      );
      cam.fov = lerp(this.fovStart, this.fovEnd, fovEased);
      this.focusProgress = 1 - posEased;
      if (this.container) {
        this.applyCameraOffset(
          this.container.clientWidth,
          this.container.clientHeight,
          this.focusProgress,
        );
      }
    } else {
      cam.position.x = this.pointerSmooth.x * 0.9;
      cam.position.y = 0.5 + this.pointerSmooth.y * 0.5;
      cam.position.z = lerp(0, -4.5, this.exploreDolly);
      cam.fov = lerp(
        this.quality.isMobile ? 62 : this.quality.isCompactViewport ? 50 : 46,
        this.quality.isMobile ? 62 : 50,
        this.exploreDolly,
      );
      cam.updateProjectionMatrix();
      this.lookAtTarget.set(this.pointerSmooth.x * 0.3, 0.2, -60);
    }

    cam.lookAt(this.lookAtTarget);
    if (!this.reducedMotion && this.viewState !== "FOCUS") {
      cam.rotation.z +=
        Math.sin((this.simTime * Math.PI * 2) / 14) * ((0.4 * Math.PI) / 180);
    }

    // 9. Hover Raycast (active from 2.6 s intro onwards on fine pointers)
    const canHover =
      (this.viewState === "EXPLORE" ||
        this.viewState === "OVERVIEW" ||
        (this.viewState === "INTRO" && introSec >= 2.6)) &&
      !this.quality.isMobile;

    if (canHover && this.pointerNdc.x <= 1 && this.pointerNdc.x >= -1) {
      this.raycastFrameToggle = (this.raycastFrameToggle + 1) % 2;
      if (this.raycastFrameToggle === 0) {
        this.raycaster.setFromCamera(this.pointerNdc, cam);
        const hits: THREE.Object3D[] = [];
        for (const f of this.frames) {
          if (f.windowMesh.material.uniforms.uAlpha.value >= 0.3) {
            hits.push(f.hitMesh);
          }
        }
        const intersects = this.raycaster.intersectObjects(hits, false);
        const nextHover =
          intersects.length > 0
            ? (intersects[0].object.userData.timelineId as string)
            : this.summonActive
              ? this.summonTargetId
              : null;

        if (nextHover !== this.hoveredId) {
          if (this.hoveredId !== null) {
            const old = this.frames.find((f) => f.item.id === this.hoveredId);
            if (old) this.unloadHdTexture(old);
            if (nextHover === null) {
              this.pointerLeaveStamp = performance.now();
            }
          }
          this.hoveredId = nextHover;
          this.hoveredDurationMs = 0;
          if (this.canvas) {
            this.canvas.style.cursor = nextHover ? "pointer" : "default";
          }
        }
      }
    } else if (!canHover && this.hoveredId !== null && !isLockedMode) {
      this.hoveredId = null;
      this.hoveredDurationMs = 0;
      if (this.canvas) this.canvas.style.cursor = "default";
    }

    // Load HD texture lazily after 300ms desktop hover
    if (this.hoveredId) {
      this.hoveredDurationMs += dt * 1000;
      if (this.hoveredDurationMs >= 300) {
        const hf = this.frames.find((f) => f.item.id === this.hoveredId);
        if (hf) this.loadHdTexture(hf);
      }
    }

    // 10. Update all 12 Window Frames, Prune/Open Shaders, Threads & Packet
    const xSpread = this.quality.isMobile
      ? 3.4
      : this.quality.isCompactViewport
        ? 5.0
        : 6.5;
    const baseFrameScale = this.quality.isMobile
      ? 0.62
      : this.quality.isCompactViewport
        ? 0.85
        : 1.0;

    let hoveredTelemetry: HoveredFrameTelemetry | null = null;

    for (let i = 0; i < this.frames.length; i += 1) {
      const f = this.frames[i];
      const u = this.reducedMotion
        ? lerp(0.12, 0.88, i / 11)
        : fract(f.item.phase + offset / CORRIDOR_LEN);
      f.u = u;

      const z = Z_FAR + u * CORRIDOR_LEN;
      const x = f.item.side * (1.1 + xSpread * Math.pow(u, 1.5));
      const swayY =
        this.reducedMotion || isLockedMode
          ? 0
          : 0.35 * Math.sin(this.simTime * 0.5 + i) * u;
      const y = f.item.yBase * (0.25 + 0.75 * u) + swayY;

      const isFocusedFrame = this.focusedIdx === i;
      const isHov =
        this.hoveredId === f.item.id || this.railHoverId === f.item.id;
      const hasAnyHover = this.hoveredId !== null || this.railHoverId !== null;

      // Prune & Open state interpolation
      let targetPrune = 0;
      let targetOpen = 0;
      if (this.viewState === "THREADING") {
        targetPrune = isFocusedFrame
          ? 0
          : clamp((this.threadingElapsed - 0.1) / 0.7, 0, 1);
        targetOpen = isFocusedFrame
          ? clamp((this.threadingElapsed - 0.9) / 0.6, 0, 1)
          : 0;
      } else if (this.viewState === "FOCUS" || this.viewState === "FOLDING") {
        targetPrune = isFocusedFrame ? 0 : 1;
        targetOpen = isFocusedFrame ? 1 : 0;
      } else if (this.viewState === "RELEASING") {
        targetPrune = isFocusedFrame
          ? 0
          : 1 - clamp(this.releasingElapsed / 0.6, 0, 1);
        targetOpen = 0;
      }

      f.pruneAmount = lerp(
        f.pruneAmount,
        targetPrune,
        1 - Math.exp(-dt / 0.14),
      );
      f.openAmount = lerp(f.openAmount, targetOpen, 1 - Math.exp(-dt / 0.2));

      f.hoverAmount = lerp(
        f.hoverAmount,
        isHov && !isLockedMode ? 1 : 0,
        1 - Math.exp(-dt / 0.12),
      );
      f.dimAmount = lerp(
        f.dimAmount,
        hasAnyHover && !isHov && !isLockedMode ? 1 : 0,
        1 - Math.exp(-dt / 0.18),
      );

      const scaleBase =
        lerp(0.3, 1.0, smoothstep(0, 0.12, u)) * baseFrameScale;
      const scaleLift =
        (1 + 0.08 * f.hoverAmount) * (1 - 0.08 * f.pruneAmount);
      const viewDepth = cam.position.z - z;
      const alpha =
        (isFocusedFrame && isLockedMode
          ? 1
          : smoothstep(0, 0.06, u) * smoothstep(2.0, 5.0, viewDepth)) *
        introFrames *
        (1 - f.pruneAmount);

      f.worldPos.set(x, y, z);
      f.group.position.copy(f.worldPos);
      f.group.scale.setScalar(scaleBase * scaleLift);

      this.tmpVecA.set(0, y * 0.4, z + 16);
      f.group.lookAt(this.tmpVecA);
      f.group.rotateZ((f.item.rollDeg * Math.PI) / 180);

      f.normalVec.set(0, 0, 1).applyQuaternion(f.group.quaternion);
      if (f.hoverAmount > 0.005) {
        f.group.position.addScaledVector(f.normalVec, 0.8 * f.hoverAmount);
      }

      const loadedFade =
        f.textureLoadedAt === null
          ? 0
          : clamp((this.simTime - f.textureLoadedAt) / 0.6, 0, 1);
      const pulseWindowHit = Math.exp(-Math.pow((u - pulseProgress) * 10, 2));

      const winUniforms = f.windowMesh.material.uniforms;
      winUniforms.uLoaded.value = loadedFade;
      winUniforms.uHover.value = f.hoverAmount;
      winUniforms.uDim.value = f.dimAmount;
      winUniforms.uOpen.value = f.openAmount;
      winUniforms.uPrune.value = f.pruneAmount;
      winUniforms.uAlpha.value = alpha;
      winUniforms.uPulse.value = pulseWindowHit;
      winUniforms.uTime.value = this.simTime;

      f.bezelMesh.visible = alpha > 0.02;
      f.lampMat.opacity =
        (0.55 + 0.55 * f.hoverAmount + 0.35 * pulseWindowHit) * alpha;
      const badgeOpacity =
        smoothstep(0.08, 0.22, u) * alpha * (isLockedMode ? 0.45 : 0.96);
      f.plateMat.opacity = badgeOpacity;
      f.topTagMat.opacity = badgeOpacity;

      // Update Stator Lug brightness + clockwise ignite + flash
      const lug = this.statorLugs[i];
      if (lug) {
        const lugIntro = this.reducedMotion
          ? 1
          : smoothstep(0.7 + i * 0.05, 0.95 + i * 0.05, introSec);
        const lugFlash =
          isFocusedFrame && this.viewState === "THREADING" ? 2.8 : 0;
        lug.mat.emissiveIntensity =
          (0.45 + 1.8 * f.hoverAmount + lugFlash) * lugIntro;
        if (isHov || (isFocusedFrame && isLockedMode)) {
          lug.mat.emissive.setHex(0xb7f536);
        } else {
          lug.mat.emissive.set(f.item.tint);
        }
      }

      // Update curved Thread Ribbon
      const posArr = f.threadPosAttr.array as Float32Array;
      const prevArr = f.threadPrevAttr.array as Float32Array;
      const nextArr = f.threadNextAttr.array as Float32Array;
      const startX = Math.sin(f.item.dialAngleRad) * 9.5;
      const startY = Math.cos(f.item.dialAngleRad) * 9.5;
      const endPos = f.group.position;

      for (let s = 0; s < THREAD_SAMPLES; s += 1) {
        const p = s / (THREAD_SAMPLES - 1);
        const arcP = Math.pow(p, 1.35);
        const sx = lerp(startX, endPos.x, arcP);
        const sy = lerp(startY, endPos.y, arcP);
        const sz = lerp(-59.5, endPos.z, p);

        posArr[s * 6 + 0] = sx;
        posArr[s * 6 + 1] = sy;
        posArr[s * 6 + 2] = sz;
        posArr[s * 6 + 3] = sx;
        posArr[s * 6 + 4] = sy;
        posArr[s * 6 + 5] = sz;
      }

      for (let s = 0; s < THREAD_SAMPLES; s += 1) {
        const pIdx = Math.max(0, s - 1) * 6;
        const nIdx = Math.min(THREAD_SAMPLES - 1, s + 1) * 6;
        for (let copy = 0; copy < 2; copy += 1) {
          const dst = s * 6 + copy * 3;
          prevArr[dst + 0] = posArr[pIdx + 0];
          prevArr[dst + 1] = posArr[pIdx + 1];
          prevArr[dst + 2] = posArr[pIdx + 2];
          nextArr[dst + 0] = posArr[nIdx + 0];
          nextArr[dst + 1] = posArr[nIdx + 1];
          nextArr[dst + 2] = posArr[nIdx + 2];
        }
      }

      f.threadPosAttr.needsUpdate = true;
      f.threadPrevAttr.needsUpdate = true;
      f.threadNextAttr.needsUpdate = true;

      const tUniforms = f.threadMesh.material.uniforms;
      tUniforms.uWidth.value = lerp(
        0.035,
        0.09,
        Math.max(f.hoverAmount, isFocusedFrame && isLockedMode ? 0.9 : 0),
      );
      tUniforms.uReveal.value = introThreads;
      tUniforms.uHot.value =
        isFocusedFrame && isLockedMode ? 1 : f.hoverAmount;
      tUniforms.uPulseU.value = pulseProgress;
      tUniforms.uAlpha.value =
        alpha *
        (hasAnyHover && !isHov ? 0.35 : 0.85) *
        (isLockedMode && !isFocusedFrame ? 0 : 1);
      (tUniforms.uPulseColor.value as THREE.Color).setHex(
        isLimePulse || isHov || (isFocusedFrame && isLockedMode)
          ? 0xb7f536
          : 0xfff3c4,
      );

      // Update lime pulse packet racing down selected frame thread (0..0.90 s)
      if (isFocusedFrame && this.packetSprite) {
        if (this.viewState === "THREADING" && this.threadingElapsed <= 0.92) {
          const p = easeInOutCubic(clamp(this.threadingElapsed / 0.9, 0, 1));
          const arcP = Math.pow(p, 1.35);
          this.packetSprite.visible = true;
          this.packetSprite.position.set(
            lerp(startX, endPos.x, arcP),
            lerp(startY, endPos.y, arcP),
            lerp(-59.5, endPos.z, p),
          );
          this.packetSprite.material.opacity = Math.sin(p * Math.PI) * 0.95;
        } else {
          this.packetSprite.visible = false;
        }
      }

      // Projected reticle telemetry for hovered frame
      if (
        this.hoveredId === f.item.id &&
        this.container &&
        !isLockedMode
      ) {
        this.tmpVecB.copy(f.group.position).project(cam);
        const cw = this.container.clientWidth;
        const ch = this.container.clientHeight;
        const screenX = (this.tmpVecB.x * 0.5 + 0.5) * cw;
        const screenY = (-this.tmpVecB.y * 0.5 + 0.5) * ch;

        this.tmpVecC
          .set(
            f.item.w * 0.5 * scaleBase * scaleLift,
            f.item.h * 0.5 * scaleBase * scaleLift,
            0,
          )
          .applyQuaternion(f.group.quaternion)
          .add(f.group.position)
          .project(cam);

        const cornerX = (this.tmpVecC.x * 0.5 + 0.5) * cw;
        const cornerY = (-this.tmpVecC.y * 0.5 + 0.5) * ch;
        hoveredTelemetry = {
          id: f.item.id,
          code: f.item.code,
          title: f.item.title,
          activity: f.item.activity,
          tint: f.item.tint,
          screenX,
          screenY,
          widthPx: Math.max(80, Math.abs(cornerX - screenX) * 2),
          heightPx: Math.max(60, Math.abs(cornerY - screenY) * 2),
        };
      }
    }

    this.hoverCb?.(hoveredTelemetry);
  }

  private renderFrame(): void {
    if (!this.renderer || !this.scene || !this.camera || this.contextLost) return;
    try {
      if (this.quality.enableBloom && this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    } catch (err) {
      console.error("[LoomScene] Render failure, switching to fallback:", err);
      this.contextLost = true;
      this.contextLostCb?.();
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.warmupTimerId !== null) {
      window.clearTimeout(this.warmupTimerId);
      this.warmupTimerId = null;
    }
    cancelAnimationFrame(this.rafId);

    this.resizeObserver?.disconnect();
    if (this.canvas) {
      if (this.boundWheel)
        this.canvas.removeEventListener("wheel", this.boundWheel);
      if (this.boundPointerMove)
        this.canvas.removeEventListener("pointermove", this.boundPointerMove);
      if (this.boundPointerDown)
        this.canvas.removeEventListener("pointerdown", this.boundPointerDown);
      if (this.boundContextLost)
        this.canvas.removeEventListener(
          "webglcontextlost",
          this.boundContextLost,
        );
    }
    if (this.boundPointerUp)
      window.removeEventListener("pointerup", this.boundPointerUp);
    if (this.boundVisibility)
      document.removeEventListener("visibilitychange", this.boundVisibility);

    this.composer?.dispose();
    this.materials?.dispose();
    this.lampRingMesh?.dispose();

    for (const f of this.frames) {
      if (f.hdTexture) f.hdTexture.dispose();
    }
    for (const g of this.geometriesToDispose) g.dispose();
    for (const m of this.materialsToDispose) m.dispose();
    for (const t of this.texturesToDispose) t.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    if (this.canvas && this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }

    this.frames = [];
    this.ribs = [];
    this.rings = [];
    this.statorLugs = [];
  }
}
