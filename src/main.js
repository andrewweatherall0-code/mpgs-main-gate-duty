/**
 * MPGS: Main Gate Duty — Defence Animal Training Regiment (DATR) Melton Mowbray
 * File: src/main.js
 *
 * Complete 3D WebGL tactical inspection engine:
 * - Leicestershire rolling terrain + 12,000 instanced wind-swaying grass blades
 * - Wet Poly Haven PBR asphalt with Worley puddles & clearcoat reflections
 * - All 9 CC0 .glb assets (vehicles, guardhouse, sentry, rigged worker, cones, bollards)
 * - Red-brick DATR guardroom wing, stenciled concrete canopy, tungsten window glow
 * - Counter-weighted striped barrier arm, UK traffic signals, 358 weldmesh & razor wire,
 *   sweeping IR CCTV posts, deployable crash blocker
 * - 3,500-particle GPU rain + 0.25s ground splash rings + pmndrs/postprocessing
 * - Mobile touch orbit controls (azimuth ±30 deg, elevation 5-40 deg) + 3 camera presets
 * - Full gameplay state machine (16 scenarios, UK IDs, ANPR/PNC, torch boot search, UHF/Kettle)
 */

import * as THREE from 'three';
import { DATRAssetLoader } from './assetLoader.js';
import { RainSystem, PostprocessingManager, SoundManager } from './effectsAndAudio.js';
import {
  SCENARIOS,
  SHIFTS,
  ROBERTSON_BANTER,
  DUTY_DATE_LABEL,
  MPGS_RANKS,
  generateProceduralScenario
} from './scenarios.js';
import {
  renderMOD90,
  renderDrivingLicence,
  renderVisitorPass,
  attachCardTilt
} from './idCards.js';

/* ==========================================================================
 * 1. GAME STATE, CAREER PERSISTENCE & CAMERA PRESETS
 * ========================================================================== */

const CAREER_STORAGE_KEY = 'mpgs_datr_career_v1';

function loadCareer() {
  try {
    const raw = localStorage.getItem(CAREER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        xp: Math.max(0, Number(parsed.xp) || 0),
        bestScore: Math.max(0, Number(parsed.bestScore) || 0)
      };
    }
  } catch {
    // Ignore storage restriction
  }
  return { xp: 0, bestScore: 0 };
}

function saveCareer(career) {
  try {
    localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(career));
  } catch {
    // Ignore storage restriction
  }
}

function getRankForXP(xp) {
  let current = MPGS_RANKS[0];
  for (const r of MPGS_RANKS) {
    if (xp >= r.minXP) current = r;
  }
  return current;
}

function triggerHaptic(pattern = 18) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Not supported on desktop/iOS
  }
}

const STATE = {
  gameMode: 'CAMPAIGN', // 'CAMPAIGN' | 'ENDLESS'
  scenarioIndex: 0,
  score: 0,
  streak: 0,
  strikes: 0,
  maxStrikes: 5,
  easyMode: true,
  career: loadCareer(),
  activeShift: SHIFTS.DAY,
  activeScenario: null,
  activeTab: 'id',
  activeCamera: 'GATE',
  uvLampOn: false,
  cardFlipped: false,
  askedPurpose: false,
  askedCargo: false,
  lieBonusAwarded: false,
  anprDone: false,
  focusBoostUntil: 0,
  isProcessingDecision: false,
  vehicleReady: false,
  vehiclePhase: 'IDLE', // 'APPROACHING' | 'STOPPED' | 'RUNNER' | 'ADMITTING' | 'DENYING' | 'DETAINING'
  activeVehicleGroup: null,
  inspectedBootIds: new Set(),
  simMinutes: 6 * 60, // Starts 06:00
  debriefAdvanceTimer: null,
  waitingForDebriefDismiss: false,
  runnerTimerId: null,
  runnerActive: false,
  runnerDeadline: 0,
  runnerDurationMs: 2600,
  lastVehicleZ: -34.0,
  kettle: {
    state: 'IDLE', // 'IDLE' | 'BOILING' | 'COOLDOWN'
    progress: 0,
    startedAt: 0
  }
};

const CAMERA_PRESETS = {
  GATE: {
    pos: new THREE.Vector3(-3.5, 2.05, 4.3),
    target: new THREE.Vector3(-0.15, 1.35, -3.5),
    fov: 55
  },
  BARRIER: {
    pos: new THREE.Vector3(-1.85, 1.36, 1.35),
    target: new THREE.Vector3(-0.2, 0.95, -3.5),
    fov: 48
  },
  CCTV: {
    pos: new THREE.Vector3(6.8, 5.4, 5.6),
    target: new THREE.Vector3(-0.3, 0.8, -2.5),
    fov: 44
  }
};

// Mobile touch orbit state (damped spring offsets within Section 2.6 bounds)
const ORBIT = {
  dragging: false,
  lastX: 0,
  lastY: 0,
  targetAzimuth: 0, // radians, clamped [-30 deg, +30 deg]
  currentAzimuth: 0,
  targetElevation: 0, // radians offset, total clamped [5 deg, 40 deg]
  currentElevation: 0
};

/* ==========================================================================
 * 2. THREE.JS RENDERER, SCENE, CAMERA & SUBSYSTEMS
 * ========================================================================== */

const viewportStage = document.getElementById('viewport-stage');
const canvasContainer = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a2128, 0.022);

const camera = new THREE.PerspectiveCamera(
  CAMERA_PRESETS.GATE.fov,
  Math.max(1, canvasContainer.clientWidth) / Math.max(1, canvasContainer.clientHeight),
  0.1,
  260
);
camera.position.copy(CAMERA_PRESETS.GATE.pos);

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false,
  depth: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
renderer.setSize(canvasContainer.clientWidth || window.innerWidth, canvasContainer.clientHeight || 360);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
canvasContainer.appendChild(renderer.domElement);

const soundMgr = new SoundManager();
const postMgr = new PostprocessingManager(renderer, scene, camera);
const rainSystem = new RainSystem(scene, { particleCount: 3500 });
const assetLoader = new DATRAssetLoader(renderer);

/* ==========================================================================
 * 3. SCENE OBJECT REFERENCES
 * ========================================================================== */

let barrierArmPivot = null;
let targetBarrierAngle = 0; // 0 = horizontal closed, ~Math.PI/2.1 = raised
let crashBlockerMesh = null;
let targetBlockerY = -0.32;
let trafficRedMat = null;
let trafficGreenMat = null;
let trafficRedLight = null;
let trafficGreenLight = null;
let qrfStrobeLight = null;
let qrfStrobeActive = false;
let canopyBeaconMat = null;
let canopyBeaconLight = null;
let grassBladeShaderUniforms = null;
const cctvHeads = [];
const animMixers = [];

const vehicleTween = {
  active: false,
  progress: 0,
  startZ: -34,
  targetZ: -3.6,
  duration: 3.4,
  mode: 'APPROACH'
};

const camLerpPos = CAMERA_PRESETS.GATE.pos.clone();
const camLerpTarget = CAMERA_PRESETS.GATE.target.clone();

/* ==========================================================================
 * 4. LIGHTING & CUSTOM GRADIENT SKY DOME
 * ========================================================================== */

let skyMat = null;
let hemiLight = null;
let keyLight = null;
let canopyFlood = null;
let guardroomTungsten = null;

