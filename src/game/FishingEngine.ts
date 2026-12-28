import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioEngine } from './audio';
import { AnglerModelHandle, AnglerPose, createFishermanModel } from './characters';
import { CHARACTERS, FISH_LIST, FISH_SPECIES, getBait, getLine, getLocation, getReel, getRod } from './data';
import { createFishingEnvironment, EnvironmentHandle } from './environment';
import { createFishModel, FishModelHandle } from './fishModels';
import { haptics } from './haptics';
import {
  CameraMode,
  CharacterId,
  FightAudioPhase,
  FightWarningType,
  FishSpecies,
  FishingPhase,
  GameSettings,
  HudSnapshot,
  LineObstacle,
  LiveCatchPayload,
  VisualQuality,
} from './types';

interface SwimmingFish {
  id: number;
  species: FishSpecies;
  weightKg: number;
  lengthCm: number;
  model: FishModelHandle;
  homeX: number;
  homeZ: number;
  phaseOffset: number;
  wanderRadius: number;
  speed: number;
  depthY: number;
  state: 'patrol' | 'approach' | 'nibble' | 'hooked';
}

interface Ripple {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface SplashDrop {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
}

// Reusable module-scope math helpers (zero per-frame GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _rayOrigin = new THREE.Vector2();
const _waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export type EngineMode = 'menu' | 'character_preview' | 'playing';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onCatch: (payload: LiveCatchPayload) => void;
  onCastComplete: () => void;
  onLineBrokenOrLost: (reason: 'lost' | 'snapped', fishName: string | null) => void;
  onContextLost?: () => void;
}

const JETTY_DECK_Y = 0.65;
const LINE_POINTS = 28;
const LINE_OBS_CLEARANCE = 0.11;

