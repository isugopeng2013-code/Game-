import * as THREE from 'three';
import {
  createBarkTexture,
  createRockTexture,
  createTerrainBankTexture,
  createWaterNormalTexture,
  createWoodPlankTexture,
} from './textures';
import { TimeOfDay, WeatherType } from './types';

export interface EnvironmentHandle {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  waterUniforms: { uTime: { value: number }; uColor: { value: THREE.Color }; uDeepColor: { value: THREE.Color } };
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  rainPoints: THREE.Points;
  bobberGroup: THREE.Group;
  targetRing: THREE.Mesh;
  updateAtmosphere: (timeOfDay: TimeOfDay, weather: WeatherType, scene: THREE.Scene) => void;
  update: (time: number, dt: number, weather: WeatherType) => void;
}

export function createSungaiKintaEnvironment(anisotropy = 4): EnvironmentHandle {
  const group = new THREE.Group();

  const bankTex = createTerrainBankTexture(anisotropy);
  const rockTex = createRockTexture(anisotropy);
  const barkTex = createBarkTexture(anisotropy);
  const wood = createWoodPlankTexture(anisotropy);
  const waterNormal = createWaterNormalTexture(anisotropy);

  // ---- FLOWING SUNGAI KINTA WATER ----
  const waterUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color('#2c584e') },
    uDeepColor: { value: new THREE.Color('#132824') },
  };

  const waterGeo = new THREE.PlaneGeometry(180, 140, 64, 48);
  waterGeo.rotateX(-Math.PI / 2);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2c584e,
    roughness: 0.14,
    metalness: 0.25,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    transparent: true,
    opacity: 0.9,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float w1 = sin((position.x * 0.45) + uTime * 1.35) * 0.045;
         float w2 = cos((position.z * 0.55) - uTime * 0.95) * 0.032;
         float w3 = sin(((position.x + position.z) * 0.9) + uTime * 2.1) * 0.018;
         transformed.y += w1 + w2 + w3;`
      );
  };

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, 0, -28);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Dark riverbed floor underneath water
  const bedGeo = new THREE.PlaneGeometry(180, 140);
  bedGeo.rotateX(-Math.PI / 2);
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x221f18, roughness: 1.0 });
  const bedMesh = new THREE.Mesh(bedGeo, bedMat);
  bedMesh.position.set(0, -1.8, -28);
  group.add(bedMesh);

  // ---- NEAR RIVERBANK (Player side, z > 1.2) ----
  const nearBankGeo = new THREE.PlaneGeometry(150, 48, 48, 16);
  nearBankGeo.rotateX(-Math.PI / 2);
  const nPos = nearBankGeo.attributes.position;
  for (let i = 0; i < nPos.count; i++) {
    const x = nPos.getX(i);
    const z = nPos.getZ(i); // local -24 to +24
    const bankSlope = THREE.MathUtils.smoothstep(z, -24, -14);
    const undulation = Math.sin(x * 0.14) * 0.25 + Math.cos(x * 0.06 + z * 0.1) * 0.35;
    nPos.setY(i, -0.7 + bankSlope * 1.55 + Math.max(0, z + 10) * 0.08 + undulation * bankSlope);
  }
  nearBankGeo.computeVertexNormals();
  const bankMat = new THREE.MeshStandardMaterial({
    map: bankTex,
    roughness: 0.96,
    metalness: 0.0,
  });
  const nearBank = new THREE.Mesh(nearBankGeo, bankMat);
  nearBank.position.set(0, 0, 22);
  nearBank.receiveShadow = true;
  group.add(nearBank);

  // ---- FAR RIVERBANK & MISTY KINTA VALLEY HILLS (z < -29) ----
  const farBankGeo = new THREE.PlaneGeometry(180, 62, 64, 24);
  farBankGeo.rotateX(-Math.PI / 2);
  const fPos = farBankGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const z = fPos.getZ(i); // local -31 to +31 (front river edge at +31)
    const distFromWater = 31 - z;
    const slope = THREE.MathUtils.smoothstep(distFromWater, 0, 12);
    const hills =
      Math.max(0, distFromWater - 12) * 0.18 +
      (Math.sin(x * 0.09) * 1.4 + Math.cos(x * 0.045) * 2.2) * slope;
    const bankCurve = Math.sin(x * 0.05) * 1.8;
    fPos.setZ(i, z + bankCurve);
    fPos.setY(i, -0.6 + slope * 1.65 + hills * 0.45);
  }
  farBankGeo.computeVertexNormals();
  const farBank = new THREE.Mesh(farBankGeo, bankMat);
  farBank.position.set(0, 0, -56);
  farBank.receiveShadow = true;
  group.add(farBank);

  // Distant atmospheric hill silhouettes (Kinta Valley limestone & jungle ridge)
  const hillMat = new THREE.MeshStandardMaterial({
    color: 0x2f4335,
    roughness: 1.0,
    metalness: 0.0,
  });
  for (let i = 0; i < 6; i++) {
    const r = 18 + (i % 3) * 10;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, 14 + (i % 3) * 8, 9), hillMat);
    hill.scale.set(1.6, 0.72, 0.9);
    hill.position.set(-70 + i * 28, 3.8, -86 - (i % 2) * 10);
    group.add(hill);
  }

  // ---- TIMBER FISHING JETTY (Kampung Pisang river platform) ----
  const jettyGroup = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.02,
  });
  const postMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    roughness: 0.95,
  });

  // Main wooden platform top sits flush at y = 0.65 (angler feet sit at y = 0.65!)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.16, 4.2), deckMat);
  deck.position.set(0, 0.57, 1.8);
  deck.castShadow = true;
  deck.receiveShadow = true;
  jettyGroup.add(deck);

  // Subtle plank edge trim
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.14, 0.14), postMat);
  frontBeam.position.set(0, 0.55, -0.28);
  jettyGroup.add(frontBeam);

  // Timber pilings going down into river bed
  for (const px of [-4.4, -2.2, 0, 2.2, 4.4]) {
    for (const pz of [-0.08, 3.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 2.35, 10), postMat);
      post.position.set(px, -0.45, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      jettyGroup.add(post);
    }
  }
  // Low corner mooring posts with coiled rope accent
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb09464, roughness: 0.95 });
  for (const px of [-4.4, 4.4]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 10), postMat);
    cap.position.set(px, 0.86, -0.08);
    cap.castShadow = true;
    jettyGroup.add(cap);

    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 6, 16), ropeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(px, 0.82, -0.08);
    jettyGroup.add(coil);
  }

  // Tackle box & wooden bucket props sitting flush on the jetty (far sides so clear center!)
  const tackleBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.28, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x384d3b, roughness: 0.55, metalness: 0.12 })
  );
  tackleBox.position.set(-3.45, 0.79, 2.25);
  tackleBox.rotation.y = 0.28;
  tackleBox.castShadow = true;
  jettyGroup.add(tackleBox);

  const tackleLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.055, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x222923, roughness: 0.45, metalness: 0.2 })
  );
  tackleLid.position.set(-3.45, 0.955, 2.25);
  tackleLid.rotation.y = 0.28;
  jettyGroup.add(tackleLid);

  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.13, 0.32, 14),
    new THREE.MeshStandardMaterial({ color: 0x5c6469, roughness: 0.5, metalness: 0.35 })
  );
  bucket.position.set(3.4, 0.81, 2.0);
  bucket.castShadow = true;
  jettyGroup.add(bucket);

  // Small wooden folding camp chair on far right of jetty
  const chairCanvas = new THREE.MeshStandardMaterial({ color: 0x454f44, roughness: 0.9 });
  const chairFrame = new THREE.MeshStandardMaterial({ color: 0x262928, metalness: 0.7, roughness: 0.4 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.42), chairCanvas);
  chairSeat.position.set(3.6, 1.04, 2.85);
  chairSeat.rotation.y = -0.35;
  chairSeat.castShadow = true;
  jettyGroup.add(chairSeat);
  for (const [lx, lz] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6), chairFrame);
    leg.position.set(3.6 + lx, 0.84, 2.85 + lz);
    jettyGroup.add(leg);
  }
  group.add(jettyGroup);

  // ---- SUBMERGED REBA (Fallen river log & roots on left bank) ----
  const rebaGroup = new THREE.Group();
  const rebaMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92, color: 0x5b4a37 });
  const mainLog = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 6.2, 10), rebaMat);
  mainLog.rotation.set(0.18, 0.35, 1.32);
  mainLog.position.set(-8.6, 0.18, -9.2);
  mainLog.castShadow = true;
  rebaGroup.add(mainLog);
  for (let i = 0; i < 4; i++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.095, 2.2, 7), rebaMat);
    branch.rotation.set(0.3 + i * 0.25, i * 0.6, 0.5 - i * 0.25);
    branch.position.set(-9.6 + i * 0.8, 0.35 + (i % 2) * 0.2, -9.6 + i * 0.5);
    rebaGroup.add(branch);
  }
  group.add(rebaGroup);

  // ---- INSTANCED RIVER BOULDERS ----
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const rockMat = new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.92, metalness: 0.02 });
  const rockPositions: [number, number, number, number, number, number][] = [
    [-6.2, 0.15, -1.6, 1.1, 0.62, 0.9],
    [-7.8, 0.3, -2.5, 1.4, 0.78, 1.2],
    [6.4, 0.12, -1.2, 1.25, 0.55, 1.0],
    [8.2, 0.28, -3.1, 1.5, 0.75, 1.1],
    [-11.4, 0.4, -22, 2.1, 1.1, 1.5],
    [13.5, 0.25, -24, 2.4, 1.25, 1.7],
    [2.1, 0.05, -26.5, 1.6, 0.65, 1.3],
    [-16.2, 0.2, -11.5, 1.8, 0.8, 1.3],
    [15.8, 0.15, -14.2, 1.5, 0.7, 1.2],
    [-5.0, 0.48, 3.2, 0.9, 0.52, 0.8],
    [5.8, 0.45, 3.1, 1.0, 0.55, 0.85],
    [-21, 0.25, -24.5, 2.8, 1.3, 1.9],
    [23, 0.3, -26, 3.1, 1.4, 2.2],
  ];
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockPositions.length);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _s = new THREE.Vector3();
  const _p = new THREE.Vector3();
  const _col = new THREE.Color();
  rockPositions.forEach(([x, y, z, sx, sy, sz], i) => {
    _p.set(x, y, z);
    _e.set(i * 0.4, i * 1.1, i * 0.25);
    _q.setFromEuler(_e);
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    rockInst.setMatrixAt(i, _m);
    _col.setHSL(0.11, 0.05, 0.86 + (i % 4) * 0.045);
    rockInst.setColorAt(i, _col);
  });
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // ---- TROPICAL COCONUT PALMS & KAMPUNG TREES ----
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3f632e,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const frondGeo = new THREE.PlaneGeometry(0.65, 3.8, 2, 6);
  // Arch the palm frond realistically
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
      new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.94 })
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

  group.add(
    createCoconutPalm(-14.5, 0.6, -28.5, 8.2, 1.6),
    createCoconutPalm(-9.5, 0.7, -31.5, 9.6, -1.2),
    createCoconutPalm(12.2, 0.65, -29.2, 8.8, -1.4),
    createCoconutPalm(18.5, 0.7, -33.0, 10.2, 1.1),
    createCoconutPalm(-18.2, 0.8, 3.8, 9.4, 2.2),
    createCoconutPalm(17.4, 0.8, 4.2, 8.6, -1.8)
  );

  // Tropical broadleaf canopy trees framing both banks
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2f5027, roughness: 0.92 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x453526, roughness: 0.96 });
  const treeCoords: [number, number, number, number][] = [
    [-26, 0.7, -32, 1.25], [-19, 0.6, -35, 1.05], [-3, 0.9, -37, 1.4],
    [5.5, 0.8, -36, 1.2], [24, 0.7, -35, 1.35], [32, 1.1, -33, 1.5],
    [-34, 1.2, -31, 1.4], [1.5, 1.4, -44, 1.75], [-14, 1.5, -45, 1.65],
    [16, 1.4, -46, 1.8], [-11.5, 0.85, 6.2, 1.15], [11.8, 0.85, 6.5, 1.2],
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

  // ---- INSTANCED REEDS & RIVERBANK GRASS ----
  const reedGeo = new THREE.ConeGeometry(0.055, 1.25, 5);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x526b32, roughness: 0.9 });
  const reedCount = 130;
  const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  for (let i = 0; i < reedCount; i++) {
    const onFar = i > 58;
    const x = onFar
      ? -36 + ((i - 58) / 72) * 72 + (Math.random() - 0.5) * 2
      : (i % 2 === 0 ? -1 : 1) * (5.2 + Math.random() * 14);
    const z = onFar ? -26.5 + Math.random() * 2.5 : -0.6 + Math.random() * 4.2;
    const h = 0.7 + Math.random() * 0.95;
    _p.set(x, h * 0.35, z);
    _e.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
    _q.setFromEuler(_e);
    _s.set(0.85 + Math.random() * 0.4, h, 0.85 + Math.random() * 0.4);
    _m.compose(_p, _q, _s);
    reedInst.setMatrixAt(i, _m);
    _col.setHSL(0.24 + (Math.random() - 0.5) * 0.04, 0.36, 0.36 + Math.random() * 0.14);
    reedInst.setColorAt(i, _col);
  }
  reedInst.instanceMatrix.needsUpdate = true;
  if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;
  reedInst.computeBoundingSphere();
  group.add(reedInst);

  // ---- KAMPUNG PISANG STILT HOUSE (distant across river) ----
  const house = new THREE.Group();
  house.position.set(8.5, 1.15, -34.5);
  house.rotation.y = 0.18;
  const hWood = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92 });
  const hRoof = new THREE.MeshStandardMaterial({ color: 0x4b5154, roughness: 0.65, metalness: 0.35 });
  const hBody = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.5, 4.4), hWood);
  hBody.position.y = 2.15;
  house.add(hBody);
  // Warm subtle window glow visible at dusk/night
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xf4c97a,
    emissive: 0xde9e3b,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  for (const wx of [-1.7, 0.4, 2.1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.72), winMat);
    win.position.set(wx, 2.25, 2.22);
    house.add(win);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 1.85, 4), hRoof);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.22, 1, 0.88);
  roof.position.y = 4.25;
  house.add(roof);
  for (const sx of [-2.8, 0, 2.8]) {
    for (const sz of [-1.8, 1.8]) {
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 6), hWood);
      stilt.position.set(sx, 0.4, sz);
      house.add(stilt);
    }
  }
  group.add(house);

  // Small wooden kampung sampan tied near far left reeds
  const sampan = new THREE.Group();
  const sHull = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.42, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x4f3a27, roughness: 0.88 })
  );
  sHull.scale.set(1, 0.85, 0.92);
  sampan.add(sHull);
  sampan.position.set(-14.5, 0.14, -22.8);
  sampan.rotation.y = 0.25;
  group.add(sampan);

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

  // ---- CAST AIMING RETICLE ON WATER ----
  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 32),
    new THREE.MeshBasicMaterial({
      color: 0xd4a853,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.set(0, 0.05, -13);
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

  // ---- 3-POINT OUTDOOR LIGHTING RIG ----
  const hemiLight = new THREE.HemisphereLight(0xaad0dc, 0x3b492c, 0.85);
  hemiLight.position.set(0, 40, 0);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe7c2, 2.0);
  sunLight.position.set(22, 28, 12);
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

  const rimLight = new THREE.DirectionalLight(0x88b4cc, 0.65);
  rimLight.position.set(-18, 12, -28);
  group.add(rimLight);

  const updateAtmosphere = (timeOfDay: TimeOfDay, weather: WeatherType, scene: THREE.Scene) => {
    const presets: Record<
      TimeOfDay,
      { sky: string; fog: string; fogDens: number; sunCol: string; sunInt: number; hemiSky: string; hemiGnd: string; hemiInt: number; sunPos: [number, number, number]; winGlow: number; water: string }
    > = {
      morning: {
        sky: '#a7c2c4',
        fog: '#a5bebc',
        fogDens: 0.0145,
        sunCol: '#ffe2b8',
        sunInt: 2.05,
        hemiSky: '#b7dce0',
        hemiGnd: '#435234',
        hemiInt: 0.9,
        sunPos: [26, 20, 12],
        winGlow: 0.15,
        water: '#2f5f55',
      },
      noon: {
        sky: '#88b8d4',
        fog: '#98c0d4',
        fogDens: 0.0105,
        sunCol: '#fff6e3',
        sunInt: 2.45,
        hemiSky: '#a8d5ee',
        hemiGnd: '#4a5a38',
        hemiInt: 1.0,
        sunPos: [10, 38, 14],
        winGlow: 0.0,
        water: '#286058',
      },
      afternoon: {
        sky: '#c9be9e',
        fog: '#c4b898',
        fogDens: 0.013,
        sunCol: '#ffd08e',
        sunInt: 2.25,
        hemiSky: '#d4ccb0',
        hemiGnd: '#4b4b2e',
        hemiInt: 0.85,
        sunPos: [-24, 17, 10],
        winGlow: 0.25,
        water: '#33594a',
      },
      dusk: {
        sky: '#6a5b63',
        fog: '#5e5059',
        fogDens: 0.017,
        sunCol: '#ff9d5c',
        sunInt: 1.4,
        hemiSky: '#8a6f78',
        hemiGnd: '#2b2d22',
        hemiInt: 0.65,
        sunPos: [-30, 8, -14],
        winGlow: 1.35,
        water: '#253d3d',
      },
      night: {
        sky: '#111a24',
        fog: '#131d26',
        fogDens: 0.021,
        sunCol: '#7ca3c9',
        sunInt: 0.65,
        hemiSky: '#2c4158',
        hemiGnd: '#121a14',
        hemiInt: 0.45,
        sunPos: [-12, 26, -16],
        winGlow: 2.2,
        water: '#102126',
      },
    };

    const p = presets[timeOfDay];
    const cloudDim = weather === 'rain' ? 0.62 : weather === 'cloudy' ? 0.8 : 1.0;

    scene.background = new THREE.Color(p.sky).multiplyScalar(weather === 'rain' ? 0.68 : weather === 'cloudy' ? 0.85 : 1.0);
    scene.fog = new THREE.FogExp2(
      new THREE.Color(p.fog).multiplyScalar(weather === 'rain' ? 0.72 : weather === 'cloudy' ? 0.88 : 1.0),
      p.fogDens + (weather === 'rain' ? 0.008 : weather === 'cloudy' ? 0.004 : 0)
    );

    sunLight.color.set(p.sunCol);
    sunLight.intensity = p.sunInt * cloudDim;
    sunLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);
    hemiLight.color.set(p.hemiSky);
    hemiLight.groundColor.set(p.hemiGnd);
    hemiLight.intensity = p.hemiInt * (weather === 'rain' ? 0.85 : 1.0);
    winMat.emissiveIntensity = p.winGlow;
    waterMat.color.set(p.water);
    rainPoints.visible = weather === 'rain';
  };

  const update = (time: number, dt: number, weather: WeatherType) => {
    waterUniforms.uTime.value = time;
    // Animate flowing downstream current texture offset
    waterNormal.offset.x = (time * 0.075) % 1;
    waterNormal.offset.y = Math.sin(time * 0.15) * 0.04;

    if (weather === 'rain' && rainPoints.visible) {
      const attr = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rainCount; i++) {
        let y = attr.getY(i) - dt * 22;
        if (y < 0) y = 18;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  };

  return {
    group,
    waterMesh,
    waterUniforms,
    sunLight,
    hemiLight,
    rimLight,
    rainPoints,
    bobberGroup,
    targetRing,
    updateAtmosphere,
    update,
  };
}
