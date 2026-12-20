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

export function createArcadeFacadeTexture(baseHex: string, shopTitle?: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle stucco vertical strips
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 4, 256);

  // Guangxi 骑楼 arched upper windows
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 26 + col * 76;
      const wy = 24 + row * 64;
      ctx.fillStyle = '#2a3d4c';
      ctx.fillRect(wx, wy + 10, 44, 34);
      ctx.beginPath();
      ctx.arc(wx + 22, wy + 10, 22, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,245,220,0.75)';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy + 10, 44, 34);
    }
  }

  // Ground-floor dark colonnade arches
  ctx.fillStyle = '#21272c';
  for (let col = 0; col < 3; col++) {
    const ax = 20 + col * 78;
    ctx.fillRect(ax, 178, 56, 78);
    ctx.beginPath();
    ctx.arc(ax + 28, 178, 28, Math.PI, 0);
    ctx.fill();
  }

  // Signboard band
  ctx.fillStyle = '#b9382c';
  ctx.fillRect(8, 152, 240, 24);
  if (shopTitle) {
    ctx.fillStyle = '#ffe58f';
    ctx.font = '800 16px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shopTitle, 128, 165);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createCommercialFacadeTexture(baseHex: string, title?: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Curtain wall glass bands
  for (let row = 0; row < 4; row++) {
    const wy = 18 + row * 46;
    ctx.fillStyle = '#2b5470';
    ctx.fillRect(14, wy, 228, 30);
    ctx.fillStyle = 'rgba(175, 228, 255, 0.28)';
    for (let x = 20; x < 236; x += 38) {
      ctx.fillRect(x, wy + 2, 16, 26);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, wy, 228, 30);
  }

  // Ground mall entrance
  ctx.fillStyle = '#1e2b33';
  ctx.fillRect(16, 206, 224, 50);
  ctx.fillStyle = '#f5b82e';
  ctx.fillRect(12, 198, 232, 12);
  if (title) {
    ctx.fillStyle = '#1f1907';
    ctx.font = '900 12px "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, 205);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createOldStationFacadeTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c8c1ae';
  ctx.fillRect(0, 0, 256, 256);

  // Weathering streaks
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 84, 68, 0.16)' : 'rgba(140, 128, 102, 0.1)';
    ctx.fillRect(Math.random() * 256, 0, 3 + Math.random() * 8, 256);
  }

  // Retro green dado strip
  ctx.fillStyle = '#4e6354';
  ctx.fillRect(0, 190, 256, 66);

  // Vintage multi-pane windows
  for (let col = 0; col < 4; col++) {
    const wx = 18 + col * 58;
    ctx.fillStyle = '#364147';
    ctx.fillRect(wx, 72, 38, 62);
    ctx.strokeStyle = '#7e7868';
    ctx.lineWidth = 3;
    ctx.strokeRect(wx, 72, 38, 62);
    ctx.beginPath();
    ctx.moveTo(wx + 19, 72);
    ctx.lineTo(wx + 19, 134);
    ctx.moveTo(wx, 103);
    ctx.lineTo(wx + 38, 103);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
