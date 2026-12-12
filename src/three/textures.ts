import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function getChoponTexture(): THREE.CanvasTexture {
  const key = 'chopon';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  const stripes = ['#1D4ED8', '#FACC15', '#F8FAFC', '#0F766E', '#EAB308', '#1E3A8A', '#F1F5F9'];
  const stripeW = 256 / 14;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = stripes[i % stripes.length];
    ctx.fillRect(i * stripeW, 0, stripeW + 1, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(i * stripeW, 0, 2, 256);
  }
  const tex = finalizeColorTexture(c, 2, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getXonatlasTexture(): THREE.CanvasTexture {
  const key = 'xonatlas';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(0, 0, 256, 256);

  const palette = ['#DB2777', '#0891B2', '#4F46E5', '#FACC15', '#BE185D', '#0D9488'];
  for (let col = 0; col < 8; col++) {
    const x = col * 32 + 16;
    ctx.fillStyle = palette[col % palette.length];
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 14, y + 16, x, y + 32);
      ctx.quadraticCurveTo(x - 14, y + 16, x, y);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y + 16, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette[col % palette.length];
    }
  }
  const tex = finalizeColorTexture(c, 2, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getDoppiTexture(): THREE.CanvasTexture {
  const key = 'doppi';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#F8FAFC';
  ctx.fillStyle = '#F8FAFC';
  ctx.lineWidth = 3;

  // Embroidered arches & bodom motifs
  for (let i = 0; i < 4; i++) {
    const cx = i * 64 + 32;
    ctx.beginPath();
    ctx.ellipse(cx, 66, 12, 22, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 96, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(0, 114, 256, 6);
  const tex = finalizeColorTexture(c, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getRomolTexture(): THREE.CanvasTexture {
  const key = 'romol';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#FDE047';
  for (let y = 12; y < 128; y += 24) {
    for (let x = 12; x < 128; x += 24) {
      ctx.beginPath();
      ctx.arc(x + ((y / 24) % 2) * 10, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = finalizeColorTexture(c, 2, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getNewspaperTexture(): THREE.CanvasTexture {
  const key = 'newspaper';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#374151';
  ctx.fillRect(16, 18, 224, 18);
  ctx.fillStyle = '#6B7280';
  for (let y = 48; y < 240; y += 14) {
    ctx.fillRect(16, y, 100, 6);
    ctx.fillRect(132, y, 108, 6);
  }
  const tex = finalizeColorTexture(c, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getMarsGroundTexture(): THREE.CanvasTexture {
  const key = 'mars_ground';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#B4532A');
  grad.addColorStop(0.5, '#C2592B');
  grad.addColorStop(1, '#9E421E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle deterministic Martian craters & pebbles
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 65; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 6 + rand() * 24;
    ctx.fillStyle = 'rgba(70, 24, 10, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  for (let i = 0; i < 240; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(65, 22, 10, 0.35)' : 'rgba(234, 138, 86, 0.3)';
    ctx.fillRect(x, y, 3 + rand() * 4, 2 + rand() * 3);
  }
  const tex = finalizeColorTexture(c, 4, 4);
  textureCache.set(key, tex);
  return tex;
}

export function getMarsPlanetTexture(): THREE.CanvasTexture {
  const key = 'mars_planet';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#EA580C');
  grad.addColorStop(0.5, '#C2410C');
  grad.addColorStop(1, '#9A3412');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  let seed = 99;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 45; i++) {
    const x = rand() * 512;
    const y = 24 + rand() * 208;
    const r = 6 + rand() * 20;
    ctx.fillStyle = 'rgba(124, 45, 18, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(253, 186, 116, 0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const tex = finalizeColorTexture(c, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getOshTexture(): THREE.CanvasTexture {
  const key = 'osh';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, 256, 256);
  let seed = 17;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 240; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.3 ? '#FEF08A' : '#EA580C';
    ctx.fillRect(x, y, 7, 3);
  }
  for (let i = 0; i < 40; i++) {
    const x = 32 + rand() * 192;
    const y = 32 + rand() * 192;
    ctx.fillStyle = i % 3 === 0 ? '#78350F' : '#92400E';
    ctx.beginPath();
    ctx.arc(x, y, 4 + rand() * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finalizeColorTexture(c, 1, 1);
  textureCache.set(key, tex);
  return tex;
}

export function getDarvozaTileTexture(): THREE.CanvasTexture {
  const key = 'darvoza_tile';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0284C7';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.strokeRect(x + 6, y + 6, 52, 52);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(x + 32, y + 32, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = finalizeColorTexture(c, 1, 3);
  textureCache.set(key, tex);
  return tex;
}

export function getDarvozaWoodTexture(): THREE.CanvasTexture {
  const key = 'darvoza_wood';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 228, 228);

  // Carved Uzbek 8-point star motif
  ctx.save();
  ctx.translate(128, 128);
  for (let i = 0; i < 2; i++) {
    ctx.strokeRect(-42, -42, 84, 84);
    ctx.rotate(Math.PI / 4);
  }
  ctx.restore();
  const tex = finalizeColorTexture(c, 1, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getKorpachaTexture(): THREE.CanvasTexture {
  const key = 'korpacha';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 0, 256, 256);
  const colors = ['#FACC15', '#2563EB', '#16A34A', '#F97316'];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(0, i * 32, 256, 8);
  }
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 236);
  const tex = finalizeColorTexture(c, 1, 1);
  textureCache.set(key, tex);
  return tex;
}
