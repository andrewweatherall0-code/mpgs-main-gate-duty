/**
 * MPGS: Main Gate Duty — Defence Animal Training Regiment (DATR) Melton Mowbray
 * File: src/effectsAndAudio.js
 *
 * GPU RainSystem (3,500 LineSegments), Instanced GroundSplashSystem (0.25s rings),
 * pmndrs/postprocessing compositor (RenderPass, Bloom, ACES Filmic, Vignette),
 * and Howler.js + zero-asset Web Audio API procedural synthesizer.
 */

import * as THREE from 'three';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  ToneMappingEffect,
  VignetteEffect,
  ToneMappingMode,
  BlendFunction,
  KernelSize
} from 'postprocessing';
import { Howl, Howler } from 'howler';

/* ============================================================================
 * 1. GPU RAIN SYSTEM (3,500 LineSegments in [-18,18] x [0,20] x [-18,18])
 * ============================================================================ */

const RAIN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uHeightRange;
  uniform float uMinHeight;
  uniform vec3 uVelocityDir;

  attribute float aSeed;
  attribute float aLength;
  attribute float aIsBottom;

  varying float vAlpha;

  void main() {
    vec3 transformed = position;

    // Continuous downward travel along slanted wind vector, wrapping y in [0, 20]
    float dropRate = uSpeed * (0.82 + aSeed * 0.36);
    float fallDist = mod(uTime * dropRate + aSeed * 80.0, uHeightRange);

    transformed.y = position.y - fallDist;
    if (transformed.y < uMinHeight) {
      transformed.y += uHeightRange;
    }

    float normalizedFall = (position.y - transformed.y);
    transformed.x += uVelocityDir.x * normalizedFall;
    transformed.z += uVelocityDir.z * normalizedFall;

    // Wrap X/Z gently inside [-18, 18]
    transformed.x = mod(transformed.x + 18.0, 36.0) - 18.0;
    transformed.z = mod(transformed.z + 18.0, 36.0) - 18.0;

    // Form slanted streak between top and bottom line vertices
    if (aIsBottom > 0.5) {
      transformed += uVelocityDir * aLength;
    }

    float hNorm = clamp((transformed.y - uMinHeight) / uHeightRange, 0.0, 1.0);
    float edgeFade = smoothstep(0.0, 0.08, hNorm) * (1.0 - smoothstep(0.86, 1.0, hNorm));
    vAlpha = (aIsBottom > 0.5 ? 0.28 : 0.78) * edgeFade;

    vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const RAIN_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uGlobalAlpha;
  varying float vAlpha;

  void main() {
    gl_FragColor = vec4(uColor, vAlpha * uGlobalAlpha);
  }
`;

export class RainSystem {
  /**
   * @param {THREE.Scene} scene
   * @param {Object} [options]
   */
  constructor(scene, options = {}) {
    this.scene = scene;
    this.particleCount = options.particleCount || 3500;
    this.width = 36.0; // [-18, 18]
    this.height = 20.0; // [0, 20]
    this.depth = 36.0; // [-18, 18]

    this.modes = {
      OFF: { speed: 0.0, globalAlpha: 0.0, dir: new THREE.Vector3(-0.15, -1.0, -0.08) },
      DAY: { speed: 19.0, globalAlpha: 0.36, dir: new THREE.Vector3(-0.22, -1.0, -0.12) },
      NIGHT: { speed: 24.0, globalAlpha: 0.55, dir: new THREE.Vector3(-0.25, -1.0, -0.15) },
      ALERT: { speed: 30.0, globalAlpha: 0.72, dir: new THREE.Vector3(-0.34, -1.0, -0.18) }
    };

    this.currentMode = 'NIGHT';
    this.targetAlpha = this.modes.NIGHT.globalAlpha;
    this.targetSpeed = this.modes.NIGHT.speed;
    this.targetDir = this.modes.NIGHT.dir.clone();

    this.initRain();
    this.initSplashes();
  }

  initRain() {
    const verts = this.particleCount * 2;
    const positions = new Float32Array(verts * 3);
    const aSeed = new Float32Array(verts);
    const aLength = new Float32Array(verts);
    const aIsBottom = new Float32Array(verts);

    for (let i = 0; i < this.particleCount; i++) {
      const idx = i * 2;
      const x = (Math.random() - 0.5) * this.width;
      const y = Math.random() * this.height;
      const z = (Math.random() - 0.5) * this.depth;
      const seed = Math.random();
      const length = 0.42 + Math.random() * 0.36;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
      aSeed[idx] = seed;
      aLength[idx] = length;
      aIsBottom[idx] = 0.0;

      positions[(idx + 1) * 3] = x;
      positions[(idx + 1) * 3 + 1] = y;
      positions[(idx + 1) * 3 + 2] = z;
      aSeed[idx + 1] = seed;
      aLength[idx + 1] = length;
      aIsBottom[idx + 1] = 1.0;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
    geometry.setAttribute('aLength', new THREE.BufferAttribute(aLength, 1));
    geometry.setAttribute('aIsBottom', new THREE.BufferAttribute(aIsBottom, 1));

    this.uniforms = {
      uTime: { value: 0.0 },
      uSpeed: { value: this.modes.NIGHT.speed },
      uHeightRange: { value: this.height },
      uMinHeight: { value: 0.0 },
      uVelocityDir: { value: this.modes.NIGHT.dir.clone() },
      uColor: { value: new THREE.Color(0xb8c7d4) },
      uGlobalAlpha: { value: this.modes.NIGHT.globalAlpha }
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: RAIN_VERTEX_SHADER,
      fragmentShader: RAIN_FRAGMENT_SHADER,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    this.mesh = new THREE.LineSegments(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.scene.add(this.mesh);
  }

  /**
   * Planar instanced ground splash rings expanding and fading over 0.25s.
   */
  initSplashes() {
    this.splashCount = 180;
    const ringGeo = new THREE.RingGeometry(0.04, 0.075, 16);
    ringGeo.rotateX(-Math.PI / 2);

    const aPhase = new Float32Array(this.splashCount);
    const aOrigin = new Float32Array(this.splashCount * 3);

    for (let i = 0; i < this.splashCount; i++) {
      aPhase[i] = Math.random();
      aOrigin[i * 3] = (Math.random() - 0.5) * 8.6;
      aOrigin[i * 3 + 1] = 0.018;
      aOrigin[i * 3 + 2] = -22.0 + Math.random() * 30.0;
    }

    ringGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(aPhase, 1));
    ringGeo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(aOrigin, 3));

    this.splashUniforms = {
      uTime: { value: 0.0 },
      uGlobalAlpha: { value: this.modes.NIGHT.globalAlpha },
      uColor: { value: new THREE.Color(0xcbd8e4) }
    };

    const splashMat = new THREE.ShaderMaterial({
      uniforms: this.splashUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        uniform float uTime;
        attribute float aPhase;
        attribute vec3 aOrigin;
        varying float vLife;

        void main() {
          // 0.25s lifecycle per splash ring
          float cycle = mod(uTime * 4.0 + aPhase * 17.3, 1.0);
          float cycleId = floor(uTime * 4.0 + aPhase * 17.3);

          // Pseudo-random per-cycle offset so rings dance organically across tarmac
          float jx = fract(sin(cycleId * 12.9898 + aPhase * 78.233) * 43758.5453) - 0.5;
          float jz = fract(sin(cycleId * 39.3468 + aPhase * 11.135) * 24634.6345) - 0.5;

          float scale = 0.4 + cycle * 2.2;
          vec3 pos = position * scale + aOrigin + vec3(jx * 1.8, 0.0, jz * 2.2);

          vLife = cycle;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uGlobalAlpha;
        varying float vLife;

        void main() {
          float fade = (1.0 - vLife) * smoothstep(0.0, 0.12, vLife);
          gl_FragColor = vec4(uColor, fade * uGlobalAlpha * 0.55);
        }
      `
    });

    this.splashMesh = new THREE.InstancedMesh(ringGeo, splashMat, this.splashCount);
    const identity = new THREE.Matrix4();
    for (let i = 0; i < this.splashCount; i++) {
      this.splashMesh.setMatrixAt(i, identity);
    }
    this.splashMesh.instanceMatrix.needsUpdate = true;
    this.splashMesh.frustumCulled = false;
    this.splashMesh.renderOrder = 4;
    this.scene.add(this.splashMesh);
  }

  /**
   * @param {'OFF'|'DAY'|'NIGHT'|'ALERT'} modeName
   */
  setIntensity(modeName) {
    const mode = this.modes[modeName];
    if (!mode) return;
    this.currentMode = modeName;
    this.targetAlpha = mode.globalAlpha;
    this.targetSpeed = mode.speed;
    this.targetDir.copy(mode.dir);
  }

  update(delta) {
    const dt = Math.min(delta, 0.05);
    this.uniforms.uTime.value += dt;
    this.uniforms.uGlobalAlpha.value = THREE.MathUtils.lerp(
      this.uniforms.uGlobalAlpha.value,
      this.targetAlpha,
      dt * 1.8
    );
    this.uniforms.uSpeed.value = THREE.MathUtils.lerp(
      this.uniforms.uSpeed.value,
      this.targetSpeed,
      dt * 1.8
    );
    this.uniforms.uVelocityDir.value.lerp(this.targetDir, dt * 1.8);

    this.splashUniforms.uTime.value += dt;
    this.splashUniforms.uGlobalAlpha.value = this.uniforms.uGlobalAlpha.value;
  }

  dispose() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh.material.dispose();
    }
    if (this.splashMesh) {
      this.scene.remove(this.splashMesh);
      this.splashMesh.geometry.dispose();
      this.splashMesh.material.dispose();
    }
  }
}

