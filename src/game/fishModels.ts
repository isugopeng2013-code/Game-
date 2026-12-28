import * as THREE from 'three';
import { createFishSkinTexture } from './textures';
import { FishSpeciesId } from './types';

export interface FishModelHandle {
  group: THREE.Group;
  tailPivot: THREE.Group;
  leftFin: THREE.Mesh;
  rightFin: THREE.Mesh;
  lengthUnits: number;
  animate: (time: number, swimRate: number) => void;
}

function buildBodyGeometry(species: FishSpeciesId): THREE.BufferGeometry {
  // Lathe along +Y, then rotated to align snout toward +Z and tail toward -Z
  const pts: THREE.Vector2[] = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = snout, 1 = tail base
    let r = 0.01;
    if (species === 'lampam') {
      // Deep-bodied silver barb silhouette
      r = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.24 + 0.01;
    } else if (species === 'baung') {
      // Broad-headed tapering river catfish
      r = Math.sin(Math.pow(t, 0.56) * Math.PI) * 0.17 + 0.01;
    } else {
      // Elongated cylindrical snakehead (Haruan)
      r = Math.sin(Math.pow(t, 0.65) * Math.PI) * 0.135 + 0.01;
    }
    const y = 0.5 - t * 1.0;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.rotateX(Math.PI / 2);

  // Squash laterally for natural fish cross-section
  if (species === 'lampam') {
    geo.scale(0.42, 1.15, 1.0);
  } else if (species === 'baung') {
    geo.scale(0.86, 0.66, 1.12);
  } else {
    geo.scale(0.76, 0.68, 1.38);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createFishModel(
  species: FishSpeciesId,
  scale = 1.0,
  anisotropy = 4
): FishModelHandle {
  const group = new THREE.Group();
  const skinMap = createFishSkinTexture(species, anisotropy);

  const bodyMat = new THREE.MeshStandardMaterial({
    map: skinMap,
    roughness: species === 'lampam' ? 0.24 : 0.36,
    metalness: species === 'lampam' ? 0.42 : 0.12,
  });

  const finColor =
    species === 'lampam' ? 0xc44536 : species === 'baung' ? 0x5c5234 : 0x2e3627;
  const finMat = new THREE.MeshStandardMaterial({
    color: finColor,
    roughness: 0.55,
    metalness: 0.05,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });

  const bodyGeo = buildBodyGeometry(species);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  const bodyLen = species === 'haruan' ? 1.38 : species === 'baung' ? 1.12 : 1.0;

  // Tail fin pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -bodyLen * 0.46);
  const tailShape = new THREE.Shape();
  if (species === 'haruan') {
    // Rounded paddle tail typical of Channa striata
    tailShape.moveTo(0, 0.04);
    tailShape.quadraticCurveTo(-0.22, 0.16, -0.26, 0);
    tailShape.quadraticCurveTo(-0.22, -0.16, 0, -0.04);
  } else {
    // Forked caudal fin for Lampam & Baung
    tailShape.moveTo(0, 0.04);
    tailShape.lineTo(-0.26, 0.19);
    tailShape.lineTo(-0.15, 0);
    tailShape.lineTo(-0.26, -0.19);
    tailShape.lineTo(0, -0.04);
  }
  const tailGeo = new THREE.ShapeGeometry(tailShape);
  tailGeo.rotateY(Math.PI / 2);
  const tailMesh = new THREE.Mesh(tailGeo, finMat);
  tailPivot.add(tailMesh);
  group.add(tailPivot);

  // Dorsal fin
  const dorsalShape = new THREE.Shape();
  if (species === 'haruan') {
    dorsalShape.moveTo(-0.32, 0);
    dorsalShape.lineTo(-0.28, 0.12);
    dorsalShape.lineTo(0.28, 0.11);
    dorsalShape.lineTo(0.32, 0);
  } else if (species === 'lampam') {
    dorsalShape.moveTo(-0.12, 0);
    dorsalShape.lineTo(0.02, 0.22);
    dorsalShape.lineTo(0.14, 0.04);
    dorsalShape.lineTo(0.16, 0);
  } else {
    dorsalShape.moveTo(0.02, 0);
    dorsalShape.lineTo(0.14, 0.16);
    dorsalShape.lineTo(0.22, 0.02);
  }
  const dorsalGeo = new THREE.ShapeGeometry(dorsalShape);
  dorsalGeo.rotateY(Math.PI / 2);
  const dorsalMesh = new THREE.Mesh(dorsalGeo, finMat);
  dorsalMesh.position.set(0, species === 'lampam' ? 0.2 : 0.085, 0);
  group.add(dorsalMesh);

  // Anal fin
  const analGeo = new THREE.PlaneGeometry(species === 'haruan' ? 0.34 : 0.16, 0.09);
  analGeo.rotateY(Math.PI / 2);
  const analMesh = new THREE.Mesh(analGeo, finMat);
  analMesh.position.set(0, species === 'lampam' ? -0.18 : -0.09, -bodyLen * 0.22);
  group.add(analMesh);

  // Pectoral fins
  const pecGeo = new THREE.PlaneGeometry(0.14, 0.08);
  const leftFin = new THREE.Mesh(pecGeo, finMat);
  leftFin.position.set(species === 'lampam' ? 0.09 : 0.11, -0.03, bodyLen * 0.18);
  leftFin.rotation.set(0.3, 0.65, -0.35);
  group.add(leftFin);

  const rightFin = new THREE.Mesh(pecGeo, finMat);
  rightFin.position.set(species === 'lampam' ? -0.09 : -0.11, -0.03, bodyLen * 0.18);
  rightFin.rotation.set(0.3, -0.65, 0.35);
  group.add(rightFin);

  // Glossy eyes
  const eyeGeo = new THREE.SphereGeometry(species === 'baung' ? 0.022 : 0.026, 10, 10);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.08,
    metalness: 0.3,
  });
  const irisGeo = new THREE.RingGeometry(0.017, 0.027, 12);
  const irisMat = new THREE.MeshBasicMaterial({
    color: species === 'lampam' ? 0xd9c98f : 0xc9a04e,
    side: THREE.DoubleSide,
  });
  const eyeOffsetX = species === 'lampam' ? 0.068 : species === 'baung' ? 0.095 : 0.075;
  const eyeZ = bodyLen * 0.34;
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * eyeOffsetX, 0.03, eyeZ);
    group.add(eye);
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(side * (eyeOffsetX + 0.008), 0.03, eyeZ);
    iris.rotation.y = side * (Math.PI / 2);
    group.add(iris);
  }

  // Distinctive long whisker barbels for Baung catfish!
  if (species === 'baung') {
    const barbelMat = new THREE.MeshStandardMaterial({ color: 0x3b3320, roughness: 0.7 });
    const configs = [
      [0.06, -0.01, bodyLen * 0.45, 0.18, -0.06, -0.14],
      [-0.06, -0.01, bodyLen * 0.45, -0.18, -0.06, -0.14],
      [0.035, -0.03, bodyLen * 0.46, 0.09, -0.11, -0.04],
      [-0.035, -0.03, bodyLen * 0.46, -0.09, -0.11, -0.04],
    ];
    for (const [x0, y0, z0, dx, dy, dz] of configs) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x0, y0, z0),
        new THREE.Vector3(x0 + dx * 0.6, y0 + dy * 0.3, z0 + 0.03),
        new THREE.Vector3(x0 + dx, y0 + dy, z0 + dz)
      );
      const bGeo = new THREE.TubeGeometry(curve, 8, 0.006, 5, false);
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
    animate: (time: number, swimRate: number) => {
      const wave = Math.sin(time * (4.5 + swimRate * 6.5));
      tailPivot.rotation.y = wave * (0.28 + swimRate * 0.22);
      bodyMesh.rotation.y = -wave * 0.05;
      leftFin.rotation.z = -0.35 + Math.sin(time * 5.2) * 0.18;
      rightFin.rotation.z = 0.35 - Math.sin(time * 5.2) * 0.18;
    },
  };
}
