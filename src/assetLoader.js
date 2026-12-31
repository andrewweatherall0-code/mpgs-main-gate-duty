/**
 * MPGS: Main Gate Duty — Defence Animal Training Regiment (DATR) Melton Mowbray
 * File: src/assetLoader.js
 *
 * Asynchronous asset manifest resolver for the 9 CC0 .glb models, 10 Poly Haven
 * PBR textures/HDRI, and KTX2/Basis + Meshopt transcoders in public/.
 * Respects CC0-1.0 licence metadata, generic model notes, and IBL-only HDRI usage.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

const BASE = import.meta.env.BASE_URL || './';

export const ASSET_MANIFEST = {
  environment: 'textures/overcast_soil_puresky_2k.hdr', // Poly Haven CC0 (IBL only, not visible background)
  models: {
    landRover: {
      path: 'models/utility_4x4.glb',
      axis: 'z',
      size: 4.35,
      label: 'Generic 4x4 Utility (CC0)',
      notes: 'Generic static 4x4; not exact Land Rover Wolf chassis'
    },
    ravcVan: {
      path: 'models/ravc_mwd_van.glb',
      axis: 'z',
      size: 5.4,
      label: 'Generic Light Commercial Van (CC0)',
      notes: 'Meshopt + KTX2/BasisU compressed'
    },
    horsebox: {
      path: 'models/equine_horsebox.glb',
      axis: 'z',
      size: 5.2,
      label: 'Generic Equine Trailer (CC0)',
      notes: 'Static AI-generated horse trailer prop'
    },
    civilianSuv: {
      path: 'models/civilian_suv.glb',
      axis: 'z',
      size: 4.65,
      label: 'Generic Civilian SUV (CC0)',
      notes: 'LOD1; Meshopt + KTX2; LHD layout (camera framed accordingly)'
    },
    guard: {
      path: 'models/guard_camo_generic.glb',
      axis: 'y',
      size: 1.82,
      label: 'Generic Camo Sentry Figure (CC0)',
      notes: 'Generic static camo placeholder; not certified British MTP or SA80'
    },
    guardhouse: {
      path: 'models/guardhouse.glb',
      axis: 'y',
      size: 2.85,
      label: 'Generic Security Booth (CC0)',
      notes: 'Static security booth paired with brick DATR guardroom'
    },
    visitorWorker: {
      path: 'models/visitor_worker.glb',
      axis: 'y',
      size: 1.8,
      label: 'Rigged Contractor Worker (CC0)',
      notes: 'Meshopt + KTX2; animations: idle, look_around, walk, wave'
    },
    trafficCone: {
      path: 'models/traffic_cone.glb',
      axis: 'y',
      size: 0.75,
      label: 'Road Traffic Cone (CC0)',
      notes: 'LOD1; Meshopt + KTX2'
    },
    bollard: {
      path: 'models/street_bollard.glb',
      axis: 'y',
      size: 1.01,
      label: 'Black Steel Street Bollard (CC0)',
      notes: 'LOD1; Meshopt + KTX2'
    }
  },
  textures: {
    asphalt: 'asphalt_02',
    brick: 'red_brick_03',
    grass: 'grass_path'
  },
  sounds: {} // public/sounds/ starts empty; Web Audio synthesizer provides full zero-asset fallback
};

/**
 * Deterministic 2D hash for procedural Worley puddle noise on wet asphalt.
 */
function hash2D(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, y, periodX, periodY) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;
  const y0 = ((yi % periodY) + periodY) % periodY;
  const y1 = (y0 + 1) % periodY;

  const n00 = hash2D(x0, y0);
  const n10 = hash2D(x1, y0);
  const n01 = hash2D(x0, y1);
  const n11 = hash2D(x1, y1);

  return (n00 * (1 - u) + n10 * u) * (1 - v) + (n01 * (1 - u) + n11 * u) * v;
}

