import * as THREE from 'three';
import {
  createFabricTexture,
  createIdentityFaceTexture,
  createKopiahTexture,
} from './textures';
import { FishermanCharacter, ReelSpec, RodSpec } from './types';

export type AnglerPose =
  | 'idle'
  | 'walk'
  | 'charge'
  | 'cast'
  | 'wait'
  | 'hook'
  | 'fight'
  | 'celebrate';

export interface AnglerModelHandle {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  rodGroup: THREE.Group;
  reelHandlePivot: THREE.Group;
  rodTipWorld: THREE.Vector3;
  setRodVisual: (rod: RodSpec, reel: ReelSpec) => void;
  setFirstPersonVisibility: (isFirstPerson: boolean) => void;
  updateAnimation: (
    pose: AnglerPose,
    time: number,
    dt: number,
    bendAmount: number,
    bendSide: number,
    chargePower: number,
    reelAngularVelocity: number,
    walkSpeed: number,
    tipVibration?: number
  ) => void;
  getRodTipWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
}

const ROD_SEGMENTS = 10;

export function createFishermanModel(
  character: FishermanCharacter,
  rod: RodSpec,
  reel: ReelSpec,
  anisotropy = 4
): AnglerModelHandle {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const w = character.buildWidth;
  const d = character.buildDepth;

  const skinMat = new THREE.MeshStandardMaterial({
    color: character.skinHex,
    roughness: 0.68,
    metalness: 0.02,
  });

  const shirtMat = new THREE.MeshStandardMaterial({
    map: createFabricTexture(character.shirtHex, anisotropy),
    roughness: 0.88,
    metalness: 0.0,
  });

  const vestMat = new THREE.MeshStandardMaterial({
    map: createFabricTexture(character.vestHex, anisotropy),
    roughness: 0.82,
    metalness: 0.04,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    map: createFabricTexture(character.pantsHex, anisotropy),
    roughness: 0.9,
    metalness: 0.0,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: character.bootsHex,
    roughness: 0.56,
    metalness: 0.08,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: character.id === 'poi' ? '#171514' : '#262422',
    roughness: 0.92,
    metalness: 0.0,
  });

  // ---- LEGS (pivot at hip y = 0.92m so boots sit flush on y = 0) ----
  const createLeg = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115 * w, 0.92, 0);

    // Thigh
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085 * w, 0.072 * w, 0.44, 14),
      pantsMat
    );
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    // Cargo pocket accent on thigh
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.14, 0.11),
      pantsMat
    );
    pocket.position.set(side * 0.082 * w, -0.2, 0);
    hip.add(pocket);

    // Knee joint
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.072 * w, 12, 10), pantsMat);
    knee.position.y = -0.44;
    hip.add(knee);

    // Calf
    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068 * w, 0.056 * w, 0.36, 14),
      pantsMat
    );
    calf.position.y = -0.62;
    calf.castShadow = true;
    hip.add(calf);

    // Fishing boot shaft
    const bootShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064 * w, 0.058 * w, 0.13, 12),
      bootMat
    );
    bootShaft.position.y = -0.82;
    bootShaft.castShadow = true;
    hip.add(bootShaft);

    // Boot foot
    const bootFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * w, 0.075, 0.25),
      bootMat
    );
    bootFoot.position.set(0, -0.882, 0.05);
    bootFoot.castShadow = true;
    bootFoot.receiveShadow = true;
    hip.add(bootFoot);

    return hip;
  };

  const leftLegPivot = createLeg(1);
  const rightLegPivot = createLeg(-1);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // ---- PELVIS & BELT ----
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.175 * w, 0.185 * w, 0.14, 16),
    pantsMat
  );
  pelvis.scale.set(1, 1, 0.72 * d);
  pelvis.position.y = 0.96;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.182 * w, 0.182 * w, 0.042, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a231c, roughness: 0.6, metalness: 0.1 })
  );
  belt.scale.set(1, 1, 0.74 * d);
  belt.position.y = 1.02;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.046, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xc29d53, metalness: 0.85, roughness: 0.25 })
  );
  buckle.position.set(0, 1.02, 0.14 * d);
  bodyGroup.add(buckle);

  // Waist tackle pouch on left side
  const pouch = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.12, 0.13),
    vestMat
  );
  pouch.position.set(0.2 * w, 0.99, 0.02);
  pouch.castShadow = true;
  bodyGroup.add(pouch);

  // ---- TORSO (Natural adult human proportions) ----
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215 * w, 0.172 * w, 0.44, 18),
    shirtMat
  );
  torso.scale.set(1, 1, 0.68 * d);
  torso.position.y = 1.24;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Utility fishing vest panels (left & right front + back)
  const vestBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.36 * w, 0.39, 0.075),
    vestMat
  );
  vestBack.position.set(0, 1.24, -0.1 * d);
  vestBack.castShadow = true;
  bodyGroup.add(vestBack);

  for (const side of [-1, 1]) {
    const vestPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.145 * w, 0.38, 0.065),
      vestMat
    );
    vestPanel.position.set(side * 0.105 * w, 1.24, 0.108 * d);
    vestPanel.castShadow = true;
    bodyGroup.add(vestPanel);

    // Chest fishing vest pockets
    const chestPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.095 * w, 0.09, 0.028),
      new THREE.MeshStandardMaterial({ color: character.id === 'poi' ? 0x364232 : 0x262d2a, roughness: 0.85 })
    );
    chestPocket.position.set(side * 0.105 * w, 1.3, 0.148 * d);
    bodyGroup.add(chestPocket);

    const lowerPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * w, 0.1, 0.032),
      new THREE.MeshStandardMaterial({ color: character.id === 'poi' ? 0x364232 : 0x262d2a, roughness: 0.85 })
    );
    lowerPocket.position.set(side * 0.105 * w, 1.14, 0.148 * d);
    bodyGroup.add(lowerPocket);
  }

  // Shoulders collar rounding
  const shoulderBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.43 * w, 14),
    shirtMat
  );
  shoulderBar.rotation.z = Math.PI / 2;
  shoulderBar.scale.set(0.85, 1, 0.9 * d);
  shoulderBar.position.y = 1.43;
  shoulderBar.castShadow = true;
  bodyGroup.add(shoulderBar);

  // ---- NECK & HEAD WITH REAL PHOTO IDENTITY ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.47, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056 * w, 0.064 * w, 0.11, 14),
    skinMat
  );
  neck.position.y = 0.04;
  neck.castShadow = true;
  headGroup.add(neck);

  // Cranium base sculpted slightly taller & oval for realistic human head
  const craniumGeo = new THREE.SphereGeometry(0.115, 28, 24);
  craniumGeo.scale(0.88 * (character.id === 'ke' ? 1.04 : 0.98), 1.09, 0.97);
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.position.y = 0.175;
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Subtle jaw contour for natural human profile
  const jawGeo = new THREE.SphereGeometry(0.088, 18, 14);
  jawGeo.scale(0.88 * (character.id === 'ke' ? 1.06 : 0.95), 0.72, 0.88);
  const jaw = new THREE.Mesh(jawGeo, skinMat);
  jaw.position.set(0, 0.125, 0.024);
  headGroup.add(jaw);

  // Curved front face plate carrying the character's REAL uploaded reference photo!
  const faceTexture = createIdentityFaceTexture(
    character.id,
    character.skinHex,
    character.referencePhoto,
    anisotropy
  );
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTexture,
    roughness: 0.74,
    metalness: 0.01,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  // Spherical front cap centered directly over +Z (face forward)
  const faceGeo = new THREE.SphereGeometry(
    0.1165,
    24,
    20,
    Math.PI * 0.5 - 0.82,
    1.64,
    Math.PI * 0.5 - 0.78,
    1.56
  );
  faceGeo.scale(0.89 * (character.id === 'ke' ? 1.04 : 0.98), 1.06, 0.99);
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.y = 0.172;
  headGroup.add(faceMesh);

  // Sculpted ears
  const earGeo = new THREE.SphereGeometry(0.026, 10, 8);
  earGeo.scale(0.45, 1.05, 0.72);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * (character.id === 'ke' ? 0.105 : 0.098), 0.168, -0.004);
    headGroup.add(ear);
  }

  // Distinct character hair / headwear matching the TWO uploaded photos
  if (character.id === 'poi') {
    // POI: Short dark slightly wavy black hair combed forward over forehead
    const hairCapGeo = new THREE.SphereGeometry(0.118, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
    hairCapGeo.scale(0.92, 1.08, 1.02);
    const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
    hairCap.position.set(0, 0.184, -0.008);
    hairCap.castShadow = true;
    headGroup.add(hairCap);

    // Back hair fade
    const backHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.108, 16, 12, Math.PI * 0.5, Math.PI, Math.PI * 0.25, Math.PI * 0.5),
      hairMat
    );
    backHair.scale.set(0.9, 1.05, 0.95);
    backHair.position.set(0, 0.17, -0.022);
    headGroup.add(backHair);

    // Soft wispy bangs matching photo 1
    for (let i = -3; i <= 3; i++) {
      const bang = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.011, 0.028, 4, 6),
        hairMat
      );
      bang.position.set(i * 0.021, 0.252 + (i % 2 === 0 ? 0.005 : -0.004), 0.092 - Math.abs(i) * 0.008);
      bang.rotation.set(0.55, i * 0.12, i * 0.18);
      headGroup.add(bang);
    }
  } else {
    // K.E.: Distinctive knitted taupe-grey kopiah cap matching photo 2 + short faded side hair
    const kopiahTex = createKopiahTexture(anisotropy);
    const kopiahMat = new THREE.MeshStandardMaterial({
      map: kopiahTex,
      roughness: 0.94,
      metalness: 0.0,
    });
    const kopiahGeo = new THREE.SphereGeometry(0.121, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48);
    kopiahGeo.scale(0.94, 1.02, 1.0);
    const kopiah = new THREE.Mesh(kopiahGeo, kopiahMat);
    kopiah.position.set(0, 0.205, -0.006);
    kopiah.castShadow = true;
    headGroup.add(kopiah);

    // Lower rim band of kopiah
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.109, 0.012, 8, 28),
      kopiahMat
    );
    rim.scale.set(0.96, 1.03, 1.0);
    rim.rotation.x = Math.PI / 2 - 0.1;
    rim.position.set(0, 0.215, -0.003);
    headGroup.add(rim);

    // Short cropped dark hair on back and temples below kopiah
    const sideBackHair = new THREE.Mesh(
      new THREE.CylinderGeometry(0.102, 0.092, 0.075, 16, 1, false, Math.PI * 0.65, Math.PI * 1.7),
      hairMat
    );
    sideBackHair.scale.set(0.96, 1, 0.96);
    sideBackHair.position.set(0, 0.182, -0.02);
    headGroup.add(sideBackHair);
  }

  // ---- ARMS (Articulated Shoulder -> Elbow -> Hand) ----
  const createArm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235 * w, 1.42, 0);

    // Short shirt sleeve
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064 * w, 0.062 * w, 0.19, 12),
      shirtMat
    );
    sleeve.position.y = -0.09;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    // Upper arm skin
    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052 * w, 0.047 * w, 0.14, 12),
      skinMat
    );
    upper.position.y = -0.22;
    upper.castShadow = true;
    shoulder.add(upper);

    // Forearm pivot (elbow)
    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.29, 0);
    shoulder.add(forearmPivot);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046 * w, 0.036 * w, 0.27, 12),
      skinMat
    );
    forearm.position.y = -0.135;
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    // Wristwatch / angler bracelet on left arm
    if (side === 1) {
      const watch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12),
        new THREE.MeshStandardMaterial({ color: 0x222526, metalness: 0.5, roughness: 0.3 })
      );
      watch.position.y = -0.23;
      forearmPivot.add(watch);
    }

    // Hand
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.038 * w, 10, 8),
      skinMat
    );
    hand.scale.set(0.85, 1.1, 0.72);
    hand.position.y = -0.285;
    forearmPivot.add(hand);

    return { shoulder, forearmPivot };
  };

  const rightArm = createArm(-1);
  const leftArm = createArm(1);
  bodyGroup.add(rightArm.shoulder, leftArm.shoulder);

  // ---- REALISTIC FLEXIBLE FISHING ROD & SPINNING REEL ----
  // Dedicated clean first-person anchor on root (sibling of bodyGroup) so 1P hides 100% of body/vest/sleeve meshes
  const fpRodRoot = new THREE.Group();
  fpRodRoot.position.set(-0.18, 1.24, 0.84);
  root.add(fpRodRoot);

  const rodGroup = new THREE.Group();
  rodGroup.position.set(0, -0.28, 0.04);
  rodGroup.rotation.set(Math.PI * 0.28, 0, 0);
  rightArm.forearmPivot.add(rodGroup);

  const corkMat = new THREE.MeshStandardMaterial({ color: 0xb28b5a, roughness: 0.78 });
  const rodBlankMat = new THREE.MeshStandardMaterial({
    color: rod.color,
    roughness: 0.24,
    metalness: 0.65,
  });
  const reelBodyMat = new THREE.MeshStandardMaterial({
    color: reel.color,
    roughness: 0.2,
    metalness: 0.9,
  });
  const spoolMat = new THREE.MeshStandardMaterial({
    color: 0xd4aa5a,
    roughness: 0.18,
    metalness: 0.92,
  });
  const guideMat = new THREE.MeshStandardMaterial({
    color: 0xe0e6e4,
    metalness: 0.92,
    roughness: 0.16,
  });
  const tipAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe65b3d,
    emissive: 0x5c1f12,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  // Butt grip & cork handle
  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.04, 12), reelBodyMat);
  buttCap.position.y = -0.24;
  rodGroup.add(buttCap);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.42, 12), corkMat);
  handle.position.y = -0.02;
  rodGroup.add(handle);

  // Spinning Reel mounted beneath handle
  const reelMount = new THREE.Group();
  reelMount.position.set(0, 0.06, -0.075);
  rodGroup.add(reelMount);

  const reelStem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.08), reelBodyMat);
  reelStem.position.set(0, 0, 0.03);
  reelMount.add(reelStem);

  const reelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.055, 14), reelBodyMat);
  reelBody.rotation.x = Math.PI / 2;
  reelMount.add(reelBody);

  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.048, 16), spoolMat);
  spool.rotation.x = Math.PI / 2;
  spool.position.set(0, 0.025, -0.01);
  reelMount.add(spool);

  const reelHandlePivot = new THREE.Group();
  reelHandlePivot.position.set(0.036, 0, 0);
  reelMount.add(reelHandlePivot);

  const handleArm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.062, 0.01), guideMat);
  handleArm.position.y = 0.024;
  reelHandlePivot.add(handleArm);

  const handleKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.028, 10), corkMat);
  handleKnob.rotation.z = Math.PI / 2;
  handleKnob.position.set(0.016, 0.05, 0);
  reelHandlePivot.add(handleKnob);

  // Segmented flexible rod blank (bends dynamically!)
  const rodSegments: THREE.Group[] = [];
  const segLen = 0.21;
  let parentObj: THREE.Object3D = rodGroup;
  for (let i = 0; i < ROD_SEGMENTS; i++) {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, i === 0 ? 0.19 : segLen, 0);
    const rBot = THREE.MathUtils.lerp(0.014, 0.0032, i / ROD_SEGMENTS);
    const rTop = THREE.MathUtils.lerp(0.014, 0.0026, (i + 1) / ROD_SEGMENTS);
    const blank = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, segLen + 0.01, 8),
      i >= ROD_SEGMENTS - 2 ? tipAccentMat : rodBlankMat
    );
    blank.position.y = segLen * 0.5;
    blank.castShadow = true;
    segGroup.add(blank);

    // Stainless guide rings
    if (i % 2 === 0 || i === ROD_SEGMENTS - 1) {
      const ringRadius = THREE.MathUtils.lerp(0.018, 0.006, i / ROD_SEGMENTS);
      const guide = new THREE.Mesh(new THREE.TorusGeometry(ringRadius, 0.0022, 6, 12), guideMat);
      guide.position.set(0, segLen * 0.9, -ringRadius - 0.006);
      segGroup.add(guide);
    }

    parentObj.add(segGroup);
    rodSegments.push(segGroup);
    parentObj = segGroup;
  }

  const tipMarker = new THREE.Object3D();
  tipMarker.position.set(0, segLen, 0);
  parentObj.add(tipMarker);

  const rodTipWorld = new THREE.Vector3();
  let curBend = 0;
  let curSide = 0;
  let curPower = 0;
  let animPhase = 0;

  root.scale.setScalar(character.heightScale);

  const setRodVisual = (nextRod: RodSpec, nextReel: ReelSpec) => {
    rodBlankMat.color.set(nextRod.color);
    reelBodyMat.color.set(nextReel.color);
  };

  let firstPersonActive = false;
  const setFirstPersonVisibility = (isFirstPerson: boolean) => {
    firstPersonActive = isFirstPerson;
    // Hide 100% of body meshes (vest panels, pockets, sleeves, torso, head, legs) to eliminate any 1P camera obstruction
    bodyGroup.visible = !isFirstPerson;

    if (isFirstPerson) {
      if (rodGroup.parent !== fpRodRoot) {
        fpRodRoot.add(rodGroup);
      }
      rodGroup.position.set(0, 0, 0);
      rodGroup.scale.setScalar(0.38);
      rodGroup.rotation.set(0.78, -0.35, 0.08);
    } else {
      if (rodGroup.parent !== rightArm.forearmPivot) {
        rightArm.forearmPivot.add(rodGroup);
      }
      rodGroup.position.set(0, -0.28, 0.04);
      rodGroup.scale.setScalar(1);
      rodGroup.rotation.set(Math.PI * 0.28, 0, 0);
    }
  };

  const updateAnimation = (
    pose: AnglerPose,
    time: number,
    dt: number,
    bendAmount: number,
    bendSide: number,
    chargePower: number,
    reelAngularVelocity: number,
    walkSpeed: number,
    tipVibration = 0
  ) => {
    const k = 1 - Math.exp(-10 * dt);
    curBend = THREE.MathUtils.lerp(curBend, bendAmount, k);
    curSide = THREE.MathUtils.lerp(curSide, bendSide, k);
    curPower = THREE.MathUtils.lerp(curPower, chargePower, k);

    const breathe = Math.sin(time * 2.1) * 0.012;
    bodyGroup.position.y = breathe;

    let rArmX = -0.85;
    let rArmZ = 0.06;
    let rForeX = -0.55;
    let lArmX = -0.9;
    let lArmZ = -0.18;
    let lForeX = -0.58;
    let rodPitch = 1.02;
    let torsoPitch = 0.04;
    let headPitch = 0.08;

    if (pose === 'walk') {
      animPhase += dt * 7.5;
      const swing = Math.sin(animPhase) * Math.min(1, Math.abs(walkSpeed) * 0.8);
      leftLegPivot.rotation.x = swing * 0.36;
      rightLegPivot.rotation.x = -swing * 0.36;
      bodyGroup.position.y = Math.abs(Math.cos(animPhase)) * 0.025;
      torsoPitch = 0.06;
    } else {
      leftLegPivot.rotation.x = THREE.MathUtils.lerp(leftLegPivot.rotation.x, 0.04, k);
      rightLegPivot.rotation.x = THREE.MathUtils.lerp(rightLegPivot.rotation.x, -0.05, k);
    }

    if (pose === 'charge') {
      rArmX = -1.65 - curPower * 0.75;
      rForeX = -0.45 - curPower * 0.3;
      lArmX = -1.35 - curPower * 0.45;
      rodPitch = 0.35 - curPower * 0.55;
      torsoPitch = -0.12 - curPower * 0.14;
      headPitch = -0.04;
    } else if (pose === 'cast') {
      rArmX = -1.15;
      rForeX = -0.22;
      lArmX = -1.0;
      rodPitch = 1.38;
      torsoPitch = 0.14;
    } else if (pose === 'wait') {
      rArmX = -0.78 + Math.sin(time * 1.4) * 0.03;
      rForeX = -0.62;
      lArmX = -0.86;
      lForeX = -0.68;
      rodPitch = 0.96 + Math.sin(time * 1.4) * 0.025;
      torsoPitch = 0.05;
    } else if (pose === 'hook') {
      rArmX = -1.75;
      rForeX = -0.45;
      lArmX = -1.45;
      rodPitch = 0.45;
      torsoPitch = -0.18;
    } else if (pose === 'fight') {
      rArmX = -1.25 + Math.sin(time * 9.0) * 0.05 * curBend;
      rArmZ = curSide * 0.22;
      rForeX = -0.62;
      lArmX = -1.1;
      lForeX = -0.78;
      rodPitch = 0.72 + curBend * 0.35;
      torsoPitch = -0.1 - curBend * 0.12;
      headPitch = 0.14;
    } else if (pose === 'celebrate') {
      rArmX = -1.45;
      rForeX = -0.5;
      lArmX = -1.55;
      lForeX = -0.6;
      rodPitch = 0.55;
      torsoPitch = -0.06;
      headPitch = 0.02;
    }

    if (firstPersonActive) {
      // Clean unobstructed 1P rod, cork handle & spinning reel framing over the water
      let fpPitch = 0.78 + Math.sin(time * 1.4) * 0.015;
      let fpYaw = -0.35;
      let fpRoll = 0.08;
      let fpYOffset = Math.sin(time * 1.4) * 0.008;
      if (pose === 'charge') {
        fpPitch = 0.36 - curPower * 0.28;
        fpYOffset = curPower * 0.04;
      } else if (pose === 'cast') {
        fpPitch = 1.18;
        fpYOffset = -0.04;
      } else if (pose === 'wait') {
        fpPitch = 0.74 + Math.sin(time * 1.4) * 0.014;
      } else if (pose === 'hook') {
        fpPitch = 0.38;
        fpYOffset = 0.06;
      } else if (pose === 'fight') {
        fpPitch = 0.62 + curBend * 0.32;
        fpRoll = 0.08 - curSide * 0.14;
        fpYaw = -0.32 + curSide * 0.12;
        fpYOffset = -0.02 + Math.sin(time * 8.5) * 0.01 * curBend;
      }
      fpRodRoot.position.set(-0.18, 1.24 + fpYOffset, 0.84);
      rodGroup.rotation.x = THREE.MathUtils.lerp(rodGroup.rotation.x, fpPitch, k);
      rodGroup.rotation.y = THREE.MathUtils.lerp(rodGroup.rotation.y, fpYaw, k);
      rodGroup.rotation.z = THREE.MathUtils.lerp(rodGroup.rotation.z, fpRoll, k);
    } else {
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, rArmX, k);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, rArmZ, k);
      rightArm.forearmPivot.rotation.x = THREE.MathUtils.lerp(rightArm.forearmPivot.rotation.x, rForeX, k);
      leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, lArmX, k);
      leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, lArmZ, k);
      leftArm.forearmPivot.rotation.x = THREE.MathUtils.lerp(leftArm.forearmPivot.rotation.x, lForeX, k);
      rodGroup.rotation.x = THREE.MathUtils.lerp(rodGroup.rotation.x, rodPitch, k);
      rodGroup.rotation.y = THREE.MathUtils.lerp(rodGroup.rotation.y, 0, k);
      rodGroup.rotation.z = THREE.MathUtils.lerp(rodGroup.rotation.z, 0, k);
      bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, torsoPitch, k);
      headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, headPitch, k);
    }

    if (Math.abs(reelAngularVelocity) > 0.05) {
      reelHandlePivot.rotation.x += dt * reelAngularVelocity;
    }

    // Flexible progressive rod curve (tips bend exponentially more than butt section)
    const vib = Math.max(0, Math.min(1.5, tipVibration));
    for (let i = 0; i < ROD_SEGMENTS; i++) {
      const frac = (i + 1) / ROD_SEGMENTS;
      const tipWeight = Math.max(0, frac - 0.35) / 0.65;
      const tremorX = vib * tipWeight * tipWeight * Math.sin(time * 36 + i * 0.9) * 0.085;
      const tremorZ = vib * tipWeight * Math.sin(time * 27 + i * 1.1) * 0.04;
      const segBend = curBend * (0.04 + frac * frac * 0.24) * rod.flexFactor + tremorX;
      const lateral = curSide * curBend * frac * 0.08 + tremorZ;
      rodSegments[i].rotation.x = segBend;
      rodSegments[i].rotation.z = lateral;
    }
  };

  const getRodTipWorldPosition = (out: THREE.Vector3): THREE.Vector3 => {
    root.updateMatrixWorld(true);
    tipMarker.getWorldPosition(out);
    rodTipWorld.copy(out);
    return out;
  };

  return {
    root,
    bodyGroup,
    headGroup,
    rightArmPivot: rightArm.shoulder,
    leftArmPivot: leftArm.shoulder,
    rightForearmPivot: rightArm.forearmPivot,
    leftForearmPivot: leftArm.forearmPivot,
    leftLegPivot,
    rightLegPivot,
    rodGroup,
    reelHandlePivot,
    rodTipWorld,
    setRodVisual,
    setFirstPersonVisibility,
    updateAnimation,
    getRodTipWorldPosition,
  };
}
