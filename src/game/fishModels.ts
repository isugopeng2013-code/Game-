import * as THREE from 'three';
import { createFinRayTexture, createFishPbrTextures } from './textures';
import { FishSpeciesId } from './types';

export interface FishModelHandle {
  group: THREE.Group;
  tailPivot: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  lengthUnits: number;
  animate: (time: number, swimRate: number, thrash?: number, airborne?: boolean) => void;
}

/**
 * Builds a high-resolution anatomically lofted fish body geometry (+Z snout, -Z tail)
 * with realistic species-accurate dorsal/ventral profiles and gill flare.
 */
function buildOrganicBodyGeometry(species: FishSpeciesId): THREE.BufferGeometry {
  const stations = 22;
  const rings = 22;
  const bodyLen = species === 'haruan' ? 1.38 : species === 'baung' ? 1.12 : 1.02;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= stations; i++) {
    const t = i / stations; // 0 = snout, 1 = caudal peduncle
    const z = (0.5 - t) * bodyLen;

    let halfW = 0.01;
    let halfHTop = 0.01;
    let halfHBot = 0.01;

    if (species === 'lampam') {
      // Deep-bodied silver barb (Barbonymus schwanenfeldii)
      const env = Math.pow(Math.sin(Math.pow(t, 0.72) * Math.PI), 0.92);
      const hump = Math.exp(-Math.pow((t - 0.34) / 0.24, 2)) * 0.055;
      halfW = Math.max(0.008, env * 0.105);
      halfHTop = Math.max(0.008, env * 0.265 + hump);
      halfHBot = Math.max(0.008, env * 0.245);
    } else if (species === 'baung') {
      // Broad-headed tapering river catfish (Hemibagrus nemurus)
      const env = Math.sin(Math.pow(t, 0.56) * Math.PI);
      const headBroad = Math.exp(-Math.pow((t - 0.16) / 0.14, 2)) * 0.045;
      const flat = t < 0.26 ? 0.76 : 1.0;
      halfW = Math.max(0.01, env * 0.148 + headBroad);
      halfHTop = Math.max(0.008, env * 0.125 * flat);
      halfHBot = Math.max(0.008, env * 0.108 * (t < 0.28 ? 0.72 : 1.0));
    } else {
      // Elongated cylindrical predator snakehead (Channa striata)
      const env = Math.pow(Math.sin(Math.pow(t, 0.68) * Math.PI), 0.85);
      const headFlat = t < 0.24 ? 0.74 : 1.0;
      halfW = Math.max(0.009, env * 0.112 + (t < 0.22 ? 0.014 : 0));
      halfHTop = Math.max(0.008, env * 0.098 * headFlat);
      halfHBot = Math.max(0.008, env * 0.094 * (t < 0.24 ? 0.82 : 1.0));
    }

    // Subtle operculum / gill-cover flare around t = 0.20–0.28
    const gillFlare = Math.exp(-Math.pow((t - 0.24) / 0.045, 2)) * 0.012;
    halfW += gillFlare;

    for (let j = 0; j <= rings; j++) {
      const a = (j / rings) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = ca * halfW;
      const y = sa >= 0 ? sa * halfHTop : sa * halfHBot;

      // Subtle dorsal spine sharpening
      const spine = sa > 0.7 && species === 'lampam' ? 0.92 : 1.0;
      positions.push(x * spine, y, z);
      uvs.push(t, 1 - (sa * 0.5 + 0.5));
    }
  }

  const stride = rings + 1;
  for (let i = 0; i < stations; i++) {
    for (let j = 0; j < rings; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createFishModel(
  species: FishSpeciesId,
  scale = 1.0,
  anisotropy = 4
): FishModelHandle {
  const group = new THREE.Group();
  const bodyLen = species === 'haruan' ? 1.38 : species === 'baung' ? 1.12 : 1.02;

  const pbr = createFishPbrTextures(species, anisotropy);
  const finTex = createFinRayTexture(species, anisotropy);

  // Photorealistic wet fish scale shader with clearcoat & species iridescence
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(species === 'lampam' ? 0.9 : 0.65, species === 'lampam' ? 0.9 : 0.65),
    roughnessMap: pbr.roughnessMap,
    roughness: species === 'lampam' ? 0.2 : 0.3,
    metalness: species === 'lampam' ? 0.52 : 0.14,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
    iridescence: species === 'lampam' ? 0.55 : species === 'haruan' ? 0.22 : 0.12,
    iridescenceIOR: 1.38,
    iridescenceThicknessRange: [120, 420],
  });

  const finMat = new THREE.MeshPhysicalMaterial({
    map: finTex,
    transparent: true,
    alphaTest: 0.08,
    opacity: 0.92,
    roughness: 0.26,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const bodyGeo = buildOrganicBodyGeometry(species);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Subtle recessed dark mouth cleft & jaw line
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.55 });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(species === 'baung' ? 0.1 : 0.065, 0.014, 0.06), mouthMat);
  mouth.position.set(0, species === 'baung' ? -0.022 : -0.008, bodyLen * 0.468);
  group.add(mouth);

  // Caudal (tail) fin pivot with organic forked/paddle shape & bony fin rays
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -bodyLen * 0.465);
  const tailShape = new THREE.Shape();
  if (species === 'haruan') {
    tailShape.moveTo(0, 0.045);
    tailShape.bezierCurveTo(-0.14, 0.16, -0.26, 0.14, -0.28, 0);
    tailShape.bezierCurveTo(-0.26, -0.14, -0.14, -0.16, 0, -0.045);
  } else if (species === 'lampam') {
    tailShape.moveTo(0, 0.05);
    tailShape.quadraticCurveTo(-0.18, 0.16, -0.29, 0.22);
    tailShape.quadraticCurveTo(-0.18, 0.04, -0.14, 0);
    tailShape.quadraticCurveTo(-0.18, -0.04, -0.29, -0.22);
    tailShape.quadraticCurveTo(-0.18, -0.16, 0, -0.05);
  } else {
    tailShape.moveTo(0, 0.042);
    tailShape.quadraticCurveTo(-0.16, 0.15, -0.27, 0.18);
    tailShape.quadraticCurveTo(-0.16, 0.03, -0.13, 0);
    tailShape.quadraticCurveTo(-0.16, -0.03, -0.27, -0.18);
    tailShape.quadraticCurveTo(-0.16, -0.15, 0, -0.042);
  }
  const tailGeo = new THREE.ShapeGeometry(tailShape);
  // Normalize UVs [0..1] so fin rays fan nicely along tail length
  const tUv = tailGeo.attributes.uv;
  const tPos = tailGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    tUv.setXY(i, Math.min(1, Math.max(0, -tPos.getX(i) / 0.29)), tPos.getY(i) / 0.44 + 0.5);
  }
  tailGeo.rotateY(Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tailMesh);
  group.add(tailPivot);

  // Dorsal fin
  const dorsalShape = new THREE.Shape();
  if (species === 'haruan') {
    dorsalShape.moveTo(-0.36, 0);
    dorsalShape.quadraticCurveTo(-0.32, 0.11, -0.2, 0.115);
    dorsalShape.lineTo(0.24, 0.105);
    dorsalShape.quadraticCurveTo(0.32, 0.08, 0.34, 0);
  } else if (species === 'lampam') {
    dorsalShape.moveTo(-0.14, 0);
    dorsalShape.quadraticCurveTo(-0.08, 0.24, 0.02, 0.26);
    dorsalShape.quadraticCurveTo(0.11, 0.14, 0.17, 0.02);
    dorsalShape.lineTo(0.18, 0);
  } else {
    dorsalShape.moveTo(-0.02, 0);
    dorsalShape.quadraticCurveTo(0.06, 0.18, 0.15, 0.19);
    dorsalShape.lineTo(0.21, 0.01);
  }
  const dorsalGeo = new THREE.ShapeGeometry(dorsalShape);
  const dPos = dorsalGeo.attributes.position;
  const dUv = dorsalGeo.attributes.uv;
  for (let i = 0; i < dPos.count; i++) {
    dUv.setXY(i, Math.min(1, Math.max(0, dPos.getY(i) / 0.26)), dPos.getX(i) / 0.72 + 0.5);
  }
  dorsalGeo.rotateY(Math.PI / 2);
  const dorsalMesh = new THREE.Mesh(dorsalGeo, finMat);
  dorsalMesh.position.set(0, species === 'lampam' ? 0.245 : species === 'baung' ? 0.095 : 0.082, 0);
  group.add(dorsalMesh);

  // Distinctive adipose fin on Baung catfish
  if (species === 'baung') {
    const adShape = new THREE.Shape();
    adShape.moveTo(-0.12, 0);
    adShape.quadraticCurveTo(-0.04, 0.075, 0.08, 0.055);
    adShape.lineTo(0.11, 0);
    const adGeo = new THREE.ShapeGeometry(adShape);
    adGeo.rotateY(Math.PI / 2);
    const adMesh = new THREE.Mesh(adGeo, bodyMat);
    adMesh.position.set(0, 0.06, -bodyLen * 0.26);
    group.add(adMesh);
  }

  // Anal fin
  const analGeo = new THREE.PlaneGeometry(species === 'haruan' ? 0.38 : 0.17, 0.095);
  analGeo.rotateY(Math.PI / 2);
  const analMesh = new THREE.Mesh(analGeo, finMat);
  analMesh.position.set(0, species === 'lampam' ? -0.185 : -0.078, -bodyLen * 0.21);
  group.add(analMesh);

  // Paired pelvic fins
  const pelGeo = new THREE.PlaneGeometry(0.1, 0.06);
  for (const s of [-1, 1]) {
    const pel = new THREE.Mesh(pelGeo, finMat);
    pel.position.set(s * 0.04, species === 'lampam' ? -0.19 : -0.075, -0.01);
    pel.rotation.set(0.7, s * 0.5, -s * 0.4);
    group.add(pel);
  }

  // Pectoral fins
  const pecGeo = new THREE.PlaneGeometry(0.16, 0.085);
  const leftFin = new THREE.Mesh(pecGeo, finMat);
  leftFin.position.set(species === 'lampam' ? 0.092 : species === 'baung' ? 0.125 : 0.095, -0.028, bodyLen * 0.19);
  leftFin.rotation.set(0.28, 0.72, -0.35);
  group.add(leftFin);

  const rightFin = new THREE.Mesh(pecGeo, finMat);
  rightFin.position.set(species === 'lampam' ? -0.092 : species === 'baung' ? -0.125 : -0.095, -0.028, bodyLen * 0.19);
  rightFin.rotation.set(0.28, -0.72, 0.35);
  group.add(rightFin);

  // Layered 3D glossy fish eyes (socket + metallic iris + obsidian pupil + corneal dome)
  const eyeRadius = species === 'baung' ? 0.022 : 0.027;
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x161614, roughness: 0.7 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: species === 'lampam' ? 0xe5d396 : species === 'haruan' ? 0xd98f36 : 0xc2a256,
    roughness: 0.22,
    metalness: 0.55,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  const eyeOffsetX = species === 'lampam' ? 0.07 : species === 'baung' ? 0.104 : 0.082;
  const eyeOffsetY = species === 'lampam' ? 0.045 : 0.028;
  const eyeZ = bodyLen * 0.355;

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * eyeOffsetX, eyeOffsetY, eyeZ);

    const socket = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 1.08, 12, 10), socketMat);
    eyeGroup.add(socket);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(eyeRadius * 0.9, 14), irisMat);
    iris.position.x = side * eyeRadius * 0.85;
    iris.rotation.y = side * (Math.PI / 2);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(eyeRadius * 0.5, 12), pupilMat);
    pupil.position.x = side * eyeRadius * 0.9;
    pupil.rotation.y = side * (Math.PI / 2);
    eyeGroup.add(pupil);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.98, 12, 10), corneaMat);
    cornea.position.x = side * eyeRadius * 0.38;
    eyeGroup.add(cornea);

    group.add(eyeGroup);
  }

  // 8 characteristic curved barbels (whiskers) for Baung river catfish!
  if (species === 'baung') {
    const barbelMat = new THREE.MeshStandardMaterial({ color: 0x3b321f, roughness: 0.55 });
    const configs: [number, number, number, number, number, number, number][] = [
      // Long sweeping maxillary barbels
      [0.068, -0.008, bodyLen * 0.445, 0.24, -0.07, -0.18, 0.006],
      [-0.068, -0.008, bodyLen * 0.445, -0.24, -0.07, -0.18, 0.006],
      // Fine nasal barbels
      [0.044, 0.022, bodyLen * 0.44, 0.09, 0.03, -0.12, 0.0038],
      [-0.044, 0.022, bodyLen * 0.44, -0.09, 0.03, -0.12, 0.0038],
      // Outer mandibular chin barbels
      [0.042, -0.034, bodyLen * 0.45, 0.12, -0.12, -0.06, 0.0046],
      [-0.042, -0.034, bodyLen * 0.45, -0.12, -0.12, -0.06, 0.0046],
      // Inner mandibular chin barbels
      [0.02, -0.038, bodyLen * 0.46, 0.055, -0.105, -0.02, 0.004],
      [-0.02, -0.038, bodyLen * 0.46, -0.055, -0.105, -0.02, 0.004],
    ];
    for (const [x0, y0, z0, dx, dy, dz, radius] of configs) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x0, y0, z0),
        new THREE.Vector3(x0 + dx * 0.62, y0 + dy * 0.28, z0 + 0.045),
        new THREE.Vector3(x0 + dx, y0 + dy, z0 + dz)
      );
      const bGeo = new THREE.TubeGeometry(curve, 10, radius, 6, false);
      group.add(new THREE.Mesh(bGeo, barbelMat));
    }
  }

  group.scale.setScalar(scale);

  return {
    group,
    tailPivot,
    leftFin,
    rightFin,
    lengthUnits: bodyLen * scale,
    animate: (time: number, swimRate: number, thrash = 0, airborne = false) => {
      const freq = 4.6 + swimRate * 7.2 + thrash * 8.5 + (airborne ? 6.5 : 0);
      const wave = Math.sin(time * freq);
      const snap = airborne ? Math.sin(time * (freq * 1.35)) : 0;
      const tailAmp = 0.28 + swimRate * 0.26 + thrash * 0.24 + (airborne ? 0.2 : 0);
      tailPivot.rotation.y = wave * tailAmp + snap * 0.14;
      bodyMesh.rotation.y = -wave * (0.055 + swimRate * 0.03 + thrash * 0.1 + (airborne ? 0.08 : 0));
      bodyMesh.rotation.z = (thrash * 0.22 + (airborne ? 0.34 : 0)) * Math.sin(time * (freq * 0.72));
      dorsalMesh.rotation.y = -wave * (0.04 + thrash * 0.09);
      const finSpread = airborne ? 0.55 : thrash * 0.22;
      leftFin.rotation.z = -0.35 - finSpread + Math.sin(time * (4.8 + swimRate * 2 + thrash * 6)) * (0.2 + thrash * 0.18);
      rightFin.rotation.z = 0.35 + finSpread - Math.sin(time * (4.8 + swimRate * 2 + thrash * 6)) * (0.2 + thrash * 0.18);
    },
  };
}
