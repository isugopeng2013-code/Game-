import * as THREE from 'three';
import { CharacterId, FishSpeciesId } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createWoodPlankTexture(anisotropy = 4): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [c, ctx] = makeCanvas(512, 512);
  const [bc, bctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#5e4630';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  const planks = 6;
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const y0 = i * ph;
    const toneShift = (Math.sin(i * 4.1) * 14) | 0;
    const r = 98 + toneShift;
    const g = 72 + (toneShift * 0.7 | 0);
    const b = 49 + (toneShift * 0.5 | 0);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y0 + 2, 512, ph - 4);

    // Grain streaks
    for (let s = 0; s < 55; s++) {
      const sy = y0 + 3 + Math.random() * (ph - 6);
      const dark = Math.random() > 0.4;
      ctx.strokeStyle = dark ? 'rgba(38,24,14,0.22)' : 'rgba(155,120,82,0.14)';
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(170, sy + (Math.random() - 0.5) * 6, 340, sy + (Math.random() - 0.5) * 6, 512, sy);
      ctx.stroke();

      bctx.strokeStyle = dark ? 'rgba(90,90,90,0.25)' : 'rgba(165,165,165,0.22)';
      bctx.lineWidth = 1.2;
      bctx.beginPath();
      bctx.moveTo(0, sy);
      bctx.lineTo(512, sy);
      bctx.stroke();
    }

    // Dark seam gap between planks
    ctx.fillStyle = '#241a11';
    ctx.fillRect(0, y0, 512, 3);
    bctx.fillStyle = '#181818';
    bctx.fillRect(0, y0, 512, 4);

    // Subtle rusty nails at ends
    ctx.fillStyle = '#332920';
    for (const nx of [26, 486]) {
      ctx.beginPath();
      ctx.arc(nx, y0 + ph * 0.3, 3.2, 0, Math.PI * 2);
      ctx.arc(nx, y0 + ph * 0.7, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    map: finalizeTexture(c, 2, 2, true, anisotropy),
    bumpMap: finalizeTexture(bc, 2, 2, false, anisotropy),
  };
}

export function createTerrainBankTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4c5e35';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 14;
    const pick = Math.random();
    if (pick < 0.45) {
      ctx.fillStyle = `rgba(${60 + Math.random() * 34}, ${78 + Math.random() * 38}, ${38 + Math.random() * 20}, 0.25)`;
    } else if (pick < 0.78) {
      ctx.fillStyle = `rgba(${86 + Math.random() * 30}, ${74 + Math.random() * 25}, ${48 + Math.random() * 20}, 0.22)`;
    } else {
      ctx.fillStyle = `rgba(${42 + Math.random() * 18}, ${64 + Math.random() * 24}, ${30 + Math.random() * 16}, 0.26)`;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, 10, 10, true, anisotropy);
}

