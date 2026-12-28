import * as THREE from 'three';
import {
  createBarkTexture,
  createRockTexture,
  createTerrainBankTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
} from './textures';
import { LineObstacle, TimeOfDay, VisualQuality, WeatherType } from './types';

export interface EnvironmentHandle {
  locationId: string;
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterUniforms: { uTime: { value: number }; uColor: { value: THREE.Color }; uDeepColor: { value: THREE.Color } };
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  waterBounceLight: THREE.PointLight;
  rainPoints: THREE.Points;
  bobberGroup: THREE.Group;
  targetRing: THREE.Mesh;
  obstacles: LineObstacle[];
  updateAtmosphere: (timeOfDay: TimeOfDay, weather: WeatherType, scene: THREE.Scene) => void;
  setQuality: (quality: VisualQuality) => void;
  update: (time: number, dt: number, weather: WeatherType) => void;
  dispose: () => void;
}

interface LocationEnvProfile {
  waterBaseHex: string;
  bedColor: number;
  bankTint: number;
  farBankDistZ: number;
  hillColor: number;
  hillHeightScale: number;
  hillSpreadZ: number;
  currentSpeed: number;
  waveAmp: number;
  fogBias: number;
  farReedZ: number;
  reedColor: number;
  reedCount: number;
  canopyColor: number;
  leafColor: number;
  reflectShoreHex: string;
  mistTintHex: string;
  mistHeight: number;
  landmarkCenterZ: number;
  landmarkHeight: number;
}