function setupLightingAndSky() {
  // Inverted hemisphere sky dome: dynamically tuned per shift (DAY/NIGHT/HIGH_ALERT)
  const skyGeo = new THREE.SphereGeometry(125, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
  skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenithColor: { value: new THREE.Color('#4a5f73') },
      uHorizonColor: { value: new THREE.Color('#8da0b2') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uZenithColor, pow(h, 0.65));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Overcast East Midlands hemisphere light
  hemiLight = new THREE.HemisphereLight(0xa4b6c6, 0x343d32, 1.15);
  scene.add(hemiLight);

  // Key overcast directional light with shadow map
  keyLight = new THREE.DirectionalLight(0xeef4fa, 2.05);
  keyLight.position.set(18, 28, 16);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 4;
  keyLight.shadow.camera.far = 75;
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  // Canopy overhead cool floodlight illuminating barrier inspection zone
  canopyFlood = new THREE.SpotLight(0xeef5ff, 3.2, 24, Math.PI / 3.1, 0.55, 1.4);
  canopyFlood.position.set(0.0, 4.7, -1.5);
  canopyFlood.target.position.set(0.0, 0.0, -2.5);
  scene.add(canopyFlood);
  scene.add(canopyFlood.target);

  // Warm tungsten glow spilling from guardroom window onto wet tarmac (#ffb356)
  guardroomTungsten = new THREE.PointLight(0xffb356, 1.8, 12.0, 1.5);
  guardroomTungsten.position.set(-4.3, 2.05, -0.6);
  scene.add(guardroomTungsten);

  // QRF Red Alert Strobe Light (enabled during DETAIN)
  qrfStrobeLight = new THREE.PointLight(0xff1e1e, 0, 16, 1.4);
  qrfStrobeLight.position.set(3.2, 2.8, 0.0);
  scene.add(qrfStrobeLight);
}

/* ==========================================================================
 * 5. TERRAIN, ROADWAY, 12,000 SWAYING GRASS BLADES & INFRASTRUCTURE
 * ========================================================================== */

function terrainElevation(x, z) {
  const absX = Math.abs(x);
  if (absX <= 4.5) return 0;
  // Smooth blend out from flat asphalt cutting x in [-4.5, 4.5]
  const blend = THREE.MathUtils.smoothstep(absX, 4.5, 9.0);
  const raw = Math.sin(x * 0.04) * Math.cos(z * 0.04) * 2.8 + Math.sin(x * 0.09) * 1.2;
  return (raw + 0.65) * blend;
}

function createCanopySignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // Weathered reinforced concrete backdrop
  ctx.fillStyle = '#3b4147';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle concrete grain
  for (let i = 0; i < 2400; i++) {
    const shade = 52 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 4},0.22)`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 160, 4, 3);
  }

  // Olive military header stripe
  ctx.fillStyle = '#2b3329';
  ctx.fillRect(16, 16, 992, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 988, 124);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 34px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEFENCE ANIMAL TRAINING REGIMENT', 512, 62);

  ctx.fillStyle = '#eab308';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('REMOUNT BARRACKS — MELTON MOWBRAY • MPGS MAIN GATE', 512, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBarrierStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const stripes = 12;
  const w = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    ctx.fillRect(i * w, 0, w + 1, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWeldmeshTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(130, 145, 140, 0.72)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 128; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 2);
  return tex;
}

function createRoadMarkingsTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  // White STOP line
  ctx.fillStyle = 'rgba(240, 244, 248, 0.85)';
  ctx.fillRect(28, 22, 456, 26);

  // Stenciled STOP text
  ctx.font = '900 72px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(240, 244, 248, 0.72)';
  ctx.fillText('STOP', 256, 130);

  ctx.font = '800 32px monospace';
  ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
  ctx.fillText('10 MPH • CHECKPOINT', 256, 195);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildInstancedGrass(worldGroup) {
  const bladeCount = 12000;
  const bladeGeo = new THREE.PlaneGeometry(0.085, 0.48, 1, 3);
  bladeGeo.translate(0, 0.24, 0);

  // Taper blade tip cleanly
  const pos = bladeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const taper = 1.0 - (y / 0.48) * 0.78;
    pos.setX(i, pos.getX(i) * taper);
  }
  bladeGeo.computeVertexNormals();

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d31,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide
  });

  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0.0 };
    grassBladeShaderUniforms = shader.uniforms;

    shader.vertexShader = `
      uniform float uTime;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec3 vPosition = transformed;
      vec3 instancePosition = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      vPosition.x += sin(uTime * 2.4 + instancePosition.x * 0.8 + instancePosition.z * 0.35) * (uv.y * 0.35);
      transformed = vPosition;
      `
    );
  };

  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, bladeCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < bladeCount; i++) {
    // Distribute along left and right roadside verges
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.7 + Math.pow(Math.random(), 1.3) * 34.0);
    const z = -52.0 + Math.random() * 88.0;

    // Avoid placing grass inside the brick guardhouse footprint
    if (x < -4.5 && x > -11.5 && z > -6.0 && z < 4.0) {
      dummy.scale.set(0, 0, 0);
    } else {
      const y = terrainElevation(x, z) - 0.02;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.14);
      const s = 0.65 + Math.random() * 0.9;
      dummy.scale.set(s, s, s);
    }
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.25 + (Math.random() - 0.5) * 0.05, 0.28, 0.2 + Math.random() * 0.11);
    grassMesh.setColorAt(i, color);
  }

  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.receiveShadow = true;
  worldGroup.add(grassMesh);
}

function buildPerimeterFencing(worldGroup) {
  const meshTex = createWeldmeshTexture();
  const weldmeshMat = new THREE.MeshStandardMaterial({
    map: meshTex,
    transparent: true,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.6
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x646e73,
    roughness: 0.45,
    metalness: 0.72
  });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4ab,
    roughness: 0.35,
    metalness: 0.85
  });

  // Double 358 weldmesh flanking roadway sides
  const fenceLines = [
    { x: 6.2, zStart: -48, zEnd: 24 },
    { x: -6.8, zStart: -48, zEnd: -5.5 },
    { x: -6.8, zStart: 4.5, zEnd: 24 }
  ];

  for (const line of fenceLines) {
    const length = line.zEnd - line.zStart;
    const midZ = (line.zStart + line.zEnd) * 0.5;
    const baseY = terrainElevation(line.x, midZ);

    // 358 Mesh curtain
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(length, 2.55), weldmeshMat);
    panel.rotation.y = Math.PI / 2;
    panel.position.set(line.x, baseY + 1.28, midZ);
    worldGroup.add(panel);

    // Steel posts & 45-degree cranked top arms
    const postCount = Math.max(2, Math.floor(length / 4.0) + 1);
    const armSign = line.x > 0 ? -1 : 1;
    for (let p = 0; p < postCount; p++) {
      const pz = line.zStart + (p / (postCount - 1)) * length;
      const py = terrainElevation(line.x, pz);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 8), postMat);
      post.position.set(line.x, py + 1.3, pz);
      post.castShadow = true;
      worldGroup.add(post);

      // Angled 45-degree top arm
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 6), postMat);
      arm.position.set(line.x + armSign * 0.18, py + 2.75, pz);
      arm.rotation.z = -armSign * (Math.PI / 4);
      worldGroup.add(arm);
    }

    // 3-strand razor wire along top arms
    for (let s = 0; s < 3; s++) {
      const frac = 0.35 + s * 0.32;
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, length, 6), wireMat);
      strand.rotation.x = Math.PI / 2;
      strand.position.set(line.x + armSign * (frac * 0.38), baseY + 2.62 + frac * 0.36, midZ);
      worldGroup.add(strand);
    }
  }
}

function buildCCTVPosts(worldGroup) {
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x7c878e,
    roughness: 0.4,
    metalness: 0.78
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2e8,
    roughness: 0.35,
    metalness: 0.3
  });
  const irMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });

  const positions = [
    { x: 5.3, z: 3.1, baseRot: -Math.PI * 0.75 },
    { x: -5.4, z: -6.8, baseRot: Math.PI * 0.2 }
  ];

  positions.forEach((cfg, idx) => {
    const group = new THREE.Group();
    group.position.set(cfg.x, 0, cfg.z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.9, 10), poleMat);
    pole.position.y = 2.45;
    pole.castShadow = true;
    group.add(pole);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 4.85, 0);
    headPivot.rotation.y = cfg.baseRot;

    const camHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.44), bodyMat);
    camHousing.position.set(0, 0, 0.16);
    headPivot.add(camHousing);

    const irRing = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.065, 16), irMat);
    irRing.position.set(0, 0, 0.385);
    headPivot.add(irRing);

    group.add(headPivot);
    worldGroup.add(group);
    cctvHeads.push({ pivot: headPivot, baseRot: cfg.baseRot, phase: idx * 2.1 });
  });
}

async function buildWorldEnvironment() {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'DATR_Gate_World';

  // 1. Poly Haven PBR Materials (asphalt_02 wet, red_brick_03, grass_path)
  const [wetAsphaltMat, redBrickMat, grassTerrainMat] = await Promise.all([
    assetLoader.createWetAsphaltMaterial(2, 26),
    assetLoader.material('brick', 3, 2, 0.88),
    assetLoader.material('grass', 28, 28, 0.94)
  ]);

  // 2. Rolling Leicestershire Hills Terrain (160x160, 64x64) with flat asphalt cutting x in [-4.5, 4.5]
  const terrainGeo = new THREE.PlaneGeometry(160, 160, 64, 64);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = Math.abs(vx) <= 4.5 ? -0.04 : terrainElevation(vx, vz);
    posAttr.setY(i, vy);
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, grassTerrainMat);
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // 3. Wet Asphalt Roadway cutting x in [-4.5, 4.5]
  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 150.0), wetAsphaltMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(0, 0.005, -10.0);
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);

  // Kerbs flanking asphalt
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0x525860, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 140), kerbMat);
    kerb.position.set(side * 4.58, 0.06, -10);
    kerb.receiveShadow = true;
    worldGroup.add(kerb);
  }

  // Painted STOP & 10 MPH gate markings
  const markingsMat = new THREE.MeshBasicMaterial({
    map: createRoadMarkingsTexture(),
    transparent: true,
    depthWrite: false
  });
  const markings = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), markingsMat);
  markings.rotation.x = -Math.PI / 2;
  markings.position.set(0, 0.014, -2.5);
  worldGroup.add(markings);

  // 4. 12,000 Instanced Swaying Grass Blades
  buildInstancedGrass(worldGroup);

  // 5. Supplied guardhouse.glb Booth + Heavy UK Red Brick DATR Guardroom Wing
  const boothModel = assetLoader.getInstance('guardhouse');
  boothModel.position.set(-5.15, 0, -2.55);
  boothModel.rotation.y = Math.PI / 2;
  worldGroup.add(boothModel);

  // Heavy UK Red Brick Guardroom behind/beside booth (using Poly Haven red_brick_03)
  const brickWing = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.2, 6.2), redBrickMat);
  brickWing.position.set(-7.6, 1.6, 1.35);
  brickWing.castShadow = true;
  brickWing.receiveShadow = true;
  worldGroup.add(brickWing);

  // Pitched Slate Roof (#1e252b)
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x1e252b,
    roughness: 0.65,
    metalness: 0.15
  });
  const roofPrism = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 3.6, 1.45, 4), slateMat);
  roofPrism.rotation.y = Math.PI / 4;
  roofPrism.scale.set(1.0, 1.0, 1.32);
  roofPrism.position.set(-7.6, 3.9, 1.35);
  roofPrism.castShadow = true;
  worldGroup.add(roofPrism);

  // Double-glazed Guardroom Window Bay with warm tungsten interior glow (#ffb356)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c2126, roughness: 0.4, metalness: 0.7 });
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.3, 2.5), frameMat);
  winFrame.position.set(-5.26, 1.95, 1.1);
  worldGroup.add(winFrame);

  const glowWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: new THREE.Color(0xffb356),
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.1
  });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.06), glowWindowMat);
  winGlass.rotation.y = Math.PI / 2;
  winGlass.position.set(-5.15, 1.95, 1.1);
  worldGroup.add(winGlass);

  // Subtle volumetric warm light cone spilling onto damp tarmac
  const volCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 3.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffb356,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  volCone.position.set(-3.9, 1.2, 1.1);
  volCone.rotation.z = Math.PI / 3.4;
  worldGroup.add(volCone);

  // Overhanging Reinforced Concrete Canopy with DATR Stencil
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x454c54,
    roughness: 0.78,
    metalness: 0.1
  });
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.42, 4.6), concreteMat);
  canopyRoof.position.set(-0.6, 4.85, -1.2);
  canopyRoof.castShadow = true;
  canopyRoof.receiveShadow = true;
  worldGroup.add(canopyRoof);

  // Canopy Fascia Signboard (Front + Rear readable from GATE & BARRIER views)
  const signTex = createCanopySignTexture();
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.15), signMat);
  signFront.position.set(-0.4, 4.85, 1.12);
  worldGroup.add(signFront);

  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.15), signMat);
  signBack.rotation.y = Math.PI;
  signBack.position.set(-0.4, 4.85, -3.52);
  worldGroup.add(signBack);

  // Canopy Security Alert Beacon (pulsing amber in BIKINI AMBER, red strobe in BIKINI RED)
  const beaconBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.4, metalness: 0.75 })
  );
  beaconBase.position.set(-0.4, 5.12, 1.05);
  worldGroup.add(beaconBase);

  canopyBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0.0,
    roughness: 0.18,
    metalness: 0.1
  });
  const beaconLens = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.24, 14), canopyBeaconMat);
  beaconLens.position.set(-0.4, 5.29, 1.05);
  worldGroup.add(beaconLens);

  canopyBeaconLight = new THREE.PointLight(0xf59e0b, 0.0, 14, 1.4);
  canopyBeaconLight.position.set(-0.4, 5.38, 1.15);
  worldGroup.add(canopyBeaconLight);

  // Canopy Support Pillars
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2f353b, roughness: 0.5, metalness: 0.65 });
  for (const [px, pz] of [
    [4.8, 0.6],
    [4.8, -3.0],
    [-4.8, 0.6]
  ]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.7, 0.32), pillarMat);
    pillar.position.set(px, 2.35, pz);
    pillar.castShadow = true;
    worldGroup.add(pillar);
  }

  // 6. Counter-Weighted Red & White Striped Barrier Arm (length 5.8m, radius 0.07m)
  // Pivoted at x: 3.2, y: 1.1, z: 0.0 per Section 2.2
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.45 });
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.25, 0.52), pedMat);
  pedestal.position.set(3.2, 0.625, 0.0);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  worldGroup.add(pedestal);

  barrierArmPivot = new THREE.Group();
  barrierArmPivot.position.set(3.2, 1.1, 0.0);

  const armStripeTex = createBarrierStripeTexture();
  const armMat = new THREE.MeshStandardMaterial({
    map: armStripeTex,
    roughness: 0.35,
    metalness: 0.25
  });
  const armCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.8, 20), armMat);
  armCylinder.rotation.z = Math.PI / 2;
  armCylinder.position.set(-2.65, 0, 0);
  armCylinder.castShadow = true;
  barrierArmPivot.add(armCylinder);

  // Counterweight block on right side of pivot
  const counterWeight = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.28, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.5, metalness: 0.7 })
  );
  counterWeight.position.set(0.52, 0, 0);
  barrierArmPivot.add(counterWeight);

  worldGroup.add(barrierArmPivot);

  // Deployable Hydraulic Crash Blocker / Tyre Shredder (embedded in tarmac at z = -0.65)
  const blockerMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.4,
    metalness: 0.65
  });
  crashBlockerMesh = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.55, 0.35), blockerMat);
  crashBlockerMesh.position.set(0.0, targetBlockerY, -0.65);
  crashBlockerMesh.castShadow = true;
  worldGroup.add(crashBlockerMesh);

  // 7. Twin-Lens UK Traffic Head on Galvanized Yellow-Striped Post
  const tlPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.75, 10),
    new THREE.MeshStandardMaterial({ color: 0x737d85, roughness: 0.45, metalness: 0.7 })
  );
  tlPost.position.set(3.2, 1.375, -0.75);
  worldGroup.add(tlPost);

  const tlHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.78, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x111519, roughness: 0.6, metalness: 0.4 })
  );
  tlHead.position.set(3.2, 2.55, -0.75);
  worldGroup.add(tlHead);

  trafficRedMat = new THREE.MeshStandardMaterial({
    color: 0xff1a1a,
    emissive: new THREE.Color(0xff1a1a),
    emissiveIntensity: 3.2,
    roughness: 0.2
  });
  trafficGreenMat = new THREE.MeshStandardMaterial({
    color: 0x0b2613,
    emissive: new THREE.Color(0x1aff59),
    emissiveIntensity: 0.0,
    roughness: 0.2
  });

  // Front & back lenses so visible from GATE, BARRIER & incoming approach
  for (const dirZ of [-0.17, 0.17]) {
    const rLens = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), trafficRedMat);
    rLens.position.set(0, 0.19, dirZ);
    tlHead.add(rLens);

    const gLens = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), trafficGreenMat);
    gLens.position.set(0, -0.19, dirZ);
    tlHead.add(gLens);
  }

  trafficRedLight = new THREE.PointLight(0xff1a1a, 2.0, 7.5, 1.6);
  trafficRedLight.position.set(3.2, 2.75, -0.5);
  worldGroup.add(trafficRedLight);

  trafficGreenLight = new THREE.PointLight(0x1aff59, 0.0, 7.5, 1.6);
  trafficGreenLight.position.set(3.2, 2.35, -0.5);
  worldGroup.add(trafficGreenLight);

  // 8. Double 358 Weldmesh Perimeter Fencing & Dual Sweeping IR CCTV Posts
  buildPerimeterFencing(worldGroup);
  buildCCTVPosts(worldGroup);

  // 9. Supplied CC0 Heavy Props: street_bollard.glb & traffic_cone.glb
  const bollardCoords = [
    [3.85, 0, 1.1],
    [3.85, 0, -1.1],
    [3.85, 0, -2.5],
    [-3.95, 0, 1.2],
    [-3.95, 0, -0.9],
    [-3.95, 0, -4.1]
  ];
  for (const [bx, by, bz] of bollardCoords) {
    const bollard = assetLoader.getInstance('bollard');
    bollard.position.set(bx, by, bz);
    worldGroup.add(bollard);
  }

  const coneCoords = [
    [3.0, 0, -4.8],
    [3.0, 0, -7.2],
    [3.0, 0, -9.6],
    [-3.1, 0, -5.8],
    [-3.1, 0, -8.4]
  ];
  for (const [cx, cy, cz] of coneCoords) {
    const cone = assetLoader.getInstance('trafficCone');
    cone.position.set(cx, cy, cz);
    worldGroup.add(cone);
  }

  // 10. Supplied CC0 Characters: guard_camo_generic.glb & rigged visitor_worker.glb
  const sentryModel = assetLoader.getInstance('guard');
  sentryModel.position.set(-3.35, 0, -1.55);
  sentryModel.rotation.y = Math.PI * 0.32;
  worldGroup.add(sentryModel);

  const workerModel = assetLoader.getInstance('visitorWorker');
  workerModel.position.set(-4.35, 0, 2.35);
  workerModel.rotation.y = Math.PI * 0.45;
  worldGroup.add(workerModel);

  const workerClips = assetLoader.animations.get('visitorWorker') || [];
  const idleClip =
    workerClips.find((c) => /look_around/i.test(c.name)) ||
    workerClips.find((c) => /idle/i.test(c.name)) ||
    workerClips[0];
  if (idleClip) {
    const mixer = new THREE.AnimationMixer(workerModel);
    mixer.clipAction(idleClip).play();
    animMixers.push(mixer);
  }

  scene.add(worldGroup);
}

/* ==========================================================================
 * 6. VEHICLE SPAWNING (REAL GLBs + UK NUMBER PLATE + HEADLIGHTS)
 * ========================================================================== */

function createUKPlateMesh(regText, isRear = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  // UK plate: white front (#f8fafc), yellow rear (#facc15)
  ctx.fillStyle = isRear ? '#facc15' : '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 38, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UK', 19, 36);

  ctx.fillStyle = '#090d12';
  ctx.font = '900 34px "JetBrains Mono", monospace';
  ctx.fillText(regText, 148, 35);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.14),
    new THREE.MeshBasicMaterial({ map: tex })
  );
}

/**
 * Clones body paint material to apply per-scenario colour, makes built-in
 * front/rear lamp meshes emissive, and collects wheel pivot nodes for spinning.
 */
function applyVehiclePaintAndLights(model, paintHex) {
  const wheels = [];
  model.traverse((obj) => {
    if (/^wheel_(FL|FR|RL|RR)$/i.test(obj.name)) {
      wheels.push(obj);
    }
    if (!obj.isMesh || !obj.material) return;
    const isArray = Array.isArray(obj.material);
    const mats = isArray ? obj.material : [obj.material];
    const clonedMats = mats.map((m) => {
      if (!m) return m;
      const mName = (m.name || '').toLowerCase();
      if (paintHex && (mName === 'paint_body' || mName === 'paint')) {
        const nm = m.clone();
        nm.color.set(paintHex);
        if ('metalness' in nm) nm.metalness = 0.42;
        if ('roughness' in nm) nm.roughness = 0.28;
        return nm;
      }
      if (mName === 'light_front_body') {
        const nm = m.clone();
        nm.emissive = new THREE.Color(0xfff4d6);
        nm.emissiveIntensity = 3.2;
        return nm;
      }
      if (mName === 'light_rear_body' || mName === 'lamp_red_body' || mName === 'light_rear') {
        const nm = m.clone();
        nm.emissive = new THREE.Color(0xff1e1e);
        nm.emissiveIntensity = 2.2;
        return nm;
      }
      return m;
    });
    obj.material = isArray ? clonedMats : clonedMats[0];
  });
  return wheels;
}

function attachFrontLightsAndPlate(parent, size, regText, zOffset = 0) {
  const halfZ = size.z * 0.5;
  const halfX = Math.min(size.x * 0.36, 0.82);

  // Glowing LED/halogen headlamps (bloom cleanly with BloomEffect threshold 0.82)
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff4d6),
    emissiveIntensity: 3.4,
    roughness: 0.1
  });
  for (const sx of [-halfX, halfX]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), headlampMat);
    lamp.position.set(sx, 0.78, zOffset + halfZ + 0.02);
    parent.add(lamp);
  }

  // Forward headlamp spotlight pool on the wet tarmac
  const headlightBeam = new THREE.SpotLight(0xfff2d6, 3.8, 22, Math.PI / 4.2, 0.65, 1.5);
  headlightBeam.position.set(0, 0.9, zOffset + halfZ);
  headlightBeam.target.position.set(0, 0.0, zOffset + halfZ + 7.5);
  parent.add(headlightBeam);
  parent.add(headlightBeam.target);

  // Dynamic UK white front number plate
  const plateMesh = createUKPlateMesh(regText, false);
  plateMesh.position.set(0, 0.50, zOffset + halfZ + 0.04);
  parent.add(plateMesh);
}

function attachRearLightsAndPlate(parent, size, regText, zOffset = 0, isTrailer = false) {
  const halfZ = size.z * 0.5;
  const halfX = isTrailer ? 0.78 : Math.min(size.x * 0.36, 0.82);
  const tailY = isTrailer ? 0.72 : 0.82;
  const rearZ = zOffset - halfZ;

  // Glowing red tail/brake lamps
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: new THREE.Color(0xff1a1a),
    emissiveIntensity: 2.2
  });
  for (const sx of [-halfX, halfX]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), tailMat);
    tail.position.set(sx, tailY, rearZ - 0.02);
    parent.add(tail);
  }

  // White reversing lamps (flared on DENY)
  const revMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.0
  });
  for (const sx of [-halfX * 0.65, halfX * 0.65]) {
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.05), revMat);
    rev.position.set(sx, tailY - 0.11, rearZ - 0.02);
    parent.add(rev);
  }

  const brakeLight = new THREE.PointLight(0xff1a1a, 0.0, 5.5, 1.8);
  brakeLight.position.set(0, tailY, rearZ - 0.45);
  parent.add(brakeLight);

  // Dynamic UK yellow rear number plate facing backwards (-Z)
  const rearPlate = createUKPlateMesh(regText, true);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(0, isTrailer ? 0.56 : 0.54, rearZ - 0.045);
  parent.add(rearPlate);

  return { tailMat, revMat, brakeLight };
}

function attachCabDriverSilhouette(parent, modelKey) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x161b22,
    roughness: 0.85,
    metalness: 0.05
  });
  // RHD driver sits at x = -0.38 for UK 4x4/van; LHD civilian_suv sits at x = +0.38 (BUG-01)
  const driverX = modelKey === 'civilianSuv' ? 0.38 : -0.38;
  const driverZ = modelKey === 'ravcVan' ? 0.95 : modelKey === 'landRover' ? 0.12 : 0.22;
  const torsoY = modelKey === 'ravcVan' ? 1.24 : 1.05;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10), mat);
  torso.position.set(driverX, torsoY, driverZ);
  parent.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), mat);
  head.position.set(driverX, torsoY + 0.29, driverZ);
  parent.add(head);
}

/**
 * Removes the AI-generated open barn doors and lowered sideways ramps (|x| > 0.45
 * in raw local mesh coords) from the cloned equine_horsebox.glb mesh so the trailer
 * travels cleanly behind the towing 4x4 without doors sticking out into traffic.
 */
function stripTrailerSideWings(trailerRoot) {
  trailerRoot.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes?.position) return;
    const origGeo = obj.geometry;
    const pos = origGeo.attributes.position;
    const idx = origGeo.index;
    if (idx) {
      const kept = [];
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i);
        const b = idx.getX(i + 1);
        const c = idx.getX(i + 2);
        if (
          Math.abs(pos.getX(a)) <= 0.455 &&
          Math.abs(pos.getX(b)) <= 0.455 &&
          Math.abs(pos.getX(c)) <= 0.455
        ) {
          kept.push(a, b, c);
        }
      }
      if (kept.length > 0 && kept.length < idx.count) {
        const cleanGeo = origGeo.clone();
        cleanGeo.setIndex(kept);
        cleanGeo.computeBoundingBox();
        cleanGeo.computeBoundingSphere();
        obj.geometry = cleanGeo;
      }
    }
  });
}

function spawnScenarioVehicle(scenario) {
  if (STATE.activeVehicleGroup) {
    scene.remove(STATE.activeVehicleGroup);
    STATE.activeVehicleGroup = null;
  }

  const root = new THREE.Group();
  root.name = `Vehicle_${scenario.id}`;
  const wheels = [];
  let rearLights = null;

  if (scenario.modelKey === 'horsebox') {
    // Realistic Tow Vehicle + Horse Trailer Rig (equine_horsebox.glb is a static unpowered trailer)
    const towKey = scenario.towModelKey || 'landRover';
    const towModel = assetLoader.getInstance(towKey);
    const towSize = towModel.userData.normalizedSize || new THREE.Vector3(2.1, 1.8, 4.5);
    wheels.push(...applyVehiclePaintAndLights(towModel, scenario.paintHex));
    root.add(towModel);
    attachCabDriverSilhouette(root, towKey);

    const trailerModel = assetLoader.getInstance('horsebox');
    stripTrailerSideWings(trailerModel);
    const trailerSize = trailerModel.userData.normalizedSize || new THREE.Vector3(1.92, 2.25, 4.0);
    // Align trailer cleanly behind lead 4x4 with visible drawbar gap
    const towRearZ = -towSize.z * 0.5;
    const trailerCenterZ = towRearZ - trailerSize.z * 0.5 - 0.28;
    trailerModel.position.set(0, 0, trailerCenterZ);
    root.add(trailerModel);

    // 3D steel swan-neck towbar beam, towball, hitch collar & breakaway cable
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x262c34,
      roughness: 0.42,
      metalness: 0.85
    });
    const towBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.86), steelMat);
    towBar.position.set(0, 0.39, towRearZ - 0.18);
    towBar.castShadow = true;
    root.add(towBar);

    const towBall = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), steelMat);
    towBall.position.set(0, 0.44, towRearZ - 0.24);
    root.add(towBall);

    const hitchCollar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.18), steelMat);
    hitchCollar.position.set(0, 0.43, towRearZ - 0.28);
    root.add(hitchCollar);

    const cableMat = new THREE.MeshStandardMaterial({ color: 0x111519, roughness: 0.7 });
    const safetyCable = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.62, 6), cableMat);
    safetyCable.rotation.x = Math.PI / 2;
    safetyCable.position.set(0.08, 0.34, towRearZ - 0.16);
    root.add(safetyCable);

    // Front headlights + white UK plate on towing 4x4; red tail/brake/reverse lamps + yellow plate on trailer rear
    attachFrontLightsAndPlate(root, towSize, scenario.vehicle.registration, 0);
    rearLights = attachRearLightsAndPlate(root, trailerSize, scenario.vehicle.registration, trailerCenterZ, true);
  } else {
    const model = assetLoader.getInstance(scenario.modelKey);
    const size = model.userData.normalizedSize || new THREE.Vector3(2.0, 1.8, 4.6);
    wheels.push(...applyVehiclePaintAndLights(model, scenario.paintHex));
    root.add(model);
    attachCabDriverSilhouette(root, scenario.modelKey);

    attachFrontLightsAndPlate(root, size, scenario.vehicle.registration, 0);
    rearLights = attachRearLightsAndPlate(root, size, scenario.vehicle.registration, 0, false);
  }

  root.userData.wheels = wheels;
  root.userData.rearLights = rearLights;
  root.position.set(-0.25, 0, -34.0);
  STATE.lastVehicleZ = -34.0;
  scene.add(root);
  STATE.activeVehicleGroup = root;
}

/* ==========================================================================
 * 7. TRAFFIC SIGNALS, SHIFT ATMOSPHERE & RADIO NET
 * ========================================================================== */

function setTrafficSignal(colorState) {
  if (!trafficRedMat || !trafficGreenMat) return;
  if (colorState === 'GREEN') {
    trafficRedMat.emissiveIntensity = 0.0;
    trafficRedMat.color.setHex(0x280606);
    trafficGreenMat.emissiveIntensity = 3.4;
    trafficGreenMat.color.setHex(0x1aff59);
    trafficRedLight.intensity = 0.0;
    trafficGreenLight.intensity = 2.4;
  } else {
    trafficRedMat.emissiveIntensity = 3.4;
    trafficRedMat.color.setHex(0xff1a1a);
    trafficGreenMat.emissiveIntensity = 0.0;
    trafficGreenMat.color.setHex(0x06240e);
    trafficRedLight.intensity = 2.2;
    trafficGreenLight.intensity = 0.0;
  }
}

function applyShiftProfile(shiftKey) {
  const shift = SHIFTS[shiftKey] || SHIFTS.DAY;
  const changed = STATE.activeShift.key !== shift.key;
  STATE.activeShift = shift;

  document.body.classList.remove('alert-state-black', 'alert-state-amber', 'alert-state-red');
  document.body.classList.add(shift.alertClass);

  document.getElementById('hud-alert-state').textContent = shift.alertState.replace('BIKINI ', '');
  document.getElementById('uhf-mandate-tag').textContent = shift.alertState;
  document.getElementById('hud-weather').textContent =
    shift.key === 'DAY' ? 'DRIZZLE' : shift.key === 'NIGHT' ? 'HVY RAIN' : 'STORM';

  // Dynamic sky, fog & lighting differentiation between DAY, NIGHT and HIGH_ALERT
  if (shift.key === 'DAY') {
    if (skyMat) {
      skyMat.uniforms.uZenithColor.value.set('#4a5f73');
      skyMat.uniforms.uHorizonColor.value.set('#8da0b2');
    }
    if (hemiLight) {
      hemiLight.color.setHex(0xa4b6c6);
      hemiLight.groundColor.setHex(0x343d32);
      hemiLight.intensity = 1.15;
    }
    if (keyLight) {
      keyLight.color.setHex(0xeef4fa);
      keyLight.intensity = 2.05;
    }
    if (canopyFlood) canopyFlood.intensity = 3.0;
    if (guardroomTungsten) guardroomTungsten.intensity = 1.6;
    scene.fog.color.setHex(0x647484);
    scene.fog.density = 0.012;
  } else if (shift.key === 'NIGHT') {
    if (skyMat) {
      skyMat.uniforms.uZenithColor.value.set('#141c24');
      skyMat.uniforms.uHorizonColor.value.set('#25313d');
    }
    if (hemiLight) {
      hemiLight.color.setHex(0x4a5d73);
      hemiLight.groundColor.setHex(0x161a16);
      hemiLight.intensity = 0.48;
    }
    if (keyLight) {
      keyLight.color.setHex(0x8fa8c8);
      keyLight.intensity = 0.65;
    }
    if (canopyFlood) canopyFlood.intensity = 4.2;
    if (guardroomTungsten) guardroomTungsten.intensity = 2.5;
    scene.fog.color.setHex(0x161d24);
    scene.fog.density = 0.022;
  } else {
    if (skyMat) {
      skyMat.uniforms.uZenithColor.value.set('#1a151c');
      skyMat.uniforms.uHorizonColor.value.set('#2d2229');
    }
    if (hemiLight) {
      hemiLight.color.setHex(0x5a4c59);
      hemiLight.groundColor.setHex(0x181414);
      hemiLight.intensity = 0.52;
    }
    if (keyLight) {
      keyLight.color.setHex(0xb39eb3);
      keyLight.intensity = 0.75;
    }
    if (canopyFlood) canopyFlood.intensity = 4.5;
    if (guardroomTungsten) guardroomTungsten.intensity = 2.6;
    scene.fog.color.setHex(0x1c1820);
    scene.fog.density = 0.025;
  }

  rainSystem.setIntensity(shift.rainMode);

  if (changed && shift.key === 'HIGH_ALERT') {
    const line = ROBERTSON_BANTER.alertEscalations[0];
    postRadioMessage('CPL ROBERTSON', line, true);
  }
}

let radioToastTimer = null;
function postRadioMessage(sender, text, urgent = false) {
  soundMgr.playRadioSquelch();

  // Toast overlay on 3D viewport
  const toast = document.getElementById('radio-toast');
  const toastText = document.getElementById('radio-toast-text');
  toastText.textContent = text;
  toast.classList.add('visible');
  clearTimeout(radioToastTimer);
  radioToastTimer = setTimeout(() => toast.classList.remove('visible'), 5800);

  // Append to UHF NET scrollable log
  const log = document.getElementById('uhf-log');
  if (log) {
    const entry = document.createElement('div');
    entry.className = `uhf-entry${urgent ? ' urgent' : ''}`;
    const timeStr = formatSimClock(STATE.simMinutes);
    entry.innerHTML = `<span class="uhf-entry-meta">${timeStr} • ${sender}</span>${text}`;
    log.prepend(entry);
  }
}

function formatSimClock(totalMinutes) {
  const h = Math.floor((totalMinutes / 60) % 24);
  const m = Math.floor(totalMinutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/* ==========================================================================
 * 8. INSPECTION CONSOLE: ID CARDS, ANPR/PNC, TORCH BOOT SEARCH, KETTLE
 * ========================================================================== */

function isFocusBoostActive() {
  return STATE.easyMode || performance.now() < STATE.focusBoostUntil;
}

function clearSuggestedButtons() {
  ['btn-admit', 'btn-deny', 'btn-detain'].forEach((id) => {
    document.getElementById(id)?.classList.remove('suggested');
  });
}

function formatTaxMotText(value) {
  if (!value) return 'UNKNOWN';
  if (/EXEMPT_MOD/i.test(value)) return 'MOD CROWN EXEMPT ✓';
  return value;
}

function formatPNCFlag(flag) {
  if (!flag || flag === 'NONE') return 'CLEAR (No PNC flags)';
  const map = {
    PNC_VEHICLE_NO_INSURANCE: 'NO MOTOR INSURANCE (civil traffic issue — DENY)',
    WARRANT_OUTSTANDING: 'ARREST WARRANT OUTSTANDING (DETAIN!)',
    CLONED_REGISTRATION_WARNING: 'CLONED PLATE CONFLICT (DETAIN!)',
    STOLEN_VEHICLE_CIRCULATION: 'REPORTED STOLEN VEHICLE (DETAIN!)',
    PNC_COUNTER_TERRORISM_ALERT: 'COUNTER-TERRORISM WATCHLIST BOLO (DETAIN!)'
  };
  return map[flag] || flag.replace(/_/g, ' ');
}

function isBadCivilianDocs(anpr) {
  return /EXPIRED|UNPAID/i.test(`${anpr.tax} ${anpr.mot}`);
}

function isNoAuthScenario(sc) {
  return /no visitor authorization|no authorisation/i.test(`${sc.anpr.notes} ${sc.accessStatus || ''}`);
}

function getBootIconSVG(iconKey) {
  const s = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const icons = {
    sleeve: `<rect x="4" y="8" width="16" height="8" rx="3" ${s}/><path d="M9 8v8M15 8v8" ${s}/>`,
    crate: `<rect x="3" y="5" width="18" height="14" rx="2" ${s}/><path d="M8 5v14M12 5v14M16 5v14M3 10h18" ${s}/>`,
    boots: `<path d="M6 5h5v9l4 2a2 2 0 0 1 1 2v1H5V5z" ${s}/>`,
    thermos: `<rect x="8" y="6" width="8" height="14" rx="2" ${s}/><path d="M9 6V4h6v2M8 11h8" ${s}/>`,
    box: `<path d="M4 8l8-4 8 4v8l-8 4-8-4V8z" ${s}/><path d="M4 8l8 4 8-4M12 12v8" ${s}/>`,
    tank: `<rect x="7" y="6" width="10" height="14" rx="3" ${s}/><path d="M10 6V4h4v2M7 12h10" ${s}/>`,
    pie: `<ellipse cx="12" cy="14" rx="8" ry="5" ${s}/><path d="M5 13c0-4 3-7 7-7s7 3 7 7" ${s}/>`,
    tools: `<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2 2.5-2.5z" ${s}/>`,
    hose: `<circle cx="12" cy="12" r="7" ${s}/><circle cx="12" cy="12" r="3" ${s}/><path d="M19 12h3" ${s}/>`,
    vest: `<path d="M8 4l4 3 4-3 3 4-2 2v10H7V10L5 8l3-4z" ${s}/>`,
    sack: `<path d="M9 5h6l-1 3c3 2 5 6 5 9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3c0-3 2-7 5-9L9 5z" ${s}/>`,
    drone: `<circle cx="6" cy="7" r="2.5" ${s}/><circle cx="18" cy="7" r="2.5" ${s}/><circle cx="6" cy="17" r="2.5" ${s}/><circle cx="18" cy="17" r="2.5" ${s}/><path d="M8 9l8 6M16 9l-8 6" ${s}/><rect x="9.5" y="10" width="5" height="4" rx="1" ${s}/>`,
    camera: `<rect x="3" y="7" width="18" height="12" rx="2" ${s}/><circle cx="12" cy="13" r="3.5" ${s}/><path d="M8 7l1.5-2h5L16 7" ${s}/>`,
    radio: `<rect x="7" y="7" width="10" height="13" rx="2" ${s}/><path d="M10 7V3M10 11h4M10 14h4" ${s}/>`,
    medkit: `<rect x="3" y="6" width="18" height="14" rx="2" ${s}/><path d="M9 6V4h6v2M12 10v6M9 13h6" ${s}/>`,
    tin: `<ellipse cx="12" cy="8" rx="7" ry="3" ${s}/><path d="M5 8v8c0 1.7 3.1 3 7 3s7-1.3 7-3V8" ${s}/>`,
    knife: `<path d="M5 19l6-6M11 13l7-9c1 3 0 7-3 10l-4-1z" ${s}/>`,
    horse: `<path d="M7 20v-6l3-3V6l3-2 4 3-2 3 2 4v6" ${s}/>`,
    vial: `<path d="M9 3h6M10 3v6l-4 8a2 2 0 0 0 1.8 3h8.4a2 2 0 0 0 1.8-3l-4-8V3" ${s}/><path d="M8 14h8" ${s}/>`,
    doc: `<path d="M6 3h9l4 4v14H6V3z" ${s}/><path d="M9 11h6M9 15h6" ${s}/>`,
    hazard: `<path d="M12 3l10 17H2L12 3z" ${s}/><path d="M12 9v5M12 17h.01" ${s}/>`
  };
  return `<svg class="boot-item-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[iconKey] || icons.box}</svg>`;
}

