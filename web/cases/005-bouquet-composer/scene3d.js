/**
 * AI UX Lab — Case #005: Three.js 3D Botanical & Hollow Ceramic Vase Engine
 *
 * True WebGL Z-buffer depth occlusion:
 *  - Three sculpted hollow 3D ceramic vases (LatheGeometry outer + inner walls + 3D handles & fluting)
 *  - Custom PMREM studio softbox reflections + PBR ceramic clearcoat/clay materials
 *  - Curved 3D studio-photographed botanical meshes with genuine 3D neck throat AO
 *    and ZERO 2D flat horizontal clipping artifacts
 *  - Real 3D pointer unprojection, magnetic rim aiming, raycasted in-vase stem manipulation,
 *    interactive 3D studio orbit inspection, and 3D kraft paper wrap transition
 */

import * as THREE from './vendor/three.module.min.js';

export const VASE_BASE_Y = -2.02;
export const VASE_HEIGHT = 1.66;
export const VASE_RIM_Y = VASE_BASE_Y + VASE_HEIGHT; // -0.36

// ==================== Studio Botanical Catalog (True 3D World Units, 1 unit ~ 84px) ====================
export const FLOWERS = [
  { id: 'burgundy-dahlia', name: 'Dahlia', price: 6, aspect: 0.487, pivot: 0.498, h: 2.18, role: 'side', preferAngles: [24, -24, 30, -30], baseDepth: 0.42, zBand: 0.04, pitch: 0.03 },
  { id: 'coral-peony', name: 'Peony', price: 7, aspect: 0.521, pivot: 0.489, h: 2.34, role: 'focal', preferAngles: [0, -10, 10, -16], baseDepth: 0.34, zBand: 0.01, pitch: 0.02 },
  { id: 'delphinium', name: 'Delphinium', price: 5, aspect: 0.348, pivot: 0.496, h: 2.86, role: 'tall', preferAngles: [-8, 8, -16, 16], baseDepth: 0.28, zBand: -0.14, pitch: -0.08 },
  { id: 'chamomile', name: 'Chamomile', price: 4, aspect: 0.512, pivot: 0.453, h: 2.42, role: 'airy', preferAngles: [19, -19, 26, -26], baseDepth: 0.32, zBand: -0.09, pitch: -0.05 },
  { id: 'crimson-tulip', name: 'Tulip', price: 5, aspect: 0.417, pivot: 0.524, h: 2.24, role: 'mid', preferAngles: [-21, 21, -27, 27], baseDepth: 0.34, zBand: -0.02, pitch: 0.0 },
  { id: 'blush-rose', name: 'Garden Rose', price: 6, aspect: 0.522, pivot: 0.487, h: 2.12, role: 'front', preferAngles: [-14, 14, -5, 22], baseDepth: 0.50, zBand: 0.14, pitch: 0.10 },
  { id: 'eucalyptus', name: 'Eucalyptus', price: 4, aspect: 0.295, pivot: 0.396, h: 2.66, role: 'tall', preferAngles: [-28, 28, -33, 33], baseDepth: 0.26, zBand: -0.16, pitch: -0.09 },
  { id: 'billy-ball', name: 'Craspedia', price: 3, aspect: 0.328, pivot: 0.503, h: 2.18, role: 'accent', preferAngles: [-30, 30, -21, 21], baseDepth: 0.36, zBand: 0.06, pitch: 0.04 },
  { id: 'purple-anemone', name: 'Anemone', price: 6, aspect: 0.506, pivot: 0.496, h: 2.04, role: 'front', preferAngles: [6, -6, 15, -15], baseDepth: 0.56, zBand: 0.11, pitch: 0.08 },
  { id: 'white-ranunculus', name: 'Ranunculus', price: 5, aspect: 0.486, pivot: 0.500, h: 2.08, role: 'front', preferAngles: [15, -15, 22, 4], baseDepth: 0.48, zBand: 0.16, pitch: 0.11 },
];