/**
 * Generates an organic tileable puddle roughness map blended with Poly Haven
 * asphalt_02_rough.jpg (0.15 in puddles, ~0.85 on un-puddled damp tarmac).
 */
function buildPuddleRoughnessTexture(baseRoughImage) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (baseRoughImage) {
    ctx.drawImage(baseRoughImage, 0, 0, size, size);
  } else {
    ctx.fillStyle = '#d9d9d9';
    ctx.fillRect(0, 0, size, size);
  }

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;

  for (let py = 0; py < size; py++) {
    const ny = py / size;
    for (let px = 0; px < size; px++) {
      const nx = px / size;

      // Domain-warped 3-octave tileable FBM for organic rain-soaked puddles along road ruts
      const warpX = valueNoise2D(nx * 4.0, ny * 4.0, 4, 4) * 0.28;
      const warpY = valueNoise2D(nx * 4.0 + 1.7, ny * 4.0 + 2.3, 4, 4) * 0.28;

      const f1 = valueNoise2D((nx + warpX) * 3.0, (ny + warpY) * 2.0, 3, 2);
      const f2 = valueNoise2D((nx + warpX) * 6.0, (ny + warpY) * 4.0, 6, 4);
      const f3 = valueNoise2D(nx * 12.0, ny * 12.0, 12, 12);
      const puddleVal = f1 * 0.56 + f2 * 0.3 + f3 * 0.14;

      const idx = (py * size + px) * 4;
      const baseRough = data[idx] / 255.0;
      const dryVal = Math.min(0.88, Math.max(0.76, baseRough * 0.92 + 0.12));

      let finalRough;
      if (puddleVal < 0.42) {
        finalRough = 0.15;
      } else if (puddleVal < 0.56) {
        const t = (puddleVal - 0.42) / 0.14;
        const smoothT = t * t * (3.0 - 2.0 * t);
        finalRough = 0.15 * (1.0 - smoothT) + dryVal * smoothT;
      } else {
        finalRough = dryVal;
      }

      const byteVal = Math.round(finalRough * 255);
      data[idx] = byteVal;
      data[idx + 1] = byteVal;
      data[idx + 2] = byteVal;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class DATRAssetLoader {
  /**
   * @param {THREE.WebGLRenderer} renderer
   * @param {THREE.AudioListener|null} [listener=null]
   */
  constructor(renderer, listener = null) {
    this.renderer = renderer;
    this.listener = listener;
    this.loadingManager = new THREE.LoadingManager();

    this.ktx = new KTX2Loader(this.loadingManager)
      .setTranscoderPath(`${BASE}basis/`)
      .detectSupport(renderer);

    this.gltfLoader = new GLTFLoader(this.loadingManager)
      .setKTX2Loader(this.ktx)
      .setMeshoptDecoder(MeshoptDecoder);

    this.textureLoader = new THREE.TextureLoader(this.loadingManager);
    this.rgbeLoader = new RGBELoader(this.loadingManager);

    this.models = new Map();
    this.animations = new Map();
    this.textures = new Map();
    this.audioBuffers = new Map();
    this.diagnostics = [];
    this.errors = [];
    this.environmentTarget = null;
  }

  /**
   * Loads and normalizes a single .glb model:
   * uniform scale along target axis, centered on X/Z, grounded flat on y = 0.
   */
  async loadModel(key, info) {
    const url = `${BASE}${info.path}`;
    try {
      const gltf = await this.gltfLoader.loadAsync(url);
      const model = gltf.scene;
      model.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(model);
      const extent = box.getSize(new THREE.Vector3());

      // Auto-select longest horizontal axis if vehicle is authored sideways
      let refAxis = info.axis;
      let autoRotateY = 0;
      if (refAxis === 'z' && extent.x > extent.z * 1.15) {
        // Vehicle mesh has its length along X; rotate 90 deg so length aligns with roadway Z
        autoRotateY = Math.PI / 2;
        refAxis = 'x';
      }

      if (!(extent[refAxis] > 0)) {
        throw new Error(`Empty geometry bounds for model: ${key}`);
      }

      const wrapper = new THREE.Group();
      wrapper.name = `${key}_norm`;
      if (autoRotateY !== 0) {
        model.rotation.y = autoRotateY;
      }
      wrapper.add(model);

      const uniformScale = info.size / extent[refAxis];
      wrapper.scale.setScalar(uniformScale);
      wrapper.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(wrapper);
      const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
      const scaledSize = scaledBox.getSize(new THREE.Vector3());

      const grounded = new THREE.Group();
      grounded.name = `${key}Root`;
      wrapper.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
      grounded.add(wrapper);

      let meshCount = 0;
      grounded.traverse((obj) => {
        if (obj.isMesh) {
          meshCount++;
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const mat of mats) {
              if ('envMapIntensity' in mat) {
                mat.envMapIntensity = 0.95;
              }
            }
          }
        }
      });

      grounded.userData.normalizedSize = scaledSize;
      grounded.userData.assetKey = key;

      this.models.set(key, grounded);
      this.animations.set(key, gltf.animations || []);
      this.diagnostics.push({
        key,
        type: 'model',
        path: info.path,
        status: 'OK',
        meshes: meshCount,
        animations: (gltf.animations || []).map((a) => a.name),
        size: `${scaledSize.x.toFixed(2)}×${scaledSize.y.toFixed(2)}×${scaledSize.z.toFixed(2)}m`
      });

      return { key, scene: grounded, fallback: false };
    } catch (err) {
      const msg = `Model "${key}" (${info.path}) failed: ${err.message || err}`;
      this.errors.push(msg);
      this.diagnostics.push({
        key,
        type: 'model',
        path: info.path,
        status: 'ERROR',
        error: err.message || String(err)
      });
      throw new Error(msg);
    }
  }

  /**
   * Loads Poly Haven HDRI strictly for PMREM IBL reflections (never visible skybox).
   */
  async loadEnvironment() {
    const url = `${BASE}${ASSET_MANIFEST.environment}`;
    try {
      const hdr = await this.rgbeLoader.loadAsync(url);
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      pmrem.compileEquirectangularShader();
      const target = pmrem.fromEquirectangular(hdr);
      hdr.dispose();
      pmrem.dispose();
      this.environmentTarget = target;
      this.diagnostics.push({
        key: 'environment',
        type: 'hdri',
        path: ASSET_MANIFEST.environment,
        status: 'OK',
        notes: 'PMREM IBL only'
      });
      return target.texture;
    } catch (err) {
      const msg = `Environment HDRI failed (${ASSET_MANIFEST.environment}): ${err.message || err}`;
      this.errors.push(msg);
      this.diagnostics.push({
        key: 'environment',
        type: 'hdri',
        path: ASSET_MANIFEST.environment,
        status: 'ERROR',
        error: err.message || String(err)
      });
      throw new Error(msg);
    }
  }

  /**
   * Loads a 3-map Poly Haven PBR texture set (diff, nor_gl, rough).
   */
  async loadPBRSet(name) {
    if (this.textures.has(name)) {
      return this.textures.get(name);
    }
    const stem = ASSET_MANIFEST.textures[name];
    if (!stem) {
      throw new Error(`Unknown PBR texture set: ${name}`);
    }

    const suffixes = ['diff', 'nor_gl', 'rough'];
    const [map, normalMap, roughnessMap] = await Promise.all(
      suffixes.map((s) => this.textureLoader.loadAsync(`${BASE}textures/${stem}_${s}.jpg`))
    );

    map.colorSpace = THREE.SRGBColorSpace;
    normalMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.colorSpace = THREE.NoColorSpace;

    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    for (const tex of [map, normalMap, roughnessMap]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
    }

    const set = { map, normalMap, roughnessMap };
    this.textures.set(name, set);
    this.diagnostics.push({
      key: `texture:${name}`,
      type: 'pbr',
      path: `textures/${stem}_{diff,nor_gl,rough}.jpg`,
      status: 'OK'
    });
    return set;
  }

  /**
   * Builds a MeshStandardMaterial using a Poly Haven PBR texture set.
   */
  async material(name, repeatX = 1, repeatY = repeatX, roughness = 1.0) {
    const baseSet = await this.loadPBRSet(name);
    const map = baseSet.map.clone();
    const normalMap = baseSet.normalMap.clone();
    const roughnessMap = baseSet.roughnessMap.clone();

    for (const tex of [map, normalMap, roughnessMap]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.needsUpdate = true;
    }

    return new THREE.MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap,
      roughness,
      metalness: 0.0
    });
  }

  /**
   * Builds the wet Leicestershire tarmac material using Poly Haven asphalt_02
   * maps combined with procedural puddle roughness (0.15 puddles / 0.85 damp)
   * and clearcoat 0.9 / clearcoatRoughness 0.1.
   */
  async createWetAsphaltMaterial(repeatX = 2, repeatY = 24) {
    const baseSet = await this.loadPBRSet('asphalt');
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    const map = baseSet.map.clone();
    const normalMap = baseSet.normalMap.clone();
    const puddleRoughnessMap = buildPuddleRoughnessTexture(baseSet.roughnessMap.image);

    for (const tex of [map, normalMap, puddleRoughnessMap]) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
    }

    return new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: puddleRoughnessMap,
      roughness: 1.0,
      metalness: 0.08,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.35,
      color: new THREE.Color(0x9ca3ab)
    });
  }

  /**
   * Preloads the HDRI, all 9 CC0 .glb models, and all 3 Poly Haven PBR texture sets (9 JPGs).
   * Explicitly throws if any real asset fails rather than substituting placeholder cubes.
   */
  async loadAll(onProgress = () => {}) {
    const modelEntries = Object.entries(ASSET_MANIFEST.models);
    const textureEntries = Object.keys(ASSET_MANIFEST.textures);
    const totalTasks = 1 + modelEntries.length + textureEntries.length;
    let completedTasks = 0;

    const markStep = (label) => {
      completedTasks++;
      onProgress(completedTasks / totalTasks, label, completedTasks, totalTasks);
    };

    const envPromise = this.loadEnvironment().then((env) => {
      markStep(ASSET_MANIFEST.environment);
      return env;
    });

    const modelPromises = modelEntries.map(([key, info]) =>
      this.loadModel(key, info).then((res) => {
        markStep(info.path);
        return res;
      })
    );

    const texPromises = textureEntries.map((name) =>
      this.loadPBRSet(name).then((set) => {
        markStep(`textures/${ASSET_MANIFEST.textures[name]}_*.jpg`);
        return set;
      })
    );

    const [environment] = await Promise.all([
      envPromise,
      Promise.all(modelPromises),
      Promise.all(texPromises)
    ]);

    return {
      environment,
      models: this.models,
      animations: this.animations,
      textures: this.textures,
      diagnostics: this.diagnostics,
      errors: this.errors
    };
  }

  /**
   * Clones a normalized model safely (including SkinnedMesh rigs via SkeletonUtils).
   */
  getInstance(key) {
    const template = this.models.get(key);
    if (!template) {
      throw new Error(`Model unavailable in manifest cache: ${key}`);
    }
    const clone = cloneRig(template);
    clone.userData.normalizedSize = template.userData.normalizedSize?.clone();
    clone.userData.assetKey = key;
    return clone;
  }

  dispose() {
    this.ktx.dispose();
    this.environmentTarget?.dispose();
    this.textures.forEach((set) => {
      set.map?.dispose();
      set.normalMap?.dispose();
      set.roughnessMap?.dispose();
    });
  }
}