function updateAssistStrip() {
  const strip = document.getElementById('assist-strip');
  if (!strip) return;
  strip.hidden = !STATE.easyMode;
  clearSuggestedButtons();

  const sc = STATE.activeScenario;
  const idPill = document.getElementById('assist-id');
  const anprPill = document.getElementById('assist-anpr');
  const bootPill = document.getElementById('assist-boot');
  const hintEl = document.getElementById('assist-hint');

  if (!STATE.easyMode || !sc || !STATE.vehicleReady) {
    if (idPill) {
      idPill.className = 'assist-pill';
      idPill.textContent = 'ID: …';
    }
    if (anprPill) {
      anprPill.className = 'assist-pill';
      anprPill.textContent = 'ANPR: …';
    }
    if (bootPill) {
      bootPill.className = 'assist-pill';
      bootPill.textContent = 'BOOT: …';
    }
    if (hintEl) hintEl.textContent = 'Vehicle approaching checkpoint…';
    return;
  }

  // 1. ID status
  if (sc.idCard.tampered) {
    idPill.className = 'assist-pill danger';
    idPill.textContent = 'ID: FORGED!';
  } else if (sc.idCard.expired) {
    idPill.className = 'assist-pill warn';
    idPill.textContent = 'ID: EXPIRED';
  } else {
    idPill.className = 'assist-pill ok';
    idPill.textContent = 'ID: VALID';
  }

  // 2. ANPR status
  const badDocs = isBadCivilianDocs(sc.anpr);
  const severePnc = ['BOLO_ALERT', 'CLONED_PLATE', 'STOLEN_MARKER'].includes(sc.anpr.status);
  const noAuthNote = isNoAuthScenario(sc);
  const modExempt = /EXEMPT_MOD/i.test(`${sc.anpr.tax} ${sc.anpr.mot}`);

  if (severePnc) {
    anprPill.className = 'assist-pill danger';
    anprPill.textContent = `ANPR: ${sc.anpr.status.replace(/_/g, ' ')}`;
  } else if (badDocs || noAuthNote) {
    anprPill.className = 'assist-pill warn';
    anprPill.textContent = badDocs ? 'ANPR: NO MOT/TAX' : 'ANPR: NO ACCESS';
  } else {
    anprPill.className = 'assist-pill ok';
    anprPill.textContent = modExempt ? 'ANPR: MOD EXEMPT ✓' : 'ANPR: CLEAN ✓';
  }

  // 3. Boot status
  const checkedCount = STATE.inspectedBootIds.size;
  const totalBoot = sc.bootItems.length;
  const foundContraband = sc.bootItems.some(
    (item) => item.category === 'contraband' && STATE.inspectedBootIds.has(item.id)
  );
  const foundUnauthorised = sc.bootItems.some(
    (item) => item.category === 'unauthorised' && STATE.inspectedBootIds.has(item.id)
  );
  if (foundContraband) {
    bootPill.className = 'assist-pill danger';
    bootPill.textContent = 'BOOT: CONTRABAND!';
  } else if (foundUnauthorised) {
    bootPill.className = 'assist-pill warn';
    bootPill.textContent = 'BOOT: NO PASS GEAR';
  } else if (checkedCount >= totalBoot) {
    bootPill.className = 'assist-pill ok';
    bootPill.textContent = 'BOOT: CLEAR ✓';
  } else {
    bootPill.className = 'assist-pill warn';
    bootPill.textContent = `BOOT: ${checkedCount}/${totalBoot} TAP`;
  }

  // Plain-English coach hint (explains priority rule clearly)
  if (severePnc || sc.idCard.tampered || foundContraband) {
    if (badDocs || sc.idCard.expired) {
      hintEl.textContent =
        'Expired docs AND serious threat/crime! Crime beats paperwork → tap DETAIN (red).';
    } else {
      hintEl.textContent = 'Serious threat or contraband found! Tap DETAIN (red) to lock the gate.';
    }
    document.getElementById('btn-detain')?.classList.add('suggested');
  } else if (checkedCount < totalBoot) {
    hintEl.textContent = 'Tap BOOT above (or QUICK SCAN) to inspect cargo before deciding.';
  } else if (sc.idCard.expired || badDocs || noAuthNote || foundUnauthorised) {
    hintEl.textContent = 'Paperwork / access issue only (no crime) — tap DENY (amber) to turn around.';
    document.getElementById('btn-deny')?.classList.add('suggested');
  } else if (modExempt) {
    hintEl.textContent = 'MOD plates are MOT-exempt ✓. All checks clear — tap ADMIT (green)!';
    document.getElementById('btn-admit')?.classList.add('suggested');
  } else {
    hintEl.textContent = 'ID, ANPR & Boot are all clear — tap ADMIT (green) to raise the barrier!';
    document.getElementById('btn-admit')?.classList.add('suggested');
  }
}