export const FLOWER_MAP = Object.fromEntries(FLOWERS.map((f) => [f.id, f]));

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// ==================== Procedural Studio Softbox Environment ====================
function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Deep architectural studio backdrop so glazed cobalt stays rich jewel-blue while softboxes carve glossy highlights
  envScene.background = new THREE.Color(0x1b2130);

  const addPanel = (w, h, color, intensity, pos, rot) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    envScene.add(mesh);
  };

  // Sculpted curved studio key softbox on upper-left-front (clean arched highlight along ceramic shoulder)
  addPanel(6.2, 8.2, 0xffffff, 2.55, [-6.8, 4.4, 6.2], [0.22, 0.78, 0]);
  // Delicate vertical rim-fill strip on right
  addPanel(2.8, 7.4, 0xf4f7ff, 1.35, [7.6, 3.0, 4.4], [0.12, -1.02, 0]);
  // Soft overhead diffuser
  addPanel(9.5, 9.5, 0xfcf9f2, 1.0, [0, 9.2, 1.0], [Math.PI / 2, 0, 0]);
  // Gentle cream tabletop bounce from below
  addPanel(14, 14, 0x9b958b, 0.65, [0, -7.2, 0], [-Math.PI / 2, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

// ==================== Procedural Ceramic & Shadow Textures ====================
function createTerracottaTextures() {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const cCtx = colCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  // Warm sun-baked clay gradient
  const grad = cCtx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#c27452');
  grad.addColorStop(0.55, '#b66544');
  grad.addColorStop(1, '#9d5336');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Delicate wheel-thrown horizontal pottery rings
  for (let y = 0; y < size; y += 3) {
    const wave = Math.sin(y * 0.24) * 5 + (Math.random() - 0.5) * 4;
    cCtx.fillStyle = wave > 0 ? `rgba(255,224,200,${0.035})` : `rgba(80,32,16,${0.04})`;
    cCtx.fillRect(0, y, size, 2);
    const bv = clamp(Math.round(128 + wave * 3.5), 90, 166);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 2);
  }

  // Organic mineral clay speckles
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.6 + Math.random() * 1.4;
    const dark = Math.random() > 0.42;
    cCtx.fillStyle = dark ? 'rgba(92,42,24,0.14)' : 'rgba(248,214,186,0.14)';
    cCtx.fillRect(x, y, r, r);
    const bv = dark ? 105 : 152;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.fillRect(x, y, r, r);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  return { map, bumpMap };
}

function createIvoryCeramicTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#f3efe6');
  grad.addColorStop(0.6, '#eae4d8');
  grad.addColorStop(1, '#dfd7c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.6 + Math.random() * 1.1;
    ctx.fillStyle = Math.random() > 0.3 ? 'rgba(130,115,98,0.08)' : 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createContactShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const g1 = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
  g1.addColorStop(0, 'rgba(32, 26, 20, 0.30)');
  g1.addColorStop(0.32, 'rgba(32, 26, 20, 0.16)');
  g1.addColorStop(0.65, 'rgba(32, 26, 20, 0.05)');
  g1.addColorStop(1, 'rgba(32, 26, 20, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ==================== True Hollow 3D Ceramic Vases ====================
function sampleSmoothProfile(ctrlPts, subdivisions = 68) {
  const curve = new THREE.SplineCurve(ctrlPts.map(([r, y]) => new THREE.Vector2(r, y)));
  return curve.getPoints(subdivisions);
}

function buildHollowInnerCavity(innerPts, topColorHex, bottomColorHex, segments = 64) {
  const geo = new THREE.LatheGeometry(innerPts, segments);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const topC = new THREE.Color(topColorHex);
  const botC = new THREE.Color(bottomColorHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    // Smooth dark ambient occlusion descending into the hollow throat
    const t = clamp((y - 1.15) / (VASE_HEIGHT - 1.15), 0, 1);
    tmp.copy(botC).lerp(topC, Math.pow(t, 1.55));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.45,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.28,
  });
  return new THREE.Mesh(geo, mat);
}

function createCobaltAmphora() {
  const group = new THREE.Group();
  group.name = 'vase-cobalt';

  // Sculpted double-handled cobalt amphora outer profile (r, y)
  const outerPts = sampleSmoothProfile([
    [0.0, 0.0],
    [0.29, 0.0],
    [0.34, 0.05],
    [0.46, 0.24],
    [0.57, 0.52],
    [0.60, 0.78],
    [0.55, 1.04],
    [0.42, 1.22],
    [0.32, 1.35],
    [0.315, 1.48],
    [0.33, 1.61],
    [0.342, 1.652],
    [0.322, 1.668],
    [0.295, 1.652],
    [0.282, 1.58],
  ], 76);

  const outerGeo = new THREE.LatheGeometry(outerPts, 52);
  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b2575,
    roughness: 0.14,
    metalness: 0.02,
    clearcoat: 0.96,
    clearcoatRoughness: 0.075,
    reflectivity: 0.92,
    envMapIntensity: 0.95,
  });

  const outerMesh = new THREE.Mesh(outerGeo, glazeMat);
  outerMesh.userData.isVase = true;
  outerMesh.userData.vaseIdx = 0;
  group.add(outerMesh);

  // Deep hollow interior throat & inner belly
  const innerPts = sampleSmoothProfile([
    [0.285, 1.63],
    [0.272, 1.48],
    [0.268, 1.32],
    [0.46, 0.94],
    [0.50, 0.54],
    [0.28, 0.12],
    [0.0, 0.10],
  ], 44);
  group.add(buildHollowInnerCavity(innerPts, 0x122b72, 0x030816, 64));

  // Twin sculpted ceramic ear handles
  [-1, 1].forEach((side) => {
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.295, 1.475, 0),
      new THREE.Vector3(side * 0.445, 1.495, 0),
      new THREE.Vector3(side * 0.545, 1.385, 0),
      new THREE.Vector3(side * 0.535, 1.225, 0),
      new THREE.Vector3(side * 0.465, 1.075, 0),
    ]);
    const handleGeo = new THREE.TubeGeometry(handleCurve, 36, 0.046, 18, false);
    const handleMesh = new THREE.Mesh(handleGeo, glazeMat);
    handleMesh.userData.isVase = true;
    handleMesh.userData.vaseIdx = 0;
    group.add(handleMesh);
  });

  return group;
}

function createIvoryFlutedVase() {
  const group = new THREE.Group();
  group.name = 'vase-ivory';

  const outerPts = sampleSmoothProfile([
    [0.0, 0.0],
    [0.31, 0.0],
    [0.36, 0.06],
    [0.47, 0.26],
    [0.55, 0.56],
    [0.555, 0.84],
    [0.47, 1.12],
    [0.34, 1.32],
    [0.325, 1.48],
    [0.345, 1.61],
    [0.358, 1.652],
    [0.334, 1.668],
    [0.305, 1.652],
    [0.292, 1.58],
  ], 84);

  const outerGeo = new THREE.LatheGeometry(outerPts, 96);
  // Sculpt 24 smooth architectural vertical ceramic flutes around the belly
  const pos = outerGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.2 && y > 0.10 && y < 1.28) {
      const env = Math.sin(clamp((y - 0.10) / 1.18, 0, 1) * Math.PI);
      const angle = Math.atan2(z, x);
      const flute = Math.cos(angle * 24) * 0.017 * Math.pow(env, 0.72);
      const scale = (r + flute) / r;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
  }
  outerGeo.computeVertexNormals();

  const ivoryTex = createIvoryCeramicTexture();
  const mat = new THREE.MeshPhysicalMaterial({
    map: ivoryTex,
    color: 0xf6f3ec,
    roughness: 0.44,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.48,
  });

  const outerMesh = new THREE.Mesh(outerGeo, mat);
  outerMesh.userData.isVase = true;
  outerMesh.userData.vaseIdx = 1;
  group.add(outerMesh);

  const innerPts = sampleSmoothProfile([
    [0.296, 1.63],
    [0.286, 1.46],
    [0.295, 1.28],
    [0.46, 0.88],
    [0.46, 0.48],
    [0.28, 0.12],
    [0.0, 0.10],
  ], 40);
  group.add(buildHollowInnerCavity(innerPts, 0xc9c1b3, 0x3b362e, 64));

  return group;
}