export function createRockTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#605f58';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 2 + Math.random() * 12;
    const moss = Math.random() < 0.16;
    if (moss) {
      ctx.fillStyle = `rgba(${66 + Math.random() * 20}, ${84 + Math.random() * 25}, ${46 + Math.random() * 14}, 0.28)`;
    } else {
      const v = 74 + Math.random() * 54;
      ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 7}, 0.24)`;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, 2, 2, true, anisotropy);
}

export function createBarkTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4f4030';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(30,22,14,0.38)' : 'rgba(110,92,70,0.22)';
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 14, 256);
    ctx.stroke();
  }
  // Subtle coconut rings
  for (let y = 16; y < 256; y += 22) {
    ctx.strokeStyle = 'rgba(32,24,16,0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return finalizeTexture(c, 1, 3, true, anisotropy);
}

export function createKopiahTexture(anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#8b857a';
  ctx.fillRect(0, 0, 256, 256);
  // Crochet knit waffle pattern matching K.E.'s grey-taupe kopiah
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const ox = (y / 8) % 2 === 0 ? 0 : 4;
      ctx.fillStyle = '#6e685e';
      ctx.fillRect((x + ox) % 256, y, 5, 4);
      ctx.fillStyle = '#a49e92';
      ctx.fillRect((x + ox + 1) % 256, y + 4, 4, 3);
    }
  }
  // Slight band ribbing at bottom edge
  ctx.fillStyle = 'rgba(56, 52, 46, 0.32)';
  ctx.fillRect(0, 224, 256, 32);
  return finalizeTexture(c, 2, 1, true, anisotropy);
}

export function createFabricTexture(baseHex: string, anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.025)';
    ctx.fillRect(x, 0, 1, 128);
  }
  return finalizeTexture(c, 2, 2, true, anisotropy);
}

export function createWaterNormalTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const dx =
        Math.cos(u * 3 + v * 2) * 0.35 +
        Math.cos(u * 7 - v * 4) * 0.18 +
        Math.cos(u * 13 + v * 9) * 0.08;
      const dy =
        Math.sin(v * 4 + u * 2) * 0.35 +
        Math.sin(v * 8 + u * 5) * 0.18 +
        Math.sin(v * 14 - u * 7) * 0.08;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((dy * 0.5 + 0.5) * 255);
      img.data[idx + 2] = 235;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(c, 8, 8, false, anisotropy);
}

export function createFishSkinTexture(species: FishSpeciesId, anisotropy = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);

  if (species === 'baung') {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#4a4326');
    grad.addColorStop(0.45, '#7c7242');
    grad.addColorStop(0.75, '#bfb383');
    grad.addColorStop(1, '#dfd6b8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    // Lateral stripe
    ctx.fillStyle = 'rgba(42,36,20,0.42)';
    ctx.fillRect(0, 56, 256, 7);
    // Subtle catfish skin speckling
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = 'rgba(35,30,18,0.16)';
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 85, 1 + Math.random() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species === 'lampam') {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#6a7c7a');
    grad.addColorStop(0.28, '#bfc8c9');
    grad.addColorStop(0.58, '#e3e8e6');
    grad.addColorStop(1, '#f3f4ef');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    // Tinfoil barb reflective diamond scales
    ctx.strokeStyle = 'rgba(105,120,122,0.34)';
    ctx.lineWidth = 1;
    for (let y = 8; y < 118; y += 12) {
      for (let x = -8; x < 264; x += 14) {
        const ox = (y / 12) % 2 === 0 ? 0 : 7;
        ctx.beginPath();
        ctx.arc(x + ox, y, 7, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }
    }
    // Slight warm golden shimmer along mid-body
    ctx.fillStyle = 'rgba(218, 198, 130, 0.16)';
    ctx.fillRect(0, 35, 256, 36);
  } else {
    // Haruan (Channa striata) mottled snakehead camouflage
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#242b1c');
    grad.addColorStop(0.45, '#424d34');
    grad.addColorStop(0.75, '#8d8768');
    grad.addColorStop(1, '#d1c6ab');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    // Chevron dark blotches
    for (let x = 8; x < 252; x += 22) {
      ctx.fillStyle = 'rgba(24, 28, 18, 0.72)';
      ctx.beginPath();
      ctx.ellipse(x, 38 + Math.sin(x) * 8, 9, 26, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30, 36, 22, 0.5)';
      ctx.beginPath();
      ctx.ellipse(x + 9, 76, 8, 18, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Faint scales
    ctx.strokeStyle = 'rgba(220,210,175,0.12)';
    for (let y = 10; y < 110; y += 10) {
      for (let x = 0; x < 256; x += 10) {
        ctx.strokeRect(x, y, 10, 10);
      }
    }
  }

  return finalizeTexture(c, 1, 1, true, anisotropy);
}

/**
 * Loads the EXACT uploaded reference photograph for POI or K.E. and renders a
 * feathered, skin-tone-matched face texture so each 3D character preserves its
 * real human facial identity without merging or swapping.
 */
export function createIdentityFaceTexture(
  characterId: CharacterId,
  skinHex: string,
  photoUrl: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);

  // Fill with character's natural skin tone so edges blend seamlessly
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  tex.needsUpdate = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 512, 512);

    // Offscreen canvas for soft feathered elliptical crop
    const [fc, fctx] = makeCanvas(512, 512);

    if (characterId === 'poi') {
      // poi01_7f71d488.jpg: straight-on portrait, face centered horizontally
      const sx = iw * 0.23;
      const sy = ih * 0.25;
      const sw = iw * 0.54;
      const sh = ih * 0.44;
      fctx.drawImage(img, sx, sy, sw, sh, 44, 48, 424, 424);
    } else {
      // ke01_4a0a2aaf.jpg: 3/4 view portrait, face located upper-center
      const sx = iw * 0.43;
      const sy = ih * 0.17;
      const sw = iw * 0.22;
      const sh = ih * 0.21;
      // Gently warm/balance brightness and crop right onto his facial features
      fctx.save();
      fctx.drawImage(img, sx, sy, sw, sh, 48, 44, 416, 428);
      fctx.restore();
    }

    // Soft elliptical radial fade mask into skin base tone
    fctx.globalCompositeOperation = 'destination-in';
    const mask = fctx.createRadialGradient(256, 256, 130, 256, 256, 224);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.72, 'rgba(0,0,0,0.96)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = mask;
    fctx.fillRect(0, 0, 512, 512);

    ctx.drawImage(fc, 0, 0);
    tex.needsUpdate = true;
  };
  img.src = photoUrl;

  return tex;
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.52)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