function updateAccessStrip(sc) {
  const badge = document.getElementById('id-access-badge');
  if (!badge) return;
  if (!sc) {
    badge.hidden = true;
    return;
  }
  const text = sc.accessStatus || 'CHECK GATE MANIFEST';
  badge.hidden = false;
  if (/NONE|COUNTER-TERRORISM|WATCHLIST/i.test(text)) {
    badge.className = 'access-strip font-mono danger';
    badge.textContent = `${DUTY_DATE_LABEL} • ${text}`;
  } else if (/UNLISTED|UNVERIFIED|NO AUTHORISATION|CHECK/i.test(text)) {
    badge.className = 'access-strip font-mono warn';
    badge.textContent = `${DUTY_DATE_LABEL} • ${text}`;
  } else {
    badge.className = 'access-strip font-mono ok';
    badge.textContent = `${DUTY_DATE_LABEL} • ${text} ✓`;
  }
}

function checkAndAwardLieBonus(sc) {
  if (!sc || STATE.lieBonusAwarded) return;
  const foundContraband = sc.bootItems.some(
    (item) => item.category === 'contraband' && STATE.inspectedBootIds.has(item.id)
  );
  const caughtPurposeLie = Boolean(STATE.askedPurpose && sc.dialogue?.liesPurpose && STATE.anprDone);
  const caughtCargoLie = Boolean(STATE.askedCargo && sc.dialogue?.liesCargo && foundContraband);

  if (caughtPurposeLie || caughtCargoLie) {
    STATE.lieBonusAwarded = true;
    STATE.score += 25;
    awardCareerXP(25);
    const lieBadge = document.getElementById('driver-lie-badge');
    if (lieBadge) {
      lieBadge.hidden = false;
      lieBadge.textContent = caughtCargoLie
        ? '⚠ LIE CAUGHT (BOOT CONTRABAND)! +25 PTS'
        : '⚠ LIE CAUGHT (STORY vs RECORDS)! +25 PTS';
    }
    soundMgr.playEvidenceFound();
    triggerHaptic([30, 20, 45]);
    updateHUD();
  }
}