function createTerracottaVase() {
  const group = new THREE.Group();
  group.name = 'vase-terracotta';

  // Organic rounded terracotta amphora silhouette faithful to Satya's iconic vessel
  const outerPts = sampleSmoothProfile([
    [0.0, 0.0],
    [0.32, 0.0],
    [0.37, 0.05],
    [0.49, 0.25],
    [0.585, 0.56],
    [0.58, 0.84],
    [0.47, 1.10],
    [0.335, 1.29],
    [0.32, 1.44],
    [0.348, 1.58],
    [0.375, 1.652],
    [0.352, 1.668],
    [0.322, 1.652],
    [0.305, 1.58],
  ], 76);

  const outerGeo = new THREE.LatheGeometry(outerPts, 52);
  const { map, bumpMap } = createTerracottaTextures();
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.015,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });

  const outerMesh = new THREE.Mesh(outerGeo, mat);
  outerMesh.userData.isVase = true;
  outerMesh.userData.vaseIdx = 2;
  group.add(outerMesh);

  const innerPts = sampleSmoothProfile([
    [0.312, 1.63],
    [0.292, 1.44],
    [0.30, 1.26],
    [0.48, 0.88],
    [0.48, 0.46],
    [0.29, 0.12],
    [0.0, 0.10],
  ], 40);
  group.add(buildHollowInnerCavity(innerPts, 0x8f482b, 0x261008, 64));

  return group;
}

// ==================== Sculpted 3D Curved Botanical Card Geometry ====================
function createBotanicalGeometry(w, h, pivotRatio) {
  const segX = 6;
  const segY = 14;
  const geo = new THREE.PlaneGeometry(w, h, segX, segY);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i); // 0..1 left to right
    const v = uv.getY(i); // 0 (stem foot) .. 1 (bloom crown)

    // Shift origin so (0, 0, 0) sits EXACTLY at the stem foot horizontally & vertically
    const xLocal = (u - pivotRatio) * w;
    const yLocal = v * h;

    // Subtle organic 3D botanical bow along the stem + natural convex petal cupping on bloom head
    const stemCurveZ = Math.sin(v * Math.PI) * 0.045 + Math.pow(v, 2.2) * 0.075;
    const bloomMask = clamp((v - 0.45) / 0.45, 0, 1);
    const radialFromStem = (u - pivotRatio) * 2.0;
    const petalCupZ = -radialFromStem * radialFromStem * 0.072 * bloomMask;

    pos.setXYZ(i, xLocal, yLocal, stemCurveZ + petalCupZ);
  }

  geo.computeVertexNormals();
  return geo;
}

// ==================== Curved 3D Kraft Paper Wrap Geometry ====================
function createCurvedWrapPlane(w, h, curveDepth) {
  const geo = new THREE.PlaneGeometry(w, h, 20, 24);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const dx = (u - 0.5) * 2.0; // -1..1
    // Gentle cylindrical cone curvature (narrower curve near waist, wider at flared top)
    const widthFactor = 0.55 + 0.45 * v;
    const zCurve = (1 - dx * dx) * curveDepth * widthFactor;
    pos.setZ(i, zCurve);
  }
  geo.computeVertexNormals();
  return geo;
}

// ==================== Main Three.js Bouquet Scene Controller ====================
export class BouquetScene3D {
  constructor(canvas, onStateChange = null) {
    this.canvas = canvas;
    this.onStateChange = onStateChange;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;

    this.scene = new THREE.Scene();

    // Elevated natural tabletop perspective camera looking gently down into the hollow vase mouth
    this.baseCamPos = new THREE.Vector3(0, 1.38, 13.6);
    this.camTarget = new THREE.Vector3(0, 0.14, 0);
    this.camera = new THREE.PerspectiveCamera(28, 298 / 586, 0.1, 60);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.camTarget);

    // Subtle 3D inspection orbit state (user can gently rotate vase to admire true 3D hollow depth!)
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.hoverYaw = 0;
    this.hoverPitch = 0;

    // Studio environment reflections & architectural studio lights
    this.envMap = buildStudioEnvironment(this.renderer);
    this.scene.environment = this.envMap;