/* ============================================================================
 * 2. POST-PROCESSING MANAGER (pmndrs/postprocessing + Graceful Fallback)
 * ============================================================================ */

export class PostprocessingManager {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.isFallback = false;
    this.composer = null;

    this.init();
  }

  init() {
    if (!this.checkHardwareSupport()) {
      this.setupFallback();
      return;
    }

    try {
      this.composer = new EffectComposer(this.renderer, {
        frameBufferType: THREE.HalfFloatType,
        multisampling: 0
      });

      const renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(renderPass);

      // Selective luminance bloom for headlamps, traffic signals & wet puddle speculars
      this.bloomEffect = new BloomEffect({
        blendFunction: BlendFunction.SCREEN,
        mipmapBlur: true,
        kernelSize: KernelSize.MEDIUM,
        luminanceThreshold: 0.82,
        luminanceSmoothing: 0.22,
        intensity: 1.4,
        radius: 0.65
      });

      this.toneMappingEffect = new ToneMappingEffect({
        mode: ToneMappingMode.ACES_FILMIC
      });

      this.vignetteEffect = new VignetteEffect({
        eskil: false,
        offset: 0.32,
        darkness: 0.46
      });

      const effectPass = new EffectPass(
        this.camera,
        this.bloomEffect,
        this.toneMappingEffect,
        this.vignetteEffect
      );
      this.composer.addPass(effectPass);

      // Prevent double tone-mapping when composer handles ACES_FILMIC
      this.renderer.toneMapping = THREE.NoToneMapping;
    } catch (err) {
      console.warn('[PostprocessingManager] Falling back to direct WebGL rendering:', err);
      this.setupFallback();
    }
  }

  checkHardwareSupport() {
    const gl = this.renderer.getContext();
    if (!gl) return false;
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (maxTex < 2048) return false;
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    if (isWebGL2) return true;
    return !!gl.getExtension('OES_texture_half_float') || !!gl.getExtension('OES_texture_float');
  }

  setupFallback() {
    this.isFallback = true;
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  setSize(width, height) {
    if (!this.isFallback && this.composer) {
      this.composer.setSize(width, height, false);
    }
  }

  render(delta) {
    if (!this.isFallback && this.composer) {
      this.composer.render(delta);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.composer) {
      this.composer.dispose();
    }
  }
}