function renderActiveCredential() {
  const mount = document.getElementById('id-card-mount');
  const sc = STATE.activeScenario;
  if (!mount || !sc) return;

  document.getElementById('id-driver-name').textContent = sc.driver.name;
  document.getElementById('id-driver-role').textContent = `${sc.driver.role} • ${sc.driver.serviceBranch}`;
  updateAccessStrip(sc);

  const opts = {
    uvActive: STATE.uvLampOn,
    focusBoost: isFocusBoostActive(),
    flipped: STATE.cardFlipped
  };

  let cardEl;
  if (sc.idCard.type === 'MOD90') {
    cardEl = renderMOD90(sc, opts);
  } else if (sc.idCard.type === 'UK_LICENCE') {
    cardEl = renderDrivingLicence(sc, opts);
  } else {
    cardEl = renderVisitorPass(sc, opts);
  }

  mount.innerHTML = '';
  mount.appendChild(cardEl);
  attachCardTilt(cardEl);
}

function runANPRScan(sc) {
  const badge = document.getElementById('anpr-scan-badge');
  const scanline = document.getElementById('anpr-scanline');
  const plateEl = document.getElementById('anpr-plate-text');
  const boloBanner = document.getElementById('anpr-bolo-banner');
  const anprTab = document.getElementById('tab-anpr');

  STATE.anprDone = false;
  badge.textContent = 'SCANNING...';
  badge.className = 'scan-badge';
  scanline.classList.add('scanning');
  plateEl.textContent = 'READING...';
  boloBanner.hidden = true;
  anprTab.classList.remove('has-alert');

  setTimeout(() => {
    if (STATE.activeScenario?.id !== sc.id) return;
    STATE.anprDone = true;
    scanline.classList.remove('scanning');
    plateEl.textContent = sc.vehicle.registration;

    const isAlert = sc.anpr.status !== 'CLEAN';
    const severePnc = ['BOLO_ALERT', 'CLONED_PLATE', 'STOLEN_MARKER'].includes(sc.anpr.status);
    badge.textContent = sc.anpr.status.replace(/_/g, ' ');
    badge.className = `scan-badge ${isAlert ? 'flagged' : 'clean'}`;

    const accessEl = document.getElementById('pnc-access');
    if (accessEl) {
      const accessStr = sc.accessStatus || 'CHECK MANIFEST';
      accessEl.textContent = accessStr;
      accessEl.className = `pnc-val ${
        severePnc || /WATCHLIST|COUNTER-TERRORISM/i.test(accessStr)
          ? 'danger'
          : /NO AUTHORISATION|UNLISTED|UNVERIFIED|CHECK/i.test(accessStr)
            ? 'warn'
            : 'ok'
      }`;
    }

    document.getElementById('pnc-keeper').textContent = sc.vehicle.keeper;
    document.getElementById('pnc-vehicle').textContent = `${sc.vehicle.make} ${sc.vehicle.model}`;
    document.getElementById('pnc-colour').textContent = sc.vehicle.colour;

    const taxMotEl = document.getElementById('pnc-tax-mot');
    taxMotEl.textContent = `TAX: ${formatTaxMotText(sc.anpr.tax)}  •  MOT: ${formatTaxMotText(sc.anpr.mot)}`;
    const badDocs = isBadCivilianDocs(sc.anpr);
    taxMotEl.className = `pnc-val ${badDocs ? 'danger' : 'ok'}`;

    const markersEl = document.getElementById('pnc-markers');
    markersEl.textContent = `${formatPNCFlag(sc.anpr.pncFlag)} — ${sc.anpr.notes}`;
    markersEl.className = `pnc-val ${severePnc ? 'danger' : isAlert || isNoAuthScenario(sc) ? 'warn' : 'ok'}`;

    if (severePnc) {
      boloBanner.hidden = false;
      document.getElementById('anpr-bolo-text').textContent = `${formatPNCFlag(sc.anpr.pncFlag)}: ${sc.anpr.notes}`;
      anprTab.classList.add('has-alert');
    } else if (badDocs || isNoAuthScenario(sc)) {
      anprTab.classList.add('has-alert');
    }

    soundMgr.playANPRBeep(isAlert);
    updateAssistStrip();
    checkAndAwardLieBonus(sc);
  }, 550);
}

/* --- Touch-Drag Tactical Torchlight Boot Inspection (Auto-Reveal + Quick Scan) --- */
const bootTorchState = {
  x: 0.5,
  y: 0.5,
  active: false,
  itemRefs: [],
  dustMotes: Array.from({ length: 24 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.08,
    vy: (Math.random() - 0.5) * 0.08,
    r: 0.8 + Math.random() * 1.4
  }))
};

function revealBootItem(item, btn, sc, quiet = false) {
  const alreadyChecked = STATE.inspectedBootIds.has(item.id);
  const readout = document.getElementById('boot-item-readout');
  const counter = document.getElementById('boot-scan-count');
  const bootTab = document.getElementById('tab-boot');

  STATE.inspectedBootIds.add(item.id);
  btn.classList.add('inspected');
  const badge = btn.querySelector('.boot-item-badge');

  if (item.category === 'contraband') {
    badge.textContent = 'CONTRABAND!';
    readout.className = 'boot-item-readout font-mono contraband';
    bootTab.classList.add('has-alert');
    if (!alreadyChecked) {
      soundMgr.playEvidenceFound();
      triggerHaptic([35, 25, 35]);
      if (!quiet) {
        const banter =
          ROBERTSON_BANTER.contrabandFound[
            Math.floor(Math.random() * ROBERTSON_BANTER.contrabandFound.length)
          ];
        postRadioMessage('CPL ROBERTSON', banter, true);
      }
    }
    checkAndAwardLieBonus(sc);
  } else if (item.category === 'unauthorised') {
    badge.textContent = 'NO PASS (DENY)';
    if (!readout.classList.contains('contraband')) {
      readout.className = 'boot-item-readout font-mono';
    }
    bootTab.classList.add('has-alert');
    if (!alreadyChecked && !quiet) soundMgr.playANPRBeep(true);
  } else if (item.category === 'redHerring') {
    badge.textContent = 'OK (HARMLESS)';
    if (!readout.classList.contains('contraband')) {
      readout.className = 'boot-item-readout font-mono';
    }
    if (!alreadyChecked && !quiet) soundMgr.playUHFClick();
  } else {
    badge.textContent = 'OK (CLEAR)';
    if (!readout.classList.contains('contraband')) {
      readout.className = 'boot-item-readout font-mono';
    }
    if (!alreadyChecked && !quiet) soundMgr.playUHFClick();
  }

  readout.textContent = `[${item.label}] ${item.detail}`;
  counter.textContent = `${STATE.inspectedBootIds.size}/${sc.bootItems.length}`;
  updateAssistStrip();
}

function populateBootSearch(sc) {
  const cargoLayer = document.getElementById('boot-cargo-layer');
  const readout = document.getElementById('boot-item-readout');
  const counter = document.getElementById('boot-scan-count');
  const bootTab = document.getElementById('tab-boot');

  STATE.inspectedBootIds.clear();
  bootTorchState.itemRefs = [];
  bootTab.classList.remove('has-alert');
  cargoLayer.innerHTML = '';
  readout.className = 'boot-item-readout font-mono';
  readout.textContent = 'Sweep your finger over the boot or tap QUICK SCAN to check everything.';
  counter.textContent = `0/${sc.bootItems.length}`;

  sc.bootItems.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `boot-item-node cat-${item.category}`;
    btn.style.left = `${item.x}%`;
    btn.style.top = `${item.y}%`;
    btn.style.width = `${item.w}%`;
    btn.style.height = `${item.h}%`;
    btn.dataset.itemId = item.id;
    btn.innerHTML = `
      ${getBootIconSVG(item.icon)}
      <span class="boot-item-title">${item.label}</span>
      <span class="boot-item-badge">SWEEP / TAP</span>
    `;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      revealBootItem(item, btn, sc, false);
    });

    cargoLayer.appendChild(btn);
    bootTorchState.itemRefs.push({ item, btn, sc });
  });
}