    const hemi = new THREE.HemisphereLight(0xfffdf9, 0xd4cdc0, 1.45);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffcf5, 2.35);
    keyLight.position.set(-4.5, 7.2, 6.8);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf3f5ff, 0.92);
    fillLight.position.set(5.4, 3.2, 4.5);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfff2e2, 0.95);
    rimLight.position.set(0.6, 5.0, -6.5);
    this.scene.add(rimLight);

    // Master stage root (moves up during wrap flick-up-to-send!)
    this.stageRoot = new THREE.Group();
    this.scene.add(this.stageRoot);

    // Bouquet stems group (all placed 3D flowers)
    this.stemsGroup = new THREE.Group();
    this.stageRoot.add(this.stemsGroup);

    // Airborne carried/flying stems group (in camera/world foreground)
    this.airborneGroup = new THREE.Group();
    this.scene.add(this.airborneGroup);

    // Vase carousel group (slides smoothly left/right across 3 sculpted 3D hollow vases)
    this.vaseCarouselRoot = new THREE.Group();
    this.vaseCarouselRoot.position.y = VASE_BASE_Y;
    this.stageRoot.add(this.vaseCarouselRoot);

    this.vaseTrackGroup = new THREE.Group();
    this.vaseCarouselRoot.add(this.vaseTrackGroup);

    this.vases = [
      createCobaltAmphora(),
      createIvoryFlutedVase(),
      createTerracottaVase(),
    ];
    this.vaseSpacing = 4.6;
    this.vases.forEach((v, idx) => {
      v.position.x = idx * this.vaseSpacing;
      this.vaseTrackGroup.add(v);
    });

    // Subtle tabletop contact shadow right under the active vase
    const shadowMat = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    this.contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.56), shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, VASE_BASE_Y + 0.004, 0.02);
    this.stageRoot.add(this.contactShadow);

    // Subtle magnetic ceramic mouth drop halo
    const haloGeo = new THREE.TorusGeometry(0.355, 0.014, 14, 64);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x16a34a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.mouthHalo = new THREE.Mesh(haloGeo, haloMat);
    this.mouthHalo.rotation.x = Math.PI / 2;
    this.mouthHalo.position.set(0, VASE_RIM_Y + 0.012, 0);
    this.stageRoot.add(this.mouthHalo);
    this.mouthHaloTarget = 0;

    // 3D Kraft Paper Wrap Group (slides up smoothly in wrap phase!)
    this.wrapGroup = new THREE.Group();
    this.wrapGroup.visible = false;
    this.stageRoot.add(this.wrapGroup);

    // Shared throat AO shader uniform (automatically darkens stems descending inside the dark ceramic cavity!)
    this.throatAOUniforms = {
      uRimY: { value: VASE_RIM_Y },
      uThroatStrength: { value: 1.0 },
    };

    // Texture loader + cache
    this.texLoader = new THREE.TextureLoader();
    this.flowerTextures = new Map();
    this.flowerMaterials = new Map();
    this.flowerGeometries = new Map();

    this.preloadAssets();

    // Dynamic physics & animation state
    this.phase = 'compose'; // compose | wrap | sending | arrived
    this.vaseIdx = 0;
    this.vasePickerOpen = false;
    this.vaseTrackX = 0;
    this.vaseScale = 1;
    this.vaseDropY = 0; // slides down in wrap mode
    this.vaseWobbleAngle = 0;
    this.vaseWobbleVel = 0;
    this.vaseBounceY = 0;
    this.vaseBounceVel = 0;

    this.wrapProgress = 0; // 0 = vase mode, 1 = kraft wrap mode
    this.flickOffsetY = 0; // upward drag in wrap mode
    this.flickLaunchProgress = 0;
    this.stageBaseY = 0;
    this.stageScale = 1;

    this.stems = []; // { uid, kind, angle, neckX, neckZ, pitch, yaw, depth, scale, slideOffset, slideVel, rustleOffset, rustleVel, group, mesh }
    this.nextUid = 1;
    this.flights = new Set();

    this.raycaster = new THREE.Raycaster();
    this.lastTime = performance.now();
    this.elapsed = 0;

    this.resize();
    this._boundResize = () => this.resize();
    window.addEventListener('resize', this._boundResize);

    this._raf = requestAnimationFrame((t) => this.tick(t));
  }

  preloadAssets() {
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const useA2C = this.renderer.capabilities.isWebGL2;

    FLOWERS.forEach((f) => {
      const tex = this.texLoader.load(`./assets/flower-${f.id}.png`);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      this.flowerTextures.set(f.id, tex);

      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
        alphaTest: useA2C ? 0.48 : 0.56,
        transparent: false,
        depthWrite: true,
        depthTest: true,
      });
      if (useA2C) mat.alphaToCoverage = true;

      // Inject studio white-edge de-fringe + genuine 3D throat ambient occlusion inside ceramic mouth
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uRimY = this.throatAOUniforms.uRimY;
        shader.uniforms.uThroatStrength = this.throatAOUniforms.uThroatStrength;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
             varying vec3 vWorldPos;
             varying vec3 vWorldNormal;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             vec4 wp = modelMatrix * vec4(transformed, 1.0);
             vWorldPos = wp.xyz;
             vWorldNormal = normalize(mat3(modelMatrix) * normal);`
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
             uniform float uRimY;
             uniform float uThroatStrength;
             varying vec3 vWorldPos;
             varying vec3 vWorldNormal;`
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
             // Strip residual white studio backdrop spill on semi-transparent anti-aliased edge pixels
             if (diffuseColor.a < 0.985 && diffuseColor.a > 0.05) {
               diffuseColor.rgb = clamp((diffuseColor.rgb - (1.0 - diffuseColor.a) * 0.94) / max(diffuseColor.a, 0.35), 0.0, 1.0);
             }`
          )
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             // Soft 3D normal lighting response (keeps studio vibrancy without graying whites)
             vec3 keyDir = normalize(vec3(-0.35, 0.55, 0.75));
             float ndl = abs(dot(normalize(vWorldNormal), keyDir));
             diffuseColor.rgb *= (0.94 + 0.085 * ndl);

             // Realistic ceramic mouth throat ambient occlusion ONLY inside the vase neck opening!
             float radial = length(vWorldPos.xz);
             float insideNeck = 1.0 - smoothstep(0.24, 0.42, radial);
             float depthFade = smoothstep(uRimY - 0.34, uRimY + 0.16, vWorldPos.y);
             float throatAO = mix(1.0, mix(0.42, 1.0, depthFade), insideNeck * uThroatStrength);
             diffuseColor.rgb *= throatAO;`
          );
      };

      this.flowerMaterials.set(f.id, mat);

      const w = f.h * f.aspect;
      const geo = createBotanicalGeometry(w, f.h, f.pivot);
      this.flowerGeometries.set(f.id, geo);
    });

    // Load photorealistic kraft wrap front + back onto gently curved 3D conical surfaces
    const wrapW = 2.74;
    const wrapH = 4.24;

    const loadWrapSide = (url, zPos, curveDepth) => {
      const tex = this.texLoader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
        alphaTest: useA2C ? 0.5 : 0.58,
        depthWrite: true,
        depthTest: true,
      });
      if (useA2C) mat.alphaToCoverage = true;

      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
           if (diffuseColor.a < 0.985 && diffuseColor.a > 0.05) {
             diffuseColor.rgb = clamp((diffuseColor.rgb - (1.0 - diffuseColor.a) * 0.94) / max(diffuseColor.a, 0.35), 0.0, 1.0);
           }`
        );
      };

      const mesh = new THREE.Mesh(createCurvedWrapPlane(wrapW, wrapH, curveDepth), mat);
      mesh.position.set(0, -0.20, zPos);
      return mesh;
    };

    this.wrapBackMesh = loadWrapSide('./assets/wrap-back.png', -0.44, -0.14);
    this.wrapFrontMesh = loadWrapSide('./assets/wrap-front.png', 0.44, 0.16);
    this.wrapGroup.add(this.wrapBackMesh, this.wrapFrontMesh);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ==================== Coordinate Conversion Helpers ====================
  clientToNDC(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1)
    );
  }

  clientToWorldOnPlaneZ(clientX, clientY, planeZ = 0) {
    const ndc = this.clientToNDC(clientX, clientY);
    this.raycaster.setFromCamera(ndc, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -planeZ);
    const out = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(plane, out);
    return out;
  }

  worldToScreenPercent(vec3) {
    const p = vec3.clone().project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.width, y: (-p.y * 0.5 + 0.5) * this.height };
  }

  // ==================== Raycasting for Direct 3D Flower & Vase Interaction ====================
  pickPlacedStem(clientX, clientY) {
    if (this.phase !== 'compose' || this.stems.length === 0) return null;
    const ndc = this.clientToNDC(clientX, clientY);
    this.raycaster.setFromCamera(ndc, this.camera);

    const meshes = this.stems.filter((s) => s.group.visible).map((s) => s.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    for (const hit of hits) {
      // Only grab near the upper 58% bloom/foliage zone so clicking the vase lip still works cleanly
      if (hit.uv && hit.uv.y > 0.36) {
        const stem = this.stems.find((s) => s.mesh === hit.object);
        if (stem) return stem;
      }
    }
    return null;
  }

  pickVase(clientX, clientY) {
    if (this.phase !== 'compose') return null;
    const ndc = this.clientToNDC(clientX, clientY);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.vases, true);
    for (const hit of hits) {
      if (hit.object.userData?.isVase) return hit.object.userData.vaseIdx;
    }
    return null;
  }

  // ==================== Vase & Phase Controls ====================
  setVase(idx) {
    this.vaseIdx = clamp(idx, 0, 2);
  }

  setVasePickerOpen(open) {
    this.vasePickerOpen = !!open;
  }

  setPhase(next) {
    this.phase = next;
    if (next !== 'compose') {
      this.vasePickerOpen = false;
      this.setMouthHalo(false);
    }
    if (next !== 'wrap') {
      this.flickOffsetY = 0;
    }
    if (next !== 'sending') {
      this.flickLaunchProgress = 0;
    }
  }

  setFlickDragY(offsetPx) {
    // Convert screen px upward drag to world units
    this.flickOffsetY = -offsetPx / 84;
  }

  setMouthHalo(on) {
    this.mouthHaloTarget = on ? 0.52 : 0.0;
  }

  setOrbitTarget(yawRad, pitchRad) {
    this.targetOrbitYaw = clamp(yawRad, -0.52, 0.52);
    this.targetOrbitPitch = clamp(pitchRad, -0.10, 0.34);
  }

  resetOrbitTarget() {
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
  }

  setHoverParallax(normX, normY) {
    this.hoverYaw = clamp(normX * 0.085, -0.09, 0.09);
    this.hoverPitch = clamp(normY * 0.055, -0.05, 0.06);
  }

  // ==================== Smart 3D Florist Target Placement ====================
  pickNaturalTarget(kind) {
    const f = FLOWER_MAP[kind];
    if (this.stems.length === 0) {
      return {
        angle: 0,
        neckX: 0,
        neckZ: clamp(f.zBand, -0.16, 0.16),
        pitch: f.pitch,
        yaw: 0,
        depth: f.baseDepth,
        scale: 1.02,
      };
    }

    const candidates = [...f.preferAngles, -30, -23, -15, -7, 0, 7, 15, 23, 30];
    let bestAngle = 0;
    let bestScore = -Infinity;

    for (const ang of candidates) {
      let minDist = 999;
      for (const existing of this.stems) {
        const zSep = Math.abs(existing.neckZ - f.zBand) * 38;
        const d = Math.abs(existing.angle - ang) + zSep;
        if (d < minDist) minDist = d;
      }
      const preferBonus = f.preferAngles.includes(ang) ? 6 : 0;
      const score = minDist + preferBonus + (Math.random() - 0.5) * 3.0;
      if (score > bestScore) {
        bestScore = score;
        bestAngle = ang;
      }
    }

    const angle = clamp(bestAngle + (Math.random() - 0.5) * 2.5, -33, 33);
    // Physically couple neckX to the SAME side as lean angle so submerged bottom crosses safely into the wide vase belly!
    const neckX = clamp((angle / 33) * 0.135, -0.145, 0.145);
    // Spread flowers across true 3D front-to-back planes strictly inside the hollow ceramic neck (r <= 0.21 < 0.285)
    const neckZ = clamp(f.zBand + (Math.random() - 0.5) * 0.05, -0.17, 0.17);
    const depth = clamp(f.baseDepth + (Math.random() - 0.5) * 0.08, 0.22, 0.62);
    const pitch = f.pitch + (Math.random() - 0.5) * 0.03;
    const yaw = clamp(-angle * 0.0055 + (Math.random() - 0.5) * 0.09, -0.22, 0.22);
    const scale = 0.96 + Math.random() * 0.06;

    return { angle, neckX, neckZ, pitch, yaw, depth, scale };
  }

  // ==================== Evaluate Pointer Over 3D Vase Mouth ====================
  evaluateDrop(clientX, clientY, kind) {
    const f = FLOWER_MAP[kind];
    const world = this.clientToWorldOnPlaneZ(clientX, clientY, 0.1);
    const dx = world.x;
    const dyFromRim = world.y - VASE_RIM_Y;

    const inZone = Math.abs(dx) < 1.55 && world.y > VASE_BASE_Y + 0.25 && world.y < 2.65;
    const aimRad = Math.atan2(dx, Math.max(0.75, dyFromRim + 0.25));
    const angle = clamp((aimRad * 180) / Math.PI, -34, 34);
    const neckX = clamp((angle / 34) * 0.14, -0.145, 0.145);
    const neckZ = clamp(f.zBand + (this.stems.length % 3 - 1) * 0.025, -0.17, 0.17);
    const idealBloomAboveRim = f.h * 0.62;
    const depth = clamp(f.baseDepth + (idealBloomAboveRim - dyFromRim) * 0.34, 0.22, 0.64);

    return {
      inZone,
      world,
      angle,
      neckX,
      neckZ,
      depth,
      pitch: f.pitch,
      yaw: clamp(-angle * 0.005, -0.18, 0.18),
      scale: 1.0,
    };
  }

  // ==================== Placed 3D Stem Creation & Physical Plunge ====================
  createFlowerMesh(kind) {
    const geo = this.flowerGeometries.get(kind);
    const mat = this.flowerMaterials.get(kind);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.kind = kind;
    return mesh;
  }

  insertPlacedStem(kind, target, { slideStart = 1.12, instant = false } = {}) {
    const uid = this.nextUid++;
    const group = new THREE.Group();
    const mesh = this.createFlowerMesh(kind);
    group.add(mesh);

    const stemObj = {
      uid,
      kind,
      angle: target.angle,
      neckX: target.neckX,
      neckZ: target.neckZ ?? FLOWER_MAP[kind].zBand,
      pitch: target.pitch ?? FLOWER_MAP[kind].pitch,
      yaw: target.yaw ?? 0,
      depth: target.depth ?? FLOWER_MAP[kind].baseDepth,
      scale: target.scale ?? 1,
      slideOffset: instant ? 0 : slideStart,
      slideVel: 0,
      settledNotified: instant,
      rustleOffset: 0,
      rustleVel: 0,
      phaseSeed: Math.random() * Math.PI * 2,
      group,
      mesh,
    };

    this.applyStemTransform(stemObj, 0);
    this.stemsGroup.add(group);
    this.stems.push(stemObj);
    this.onStateChange?.();
    return stemObj;
  }

  removeStem(stemObj) {
    const idx = this.stems.indexOf(stemObj);
    if (idx !== -1) this.stems.splice(idx, 1);
    this.stemsGroup.remove(stemObj.group);
    this.onStateChange?.();
  }

  clearAllStems() {
    this.cancelFlights();
    for (const st of this.stems) this.stemsGroup.remove(st.group);
    this.stems = [];
    this.onStateChange?.();
  }

  triggerVaseRecoil(angleDeg) {
    const dir = angleDeg >= 0 ? -1 : 1;
    this.vaseWobbleVel += dir * 0.34;
    this.vaseBounceVel -= 0.42;

    // Rustle neighboring stems already standing inside the vase
    for (const st of this.stems) {
      if (Math.abs(st.angle - angleDeg) < 22) {
        const nudge = st.angle < angleDeg ? -1 : 1;
        st.rustleVel += nudge * 16.0;
      }
    }
  }

  // ==================== Held 3D Flower (Live Pointer Drag from Tray or Pulled from Vase) ====================
  spawnHeldFlower(kind, scale = 1) {
    const group = new THREE.Group();
    const mesh = this.createFlowerMesh(kind);
    group.add(mesh);
    this.airborneGroup.add(group);

    return {
      kind,
      scale,
      group,
      mesh,
      lastClientX: null,
      rotZ: 0,
      rotY: 0,
    };
  }

  updateHeldFlower(held, clientX, clientY) {
    const f = FLOWER_MAP[held.kind];
    const vx = held.lastClientX === null ? 0 : clamp(clientX - held.lastClientX, -30, 30);
    held.lastClientX = clientX;

    const drop = this.evaluateDrop(clientX, clientY, held.kind);
    this.setMouthHalo(drop.inZone);

    // Position flower in foreground 3D carrying space (z = +1.35) so it floats freely above the ceramic rim
    const pos = this.clientToWorldOnPlaneZ(clientX, clientY, 1.35);
    const targetRotZ = drop.inZone
      ? -((drop.angle * 0.86 + vx * 0.35) * Math.PI) / 180
      : clamp((-vx * 1.15 * Math.PI) / 180, -0.45, 0.45);
    const targetRotY = clamp(vx * 0.022, -0.35, 0.35);

    held.rotZ += (targetRotZ - held.rotZ) * 0.28;
    held.rotY += (targetRotY - held.rotY) * 0.24;

    // Hold stem naturally just below the bloom head (~66% up from stem foot)
    const holdHeight = f.h * 0.64 * held.scale;
    const sc = (drop.inZone ? 1.0 : 0.92) * held.scale;

    held.group.position.set(
      pos.x + Math.sin(held.rotZ) * holdHeight * sc,
      pos.y - Math.cos(held.rotZ) * holdHeight * sc,
      pos.z
    );
    held.group.rotation.set(0.08, held.rotY, held.rotZ);
    held.group.scale.setScalar(sc);

    return drop;
  }

  disposeHeldFlower(held) {
    if (!held) return;
    this.airborneGroup.remove(held.group);
    this.setMouthHalo(false);
  }

  // ==================== Physical 3D Arc-Over-Rim & Axial Plunge Animation ====================
  flyAndInsertFlower(kind, originClientPos = null, forcedTarget = null) {
    return new Promise((resolve) => {
      const target = forcedTarget || this.pickNaturalTarget(kind);
      const f = FLOWER_MAP[kind];
      const sc = target.scale ?? 1;

      const startWorld = originClientPos
        ? this.clientToWorldOnPlaneZ(originClientPos.x, originClientPos.y, 1.45)
        : new THREE.Vector3((Math.random() - 0.5) * 2.2, -2.55, 1.45);

      const group = new THREE.Group();
      const mesh = this.createFlowerMesh(kind);
      group.add(mesh);
      this.airborneGroup.add(group);

      // Compute EXACT 3D handoff position right above the hollow ceramic rim along the stem's true 3D insertion ray!
      const preSlide = f.h > 2.5 ? 0.72 : 0.94;
      const radZ = (-target.angle * Math.PI) / 180;
      const radX = target.pitch ?? f.pitch;
      const radY = target.yaw ?? 0;

      // Local displacement along the stem's axis at handoff (slideOffset = preSlide)
      const qEnd = new THREE.Quaternion().setFromEuler(new THREE.Euler(radX, radY, radZ, 'YXZ'));
      const axisOffset = new THREE.Vector3(0, preSlide - target.depth, 0).applyQuaternion(qEnd);
      const endFootPos = new THREE.Vector3(
        target.neckX + axisOffset.x,
        VASE_RIM_Y + axisOffset.y,
        (target.neckZ ?? f.zBand) + axisOffset.z
      );

      // Graceful mid-air control point arcing UP and OVER the front ceramic rim (z = +1.35 -> target z inside mouth!)
      const startFootPos = new THREE.Vector3(startWorld.x, startWorld.y - f.h * 0.44 * 0.56, 1.45);
      const ctrlPos = new THREE.Vector3(
        lerp(startFootPos.x, endFootPos.x, 0.55) + (startFootPos.x < 0 ? -0.35 : 0.35),
        Math.max(startFootPos.y + 1.65, endFootPos.y + 0.65),
        1.15
      );

      const qStart = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0, 0, 'YXZ'));

      const flight = {
        cancelled: false,
        kind,
        target,
        group,
        startFootPos,
        ctrlPos,
        endFootPos,
        qStart,
        qEnd,
        preSlide,
        sc,
        t0: performance.now(),
        duration: 430,
        resolve,
      };

      this.flights.add(flight);
      this.setMouthHalo(true);
    });
  }

  cancelFlights() {
    for (const fl of this.flights) {
      fl.cancelled = true;
      this.airborneGroup.remove(fl.group);
      fl.resolve(null);
    }
    this.flights.clear();
    this.setMouthHalo(false);
  }

  // ==================== Per-Stem 3D Transform Solver (Vase Mode + Wrap Mode) ====================
  applyStemTransform(st, timeSec) {
    const wp = this.wrapProgress;

    // Gentle organic botanical breeze (tiny 0.5 deg micro-sway so the bouquet feels alive)
    const breezeDeg = Math.sin(timeSec * 1.45 + st.phaseSeed) * 0.45 * (1 - wp * 0.5);
    const totalAngleDeg = st.angle + st.rustleOffset + breezeDeg;

    // In wrap mode, gather stems gracefully tighter toward the crimson bow waist while keeping hero blooms crowning the V-pocket!
    const effAngle = totalAngleDeg * lerp(1.0, 0.82, wp);
    const effNeckX = st.neckX * lerp(1.0, 0.42, wp);
    const effNeckZ = st.neckZ * lerp(1.0, 0.54, wp);
    const effDepth = st.depth + lerp(0.0, 0.06, wp);

    const radZ = (-effAngle * Math.PI) / 180;
    const radX = st.pitch * lerp(1.0, 0.65, wp);
    const radY = st.yaw * lerp(1.0, 0.6, wp);

    st.group.rotation.order = 'YXZ';
    st.group.rotation.set(radX, radY, radZ);

    // Position stem foot strictly along its true 3D rotated axis passing through (effNeckX, VASE_RIM_Y, effNeckZ)
    const axialShift = st.slideOffset - effDepth;
    const q = st.group.quaternion;
    const offset = new THREE.Vector3(0, axialShift, 0).applyQuaternion(q);

    st.group.position.set(
      effNeckX + offset.x,
      VASE_RIM_Y + lerp(0, 0.30, wp) + offset.y,
      effNeckZ + offset.z
    );
    st.group.scale.setScalar(st.scale * lerp(1.0, 0.94, wp));
  }

  // ==================== 60fps Animation & Spring Physics Loop ====================
  tick(now) {
    const dt = Math.min(0.04, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    // 1. Update airborne flight arcs (lift from tray -> arc over 3D lip -> plunge into hollow mouth!)
    for (const fl of Array.from(this.flights)) {
      if (fl.cancelled) {
        this.flights.delete(fl);
        continue;
      }
      const raw = clamp((now - fl.t0) / fl.duration, 0, 1);
      const t = easeOutCubic(raw);
      const u = 1 - t;

      // Quadratic 3D Bezier arc over the ceramic rim
      fl.group.position.set(
        u * u * fl.startFootPos.x + 2 * u * t * fl.ctrlPos.x + t * t * fl.endFootPos.x,
        u * u * fl.startFootPos.y + 2 * u * t * fl.ctrlPos.y + t * t * fl.endFootPos.y,
        u * u * fl.startFootPos.z + 2 * u * t * fl.ctrlPos.z + t * t * fl.endFootPos.z
      );
      fl.group.quaternion.slerpQuaternions(fl.qStart, fl.qEnd, t);
      fl.group.scale.setScalar(lerp(0.56, fl.sc, t));

      if (raw >= 1) {
        this.airborneGroup.remove(fl.group);
        this.flights.delete(fl);
        if (this.flights.size === 0) this.setMouthHalo(false);
        const placed = this.insertPlacedStem(fl.kind, fl.target, { slideStart: fl.preSlide });
        fl.resolve(placed);
      }
    }

    // 2. Smooth 3D vase carousel & wrap transition
    const isWrapLike = this.phase === 'wrap' || this.phase === 'sending';
    const targetWrap = isWrapLike ? 1 : 0;
    this.wrapProgress = lerp(this.wrapProgress, targetWrap, 1 - Math.exp(-8.5 * dt));

    // Toggle throat AO cleanly (strong in vase mode, off in wrap mode)
    this.throatAOUniforms.uThroatStrength.value = 1 - this.wrapProgress;

    const targetSpacing = this.vasePickerOpen ? 1.82 : 4.6;
    this.vaseSpacing = lerp(this.vaseSpacing, targetSpacing, 1 - Math.exp(-9.5 * dt));
    this.vases.forEach((v, idx) => {
      v.position.x = idx * this.vaseSpacing;
      const isCurrent = idx === this.vaseIdx;
      const sTarget = this.vasePickerOpen ? (isCurrent ? 0.92 : 0.74) : 1.0;
      const curS = lerp(v.scale.x, sTarget, 1 - Math.exp(-10 * dt));
      v.scale.setScalar(curS);
    });

    const targetTrackX = -this.vaseIdx * this.vaseSpacing;
    this.vaseTrackX = lerp(this.vaseTrackX, targetTrackX, 1 - Math.exp(-10.5 * dt));
    this.vaseTrackGroup.position.x = this.vaseTrackX;

    // Vase physical recoil spring (subtle ceramic settle when a flower plunges in)
    const kWobble = 145;
    const dWobble = 12.5;
    this.vaseWobbleVel += (-kWobble * this.vaseWobbleAngle - dWobble * this.vaseWobbleVel) * dt;
    this.vaseWobbleAngle += this.vaseWobbleVel * dt;

    const kBounce = 190;
    const dBounce = 14.5;
    this.vaseBounceVel += (-kBounce * this.vaseBounceY - dBounce * this.vaseBounceVel) * dt;
    this.vaseBounceY += this.vaseBounceVel * dt;

    // Vase slides cleanly down out of view in wrap phase (zero semi-transparent ceramic artifacts!)
    const targetVaseDrop = isWrapLike ? -4.2 : 0;
    this.vaseDropY = lerp(this.vaseDropY, targetVaseDrop, 1 - Math.exp(-8.2 * dt));
    this.vaseCarouselRoot.position.y = VASE_BASE_Y + this.vaseDropY + this.vaseBounceY;
    this.vaseCarouselRoot.rotation.z = this.vaseWobbleAngle;
    this.vaseCarouselRoot.visible = this.vaseDropY > -3.95;

    // Tabletop contact shadow follows vase smoothly
    this.contactShadow.material.opacity = clamp((1 - this.wrapProgress * 1.4) * 0.85, 0, 0.85);
    this.contactShadow.visible = this.contactShadow.material.opacity > 0.01;

    // Kraft wrap smoothly glides up into frame in wrap phase
    this.wrapGroup.visible = this.wrapProgress > 0.02;
    if (this.wrapGroup.visible) {
      const wpEase = easeOutBack(clamp(this.wrapProgress, 0, 1));
      this.wrapGroup.position.y = lerp(-3.6, -0.02, clamp(this.wrapProgress, 0, 1));
      this.wrapGroup.scale.setScalar(lerp(0.76, 1.0, wpEase));
    }

    // Mouth halo glow
    this.mouthHalo.material.opacity = lerp(this.mouthHalo.material.opacity, this.mouthHaloTarget, 1 - Math.exp(-12 * dt));
    this.mouthHalo.visible = this.mouthHalo.material.opacity > 0.01 && !isWrapLike;
    const haloScale = 1.0 + Math.sin(this.elapsed * 5.2) * 0.035;
    this.mouthHalo.scale.setScalar(haloScale);

    // 3. Per-stem axial plunge & neighbor rustle spring physics
    for (const st of this.stems) {
      if (Math.abs(st.slideOffset) > 0.001 || Math.abs(st.slideVel) > 0.001) {
        const kSlide = 175;
        const dSlide = 18.5;
        st.slideVel += (-kSlide * st.slideOffset - dSlide * st.slideVel) * dt;
        st.slideOffset += st.slideVel * dt;
        if (!st.settledNotified && st.slideOffset < 0.14) {
          st.settledNotified = true;
          this.triggerVaseRecoil(st.angle);
        }
        if (Math.abs(st.slideOffset) < 0.002 && Math.abs(st.slideVel) < 0.002) {
          st.slideOffset = 0;
          st.slideVel = 0;
        }
      }

      if (Math.abs(st.rustleOffset) > 0.005 || Math.abs(st.rustleVel) > 0.005) {
        const kR = 130;
        const dR = 10.5;
        st.rustleVel += (-kR * st.rustleOffset - dR * st.rustleVel) * dt;
        st.rustleOffset += st.rustleVel * dt;
      }

      this.applyStemTransform(st, this.elapsed);
    }

    // 4. Master stage vertical framing (Compose vs Wrap vs Flick-Up Launch vs Arrived)
    let targetStageY = 0;
    let targetStageScale = 1.0;
    let targetStageRotZ = 0;

    if (this.phase === 'wrap') {
      targetStageY = -0.14 + this.flickOffsetY;
      targetStageScale = 0.94 - Math.max(0, this.flickOffsetY) * 0.025;
    } else if (this.phase === 'sending') {
      this.flickLaunchProgress = Math.min(1, this.flickLaunchProgress + dt * 2.2);
      const lEase = Math.pow(this.flickLaunchProgress, 2.2);
      targetStageY = -0.14 + this.flickOffsetY + lEase * 7.8;
      targetStageScale = 0.92 - lEase * 0.16;
      targetStageRotZ = lEase * 0.07;
    } else if (this.phase === 'arrived') {
      targetStageY = 0.34;
      targetStageScale = 0.92;
    }

    const stageRate = this.phase === 'wrap' && Math.abs(this.flickOffsetY) > 0.01 ? 26 : 9;
    this.stageBaseY = lerp(this.stageBaseY, targetStageY, 1 - Math.exp(-stageRate * dt));
    this.stageScale = lerp(this.stageScale, targetStageScale, 1 - Math.exp(-10 * dt));
    this.stageRoot.position.y = this.stageBaseY;
    this.stageRoot.scale.setScalar(this.stageScale);
    this.stageRoot.rotation.z = lerp(this.stageRoot.rotation.z, targetStageRotZ, 1 - Math.exp(-10 * dt));

    // 5. Smooth 3D Studio Camera Orbit & Hover Parallax
    const combinedYaw = this.targetOrbitYaw + (this.phase === 'compose' ? this.hoverYaw : 0);
    const combinedPitch = this.targetOrbitPitch + (this.phase === 'compose' ? this.hoverPitch : 0);
    this.orbitYaw = lerp(this.orbitYaw, combinedYaw, 1 - Math.exp(-7.5 * dt));
    this.orbitPitch = lerp(this.orbitPitch, combinedPitch, 1 - Math.exp(-7.5 * dt));

    const radius = 13.68;
    const baseElev = Math.atan2(this.baseCamPos.y - this.camTarget.y, this.baseCamPos.z);
    const elev = clamp(baseElev + this.orbitPitch, 0.03, 0.44);
    this.camera.position.set(
      Math.sin(this.orbitYaw) * Math.cos(elev) * radius,
      this.camTarget.y + Math.sin(elev) * radius,
      Math.cos(this.orbitYaw) * Math.cos(elev) * radius
    );
    this.camera.lookAt(this.camTarget);

    this.renderer.render(this.scene, this.camera);
    this._raf = requestAnimationFrame((t) => this.tick(t));
  }

  destroy() {
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._boundResize);
    this.renderer.dispose();
  }
}