/* ============================================================================
 * 3. PROCEDURAL WEB AUDIO SYNTHESIZER (Zero External Audio Dependency)
 * ============================================================================ */

export class WebAudioSynthesizer {
  constructor(audioContext) {
    this.ctx = audioContext;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.pinkBuffer = this.createPinkNoiseBuffer();
    this.whiteBuffer = this.createWhiteNoiseBuffer();
    this.distortionCurve = this.createWaveShaperCurve(28);
    this.activeLoops = new Map();
  }

  createPinkNoiseBuffer() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const out = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  createWhiteNoiseBuffer() {
    const length = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      out[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  createWaveShaperCurve(amount) {
    const samples = 256;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  setMasterVolume(val) {
    this.masterGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.04);
  }

  // 1. Rain Loop: Pink noise filtered through 1.2kHz lowpass with gentle LFO modulation
  startRainLoop(gainLevel = 0.24) {
    if (this.activeLoops.has('rain')) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainLevel, t + 0.8);

    // Subtle rain gust modulation
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(0.22, t);
    lfoGain.gain.setValueAtTime(220, t);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(t);
    lfo.start(t);

    this.activeLoops.set('rain', {
      stop: () => {
        src.stop();
        lfo.stop();
      },
      gain,
      filter
    });
  }

  // 2. Diesel Engine Idle: Dual sawtooth (38Hz / 76Hz) + wave-shaper + lowpass
  startDieselIdleLoop(gainLevel = 0.14) {
    if (this.activeLoops.has('diesel')) return;
    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(38, t);
    osc2.frequency.setValueAtTime(76, t);

    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.distortionCurve;
    shaper.oversample = '2x';

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(155, t);
    filter.Q.setValueAtTime(1.4, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(gainLevel, t + 0.5);

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(8.5, t);
    lfoGain.gain.setValueAtTime(2.6, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    osc1.connect(shaper);
    osc2.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(t);
    osc2.start(t);
    lfo.start(t);

    this.activeLoops.set('diesel', {
      stop: () => {
        osc1.stop();
        osc2.stop();
        lfo.stop();
      },
      gain,
      osc1,
      osc2,
      filter
    });
  }

  setDieselRev(factor = 1.0) {
    const entry = this.activeLoops.get('diesel');
    if (!entry) return;
    const t = this.ctx.currentTime;
    entry.osc1.frequency.setTargetAtTime(38 * factor, t, 0.15);
    entry.osc2.frequency.setTargetAtTime(76 * factor, t, 0.15);
    entry.filter.frequency.setTargetAtTime(140 + factor * 80, t, 0.15);
  }

  // 3. Air Brake Discharge: White noise burst, 0.4s resonant exponential decay
  playAirBrakeHiss() {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, t);
    filter.frequency.exponentialRampToValueAtTime(1400, t + 0.4);
    filter.Q.setValueAtTime(2.2, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.45, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(t);
    src.stop(t + 0.45);
  }

  // 4. Hydraulic Barrier: 120Hz servo hum ending in heavy mechanical metal latch clunk
  playBarrierMotor(durationSec = 1.6) {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.linearRampToValueAtTime(128, t + durationSec - 0.15);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.1);
    gain.gain.setValueAtTime(0.16, t + durationSec - 0.18);
    gain.gain.linearRampToValueAtTime(0.001, t + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + durationSec + 0.02);

    // Heavy mechanical metal latch clunk at end of travel
    const clunkTime = t + durationSec - 0.06;
    const clunkOsc = this.ctx.createOscillator();
    clunkOsc.type = 'triangle';
    clunkOsc.frequency.setValueAtTime(190, clunkTime);
    clunkOsc.frequency.exponentialRampToValueAtTime(48, clunkTime + 0.12);

    const clunkGain = this.ctx.createGain();
    clunkGain.gain.setValueAtTime(0.35, clunkTime);
    clunkGain.gain.exponentialRampToValueAtTime(0.001, clunkTime + 0.14);

    clunkOsc.connect(clunkGain);
    clunkGain.connect(this.masterGain);
    clunkOsc.start(clunkTime);
    clunkOsc.stop(clunkTime + 0.15);
  }

  // 5. UHF Radio Squelch: 3.5kHz bandpassed white noise burst, 0.12s duration
  playRadioSquelch() {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3500, t);
    filter.Q.setValueAtTime(3.2, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.setValueAtTime(0.22, t + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.13);
  }

  // 6. Distant German Shepherd barks with outdoor acoustic reflection
  playDistantDogBark() {
    const t = this.ctx.currentTime;
    const barkTimes = [0.0, 0.28, 0.56];
    barkTimes.forEach((offset, idx) => {
      const st = t + offset;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      const baseF = idx === 1 ? 360 : 310;
      osc.frequency.setValueAtTime(baseF, st);
      osc.frequency.exponentialRampToValueAtTime(145, st + 0.13);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, st);
      bp.Q.setValueAtTime(2.0, st);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(0.11, st + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.16);

      // Subtle outdoor echo tap
      const delay = this.ctx.createDelay();
      delay.delayTime.setValueAtTime(0.14, st);
      const echoGain = this.ctx.createGain();
      echoGain.gain.setValueAtTime(0.32, st);

      osc.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(delay);
      delay.connect(echoGain);
      echoGain.connect(this.masterGain);

      osc.start(st);
      osc.stop(st + 0.18);
    });
  }

  // 7. Whistling Kettle: Sine wave gliding 800Hz -> 2.4kHz over 4.0s
  startKettleWhistle() {
    this.stopLoop('kettle');
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(2400, t + 4.0);

    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vib.frequency.setValueAtTime(6.2, t);
    vibGain.gain.setValueAtTime(14.0, t);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 3.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    vib.start(t);

    this.activeLoops.set('kettle', {
      stop: () => {
        osc.stop();
        vib.stop();
      },
      gain
    });
  }

  // Tactical UI & Event Synthesizers
  playTone(freq, duration, type = 'sine', vol = 0.16, delayOffset = 0) {
    const t = this.ctx.currentTime + delayOffset;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playANPRBeep(isAlert = false) {
    if (isAlert) {
      this.playTone(980, 0.11, 'square', 0.12, 0.0);
      this.playTone(740, 0.14, 'square', 0.12, 0.13);
      this.playTone(980, 0.16, 'square', 0.12, 0.28);
    } else {
      this.playTone(1320, 0.07, 'sine', 0.1, 0.0);
      this.playTone(1760, 0.09, 'sine', 0.1, 0.08);
    }
  }

  playSuccessChime() {
    this.playTone(587.3, 0.12, 'triangle', 0.14, 0.0);
    this.playTone(880.0, 0.18, 'triangle', 0.14, 0.11);
  }

  playBuzzerWarning() {
    this.playTone(155, 0.22, 'sawtooth', 0.18, 0.0);
    this.playTone(130, 0.28, 'sawtooth', 0.18, 0.24);
  }

  playEvidenceFound() {
    this.playTone(740, 0.08, 'triangle', 0.15, 0.0);
    this.playTone(1110, 0.15, 'triangle', 0.15, 0.09);
  }

  playDetainAlarm() {
    for (let i = 0; i < 3; i++) {
      const st = this.ctx.currentTime + i * 0.45;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, st);
      osc.frequency.linearRampToValueAtTime(860, st + 0.22);
      osc.frequency.linearRampToValueAtTime(520, st + 0.42);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.14, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.43);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.44);
    }
  }

  playUHFClick() {
    this.playTone(1650, 0.035, 'square', 0.06, 0.0);
  }

  // Mechanical guardhouse lever / card flip clunk
  playSwitchClunk() {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.055);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.065);
    this.playTone(2200, 0.018, 'square', 0.04, 0.004);
  }

  // Stylized British speech cadence murmur for interrogation replies
  playVoiceMurmur(pitchFactor = 1.0) {
    const freqs = [142, 198, 162];
    freqs.forEach((f, idx) => {
      const st = this.ctx.currentTime + idx * 0.082;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * pitchFactor, st);
      osc.frequency.linearRampToValueAtTime(f * pitchFactor * (idx === 1 ? 1.12 : 0.9), st + 0.065);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, st);
      bp.Q.setValueAtTime(2.6, st);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(0.11, st + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.072);

      osc.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.08);
    });
  }

  // Commercial UK vehicle pulsing reverse warning beep
  playReverseBeep() {
    this.playTone(1150, 0.17, 'square', 0.08, 0.0);
    this.playTone(1150, 0.17, 'square', 0.08, 0.38);
  }

  // Aggressive diesel throttle burst when a Gate Runner bolts
  playEngineRevBurst() {
    this.setDieselRev(2.2);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, t);
    osc.frequency.exponentialRampToValueAtTime(145, t + 0.45);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.88);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.92);
  }

  // Heavy steel hydraulic crash blocker slam impact
  playBlockerSlam() {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.24);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.38, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.3);

    const src = this.ctx.createBufferSource();
    src.buffer = this.whiteBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, t);
    bp.Q.setValueAtTime(1.8, t);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.3, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.18);
  }

  // Crisp brass triad promotion fanfare
  playPromotionFanfare() {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const st = this.ctx.currentTime + idx * 0.12;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, st);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, st);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(0.14, st + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, st + (idx === 2 ? 0.55 : 0.2));

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + (idx === 2 ? 0.58 : 0.22));
    });
  }

  stopLoop(key) {
    const entry = this.activeLoops.get(key);
    if (!entry) return;
    try {
      const t = this.ctx.currentTime;
      entry.gain.gain.cancelScheduledValues(t);
      entry.gain.gain.setValueAtTime(entry.gain.gain.value, t);
      entry.gain.gain.linearRampToValueAtTime(0.0001, t + 0.12);
      setTimeout(() => {
        try {
          entry.stop();
        } catch {
          // Already stopped
        }
      }, 140);
    } catch {
      // Safe fallback
    }
    this.activeLoops.delete(key);
  }

  stopAll() {
    [...this.activeLoops.keys()].forEach((k) => this.stopLoop(k));
  }
}