function setupBootTorchCanvas() {
  const stage = document.getElementById('boot-torch-stage');
  const canvas = document.getElementById('boot-torch-canvas');
  const ctx = canvas.getContext('2d');

  // One-tap Quick Scan (RAVC Dog Unit sweep)
  const quickBtn = document.getElementById('btn-quick-boot');
  quickBtn?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playDogBark();
    const refs = [...bootTorchState.itemRefs];
    refs.forEach(({ item, btn, sc }, idx) => {
      setTimeout(() => {
        if (STATE.activeScenario?.id !== sc.id) return;
        bootTorchState.x = (item.x + item.w * 0.5) / 100;
        bootTorchState.y = (item.y + item.h * 0.5) / 100;
        revealBootItem(item, btn, sc, idx < refs.length - 1);
      }, idx * 140);
    });
  });

  const checkAutoReveal = () => {
    if (!STATE.vehicleReady) return;
    const tx = bootTorchState.x * 100;
    const ty = bootTorchState.y * 100;
    for (const { item, btn, sc } of bootTorchState.itemRefs) {
      if (STATE.inspectedBootIds.has(item.id)) continue;
      const cx = item.x + item.w * 0.5;
      const cy = item.y + item.h * 0.5;
      if (Math.hypot(tx - cx, ty - cy) < 22) {
        revealBootItem(item, btn, sc, false);
      }
    }
  };

  const updatePointer = (clientX, clientY) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    bootTorchState.x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    bootTorchState.y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    bootTorchState.active = true;
    checkAutoReveal();
  };

  stage.addEventListener('pointerdown', (e) => updatePointer(e.clientX, e.clientY));
  stage.addEventListener('pointermove', (e) => updatePointer(e.clientX, e.clientY));
  stage.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );

  // Render flashlight mask onto canvas inside main animation loop
  return function renderBootTorch(delta) {
    if (STATE.activeTab !== 'boot') return;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w < 10 || h < 10) return;

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    if (
      STATE.activeScenario &&
      STATE.inspectedBootIds.size >= STATE.activeScenario.bootItems.length
    ) {
      return;
    }

    // Shroud is slightly lighter when Easy Mode is on so you never lose track of the boot layout
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = STATE.easyMode ? 'rgba(2, 4, 8, 0.82)' : 'rgba(2, 4, 8, 0.96)';
    ctx.fillRect(0, 0, w, h);

    const cx = bootTorchState.x * w;
    const cy = bootTorchState.y * h;
    const radius = STATE.easyMode
      ? Math.max(92, Math.min(w, h) * 0.62)
      : Math.max(66, Math.min(w, h) * 0.44);

    // Punch circular tactical flashlight cutout
    ctx.globalCompositeOperation = 'destination-out';
    const beam = ctx.createRadialGradient(cx, cy, radius * 0.16, cx, cy, radius);
    beam.addColorStop(0, 'rgba(0,0,0,1)');
    beam.addColorStop(0.62, 'rgba(0,0,0,0.94)');
    beam.addColorStop(0.86, 'rgba(0,0,0,0.38)');
    beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle tactical LED lens ring aberration + floating dust motes inside beam
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 248, 220, 0.55)';
    for (const m of bootTorchState.dustMotes) {
      m.x = (m.x + m.vx * delta + 1) % 1;
      m.y = (m.y + m.vy * delta + 1) % 1;
      const mx = m.x * w;
      const my = m.y * h;
      if (Math.hypot(mx - cx, my - cy) < radius * 0.78) {
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
}

/* --- Whistling Kettle "Brew Up" Mechanic --- */
function setupKettleMechanic() {
  const btn = document.getElementById('btn-kettle');
  const statusEl = document.getElementById('kettle-status-text');
  const fillEl = document.getElementById('kettle-gauge-fill');
  const focusBadge = document.getElementById('hud-focus-badge');

  btn.addEventListener('click', () => {
    soundMgr.unlockAudio();

    if (STATE.kettle.state === 'IDLE') {
      STATE.kettle.state = 'BOILING';
      STATE.kettle.progress = 0;
      STATE.kettle.startedAt = performance.now();
      btn.textContent = 'POUR BREW';
      statusEl.textContent = 'Tap POUR BREW once the bar enters the green zone!';
      soundMgr.playKettleWhistle();
    } else if (STATE.kettle.state === 'BOILING') {
      soundMgr.stopKettleWhistle();
      const pct = STATE.kettle.progress * 100;
      STATE.kettle.state = 'IDLE';
      STATE.kettle.progress = 0;
      fillEl.style.width = '0%';
      btn.textContent = 'BOIL KETTLE';
      btn.classList.remove('ready');

      if (pct >= 55 && pct <= 98) {
        STATE.score += 25;
        STATE.focusBoostUntil = performance.now() + 45000;
        focusBadge.hidden = false;
        statusEl.textContent = 'LOVELY BREW! +25 PTS • Focus Boost active (45s).';
        soundMgr.playSuccessChime();
        postRadioMessage('CPL ROBERTSON', ROBERTSON_BANTER.brewUpChecks[2]);
        updateHUD();
        renderActiveCredential();
      } else {
        statusEl.textContent = 'Wait a second for the green zone — try again!';
        soundMgr.playBuzzerWarning();
      }
    }
  });
}

function updateKettle(delta) {
  const focusBadge = document.getElementById('hud-focus-badge');
  if (focusBadge && !focusBadge.hidden && performance.now() >= STATE.focusBoostUntil) {
    focusBadge.hidden = true;
    renderActiveCredential();
  }

  if (STATE.kettle.state !== 'BOILING') return;

  STATE.kettle.progress += delta / 4.0; // Matches 4.0s 800Hz -> 2.4kHz whistle glide
  const pct = Math.min(100, STATE.kettle.progress * 100);
  const fillEl = document.getElementById('kettle-gauge-fill');
  const btn = document.getElementById('btn-kettle');
  fillEl.style.width = `${pct}%`;

  if (pct >= 55 && pct <= 98) {
    btn.classList.add('ready');
  } else {
    btn.classList.remove('ready');
  }

  if (STATE.kettle.progress >= 1.0) {
    soundMgr.stopKettleWhistle();
    STATE.kettle.state = 'IDLE';
    STATE.kettle.progress = 0;
    fillEl.style.width = '0%';
    btn.textContent = 'BOIL KETTLE';
    btn.classList.remove('ready');
    document.getElementById('kettle-status-text').textContent = 'Kettle clicked off — tap BOIL KETTLE to try again.';
  }
}

/* ==========================================================================
 * 9. SCENARIO QUEUE & ADJUDICATION (ADMIT / DENY / DETAIN)
 * ========================================================================== */

function setActionButtonsEnabled(enabled) {
  document.getElementById('btn-admit').disabled = !enabled;
  document.getElementById('btn-deny').disabled = !enabled;
  document.getElementById('btn-detain').disabled = !enabled;
}

function updateCareerUI() {
  const rank = getRankForXP(STATE.career.xp);
  const rankHud = document.getElementById('hud-rank');
  if (rankHud) rankHud.textContent = rank.code;

  const html = `RANK: <strong>${rank.code}</strong> (${STATE.career.xp} XP) • BEST: <strong>${STATE.career.bestScore}</strong> PTS`;
  const bar1 = document.getElementById('career-summary-bar');
  const bar2 = document.getElementById('endgame-career-bar');
  if (bar1) bar1.innerHTML = html;
  if (bar2) bar2.innerHTML = html;
}

let promoToastTimer = null;
function awardCareerXP(amount) {
  if (amount <= 0) return;
  const oldRank = getRankForXP(STATE.career.xp);
  STATE.career.xp += amount;
  if (STATE.score > STATE.career.bestScore) {
    STATE.career.bestScore = STATE.score;
  }
  saveCareer(STATE.career);
  updateCareerUI();

  const newRank = getRankForXP(STATE.career.xp);
  if (newRank.minXP > oldRank.minXP) {
    soundMgr.playPromotionFanfare();
    triggerHaptic([40, 30, 80]);
    const toast = document.getElementById('promo-toast');
    const txt = document.getElementById('promo-toast-text');
    if (toast && txt) {
      txt.textContent = `${newRank.code} — ${newRank.title}!`;
      toast.hidden = false;
      clearTimeout(promoToastTimer);
      promoToastTimer = setTimeout(() => {
        toast.hidden = true;
      }, 3600);
    }
  }
}

function setRearLightMode(mode) {
  const rl = STATE.activeVehicleGroup?.userData?.rearLights;
  if (!rl) return;
  if (mode === 'BRAKE') {
    rl.tailMat.emissiveIntensity = 5.0;
    rl.revMat.emissiveIntensity = 0.0;
    rl.brakeLight.intensity = 1.4;
  } else if (mode === 'REVERSE') {
    rl.tailMat.emissiveIntensity = 2.4;
    rl.revMat.emissiveIntensity = 4.2;
    rl.brakeLight.intensity = 0.4;
  } else {
    rl.tailMat.emissiveIntensity = 1.8;
    rl.revMat.emissiveIntensity = 0.0;
    rl.brakeLight.intensity = 0.0;
  }
}

function resetInterrogationAndFlip() {
  STATE.cardFlipped = false;
  STATE.askedPurpose = false;
  STATE.askedCargo = false;
  STATE.lieBonusAwarded = false;
  const drawer = document.getElementById('driver-comms-drawer');
  if (drawer) drawer.hidden = true;
  document.getElementById('btn-ask-driver')?.setAttribute('aria-pressed', 'false');
  document.getElementById('btn-flip-card')?.setAttribute('aria-pressed', 'false');
  document.getElementById('btn-q-purpose')?.classList.remove('asked');
  document.getElementById('btn-q-cargo')?.classList.remove('asked');
  const lieBadge = document.getElementById('driver-lie-badge');
  if (lieBadge) lieBadge.hidden = true;
  const quote = document.getElementById('driver-quote-text');
  if (quote) quote.textContent = 'Tap a question above to interview the driver.';
}

function updateHUD() {
  document.getElementById('hud-score').textContent = String(STATE.score).padStart(4, '0');
  document.getElementById('hud-clock').textContent = formatSimClock(STATE.simMinutes);
  const rank = getRankForXP(STATE.career.xp);
  const rankHud = document.getElementById('hud-rank');
  if (rankHud) rankHud.textContent = rank.code;

  document.getElementById('hud-queue').textContent =
    STATE.gameMode === 'ENDLESS'
      ? `ENDLESS #${String(STATE.scenarioIndex + 1).padStart(2, '0')}`
      : `VEH ${String(Math.min(STATE.scenarioIndex + 1, SCENARIOS.length)).padStart(2, '0')}/${SCENARIOS.length}`;

  const streakEl = document.getElementById('hud-streak');
  if (streakEl) {
    if (STATE.streak >= 2) {
      streakEl.hidden = false;
      streakEl.textContent = `×${STATE.streak}`;
    } else {
      streakEl.hidden = true;
    }
  }

  for (let i = 1; i <= 5; i++) {
    const pip = document.getElementById(`strike-${i}`);
    if (pip) {
      pip.hidden = i > STATE.maxStrikes;
      pip.classList.toggle('active', i <= STATE.strikes);
    }
  }
}

function advanceAfterDebrief() {
  if (!STATE.waitingForDebriefDismiss) return;
  STATE.waitingForDebriefDismiss = false;
  clearTimeout(STATE.debriefAdvanceTimer);
  STATE.debriefAdvanceTimer = null;

  const feedbackEl = document.getElementById('verdict-feedback');
  if (feedbackEl) feedbackEl.hidden = true;

  qrfStrobeActive = false;
  targetBlockerY = -0.32;
  targetBarrierAngle = 0;
  setTrafficSignal('RED');
  document.getElementById('detain-banner').hidden = true;

  if (STATE.strikes >= STATE.maxStrikes) {
    showEndgameModal(false);
    return;
  }

  STATE.scenarioIndex += 1;
  dispatchNextScenario();
}

function explainVerdictOutcome(sc, chosenVerdict) {
  const isCorrect = sc.verdict === chosenVerdict;
  const modExempt = /EXEMPT_MOD/i.test(`${sc.anpr.tax} ${sc.anpr.mot}`);
  const hasExpiredDocs = sc.idCard.expired || isBadCivilianDocs(sc.anpr);

  if (isCorrect) {
    return sc.reason;
  }

  if (chosenVerdict === 'DENY' && sc.verdict === 'ADMIT' && modExempt) {
    return `Military vehicles on MOD plates (${sc.vehicle.registration}) are legally Crown-EXEMPT from civilian MOT & tax! Everything else was valid → ADMIT.`;
  }
  if (chosenVerdict === 'DENY' && sc.verdict === 'DETAIN' && hasExpiredDocs) {
    return `Good spot on the expired MOT/pass — normally that's DENY, but Crime/Threat ALWAYS beats paperwork! This vehicle must be DETAINED so the suspect cannot flee.`;
  }
  if (chosenVerdict === 'DENY' && sc.verdict === 'DETAIN') {
    return `Never turn a serious threat/crime away onto public roads! Expected DETAIN: ${sc.reason}`;
  }
  if (chosenVerdict === 'DETAIN' && sc.verdict === 'DENY') {
    return `No arrestable crime here — just paperwork or access refusal. Expected DENY: ${sc.reason}`;
  }
  if (chosenVerdict === 'ADMIT' && sc.verdict === 'DENY') {
    return `Missing clearance or expired/uninsured paperwork means NO entry. Expected DENY: ${sc.reason}`;
  }
  if (chosenVerdict === 'ADMIT' && sc.verdict === 'DETAIN') {
    return `Critical threat missed! Expected DETAIN: ${sc.reason}`;
  }
  return `Expected ${sc.verdict}: ${sc.reason}`;
}

function dispatchNextScenario() {
  if (STATE.gameMode === 'CAMPAIGN' && STATE.scenarioIndex >= SCENARIOS.length) {
    showEndgameModal(true);
    return;
  }

  clearTimeout(STATE.debriefAdvanceTimer);
  STATE.debriefAdvanceTimer = null;
  STATE.waitingForDebriefDismiss = false;
  clearTimeout(STATE.runnerTimerId);
  STATE.runnerActive = false;
  document.getElementById('runner-overlay').hidden = true;
  document.getElementById('verdict-feedback').hidden = true;
  resetInterrogationAndFlip();

  const sc =
    STATE.gameMode === 'ENDLESS'
      ? generateProceduralScenario(STATE.scenarioIndex + 1)
      : SCENARIOS[STATE.scenarioIndex];
  STATE.activeScenario = sc;
  STATE.isProcessingDecision = false;
  STATE.vehicleReady = false;
  STATE.vehiclePhase = 'APPROACHING';
  STATE.anprDone = false;
  STATE.simMinutes += 22;

  applyShiftProfile(sc.shiftKey);
  updateHUD();
  updateAssistStrip();
  setTrafficSignal('RED');
  targetBarrierAngle = 0;
  targetBlockerY = -0.32;
  qrfStrobeActive = false;
  document.getElementById('detain-banner').hidden = true;
  setActionButtonsEnabled(false);

  updateAccessStrip(null);
  document.getElementById('id-card-mount').innerHTML =
    '<div class="empty-state font-mono">VEHICLE APPROACHING BARRIER...</div>';
  document.getElementById('id-driver-name').textContent = 'Incoming Vehicle...';
  document.getElementById('id-driver-role').textContent = `${sc.vehicle.make} ${sc.vehicle.model}`;

  spawnScenarioVehicle(sc);
  setRearLightMode('NORMAL');
  soundMgr.playEngineApproach();

  vehicleTween.active = true;
  vehicleTween.progress = 0;
  vehicleTween.startZ = -34.0;
  vehicleTween.targetZ = -3.8;
  vehicleTween.duration = 2.6;
  vehicleTween.mode = 'APPROACH';
}

function onVehicleHaltedAtBarrier() {
  const sc = STATE.activeScenario;
  STATE.vehiclePhase = 'STOPPED';
  STATE.vehicleReady = true;
  setRearLightMode('BRAKE');
  soundMgr.setEngineIdle();
  soundMgr.playAirBrakeHiss();

  // Occasional kennel dog bark for canine/veterinary scenarios
  if (/dog|mwd|canine|kennel/i.test(`${sc.driver.role} ${sc.anpr.notes}`)) {
    setTimeout(() => soundMgr.playDogBark(), 650);
  }

  renderActiveCredential();
  runANPRScan(sc);
  populateBootSearch(sc);
  updateAssistStrip();
  postRadioMessage('CPL ROBERTSON', sc.radioPrompt, sc.anpr.status !== 'CLEAN');
  setActionButtonsEnabled(true);
}

function showVerdictFeedback(outcomeType, title, ptsText, explanation, eduFact) {
  const el = document.getElementById('verdict-feedback');
  const titleEl = document.getElementById('verdict-title');
  const ptsEl = document.getElementById('verdict-pts');
  const bodyEl = document.getElementById('verdict-body');
  const factEl = document.getElementById('verdict-fact');

  el.hidden = false;
  el.className = `verdict-feedback font-mono ${outcomeType}`;
  titleEl.textContent = title;
  ptsEl.textContent = ptsText;
  bodyEl.textContent = explanation;
  factEl.innerHTML = eduFact
    ? `<strong>MPGS DRILL FACT:</strong> ${eduFact}`
    : `<strong>MPGS RULE:</strong> Crime beats paperwork — DETAIN beats DENY.`;

  const nextBtn = document.getElementById('btn-next-vehicle');
  if (nextBtn) {
    nextBtn.textContent =
      STATE.strikes >= STATE.maxStrikes
        ? 'VIEW SHIFT REPORT →'
        : STATE.gameMode === 'CAMPAIGN' && STATE.scenarioIndex + 1 >= SCENARIOS.length
          ? 'FINISH SHIFT →'
          : 'NEXT VEHICLE →';
  }

  STATE.waitingForDebriefDismiss = true;
  clearTimeout(STATE.debriefAdvanceTimer);
  STATE.debriefAdvanceTimer = setTimeout(() => {
    advanceAfterDebrief();
  }, 5600);
}

let pendingRunnerContext = null;

function finishRunnerIntercept(playerCaught) {
  if (!STATE.runnerActive) return;
  STATE.runnerActive = false;
  clearTimeout(STATE.runnerTimerId);
  STATE.runnerTimerId = null;

  document.getElementById('runner-overlay').hidden = true;
  STATE.vehiclePhase = 'DETAINING';
  targetBlockerY = 0.28;
  qrfStrobeActive = true;
  document.getElementById('detain-banner').hidden = false;
  soundMgr.stopEngine();

  const ctx = pendingRunnerContext;
  pendingRunnerContext = null;
  if (!ctx) return;

  let ptsText = ctx.ptsText;
  if (playerCaught) {
    STATE.score += 75;
    awardCareerXP(75);
    ptsText = `${ctx.ptsText} +75 SLAM!`;
    soundMgr.playBlockerSlam();
    triggerHaptic([50, 25, 100]);
    postRadioMessage('CPL ROBERTSON', 'TEXTBOOK REFLEXES! Crash blocker slammed straight under his bumper!', true);
  } else {
    soundMgr.playDetainAlarm();
    postRadioMessage('CPL ROBERTSON', 'Guardroom override — crash blocker deployed! QRF moving in!', true);
  }

  showVerdictFeedback(ctx.outcomeType, ctx.titleText, ptsText, ctx.explanation, ctx.eduFact);
  updateHUD();
}

function startRunnerIntercept(ctx) {
  pendingRunnerContext = ctx;
  STATE.runnerActive = true;
  STATE.vehiclePhase = 'RUNNER';
  STATE.runnerDeadline = performance.now() + STATE.runnerDurationMs;

  document.getElementById('runner-overlay').hidden = false;
  document.getElementById('runner-timer-fill').style.width = '100%';
  setRearLightMode('NORMAL');
  soundMgr.playEngineRevBurst();
  soundMgr.playDetainAlarm();
  triggerHaptic([35, 25, 60]);
  postRadioMessage('CPL ROBERTSON', 'WATCH OUT — HE IS TRYING TO BOLT! SLAM THE BLOCKER!', true);

  STATE.runnerTimerId = setTimeout(() => {
    finishRunnerIntercept(false);
  }, STATE.runnerDurationMs);
}

function handleVerdict(verdict) {
  if (!STATE.vehicleReady || STATE.isProcessingDecision) return;
  soundMgr.unlockAudio();
  soundMgr.playSwitchClunk();
  triggerHaptic(verdict === 'DETAIN' ? [30, 15, 30] : 18);

  STATE.isProcessingDecision = true;
  clearSuggestedButtons();
  setActionButtonsEnabled(false);

  const sc = STATE.activeScenario;
  const isCorrect = sc.verdict === verdict;
  const hasExpiredDocs = sc.idCard.expired || isBadCivilianDocs(sc.anpr);
  const isNearMiss = !isCorrect && STATE.easyMode && verdict === 'DENY' && sc.verdict === 'DETAIN' && hasExpiredDocs;

  let outcomeType = 'correct';
  let titleText = `✓ ${verdict} CORRECT`;
  let ptsText = '+100 PTS';

  if (isCorrect) {
    STATE.streak += 1;
    const bonus = STATE.streak >= 2 ? Math.min(STATE.streak - 1, 3) * 25 : 0;
    const earned = 100 + bonus;
    STATE.score += earned;
    awardCareerXP(earned);
    ptsText = bonus > 0 ? `+${earned} (×${STATE.streak})` : '+100 PTS';
    soundMgr.playSuccessChime();
  } else if (isNearMiss) {
    outcomeType = 'warn';
    titleText = '⚠ NEAR MISS — COACHING TIP';
    ptsText = '+25 PTS • 0 STRIKE';
    STATE.score += 25;
    awardCareerXP(25);
    STATE.streak = 0;
    soundMgr.playANPRBeep(true);
  } else {
    outcomeType = 'wrong';
    STATE.strikes += 1;
    STATE.streak = 0;
    STATE.score = Math.max(0, STATE.score - 50);
    titleText = `✕ WRONG — STRIKE ${STATE.strikes}/${STATE.maxStrikes}`;
    ptsText = '−50 PTS';
    soundMgr.playBuzzerWarning();
  }

  const explanation = explainVerdictOutcome(sc, verdict);

  // Trigger dramatic Gate Runner Reflex Intercept on fleeing DETAIN threats!
  if (verdict === 'DETAIN' && sc.isRunner && sc.verdict === 'DETAIN' && STATE.strikes < STATE.maxStrikes) {
    updateHUD();
    startRunnerIntercept({
      outcomeType,
      titleText,
      ptsText,
      explanation,
      eduFact: sc.eduFact
    });
    return;
  }

  const reactionText =
    verdict === 'ADMIT'
      ? sc.reactionAdmit
      : verdict === 'DENY'
        ? sc.reactionDeny
        : sc.reactionDetain;

  postRadioMessage('CPL ROBERTSON', reactionText, !isCorrect || verdict === 'DETAIN');
  showVerdictFeedback(outcomeType, titleText, ptsText, explanation, sc.eduFact);
  updateHUD();

  if (STATE.strikes >= STATE.maxStrikes) {
    soundMgr.stopEngine();
    postRadioMessage('CPL ROBERTSON', ROBERTSON_BANTER.disciplinaryStrikes[2], true);
    return;
  }

  if (verdict === 'ADMIT') {
    STATE.vehiclePhase = 'ADMITTING';
    setTrafficSignal('GREEN');
    setRearLightMode('NORMAL');
    targetBarrierAngle = -Math.PI * 0.46; // Swing upward around right pivot
    soundMgr.playHydraulicBarrier();

    setTimeout(() => {
      if (!STATE.activeVehicleGroup || STATE.vehiclePhase !== 'ADMITTING') return;
      soundMgr.playEngineApproach();
      vehicleTween.active = true;
      vehicleTween.progress = 0;
      vehicleTween.startZ = STATE.activeVehicleGroup.position.z;
      vehicleTween.targetZ = 34.0;
      vehicleTween.duration = 2.6;
      vehicleTween.mode = 'EXIT_ADMIT';
    }, 650);
  } else if (verdict === 'DENY') {
    STATE.vehiclePhase = 'DENYING';
    setRearLightMode('REVERSE');
    soundMgr.playReverseBeep();
    setTimeout(() => {
      if (!STATE.activeVehicleGroup || STATE.vehiclePhase !== 'DENYING') return;
      soundMgr.playEngineApproach();
      vehicleTween.active = true;
      vehicleTween.progress = 0;
      vehicleTween.startZ = STATE.activeVehicleGroup.position.z;
      vehicleTween.targetZ = -34.0;
      vehicleTween.duration = 2.5;
      vehicleTween.mode = 'EXIT_DENY';
    }, 550);
  } else if (verdict === 'DETAIN') {
    STATE.vehiclePhase = 'DETAINING';
    targetBlockerY = 0.24; // Deploy hydraulic crash blocker
    qrfStrobeActive = true;
    document.getElementById('detain-banner').hidden = false;
    soundMgr.playDetainAlarm();
    soundMgr.stopEngine();
  }
}

function showEndgameModal(completedShift) {
  if (STATE.score > STATE.career.bestScore) {
    STATE.career.bestScore = STATE.score;
    saveCareer(STATE.career);
  }
  updateCareerUI();

  const modal = document.getElementById('endgame-modal');
  const assessment =
    STATE.score >= 1600
      ? 'MPGS Guard Commander Commendation'
      : STATE.score >= 1100
        ? 'Competent Senior Sentry'
        : 'Passable Cadet — Keep Drilling!';
  document.getElementById('endgame-title').textContent = completedShift
    ? 'SHIFT COMPLETE — DATR MELTON MOWBRAY'
    : 'RELIEVED OF POST — PROVOST MARSHAL REVIEW';
  document.getElementById('endgame-subtitle').textContent = completedShift
    ? `Assessment: ${assessment}. Cpl Robertson has signed your guard logbook.`
    : `${STATE.maxStrikes} disciplinary strikes logged. Report to the Guard Commander for retraining.`;
  document.getElementById('endgame-score').textContent = String(STATE.score);
  document.getElementById('endgame-cleared').textContent =
    STATE.gameMode === 'ENDLESS'
      ? `${STATE.scenarioIndex}`
      : `${Math.min(STATE.scenarioIndex, SCENARIOS.length)}/${SCENARIOS.length}`;
  document.getElementById('endgame-strikes').textContent = `${STATE.strikes}/${STATE.maxStrikes}`;
  modal.hidden = false;
}

/* ==========================================================================
 * 10. UI CONTROLS, ORBIT DRAG & DIAGNOSTICS PANEL
 * ========================================================================== */

function setupControls() {
  // Tab Switcher
  const tabs = document.querySelectorAll('.deck-tab');
  const panes = document.querySelectorAll('.deck-pane');
  const switchToTab = (target) => {
    STATE.activeTab = target;
    tabs.forEach((t) => {
      const active = t.dataset.tab === target;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    panes.forEach((pane) => {
      const isTarget = pane.id === `pane-${target}`;
      pane.hidden = !isTarget;
      pane.classList.toggle('active', isTarget);
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      soundMgr.unlockAudio();
      soundMgr.playUHFClick();
      switchToTab(tab.dataset.tab);
    });
  });

  // Tapping any Easy Assist checklist pill jumps straight to that tab
  document.querySelectorAll('[data-jump-tab]').forEach((pill) => {
    pill.addEventListener('click', () => {
      soundMgr.unlockAudio();
      soundMgr.playUHFClick();
      switchToTab(pill.dataset.jumpTab);
    });
  });

  // Easy Cadet Assist / Hard Mode Toggle
  const easyBtn = document.getElementById('btn-easy-toggle');
  easyBtn?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playUHFClick();
    STATE.easyMode = !STATE.easyMode;
    STATE.maxStrikes = STATE.easyMode ? 5 : 3;
    easyBtn.classList.toggle('easy-on', STATE.easyMode);
    easyBtn.setAttribute('aria-pressed', String(STATE.easyMode));
    easyBtn.textContent = STATE.easyMode ? 'EASY' : 'HARD';
    updateHUD();
    updateAssistStrip();
    renderActiveCredential();
  });

  // Camera Presets
  const camButtons = document.querySelectorAll('.cam-tab');
  camButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      soundMgr.unlockAudio();
      soundMgr.playUHFClick();
      const presetKey = btn.dataset.cam;
      if (!CAMERA_PRESETS[presetKey]) return;
      STATE.activeCamera = presetKey;
      ORBIT.targetAzimuth = 0;
      ORBIT.targetElevation = 0;

      camButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      viewportStage.classList.toggle('cctv-mode', presetKey === 'CCTV');
    });
  });

  // Mobile Touch / Pointer Orbit on 3D Canvas (clamped azimuth ±30 deg, elevation 5-40 deg)
  const maxAz = THREE.MathUtils.degToRad(30);
  canvasContainer.addEventListener('pointerdown', (e) => {
    soundMgr.unlockAudio();
    ORBIT.dragging = true;
    ORBIT.lastX = e.clientX;
    ORBIT.lastY = e.clientY;
    canvasContainer.setPointerCapture?.(e.pointerId);
  });

  canvasContainer.addEventListener('pointermove', (e) => {
    if (!ORBIT.dragging) return;
    const dx = e.clientX - ORBIT.lastX;
    const dy = e.clientY - ORBIT.lastY;
    ORBIT.lastX = e.clientX;
    ORBIT.lastY = e.clientY;

    ORBIT.targetAzimuth = THREE.MathUtils.clamp(ORBIT.targetAzimuth - dx * 0.0045, -maxAz, maxAz);
    ORBIT.targetElevation = THREE.MathUtils.clamp(
      ORBIT.targetElevation + dy * 0.0035,
      THREE.MathUtils.degToRad(-12),
      THREE.MathUtils.degToRad(22)
    );
  });

  const endDrag = () => {
    ORBIT.dragging = false;
  };
  canvasContainer.addEventListener('pointerup', endDrag);
  canvasContainer.addEventListener('pointercancel', endDrag);

  // UV Lamp Switch (works on all 3 UK credential types)
  const uvBtn = document.getElementById('btn-uv-toggle');
  uvBtn.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playSwitchClunk();
    triggerHaptic(12);
    STATE.uvLampOn = !STATE.uvLampOn;
    uvBtn.setAttribute('aria-pressed', String(STATE.uvLampOn));
    uvBtn.textContent = STATE.uvLampOn ? 'UV: ON' : 'UV: OFF';
    renderActiveCredential();
  });

  // 3D ID Card Flip Toggle (Front <-> Reverse face)
  const flipBtn = document.getElementById('btn-flip-card');
  flipBtn?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playSwitchClunk();
    triggerHaptic(15);
    STATE.cardFlipped = !STATE.cardFlipped;
    flipBtn.setAttribute('aria-pressed', String(STATE.cardFlipped));
    const cardEl = document.querySelector('#id-card-mount .uk-id-card');
    if (cardEl) {
      cardEl.classList.toggle('is-flipped', STATE.cardFlipped);
      cardEl.style.transform = '';
    }
  });

  // Driver Window Interrogation Drawer
  const askBtn = document.getElementById('btn-ask-driver');
  const commsDrawer = document.getElementById('driver-comms-drawer');
  const quoteEl = document.getElementById('driver-quote-text');
  const qPurposeBtn = document.getElementById('btn-q-purpose');
  const qCargoBtn = document.getElementById('btn-q-cargo');

  askBtn?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playUHFClick();
    if (!commsDrawer) return;
    const opening = commsDrawer.hidden;
    commsDrawer.hidden = !opening;
    askBtn.setAttribute('aria-pressed', String(opening));
  });
  document.getElementById('btn-close-comms')?.addEventListener('click', () => {
    if (commsDrawer) commsDrawer.hidden = true;
    askBtn?.setAttribute('aria-pressed', 'false');
  });
  qPurposeBtn?.addEventListener('click', () => {
    const sc = STATE.activeScenario;
    if (!sc || !STATE.vehicleReady) return;
    soundMgr.unlockAudio();
    soundMgr.playVoiceMurmur(sc.dialogue?.voicePitch || 1.0);
    STATE.askedPurpose = true;
    qPurposeBtn.classList.add('asked');
    if (quoteEl) quoteEl.textContent = `“${sc.dialogue?.purpose || 'Routine visit, sentry.'}”`;
    checkAndAwardLieBonus(sc);
  });
  qCargoBtn?.addEventListener('click', () => {
    const sc = STATE.activeScenario;
    if (!sc || !STATE.vehicleReady) return;
    soundMgr.unlockAudio();
    soundMgr.playVoiceMurmur(sc.dialogue?.voicePitch || 1.0);
    STATE.askedCargo = true;
    qCargoBtn.classList.add('asked');
    if (quoteEl) quoteEl.textContent = `“${sc.dialogue?.cargo || 'Just standard kit in the back.'}”`;
    checkAndAwardLieBonus(sc);
  });

  // Gate Runner Reflex Slam Crash Blocker Button
  document.getElementById('btn-slam-blocker')?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    finishRunnerIntercept(true);
  });

  // Audio Mute Toggle
  const audioBtn = document.getElementById('btn-audio-toggle');
  audioBtn.addEventListener('click', () => {
    soundMgr.unlockAudio();
    const muted = soundMgr.toggleMute();
    audioBtn.setAttribute('aria-pressed', String(muted));
    document.getElementById('icon-audio-on').hidden = muted;
    document.getElementById('icon-audio-off').hidden = !muted;
  });

  // Action Deck Buttons
  document.getElementById('btn-admit').addEventListener('click', () => handleVerdict('ADMIT'));
  document.getElementById('btn-deny').addEventListener('click', () => handleVerdict('DENY'));
  document.getElementById('btn-detain').addEventListener('click', () => handleVerdict('DETAIN'));

  // Next Vehicle Button on Educational Debrief Card
  document.getElementById('btn-next-vehicle')?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playUHFClick();
    advanceAfterDebrief();
  });

  // Helper to launch Campaign or Endless Shift cleanly
  const startNewShift = (mode) => {
    soundMgr.unlockAudio();
    soundMgr.playSwitchClunk();
    STATE.gameMode = mode;
    STATE.scenarioIndex = 0;
    STATE.score = 0;
    STATE.streak = 0;
    STATE.strikes = 0;
    STATE.simMinutes = 6 * 60;
    document.getElementById('rules-modal').hidden = true;
    document.getElementById('endgame-modal').hidden = true;
    dispatchNextScenario();
  };

  // Welcome / Gate Orders Rules Modal
  const rulesModal = document.getElementById('rules-modal');
  const startRow = document.getElementById('rules-start-row');
  const closeRulesBtn = document.getElementById('btn-close-rules');

  document.getElementById('btn-start-campaign')?.addEventListener('click', () => startNewShift('CAMPAIGN'));
  document.getElementById('btn-start-endless')?.addEventListener('click', () => startNewShift('ENDLESS'));

  document.getElementById('btn-rules')?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playUHFClick();
    updateCareerUI();
    if (startRow) startRow.hidden = true;
    if (closeRulesBtn) closeRulesBtn.hidden = false;
    if (rulesModal) rulesModal.hidden = false;
  });
  closeRulesBtn?.addEventListener('click', () => {
    soundMgr.unlockAudio();
    soundMgr.playUHFClick();
    if (rulesModal) rulesModal.hidden = true;
  });
  rulesModal?.addEventListener('click', (e) => {
    if (e.target === rulesModal && closeRulesBtn && !closeRulesBtn.hidden) {
      soundMgr.unlockAudio();
      rulesModal.hidden = true;
    }
  });

  // Diagnostics Modal
  const diagModal = document.getElementById('diagnostics-modal');
  document.getElementById('btn-diagnostics').addEventListener('click', () => {
    diagModal.hidden = false;
  });
  document.getElementById('btn-close-diag').addEventListener('click', () => {
    diagModal.hidden = true;
  });
  diagModal.addEventListener('click', (e) => {
    if (e.target === diagModal) diagModal.hidden = true;
  });

  // Endgame Restart Buttons
  document.getElementById('btn-restart-shift').addEventListener('click', () => startNewShift('CAMPAIGN'));
  document.getElementById('btn-restart-endless')?.addEventListener('click', () => startNewShift('ENDLESS'));
}