/** Closest point on segment AB to P, written into `out` (zero GC). */
function closestPointOnSegment(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  out: THREE.Vector3
): void {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const lenSq = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (lenSq > 1e-6) {
    t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  out.set(ax + abx * t, ay + aby * t, az + abz * t);
}

/**
 * Push a 3D line sample point outside a registered obstacle sphere/capsule.
 * Returns penetration depth (> 0) if deflected, else 0.
 */
function projectPointOutOfObstacle(
  p: THREE.Vector3,
  obs: LineObstacle,
  clearance: number,
  closestScratch: THREE.Vector3
): number {
  let cx = 0;
  let cy = 0;
  let cz = 0;
  if (obs.shape === 'sphere') {
    cx = obs.cx;
    cy = obs.cy;
    cz = obs.cz;
  } else {
    closestPointOnSegment(p.x, p.y, p.z, obs.ax, obs.ay, obs.az, obs.bx, obs.by, obs.bz, closestScratch);
    cx = closestScratch.x;
    cy = closestScratch.y;
    cz = closestScratch.z;
  }

  let dx = p.x - cx;
  let dy = p.y - cy;
  let dz = p.z - cz;
  const dist = Math.hypot(dx, dy, dz);
  const minDist = obs.radius + clearance;
  if (dist >= minDist) return 0;

  if (dist < 1e-4) {
    dx = 0;
    dy = 1;
    dz = 0.25;
    const inv = 1 / Math.hypot(dx, dy, dz);
    dx *= inv;
    dy *= inv;
    dz *= inv;
  } else {
    const inv = 1 / dist;
    dx *= inv;
    dy *= inv;
    dz *= inv;
    // Slight upward bias on low river obstacles so line rides over submerged edges smoothly
    if (dy < 0.2 && obs.kind !== 'post') {
      dy = Math.min(0.65, dy + 0.35);
      const norm = 1 / Math.hypot(dx, dy, dz);
      dx *= norm;
      dy *= norm;
      dz *= norm;
    }
  }

  const push = minDist - dist;
  p.x = cx + dx * minDist;
  p.y = Math.max(-0.35, cy + dy * minDist);
  p.z = cz + dz * minDist;
  return push;
}

/** Smoothly pushes fish/bobber XZ coordinates clear of solid rock/log footprints. */
function avoidObstaclesXZ(
  pos: { x: number; z: number },
  bodyRadius: number,
  obstacles: LineObstacle[],
  closestScratch: THREE.Vector3
): void {
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.kind === 'post') continue;
    let cx = 0;
    let cz = 0;
    if (obs.shape === 'sphere') {
      if (obs.cy < -0.9) continue;
      cx = obs.cx;
      cz = obs.cz;
    } else {
      closestPointOnSegment(pos.x, 0, pos.z, obs.ax, obs.ay, obs.az, obs.bx, obs.by, obs.bz, closestScratch);
      cx = closestScratch.x;
      cz = closestScratch.z;
    }
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d = Math.hypot(dx, dz);
    const minD = obs.radius + bodyRadius;
    if (d < minD) {
      if (d < 1e-4) {
        pos.z = cz - minD;
      } else {
        pos.x = cx + (dx / d) * minD;
        pos.z = cz + (dz / d) * minD;
      }
    }
  }
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FishingEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private env: EnvironmentHandle;
  private angler: AnglerModelHandle | null = null;
  private maxAnisotropy: number;
  private isSoftwareGl: boolean;
  private callbacks: EngineCallbacks;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private elapsedTime = 0;
  private hudEmitTimer = 0;

  // Game configuration
  private engineMode: EngineMode = 'menu';
  private cameraMode: CameraMode = 'third';
  private characterId: CharacterId = 'poi';
  private locationId = 'sungai_kinta';
  private rodId = 'rod_kinta_medium';
  private reelId = 'reel_kinta_2500';
  private lineId = 'line_mono_10';
  private baitId = 'cacing';
  private settings: GameSettings;

  // Angler position & controls
  private anglerX = 0;
  private anglerZ = 0.95;
  private walkInput = 0; // -1, 0, +1
  private keys = new Set<string>();
  private aimX = 0;
  private aimZ = -13.5;
  private isCharging = false;
  private isReeling = false;
  private crankVelocity = 0; // signed rad/s (+ CW reel in, - CCW ease/slack)
  private crankLastInputTime = -10;
  private crankKeyActive = false;
  private easeKeyActive = false;
  private crankTickAccum = 0;
  private crankHapticCount = 0;
  private rawCrankInput = 0; // un-resisted input angular velocity from player
  private crankResistance = 0; // 0..1 computed load resistance
  private backTorqueRadS = 0; // <= 0 slip/back-spin velocity during surge
  private dragSlipIntensity = 0; // 0..1 active drag slip strength
  private lineVibration = 0; // 0..1.5 dynamic rod tip / line tremor
  private fightWarning: FightWarningType = 'none';
  private warningIntensity = 0;
  private fightStage: FightAudioPhase = 'idle';
  private warningCueCooldown = 0;
  private nearBankVibeCooldown = 0;
  private nearBankSplashCooldown = 0;
  private snagActive = false;
  private snagObstacleLabel: string | null = null;
  private snagSeverity = 0;
  private snagCueCooldown = 0;
  private linePts: THREE.Vector3[] = Array.from({ length: LINE_POINTS }, () => new THREE.Vector3());
  private lineFixedFlags: boolean[] = Array.from({ length: LINE_POINTS }, () => false);
  private dragLevel = 0.52; // 0.1 - 1.0
  private targetDepthM = 1.8;
  private previewYaw = 0;

  // Fishing state machine
  private phase: FishingPhase = 'idle';
  private castPower = 0;
  private castDir = 1;
  private castTimer = 0;
  private castStart = new THREE.Vector3();
  private castTarget = new THREE.Vector3();
  private castDuration = 0.8;
  private bobberPos = new THREE.Vector3(0, 0, -10);
  private bobberBaseY = 0.02;
  private fishingLine: THREE.Line;
  private linePositions: Float32Array;
  private lineMat: THREE.LineBasicMaterial;
  private baseLineColor = new THREE.Color('#c8d4cc');

  // Bite & fight state
  private waitTimer = 0;
  private nibbleCount = 0;
  private biteTimer = 0;
  private biteDuration = 2.6;
  private tension = 0;
  private highTensionTimer = 0;
  private slackTimer = 0;
  private fishStamina = 1.0;
  private fishSurging = false;
  private surgeTimer = 0;
  private surgeDir = 1;
  private hookedFish: SwimmingFish | null = null;
  private activeFish: SwimmingFish[] = [];
  private nextFishId = 1;
  private caughtDisplayMesh: THREE.Group | null = null;
  private statusText = 'Aim over Sungai Kinta and hold Cast to begin.';
  private runVibeCooldown = 0;

  // Effects pools
  private ripples: Ripple[] = [];
  private drops: SplashDrop[] = [];
  private rippleGeo = new THREE.RingGeometry(0.18, 0.25, 28);
  private dropGeo = new THREE.SphereGeometry(0.045, 6, 6);
  private dropMat = new THREE.MeshBasicMaterial({ color: 0xe6f0ee, transparent: true, opacity: 0.8 });
  private raycaster = new THREE.Raycaster();

  // Camera smoothing
  private camPos = new THREE.Vector3(0.4, 2.55, 5.2);
  private camLook = new THREE.Vector3(0, 1.35, -3.5);
  private screenShake = 0;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    initialCharacter: CharacterId,
    rodId: string,
    reelId: string,
    lineId: string,
    baitId: string,
    callbacks: EngineCallbacks,
    initialLocationId = 'sungai_kinta'
  ) {
    this.container = container;
    this.settings = initialSettings;
    this.characterId = initialCharacter;
    this.locationId = initialLocationId;
    this.rodId = rodId;
    this.reelId = reelId;
    this.lineId = lineId;
    this.baitId = baitId;
    this.cameraMode = initialSettings.cameraDefault;
    this.callbacks = callbacks;
    this.statusText = `Aim over ${getLocation(this.locationId).name} and hold Cast to begin.`;

    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 220);
    this.camera.position.copy(this.camPos);

    this.env = createFishingEnvironment(this.locationId, this.maxAnisotropy);
    this.scene.add(this.env.group);
    this.env.setQuality(initialSettings.visualQuality);
    this.env.updateAtmosphere(initialSettings.timeOfDay, initialSettings.weather, this.scene);
    this.applyQualityToRenderer(initialSettings.visualQuality);

    // Fishing line buffer
    this.linePositions = new Float32Array(LINE_POINTS * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.linePositions, 3));
    this.baseLineColor.set(getLine(this.lineId).color);
    this.lineMat = new THREE.LineBasicMaterial({ color: this.baseLineColor.clone(), transparent: true, opacity: 0.86 });
    this.fishingLine = new THREE.Line(lineGeo, this.lineMat);
    this.fishingLine.frustumCulled = false;
    this.fishingLine.visible = false;
    this.scene.add(this.fishingLine);

    this.rebuildAngler();
    this.spawnInitialFish();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.emitHud();
    this.tick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.engineMode === 'character_preview') {
      if (e.buttons === 1) {
        this.previewYaw += e.movementX * 0.01;
      }
      return;
    }
    if (this.engineMode !== 'playing') return;
    if (this.phase !== 'idle' && this.phase !== 'charging') return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayOrigin.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _rayOrigin.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayOrigin, this.camera);
    const hit = this.raycaster.ray.intersectPlane(_waterPlane, _v1);
    if (hit) {
      this.aimX = THREE.MathUtils.clamp(hit.x, -16, 16);
      this.aimZ = THREE.MathUtils.clamp(hit.z, -24, -4.2);
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.engineMode !== 'playing') return;
    this.keys.add(e.code);

    if (e.code === 'Space') {
      e.preventDefault();
      if (this.phase === 'idle') {
        this.startChargeCast();
      } else if (this.phase === 'bite') {
        this.attemptHook();
      } else if (this.phase === 'floating' || this.phase === 'nibble' || this.phase === 'fighting') {
        // Space eases/slacks the line during fight or wait
        this.easeKeyActive = true;
        this.rawCrankInput = -3.4;
        this.crankVelocity = -3.4;
        this.crankLastInputTime = this.elapsedTime;
      } else if (this.phase === 'caught' || this.phase === 'lost' || this.phase === 'snapped') {
        this.resetToIdle();
      }
    } else if (e.code === 'KeyR' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (this.phase === 'floating' || this.phase === 'nibble' || this.phase === 'fighting') {
        this.crankKeyActive = true;
        this.setCrankVelocity(12.5);
      }
    } else if (e.code === 'KeyW' || e.code === 'Equal') {
      this.adjustDrag(0.08);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Minus') {
      this.adjustDrag(-0.08);
    } else if (e.code === 'KeyQ') {
      this.retrieveLineEarly();
    } else if (e.code === 'KeyX') {
      this.cycleDepth();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space') {
      if (this.phase === 'charging') {
        this.releaseCast();
      }
      this.easeKeyActive = false;
    } else if (e.code === 'KeyR' || e.code === 'ArrowUp') {
      this.crankKeyActive = false;
    }
  };

  private rebuildAngler(): void {
    if (this.angler) {
      this.scene.remove(this.angler.root);
    }
    const charSpec = CHARACTERS[this.characterId];
    const rod = getRod(this.rodId);
    const reel = getReel(this.reelId);
    this.angler = createFishermanModel(charSpec, rod, reel, this.maxAnisotropy);
    // Stand facing the river (-Z)
    this.angler.root.position.set(this.anglerX, JETTY_DECK_Y, this.anglerZ);
    this.angler.root.rotation.y = Math.PI;
    this.angler.setFirstPersonVisibility(this.engineMode === 'playing' && this.cameraMode === 'first');
    this.scene.add(this.angler.root);
  }

  private spawnInitialFish(): void {
    this.activeFish.forEach((f) => this.scene.remove(f.model.group));
    this.activeFish = [];
    const poolMap: Record<string, ('baung' | 'lampam' | 'haruan')[]> = {
      sungai_kinta: ['baung', 'lampam', 'haruan', 'baung', 'lampam', 'haruan', 'baung', 'lampam', 'haruan'],
      lombong_dolah: ['haruan', 'haruan', 'baung', 'baung', 'haruan', 'baung', 'lampam', 'haruan', 'baung'],
      lombong_hasan: ['baung', 'lampam', 'baung', 'haruan', 'lampam', 'baung', 'lampam', 'haruan', 'baung'],
      lombong_teratai: ['haruan', 'haruan', 'lampam', 'haruan', 'lampam', 'baung', 'haruan', 'lampam', 'baung'],
      lombong_ngah_alip: ['lampam', 'lampam', 'lampam', 'baung', 'lampam', 'haruan', 'lampam', 'baung', 'baung'],
      lombong_kongsi: ['baung', 'baung', 'haruan', 'haruan', 'baung', 'lampam', 'baung', 'haruan', 'lampam'],
      takungan_landasan: ['haruan', 'haruan', 'haruan', 'baung', 'baung', 'lampam', 'haruan', 'baung', 'haruan'],
      lubuk_reba_lama: ['baung', 'baung', 'haruan', 'haruan', 'baung', 'haruan', 'baung', 'haruan', 'lampam'],
    };
    const list = poolMap[this.locationId];
    for (let i = 0; i < 9; i++) {
      const species = list ? FISH_SPECIES[list[i]] : FISH_LIST[i % FISH_LIST.length];
      this.spawnFish(species);
    }
  }

  private spawnFish(species: FishSpecies): SwimmingFish {
    const sizeT = Math.pow(Math.random(), 1.35);
    const weightKg = Number(
      THREE.MathUtils.lerp(species.minWeightKg, species.maxWeightKg, sizeT).toFixed(2)
    );
    const lengthCm = Math.round(
      THREE.MathUtils.lerp(species.minLengthCm, species.maxLengthCm, sizeT)
    );
    const visualScale = 0.52 + sizeT * 0.68;
    const model = createFishModel(species.id, visualScale, this.maxAnisotropy);

    // Natural Sungai Kinta habitat zones
    let homeX = (Math.random() - 0.5) * 20;
    let homeZ = -7 - Math.random() * 14;
    let depthY = -0.35;

    if (species.id === 'baung') {
      homeX = -10 + Math.random() * 16;
      homeZ = -10 - Math.random() * 11;
      depthY = -0.62;
    } else if (species.id === 'haruan') {
      homeX = Math.random() < 0.5 ? -11 + Math.random() * 7 : 4 + Math.random() * 8;
      homeZ = -6.5 - Math.random() * 15;
      depthY = -0.22;
    } else {
      homeX = (Math.random() - 0.5) * 16;
      homeZ = -8 - Math.random() * 11;
      depthY = -0.38;
    }

    model.group.position.set(homeX, depthY, homeZ);
    this.scene.add(model.group);

    const fish: SwimmingFish = {
      id: this.nextFishId++,
      species,
      weightKg,
      lengthCm,
      model,
      homeX,
      homeZ,
      phaseOffset: Math.random() * Math.PI * 2,
      wanderRadius: 2.2 + Math.random() * 2.8,
      speed: species.swimSpeed * (0.85 + Math.random() * 0.35),
      depthY,
      state: 'patrol',
    };
    this.activeFish.push(fish);
    return fish;
  }

  private spawnRipple(x: number, z: number, maxScale = 3.2, maxAge = 1.4): void {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xd9e8e4,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.rippleGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.04, z);
    this.scene.add(mesh);
    this.ripples.push({ mesh, age: 0, maxAge, maxScale });
  }

  private spawnSplashDrops(x: number, z: number, count = 10, power = 1.0): void {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.dropGeo, this.dropMat);
      mesh.position.set(x, 0.08, z);
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.7 + Math.random() * 1.4) * power;
      this.scene.add(mesh);
      this.drops.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: (2.2 + Math.random() * 2.4) * power,
        vz: Math.sin(angle) * spd,
        age: 0,
        maxAge: 0.45 + Math.random() * 0.25,
      });
    }
  }

  // ---- PUBLIC API FOR REACT HUD & MENUS ----

  public setMode(mode: EngineMode): void {
    this.engineMode = mode;
    if (mode !== 'character_preview') {
      this.previewYaw = 0;
    }
    this.angler?.setFirstPersonVisibility(mode === 'playing' && this.cameraMode === 'first');
    this.env.targetRing.visible = mode === 'playing' && (this.phase === 'idle' || this.phase === 'charging');
  }

  public setCharacter(id: CharacterId): void {
    if (this.characterId === id) return;
    this.characterId = id;
    this.rebuildAngler();
  }

  public setLocation(locationId: string): void {
    const resolved = getLocation(locationId).id;
    if (this.locationId === resolved && this.env.locationId === resolved) return;
    this.locationId = resolved;

    // Tear down & dispose previous environment safely
    this.scene.remove(this.env.group);
    this.env.dispose();

    // Build distinct 3D environment for the selected Kampung Pisang spot
    this.env = createFishingEnvironment(resolved, this.maxAnisotropy);
    this.scene.add(this.env.group);
    this.env.setQuality(this.settings.visualQuality);
    this.env.updateAtmosphere(this.settings.timeOfDay, this.settings.weather, this.scene);

    // Reset player & fish positions safely on the new casting deck
    this.anglerX = 0;
    this.aimX = 0;
    this.aimZ = -13.5;
    this.angler?.root.position.set(this.anglerX, JETTY_DECK_Y, this.anglerZ);
    this.angler?.setFirstPersonVisibility(this.engineMode === 'playing' && this.cameraMode === 'first');
    this.spawnInitialFish();
    this.resetToIdle();
  }

  public setEquipment(rodId: string, reelId: string, lineId: string, baitId: string): void {
    this.rodId = rodId;
    this.reelId = reelId;
    this.lineId = lineId;
    this.baitId = baitId;
    this.angler?.setRodVisual(getRod(rodId), getReel(reelId));
    this.baseLineColor.set(getLine(lineId).color);
    this.lineMat.color.copy(this.baseLineColor);
  }

  private applyQualityToRenderer(quality: VisualQuality): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
    }
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    this.renderer.setSize(w, h);
  }

  public setSettings(settings: GameSettings): void {
    const qualityChanged = settings.visualQuality !== this.settings.visualQuality;
    this.settings = settings;
    if (qualityChanged) {
      this.applyQualityToRenderer(settings.visualQuality);
    }
    this.env.setQuality(settings.visualQuality);
    this.env.updateAtmosphere(settings.timeOfDay, settings.weather, this.scene);
    audioEngine.applySettings(settings);
  }

  public cycleDepth(): void {
    const presets = [0.6, 1.2, 1.8, 2.5, 3.2];
    const idx = presets.findIndex((v) => Math.abs(v - this.targetDepthM) < 0.08);
    this.targetDepthM = presets[(idx + 1) % presets.length];
    this.statusText = `Rig depth set to ${this.targetDepthM.toFixed(1)} m.`;
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.angler?.setFirstPersonVisibility(this.engineMode === 'playing' && mode === 'first');
  }

  public setWalkInput(dir: number): void {
    this.walkInput = dir;
  }

  public adjustDrag(delta: number): void {
    this.dragLevel = THREE.MathUtils.clamp(this.dragLevel + delta, 0.1, 1.0);
    this.emitHud();
  }

  public setDragLevel(value: number): void {
    this.dragLevel = THREE.MathUtils.clamp(value, 0.1, 1.0);
    this.emitHud();
  }

  public startChargeCast(): void {
    if (this.phase !== 'idle') return;
    audioEngine.unlock();
    this.phase = 'charging';
    this.isCharging = true;
    this.castPower = 0.12;
    this.castDir = 1;
    this.statusText = `Release to cast into ${getLocation(this.locationId).name}.`;
    this.emitHud();
  }

  public releaseCast(): void {
    if (this.phase !== 'charging') return;
    this.isCharging = false;
    this.phase = 'casting';
    this.castTimer = 0;

    const rod = getRod(this.rodId);
    const charSpec = CHARACTERS[this.characterId];
    const maxDist = Math.min(24.5, rod.castRangeM * (0.72 + charSpec.castBonus));
    const dist = THREE.MathUtils.lerp(5.5, maxDist, this.castPower);

    const dx = this.aimX - this.anglerX;
    const dz = this.aimZ - this.anglerZ;
    const angle = Math.atan2(dx, dz);

    const tx = THREE.MathUtils.clamp(this.anglerX + Math.sin(angle) * dist, -15.5, 15.5);
    const tz = THREE.MathUtils.clamp(this.anglerZ + Math.cos(angle) * dist, -23.5, -4.2);
    const safeCast = { x: tx, z: tz };
    avoidObstaclesXZ(safeCast, 0.45, this.env.obstacles, _v3);

    this.angler?.getRodTipWorldPosition(this.castStart);
    this.castTarget.set(safeCast.x, 0.02, safeCast.z);
    this.castDuration = 0.45 + this.castPower * 0.48;
    this.env.bobberGroup.visible = true;
    this.env.bobberGroup.position.copy(this.castStart);
    this.fishingLine.visible = true;
    this.statusText = 'Casting...';

    audioEngine.playCastWhoosh(this.castPower);
    haptics.cast(this.settings.hapticsEnabled);
    this.callbacks.onCastComplete();
    this.emitHud();
  }

  public attemptHook(): void {
    if (this.phase !== 'bite' || !this.hookedFish) return;
    this.phase = 'fighting';
    this.tension = 0.42;
    this.highTensionTimer = 0;
    this.slackTimer = 0;
    this.fishStamina = 1.0;
    this.fishSurging = true;
    this.surgeTimer = 1.6;
    this.surgeDir = Math.random() < 0.5 ? -1 : 1;
    this.screenShake = 0.34;
    this.fightStage = 'hookset';
    this.fightWarning = 'none';
    this.warningIntensity = 0;
    this.warningCueCooldown = 0.5;
    this.statusText = `Hooked ${this.hookedFish.species.localName}! Feel the pull — manage drag & crank!`;

    audioEngine.playHookSet();
    haptics.hookset(this.settings.hapticsEnabled);
    this.spawnRipple(this.bobberPos.x, this.bobberPos.z, 5.2, 1.8);
    this.spawnSplashDrops(this.bobberPos.x, this.bobberPos.z, 18, 1.3);
    this.emitHud();
  }

  public setReeling(active: boolean): void {
    this.isReeling = active;
    if (active) {
      this.setCrankVelocity(12.0);
    } else if (!this.crankKeyActive) {
      this.rawCrankInput = 0;
      this.crankVelocity = 0;
    }
  }

  public setCrankVelocity(radPerSec: number): void {
    const clamped = THREE.MathUtils.clamp(radPerSec, -12, 22);
    this.rawCrankInput = clamped;
    this.crankLastInputTime = this.elapsedTime;
    if (this.phase !== 'fighting') {
      this.crankVelocity = clamped;
    }
    this.isReeling = clamped > 0.35;
  }

  public setEasing(active: boolean): void {
    this.easeKeyActive = active;
    if (active) {
      this.rawCrankInput = -3.8;
      this.crankVelocity = -3.8;
      this.crankLastInputTime = this.elapsedTime;
      this.isReeling = false;
    } else if (!this.crankKeyActive) {
      this.rawCrankInput = 0;
      if (this.phase !== 'fighting') this.crankVelocity = 0;
    }
  }

  public landFish(): void {
    if (!this.hookedFish) return;
    if (this.phase !== 'fighting' && this.phase !== 'landing') return;
    const dist = this.getLineDistance();
    if (dist > 3.8) return;
    this.completeCatch();
  }

  public retrieveLineEarly(): void {
    if (this.phase === 'floating' || this.phase === 'nibble' || this.phase === 'bite') {
      this.resetToIdle();
    }
  }

  public resetToIdle(): void {
    this.phase = 'idle';
    this.isCharging = false;
    this.isReeling = false;
    this.rawCrankInput = 0;
    this.crankVelocity = 0;
    this.crankResistance = 0;
    this.backTorqueRadS = 0;
    this.dragSlipIntensity = 0;
    this.lineVibration = 0;
    this.fightWarning = 'none';
    this.warningIntensity = 0;
    this.fightStage = 'idle';
    this.snagActive = false;
    this.snagObstacleLabel = null;
    this.snagSeverity = 0;
    this.crankKeyActive = false;
    this.easeKeyActive = false;
    this.crankTickAccum = 0;
    this.tension = 0;
    this.castPower = 0;
    this.lineMat.color.copy(this.baseLineColor);
    this.env.bobberGroup.visible = false;
    this.fishingLine.visible = false;
    if (this.caughtDisplayMesh) {
      this.scene.remove(this.caughtDisplayMesh);
      this.caughtDisplayMesh = null;
    }
    if (this.hookedFish) {
      this.hookedFish.state = 'patrol';
      this.hookedFish = null;
    }
    this.statusText = `Aim over ${getLocation(this.locationId).name} and hold Cast to fish.`;
    this.env.targetRing.visible = this.engineMode === 'playing';
    this.emitHud();
  }

  private getLineDistance(): number {
    return Math.hypot(this.bobberPos.x - this.anglerX, this.bobberPos.z - this.anglerZ);
  }

  private pickFishForBait(): SwimmingFish | null {
    const bait = getBait(this.baitId);
    const candidates = this.activeFish.filter((f) => f.state === 'patrol');
    if (candidates.length === 0) return null;

    let totalWeight = 0;
    const weights = candidates.map((f) => {
      const affinity = f.species.preferredBaits[bait.id] ?? 0.6;
      const timeBonus = f.species.bestTime.includes(this.settings.timeOfDay) ? 1.35 : 0.85;
      const weatherBonus = this.settings.weather === 'rain' && f.species.id === 'haruan' ? 1.3 : 1.0;
      const depthBonus =
        f.species.depthZone === 'bottom'
          ? this.targetDepthM >= 2.4 ? 1.4 : 0.9
          : f.species.depthZone === 'surface'
            ? this.targetDepthM <= 1.2 ? 1.4 : 0.9
            : this.targetDepthM >= 1.2 && this.targetDepthM <= 2.5 ? 1.3 : 0.95;
      const distBonus = Math.max(
        0.55,
        1.4 - Math.hypot(f.model.group.position.x - this.bobberPos.x, f.model.group.position.z - this.bobberPos.z) / 18
      );
      const w = Math.max(0.08, affinity * timeBonus * weatherBonus * depthBonus * distBonus);
      totalWeight += w;
      return w;
    });

    let r = Math.random() * totalWeight;
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) return candidates[i];
    }
    return candidates[0];
  }

  private completeCatch(): void {
    const fish = this.hookedFish;
    if (!fish) return;
    this.phase = 'caught';
    this.isReeling = false;
    this.rawCrankInput = 0;
    this.crankVelocity = 0;
    this.crankResistance = 0;
    this.backTorqueRadS = 0;
    this.dragSlipIntensity = 0;
    this.lineVibration = 0;
    this.fightWarning = 'none';
    this.warningIntensity = 0;
    this.fightStage = 'landing';
    this.snagActive = false;
    this.snagObstacleLabel = null;
    this.snagSeverity = 0;
    this.crankKeyActive = false;
    this.easeKeyActive = false;
    this.tension = 0;
    this.lineMat.color.copy(this.baseLineColor);
    this.env.bobberGroup.visible = false;
    this.fishingLine.visible = false;

    audioEngine.playCatchFanfare();
    haptics.catch(this.settings.hapticsEnabled);

    // Show celebratory 3D fish held up in front of angler!
    if (this.caughtDisplayMesh) this.scene.remove(this.caughtDisplayMesh);
    const trophy = createFishModel(fish.species.id, 0.95, this.maxAnisotropy);
    trophy.group.position.set(this.anglerX, JETTY_DECK_Y + 1.25, this.anglerZ - 0.52);
    trophy.group.rotation.set(0.15, Math.PI * 0.46, 0.12);
    this.caughtDisplayMesh = trophy.group;
    this.scene.add(this.caughtDisplayMesh);

    const rewardRm = Math.round(
      fish.species.baseValueRm * (0.7 + (fish.weightKg / fish.species.maxWeightKg) * 1.45)
    );

    const payload: LiveCatchPayload = {
      species: fish.species,
      weightKg: fish.weightKg,
      lengthCm: fish.lengthCm,
      rewardRm,
      baitName: getBait(this.baitId).name,
      isPersonalBestWeight: false,
      isPersonalBestLength: false,
    };

    // Remove caught fish and respawn fresh one in Sungai Kinta
    this.scene.remove(fish.model.group);
    this.activeFish = this.activeFish.filter((f) => f.id !== fish.id);
    this.hookedFish = null;
    this.spawnFish(fish.species);

    this.statusText = `Landed ${fish.species.localName} — ${fish.weightKg.toFixed(2)} kg`;
    this.callbacks.onCatch(payload);
    this.emitHud();
  }

  private failCatch(reason: 'lost' | 'snapped'): void {
    const fishName = this.hookedFish?.species.localName ?? null;
    if (reason === 'snapped') {
      audioEngine.playLineSnap();
      haptics.snap(this.settings.hapticsEnabled);
      this.statusText = 'Line snapped! Reduce drag next time when fish surge.';
    } else {
      audioEngine.playSplash(0.5);
      this.statusText = 'Fish threw the hook! Keep steady line tension.';
    }
    this.phase = reason;
    this.isReeling = false;
    this.rawCrankInput = 0;
    this.crankVelocity = 0;
    this.crankResistance = 0;
    this.backTorqueRadS = 0;
    this.dragSlipIntensity = 0;
    this.lineVibration = 0;
    this.fightWarning = 'none';
    this.warningIntensity = 0;
    this.fightStage = 'idle';
    this.snagActive = false;
    this.snagObstacleLabel = null;
    this.snagSeverity = 0;
    this.crankKeyActive = false;
    this.easeKeyActive = false;
    this.tension = 0;
    this.lineMat.color.copy(this.baseLineColor);
    this.env.bobberGroup.visible = false;
    this.fishingLine.visible = false;
    if (this.hookedFish) {
      this.hookedFish.state = 'patrol';
      this.hookedFish = null;
    }
    this.callbacks.onLineBrokenOrLost(reason, fishName);
    this.emitHud();
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      phase: this.phase,
      castPower: this.castPower,
      lineDistanceM: this.getLineDistance(),
      lineDepthM: this.phase === 'floating' || this.phase === 'nibble' || this.phase === 'bite' ? this.targetDepthM : 0,
      targetDepthM: this.targetDepthM,
      tension: this.tension,
      dragLevel: this.dragLevel,
      fishStamina: this.fishStamina,
      fishSurging: this.fishSurging,
      hookedFishName: this.hookedFish && (this.phase === 'fighting' || this.phase === 'landing') ? this.hookedFish.species.localName : null,
      statusText: this.statusText,
      biteTimeLeft: this.phase === 'bite' ? Math.max(0, this.biteTimer / this.biteDuration) : 0,
      canLand: this.phase === 'fighting' && this.getLineDistance() <= 3.8,
      isReeling: this.crankVelocity > 0.35,
      crankVelocityRadS: this.crankVelocity,
      isEasing: this.rawCrankInput < -0.5 || this.easeKeyActive,
      crankResistance: this.crankResistance,
      backTorqueRadS: this.backTorqueRadS,
      dragSlipIntensity: this.dragSlipIntensity,
      fightWarning: this.fightWarning,
      warningIntensity: this.warningIntensity,
      fightStage: this.fightStage,
      snagActive: this.snagActive,
      snagObstacleLabel: this.snagObstacleLabel,
      anglerX: this.anglerX,
      targetX: this.aimX,
      targetZ: this.aimZ,
      activeFishCount: this.activeFish.length,
    });
  }

  private updateFishingLine(dt: number): void {
    if (!this.fishingLine.visible || !this.angler) return;
    this.angler.getRodTipWorldPosition(_v1);
    _v2.copy(this.bobberPos);

    const posAttr = this.fishingLine.geometry.attributes.position as THREE.BufferAttribute;
    const slack =
      this.phase === 'fighting'
        ? Math.max(0, 1 - this.tension) * 0.44
        : this.phase === 'casting'
          ? 0.35
          : 0.68;
    const vibAmp =
      this.phase === 'fighting'
        ? this.lineVibration * (0.016 + this.tension * 0.036)
        : this.phase === 'bite'
          ? 0.025
          : 0;

    // Step 1: Seed initial catenary curve from rod tip to bobber/fish
    for (let i = 0; i < LINE_POINTS; i++) {
      const t = i / (LINE_POINTS - 1);
      const p = this.linePts[i];
      p.lerpVectors(_v1, _v2, t);
      const envelope = Math.sin(t * Math.PI);
      p.y -= envelope * slack;
      if (vibAmp > 0.001) {
        const freq = 11 + this.tension * 8;
        p.x += Math.sin(this.elapsedTime * 52 + t * freq) * envelope * vibAmp;
        p.y += Math.cos(this.elapsedTime * 44 + t * (freq * 0.8)) * envelope * vibAmp * 0.45;
      }
      this.lineFixedFlags[i] = false;
    }

    // Step 2: Check every interior line point against river rocks, fallen logs, jetty posts & sampan
    const obstacles = this.env.obstacles;
    let maxPen = 0;
    let hitLabel: string | null = null;
    if (this.phase !== 'casting') {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 1; i < LINE_POINTS - 1; i++) {
          const p = this.linePts[i];
          for (let j = 0; j < obstacles.length; j++) {
            const obs = obstacles[j];
            const pen = projectPointOutOfObstacle(p, obs, LINE_OBS_CLEARANCE, _v3);
            if (pen > 0) {
              this.lineFixedFlags[i] = true;
              if (pen > maxPen) {
                maxPen = pen;
                hitLabel = obs.label;
              }
            }
          }
        }
        // Smooth relaxation on non-colliding points so the line drapes tautly around deflected waypoints
        for (let i = 1; i < LINE_POINTS - 1; i++) {
          if (this.lineFixedFlags[i]) continue;
          const prev = this.linePts[i - 1];
          const next = this.linePts[i + 1];
          const p = this.linePts[i];
          p.x = p.x * 0.45 + (prev.x + next.x) * 0.275;
          p.y = p.y * 0.45 + (prev.y + next.y) * 0.275;
          p.z = p.z * 0.45 + (prev.z + next.z) * 0.275;
        }
      }
    }

    const wasSnagged = this.snagActive;
    this.snagCueCooldown = Math.max(0, this.snagCueCooldown - dt);
    if (maxPen > 0.015 && (this.phase === 'fighting' || this.phase === 'floating' || this.phase === 'nibble')) {
      this.snagActive = true;
      this.snagObstacleLabel = hitLabel;
      this.snagSeverity = THREE.MathUtils.clamp(maxPen / 0.65, 0.2, 1.0);
      if (!wasSnagged && this.snagCueCooldown <= 0) {
        audioEngine.playSnagCreak();
        haptics.snag(this.settings.hapticsEnabled);
        this.snagCueCooldown = 1.1;
      }
    } else {
      this.snagActive = false;
      this.snagObstacleLabel = null;
      this.snagSeverity = 0;
    }

    // Subtle visual tension warmth on fishing line during critical stress or obstacle rub
    if (this.phase === 'fighting' && this.tension > 0.74) {
      const t = THREE.MathUtils.clamp((this.tension - 0.74) / 0.24, 0, 1);
      this.lineMat.color.setRGB(
        THREE.MathUtils.lerp(this.baseLineColor.r, 1.0, t),
        THREE.MathUtils.lerp(this.baseLineColor.g, this.tension > 0.9 ? 0.28 : 0.68, t),
        THREE.MathUtils.lerp(this.baseLineColor.b, 0.22, t)
      );
    } else if (this.snagActive) {
      this.lineMat.color.setRGB(0.95, 0.76, 0.34);
    } else {
      this.lineMat.color.copy(this.baseLineColor);
    }

    for (let i = 0; i < LINE_POINTS; i++) {
      const p = this.linePts[i];
      posAttr.setXYZ(i, p.x, p.y, p.z);
    }
    posAttr.needsUpdate = true;
  }

  private updateSimulation(dt: number): void {
    this.elapsedTime += dt;
    this.env.update(this.elapsedTime, dt, this.settings.weather);

    // Keyboard walk on jetty
    let moveDir = this.walkInput;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveDir -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveDir += 1;
    moveDir = THREE.MathUtils.clamp(moveDir, -1, 1);

    if (this.engineMode === 'playing' && moveDir !== 0 && this.phase !== 'caught') {
      this.anglerX = THREE.MathUtils.clamp(this.anglerX + moveDir * dt * 2.5, -3.5, 3.5);
      this.angler?.root.position.set(this.anglerX, JETTY_DECK_Y, this.anglerZ);
    }
    this.env.waterBounceLight.position.x = this.anglerX + 0.15;

    // Target ring pulse
    this.env.targetRing.visible = this.engineMode === 'playing' && (this.phase === 'idle' || this.phase === 'charging');
    if (this.env.targetRing.visible) {
      this.env.targetRing.position.set(this.aimX, 0.05, this.aimZ);
      const s = 0.92 + Math.sin(this.elapsedTime * 3.2) * 0.08 + (this.phase === 'charging' ? this.castPower * 0.35 : 0);
      this.env.targetRing.scale.setScalar(s);
    }

    // Swimming Fish AI (steers clear of river boulders & fallen logs)
    const fishPosTmp = { x: 0, z: 0 };
    for (const fish of this.activeFish) {
      if (fish.state === 'patrol') {
        const t = this.elapsedTime * 0.45 * fish.speed + fish.phaseOffset;
        const tx = fish.homeX + Math.cos(t) * fish.wanderRadius;
        const tz = fish.homeZ + Math.sin(t * 0.72) * (fish.wanderRadius * 0.65);
        const dx = tx - fish.model.group.position.x;
        const dz = tz - fish.model.group.position.z;
        fishPosTmp.x = fish.model.group.position.x + dx * dt * 0.85;
        fishPosTmp.z = fish.model.group.position.z + dz * dt * 0.85;
        avoidObstaclesXZ(fishPosTmp, 0.55, this.env.obstacles, _v3);
        fish.model.group.position.x = fishPosTmp.x;
        fish.model.group.position.z = fishPosTmp.z;
        fish.model.group.position.y = fish.depthY + Math.sin(this.elapsedTime * 1.4 + fish.phaseOffset) * 0.06;
        if (Math.hypot(dx, dz) > 0.01) {
          fish.model.group.rotation.y = Math.atan2(dx, dz);
        }
        fish.model.animate(this.elapsedTime, 0.25);
      } else if (fish.state === 'approach' || fish.state === 'nibble') {
        const dx = this.bobberPos.x - fish.model.group.position.x;
        const dz = this.bobberPos.z - fish.model.group.position.z;
        fishPosTmp.x = fish.model.group.position.x + dx * dt * 1.5;
        fishPosTmp.z = fish.model.group.position.z + dz * dt * 1.5;
        avoidObstaclesXZ(fishPosTmp, 0.45, this.env.obstacles, _v3);
        fish.model.group.position.x = fishPosTmp.x;
        fish.model.group.position.z = fishPosTmp.z;
        fish.model.group.position.y = THREE.MathUtils.lerp(fish.model.group.position.y, -0.22, dt * 1.8);
        if (Math.hypot(dx, dz) > 0.02) {
          fish.model.group.rotation.y = Math.atan2(dx, dz);
        }
        fish.model.animate(this.elapsedTime, fish.state === 'nibble' ? 0.6 : 0.42);
      }
    }

    // Update raw rotary crank angular velocity decay & keyboard holds
    if (this.phase === 'floating' || this.phase === 'nibble' || this.phase === 'fighting') {
      if (this.crankKeyActive) {
        this.rawCrankInput = THREE.MathUtils.lerp(this.rawCrankInput, 12.5, Math.min(1, dt * 10));
        this.crankLastInputTime = this.elapsedTime;
      } else if (this.easeKeyActive) {
        this.rawCrankInput = THREE.MathUtils.lerp(this.rawCrankInput, -4.0, Math.min(1, dt * 10));
        this.crankLastInputTime = this.elapsedTime;
      } else if (this.elapsedTime - this.crankLastInputTime > 0.085) {
        // Decay smoothly to stop when player pauses turning
        this.rawCrankInput *= Math.exp(-14 * dt);
        if (Math.abs(this.rawCrankInput) < 0.08) this.rawCrankInput = 0;
      }

      if (this.phase !== 'fighting') {
        this.crankVelocity = this.rawCrankInput;
        this.crankResistance = 0;
        this.backTorqueRadS = 0;
        this.dragSlipIntensity = 0;
        this.fightWarning = 'none';
        this.warningIntensity = 0;
        this.fightStage = this.phase === 'nibble' ? 'nibble' : 'idle';
      }
      this.isReeling = this.crankVelocity > 0.35;

      // Quarter-turn mechanical ratchet audio + half-turn haptic detent (scaled by resistance & phase)
      if (Math.abs(this.crankVelocity) > 0.4) {
        this.crankTickAccum += Math.abs(this.crankVelocity) * dt;
        const quarterTurn = Math.PI * 0.5;
        if (this.crankTickAccum >= quarterTurn) {
          this.crankTickAccum -= quarterTurn;
          this.crankHapticCount++;
          const speedRatio = Math.min(1.5, Math.abs(this.crankVelocity) / 11.5);
          audioEngine.playCrankTick(speedRatio, this.crankVelocity < 0, this.crankResistance, this.fightStage);
          if (this.crankHapticCount % 2 === 0) {
            haptics.crankTick(this.settings.hapticsEnabled, this.crankResistance);
          }
        }
      }
    } else {
      this.rawCrankInput = 0;
      this.crankVelocity = 0;
      this.crankResistance = 0;
      this.backTorqueRadS = 0;
      this.dragSlipIntensity = 0;
      this.isReeling = false;
    }

    // Fishing State Machine
    let pose: AnglerPose = Math.abs(moveDir) > 0.01 ? 'walk' : 'idle';
    let bendAmount = 0;
    let bendSide = 0;
    let reelAngVel = this.crankVelocity;
    let tipVib = 0;

    if (this.phase === 'charging') {
      pose = 'charge';
      this.castPower += this.castDir * dt * 1.15;
      if (this.castPower >= 1.0) {
        this.castPower = 1.0;
        this.castDir = -1;
      } else if (this.castPower <= 0.1) {
        this.castPower = 0.1;
        this.castDir = 1;
      }
    } else if (this.phase === 'casting') {
      pose = 'cast';
      this.castTimer += dt;
      const t = Math.min(1, this.castTimer / this.castDuration);
      this.bobberPos.lerpVectors(this.castStart, this.castTarget, t);
      this.bobberPos.y += Math.sin(t * Math.PI) * (2.6 + this.castPower * 2.8);
      this.env.bobberGroup.position.copy(this.bobberPos);

      if (t >= 1) {
        this.phase = 'floating';
        this.bobberPos.y = this.bobberBaseY;
        const bait = getBait(this.baitId);
        // Quick engaging wait time scaled by bait affinity
        this.waitTimer = 2.6 + Math.random() * 3.8 * (1.2 - Math.min(0.4, bait.sinkRate * 0.25));
        this.nibbleCount = 0;
        this.statusText = 'Waiting for a bite... Slowly reel or hold steady.';
        audioEngine.playSplash(0.65);
        this.spawnRipple(this.bobberPos.x, this.bobberPos.z, 3.6, 1.5);
        this.spawnSplashDrops(this.bobberPos.x, this.bobberPos.z, 9, 0.8);
        this.emitHud();
      }
    } else if (this.phase === 'floating') {
      pose = 'wait';
      this.bobberPos.y = this.bobberBaseY + Math.sin(this.elapsedTime * 3.2) * 0.028;
      this.env.bobberGroup.position.copy(this.bobberPos);

      if (this.crankVelocity > 0.3) {
        const speedNorm = THREE.MathUtils.clamp(this.crankVelocity / 11.5, 0.05, 1.85);
        reelAngVel = this.crankVelocity;
        const dx = this.anglerX - this.bobberPos.x;
        const dz = this.anglerZ - this.bobberPos.z;
        const d = Math.hypot(dx, dz);
        if (d > 2.2) {
          const pullStep = dt * (this.snagActive ? 1.85 : 3.2) * speedNorm;
          const nextBob = {
            x: this.bobberPos.x + (dx / d) * pullStep,
            z: this.bobberPos.z + (dz / d) * pullStep,
          };
          avoidObstaclesXZ(nextBob, 0.35, this.env.obstacles, _v3);
          this.bobberPos.x = nextBob.x;
          this.bobberPos.z = nextBob.z;
          if (Math.random() < dt * 3.5 * speedNorm) {
            this.spawnRipple(this.bobberPos.x, this.bobberPos.z, 1.4, 0.8);
          }
        } else {
          this.resetToIdle();
        }
      }

      this.waitTimer -= dt;
      if (this.waitTimer <= 0) {
        const chosen = this.pickFishForBait();
        if (chosen) {
          this.hookedFish = chosen;
          chosen.state = 'nibble';
          this.phase = 'nibble';
          this.waitTimer = 0.9 + Math.random() * 0.8;
          this.nibbleCount = 1;
          this.statusText = 'Nibble! Get ready to hook...';
          audioEngine.playNibble();
          haptics.nibble(this.settings.hapticsEnabled);
          this.spawnRipple(this.bobberPos.x, this.bobberPos.z, 2.2, 1.0);
          this.emitHud();
        } else {
          this.waitTimer = 2.0;
        }
      }
    } else if (this.phase === 'nibble') {
      pose = 'wait';
      this.fightStage = 'nibble';
      bendAmount = 0.14 + Math.sin(this.elapsedTime * 18) * 0.06;
      tipVib = 0.25;
      this.bobberPos.y = this.bobberBaseY - 0.06 + Math.sin(this.elapsedTime * 18) * 0.04;
      this.env.bobberGroup.position.copy(this.bobberPos);

      this.waitTimer -= dt;
      if (this.waitTimer <= 0) {
        if (this.nibbleCount < 2 && Math.random() < 0.45) {
          this.nibbleCount++;
          this.waitTimer = 0.75 + Math.random() * 0.65;
          audioEngine.playNibble();
          haptics.nibble(this.settings.hapticsEnabled);
          this.spawnRipple(this.bobberPos.x, this.bobberPos.z, 2.5, 1.0);
        } else {
          this.phase = 'bite';
          this.biteDuration = this.hookedFish?.species.id === 'haruan' ? 2.4 : 3.0;
          this.biteTimer = this.biteDuration;
          this.statusText = 'STRIKE! Tap HOOK now!';
          audioEngine.playBiteAlert();
          haptics.strike(this.settings.hapticsEnabled);
          this.spawnRipple(this.bobberPos.x, this.bobberPos.z, 4.4, 1.5);
          this.spawnSplashDrops(this.bobberPos.x, this.bobberPos.z, 14, 1.1);
          this.emitHud();
        }
      }
    } else if (this.phase === 'bite') {
      pose = 'wait';
      bendAmount = 0.42 + Math.sin(this.elapsedTime * 24) * 0.08;
      tipVib = 0.75;
      this.bobberPos.y = -0.18 + Math.sin(this.elapsedTime * 20) * 0.05;
      this.env.bobberGroup.position.copy(this.bobberPos);
      this.biteTimer -= dt;
      if (this.biteTimer <= 0) {
        this.failCatch('lost');
      }
    } else if (this.phase === 'fighting' && this.hookedFish) {
      pose = 'fight';
      const fish = this.hookedFish;
      const rod = getRod(this.rodId);
      const reel = getReel(this.reelId);
      const line = getLine(this.lineId);
      const charSpec = CHARACTERS[this.characterId];
      const curDistPre = this.getLineDistance();

      // Species-specific tactile fight feel: Baung (heavy grind), Lampam (nimble dart), Haruan (explosive surge)
      const speciesResistanceBias =
        fish.species.id === 'baung' ? 0.16 : fish.species.id === 'haruan' ? 0.12 : -0.05;
      const speciesSurgeTorque =
        fish.species.id === 'haruan' ? 1.28 : fish.species.id === 'baung' ? 1.08 : 0.78;
      const speciesVibMult =
        fish.species.id === 'haruan' ? 1.35 : fish.species.id === 'baung' ? 0.92 : 1.12;

      // Alternate surging runs and resting phases
      this.surgeTimer -= dt;
      if (this.surgeTimer <= 0) {
        this.fishSurging = !this.fishSurging;
        this.surgeTimer = this.fishSurging
          ? 1.2 + Math.random() * 1.9 * fish.species.stamina
          : 0.9 + Math.random() * 1.3;
        this.surgeDir = Math.random() < 0.5 ? -1 : 1;
        if (this.fishSurging) {
          this.screenShake = Math.max(this.screenShake, fish.species.id === 'haruan' ? 0.24 : 0.15);
          this.spawnRipple(fish.model.group.position.x, fish.model.group.position.z, 4.2, 1.3);
          this.spawnSplashDrops(fish.model.group.position.x, fish.model.group.position.z, 12, 1.0);
          audioEngine.playSplash(fish.species.id === 'haruan' ? 0.92 : 0.72);
        }
      }

      const isTired = this.fishStamina < 0.36;
      const isNearBank = curDistPre <= 5.2 || isTired;
      this.fightStage = this.fishSurging && !isTired ? 'surge' : isNearBank ? 'near_bank' : 'steady';

      // Compute rotational resistance from Drag %, fish weight/species, tension %, and surge state
      const weightRatio = THREE.MathUtils.clamp(
        (fish.weightKg - fish.species.minWeightKg) / Math.max(0.1, fish.species.maxWeightKg - fish.species.minWeightKg),
        0,
        1
      );
      const rawResistance =
        0.1 +
        speciesResistanceBias +
        weightRatio * 0.2 +
        this.dragLevel * 0.18 +
        this.tension * 0.2 +
        (this.fishSurging && !isTired ? 0.16 * (0.5 + this.fishStamina * 0.5) : 0) +
        (this.snagActive ? 0.14 * this.snagSeverity : 0);
      this.crankResistance = THREE.MathUtils.clamp(rawResistance, 0.08, 0.85);

      // Compute fish pull vs tackle strength (drops cleanly as stamina depletes)
      const gearStrength =
        rod.maxTensionKg * line.strengthMultiplier * (1 + charSpec.dragBonus);
      const weightFactor = 0.65 + (fish.weightKg / fish.species.maxWeightKg) * 0.85;
      const staminaPullScale = 0.22 + this.fishStamina * 0.78;
      const rawPull =
        fish.species.pullStrength *
        weightFactor *
        (this.fishSurging ? (isTired ? 0.85 : 1.45) : 0.34) *
        staminaPullScale;

      const effectiveDrag = this.dragLevel * (reel.maxDragKg / 8.5);
      const rawCwNorm = THREE.MathUtils.clamp(Math.max(0, this.rawCrankInput) / 11.5, 0, 1.85);
      const easeCrank = Math.max(0, -Math.min(0, this.rawCrankInput / 11.5));

      // Back-torque / slip ONLY during strong energetic surges (never stalls tired/near-bank fish!)
      const isStrongSurge = this.fishSurging && this.fishStamina > 0.3 && curDistPre > 4.2;
      const surgeSlipForce = isStrongSurge
        ? Math.max(
            0,
            (rawPull * speciesSurgeTorque * (1.25 - this.dragLevel * 0.72) - effectiveDrag * 0.45) * 3.2
          )
        : 0;
      const targetBackTorque = isStrongSurge
        ? -THREE.MathUtils.clamp(1.3 + surgeSlipForce, 0, 8.0)
        : 0;
      this.backTorqueRadS = THREE.MathUtils.lerp(this.backTorqueRadS, targetBackTorque, Math.min(1, dt * 6.5));

      // Apply light, tactile resistance damping so CW cranking ALWAYS feels directly responsive
      let effectiveVel = this.rawCrankInput;
      if (effectiveVel > 0) {
        effectiveVel *= 1 - this.crankResistance * 0.34;
      }
      if (isStrongSurge && this.backTorqueRadS < -0.25) {
        // When player eases/stops during a strong surge, crank slips backwards cleanly;
        // when player cranks CW, resistance fights them without zeroing out pull-in progress!
        const backPullFactor = rawCwNorm > 0.2 ? 0.32 : 0.85;
        effectiveVel += this.backTorqueRadS * backPullFactor;
      }
      this.crankVelocity = THREE.MathUtils.clamp(effectiveVel, -12, 22);
      this.isReeling = rawCwNorm > 0.03;

      // Active drag slip intensity drives drag zing audio, crank jitter, and haptics
      const slipping = isStrongSurge && (this.crankVelocity < 0.25 || this.tension > 0.56);
      this.dragSlipIntensity = slipping
        ? THREE.MathUtils.clamp(
            Math.abs(this.backTorqueRadS) / 7.2 + (this.tension > 0.65 ? (this.tension - 0.65) * 1.05 : 0),
            0.15,
            1.0
          )
        : 0;

      const posCrank = Math.max(0, THREE.MathUtils.clamp(this.crankVelocity / 11.5, 0, 1.85));

      // Slight tension spike during surge cranking or snag rubbing; easing drops tension cleanly
      const snagTensionSpike = this.snagActive ? 0.09 + this.snagSeverity * 0.1 : 0;
      const crankTensionBoost = isStrongSurge
        ? rawCwNorm * 0.38
        : rawCwNorm * 0.14;
      const easeDrop = easeCrank * 0.34 + (this.easeKeyActive ? 0.15 : 0);

      const targetTension = THREE.MathUtils.clamp(
        (rawPull / Math.max(4.0, gearStrength)) * 2.8 * (0.52 + effectiveDrag * 0.78) +
          crankTensionBoost +
          snagTensionSpike -
          easeDrop -
          (rawCwNorm < 0.05 && !isStrongSurge ? 0.14 : 0),
        0.04,
        1.14
      );

      // Smooth responsive tension tracking
      const tensionRate = isStrongSurge && rawCwNorm > 0.2 ? 5.2 : easeCrank > 0.05 ? 4.8 : 3.8;
      this.tension = THREE.MathUtils.lerp(this.tension, targetTension, dt * tensionRate);
      this.tension = THREE.MathUtils.clamp(this.tension, 0, 1);

      // Drain fish stamina during active fight
      const fatigueRate = this.fishSurging ? 0.1 : 0.062;
      this.fishStamina = Math.max(0.05, this.fishStamina - dt * fatigueRate * (0.45 + this.tension));

      // Line distance update — clockwise cranking immediately pulls the fish closer whenever below snap threshold!
      const dx = this.bobberPos.x - this.anglerX;
      const dz = this.bobberPos.z - this.anglerZ;
      const dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist;
      const nz = dz / dist;

      // Gentle lateral zig-zag swimming (calmer when tired near bank)
      const lateralMove =
        this.surgeDir * (this.fishSurging && !isTired ? 2.1 : 0.55) * fish.species.swimSpeed * (0.45 + this.fishStamina * 0.55) * dt;
      let nextX = this.bobberPos.x + -nz * lateralMove;
      let nextZ = this.bobberPos.z + nx * lateralMove;

      // Fish counter-pull: noticeable during strong surges, minimal when Tired — Near Bank so cranking never stalls!
      if (isStrongSurge) {
        const pullOut =
          (0.65 + this.dragSlipIntensity * 0.72) *
          dt *
          (1.15 - this.dragLevel * 0.55) *
          staminaPullScale;
        nextX += nx * pullOut;
        nextZ += nz * pullOut;
      } else if (this.fishSurging && isTired) {
        const weakPull = 0.28 * dt * staminaPullScale;
        nextX += nx * weakPull;
        nextZ += nz * weakPull;
      }

      // Immediate responsive pull-in whenever player turns crank CW and tension is below snap threshold
      if (rawCwNorm > 0.025 && this.tension < 0.94) {
        const surgeFactor = isStrongSurge ? 0.56 : isTired || isNearBank ? 1.38 : 1.05;
        const snagDrag = this.snagActive ? Math.max(0.32, 0.72 - this.snagSeverity * 0.32) : 1.0;
        const driveSpeed = Math.max(rawCwNorm * 0.85, posCrank);
        const pullIn = reel.retrieveSpeed * 0.78 * driveSpeed * surgeFactor * snagDrag * dt;
        nextX -= nx * pullIn;
        nextZ -= nz * pullIn;
      } else if (this.crankVelocity < -0.35 && isStrongSurge) {
        // Only pay out controlled slack during strong surge or active CCW ease (never unfairly reset progress!)
        const giveLine = Math.min(0.85, Math.abs(this.crankVelocity) * 0.12) * dt;
        nextX += nx * giveLine;
        nextZ += nz * giveLine;
      }

      reelAngVel = this.crankVelocity;

      // Keep fish inside playable channel AND steer clear of solid rocks / fallen logs
      const clampedPos = {
        x: THREE.MathUtils.clamp(nextX, -15.5, 15.5),
        z: THREE.MathUtils.clamp(nextZ, -23.5, -1.6),
      };
      avoidObstaclesXZ(clampedPos, 0.52, this.env.obstacles, _v3);

      this.bobberPos.x = clampedPos.x;
      this.bobberPos.z = clampedPos.z;
      this.bobberPos.y = -0.1 + (this.fishSurging && !isTired && fish.species.id === 'haruan' ? Math.max(0, Math.sin(this.elapsedTime * 11)) * 0.55 : 0);
      this.env.bobberGroup.position.copy(this.bobberPos);

      fish.model.group.position.set(this.bobberPos.x, this.bobberPos.y - 0.12, this.bobberPos.z);
      fish.model.group.rotation.y = Math.atan2(this.surgeDir * -nz, this.surgeDir * nx);
      fish.model.animate(this.elapsedTime, isStrongSurge ? 1.0 : isNearBank ? 0.32 : 0.55);

      // Dynamic rod bend & high-frequency tip/line vibration tied to crank velocity, tension, and surge
      bendAmount = THREE.MathUtils.clamp(
        this.tension * 1.15 + posCrank * 0.18 + this.dragSlipIntensity * 0.22 + (this.snagActive ? 0.14 : 0),
        0.22,
        1.28
      );
      bendSide = THREE.MathUtils.clamp((this.bobberPos.x - this.anglerX) / 10, -1, 1);
      tipVib = THREE.MathUtils.clamp(
        (this.tension * 0.45 + (isStrongSurge ? 0.56 : 0.12) + Math.abs(this.crankVelocity) / 28 + (this.snagActive ? 0.3 : 0)) *
          speciesVibMult,
        0.08,
        1.45
      );
      this.lineVibration = tipVib;

      // Escalated audio drag zing tied to actual slip speed & fight phase
      const slipSpeedNorm = Math.abs(this.backTorqueRadS) / 6.0;
      audioEngine.updateReelDragTick(
        dt,
        slipping || (isStrongSurge && this.tension > 0.45),
        Math.max(this.tension, this.dragSlipIntensity),
        slipping,
        slipSpeedNorm,
        this.fightStage
      );

      // Warning state detection: snap risk, obstacle snag, slack, or surge slip
      this.warningCueCooldown = Math.max(0, this.warningCueCooldown - dt);
      if ((this.tension > 0.81 && rawCwNorm > 0.35) || this.tension > 0.89) {
        this.fightWarning = 'snap';
        this.warningIntensity = THREE.MathUtils.clamp((this.tension - 0.77) / 0.2, 0.3, 1.0);
        if (this.warningCueCooldown <= 0) {
          audioEngine.playWarningCue('snap');
          haptics.snapWarning(this.settings.hapticsEnabled);
          this.warningCueCooldown = 0.65;
        }
      } else if (this.snagActive) {
        this.fightWarning = 'snag';
        this.warningIntensity = this.snagSeverity;
      } else if (this.tension < 0.21 && !this.fishSurging && (rawCwNorm < 0.18 || this.slackTimer > 0.45)) {
        this.fightWarning = 'slack';
        this.warningIntensity = THREE.MathUtils.clamp((0.24 - this.tension) / 0.2, 0.3, 1.0);
        if (this.warningCueCooldown <= 0 && this.slackTimer > 0.55) {
          audioEngine.playWarningCue('slack');
          haptics.slackWarning(this.settings.hapticsEnabled);
          this.warningCueCooldown = 0.95;
        }
      } else if (isStrongSurge && this.dragSlipIntensity > 0.42 && this.crankVelocity < 0.2) {
        this.fightWarning = 'surge_slip';
        this.warningIntensity = this.dragSlipIntensity;
      } else {
        this.fightWarning = 'none';
        this.warningIntensity = 0;
      }

      // Phase-based haptic escalation: surging runs, heavy fights, near-bank exhaustion
      this.runVibeCooldown -= dt;
      this.nearBankVibeCooldown -= dt;
      this.nearBankSplashCooldown -= dt;
      if (isStrongSurge && this.runVibeCooldown <= 0) {
        this.runVibeCooldown = this.tension > 0.72 ? 0.52 : 0.84;
        if (this.tension > 0.72) {
          haptics.heavyFight(this.settings.hapticsEnabled);
        } else {
          haptics.fishRun(this.settings.hapticsEnabled);
        }
        this.screenShake = Math.max(
          this.screenShake,
          Math.min(0.24, this.tension * 0.16 + this.dragSlipIntensity * 0.08)
        );
      } else if (!this.fishSurging && isNearBank && this.nearBankVibeCooldown <= 0) {
        this.nearBankVibeCooldown = 1.45;
        haptics.nearBank(this.settings.hapticsEnabled);
        if (this.nearBankSplashCooldown <= 0) {
          this.nearBankSplashCooldown = 1.9;
          audioEngine.playNearBankRoll();
          this.spawnRipple(fish.model.group.position.x, fish.model.group.position.z, 2.4, 1.1);
        }
      }

      if (this.tension > 0.93) {
        // Extra forgiving snap window while clearing an obstacle snag
        this.highTensionTimer += dt * (this.snagActive ? 0.65 : 1.0);
        this.statusText = this.snagActive
          ? `Snag tension high (${this.snagObstacleLabel ?? 'Obstacle'})! Ease (Space) or move left/right!`
          : 'Danger! Line near snap — ease crank or drop drag!';
        if (this.highTensionTimer > 1.35) {
          this.failCatch('snapped');
        }
      } else {
        this.highTensionTimer = Math.max(0, this.highTensionTimer - dt * 0.9);
      }

      if (this.tension < 0.1 && !this.isReeling) {
        this.slackTimer += dt;
        if (this.slackTimer > 3.8) {
          this.failCatch('lost');
        }
      } else {
        this.slackTimer = Math.max(0, this.slackTimer - dt);
      }

      const curDist = this.getLineDistance();
      if (curDist <= 2.45 && (!this.fishSurging || isTired)) {
        this.completeCatch();
      } else if (curDist <= 3.8) {
        this.statusText = `${fish.species.localName} is exhausted near bank! Press NET FISH!`;
      } else if (this.fightWarning === 'snag') {
        this.statusText = `Line rubbing ${this.snagObstacleLabel ?? 'obstacle'}! Move left/right (A/D) or ease (Space).`;
      } else if (this.fightWarning === 'snap') {
        this.statusText = `Snap risk! Slow crank or ease drag (${fish.species.localName}).`;
      } else if (this.fightWarning === 'slack') {
        this.statusText = `Line slack! Crank clockwise to keep ${fish.species.localName} pinned.`;
      } else if (isStrongSurge) {
        this.statusText =
          this.dragSlipIntensity > 0.45
            ? `${fish.species.localName} ripping drag! Hold steady or ease!`
            : `${fish.species.localName} is making a run! Manage drag.`;
      } else if (isTired) {
        this.statusText = `${fish.species.localName} is tiring! Crank clockwise to bring it in!`;
      } else {
        this.statusText = `Reel ${fish.species.localName} in steadily!`;
      }
    } else if (this.phase === 'caught') {
      pose = 'celebrate';
      if (this.caughtDisplayMesh) {
        this.caughtDisplayMesh.position.x = this.anglerX;
        this.caughtDisplayMesh.position.y = JETTY_DECK_Y + 1.26 + Math.sin(this.elapsedTime * 3.0) * 0.04;
        this.caughtDisplayMesh.rotation.y = Math.PI * 0.48 + Math.sin(this.elapsedTime * 1.4) * 0.25;
      }
    }

    // Update angler animation & line geometry (with obstacle deflection)
    this.angler?.updateAnimation(
      pose,
      this.elapsedTime,
      dt,
      bendAmount,
      bendSide,
      this.castPower,
      reelAngVel,
      moveDir,
      tipVib
    );
    this.updateFishingLine(dt);

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        this.scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.ripples.splice(i, 1);
      } else {
        const t = r.age / r.maxAge;
        r.mesh.scale.setScalar(1 + t * r.maxScale);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.62;
      }
    }

    // Update splash droplets
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.age >= d.maxAge) {
        this.scene.remove(d.mesh);
        this.drops.splice(i, 1);
      } else {
        d.vy -= 9.8 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
      }
    }

    // Smooth camera choreography
    this.updateCamera(dt);

    // Emit HUD state smoothly (~18Hz)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.055) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateCamera(dt: number): void {
    let targetX = this.anglerX + 1.15;
    let targetY = JETTY_DECK_Y + 1.95;
    let targetZ = this.anglerZ + 3.6;
    let lookX = this.anglerX;
    let lookY = JETTY_DECK_Y + 1.15;
    let lookZ = -10.5;
    let targetFov = 50;

    if (this.engineMode === 'menu') {
      // Hero composition framing angler facing Sungai Kinta with natural 3/4 view showing face & river
      const drift = Math.sin(this.elapsedTime * 0.22) * 0.45;
      targetX = this.anglerX + 2.35 + drift;
      targetY = JETTY_DECK_Y + 1.62;
      targetZ = this.anglerZ - 2.45;
      lookX = this.anglerX + 0.1;
      lookY = JETTY_DECK_Y + 1.25;
      lookZ = this.anglerZ + 0.6;
      targetFov = 46;
    } else if (this.engineMode === 'character_preview') {
      // Front-facing portrait inspection view showing real face & outfit clearly!
      const orbitAngle = this.previewYaw + Math.sin(this.elapsedTime * 0.35) * 0.16;
      const radius = 2.65;
      targetX = this.anglerX + Math.sin(orbitAngle) * radius;
      targetY = JETTY_DECK_Y + 1.48;
      targetZ = this.anglerZ - Math.cos(orbitAngle) * radius;
      lookX = this.anglerX;
      lookY = JETTY_DECK_Y + 1.32;
      lookZ = this.anglerZ;
      targetFov = 40;
    } else if (this.cameraMode === 'first') {
      // Unobstructed eye-level 1P camera positioned clear of jetty props & angler body rig
      targetX = this.anglerX;
      targetY = JETTY_DECK_Y + 1.56;
      targetZ = this.anglerZ - 0.12;
      lookX = this.phase === 'floating' || this.phase === 'fighting' || this.phase === 'bite' || this.phase === 'nibble'
        ? THREE.MathUtils.lerp(this.anglerX, this.bobberPos.x, 0.55)
        : THREE.MathUtils.lerp(this.anglerX, this.aimX, 0.35);
      lookY = this.phase === 'fighting' ? 0.15 : 0.35;
      lookZ = this.phase === 'floating' || this.phase === 'fighting' || this.phase === 'bite' || this.phase === 'nibble'
        ? THREE.MathUtils.lerp(-10, this.bobberPos.z, 0.5)
        : -16.5;
      const crankFovPull =
        this.phase === 'fighting' ? Math.max(0, this.crankVelocity) * 0.14 : 0;
      targetFov =
        this.phase === 'fighting'
          ? 52 + (this.fishSurging ? 4.2 : 0) - crankFovPull - this.tension * 1.4
          : 52;
    } else {
      // Third-person gameplay camera over right shoulder
      targetX = this.anglerX + 1.25;
      targetY = JETTY_DECK_Y + 2.15;
      targetZ = this.anglerZ + 3.55;
      lookX =
        this.phase === 'fighting' || this.phase === 'floating' || this.phase === 'bite' || this.phase === 'nibble'
          ? THREE.MathUtils.lerp(this.anglerX, this.bobberPos.x, 0.52)
          : THREE.MathUtils.lerp(this.anglerX, this.aimX, 0.32);
      lookY = this.phase === 'caught' ? JETTY_DECK_Y + 1.25 : 0.45;
      lookZ =
        this.phase === 'fighting' || this.phase === 'floating' || this.phase === 'bite' || this.phase === 'nibble'
          ? THREE.MathUtils.lerp(-3, this.bobberPos.z, 0.6)
          : -10;
      if (this.phase === 'caught') {
        targetX = this.anglerX + 0.9;
        targetY = JETTY_DECK_Y + 1.55;
        targetZ = this.anglerZ - 2.2;
        lookX = this.anglerX;
        lookY = JETTY_DECK_Y + 1.3;
        lookZ = this.anglerZ;
      }
      const crankFovPull =
        this.phase === 'fighting' ? Math.max(0, this.crankVelocity) * 0.15 : 0;
      targetFov =
        this.phase === 'fighting'
          ? 49 + (this.fishSurging ? 4.6 : 0) - crankFovPull - this.tension * 1.6
          : 49;
    }

    const k = 1 - Math.exp(-5.2 * dt);
    this.camPos.x = THREE.MathUtils.lerp(this.camPos.x, targetX, k);
    this.camPos.y = THREE.MathUtils.lerp(this.camPos.y, targetY, k);
    this.camPos.z = THREE.MathUtils.lerp(this.camPos.z, targetZ, k);

    this.camLook.x = THREE.MathUtils.lerp(this.camLook.x, lookX, k);
    this.camLook.y = THREE.MathUtils.lerp(this.camLook.y, lookY, k);
    this.camLook.z = THREE.MathUtils.lerp(this.camLook.z, lookZ, k);

    // Subtle continuous micro-shake proportional to crank speed, tension, and surge runs
    const fightMicroShake =
      this.phase === 'fighting'
        ? this.tension * 0.022 +
          (this.fishSurging ? 0.032 : 0) +
          Math.min(1, Math.abs(this.crankVelocity) / 14) * 0.012
        : 0;
    const totalShake = this.screenShake + fightMicroShake;

    if (totalShake > 0.001) {
      this.camera.position.set(
        this.camPos.x + (Math.random() - 0.5) * totalShake,
        this.camPos.y + (Math.random() - 0.5) * totalShake,
        this.camPos.z
      );
      this.screenShake *= Math.exp(-8 * dt);
    } else {
      this.camera.position.copy(this.camPos);
    }

    this.camera.lookAt(this.camLook);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, k);
      this.camera.updateProjectionMatrix();
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.08);
    this.updateSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.env.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