const LOCATION_PROFILES: Record<string, LocationEnvProfile> = {
  sungai_kinta: {
    waterBaseHex: '#24453d',
    bedColor: 0x1b1913,
    bankTint: 0xe6e8df,
    farBankDistZ: -56,
    hillColor: 0x26382d,
    hillHeightScale: 0.78,
    hillSpreadZ: -86,
    currentSpeed: 0.082,
    waveAmp: 0.92,
    fogBias: 0.0,
    farReedZ: -26.5,
    reedColor: 0x4c6230,
    reedCount: 130,
    canopyColor: 0x233b21,
    leafColor: 0x355329,
    reflectShoreHex: '#1d2b20',
    mistTintHex: '#d9cfb2',
    mistHeight: 2.6,
    landmarkCenterZ: -44,
    landmarkHeight: 1.0,
  },
  lombong_dolah: {
    waterBaseHex: '#163033',
    bedColor: 0x0b1214,
    bankTint: 0xb9825d,
    farBankDistZ: -54,
    hillColor: 0x44352a,
    hillHeightScale: 1.18,
    hillSpreadZ: -78,
    currentSpeed: 0.018,
    waveAmp: 0.36,
    fogBias: 0.0018,
    farReedZ: -25.0,
    reedColor: 0x575a31,
    reedCount: 75,
    canopyColor: 0x263420,
    leafColor: 0x394b28,
    reflectShoreHex: '#181c19',
    mistTintHex: '#cfc7ad',
    mistHeight: 3.1,
    landmarkCenterZ: -40,
    landmarkHeight: 1.35,
  },
  lombong_hasan: {
    waterBaseHex: '#2f4931',
    bedColor: 0x212014,
    bankTint: 0xb9c290,
    farBankDistZ: -61,
    hillColor: 0x32422a,
    hillHeightScale: 0.58,
    hillSpreadZ: -94,
    currentSpeed: 0.02,
    waveAmp: 0.42,
    fogBias: -0.0008,
    farReedZ: -30.5,
    reedColor: 0x627337,
    reedCount: 115,
    canopyColor: 0x2d4824,
    leafColor: 0x41602c,
    reflectShoreHex: '#232e1e',
    mistTintHex: '#dfd4b5',
    mistHeight: 2.3,
    landmarkCenterZ: -47,
    landmarkHeight: 0.95,
  },
  lombong_teratai: {
    waterBaseHex: '#1f4b3d',
    bedColor: 0x16241b,
    bankTint: 0xc5cfb8,
    farBankDistZ: -52,
    hillColor: 0x243b2c,
    hillHeightScale: 0.68,
    hillSpreadZ: -84,
    currentSpeed: 0.011,
    waveAmp: 0.22,
    fogBias: 0.001,
    farReedZ: -23.0,
    reedColor: 0x446b33,
    reedCount: 145,
    canopyColor: 0x244422,
    leafColor: 0x385e2a,
    reflectShoreHex: '#182b20',
    mistTintHex: '#d5dbc4',
    mistHeight: 2.8,
    landmarkCenterZ: -42,
    landmarkHeight: 1.05,
  },
  lombong_ngah_alip: {
    waterBaseHex: '#225854',
    bedColor: 0x2f2e22,
    bankTint: 0xd4d2b2,
    farBankDistZ: -55,
    hillColor: 0x2a4234,
    hillHeightScale: 0.6,
    hillSpreadZ: -88,
    currentSpeed: 0.013,
    waveAmp: 0.26,
    fogBias: -0.001,
    farReedZ: -25.8,
    reedColor: 0x4f6d34,
    reedCount: 95,
    canopyColor: 0x294b28,
    leafColor: 0x3f662d,
    reflectShoreHex: '#1b2d26',
    mistTintHex: '#d8dbc8',
    mistHeight: 2.4,
    landmarkCenterZ: -45,
    landmarkHeight: 0.95,
  },
  lombong_kongsi: {
    waterBaseHex: '#1c3b4c',
    bedColor: 0x0e181e,
    bankTint: 0xaea99a,
    farBankDistZ: -66,
    hillColor: 0x29393d,
    hillHeightScale: 0.64,
    hillSpreadZ: -102,
    currentSpeed: 0.032,
    waveAmp: 0.62,
    fogBias: -0.0012,
    farReedZ: -34.5,
    reedColor: 0x435634,
    reedCount: 70,
    canopyColor: 0x243829,
    leafColor: 0x344e32,
    reflectShoreHex: '#162328',
    mistTintHex: '#c9cfd1',
    mistHeight: 3.4,
    landmarkCenterZ: -52,
    landmarkHeight: 1.4,
  },
  takungan_landasan: {
    waterBaseHex: '#253c37',
    bedColor: 0x171913,
    bankTint: 0x918c84,
    farBankDistZ: -52,
    hillColor: 0x2d332e,
    hillHeightScale: 0.68,
    hillSpreadZ: -82,
    currentSpeed: 0.009,
    waveAmp: 0.24,
    fogBias: 0.0022,
    farReedZ: -22.8,
    reedColor: 0x575b34,
    reedCount: 185,
    canopyColor: 0x263623,
    leafColor: 0x364729,
    reflectShoreHex: '#1b201c',
    mistTintHex: '#c9c6b6',
    mistHeight: 2.9,
    landmarkCenterZ: -41,
    landmarkHeight: 1.15,
  },
  lubuk_reba_lama: {
    waterBaseHex: '#3d331f',
    bedColor: 0x1a130b,
    bankTint: 0x7e8f6d,
    farBankDistZ: -50,
    hillColor: 0x1a2e1e,
    hillHeightScale: 1.0,
    hillSpreadZ: -74,
    currentSpeed: 0.132,
    waveAmp: 1.18,
    fogBias: 0.0036,
    farReedZ: -21.5,
    reedColor: 0x335226,
    reedCount: 155,
    canopyColor: 0x19331c,
    leafColor: 0x284722,
    reflectShoreHex: '#172013',
    mistTintHex: '#c8c3a5',
    mistHeight: 3.3,
    landmarkCenterZ: -40,
    landmarkHeight: 1.35,
  },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashLocationId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Procedural soft radial mist cloud sprite texture (zero external requests). */
function createMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  const blobs = [
    [128, 72, 110, 44, 0.38],
    [68, 78, 68, 34, 0.28],
    [186, 76, 74, 36, 0.3],
    [126, 56, 78, 28, 0.24],
  ];
  for (const [bx, by, rx, ry, a] of blobs) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
    g.addColorStop(0, `rgba(255, 252, 240, ${a})`);
    g.addColorStop(0.55, `rgba(240, 236, 222, ${a * 0.42})`);
    g.addColorStop(1, 'rgba(240, 236, 222, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFishingEnvironment(
  locationId: string = 'sungai_kinta',
  anisotropy = 4
): EnvironmentHandle {
  const safeId = LOCATION_PROFILES[locationId] ? locationId : 'sungai_kinta';
  const profile = LOCATION_PROFILES[safeId];
  const rand = mulberry32(hashLocationId(safeId));

  const group = new THREE.Group();
  const bankTex = createTerrainBankTexture(anisotropy);
  const rockTex = createRockTexture(anisotropy);
  const barkTex = createBarkTexture(anisotropy);
  const wood = createWoodPlankTexture(anisotropy);
  const waterNormal = createWaterNormalTexture(anisotropy);
  const mistTex = createMistTexture();

  const obstacles: LineObstacle[] = [];
  const glowingWindows: THREE.MeshStandardMaterial[] = [];
  const floatingProps: { mesh: THREE.Object3D; baseY: number; phase: number; amp: number }[] = [];
  const beaconLights: THREE.MeshStandardMaterial[] = [];
  const mistPlanes: { mesh: THREE.Mesh; baseX: number; baseOpacity: number; speed: number; phase: number }[] = [];

  let currentQuality: VisualQuality = 'high';
  let currentWeather: WeatherType = 'clear';
  let currentTimeOfDay: TimeOfDay = 'afternoon';

  const registerMeshCapsule = (
    mesh: THREE.Mesh,
    halfLen: number,
    radius: number,
    id: string,
    label: string,
    kind: 'log' | 'post' | 'branch' | 'prop'
  ) => {
    mesh.updateMatrixWorld(true);
    const localA = new THREE.Vector3(0, -halfLen, 0).applyMatrix4(mesh.matrixWorld);
    const localB = new THREE.Vector3(0, halfLen, 0).applyMatrix4(mesh.matrixWorld);
    obstacles.push({
      id,
      label,
      kind,
      shape: 'capsule',
      ax: localA.x,
      ay: localA.y,
      az: localA.z,
      bx: localB.x,
      by: localB.y,
      bz: localB.z,
      radius,
    });
  };

  // ---- ATMOSPHERIC SKY DOME (Golden-hour / soft overcast gradient + drifting clouds + sun glow) ----
  const skyUniforms = {
    uZenithColor: { value: new THREE.Color('#3b4c57') },
    uHorizonColor: { value: new THREE.Color('#d1c29b') },
    uGlowColor: { value: new THREE.Color('#ffda96') },
    uCloudColor: { value: new THREE.Color('#ebe2cb') },
    uSunDir: { value: new THREE.Vector3(-0.22, 0.22, -0.95).normalize() },
    uCloudDensity: { value: 0.45 },
    uSunIntensity: { value: 1.0 },
    uTime: { value: 0 },
  };
  const skyGeo = new THREE.SphereGeometry(165, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGlowColor;
      uniform vec3 uCloudColor;
      uniform vec3 uSunDir;
      uniform float uCloudDensity;
      uniform float uSunIntensity;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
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
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Smooth atmospheric gradient from misty warm horizon up to deep moody sky
        float grad = pow(h, 0.58);
        vec3 col = mix(uHorizonColor, uZenithColor, grad);

        // Soft sunlit scatter band near horizon
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float horizonGlow = exp(-abs(dir.y) * 5.2) * (0.35 + 0.65 * pow(sunDot, 2.2));
        col += uGlowColor * horizonGlow * 0.42 * uSunIntensity;

        // Soft feathered sun disc & halo
        float disc = smoothstep(0.9965, 0.9992, sunDot);
        float halo = pow(sunDot, 28.0) * 0.48;
        col += uGlowColor * (halo + disc * 1.15) * uSunIntensity;

        // Procedural soft layered overcast cloud ribbons
        if (dir.y > 0.01) {
          vec2 cuv = dir.xz / (dir.y + 0.24) * 1.15;
          float n1 = vnoise(cuv + vec2(uTime * 0.012, uTime * 0.005));
          float n2 = vnoise(cuv * 2.3 - vec2(uTime * 0.018, 0.0));
          float clouds = smoothstep(0.32, 0.86, n1 * 0.68 + n2 * 0.32);
          float fadeEdge = smoothstep(0.01, 0.14, dir.y) * smoothstep(0.98, 0.35, dir.y);
          vec3 cLit = mix(uCloudColor * 0.82, uGlowColor * 1.05, pow(sunDot, 3.0) * 0.55);
          col = mix(col, cLit, clouds * uCloudDensity * fadeEdge * 0.62);
        }

        // Subtle mist darkening below horizon
        if (dir.y < 0.0) {
          col = mix(uHorizonColor * 0.78, vec3(0.08, 0.1, 0.09), clamp(-dir.y * 4.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  group.add(skyDome);

  // ---- ATMOSPHERIC REFLECTIVE WATER SHADER ----
  const baseWaterColor = new THREE.Color(profile.waterBaseHex);
  const waterUniforms = {
    uTime: { value: 0 },
    uColor: { value: baseWaterColor.clone() },
    uDeepColor: { value: baseWaterColor.clone().multiplyScalar(0.45) },
  };

  const waterShaderUniforms = {
    uTime: waterUniforms.uTime,
    uBaseColor: waterUniforms.uColor,
    uDeepColor: waterUniforms.uDeepColor,
    uSkyZenith: skyUniforms.uZenithColor,
    uSkyHorizon: skyUniforms.uHorizonColor,
    uSunColor: skyUniforms.uGlowColor,
    uSunDir: skyUniforms.uSunDir,
    uSunIntensity: skyUniforms.uSunIntensity,
    uShoreReflectColor: { value: new THREE.Color(profile.reflectShoreHex) },
    uFogColor: { value: new THREE.Color('#c8bea2') },
    uFogDensity: { value: 0.013 },
    uWaveAmp: { value: profile.waveAmp },
    uCurrentSpeed: { value: profile.currentSpeed },
    uFarShoreZ: { value: profile.farReedZ },
    uQuality: { value: 2.0 }, // 0=low, 1=med, 2=high
    uRainRipples: { value: 0.0 },
  };

  const waterGeo = new THREE.PlaneGeometry(190, 150, 72, 56);
  waterGeo.rotateX(-Math.PI / 2);

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterShaderUniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      uniform float uWaveAmp;
      uniform float uCurrentSpeed;
      varying vec3 vWorldPos;
      varying vec3 vViewPos;
      varying float vWaveH;

      void main() {
        vec3 p = position;
        float flow = uTime * (0.85 + uCurrentSpeed * 6.0);
        float w1 = sin((p.x * 0.42) + flow) * 0.032 * uWaveAmp;
        float w2 = cos((p.z * 0.56) - uTime * 0.9) * 0.024 * uWaveAmp;
        float w3 = sin(((p.x + p.z) * 0.85) + uTime * 1.9) * 0.012 * uWaveAmp;
        p.y += w1 + w2 + w3;
        vWaveH = w1 + w2 + w3;

        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uSunIntensity;
      uniform vec3 uShoreReflectColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uWaveAmp;
      uniform float uCurrentSpeed;
      uniform float uFarShoreZ;
      uniform float uQuality;
      uniform float uRainRipples;

      varying vec3 vWorldPos;
      varying vec3 vViewPos;
      varying float vWaveH;

      void main() {
        vec2 wp = vWorldPos.xz;
        float t = uTime;
        float drift = t * (0.35 + uCurrentSpeed * 8.5);

        // Multi-scale analytical ripple slope for crisp glassy lake reflections
        float nx = 0.0;
        float nz = 0.0;
        float amp = 0.026 + uWaveAmp * 0.036;

        nx += cos(wp.x * 0.55 + drift * 0.9 + sin(wp.y * 0.35) * 1.4) * amp;
        nz += sin(wp.y * 1.35 - t * 1.15 + wp.x * 0.25) * amp * 1.15;

        if (uQuality >= 0.9) {
          nx += cos(wp.x * 1.65 - drift * 1.35 + wp.y * 0.95) * amp * 0.45;
          nz += sin(wp.y * 2.85 + t * 1.75 - wp.x * 0.65) * amp * 0.55;
        }
        if (uQuality >= 1.9) {
          nx += sin(wp.x * 4.2 + drift * 2.1 + wp.y * 3.4) * amp * 0.24;
          nz += cos(wp.y * 5.6 - t * 2.45 + wp.x * 1.8) * amp * 0.26;
        }

        // Subtle rain concentric shimmer texture
        if (uRainRipples > 0.01 && uQuality >= 0.9) {
          float r1 = sin(length(fract(wp * 0.28 + vec2(0.0, t * 0.08)) - 0.5) * 34.0 - t * 7.5);
          nx += r1 * 0.018 * uRainRipples;
          nz += r1 * 0.018 * uRainRipples;
        }

        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);

        // True Fresnel blend between deep lake volume & mirror reflection
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = mix(0.14, 0.94, pow(1.0 - ndotv, 3.35));

        // Sky dome reflection tint with golden horizon band
        float ry = clamp(R.y, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(ry, 0.55));
        float reflSunDot = max(dot(normalize(R), normalize(uSunDir)), 0.0);
        skyRefl += uSunColor * pow(reflSunDot, 3.5) * 0.42 * uSunIntensity;

        // Subtle mirrored dark shoreline silhouette reflection near far bank & edges
        float farDist = vWorldPos.z - uFarShoreZ;
        float treeLineProfile =
          6.5 +
          sin(wp.x * 0.14) * 3.4 +
          cos(wp.x * 0.37 + 1.2) * 2.2 +
          sin(wp.x * 0.72) * 1.1;
        float shoreMask = 1.0 - smoothstep(0.0, treeLineProfile + 8.5, farDist);
        float sideEdgeMask = smoothstep(8.0, 22.0, abs(wp.x)) * 0.55;
        float silhouetteRefl = clamp(shoreMask * 0.88 + sideEdgeMask * 0.42, 0.0, 0.92);

        // Darken lower bank reflection slightly, leaving golden reflection corridor down center
        vec3 reflCol = mix(skyRefl, uShoreReflectColor * (0.72 + uSunIntensity * 0.35), silhouetteRefl);

        // Base water depth darkening near deeper mid-channel
        float edgeDepth = clamp(smoothstep(-3.0, -14.0, vWorldPos.z), 0.0, 1.0);
        vec3 waterBody = mix(uBaseColor, uDeepColor, edgeDepth * 0.72);
        vec3 col = mix(waterBody, reflCol, fresnel);

        // Shimmering golden-amber specular sun path (benchmark lake sheen!)
        float specTight = pow(reflSunDot, uQuality >= 1.9 ? 110.0 : 64.0) * 1.45;
        float specBroad = pow(reflSunDot, 16.0) * 0.36;
        col += uSunColor * (specTight + specBroad) * uSunIntensity * (0.55 + fresnel * 0.65);

        // Subtle wave crest sparkle on higher quality
        if (uQuality >= 1.9) {
          col += vec3(0.18, 0.17, 0.12) * max(0.0, vWaveH * 10.0) * uSunIntensity * 0.28;
        }

        // Exponential distance mist blend so water melts into the horizon haze
        float dist = length(vViewPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.55));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));

        // Gently translucent only very close to the near shore/pier
        float alpha = mix(0.84, 0.98, smoothstep(-1.0, -9.0, vWorldPos.z));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, 0, -30);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Dark lake/river bed underneath water
  const bedGeo = new THREE.PlaneGeometry(190, 150);
  bedGeo.rotateX(-Math.PI / 2);
  const bedMat = new THREE.MeshStandardMaterial({ color: profile.bedColor, roughness: 1.0 });
  const bedMesh = new THREE.Mesh(bedGeo, bedMat);
  bedMesh.position.set(0, safeId === 'lombong_dolah' || safeId === 'lombong_kongsi' ? -2.6 : -1.8, -30);
  group.add(bedMesh);

  // ---- NEAR BANK (Player side, z > 1.2) ----
  const bankMat = new THREE.MeshStandardMaterial({
    map: bankTex,
    color: profile.bankTint,
    roughness: 0.96,
    metalness: 0.0,
  });

  const nearBankGeo = new THREE.PlaneGeometry(160, 48, 48, 16);
  nearBankGeo.rotateX(-Math.PI / 2);
  const nPos = nearBankGeo.attributes.position;
  for (let i = 0; i < nPos.count; i++) {
    const x = nPos.getX(i);
    const z = nPos.getZ(i);
    const bankSlope = THREE.MathUtils.smoothstep(z, -24, -14);
    const steepness = safeId === 'lombong_dolah' ? 2.2 : safeId === 'lombong_hasan' ? 1.0 : 1.55;
    const undulation = Math.sin(x * 0.14 + safeId.length) * 0.25 + Math.cos(x * 0.06 + z * 0.1) * 0.35;
    nPos.setY(i, -0.7 + bankSlope * steepness + Math.max(0, z + 10) * 0.08 + undulation * bankSlope);
  }
  nearBankGeo.computeVertexNormals();
  const nearBank = new THREE.Mesh(nearBankGeo, bankMat);
  nearBank.position.set(0, 0, 22);
  nearBank.receiveShadow = true;
  group.add(nearBank);

  // ---- FAR BANK & LAYERED HORIZON RIDGES ----
  const farBankGeo = new THREE.PlaneGeometry(190, 62, 64, 24);
  farBankGeo.rotateX(-Math.PI / 2);
  const fPos = farBankGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const z = fPos.getZ(i);
    const distFromWater = 31 - z;
    const slope = THREE.MathUtils.smoothstep(distFromWater, 0, safeId === 'lombong_dolah' ? 8 : 12);
    const farRise =
      safeId === 'lombong_dolah'
        ? 3.1
        : safeId === 'lombong_hasan'
          ? 1.15
          : safeId === 'takungan_landasan'
            ? 1.9
            : 1.65;
    const curveAmp = safeId === 'lombong_kongsi' ? 3.2 : safeId === 'takungan_landasan' ? 0.5 : 1.8;
    const bankCurve = Math.sin(x * 0.05 + hashLocationId(safeId) * 0.001) * curveAmp;
    const hills =
      Math.max(0, distFromWater - 12) * (safeId === 'lombong_dolah' ? 0.28 : 0.18) +
      (Math.sin(x * 0.09) * 1.4 + Math.cos(x * 0.045) * 2.2) * slope;
    fPos.setZ(i, z + bankCurve);
    fPos.setY(i, -0.6 + slope * farRise + hills * 0.45);
  }
  farBankGeo.computeVertexNormals();
  const farBank = new THREE.Mesh(farBankGeo, bankMat);
  farBank.position.set(0, 0, profile.farBankDistZ);
  farBank.receiveShadow = true;
  group.add(farBank);

  // Two layered atmospheric mountain/jungle ridge lines fading into mist
  const nearHillMat = new THREE.MeshStandardMaterial({
    color: profile.hillColor,
    roughness: 1.0,
    metalness: 0.0,
  });
  const farHillMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(profile.hillColor).lerp(new THREE.Color(profile.mistTintHex), 0.36),
    roughness: 1.0,
    metalness: 0.0,
  });
  const hillCount = safeId === 'lombong_kongsi' ? 8 : 6;
  for (let i = 0; i < hillCount; i++) {
    const r = 18 + (i % 3) * 11;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, 15 + (i % 3) * 8, 9), nearHillMat);
    hill.scale.set(1.65, profile.hillHeightScale, 0.9);
    const span = hillCount === 8 ? 164 : 144;
    hill.position.set(-span / 2 + i * (span / (hillCount - 1)), 3.6, profile.hillSpreadZ - (i % 2) * 10);
    group.add(hill);

    // Deeper misty ridge behind
    const backHill = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, 22 + (i % 2) * 9, 8), farHillMat);
    backHill.scale.set(1.85, profile.hillHeightScale * 1.15, 0.95);
    backHill.position.set(-span / 2 + i * (span / (hillCount - 1)) + 12, 5.8, profile.hillSpreadZ - 26 - (i % 3) * 8);
    group.add(backHill);
  }

  // ---- SHARED MATERIALS ----
  const deckMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.02,
  });
  const postMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb09464, roughness: 0.95 });
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.92, metalness: 0.02 });
  const hRoofMat = new THREE.MeshStandardMaterial({ color: 0x4b5154, roughness: 0.65, metalness: 0.35 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: profile.leafColor,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const canopyMat = new THREE.MeshStandardMaterial({ color: profile.canopyColor, roughness: 0.92 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2d20, roughness: 0.96 });
  const silhouetteMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(profile.hillColor).multiplyScalar(0.68),
    roughness: 0.96,
    metalness: 0.08,
  });
  const distantSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(profile.hillColor).multiplyScalar(0.62),
    roughness: 0.72,
    metalness: 0.45,
  });

  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _s = new THREE.Vector3();
  const _p = new THREE.Vector3();
  const _col = new THREE.Color();

  // ---- HELPER BUILDERS ----
  const frondGeo = new THREE.PlaneGeometry(0.65, 3.8, 2, 6);
  const frPos = frondGeo.attributes.position;
  for (let i = 0; i < frPos.count; i++) {
    const y = frPos.getY(i);
    const t = (y + 1.9) / 3.8;
    frPos.setZ(i, -Math.pow(t, 1.9) * 1.45);
  }
  frondGeo.computeVertexNormals();

  const createCoconutPalm = (x: number, y: number, z: number, height: number, lean: number) => {
    const palm = new THREE.Group();
    palm.position.set(x, y, z);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.45, height * 0.55, 0.2),
      new THREE.Vector3(lean, height, 0.4)
    );
    const trunk = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 10, 0.2, 8, false),
      postMat
    );
    trunk.castShadow = true;
    palm.add(trunk);
    const top = curve.getPoint(1);
    const crown = new THREE.Group();
    crown.position.copy(top);
    for (let f = 0; f < 9; f++) {
      const frond = new THREE.Mesh(frondGeo, leafMat);
      frond.rotation.y = (f / 9) * Math.PI * 2;
      frond.rotation.x = 1.15 + (f % 2) * 0.24;
      frond.castShadow = true;
      crown.add(frond);
    }
    palm.add(crown);
    return palm;
  };

  const createKampungHouse = (
    x: number,
    y: number,
    z: number,
    rotY = 0,
    scale = 1,
    wallHex = 0x5c422c,
    roofHex = 0x4b5154,
    withPorch = false
  ) => {
    const house = new THREE.Group();
    house.position.set(x, y, z);
    house.rotation.y = rotY;
    house.scale.setScalar(scale);

    const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.9 });
    const roofM = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.62, metalness: 0.35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.5, 4.4), wallMat);
    body.position.y = 2.15;
    body.castShadow = true;
    house.add(body);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0xf4c97a,
      emissive: 0xde9e3b,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    });
    glowingWindows.push(winMat);
    for (const wx of [-1.7, 0.4, 2.1]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.72), winMat);
      win.position.set(wx, 2.25, 2.22);
      house.add(win);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 1.85, 4), roofM);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.22, 1, 0.88);
    roof.position.y = 4.25;
    house.add(roof);

    for (const sx of [-2.8, 0, 2.8]) {
      for (const sz of [-1.8, 1.8]) {
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6), wallMat);
        stilt.position.set(sx, 0.4, sz);
        house.add(stilt);
      }
    }

    if (withPorch) {
      const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.18, 1.8), deckMat);
      porchFloor.position.set(0, 0.92, 3.0);
      house.add(porchFloor);
      const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.12, 2.0), roofM);
      porchRoof.position.set(0, 2.75, 2.95);
      porchRoof.rotation.x = 0.2;
      house.add(porchRoof);
      for (const px of [-3.0, 0, 3.0]) {
        const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.85, 6), wallMat);
        pp.position.set(px, 1.82, 3.72);
        house.add(pp);
      }
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), winMat);
      lantern.position.set(0, 2.48, 3.6);
      house.add(lantern);
    }
    return house;
  };

  const createSampan = (x: number, y: number, z: number, rotY: number, hullHex: number, obsId: string, label: string) => {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.42, 1.05),
      new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.85 })
    );
    hull.scale.set(1, 0.85, 0.92);
    boat.add(hull);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.86), deckMat);
    bench.position.set(-0.3, 0.14, 0);
    boat.add(bench);
    const bowTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.22, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x313638, roughness: 0.7 })
    );
    bowTrim.position.set(1.55, 0.16, 0);
    boat.add(bowTrim);
    boat.position.set(x, y, z);
    boat.rotation.y = rotY;
    group.add(boat);
    floatingProps.push({ mesh: boat, baseY: y, phase: rand() * Math.PI * 2, amp: 0.04 });
    obstacles.push({
      id: obsId,
      label,
      kind: 'prop',
      shape: 'capsule',
      ax: x - Math.cos(rotY) * 1.45,
      ay: y + 0.05,
      az: z + Math.sin(rotY) * 1.45,
      bx: x + Math.cos(rotY) * 1.45,
      by: y + 0.05,
      bz: z - Math.sin(rotY) * 1.45,
      radius: 0.65,
    });
  };

  const addInstancedRocks = (
    rockPositions: [number, number, number, number, number, number][],
    label: string,
    hue = 0.11,
    sat = 0.05
  ) => {
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockPositions.length);
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;
    rockPositions.forEach(([x, y, z, sx, sy, sz], i) => {
      _p.set(x, y, z);
      _e.set(i * 0.4, i * 1.1, i * 0.25);
      _q.setFromEuler(_e);
      _s.set(sx, sy, sz);
      _m.compose(_p, _q, _s);
      rockInst.setMatrixAt(i, _m);
      _col.setHSL(hue, sat, 0.78 + (i % 4) * 0.05);
      rockInst.setColorAt(i, _col);
      obstacles.push({
        id: `${safeId}_rock_${i}`,
        label,
        kind: 'rock',
        shape: 'sphere',
        cx: x,
        cy: y,
        cz: z,
        radius: Math.max(sx, sz) * 0.88 + 0.08,
      });
    });
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    rockInst.computeBoundingSphere();
    group.add(rockInst);
  };

  const addRebaLog = (
    x: number,
    y: number,
    z: number,
    rot: [number, number, number],
    len: number,
    rTop: number,
    rBot: number,
    idPrefix: string,
    label: string,
    branches: number
  ) => {
    const rebaMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.94, color: 0x564532 });
    const log = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 10), rebaMat);
    log.rotation.set(rot[0], rot[1], rot[2]);
    log.position.set(x, y, z);
    log.castShadow = true;
    group.add(log);
    registerMeshCapsule(log, len * 0.49, Math.max(rTop, rBot) + 0.04, `${idPrefix}_main`, label, 'log');
    for (let i = 0; i < branches; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.095, 2.3, 7), rebaMat);
      b.rotation.set(0.25 + i * 0.28, i * 0.75, 0.55 - i * 0.35);
      b.position.set(x + (i - branches / 2) * 0.95, y + 0.22 + (i % 2) * 0.25, z + (i % 2 === 0 ? -0.3 : 0.45));
      group.add(b);
      registerMeshCapsule(b, 1.05, 0.14, `${idPrefix}_br_${i}`, 'Reba Branch', 'branch');
    }
  };

  // ---- DISTANT SILHOUETTE LANDMARK BUILDER (vast cinematic depth haze!) ----
  const landmarkGroup = new THREE.Group();
  const buildMiningTower = (x: number, y: number, z: number, scale = 1) => {
    const tower = new THREE.Group();
    tower.position.set(x, y, z);
    tower.scale.setScalar(scale);

    // Craggy earthen mound footing
    const mound = new THREE.Mesh(new THREE.ConeGeometry(8.5, 5.2, 9), silhouetteMat);
    mound.scale.set(1.5, 0.9, 1.0);
    mound.position.y = 2.0;
    tower.add(mound);

    // Timber A-frame dredge tower rising into sky haze
    const core = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.2, 4.2), silhouetteMat);
    core.position.set(0, 6.2, 0);
    tower.add(core);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 3.2), silhouetteMat);
    upper.position.set(-0.4, 11.4, 0.2);
    tower.add(upper);

    // Slanted chute / tin dredge boom arm
    const boom = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.95, 0.95), distantSteelMat);
    boom.position.set(4.8, 9.2, 0.3);
    boom.rotation.z = 0.24;
    tower.add(boom);
    const hoist = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 0.55), distantSteelMat);
    hoist.position.set(1.2, 13.6, 0);
    hoist.rotation.z = -0.32;
    tower.add(hoist);

    // Pitched tin shed roof silhouette
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 4), silhouetteMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(-0.4, 14.8, 0.2);
    tower.add(cap);

    // Faint warm work-lantern dot visible at dusk/night
    const dotMat = new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: 0xe69e3a,
      emissiveIntensity: 0.9,
    });
    beaconLights.push(dotMat);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), dotMat);
    dot.position.set(0.6, 8.8, 2.2);
    tower.add(dot);

    return tower;
  };

  if (safeId === 'lombong_dolah') {
    // Iconic old mining tower silhouette dead-ahead through mist (benchmark mood!)
    landmarkGroup.add(buildMiningTower(3.5, 0.4, -39.5, 1.15));
  } else if (safeId === 'lombong_kongsi') {
    // Huge distant iron dredge truss + silo on wide horizon
    landmarkGroup.add(buildMiningTower(11.5, 0.2, -52.5, 1.32));
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 9.2, 12), distantSteelMat);
    silo.position.set(-14.0, 4.6, -54.0);
    landmarkGroup.add(silo);
  } else if (safeId === 'takungan_landasan') {
    // Distant steel truss railway bridge silhouette vanishing in mist
    const deck = new THREE.Mesh(new THREE.BoxGeometry(58, 1.1, 3.2), distantSteelMat);
    deck.position.set(0, 6.2, -45.5);
    landmarkGroup.add(deck);
    for (let i = -24; i <= 24; i += 6) {
      const diag = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 0.45), distantSteelMat);
      diag.position.set(i, 8.8, -44.2);
      diag.rotation.z = i % 12 === 0 ? 0.55 : -0.55;
      landmarkGroup.add(diag);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(58, 0.55, 2.4), distantSteelMat);
    topBeam.position.set(0, 10.6, -45.5);
    landmarkGroup.add(topBeam);
    for (const px of [-20, 0, 20]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.9, 7.2, 2.8), silhouetteMat);
      pier.position.set(px, 3.0, -45.5);
      landmarkGroup.add(pier);
    }
  } else if (safeId === 'lombong_teratai') {
    // Distant mosque dome & kampung rooflines peeking through soft mist
    const domeBase = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 6.2), silhouetteMat);
    domeBase.position.set(-14.5, 3.6, -44.0);
    landmarkGroup.add(domeBase);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 14, 10), silhouetteMat);
    dome.position.set(-14.5, 6.4, -44.0);
    landmarkGroup.add(dome);
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 12.5, 8), silhouetteMat);
    minaret.position.set(-8.6, 7.2, -44.0);
    landmarkGroup.add(minaret);
  } else if (safeId === 'lubuk_reba_lama') {
    // Dramatic misty limestone karst pinnacles towering over jungle river bend
    for (const [kx, kh, kr, kz] of [
      [-18, 22, 9.5, -48], [6, 26, 11.0, -52], [24, 19, 8.8, -46],
    ]) {
      const karst = new THREE.Mesh(new THREE.ConeGeometry(kr, kh, 7), silhouetteMat);
      karst.scale.set(1.25, 1.0, 0.9);
      karst.position.set(kx, kh * 0.44, kz);
      landmarkGroup.add(karst);
    }
  } else {
    // Subtle distant village rooflines + timber jetty outline for river & pond spots
    for (const [vx, vz, vs] of [[-18, -45, 0.85], [-4, -47, 1.0], [18, -46, 0.9]]) {
      const vh = new THREE.Group();
      vh.position.set(vx, 2.0, vz);
      vh.scale.setScalar(vs);
      const b = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 3.6), silhouetteMat);
      b.position.y = 1.4;
      vh.add(b);
      const r = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.1, 4), silhouetteMat);
      r.rotation.y = Math.PI / 4;
      r.position.y = 3.8;
      vh.add(r);
      landmarkGroup.add(vh);
    }
    const farPier = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 2.2), silhouetteMat);
    farPier.position.set(4.5, 0.72, profile.farReedZ - 0.5);
    landmarkGroup.add(farPier);
  }
  group.add(landmarkGroup);

  // ---- LAYERED DRIFTING SHORELINE MIST RIBBONS ----
  const mistBaseMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    color: new THREE.Color(profile.mistTintHex),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    fog: false,
  });
  const mistConfigs: [number, number, number, number, number, number][] = [
    [-22, profile.mistHeight, profile.farReedZ - 3.5, 42, 8.8, 0.36],
    [12, profile.mistHeight + 0.6, profile.farReedZ - 5.5, 46, 9.6, 0.42],
    [-4, profile.mistHeight + 1.8, profile.farReedZ - 14.0, 62, 13.5, 0.48],
    [28, profile.mistHeight + 0.4, profile.farReedZ - 4.0, 38, 8.2, 0.32],
    [-34, profile.mistHeight + 1.2, profile.farReedZ - 9.0, 44, 10.2, 0.35],
  ];
  mistConfigs.forEach(([mx, my, mz, mw, mh, op], i) => {
    const mat = mistBaseMat.clone();
    mat.opacity = op;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), mat);
    plane.position.set(mx, my, mz);
    group.add(plane);
    mistPlanes.push({
      mesh: plane,
      baseX: mx,
      baseOpacity: op,
      speed: 0.16 + (i % 3) * 0.08,
      phase: i * 1.4,
    });
  });

  // ---- DENSE BACKGROUND CONIFER / TROPICAL SILHOUETTE TREE WALL ----
  const pineGeo = new THREE.ConeGeometry(2.2, 8.5, 7);
  const pineCount = 46;
  const pineInst = new THREE.InstancedMesh(pineGeo, silhouetteMat, pineCount);
  for (let i = 0; i < pineCount; i++) {
    const px = -64 + (i / (pineCount - 1)) * 128 + (rand() - 0.5) * 4;
    // Slight scenic framing gap in dead center so landmark silhouettes & lake mist shine through
    const centerGap = Math.abs(px) < 6 ? -8 : 0;
    const pz = profile.farReedZ - 7.5 - rand() * 14 + centerGap;
    const sy = 0.85 + rand() * 1.15;
    const sx = 0.85 + rand() * 0.65;
    _p.set(px, sy * 3.8 + 0.3, pz);
    _e.set(0, rand() * Math.PI * 2, 0);
    _q.setFromEuler(_e);
    _s.set(sx, sy, sx);
    _m.compose(_p, _q, _s);
    pineInst.setMatrixAt(i, _m);
  }
  pineInst.instanceMatrix.needsUpdate = true;
  group.add(pineInst);

  // ---- CASTING PLATFORM / JETTY (top ALWAYS flush at y = 0.65!) ----
  const jettyGroup = new THREE.Group();
  const buildStandardPlatform = (
    width: number,
    depth: number,
    centerZ: number,
    mat: THREE.Material,
    trimColor?: number,
    postCoords?: number[]
  ) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, depth), mat);
    deck.position.set(0, 0.57, centerZ);
    deck.castShadow = true;
    deck.receiveShadow = true;
    jettyGroup.add(deck);

    const beamMat = trimColor
      ? new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.85 })
      : postMat;
    const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.14, 0.14), beamMat);
    frontBeam.position.set(0, 0.55, centerZ - depth / 2 + 0.02);
    jettyGroup.add(frontBeam);

    const xs = postCoords ?? [-width * 0.46, -width * 0.23, 0, width * 0.23, width * 0.46];
    const fz = centerZ - depth / 2 + 0.22;
    const bz = centerZ + depth / 2 - 0.3;
    for (const px of xs) {
      for (const pz of [fz, bz]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 2.35, 10), postMat);
        post.position.set(px, -0.45, pz);
        post.castShadow = true;
        post.receiveShadow = true;
        jettyGroup.add(post);
        if (pz < centerZ) {
          obstacles.push({
            id: `${safeId}_piling_${px.toFixed(1)}`,
            label: 'Jetty Piling',
            kind: 'post',
            shape: 'capsule',
            ax: px,
            ay: -1.8,
            az: pz,
            bx: px,
            by: Math.abs(px) > width * 0.4 ? 1.07 : 0.72,
            bz: pz,
            radius: 0.16,
          });
        }
      }
    }
    for (const px of [xs[0], xs[xs.length - 1]]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 10), postMat);
      cap.position.set(px, 0.86, fz);
      cap.castShadow = true;
      jettyGroup.add(cap);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 16), ropeMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(px, 0.82, fz);
      jettyGroup.add(coil);
    }
  };

  const addCommonDeckProps = (leftX = -3.45, rightX = 3.4) => {
    const tackleBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.28, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x384d3b, roughness: 0.55, metalness: 0.12 })
    );
    tackleBox.position.set(leftX, 0.79, 2.25);
    tackleBox.rotation.y = 0.28;
    tackleBox.castShadow = true;
    jettyGroup.add(tackleBox);
    const tackleLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.055, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x222923, roughness: 0.45, metalness: 0.2 })
    );
    tackleLid.position.set(leftX, 0.955, 2.25);
    tackleLid.rotation.y = 0.28;
    jettyGroup.add(tackleLid);

    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.13, 0.32, 14),
      new THREE.MeshStandardMaterial({ color: 0x5c6469, roughness: 0.5, metalness: 0.35 })
    );
    bucket.position.set(rightX, 0.81, 2.0);
    bucket.castShadow = true;
    jettyGroup.add(bucket);
  };

  // =========================================================================
  // LOCATION-SPECIFIC 3D PLATFORMS, FOREGROUND PROPS & OBSTACLES
  // =========================================================================
  if (safeId === 'sungai_kinta') {
    buildStandardPlatform(9.6, 4.2, 1.8, deckMat);
    addCommonDeckProps(-3.45, 3.4);

    const chairSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.04, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x454f44, roughness: 0.9 })
    );
    chairSeat.position.set(3.6, 1.04, 2.85);
    chairSeat.rotation.y = -0.35;
    jettyGroup.add(chairSeat);
    const chairFrame = new THREE.MeshStandardMaterial({ color: 0x262928, metalness: 0.7, roughness: 0.4 });
    for (const [lx, lz] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6), chairFrame);
      leg.position.set(3.6 + lx, 0.84, 2.85 + lz);
      jettyGroup.add(leg);
    }

    addRebaLog(-8.6, 0.18, -9.2, [0.18, 0.35, 1.32], 6.2, 0.24, 0.34, 'kinta_reba', 'Fallen Log', 4);
    addInstancedRocks(
      [
        [-6.2, 0.15, -1.6, 1.1, 0.62, 0.9], [-7.8, 0.3, -2.5, 1.4, 0.78, 1.2],
        [6.4, 0.12, -1.2, 1.25, 0.55, 1.0], [8.2, 0.28, -3.1, 1.5, 0.75, 1.1],
        [-11.4, 0.4, -22, 2.1, 1.1, 1.5], [13.5, 0.25, -24, 2.4, 1.25, 1.7],
        [2.1, 0.05, -26.5, 1.6, 0.65, 1.3], [-16.2, 0.2, -11.5, 1.8, 0.8, 1.3],
        [15.8, 0.15, -14.2, 1.5, 0.7, 1.2], [-5.0, 0.48, 3.2, 0.9, 0.52, 0.8],
        [5.8, 0.45, 3.1, 1.0, 0.55, 0.85], [-21, 0.25, -24.5, 2.8, 1.3, 1.9],
        [23, 0.3, -26, 3.1, 1.4, 2.2],
      ],
      'River Boulder'
    );
    group.add(createKampungHouse(8.5, 1.15, -34.5, 0.18));
    createSampan(-14.5, 0.14, -22.8, 0.25, 0x4f3a27, 'kinta_sampan', 'Wooden Sampan');
  } else if (safeId === 'lombong_dolah') {
    const darkDeckMat = deckMat.clone();
    darkDeckMat.color.setHex(0x8d8274);
    buildStandardPlatform(8.4, 4.4, 1.7, darkDeckMat, 0x3b3530, [-3.9, -1.9, 0, 1.9, 3.9]);
    addCommonDeckProps(-3.1, 3.1);

    const rustMat = new THREE.MeshStandardMaterial({ color: 0x5d4336, roughness: 0.78, metalness: 0.55 });
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 14), rustMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(3.65, 0.93, 2.75);
    jettyGroup.add(drum);
    const drumStand = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.26, 0.32), rustMat);
    drumStand.position.set(3.65, 0.78, 2.75);
    jettyGroup.add(drumStand);

    const pilingCoords: [number, number, number, number][] = [
      [-5.8, -11.2, 2.2, 0.12], [-5.0, -12.1, 1.7, -0.08], [-4.1, -11.4, 2.6, 0.05],
      [7.4, -15.5, 2.8, -0.1], [8.3, -15.1, 1.9, 0.14], [1.4, -20.8, 1.5, -0.06],
    ];
    pilingCoords.forEach(([px, pz, h, lean], i) => {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, h + 1.8, 9), postMat);
      pile.position.set(px, h * 0.35 - 0.35, pz);
      pile.rotation.z = lean;
      pile.castShadow = true;
      group.add(pile);
      registerMeshCapsule(pile, (h + 1.8) * 0.48, 0.26, `dolah_pile_${i}`, 'Old Mine Piling', 'post');
    });

    addRebaLog(-9.6, 0.9, -18.5, [0.15, 0.4, 0.25], 5.6, 0.14, 0.36, 'dolah_snag_l', 'Dead Snag', 3);
    addRebaLog(10.8, 0.45, -8.8, [-0.12, -0.5, 1.08], 5.8, 0.18, 0.32, 'dolah_snag_r', 'Sunken Timber', 3);

    addInstancedRocks(
      [
        [-8.2, 0.35, -3.5, 1.9, 1.2, 1.4], [8.4, 0.4, -3.8, 2.2, 1.35, 1.6],
        [-14.5, 0.6, -21.0, 3.2, 1.9, 2.3], [14.8, 0.55, -21.5, 3.5, 2.0, 2.4],
        [0.4, 0.25, -25.2, 2.4, 1.25, 1.7], [-12.0, 0.18, -11.8, 1.8, 0.9, 1.3],
        [12.6, 0.22, -13.0, 2.0, 1.0, 1.4], [-4.9, 0.4, 3.0, 1.2, 0.7, 1.0],
        [5.2, 0.42, 3.0, 1.3, 0.72, 1.0],
      ],
      'Quarry Boulder',
      0.06,
      0.16
    );

    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x704933, roughness: 0.95 });
    for (let i = 0; i < 6; i++) {
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(10 + (i % 2) * 5, 5.2 + (i % 3) * 1.6, 5), cliffMat);
      cliff.position.set(-28 + i * 11.5, 2.4, -31 - (i % 2) * 2.5);
      cliff.rotation.y = (rand() - 0.5) * 0.35;
      group.add(cliff);
    }
  } else if (safeId === 'lombong_hasan') {
    const plankMat = deckMat.clone();
    plankMat.color.setHex(0xb8a382);
    buildStandardPlatform(10.2, 4.1, 1.85, plankMat, 0x624e35);
    addCommonDeckProps(-3.8, 3.7);

    const pondok = new THREE.Group();
    pondok.position.set(11.8, 0.6, -29.2);
    pondok.rotation.y = -0.25;
    for (const px of [-2.0, 2.0]) {
      for (const pz of [-1.5, 1.5]) {
        const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.8, 8), postMat);
        pp.position.set(px, 1.4, pz);
        pondok.add(pp);
      }
    }
    const pFloor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 3.6), plankMat);
    pFloor.position.y = 0.45;
    pondok.add(pFloor);
    const pRoof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.65, 4), hRoofMat);
    pRoof.rotation.y = Math.PI / 4;
    pRoof.scale.set(1.25, 1, 1.0);
    pRoof.position.y = 3.55;
    pondok.add(pRoof);
    group.add(pondok);

    const fenceXs = [-16, -13.5, -11, -8.5, -6.2, 6.2, 8.5, 11, 13.5, 16];
    fenceXs.forEach((fx, i) => {
      const fz = fx < 0 ? -0.4 - (Math.abs(fx) % 3) * 0.4 : -0.6 - (Math.abs(fx) % 2) * 0.6;
      const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 1.6, 7), postMat);
      fp.position.set(fx, 0.55, fz);
      fp.rotation.z = (rand() - 0.5) * 0.12;
      group.add(fp);
      if (Math.abs(fx) < 10) {
        registerMeshCapsule(fp, 0.78, 0.13, `hasan_fence_${i}`, 'Fence Post', 'post');
      }
      if (i < fenceXs.length - 1 && Math.sign(fenceXs[i + 1]) === Math.sign(fx)) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.07), postMat);
        rail.position.set(fx + 1.25, 1.05, fz);
        group.add(rail);
      }
    });

    addInstancedRocks(
      [
        [-9.2, 0.08, -14.5, 2.2, 0.45, 1.5], [10.4, 0.06, -16.8, 2.4, 0.48, 1.6],
        [-15.0, 0.18, -24.0, 2.0, 0.8, 1.4], [16.0, 0.2, -25.5, 2.2, 0.9, 1.5],
        [-6.5, 0.22, -2.1, 1.1, 0.5, 0.9], [6.8, 0.2, -1.9, 1.2, 0.52, 1.0],
      ],
      'Rock Ledge',
      0.13,
      0.08
    );
  } else if (safeId === 'lombong_teratai') {
    const bambooMat = new THREE.MeshStandardMaterial({
      color: 0xc5aa72,
      map: wood.map,
      roughness: 0.76,
    });
    buildStandardPlatform(9.2, 4.1, 1.8, bambooMat, 0x9b824e);
    addCommonDeckProps(-3.3, 3.3);

    const bubu = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: 0xb99a5d, roughness: 0.92 })
    );
    bubu.rotation.z = Math.PI / 2;
    bubu.position.set(-3.75, 0.86, 1.25);
    bubu.rotation.y = 0.4;
    jettyGroup.add(bubu);

    group.add(createKampungHouse(2.4, 0.85, -27.2, 0.08, 1.12, 0x6b4b31, 0x5c3e33, true));

    const padGeo = new THREE.CircleGeometry(0.62, 14, 0.18, Math.PI * 1.84);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.65, side: THREE.DoubleSide });
    const padCount = 92;
    const padInst = new THREE.InstancedMesh(padGeo, padMat, padCount);
    const flowerPositions: [number, number, boolean][] = [];

    for (let i = 0; i < padCount; i++) {
      let px = 0;
      let pz = 0;
      const cluster = i % 4;
      if (cluster === 0) {
        px = -13 + rand() * 8.5;
        pz = -5.5 - rand() * 14.5;
      } else if (cluster === 1) {
        px = 4.5 + rand() * 10.5;
        pz = -6.0 - rand() * 15.0;
      } else if (cluster === 2) {
        px = -10 + rand() * 20;
        pz = -18.5 - rand() * 5.0;
      } else {
        px = (rand() - 0.5) * 14;
        pz = -9.5 - rand() * 8.0;
      }
      const sc = 0.68 + rand() * 0.72;
      _p.set(px, 0.045, pz);
      _e.set(0, rand() * Math.PI * 2, 0);
      _q.setFromEuler(_e);
      _s.set(sc, 1, sc);
      _m.compose(_p, _q, _s);
      padInst.setMatrixAt(i, _m);
      _col.setHSL(0.3 + (rand() - 0.5) * 0.05, 0.48, 0.34 + rand() * 0.14);
      padInst.setColorAt(i, _col);
      if (i % 4 === 0) {
        flowerPositions.push([px, pz, rand() > 0.35]);
      }
    }
    padInst.instanceMatrix.needsUpdate = true;
    if (padInst.instanceColor) padInst.instanceColor.needsUpdate = true;
    group.add(padInst);

    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xe688a8, roughness: 0.55 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.55 });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0xe5b842, roughness: 0.5 });
    const petalGeo = new THREE.ConeGeometry(0.18, 0.24, 6);
    petalGeo.rotateX(Math.PI);
    flowerPositions.forEach(([fx, fz, isPink]) => {
      const fl = new THREE.Group();
      fl.position.set(fx, 0.14, fz);
      const bloom = new THREE.Mesh(petalGeo, isPink ? pinkMat : creamMat);
      bloom.scale.set(1.2, 0.8, 1.2);
      fl.add(bloom);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), coreMat);
      core.position.y = 0.07;
      fl.add(core);
      group.add(fl);
    });

    addInstancedRocks(
      [
        [-8.0, 0.12, -2.5, 1.1, 0.5, 0.9], [8.5, 0.14, -2.8, 1.2, 0.55, 0.95],
        [-13.2, 0.2, -16.5, 1.6, 0.65, 1.2], [14.0, 0.18, -18.0, 1.5, 0.62, 1.1],
      ],
      'Mossy Stone',
      0.24,
      0.14
    );
  } else if (safeId === 'lombong_ngah_alip') {
    buildStandardPlatform(9.6, 4.2, 1.8, deckMat);
    addCommonDeckProps(-3.5, 2.8);

    const wakaf = new THREE.Group();
    wakaf.position.set(5.45, 0.58, 2.15);
    const wFloor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 2.6), deckMat);
    wFloor.position.y = 0.12;
    wakaf.add(wFloor);
    for (const wx of [-1.1, 1.1]) {
      for (const wz of [-1.1, 1.1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.45, 8), postMat);
        post.position.set(wx, 1.35, wz);
        post.castShadow = true;
        wakaf.add(post);
      }
    }
    const wRail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.22), deckMat);
    wRail.position.set(0, 0.72, 1.12);
    wakaf.add(wRail);
    const wRoof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.35, 4), new THREE.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.78 }));
    wRoof.rotation.y = Math.PI / 4;
    wRoof.position.y = 3.1;
    wakaf.add(wRoof);
    jettyGroup.add(wakaf);

    group.add(createKampungHouse(-11.8, 0.9, -32.2, 0.28, 0.96, 0x6b533b, 0x594238, true));
    group.add(createKampungHouse(11.4, 0.95, -33.5, -0.22, 1.0, 0x594d3b, 0x3f574b, false));

    const raft = new THREE.Group();
    const raftMat = new THREE.MeshStandardMaterial({ color: 0xc5aa6c, roughness: 0.85 });
    for (let i = -2; i <= 2; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.0, 7), raftMat);
      log.rotation.z = Math.PI / 2;
      log.position.z = i * 0.22;
      raft.add(log);
    }
    raft.position.set(12.2, 0.09, -20.5);
    raft.rotation.y = -0.35;
    group.add(raft);
    floatingProps.push({ mesh: raft, baseY: 0.09, phase: 0.8, amp: 0.03 });
    obstacles.push({
      id: 'ngah_alip_raft',
      label: 'Bamboo Raft',
      kind: 'prop',
      shape: 'capsule',
      ax: 12.2 - Math.cos(-0.35) * 1.4,
      ay: 0.12,
      az: -20.5 + Math.sin(-0.35) * 1.4,
      bx: 12.2 + Math.cos(-0.35) * 1.4,
      by: 0.12,
      bz: -20.5 - Math.sin(-0.35) * 1.4,
      radius: 0.65,
    });

    addInstancedRocks(
      [
        [-7.2, 0.1, -1.6, 0.95, 0.42, 0.8], [7.4, 0.12, -1.8, 1.0, 0.45, 0.85],
        [-15.5, 0.18, -22.5, 1.5, 0.55, 1.1], [17.0, 0.15, -24.0, 1.4, 0.5, 1.0],
      ],
      'Shore Stone',
      0.1,
      0.04
    );
  } else if (safeId === 'lombong_kongsi') {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x80878a, roughness: 0.86, metalness: 0.05 });
    buildStandardPlatform(11.4, 4.4, 1.75, concreteMat, 0x454b4f, [-5.1, -2.5, 0, 2.5, 5.1]);
    addCommonDeckProps(-4.4, 4.3);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.45, metalness: 0.72 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xffb84d,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    });
    beaconLights.push(lampMat);
    for (const sx of [-5.2, 5.2]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.65, 8), railMat);
      pole.position.set(sx, 1.95, -0.2);
      pole.castShadow = true;
      jettyGroup.add(pole);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), lampMat);
      lamp.position.set(sx, 3.28, -0.2);
      jettyGroup.add(lamp);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.34), railMat);
      panel.position.set(sx, 3.4, -0.2);
      jettyGroup.add(panel);
    }

    createSampan(-13.8, 0.14, -18.5, 0.38, 0x3b5f7a, 'kongsi_boat_l', 'Fishing Boat');
    createSampan(14.5, 0.14, -22.2, -0.25, 0x7b4538, 'kongsi_boat_r', 'Fishing Boat');

    const buoyGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xe66835, roughness: 0.35 });
    const buoyWhite = new THREE.MeshStandardMaterial({ color: 0xf0f2ee, roughness: 0.35 });
    const buoySpots: [number, number][] = [[-7.2, -13.5], [7.8, -14.8], [-2.5, -24.5], [9.8, -26.5]];
    buoySpots.forEach(([bx, bz], i) => {
      const bg = new THREE.Group();
      const bBody = new THREE.Mesh(buoyGeo, i % 2 === 0 ? buoyMat : buoyWhite);
      bBody.scale.set(1, 1.15, 1);
      bg.add(bBody);
      const bStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 12), i % 2 === 0 ? buoyWhite : buoyMat);
      bg.add(bStripe);
      bg.position.set(bx, 0.08, bz);
      group.add(bg);
      floatingProps.push({ mesh: bg, baseY: 0.08, phase: i * 1.4, amp: 0.06 });
      obstacles.push({
        id: `kongsi_buoy_${i}`,
        label: 'Marker Buoy',
        kind: 'prop',
        shape: 'sphere',
        cx: bx,
        cy: 0.1,
        cz: bz,
        radius: 0.45,
      });
    });

    const shed = new THREE.Group();
    shed.position.set(-18.5, 0.8, -36.5);
    const shedBody = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.5, 3.6), new THREE.MeshStandardMaterial({ color: 0x626b6e, roughness: 0.72, metalness: 0.25 }));
    shedBody.position.y = 1.25;
    shed.add(shedBody);
    const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 4.2), hRoofMat);
    shedRoof.position.y = 2.65;
    shedRoof.rotation.x = 0.12;
    shed.add(shedRoof);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.2, 8), railMat);
    pipe.rotation.x = 1.35;
    pipe.position.set(1.2, 0.2, 4.2);
    shed.add(pipe);
    group.add(shed);

    addInstancedRocks(
      [
        [-9.2, 0.18, -2.5, 1.4, 0.65, 1.1], [9.6, 0.2, -2.8, 1.5, 0.7, 1.2],
        [-20.5, 0.35, -31.5, 2.6, 1.2, 1.9], [21.5, 0.35, -32.0, 2.8, 1.3, 2.0],
      ],
      'Gravel Boulder',
      0.56,
      0.04
    );
  } else if (safeId === 'takungan_landasan') {
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x52453a, map: wood.map, roughness: 0.94 });
    buildStandardPlatform(8.8, 3.9, 1.85, tieMat, 0x3b3530);
    addCommonDeckProps(-3.2, 3.2);

    const railGroup = new THREE.Group();
    const ballastMat = new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.98 });
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(92, 1.15, 5.2), ballastMat);
    ballast.position.set(0, 1.05, -26.2);
    railGroup.add(ballast);

    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x423326, roughness: 0.95 });
    const sleeperGeo = new THREE.BoxGeometry(0.28, 0.14, 2.35);
    const sleeperCount = 62;
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    for (let i = 0; i < sleeperCount; i++) {
      _p.set(-44 + i * 1.45, 1.66, -26.2);
      _e.set(0, 0, 0);
      _q.setFromEuler(_e);
      _s.set(1, 1, 1);
      _m.compose(_p, _q, _s);
      sleeperInst.setMatrixAt(i, _m);
    }
    sleeperInst.instanceMatrix.needsUpdate = true;
    railGroup.add(sleeperInst);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa2a6, roughness: 0.32, metalness: 0.85 });
    for (const rz of [-25.55, -26.85]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(92, 0.14, 0.11), steelMat);
      rail.position.set(0, 1.79, rz);
      railGroup.add(rail);
    }

    const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.6, 8), new THREE.MeshStandardMaterial({ color: 0x3b4042, metalness: 0.65, roughness: 0.45 }));
    mastPole.position.set(13.5, 4.3, -24.2);
    railGroup.add(mastPole);
    const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.32), new THREE.MeshStandardMaterial({ color: 0x1c1f21, roughness: 0.5 }));
    sigBox.position.set(13.5, 6.2, -24.0);
    railGroup.add(sigBox);
    const sigLight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff5a45, emissive: 0xd93828, emissiveIntensity: 1.4 }));
    sigLight.position.set(13.5, 6.42, -23.82);
    beaconLights.push(sigLight.material as THREE.MeshStandardMaterial);
    railGroup.add(sigLight);
    const sigGreen = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5ae082, emissive: 0x2a8f48, emissiveIntensity: 0.9 }));
    sigGreen.position.set(13.5, 5.98, -23.82);
    railGroup.add(sigGreen);
    group.add(railGroup);

    const culvertMat = new THREE.MeshStandardMaterial({ color: 0x7b7e79, roughness: 0.92 });
    const culvert = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 3.2, 14), culvertMat);
    culvert.rotation.x = Math.PI / 2;
    culvert.position.set(-10.5, 0.35, -22.2);
    group.add(culvert);
    obstacles.push({
      id: 'rail_culvert',
      label: 'Concrete Culvert',
      kind: 'rock',
      shape: 'sphere',
      cx: -10.5,
      cy: 0.35,
      cz: -21.2,
      radius: 1.15,
    });

    addRebaLog(7.2, 0.14, -12.6, [0.05, 0.25, 1.52], 3.8, 0.16, 0.16, 'rail_tie_snag', 'Submerged Tie', 0);
    addInstancedRocks(
      [
        [-6.4, 0.18, -2.0, 1.2, 0.62, 1.0], [6.8, 0.2, -2.2, 1.35, 0.66, 1.05],
        [-13.5, 0.22, -23.0, 1.8, 0.72, 1.3], [15.0, 0.24, -22.8, 1.9, 0.78, 1.4],
        [1.5, 0.08, -19.2, 1.3, 0.5, 1.05],
      ],
      'Ballast Rock',
      0.08,
      0.03
    );
  } else if (safeId === 'lubuk_reba_lama') {
    const mossyDeckMat = deckMat.clone();
    mossyDeckMat.color.setHex(0x887d63);
    buildStandardPlatform(9.0, 4.1, 1.8, mossyDeckMat, 0x3f3728);
    addCommonDeckProps(-3.3, 3.25);

    addRebaLog(-7.2, 0.38, -10.8, [0.16, 0.42, 1.24], 7.8, 0.32, 0.46, 'reba_lama_l1', 'Fallen Jungle Trunk', 5);
    addRebaLog(8.4, 0.34, -13.2, [-0.14, -0.35, 1.28], 7.4, 0.28, 0.42, 'reba_lama_r1', 'Overhanging Log', 5);
    addRebaLog(-2.4, 0.16, -18.8, [0.08, 0.18, 1.44], 6.4, 0.24, 0.34, 'reba_lama_mid', 'Timber Jam', 4);

    addInstancedRocks(
      [
        [-5.8, 0.24, -2.1, 1.4, 0.78, 1.15], [6.2, 0.22, -1.8, 1.5, 0.75, 1.2],
        [-11.8, 0.38, -17.5, 2.2, 1.25, 1.6], [12.4, 0.36, -18.2, 2.4, 1.3, 1.8],
        [3.6, 0.18, -9.2, 1.4, 0.68, 1.1], [-14.2, 0.3, -6.5, 1.9, 0.95, 1.4],
        [14.0, 0.28, -7.0, 1.8, 0.9, 1.4],
      ],
      'Mossy Boulder',
      0.28,
      0.18
    );
  }
  group.add(jettyGroup);

  // ---- COCONUT PALMS & KAMPUNG / JUNGLE TREES ----
  const palmLayout: [number, number, number, number, number][] =
    safeId === 'lombong_dolah'
      ? [[-19, 1.2, -31, 8.2, 1.5], [20, 1.4, -32, 9.0, -1.2]]
      : safeId === 'lubuk_reba_lama'
        ? [
            [-15.5, 0.7, -23.5, 9.2, 2.6], [15.0, 0.7, -24.5, 9.8, -2.4],
            [-17.2, 0.8, 3.8, 8.8, 2.4], [16.8, 0.8, 4.0, 9.0, -2.1],
          ]
        : [
            [-14.5, 0.6, profile.farReedZ - 2.2, 8.2, 1.6],
            [-9.5, 0.7, profile.farReedZ - 5.0, 9.6, -1.2],
            [12.2, 0.65, profile.farReedZ - 2.8, 8.8, -1.4],
            [18.5, 0.7, profile.farReedZ - 6.2, 10.2, 1.1],
            [-18.2, 0.8, 3.8, 9.4, 2.2],
            [17.4, 0.8, 4.2, 8.6, -1.8],
          ];
  palmLayout.forEach(([x, y, z, h, lean]) => group.add(createCoconutPalm(x, y, z, h, lean)));

  const treeCoords: [number, number, number, number][] =
    safeId === 'lubuk_reba_lama'
      ? [
          [-22, 0.7, -26, 1.45], [-13, 0.6, -28, 1.35], [-3, 0.9, -31, 1.55],
          [6.5, 0.8, -29, 1.5], [16, 0.7, -27, 1.45], [25, 1.0, -28, 1.65],
          [-28, 1.2, -25, 1.6], [2, 1.4, -39, 1.85], [-11, 1.5, -40, 1.8],
          [13, 1.4, -41, 1.9], [-9.2, 0.85, 5.8, 1.3], [9.6, 0.85, 5.6, 1.35],
        ]
      : [
          [-26, 0.7, profile.farReedZ - 6, 1.25], [-19, 0.6, profile.farReedZ - 9, 1.05],
          [-3, 0.9, profile.farReedZ - 11, 1.4], [5.5, 0.8, profile.farReedZ - 10, 1.2],
          [24, 0.7, profile.farReedZ - 9, 1.35], [32, 1.1, profile.farReedZ - 7, 1.5],
          [-34, 1.2, profile.farReedZ - 5, 1.4], [1.5, 1.4, profile.farReedZ - 18, 1.75],
          [-14, 1.5, profile.farReedZ - 19, 1.65], [16, 1.4, profile.farReedZ - 20, 1.8],
          [-11.5, 0.85, 6.2, 1.15], [11.8, 0.85, 6.5, 1.2],
        ];
  treeCoords.forEach(([x, y, z, s], idx) => {
    const t = new THREE.Group();
    t.position.set(x, y, z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.38 * s, 3.6 * s, 7), trunkMat);
    tr.position.y = 1.8 * s;
    tr.castShadow = true;
    t.add(tr);
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1 * s, 1), canopyMat);
    c1.scale.set(1.25, 0.78, 1.15);
    c1.position.set(0, 4.1 * s, 0);
    c1.castShadow = true;
    t.add(c1);
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * s, 1), canopyMat);
    c2.scale.set(1.1, 0.72, 1.05);
    c2.position.set(idx % 2 === 0 ? 1.1 * s : -1.1 * s, 3.7 * s, 0.6 * s);
    t.add(c2);
    group.add(t);
  });

  // ---- INSTANCED REEDS & SHORELINE GRASS ----
  const reedGeo = new THREE.ConeGeometry(0.055, 1.38, 5);
  const reedMat = new THREE.MeshStandardMaterial({ color: profile.reedColor, roughness: 0.9 });
  const reedCount = profile.reedCount;
  const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  for (let i = 0; i < reedCount; i++) {
    const onFar = i > reedCount * 0.45;
    const x = onFar
      ? -36 + ((i - reedCount * 0.45) / (reedCount * 0.55)) * 72 + (rand() - 0.5) * 2
      : (i % 2 === 0 ? -1 : 1) * (5.2 + rand() * 14);
    const z = onFar ? profile.farReedZ + rand() * 2.5 : -0.6 + rand() * 4.2;
    const h = 0.7 + rand() * (safeId === 'takungan_landasan' ? 1.25 : 0.95);
    _p.set(x, h * 0.35, z);
    _e.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25);
    _q.setFromEuler(_e);
    _s.set(0.85 + rand() * 0.4, h, 0.85 + rand() * 0.4);
    _m.compose(_p, _q, _s);
    reedInst.setMatrixAt(i, _m);
    _col.setHSL(0.18 + (rand() - 0.5) * 0.08, 0.32, 0.34 + rand() * 0.14);
    reedInst.setColorAt(i, _col);
  }
  reedInst.instanceMatrix.needsUpdate = true;
  if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;
  reedInst.computeBoundingSphere();
  group.add(reedInst);

  // ---- BOBBER / FLOAT ----
  const bobberGroup = new THREE.Group();
  const bTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 14, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xd94b38, roughness: 0.22 })
  );
  const bBot = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 14, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.25 })
  );
  const bStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: 0xf0be4a, roughness: 0.25, emissive: 0x6b4b12, emissiveIntensity: 0.35 })
  );
  bStem.position.y = 0.1;
  bobberGroup.add(bTop, bBot, bStem);
  bobberGroup.visible = false;
  group.add(bobberGroup);

  // ---- CAST AIMING RETICLE ----
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.52, 0.68, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe6bf68,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.set(0, 0.06, -13);
  group.add(targetRing);

  // ---- RAIN PARTICLES ----
  const rainCount = 900;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 44;
    rainPositions[i * 3 + 1] = Math.random() * 18;
    rainPositions[i * 3 + 2] = -28 + Math.random() * 34;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xc8d8d6,
    size: 0.11,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  group.add(rainPoints);

  // ---- CINEMATIC 3-POINT LIGHTING + WATER BOUNCE LIGHT FOR ROD & REEL ----
  const hemiLight = new THREE.HemisphereLight(0xc2d5d4, 0x3b442b, 0.9);
  hemiLight.position.set(0, 40, 0);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffdaa0, 2.25);
  sunLight.position.set(-14, 19, -22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 85;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 22;
  sunLight.shadow.camera.bottom = -22;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  group.add(sunLight);

  // Rim light behind/left of angler tracing crisp metallic edges on rod guides & reel
  const rimLight = new THREE.DirectionalLight(0xf2d194, 0.95);
  rimLight.position.set(-12, 10, -24);
  group.add(rimLight);

  // Warm upward water-bounce fill right in front of the angler's jetty edge
  const waterBounceLight = new THREE.PointLight(0xe6c382, 1.85, 11, 1.8);
  waterBounceLight.position.set(0.25, 0.48, -0.55);
  group.add(waterBounceLight);

  const tmpWaterCol = new THREE.Color();
  const applyQualityVisuals = () => {
    const qVal = currentQuality === 'high' ? 2.0 : currentQuality === 'medium' ? 1.0 : 0.0;
    waterShaderUniforms.uQuality.value = qVal;
    waterBounceLight.visible = currentQuality !== 'low';
    sunLight.castShadow = currentQuality !== 'low';
    mistPlanes.forEach((mp, idx) => {
      if (currentQuality === 'low') {
        mp.mesh.visible = false;
      } else if (currentQuality === 'medium') {
        mp.mesh.visible = idx < 3;
      } else {
        mp.mesh.visible = true;
      }
    });
    rainGeo.setDrawRange(0, currentQuality === 'low' ? 300 : currentQuality === 'medium' ? 560 : rainCount);
  };

  const setQuality = (quality: VisualQuality) => {
    currentQuality = quality;
    applyQualityVisuals();
  };

  const updateAtmosphere = (timeOfDay: TimeOfDay, weather: WeatherType, scene: THREE.Scene) => {
    currentTimeOfDay = timeOfDay;
    currentWeather = weather;

    const presets: Record<
      TimeOfDay,
      {
        zenith: string;
        horizon: string;
        glow: string;
        cloud: string;
        fog: string;
        fogDens: number;
        sunCol: string;
        sunInt: number;
        sunDir: [number, number, number];
        hemiSky: string;
        hemiGnd: string;
        hemiInt: number;
        rimCol: string;
        bounceCol: string;
        winGlow: number;
        waterLight: number;
        skySunInt: number;
      }
    > = {
      morning: {
        zenith: '#3e5c6b',
        horizon: '#d8ceb0',
        glow: '#ffe0a6',
        cloud: '#ede4cf',
        fog: '#cfc6ad',
        fogDens: 0.0135,
        sunCol: '#ffe2b0',
        sunInt: 2.15,
        sunDir: [0.35, 0.24, -0.9],
        hemiSky: '#c7dfe0',
        hemiGnd: '#424b32',
        hemiInt: 0.92,
        rimCol: '#f2dfb8',
        bounceCol: '#e8d09e',
        winGlow: 0.2,
        waterLight: 1.0,
        skySunInt: 1.0,
      },
      noon: {
        zenith: '#4b7496',
        horizon: '#c8d6db',
        glow: '#f6f0dc',
        cloud: '#e8edf0',
        fog: '#c4cfd3',
        fogDens: 0.0102,
        sunCol: '#fff5e0',
        sunInt: 2.45,
        sunDir: [0.18, 0.62, -0.76],
        hemiSky: '#bdd9eb',
        hemiGnd: '#475436',
        hemiInt: 1.05,
        rimCol: '#dce8ee',
        bounceCol: '#cedbe0',
        winGlow: 0.0,
        waterLight: 1.12,
        skySunInt: 0.92,
      },
      afternoon: {
        // Signature golden-overcast benchmark mood inspired by the reference screenshot!
        zenith: '#3c4c56',
        horizon: '#d2c298',
        glow: '#ffd98c',
        cloud: '#e6dabd',
        fog: '#c4b894',
        fogDens: 0.0132,
        sunCol: '#ffd082',
        sunInt: 2.35,
        sunDir: [-0.22, 0.2, -0.95],
        hemiSky: '#d4ccb0',
        hemiGnd: '#3f3d28',
        hemiInt: 0.88,
        rimCol: '#ffd58c',
        bounceCol: '#e8be72',
        winGlow: 0.45,
        waterLight: 0.92,
        skySunInt: 1.25,
      },
      dusk: {
        zenith: '#2a2d40',
        horizon: '#b88565',
        glow: '#ff9d57',
        cloud: '#b58e7d',
        fog: '#7f625a',
        fogDens: 0.016,
        sunCol: '#ff9b54',
        sunInt: 1.55,
        sunDir: [-0.32, 0.11, -0.94],
        hemiSky: '#8a6f78',
        hemiGnd: '#292820',
        hemiInt: 0.68,
        rimCol: '#ffae6e',
        bounceCol: '#cc8852',
        winGlow: 1.55,
        waterLight: 0.64,
        skySunInt: 1.1,
      },
      night: {
        zenith: '#0b121c',
        horizon: '#1e2c38',
        glow: '#8fb3d4',
        cloud: '#2e3e4d',
        fog: '#17222c',
        fogDens: 0.0185,
        sunCol: '#88add4',
        sunInt: 0.72,
        sunDir: [-0.2, 0.36, -0.91],
        hemiSky: '#2c4158',
        hemiGnd: '#111812',
        hemiInt: 0.48,
        rimCol: '#8db4db',
        bounceCol: '#597b9c',
        winGlow: 2.35,
        waterLight: 0.36,
        skySunInt: 0.68,
      },
    };

    const p = presets[timeOfDay];
    const isRain = weather === 'rain';
    const isCloudy = weather === 'cloudy';
    const weatherDim = isRain ? 0.62 : isCloudy ? 0.8 : 1.0;
    const cloudDens = isRain ? 0.88 : isCloudy ? 0.72 : 0.44;
    const sunMul = isRain ? 0.35 : isCloudy ? 0.58 : 1.0;

    skyUniforms.uZenithColor.value.set(p.zenith).multiplyScalar(weatherDim);
    skyUniforms.uHorizonColor.value.set(p.horizon).multiplyScalar(isRain ? 0.7 : isCloudy ? 0.9 : 1.0);
    skyUniforms.uGlowColor.value.set(p.glow);
    skyUniforms.uCloudColor.value.set(p.cloud).multiplyScalar(isRain ? 0.62 : 0.95);
    skyUniforms.uSunDir.value.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();
    skyUniforms.uCloudDensity.value = cloudDens;
    skyUniforms.uSunIntensity.value = p.skySunInt * sunMul;

    const fogCol = new THREE.Color(p.fog).multiplyScalar(isRain ? 0.72 : isCloudy ? 0.9 : 1.0);
    const fogDens = Math.max(0.007, p.fogDens + profile.fogBias + (isRain ? 0.0065 : isCloudy ? 0.003 : 0));
    scene.background = fogCol.clone();
    scene.fog = new THREE.FogExp2(fogCol, fogDens);

    waterShaderUniforms.uFogColor.value.copy(fogCol);
    waterShaderUniforms.uFogDensity.value = fogDens;
    waterShaderUniforms.uRainRipples.value = isRain ? 1.0 : 0.0;

    sunLight.color.set(p.sunCol);
    sunLight.intensity = p.sunInt * weatherDim;
    sunLight.position.set(p.sunDir[0] * 36, Math.max(8, p.sunDir[1] * 42), p.sunDir[2] * 36);
    hemiLight.color.set(p.hemiSky);
    hemiLight.groundColor.set(p.hemiGnd);
    hemiLight.intensity = p.hemiInt * (isRain ? 0.85 : 1.0);
    rimLight.color.set(p.rimCol);
    rimLight.intensity = (timeOfDay === 'night' ? 0.55 : 1.05) * weatherDim;
    waterBounceLight.color.set(p.bounceCol);
    waterBounceLight.intensity = (timeOfDay === 'night' ? 0.85 : 2.1) * (isRain ? 0.68 : 1.0);

    mistPlanes.forEach((mp) => {
      const m = mp.mesh.material as THREE.MeshBasicMaterial;
      m.color.copy(fogCol).lerp(new THREE.Color(p.glow), 0.16);
      m.opacity = mp.baseOpacity * (isRain ? 1.25 : isCloudy ? 1.15 : 0.92) * (timeOfDay === 'night' ? 0.35 : 1.0);
    });

    glowingWindows.forEach((m) => {
      m.emissiveIntensity = p.winGlow;
    });
    beaconLights.forEach((m) => {
      m.emissiveIntensity = timeOfDay === 'night' ? 2.5 : timeOfDay === 'dusk' ? 1.9 : 1.1;
    });

    tmpWaterCol.copy(baseWaterColor).multiplyScalar(p.waterLight * (isRain ? 0.82 : 1.0));
    waterUniforms.uColor.value.copy(tmpWaterCol);
    waterUniforms.uDeepColor.value.copy(tmpWaterCol).multiplyScalar(0.42);
    rainPoints.visible = isRain;
    applyQualityVisuals();
  };

  const update = (time: number, dt: number, weather: WeatherType) => {
    waterUniforms.uTime.value = time;
    skyUniforms.uTime.value = time;
    waterNormal.offset.x = (time * profile.currentSpeed) % 1;
    waterNormal.offset.y = Math.sin(time * 0.15) * (0.025 + profile.currentSpeed * 0.25);

    // Subtle shimmer pulse on water bounce light reflecting onto rod/reel
    if (waterBounceLight.visible) {
      const baseInt = currentTimeOfDay === 'night' ? 0.85 : 2.05;
      waterBounceLight.intensity =
        baseInt * (currentWeather === 'rain' ? 0.68 : 1.0) * (0.94 + Math.sin(time * 2.1) * 0.08);
    }

    // Gentle drifting horizon mist
    if (currentQuality !== 'low') {
      for (let i = 0; i < mistPlanes.length; i++) {
        const mp = mistPlanes[i];
        if (!mp.mesh.visible) continue;
        mp.mesh.position.x = mp.baseX + Math.sin(time * mp.speed * 0.25 + mp.phase) * 4.2;
      }
    }

    for (let i = 0; i < floatingProps.length; i++) {
      const fp = floatingProps[i];
      fp.mesh.position.y = fp.baseY + Math.sin(time * 1.45 + fp.phase) * fp.amp * (0.7 + profile.waveAmp * 0.35);
      fp.mesh.rotation.z = Math.sin(time * 1.05 + fp.phase) * 0.025 * profile.waveAmp;
    }

    if (weather === 'rain' && rainPoints.visible) {
      const limit = currentQuality === 'low' ? 300 : currentQuality === 'medium' ? 560 : rainCount;
      const attr = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < limit; i++) {
        let y = attr.getY(i) - dt * 22;
        if (y < 0) y = 18;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  };

  const dispose = () => {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        const g = (obj as THREE.Mesh).geometry;
        if (!disposedGeos.has(g)) {
          disposedGeos.add(g);
          g.dispose();
        }
      }
      const m = (obj as THREE.Mesh).material;
      if (m) {
        const mats = Array.isArray(m) ? m : [m];
        mats.forEach((mat) => {
          if (!disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
        });
      }
    });
    bankTex.dispose();
    rockTex.dispose();
    barkTex.dispose();
    wood.map.dispose();
    wood.bumpMap.dispose();
    waterNormal.dispose();
    mistTex.dispose();
  };

  return {
    locationId: safeId,
    group,
    waterMesh,
    waterUniforms,
    sunLight,
    hemiLight,
    rimLight,
    waterBounceLight,
    rainPoints,
    bobberGroup,
    targetRing,
    obstacles,
    updateAtmosphere,
    setQuality,
    update,
    dispose,
  };
}

export function createSungaiKintaEnvironment(anisotropy = 4): EnvironmentHandle {
  return createFishingEnvironment('sungai_kinta', anisotropy);
}