function populateDiagnosticsPanel(diagnostics, errors) {
  const dot = document.getElementById('diag-dot');
  const shortEl = document.getElementById('diag-short');
  const summary = document.getElementById('diag-summary');
  const list = document.getElementById('diag-list');

  const okCount = diagnostics.filter((d) => d.status === 'OK').length;
  const hasErr = errors.length > 0;

  dot.className = `pill-dot ${hasErr ? 'pulse-red' : 'pulse-green'}`;
  shortEl.textContent = hasErr ? `ERR(${errors.length})` : `9 GLB`;
  summary.textContent = hasErr
    ? `Asset load warnings: ${errors.length} error(s), ${okCount} nominal.`
    : `ALL ASSETS NOMINAL — 9 CC0 .glb models + 10 Poly Haven PBR/HDRI loaded cleanly (KTX2/Basis + Meshopt).`;

  list.innerHTML = diagnostics
    .map(
      (d) => `
      <li>
        <span>${d.path}${d.size ? ` (${d.size})` : ''}</span>
        <span class="${d.status === 'OK' ? 'diag-ok' : 'diag-err'}">${d.status}</span>
      </li>`
    )
    .join('');

  // Expose machine-readable verification handle for automated testing
  window.__MPGS_DIAGNOSTICS__ = {
    ok: !hasErr,
    loadedCount: okCount,
    errorCount: errors.length,
    diagnostics,
    errors
  };
}

