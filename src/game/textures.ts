import * as THREE from 'three';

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
  tex.anisotropy = 4;
  return tex;
}

export function createRoadTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3a3f46';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 46 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeColorTexture(c, repeatX, repeatY);
}

export function createGrassTexture(repeatX = 18, repeatY = 18): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#5f9454';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 4 + Math.random() * 14;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(112, 165, 86, 0.35)' : 'rgba(72, 118, 63, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeColorTexture(c, repeatX, repeatY);
}

export function createPlazaTileTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e7dcc2';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = alt ? '#efe4ca' : '#dfd2b4';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = 'rgba(130, 110, 80, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finalizeColorTexture(c, repeatX, repeatY);
}

export function createSignTexture(
  title: string,
  subtitle = '',
  bgColor = '#1b3b2e',
  borderColor = '#f5c242',
  textColor = '#fff7df',
  width = 512,
  height = 160,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(width, height);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle top highlight stripe
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 0, width, height * 0.42);

  // Border frame
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;

  if (subtitle) {
    const titleSize = Math.min(54, Math.floor((width - 56) / Math.max(4, title.length * 0.92)));
    ctx.font = `900 ${titleSize}px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`;
    ctx.fillText(title, width / 2, height * 0.43);

    ctx.fillStyle = borderColor;
    ctx.font = `700 24px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`;
    ctx.fillText(subtitle, width / 2, height * 0.74);
  } else {
    const titleSize = Math.min(62, Math.floor((width - 52) / Math.max(4, title.length * 0.95)));
    ctx.font = `900 ${titleSize}px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif`;
    ctx.fillText(title, width / 2, height * 0.52);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBuildingFacadeTexture(baseHex: string, shopTitle?: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal cornice bands
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 5);
  }

  // Upper floor windows
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 24 + col * 76;
      const wy = 18 + row * 56;
      ctx.fillStyle = '#2d4558';
      ctx.fillRect(wx, wy, 48, 34);
      ctx.fillStyle = 'rgba(180, 224, 255, 0.35)';
      ctx.fillRect(wx + 4, wy + 4, 18, 26);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, 48, 34);
    }
  }

  // Ground floor shop awning
  ctx.fillStyle = '#273038';
  ctx.fillRect(14, 198, 228, 58);
  ctx.fillStyle = '#d9534f';
  ctx.fillRect(10, 184, 236, 18);
  if (shopTitle) {
    ctx.fillStyle = '#ffe27a';
    ctx.font = '700 18px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shopTitle, 128, 194);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWindowGlowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      if ((row * 3 + col) % 3 === 1) continue; // Keep some lights off for realism
      const wx = 24 + col * 76;
      const wy = 18 + row * 56;
      ctx.fillStyle = row === 0 ? '#ffd884' : '#ffe9b3';
      ctx.fillRect(wx + 2, wy + 2, 44, 30);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#2c868e';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 22 + Math.random() * 48;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 224, 224, 0.25)' : 'rgba(26, 98, 108, 0.25)';
    ctx.fillRect(x, y, w, 4);
  }
  return finalizeColorTexture(c, 12, 4);
}
