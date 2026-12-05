import * as THREE from "three";

export interface LoomMaterialSet {
  envMap: THREE.Texture;
  bronzeMat: THREE.MeshStandardMaterial;
  bronzeDarkMat: THREE.MeshStandardMaterial;
  bezelClampMat: THREE.MeshStandardMaterial;
  fallbackWhiteTex: THREE.DataTexture;
  dispose: () => void;
}

export function createLoomMaterials(
  renderer: THREE.WebGLRenderer,
): LoomMaterialSet {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060403);

  const panelGeo = new THREE.PlaneGeometry(14, 5);
  const panelMat1 = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xffb52e).multiplyScalar(2.4),
    side: THREE.DoubleSide,
  });
  const panelMat2 = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xc48a3e).multiplyScalar(1.6),
    side: THREE.DoubleSide,
  });

  const panel1 = new THREE.Mesh(panelGeo, panelMat1);
  panel1.position.set(8, 5, -6);
  panel1.lookAt(0, 0, 0);

  const panel2 = new THREE.Mesh(panelGeo, panelMat2);
  panel2.position.set(-9, -4, 4);
  panel2.lookAt(0, 0, 0);

  envScene.add(panel1, panel2);
  const envTarget = pmrem.fromScene(envScene, 0.04);
  const envMap = envTarget.texture;

  panelGeo.dispose();
  panelMat1.dispose();
  panelMat2.dispose();
  pmrem.dispose();

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x8a5a2b),
    metalness: 0.88,
    roughness: 0.36,
    envMap,
    envMapIntensity: 1.35,
  });

  const bronzeDarkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x3b2812),
    metalness: 0.82,
    roughness: 0.44,
    envMap,
    envMapIntensity: 1.1,
  });

  const bezelClampMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0xc48a3e),
    metalness: 0.9,
    roughness: 0.3,
    envMap,
    envMapIntensity: 1.4,
  });

  const pixel = new Uint8Array([14, 11, 8, 255]);
  const fallbackWhiteTex = new THREE.DataTexture(pixel, 1, 1);
  fallbackWhiteTex.colorSpace = THREE.SRGBColorSpace;
  fallbackWhiteTex.needsUpdate = true;

  return {
    envMap,
    bronzeMat,
    bronzeDarkMat,
    bezelClampMat,
    fallbackWhiteTex,
    dispose: () => {
      envTarget.dispose();
      bronzeMat.dispose();
      bronzeDarkMat.dispose();
      bezelClampMat.dispose();
      fallbackWhiteTex.dispose();
    },
  };
}

export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, "rgba(255, 243, 196, 1.0)");
    grad.addColorStop(0.24, "rgba(255, 181, 46, 0.72)");
    grad.addColorStop(0.55, "rgba(196, 138, 62, 0.22)");
    grad.addColorStop(1, "rgba(5, 4, 3, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStatorNumeralAtlasTexture(): THREE.CanvasTexture {
  // 4x3 grid atlas for numerals "01".."12"
  const cell = 128;
  const canvas = document.createElement("canvas");
  canvas.width = cell * 4;
  canvas.height = cell * 3;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '600 54px "Spline Sans Mono", monospace';
    for (let i = 0; i < 12; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = col * cell + cell / 2;
      const cy = row * cell + cell / 2;
      const label = String(i + 1).padStart(2, "0");

      ctx.shadowColor = "rgba(255, 181, 46, 0.65)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#F5C45E";
      ctx.fillText(label, cx, cy);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFramePlateTexture(
  code: string,
  title: string,
  tintHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(18, 13, 8, 0.94)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#A97136";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    // Accent bar
    ctx.fillStyle = tintHex;
    ctx.fillRect(14, 16, 7, 64);

    // Upper technical line: TVA // BRANCH T-XX
    ctx.font = '600 20px "Spline Sans Mono", monospace';
    ctx.fillStyle = "#FFB52E";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`TVA // BRANCH ${code}`, 34, 30);

    // Primary branch identification
    ctx.font = '700 28px "Wix Madefor Display", "Instrument Sans", sans-serif';
    ctx.fillStyle = "#F2E6CF";
    ctx.fillText(title, 34, 66);

    // Right status indicator: TEMPORAL POSSIBILITY DETECTED
    ctx.fillStyle = "#B7F536";
    ctx.beginPath();
    ctx.arc(canvas.width - 28, 30, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 16px "Spline Sans Mono", monospace';
    ctx.fillStyle = "#F5C45E";
    ctx.textAlign = "right";
    ctx.fillText("TEMPORAL POSSIBILITY DETECTED", canvas.width - 44, 31);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createFrameTopTagTexture(
  code: string,
  tintHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 56;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(16, 12, 8, 0.90)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#8A5A2B";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    ctx.fillStyle = tintHex;
    ctx.beginPath();
    ctx.arc(24, 28, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 20px "Spline Sans Mono", monospace';
    ctx.fillStyle = "#F5C45E";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`TVA // BRANCH ${code}`, 42, 29);

    ctx.font = '500 17px "Spline Sans Mono", monospace';
    ctx.fillStyle = "#C48A3E";
    ctx.textAlign = "right";
    ctx.fillText("WINDOW // ACTIVE", canvas.width - 20, 29);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