/* ==========================================================================
 * 11. MAIN ANIMATION LOOP & RESIZE HANDLING
 * ========================================================================== */

const clock = new THREE.Clock();
let renderBootTorchFn = () => {};
let cctvTickAccum = 0;

function updateCameraTransform(delta) {
  const preset = CAMERA_PRESETS[STATE.activeCamera] || CAMERA_PRESETS.GATE;
  const damp = 1 - Math.exp(-delta * 6.5);

  ORBIT.currentAzimuth = THREE.MathUtils.lerp(ORBIT.currentAzimuth, ORBIT.targetAzimuth, damp);
  ORBIT.currentElevation = THREE.MathUtils.lerp(ORBIT.currentElevation, ORBIT.targetElevation, damp);

  // Compute spherical offset around preset target with elevation strictly in [5 deg, 40 deg]
  const offset = preset.pos.clone().sub(preset.target);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  spherical.theta += ORBIT.currentAzimuth;

  const minPhi = THREE.MathUtils.degToRad(50); // 40 deg elevation
  const maxPhi = THREE.MathUtils.degToRad(85); // 5 deg elevation
  spherical.phi = THREE.MathUtils.clamp(spherical.phi - ORBIT.currentElevation, minPhi, maxPhi);

  const desiredPos = preset.target.clone().add(new THREE.Vector3().setFromSpherical(spherical));
  camLerpPos.lerp(desiredPos, damp);
  camLerpTarget.lerp(preset.target, damp);

  camera.position.copy(camLerpPos);
  camera.lookAt(camLerpTarget);

  if (Math.abs(camera.fov - preset.fov) > 0.05) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, preset.fov, damp);
    camera.updateProjectionMatrix();
  }
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  // 1. Wind-swaying grass uniform
  if (grassBladeShaderUniforms) {
    grassBladeShaderUniforms.uTime.value = elapsed;
  }

  // 2. Rigged visitor_worker animations
  for (const mixer of animMixers) {
    mixer.update(delta);
  }

  // 3. Smooth sinusoidal barrier arm rotation & crash blocker actuation
  if (barrierArmPivot) {
    barrierArmPivot.rotation.z = THREE.MathUtils.lerp(
      barrierArmPivot.rotation.z,
      targetBarrierAngle,
      delta * 3.5
    );
  }
  if (crashBlockerMesh) {
    crashBlockerMesh.position.y = THREE.MathUtils.lerp(
      crashBlockerMesh.position.y,
      targetBlockerY,
      delta * 5.0
    );
  }

  // 4. Sweeping CCTV heads + QRF Detain Strobe
  for (const c of cctvHeads) {
    c.pivot.rotation.y = c.baseRot + Math.sin(elapsed * 0.65 + c.phase) * 0.42;
  }
  if (qrfStrobeLight) {
    qrfStrobeLight.intensity = qrfStrobeActive
      ? (Math.sin(elapsed * 22.0) > 0 ? 6.5 : 0.4)
      : 0;
  }
  if (canopyBeaconMat && canopyBeaconLight) {
    const sk = STATE.activeShift?.key;
    if (sk === 'HIGH_ALERT' || qrfStrobeActive || STATE.runnerActive) {
      const flash = Math.sin(elapsed * 14.0) > 0;
      canopyBeaconMat.color.setHex(flash ? 0xef4444 : 0x450a0a);
      canopyBeaconMat.emissive.setHex(0xef4444);
      canopyBeaconMat.emissiveIntensity = flash ? 4.2 : 0.35;
      canopyBeaconLight.color.setHex(0xef4444);
      canopyBeaconLight.intensity = flash ? 3.2 : 0.2;
    } else if (sk === 'NIGHT') {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
      canopyBeaconMat.color.setHex(0xd97706);
      canopyBeaconMat.emissive.setHex(0xf59e0b);
      canopyBeaconMat.emissiveIntensity = 0.6 + pulse * 2.4;
      canopyBeaconLight.color.setHex(0xf59e0b);
      canopyBeaconLight.intensity = 0.4 + pulse * 1.8;
    } else {
      canopyBeaconMat.color.setHex(0x334155);
      canopyBeaconMat.emissive.setHex(0x000000);
      canopyBeaconMat.emissiveIntensity = 0.0;
      canopyBeaconLight.intensity = 0.0;
    }
  }

  // 4b. Active Gate Runner lunge & shrinking reflex timer bar
  if (STATE.runnerActive) {
    const remainMs = Math.max(0, STATE.runnerDeadline - performance.now());
    const frac = remainMs / STATE.runnerDurationMs;
    const fill = document.getElementById('runner-timer-fill');
    if (fill) fill.style.width = `${(frac * 100).toFixed(1)}%`;
    if (STATE.activeVehicleGroup) {
      const lungeProgress = 1.0 - frac;
      STATE.activeVehicleGroup.position.z = -3.8 + lungeProgress * 1.25;
      STATE.activeVehicleGroup.position.y = Math.sin(elapsed * 46.0) * 0.015;
    }
  }

  // 5. Vehicle movement tween + wheel rotation
  if (vehicleTween.active && STATE.activeVehicleGroup) {
    vehicleTween.progress += delta / vehicleTween.duration;
    const t = Math.min(1.0, vehicleTween.progress);
    const ease = 0.5 - Math.cos(t * Math.PI) / 2;

    if (vehicleTween.mode === 'APPROACH' && t > 0.68) {
      setRearLightMode('BRAKE');
    }

    const newZ = THREE.MathUtils.lerp(
      vehicleTween.startZ,
      vehicleTween.targetZ,
      ease
    );
    const dz = newZ - STATE.lastVehicleZ;
    STATE.lastVehicleZ = newZ;
    STATE.activeVehicleGroup.position.z = newZ;

    // Spin wheels proportionally to travel distance (approx radius 0.35m)
    const wheels = STATE.activeVehicleGroup.userData.wheels;
    if (wheels && wheels.length) {
      const dRot = dz / 0.35;
      for (const w of wheels) {
        w.rotation.x += dRot;
      }
    }

    // Subtle diesel suspension vibration while moving
    STATE.activeVehicleGroup.position.y = Math.sin(elapsed * 28.0) * 0.008;

    if (t >= 1.0) {
      vehicleTween.active = false;
      STATE.activeVehicleGroup.position.y = 0;

      if (vehicleTween.mode === 'APPROACH') {
        onVehicleHaltedAtBarrier();
      } else {
        soundMgr.stopEngine();
        targetBarrierAngle = 0;
        setTrafficSignal('RED');
        // Scenario advancement is driven by debrief card button / timer
        if (!STATE.waitingForDebriefDismiss) {
          STATE.scenarioIndex += 1;
          setTimeout(() => dispatchNextScenario(), 400);
        }
      }
    }
  } else if (STATE.activeVehicleGroup && STATE.vehiclePhase === 'STOPPED') {
    // Gentle idling vibration at STOP line
    STATE.activeVehicleGroup.position.y = Math.sin(elapsed * 24.0) * 0.004;
  }

  // 6. CCTV live clock stamp
  cctvTickAccum += delta;
  if (cctvTickAccum >= 1.0) {
    cctvTickAccum = 0;
    const tsEl = document.getElementById('cctv-timestamp');
    if (tsEl) {
      const secs = String(Math.floor(elapsed) % 60).padStart(2, '0');
      tsEl.textContent = `${DUTY_DATE_LABEL} ${formatSimClock(STATE.simMinutes)}:${secs}`;
    }
  }

  // 7. Camera, Rain, Boot Torch, Kettle & Postprocessing Render
  updateCameraTransform(delta);
  rainSystem.update(delta);
  updateKettle(delta);
  renderBootTorchFn(delta);
  postMgr.render(delta);
}

function handleResize() {
  const w = Math.max(1, canvasContainer.clientWidth);
  const h = Math.max(1, canvasContainer.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(w, h, false);
  postMgr.setSize(w, h);
}

window.addEventListener('resize', handleResize);
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(handleResize).observe(canvasContainer);
}

/* ==========================================================================
 * 12. BOOTSTRAPPER
 * ========================================================================== */

async function bootstrap() {
  setupLightingAndSky();
  setupControls();
  setupKettleMechanic();
  updateCareerUI();
  renderBootTorchFn = setupBootTorchCanvas();
  soundMgr.init();

  const barFill = document.getElementById('loading-bar-fill');
  const statusText = document.getElementById('loading-status');
  const metaText = document.getElementById('loading-meta');
  const loadingOverlay = document.getElementById('loading-overlay');

  try {
    const result = await assetLoader.loadAll((progress, label, done, total) => {
      barFill.style.width = `${Math.round(progress * 100)}%`;
      statusText.textContent = `LOADING ${label}`;
      metaText.textContent = `${done} / ${total} PACKETS`;
    });

    // Strict IBL-only HDRI environment (never assigned to scene.background per BUG-06)
    scene.environment = result.environment;

    await buildWorldEnvironment();
    populateDiagnosticsPanel(result.diagnostics, result.errors);

    loadingOverlay.classList.add('fade-out');
    setTimeout(() => {
      loadingOverlay.style.display = 'none';
    }, 360);

    // Initial handover radio transmission
    postRadioMessage('CPL ROBERTSON', ROBERTSON_BANTER.shiftHandover[0]);

    handleResize();
    dispatchNextScenario();
    animate();
  } catch (err) {
    console.error('[DATR Bootstrap Error]', err);
    statusText.textContent = `ASSET LOAD ERROR: ${err.message}`;
    metaText.textContent = 'Check Diagnostics Panel for details.';
    populateDiagnosticsPanel(assetLoader.diagnostics, assetLoader.errors);
  }
}

bootstrap();