/* ============================================================================
 * 4. SOUND MANAGER (Howler.js + Web Audio Fallback Orchestrator)
 * ============================================================================ */

export class SoundManager {
  constructor() {
    this.unlocked = false;
    this.muted = false;
    this.ctx = null;
    this.synth = null;
    this.howlerAssets = new Map();
    this.externalAudioEnabled = false; // Flipped true if files exist in public/sounds/

    this.setupUnlockListeners();
  }

  init() {
    this.ensureAudioContext();
  }

  ensureAudioContext() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = Howler.ctx || new AudioCtx();
      this.synth = new WebAudioSynthesizer(this.ctx);
      if (this.muted) {
        this.synth.setMasterVolume(0);
      }
    } catch (err) {
      console.warn('[SoundManager] Web Audio unavailable:', err);
    }
  }

  /**
   * Optional registration for real Howler .ogg/.wav files if dropped into public/sounds/.
   */
  registerHowlAsset(key, srcList, options = {}) {
    const sound = new Howl({
      src: srcList,
      loop: Boolean(options.loop),
      volume: options.volume ?? 0.5,
      preload: true,
      onload: () => {
        this.externalAudioEnabled = true;
      },
      onloaderror: () => {
        this.howlerAssets.delete(key);
      }
    });
    this.howlerAssets.set(key, sound);
  }

  setupUnlockListeners() {
    const events = ['pointerdown', 'touchstart', 'keydown'];
    const onFirstGesture = () => {
      this.unlockAudio();
      events.forEach((ev) => window.removeEventListener(ev, onFirstGesture));
    };
    events.forEach((ev) => window.addEventListener(ev, onFirstGesture, { passive: true }));
  }

  unlockAudio() {
    this.ensureAudioContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.unlocked && this.ctx) {
      try {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {
        // Ignore unlock race
      }
      this.unlocked = true;
      if (!this.muted) {
        this.play('rain_loop', { volume: 0.22 });
      }
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    const vol = this.muted ? 0 : 0.85;
    Howler.volume(vol);
    if (this.synth) {
      this.synth.setMasterVolume(vol);
    }
    return this.muted;
  }

  play(soundKey, options = {}) {
    if (this.muted) return null;
    this.ensureAudioContext();
    if (!this.ctx || this.ctx.state === 'suspended') {
      return null;
    }

    const howl = this.howlerAssets.get(soundKey);
    if (howl && howl.state() === 'loaded') {
      if (options.volume !== undefined) howl.volume(options.volume);
      return howl.play();
    }

    if (!this.synth) return null;
    switch (soundKey) {
      case 'rain_loop':
        this.synth.startRainLoop(options.volume ?? 0.22);
        break;
      case 'diesel_idle':
        this.synth.startDieselIdleLoop(options.volume ?? 0.13);
        break;
      case 'air_brake':
        this.synth.playAirBrakeHiss();
        break;
      case 'radio_squelch':
        this.synth.playRadioSquelch();
        break;
      case 'barrier_motor':
        this.synth.playBarrierMotor(options.duration ?? 1.6);
        break;
      case 'dog_bark':
        this.synth.playDistantDogBark();
        break;
      case 'kettle_whistle':
        this.synth.startKettleWhistle();
        break;
      default:
        break;
    }
    return null;
  }

  stop(soundKey) {
    const howl = this.howlerAssets.get(soundKey);
    if (howl) howl.stop();
    if (this.synth) {
      this.synth.stopLoop(
        soundKey.replace('_loop', '').replace('_idle', '').replace('_whistle', '')
      );
    }
  }

  // Convenience semantic triggers wired to src/main.js
  playEngineApproach() {
    this.play('diesel_idle', { volume: 0.14 });
    this.synth?.setDieselRev(1.35);
  }

  setEngineIdle() {
    this.synth?.setDieselRev(0.95);
  }

  stopEngine() {
    this.stop('diesel_idle');
  }

  playAirBrakeHiss() {
    this.play('air_brake');
  }

  playHydraulicBarrier() {
    this.play('barrier_motor', { duration: 1.5 });
  }

  playRadioSquelch() {
    this.play('radio_squelch');
  }

  playDogBark() {
    this.play('dog_bark');
  }

  playKettleWhistle() {
    this.play('kettle_whistle');
  }

  stopKettleWhistle() {
    this.stop('kettle_whistle');
  }

  playANPRBeep(isAlert = false) {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playANPRBeep(isAlert);
    }
  }

  playSuccessChime() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playSuccessChime();
    }
  }

  playBuzzerWarning() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playBuzzerWarning();
    }
  }

  playEvidenceFound() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playEvidenceFound();
    }
  }

  playDetainAlarm() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playDetainAlarm();
    }
  }

  playUHFClick() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playUHFClick();
    }
  }

  playSwitchClunk() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playSwitchClunk();
    }
  }

  playVoiceMurmur(pitchFactor = 1.0) {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playVoiceMurmur(pitchFactor);
    }
  }

  playReverseBeep() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playReverseBeep();
    }
  }

  playEngineRevBurst() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playEngineRevBurst();
    }
  }

  playBlockerSlam() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playBlockerSlam();
    }
  }

  playPromotionFanfare() {
    if (!this.muted && this.ctx?.state === 'running') {
      this.synth?.playPromotionFanfare();
    }
  }

  stopAll() {
    Howler.stop();
    this.synth?.stopAll();
  }
}
