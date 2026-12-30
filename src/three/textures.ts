import * as THREE from 'three';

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

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for procedural texture generation');
  }
  return [canvas, ctx];
}

/**
 * Fast typed-array alpha blend for procedural grain/speckle loops, avoiding tens of thousands
 * of DOM Canvas2D `fillStyle` CSS string parses and Skia `fillRect` state transitions at startup.
 */
function blendRectRgba(
  img: ImageData,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  g: number,
  b: number,
  alpha: number,
): void {
  const width = img.width;
  const height = img.height;
  const data = img.data;
  const x0 = Math.max(0, x | 0);
  const y0 = Math.max(0, y | 0);
  const x1 = Math.min(width, (x + w) | 0);
  const y1 = Math.min(height, (y + h) | 0);
  const invA = 1 - alpha;
  for (let py = y0; py < y1; py++) {
    let idx = (py * width + x0) * 4;
    for (let px = x0; px < x1; px++) {
      data[idx] = data[idx] * invA + r * alpha;
      data[idx + 1] = data[idx + 1] * invA + g * alpha;
      data[idx + 2] = data[idx + 2] * invA + b * alpha;
      idx += 4;
    }
  }
}

function fillRectGray(
  img: ImageData,
  x: number,
  y: number,
  w: number,
  h: number,
  val: number,
): void {
  const width = img.width;
  const height = img.height;
  const data = img.data;
  const x0 = Math.max(0, x | 0);
  const y0 = Math.max(0, y | 0);
  const x1 = Math.min(width, (x + w) | 0);
  const y1 = Math.min(height, (y + h) | 0);
  for (let py = y0; py < y1; py++) {
    let idx = (py * width + x0) * 4;
    for (let px = x0; px < x1; px++) {
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      idx += 4;
    }
  }
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  options: {
    srgb: boolean;
    repeatX?: number;
    repeatY?: number;
    maxAnisotropy: number;
  },
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = options.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (options.repeatX && options.repeatY) {
    tex.repeat.set(options.repeatX, options.repeatY);
  }
  tex.anisotropy = Math.max(1, Math.min(8, options.maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextureBundle {
  carpetColor: THREE.CanvasTexture;
  carpetBump: THREE.CanvasTexture;
  tileColor: THREE.CanvasTexture;
  tileBump: THREE.CanvasTexture;
  drywallColor: THREE.CanvasTexture;
  drywallBump: THREE.CanvasTexture;
  ceilingColor: THREE.CanvasTexture;
  ceilingBump: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  metalBrushed: THREE.CanvasTexture;
  meridianPlaque: THREE.CanvasTexture;
  crtTerminal: THREE.CanvasTexture;
  crtCameraFeed: THREE.CanvasTexture;
  exitSign: THREE.CanvasTexture;
  corkboard: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  memoSheet: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  concreteColor: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  restroomTileColor: THREE.CanvasTexture;
  restroomTileBump: THREE.CanvasTexture;
  nightSkyline: THREE.CanvasTexture;
  cubicleFabricColor: THREE.CanvasTexture;
  cubicleFabricBump: THREE.CanvasTexture;
  bankerBoxColor: THREE.CanvasTexture;
  whiteboardFace: THREE.CanvasTexture;
  directoryBoardFace: THREE.CanvasTexture;
  printerPanel: THREE.CanvasTexture;
  workstationScreen: THREE.CanvasTexture;
  lockerLouvers: THREE.CanvasTexture;
  paintedSteelWearBump: THREE.CanvasTexture;
  paintedSteelWearRoughness: THREE.CanvasTexture;
  agedPolymerBump: THREE.CanvasTexture;
  agedPolymerRoughness: THREE.CanvasTexture;
  laminateGrainBump: THREE.CanvasTexture;
  radioFaceplate: THREE.CanvasTexture;
  scannerFaceplate: THREE.CanvasTexture;
  hoarfrostBump: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextureBundle(maxAnisotropy: number): ProceduralTextureBundle {
  const created: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(tex: T): T => {
    created.push(tex);
    return tex;
  };

  // 1. Commercial Office Carpet (dark slate-charcoal loop pile with tile grid)
  const [carpetC, carpetCtx] = makeCanvas(512, 512);
  const [carpetB, carpetBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(1041);
    carpetCtx.fillStyle = '#2d3338';
    carpetCtx.fillRect(0, 0, 512, 512);
    carpetBCtx.fillStyle = '#7c7c7c';
    carpetBCtx.fillRect(0, 0, 512, 512);

    // Subtle alternating carpet-tile directional weave (2x2 tiles)
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const ox = tx * 256;
        const oy = ty * 256;
        const horiz = (tx + ty) % 2 === 0;
        carpetCtx.fillStyle = horiz ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.03)';
        carpetCtx.fillRect(ox, oy, 256, 256);

        for (let i = 0; i < 256; i += 4) {
          carpetCtx.fillStyle = i % 8 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.035)';
          carpetBCtx.fillStyle = i % 8 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
          if (horiz) {
            carpetCtx.fillRect(ox, oy + i, 256, 2);
            carpetBCtx.fillRect(ox, oy + i, 256, 2);
          } else {
            carpetCtx.fillRect(ox + i, oy, 2, 256);
            carpetBCtx.fillRect(ox + i, oy, 2, 256);
          }
        }
      }
    }

    // Fine commercial carpet fleck (direct ImageData pass)
    const carpetImg = carpetCtx.getImageData(0, 0, 512, 512);
    const carpetBumpImg = carpetBCtx.getImageData(0, 0, 512, 512);
    for (let i = 0; i < 12000; i++) {
      const x = (rand() * 512) | 0;
      const y = (rand() * 512) | 0;
      const pick = rand();
      if (pick > 0.72) {
        blendRectRgba(carpetImg, x, y, 2, 2, 130, 142, 150, 0.16);
      } else if (pick > 0.35) {
        blendRectRgba(carpetImg, x, y, 2, 2, 18, 22, 26, 0.22);
      } else {
        blendRectRgba(carpetImg, x, y, 2, 2, 84, 92, 86, 0.14);
      }
      const bVal = (95 + rand() * 75) | 0;
      fillRectGray(carpetBumpImg, x, y, 2, 2, bVal);
    }
    carpetCtx.putImageData(carpetImg, 0, 0);
    carpetBCtx.putImageData(carpetBumpImg, 0, 0);

    // Carpet tile seam lines
    carpetCtx.strokeStyle = 'rgba(12,14,16,0.45)';
    carpetCtx.lineWidth = 2;
    carpetCtx.strokeRect(1, 1, 254, 254);
    carpetCtx.strokeRect(257, 1, 254, 254);
    carpetCtx.strokeRect(1, 257, 254, 254);
    carpetCtx.strokeRect(257, 257, 254, 254);
  }
  const carpetColor = track(
    finalizeTexture(carpetC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );
  const carpetBump = track(
    finalizeTexture(carpetB, { srgb: false, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 2. Corridor Vinyl / Terrazzo Institutional Tile
  const [tileC, tileCtx] = makeCanvas(512, 512);
  const [tileB, tileBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(2042);
    tileCtx.fillStyle = '#5c605e';
    tileCtx.fillRect(0, 0, 512, 512);
    tileBCtx.fillStyle = '#909090';
    tileBCtx.fillRect(0, 0, 512, 512);

    const step = 128;
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        const shade = (gx + gy) % 2 === 0 ? '#676b68' : '#5e625f';
        tileCtx.fillStyle = shade;
        tileCtx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
      }
    }

    // Terrazzo mineral flecks (direct ImageData pass)
    const tileImg = tileCtx.getImageData(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const w = 1 + rand() * 3.5;
      const h = 1 + rand() * 2.5;
      const t = rand();
      if (t > 0.7) {
        blendRectRgba(tileImg, x, y, w, h, 185, 188, 180, 0.22);
      } else if (t > 0.35) {
        blendRectRgba(tileImg, x, y, w, h, 42, 46, 48, 0.22);
      } else {
        blendRectRgba(tileImg, x, y, w, h, 128, 125, 112, 0.18);
      }
    }
    tileCtx.putImageData(tileImg, 0, 0);

    // Subtle shoe scuffs
    for (let i = 0; i < 28; i++) {
      tileCtx.strokeStyle = 'rgba(26,28,30,0.14)';
      tileCtx.lineWidth = 2 + rand() * 3;
      tileCtx.beginPath();
      const sx = rand() * 512;
      const sy = rand() * 512;
      tileCtx.moveTo(sx, sy);
      tileCtx.lineTo(sx + (rand() - 0.5) * 32, sy + (rand() - 0.5) * 18);
      tileCtx.stroke();
    }

    // Grout grid lines
    tileCtx.strokeStyle = '#333638';
    tileCtx.lineWidth = 3;
    tileBCtx.strokeStyle = '#282828';
    tileBCtx.lineWidth = 4;
    for (let k = 0; k <= 512; k += step) {
      tileCtx.beginPath();
      tileCtx.moveTo(k, 0);
      tileCtx.lineTo(k, 512);
      tileCtx.stroke();
      tileCtx.beginPath();
      tileCtx.moveTo(0, k);
      tileCtx.lineTo(512, k);
      tileCtx.stroke();

      tileBCtx.beginPath();
      tileBCtx.moveTo(k, 0);
      tileBCtx.lineTo(k, 512);
      tileBCtx.stroke();
      tileBCtx.beginPath();
      tileBCtx.moveTo(0, k);
      tileBCtx.lineTo(512, k);
      tileBCtx.stroke();
    }
  }
  const tileColor = track(
    finalizeTexture(tileC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );
  const tileBump = track(
    finalizeTexture(tileB, { srgb: false, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 3. Institutional Painted Drywall (muted putty-olive beige with subtle roller texture)
  const [wallC, wallCtx] = makeCanvas(512, 512);
  const [wallB, wallBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(3043);
    const grad = wallCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#7c7b72');
    grad.addColorStop(0.7, '#89877d');
    grad.addColorStop(1, '#716f66');
    wallCtx.fillStyle = grad;
    wallCtx.fillRect(0, 0, 512, 512);

    wallBCtx.fillStyle = '#808080';
    wallBCtx.fillRect(0, 0, 512, 512);

    // Paint roller stipple & faint panel seam (direct ImageData pass)
    const wallImg = wallCtx.getImageData(0, 0, 512, 512);
    const wallBumpImg = wallBCtx.getImageData(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const x = (rand() * 512) | 0;
      const y = (rand() * 512) | 0;
      const delta = rand() > 0.5 ? 10 : -10;
      if (delta > 0) {
        blendRectRgba(wallImg, x, y, 2, 2, 255, 255, 248, 0.032);
      } else {
        blendRectRgba(wallImg, x, y, 2, 2, 24, 24, 20, 0.035);
      }
      fillRectGray(wallBumpImg, x, y, 2, 2, 128 + delta * 2);
    }
    wallCtx.putImageData(wallImg, 0, 0);
    wallBCtx.putImageData(wallBumpImg, 0, 0);

    // Faint vertical drywall tape seam
    wallCtx.fillStyle = 'rgba(0,0,0,0.04)';
    wallCtx.fillRect(255, 0, 2, 512);
  }
  const drywallColor = track(
    finalizeTexture(wallC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );
  const drywallBump = track(
    finalizeTexture(wallB, { srgb: false, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 4. Suspended Acoustic Ceiling Tile Grid (2x4 corporate panels)
  const [ceilC, ceilCtx] = makeCanvas(512, 512);
  const [ceilB, ceilBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(4044);
    ceilCtx.fillStyle = '#9b9c95';
    ceilCtx.fillRect(0, 0, 512, 512);
    ceilBCtx.fillStyle = '#909090';
    ceilBCtx.fillRect(0, 0, 512, 512);

    // Acoustic pinholes & mineral fissures (direct ImageData pass)
    const ceilImg = ceilCtx.getImageData(0, 0, 512, 512);
    const ceilBumpImg = ceilBCtx.getImageData(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = rand() > 0.85 ? 2 : 1;
      if (rand() > 0.5) {
        blendRectRgba(ceilImg, x, y, r, r, 40, 42, 40, 0.28);
      } else {
        blendRectRgba(ceilImg, x, y, r, r, 65, 68, 64, 0.18);
      }
      fillRectGray(ceilBumpImg, x, y, r, r, 56);
    }
    ceilCtx.putImageData(ceilImg, 0, 0);
    ceilBCtx.putImageData(ceilBumpImg, 0, 0);

    // Subtle age staining on one panel corner
    const stain = ceilCtx.createRadialGradient(130, 140, 10, 130, 140, 110);
    stain.addColorStop(0, 'rgba(92,84,64,0.18)');
    stain.addColorStop(1, 'rgba(92,84,64,0)');
    ceilCtx.fillStyle = stain;
    ceilCtx.fillRect(0, 0, 256, 256);

    // Aluminum T-bar grid (2 columns x 4 rows)
    const drawGrid = (ctx: CanvasRenderingContext2D, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (const x of [0, 256, 512]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      for (const y of [0, 128, 256, 384, 512]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
    };
    drawGrid(ceilCtx, '#6a6d6b', 9);
    drawGrid(ceilCtx, '#b7b9b5', 4);
    drawGrid(ceilBCtx, '#d8d8d8', 8);
  }
  const ceilingColor = track(
    finalizeTexture(ceilC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );
  const ceilingBump = track(
    finalizeTexture(ceilB, { srgb: false, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 5. Aged Corporate Oak / Walnut Laminate Wood Veneer
  const [woodC, woodCtx] = makeCanvas(512, 512);
  const [woodB, woodBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(5045);
    woodCtx.fillStyle = '#5c4635';
    woodCtx.fillRect(0, 0, 512, 512);
    woodBCtx.fillStyle = '#808080';
    woodBCtx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y++) {
      const wave =
        Math.sin(y * 0.045) * 0.5 +
        Math.sin(y * 0.14 + 1.3) * 0.3 +
        (rand() - 0.5) * 0.35;
      const lum = Math.floor(wave * 18);
      woodCtx.fillStyle =
        lum >= 0
          ? `rgba(176,138,98,${Math.min(0.22, lum * 0.01)})`
          : `rgba(26,18,12,${Math.min(0.28, -lum * 0.012)})`;
      woodCtx.fillRect(0, y, 512, 1);

      const bv = Math.max(40, Math.min(215, 128 + lum * 3));
      woodBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      woodBCtx.fillRect(0, y, 512, 1);
    }

    // Fine wood pores
    for (let i = 0; i < 1800; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      woodCtx.fillStyle = 'rgba(22,14,10,0.25)';
      woodCtx.fillRect(x, y, 8 + rand() * 24, 1);
    }
  }
  const woodColor = track(
    finalizeTexture(woodC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );
  const woodBump = track(
    finalizeTexture(woodB, { srgb: false, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 6. Brushed Anodized Metal
  const [metalC, metalCtx] = makeCanvas(256, 256);
  {
    const rand = mulberry32(6046);
    metalCtx.fillStyle = '#565d63';
    metalCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = Math.floor(72 + rand() * 32);
      metalCtx.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
      metalCtx.fillRect(0, y, 256, 1);
    }
  }
  const metalBrushed = track(
    finalizeTexture(metalC, { srgb: true, repeatX: 2, repeatY: 2, maxAnisotropy }),
  );

  // 7. Branded Meridian Wall Plaque
  const [plaqueC, plaqueCtx] = makeCanvas(512, 256);
  {
    plaqueCtx.fillStyle = '#191e23';
    plaqueCtx.fillRect(0, 0, 512, 256);

    // Subtle brushed dark aluminum border
    plaqueCtx.strokeStyle = '#9aa1a7';
    plaqueCtx.lineWidth = 6;
    plaqueCtx.strokeRect(12, 12, 488, 232);

    // Brass-amber divider rule
    plaqueCtx.fillStyle = '#c9933a';
    plaqueCtx.fillRect(36, 118, 440, 3);

    // Brand mark + institutional lettering
    plaqueCtx.fillStyle = '#e5e7e9';
    plaqueCtx.font = '700 34px "Barlow Condensed", sans-serif';
    plaqueCtx.fillText('MERIDIAN ACTUARIAL & RECORDS', 36, 76);

    plaqueCtx.fillStyle = '#9ba3ab';
    plaqueCtx.font = '500 18px "IBM Plex Mono", monospace';
    plaqueCtx.fillText('FLOOR 14  ·  SECURITY & NIGHT OPERATIONS', 36, 104);

    plaqueCtx.fillStyle = '#d4d8dc';
    plaqueCtx.font = '600 22px "Public Sans", sans-serif';
    plaqueCtx.fillText('STATION 14-A  |  RESTRICTED ACCESS', 36, 162);

    plaqueCtx.fillStyle = '#8b949d';
    plaqueCtx.font = '400 15px "IBM Plex Mono", monospace';
    plaqueCtx.fillText('OVERNIGHT SHIFT HOURS: 00:00 — 06:00', 36, 198);

    // Corner mounting screw heads
    for (const [sx, sy] of [
      [26, 26],
      [486, 26],
      [26, 230],
      [486, 230],
    ]) {
      plaqueCtx.fillStyle = '#8c949c';
      plaqueCtx.beginPath();
      plaqueCtx.arc(sx, sy, 5, 0, Math.PI * 2);
      plaqueCtx.fill();
    }
  }
  const meridianPlaque = track(
    finalizeTexture(plaqueC, { srgb: true, maxAnisotropy }),
  );

  // 8. CRT Security Terminal Display (Main Center Screen)
  const [crtC, crtCtx] = makeCanvas(512, 384);
  {
    crtCtx.fillStyle = '#07110d';
    crtCtx.fillRect(0, 0, 512, 384);

    // Header bar
    crtCtx.fillStyle = '#143325';
    crtCtx.fillRect(16, 16, 480, 34);
    crtCtx.fillStyle = '#7bd4a2';
    crtCtx.font = '600 17px "IBM Plex Mono", monospace';
    crtCtx.fillText('MERIDIAN SEC-OS v2.1  |  FLOOR 14', 28, 39);

    // Mini schematic wireframe of Security Office + East Corridor
    crtCtx.strokeStyle = '#4ea677';
    crtCtx.lineWidth = 2;
    crtCtx.strokeRect(28, 72, 130, 120); // Security office
    crtCtx.strokeRect(158, 92, 210, 80); // East corridor
    crtCtx.strokeRect(368, 92, 96, 165); // East alcove

    crtCtx.fillStyle = '#7bd4a2';
    crtCtx.font = '500 12px "IBM Plex Mono", monospace';
    crtCtx.fillText('SEC OFFICE', 42, 136);
    crtCtx.fillText('EAST CORRIDOR', 206, 136);
    crtCtx.fillText('BULKHEAD', 382, 240);

    // Player marker dot
    crtCtx.fillStyle = '#e2b154';
    crtCtx.fillRect(88, 152, 8, 8);

    // Status rows
    crtCtx.fillStyle = '#6ec293';
    crtCtx.font = '400 14px "IBM Plex Mono", monospace';
    crtCtx.fillText('SHIFT WATCH : OFFICER #408', 28, 232);
    crtCtx.fillText('DOOR 14-A   : MAGNETIC LATCH READY', 28, 256);
    crtCtx.fillText('BULKHEAD E  : LOCKED (RENOVATION)', 28, 280);
    crtCtx.fillText('INCIDENT DB : LOCAL ARCHIVE STANDBY', 28, 304);

    crtCtx.fillStyle = '#d99b38';
    crtCtx.fillText('> FULL TERMINAL ACCESS SCHEDULED PHASE 5', 28, 348);

    // Subtle CRT scanlines
    crtCtx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = 0; y < 384; y += 3) {
      crtCtx.fillRect(0, y, 512, 1);
    }
  }
  const crtTerminal = track(finalizeTexture(crtC, { srgb: true, maxAnisotropy }));

  // 9. Secondary CRT Monitor (Quad CCTV Grid Preview)
  const [camC, camCtx] = makeCanvas(512, 384);
  {
    camCtx.fillStyle = '#090d10';
    camCtx.fillRect(0, 0, 512, 384);

    const feeds = [
      { x: 16, y: 16, label: 'CAM-01  EAST CORRIDOR', active: true },
      { x: 262, y: 16, label: 'CAM-02  RECEPTION LOBBY', active: false },
      { x: 16, y: 198, label: 'CAM-03  OPEN BULLPEN', active: false },
      { x: 262, y: 198, label: 'CAM-04  ARCHIVE VAULT', active: false },
    ];

    const rand = mulberry32(9090);
    for (const f of feeds) {
      camCtx.fillStyle = f.active ? '#121c18' : '#101316';
      camCtx.fillRect(f.x, f.y, 234, 170);
      camCtx.strokeStyle = '#36444b';
      camCtx.lineWidth = 2;
      camCtx.strokeRect(f.x, f.y, 234, 170);

      if (f.active) {
        // Stylized hallway perspective lines on CAM-01
        camCtx.strokeStyle = 'rgba(130,190,155,0.32)';
        camCtx.beginPath();
        camCtx.moveTo(f.x, f.y);
        camCtx.lineTo(f.x + 86, f.y + 62);
        camCtx.moveTo(f.x + 234, f.y);
        camCtx.lineTo(f.x + 148, f.y + 62);
        camCtx.moveTo(f.x, f.y + 170);
        camCtx.lineTo(f.x + 86, f.y + 114);
        camCtx.moveTo(f.x + 234, f.y + 170);
        camCtx.lineTo(f.x + 148, f.y + 114);
        camCtx.strokeRect(f.x + 86, f.y + 62, 62, 52);
        camCtx.stroke();
      } else {
        // Static snow for offline zones
        for (let i = 0; i < 420; i++) {
          const sx = f.x + 4 + rand() * 226;
          const sy = f.y + 24 + rand() * 140;
          const g = Math.floor(35 + rand() * 55);
          camCtx.fillStyle = `rgb(${g},${g},${g})`;
          camCtx.fillRect(sx, sy, 3, 2);
        }
        camCtx.fillStyle = '#798591';
        camCtx.font = '500 13px "IBM Plex Mono", monospace';
        camCtx.fillText('NO SIGNAL', f.x + 76, f.y + 96);
      }

      camCtx.fillStyle = f.active ? '#7bd4a2' : '#85919c';
      camCtx.font = '500 12px "IBM Plex Mono", monospace';
      camCtx.fillText(f.label, f.x + 10, f.y + 20);
    }

    camCtx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = 0; y < 384; y += 3) {
      camCtx.fillRect(0, y, 512, 1);
    }
  }
  const crtCameraFeed = track(finalizeTexture(camC, { srgb: true, maxAnisotropy }));

  // 10. Illuminated Emergency EXIT Sign
  const [exitC, exitCtx] = makeCanvas(256, 128);
  {
    exitCtx.fillStyle = '#240908';
    exitCtx.fillRect(0, 0, 256, 128);
    exitCtx.strokeStyle = '#6c1f1a';
    exitCtx.lineWidth = 8;
    exitCtx.strokeRect(4, 4, 248, 120);

    exitCtx.fillStyle = '#ff4b3e';
    exitCtx.font = '700 72px "Barlow Condensed", sans-serif';
    exitCtx.textAlign = 'center';
    exitCtx.textBaseline = 'middle';
    exitCtx.fillText('EXIT', 128, 68);
  }
  const exitSign = track(finalizeTexture(exitC, { srgb: true, maxAnisotropy }));

  // 11. Office Corkboard with Pinned Notices
  const [corkC, corkCtx] = makeCanvas(512, 384);
  {
    const rand = mulberry32(7047);
    corkCtx.fillStyle = '#7b5b3e';
    corkCtx.fillRect(0, 0, 512, 384);
    const corkImg = corkCtx.getImageData(0, 0, 512, 384);
    for (let i = 0; i < 9000; i++) {
      const x = rand() * 512;
      const y = rand() * 384;
      if (rand() > 0.5) {
        blendRectRgba(corkImg, x, y, 3, 2, 155, 118, 82, 0.32);
      } else {
        blendRectRgba(corkImg, x, y, 3, 2, 56, 38, 22, 0.32);
      }
    }
    corkCtx.putImageData(corkImg, 0, 0);

    const drawNote = (
      x: number,
      y: number,
      w: number,
      h: number,
      color: string,
      heading: string,
      pinColor: string,
    ) => {
      corkCtx.fillStyle = 'rgba(0,0,0,0.22)';
      corkCtx.fillRect(x + 3, y + 4, w, h);
      corkCtx.fillStyle = color;
      corkCtx.fillRect(x, y, w, h);
      corkCtx.fillStyle = '#2b3036';
      corkCtx.font = '700 13px "Public Sans", sans-serif';
      corkCtx.fillText(heading, x + 10, y + 24);
      corkCtx.fillStyle = '#5e666e';
      for (let l = 0; l < 6; l++) {
        corkCtx.fillRect(x + 10, y + 36 + l * 14, w - 24 - (l % 2) * 18, 4);
      }
      corkCtx.fillStyle = pinColor;
      corkCtx.beginPath();
      corkCtx.arc(x + w / 2, y + 9, 5, 0, Math.PI * 2);
      corkCtx.fill();
    };

    drawNote(28, 28, 150, 165, '#e5e2d5', 'PATROL SCHEDULE', '#c94a3f');
    drawNote(196, 36, 140, 130, '#e8dfb4', 'EXTENSION LIST', '#d99b38');
    drawNote(354, 24, 130, 180, '#dcded9', 'KEY LOG F-14', '#4e79a7');
    drawNote(58, 212, 188, 140, '#e2dfd4', 'MAINTENANCE NOTICE', '#c94a3f');
    drawNote(276, 206, 180, 146, '#d9e0dc', 'EMERGENCY EXITS', '#d99b38');
  }
  const corkboard = track(finalizeTexture(corkC, { srgb: true, maxAnisotropy }));

  // 12. Maintenance Hazard Caution Stripe
  const [hazC, hazCtx] = makeCanvas(256, 64);
  {
    hazCtx.fillStyle = '#c89b2d';
    hazCtx.fillRect(0, 0, 256, 64);
    hazCtx.fillStyle = '#1b1d1f';
    for (let x = -64; x < 320; x += 48) {
      hazCtx.beginPath();
      hazCtx.moveTo(x, 0);
      hazCtx.lineTo(x + 24, 0);
      hazCtx.lineTo(x + 56, 64);
      hazCtx.lineTo(x + 32, 64);
      hazCtx.closePath();
      hazCtx.fill();
    }
  }
  const hazardStripe = track(
    finalizeTexture(hazC, { srgb: true, repeatX: 3, repeatY: 1, maxAnisotropy }),
  );

  // 13. Desk Handover Memo Sheet
  const [memoC, memoCtx] = makeCanvas(256, 320);
  {
    memoCtx.fillStyle = '#e4e0d4';
    memoCtx.fillRect(0, 0, 256, 320);
    memoCtx.fillStyle = '#20262b';
    memoCtx.fillRect(18, 22, 220, 18);
    memoCtx.fillStyle = '#e4e0d4';
    memoCtx.font = '700 10px "IBM Plex Mono", monospace';
    memoCtx.fillText('MERIDIAN FLOOR 14 MEMO', 26, 34);

    memoCtx.fillStyle = '#40474e';
    for (let y = 58; y < 270; y += 16) {
      const len = y % 48 === 10 ? 140 : 206;
      memoCtx.fillRect(22, y, len, 4);
    }
    memoCtx.strokeStyle = '#9c3c34';
    memoCtx.lineWidth = 2;
    memoCtx.strokeRect(154, 272, 78, 24);
    memoCtx.fillStyle = '#9c3c34';
    memoCtx.font = '700 10px "IBM Plex Mono", monospace';
    memoCtx.fillText('NIGHT OPS', 164, 288);
  }
  const memoSheet = track(finalizeTexture(memoC, { srgb: true, maxAnisotropy }));

  // 14. Institutional Wall Clock Face
  const [clockC, clockCtx] = makeCanvas(256, 256);
  {
    clockCtx.fillStyle = '#d8d9d2';
    clockCtx.fillRect(0, 0, 256, 256);
    clockCtx.translate(128, 128);
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2;
      const isHour = i % 5 === 0;
      clockCtx.save();
      clockCtx.rotate(angle);
      clockCtx.fillStyle = isHour ? '#191d20' : '#5b6269';
      clockCtx.fillRect(-1.5, -112, isHour ? 4 : 2, isHour ? 16 : 8);
      clockCtx.restore();
    }
    // Hands near 12:00
    clockCtx.fillStyle = '#181c20';
    clockCtx.fillRect(-4, -64, 8, 68);
    clockCtx.save();
    clockCtx.rotate(0.18);
    clockCtx.fillRect(-2.5, -92, 5, 96);
    clockCtx.restore();
    clockCtx.fillStyle = '#b93b32';
    clockCtx.beginPath();
    clockCtx.arc(0, 0, 7, 0, Math.PI * 2);
    clockCtx.fill();
  }
  const clockFace = track(finalizeTexture(clockC, { srgb: true, maxAnisotropy }));

  // 15. Architectural Poured Concrete (Structural Columns & Maintenance Zones)
  const [concC, concCtx] = makeCanvas(512, 512);
  const [concB, concBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(8112);
    concCtx.fillStyle = '#5c6064';
    concCtx.fillRect(0, 0, 512, 512);
    concBCtx.fillStyle = '#808080';
    concBCtx.fillRect(0, 0, 512, 512);

    // Subtle horizontal formwork pours
    for (let y = 0; y < 512; y += 128) {
      concCtx.fillStyle = 'rgba(20,22,25,0.14)';
      concCtx.fillRect(0, y, 512, 3);
      concBCtx.fillStyle = '#404040';
      concBCtx.fillRect(0, y, 512, 3);
    }

    // Aggregate speckle & mottled concrete wash (direct ImageData pass)
    const concImg = concCtx.getImageData(0, 0, 512, 512);
    const concBumpImg = concBCtx.getImageData(0, 0, 512, 512);
    for (let i = 0; i < 11000; i++) {
      const x = (rand() * 512) | 0;
      const y = (rand() * 512) | 0;
      const s = rand() > 0.8 ? 3 : 2;
      const dark = rand() > 0.45;
      if (dark) {
        blendRectRgba(concImg, x, y, s, s, 24, 27, 30, 0.12);
      } else {
        blendRectRgba(concImg, x, y, s, s, 175, 180, 184, 0.1);
      }
      fillRectGray(concBumpImg, x, y, s, s, dark ? 105 : 152);
    }
    concCtx.putImageData(concImg, 0, 0);
    concBCtx.putImageData(concBumpImg, 0, 0);

    // Formwork tie-rod recessed dimples
    for (const ty of [64, 192, 320, 448]) {
      for (const tx of [128, 384]) {
        concCtx.fillStyle = 'rgba(22,24,27,0.34)';
        concCtx.beginPath();
        concCtx.arc(tx, ty, 5, 0, Math.PI * 2);
        concCtx.fill();
        concBCtx.fillStyle = '#323232';
        concBCtx.beginPath();
        concBCtx.arc(tx, ty, 5, 0, Math.PI * 2);
        concBCtx.fill();
      }
    }
  }
  const concreteColor = track(
    finalizeTexture(concC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );
  const concreteBump = track(
    finalizeTexture(concB, { srgb: false, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 16. Institutional Utility / Restroom Ceramic Tile
  const [rtileC, rtileCtx] = makeCanvas(512, 512);
  const [rtileB, rtileBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(8449);
    rtileCtx.fillStyle = '#6c7270';
    rtileCtx.fillRect(0, 0, 512, 512);
    rtileBCtx.fillStyle = '#929292';
    rtileBCtx.fillRect(0, 0, 512, 512);

    const cell = 64;
    for (let gy = 0; gy < 8; gy++) {
      for (let gx = 0; gx < 8; gx++) {
        const jitter = Math.floor((rand() - 0.5) * 10);
        const r = 104 + jitter;
        const g = 112 + jitter;
        const b = 109 + jitter;
        rtileCtx.fillStyle = `rgb(${r},${g},${b})`;
        rtileCtx.fillRect(gx * cell + 2, gy * cell + 2, cell - 4, cell - 4);
      }
    }
    rtileCtx.strokeStyle = '#393e3f';
    rtileCtx.lineWidth = 3;
    rtileBCtx.strokeStyle = '#2a2a2a';
    rtileBCtx.lineWidth = 4;
    for (let k = 0; k <= 512; k += cell) {
      rtileCtx.beginPath();
      rtileCtx.moveTo(k, 0);
      rtileCtx.lineTo(k, 512);
      rtileCtx.stroke();
      rtileCtx.beginPath();
      rtileCtx.moveTo(0, k);
      rtileCtx.lineTo(512, k);
      rtileCtx.stroke();

      rtileBCtx.beginPath();
      rtileBCtx.moveTo(k, 0);
      rtileBCtx.lineTo(k, 512);
      rtileBCtx.stroke();
      rtileBCtx.beginPath();
      rtileBCtx.moveTo(0, k);
      rtileBCtx.lineTo(512, k);
      rtileBCtx.stroke();
    }
  }
  const restroomTileColor = track(
    finalizeTexture(rtileC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );
  const restroomTileBump = track(
    finalizeTexture(rtileB, { srgb: false, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 17. Floor 14 Nocturnal City Skyline Window Backdrop (00:00 AM overcast rain-mist)
  const [skyC, skyCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(1400);
    const skyGrad = skyCtx.createLinearGradient(0, 0, 0, 512);
    skyGrad.addColorStop(0, '#05080d');
    skyGrad.addColorStop(0.55, '#0b121b');
    skyGrad.addColorStop(0.84, '#131d28');
    skyGrad.addColorStop(1, '#090d12');
    skyCtx.fillStyle = skyGrad;
    skyCtx.fillRect(0, 0, 512, 512);

    // Distant overcast cloud haze band
    for (let i = 0; i < 16; i++) {
      const cx = rand() * 512;
      const cy = 40 + rand() * 220;
      const rad = 70 + rand() * 110;
      const cloud = skyCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      cloud.addColorStop(0, 'rgba(38,54,72,0.16)');
      cloud.addColorStop(1, 'rgba(10,16,24,0)');
      skyCtx.fillStyle = cloud;
      skyCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // Far background tower layer
    const drawTowerLayer = (
      count: number,
      minH: number,
      maxH: number,
      fill: string,
      litProb: number,
    ) => {
      let x = -12;
      for (let i = 0; i < count && x < 524; i++) {
        const w = 34 + Math.floor(rand() * 56);
        const h = minH + Math.floor(rand() * (maxH - minH));
        const top = 512 - h;
        skyCtx.fillStyle = fill;
        skyCtx.fillRect(x, top, w, h);

        // Sparse late-night office windows
        for (let wy = top + 12; wy < 495; wy += 11) {
          for (let wx = x + 6; wx < x + w - 8; wx += 9) {
            if (rand() < litProb) {
              const warm = rand() > 0.42;
              skyCtx.fillStyle = warm
                ? `rgba(218,176,108,${0.32 + rand() * 0.42})`
                : `rgba(155,192,212,${0.28 + rand() * 0.36})`;
              skyCtx.fillRect(wx, wy, 4, 5);
            }
          }
        }

        // Occasional crimson aviation roof beacon
        if (h > 250 && rand() > 0.55) {
          skyCtx.fillStyle = 'rgba(215,62,48,0.85)';
          skyCtx.fillRect(x + Math.floor(w / 2) - 1, top - 6, 3, 3);
        }

        x += w + Math.floor(rand() * 10) - 2;
      }
    };

    drawTowerLayer(12, 170, 310, '#0a1017', 0.08);
    drawTowerLayer(9, 130, 265, '#070b10', 0.055);

    // Subtle low urban sodium mist along bottom horizon
    const mist = skyCtx.createLinearGradient(0, 360, 0, 512);
    mist.addColorStop(0, 'rgba(18,26,34,0)');
    mist.addColorStop(1, 'rgba(24,32,40,0.48)');
    skyCtx.fillStyle = mist;
    skyCtx.fillRect(0, 360, 512, 152);

    // Faint vertical exterior rain-streaks on window glass
    skyCtx.strokeStyle = 'rgba(175,196,214,0.06)';
    skyCtx.lineWidth = 1;
    for (let i = 0; i < 65; i++) {
      const rx = rand() * 512;
      const ry = rand() * 480;
      const rlen = 14 + rand() * 42;
      skyCtx.beginPath();
      skyCtx.moveTo(rx, ry);
      skyCtx.lineTo(rx - 1.5, ry + rlen);
      skyCtx.stroke();
    }
  }
  const nightSkyline = track(
    finalizeTexture(skyC, { srgb: true, repeatX: 1, repeatY: 1, maxAnisotropy }),
  );

  // 18. Cubicle Acoustic Panel Woven Fabric (muted slate-grey/teal corporate weave)
  const [cubC, cubCtx] = makeCanvas(512, 512);
  const [cubB, cubBCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(3101);
    cubCtx.fillStyle = '#475056';
    cubCtx.fillRect(0, 0, 512, 512);
    cubBCtx.fillStyle = '#808080';
    cubBCtx.fillRect(0, 0, 512, 512);

    // Basket-weave warp, weft ribbing & heathered fleck (direct ImageData pass)
    const cubImg = cubCtx.getImageData(0, 0, 512, 512);
    const cubBumpImg = cubBCtx.getImageData(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 4) {
      for (let x = 0; x < 512; x += 4) {
        const alt = ((x >> 2) + (y >> 2)) % 2 === 0;
        if (alt) {
          blendRectRgba(cubImg, x, y, 4, 2, 210, 220, 226, 0.06);
          blendRectRgba(cubImg, x, y + 2, 2, 2, 14, 18, 22, 0.07);
        } else {
          blendRectRgba(cubImg, x, y, 4, 2, 14, 18, 22, 0.09);
          blendRectRgba(cubImg, x, y + 2, 2, 2, 195, 205, 212, 0.05);
        }
        fillRectGray(cubBumpImg, x, y, 3, 3, alt ? 156 : 102);
      }
    }
    for (let i = 0; i < 8500; i++) {
      const x = (rand() * 512) | 0;
      const y = (rand() * 512) | 0;
      if (rand() > 0.5) {
        blendRectRgba(cubImg, x, y, 2, 2, 165, 176, 182, 0.12);
      } else {
        blendRectRgba(cubImg, x, y, 2, 2, 20, 24, 28, 0.14);
      }
    }
    cubCtx.putImageData(cubImg, 0, 0);
    cubBCtx.putImageData(cubBumpImg, 0, 0);
  }
  const cubicleFabricColor = track(
    finalizeTexture(cubC, { srgb: true, repeatX: 2, repeatY: 2, maxAnisotropy }),
  );
  const cubicleFabricBump = track(
    finalizeTexture(cubB, { srgb: false, repeatX: 2, repeatY: 2, maxAnisotropy }),
  );

  // 19. Corrugated Cardboard Archive Banker Box (Meridian Records Floor 14 stencil)
  const [boxC, boxCtx] = makeCanvas(512, 512);
  {
    const rand = mulberry32(3102);
    boxCtx.fillStyle = '#9c8669';
    boxCtx.fillRect(0, 0, 512, 512);

    // Subtle corrugated kraft fiber grain
    for (let y = 0; y < 512; y += 3) {
      boxCtx.fillStyle = y % 6 === 0 ? 'rgba(54,42,28,0.07)' : 'rgba(235,215,185,0.05)';
      boxCtx.fillRect(0, y, 512, 2);
    }
    const boxImg = boxCtx.getImageData(0, 0, 512, 512);
    for (let i = 0; i < 5500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      if (rand() > 0.5) {
        blendRectRgba(boxImg, x, y, 3, 2, 72, 56, 36, 0.13);
      } else {
        blendRectRgba(boxImg, x, y, 3, 2, 220, 198, 166, 0.1);
      }
    }
    boxCtx.putImageData(boxImg, 0, 0);

    // Die-cut recessed hand-hold slot
    boxCtx.fillStyle = '#33281d';
    boxCtx.beginPath();
    boxCtx.roundRect(178, 92, 156, 38, 16);
    boxCtx.fill();
    boxCtx.strokeStyle = 'rgba(24,18,12,0.45)';
    boxCtx.lineWidth = 4;
    boxCtx.stroke();

    // Printed institutional archive label block
    boxCtx.fillStyle = '#ded9cc';
    boxCtx.fillRect(58, 166, 396, 266);
    boxCtx.strokeStyle = '#2b3036';
    boxCtx.lineWidth = 4;
    boxCtx.strokeRect(58, 166, 396, 266);

    // Header band
    boxCtx.fillStyle = '#23292f';
    boxCtx.fillRect(58, 166, 396, 52);
    boxCtx.fillStyle = '#e4e2d8';
    boxCtx.font = '700 22px "Barlow Condensed", sans-serif';
    boxCtx.fillText('MERIDIAN ACTUARIAL · ARCHIVE BOX', 76, 199);

    // Ruled index lines
    boxCtx.fillStyle = '#3a4148';
    boxCtx.font = '600 14px "IBM Plex Mono", monospace';
    boxCtx.fillText('DEPT: ACTUARIAL AUDIT    FLOOR: 14', 76, 250);
    boxCtx.fillText('FILE RANGE: 1997-Q4  —  2003-Q2', 76, 286);
    boxCtx.fillText('RETENTION: PERMANENT / DO NOT SHRED', 76, 322);

    boxCtx.strokeStyle = '#8b8d88';
    boxCtx.lineWidth = 2;
    for (const ly of [260, 296, 332, 372]) {
      boxCtx.beginPath();
      boxCtx.moveTo(74, ly);
      boxCtx.lineTo(436, ly);
      boxCtx.stroke();
    }

    // Stamped batch ID
    boxCtx.strokeStyle = '#8e3630';
    boxCtx.lineWidth = 3;
    boxCtx.strokeRect(274, 384, 158, 34);
    boxCtx.fillStyle = '#8e3630';
    boxCtx.font = '700 16px "IBM Plex Mono", monospace';
    boxCtx.fillText('LOT 14-B / 04', 286, 407);
  }
  const bankerBoxColor = track(
    finalizeTexture(boxC, { srgb: true, maxAnisotropy }),
  );

  // 20. Office Dry-Erase Whiteboard (Floor 14 shift grid + faint wiped smudges)
  const [wbC, wbCtx] = makeCanvas(512, 384);
  {
    const rand = mulberry32(3103);
    wbCtx.fillStyle = '#d8dcd9';
    wbCtx.fillRect(0, 0, 512, 384);

    // Faint dry-erase ghosting / erased marker cloud smudges
    for (let i = 0; i < 18; i++) {
      const sx = 40 + rand() * 430;
      const sy = 40 + rand() * 300;
      const rad = 28 + rand() * 55;
      const smudge = wbCtx.createRadialGradient(sx, sy, 4, sx, sy, rad);
      smudge.addColorStop(0, 'rgba(65,78,86,0.08)');
      smudge.addColorStop(1, 'rgba(65,78,86,0)');
      wbCtx.fillStyle = smudge;
      wbCtx.fillRect(sx - rad, sy - rad, rad * 2, rad * 2);
    }

    // Header title
    wbCtx.fillStyle = '#202b36';
    wbCtx.font = '700 22px "Barlow Condensed", sans-serif';
    wbCtx.fillText('FLOOR 14 NIGHT OPERATIONS · PATROL MATRIX', 24, 38);
    wbCtx.fillStyle = '#2b4f73';
    wbCtx.fillRect(24, 48, 464, 3);

    // Patrol checklist table grid
    wbCtx.strokeStyle = 'rgba(42,58,72,0.42)';
    wbCtx.lineWidth = 2;
    wbCtx.strokeRect(24, 66, 274, 240);
    for (let ry = 106; ry < 306; ry += 40) {
      wbCtx.beginPath();
      wbCtx.moveTo(24, ry);
      wbCtx.lineTo(298, ry);
      wbCtx.stroke();
    }
    wbCtx.beginPath();
    wbCtx.moveTo(192, 66);
    wbCtx.lineTo(192, 306);
    wbCtx.stroke();

    const rows: [string, string][] = [
      ['ZONE', 'CHECK'],
      ['14-A SECURITY', '00:00 OK'],
      ['14-U ELECTRICAL', 'LOCKED'],
      ['EAST CORRIDOR', 'FLICKER'],
      ['ARCHIVE VAULT', 'SEALED'],
      ['EXT. 408 LINE', 'OFFLINE?'],
    ];
    rows.forEach(([z, st], idx) => {
      const y = 92 + idx * 40;
      wbCtx.fillStyle = idx === 0 ? '#1d2730' : idx === 5 ? '#8e2d28' : '#263a4d';
      wbCtx.font = idx === 0 ? '700 13px "IBM Plex Mono", monospace' : '500 13px "IBM Plex Mono", monospace';
      wbCtx.fillText(z, 34, y);
      wbCtx.fillText(st, 202, y);
    });

    // Right-hand notes column
    wbCtx.fillStyle = '#1f4463';
    wbCtx.font = '700 14px "IBM Plex Mono", monospace';
    wbCtx.fillText('SHIFT HANDOVER:', 318, 88);
    wbCtx.font = '500 12px "IBM Plex Mono", monospace';
    wbCtx.fillStyle = '#2d3b46';
    wbCtx.fillText('- Radio Ch. 04', 318, 114);
    wbCtx.fillText('- HVAC Duct Low', 318, 136);
    wbCtx.fillText('- Keys on Rack', 318, 158);
    wbCtx.fillText('- Do NOT unlock', 318, 188);
    wbCtx.fillText('  East Bulkhead', 318, 206);

    // Subtle crimson warning scribble
    wbCtx.fillStyle = '#992e29';
    wbCtx.font = '700 13px "IBM Plex Mono", monospace';
    wbCtx.fillText('EXT 408 RINGS', 318, 256);
    wbCtx.fillText('AFTER 02:00 —', 318, 276);
    wbCtx.fillText('DO NOT ANSWER', 318, 296);

    // Crossed-out prior officer name at bottom
    wbCtx.fillStyle = '#4f5d68';
    wbCtx.font = '500 13px "IBM Plex Mono", monospace';
    wbCtx.fillText('ON DUTY:  M. HALE   /   OFFICER #408', 24, 348);
    wbCtx.strokeStyle = '#8e2d28';
    wbCtx.lineWidth = 2.5;
    wbCtx.beginPath();
    wbCtx.moveTo(100, 343);
    wbCtx.lineTo(170, 343);
    wbCtx.stroke();
  }
  const whiteboardFace = track(finalizeTexture(wbC, { srgb: true, maxAnisotropy }));

  // 21. Floor 14 Corporate Directory Board (grooved felt board with suite listings)
  const [dirC, dirCtx] = makeCanvas(512, 512);
  {
    dirCtx.fillStyle = '#181d22';
    dirCtx.fillRect(0, 0, 512, 512);

    // Horizontal felt letter-board grooves
    for (let y = 0; y < 512; y += 6) {
      dirCtx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.22)';
      dirCtx.fillRect(0, y, 512, 2);
    }

    // Top corporate header strip
    dirCtx.fillStyle = '#252c33';
    dirCtx.fillRect(18, 18, 476, 78);
    dirCtx.fillStyle = '#c9933a';
    dirCtx.fillRect(18, 92, 476, 4);

    dirCtx.fillStyle = '#e7e9eb';
    dirCtx.font = '700 32px "Barlow Condensed", sans-serif';
    dirCtx.fillText('MERIDIAN ACTUARIAL & RECORDS', 34, 56);
    dirCtx.fillStyle = '#a4aeb8';
    dirCtx.font = '500 16px "IBM Plex Mono", monospace';
    dirCtx.fillText('FLOOR 14 DIRECTORY  ·  SUITE 1400', 34, 80);

    const entries: [string, string][] = [
      ['14-A', 'SECURITY OFFICE & DISPATCH'],
      ['14-U', 'ELECTRICAL / UTILITY CLOSET'],
      ['1401', 'RECEPTION & ELEVATOR LOBBY'],
      ['1402', 'OPEN ACTUARIAL BULLPEN'],
      ['1403', 'EXECUTIVE CONFERENCE ROOM'],
      ['1404', 'STAFF BREAKROOM & LOCKERS'],
      ['1405', 'RESTROOMS (NORTH WING)'],
      ['1406', 'RECORDS ARCHIVE VAULT'],
      ['1408', '[RESTRICTED · RENOVATION]'],
    ];
    entries.forEach(([code, name], i) => {
      const y = 142 + i * 38;
      dirCtx.fillStyle = i === 8 ? '#c46a4a' : '#d5a34c';
      dirCtx.font = '700 18px "IBM Plex Mono", monospace';
      dirCtx.fillText(code, 34, y);

      dirCtx.fillStyle = i === 8 ? '#9a847c' : '#d4d8dc';
      dirCtx.font = '500 17px "IBM Plex Mono", monospace';
      dirCtx.fillText(name, 108, y);
    });

    dirCtx.fillStyle = '#737d87';
    dirCtx.font = '400 13px "IBM Plex Mono", monospace';
    dirCtx.fillText('AFTER-HOURS ACCESS REQUIRES NIGHT BADGE', 34, 488);
  }
  const directoryBoardFace = track(finalizeTexture(dirC, { srgb: true, maxAnisotropy }));

  // 22. Corporate Laser Printer / Copier Control Panel Faceplate
  const [prnC, prnCtx] = makeCanvas(256, 128);
  {
    prnCtx.fillStyle = '#252a30';
    prnCtx.fillRect(0, 0, 256, 128);

    // Backlit monochrome green LCD screen
    prnCtx.fillStyle = '#1b382a';
    prnCtx.fillRect(14, 16, 134, 52);
    prnCtx.strokeStyle = '#53606b';
    prnCtx.lineWidth = 2;
    prnCtx.strokeRect(14, 16, 134, 52);

    prnCtx.fillStyle = '#8be0a9';
    prnCtx.font = '600 11px "IBM Plex Mono", monospace';
    prnCtx.fillText('MERIDIAN MFP-4400', 20, 34);
    prnCtx.fillText('READY  00:00', 20, 50);
    prnCtx.fillStyle = '#d4aa52';
    prnCtx.fillText('TRAY 2: LOW', 20, 62);

    // Numeric keypad grid
    for (let gy = 0; gy < 3; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        prnCtx.fillStyle = '#878b8e';
        prnCtx.fillRect(162 + gx * 18, 18 + gy * 17, 13, 12);
      }
    }

    // Start (green) & Stop (red) tactile keys
    prnCtx.fillStyle = '#3c8559';
    prnCtx.fillRect(220, 20, 24, 34);
    prnCtx.fillStyle = '#a43b33';
    prnCtx.fillRect(220, 62, 24, 22);

    // Bottom function strip
    for (let i = 0; i < 5; i++) {
      prnCtx.fillStyle = '#626970';
      prnCtx.fillRect(16 + i * 28, 86, 22, 16);
    }
  }
  const printerPanel = track(finalizeTexture(prnC, { srgb: true, maxAnisotropy }));

  // 23. Early-2000s Corporate Workstation CRT Screen (Actuarial Spreadsheet)
  const [wsC, wsCtx] = makeCanvas(512, 384);
  {
    wsCtx.fillStyle = '#142029';
    wsCtx.fillRect(0, 0, 512, 384);

    // Classic win2k-era blue-slate title bar
    wsCtx.fillStyle = '#244666';
    wsCtx.fillRect(10, 10, 492, 26);
    wsCtx.fillStyle = '#dbe6ef';
    wsCtx.font = '600 13px "IBM Plex Mono", monospace';
    wsCtx.fillText('MERIDIAN LEDGER 2001 — [FLOOR14_AUDIT.XLS]', 18, 27);

    // Toolbar strip
    wsCtx.fillStyle = '#2c363e';
    wsCtx.fillRect(10, 36, 492, 22);

    // Spreadsheet grid
    wsCtx.fillStyle = '#18242b';
    wsCtx.fillRect(10, 58, 492, 294);
    wsCtx.strokeStyle = 'rgba(130,164,185,0.22)';
    wsCtx.lineWidth = 1;
    for (let y = 58; y <= 352; y += 22) {
      wsCtx.beginPath();
      wsCtx.moveTo(10, y);
      wsCtx.lineTo(502, y);
      wsCtx.stroke();
    }
    for (const x of [10, 62, 178, 286, 394, 502]) {
      wsCtx.beginPath();
      wsCtx.moveTo(x, 58);
      wsCtx.lineTo(x, 352);
      wsCtx.stroke();
    }

    // Highlighted cell
    wsCtx.strokeStyle = '#7bd4a2';
    wsCtx.lineWidth = 2;
    wsCtx.strokeRect(178, 146, 108, 22);

    wsCtx.fillStyle = '#9ec3d6';
    wsCtx.font = '500 11px "IBM Plex Mono", monospace';
    const headers = ['ID', 'POLICY REF', 'RESERVE', 'STATUS', 'CLERK'];
    const cols = [20, 70, 186, 294, 402];
    headers.forEach((h, i) => wsCtx.fillText(h, cols[i], 74));

    const dataRows = [
      ['401', 'MRD-14-0881', '$142,400', 'VERIFIED', 'K. SHAW'],
      ['402', 'MRD-14-0882', '$88,150', 'VERIFIED', 'D. CHO'],
      ['403', 'MRD-14-0889', '$215,900', 'PENDING', 'M. HALE'],
      ['404', 'MRD-14-0894', '$64,200', 'VERIFIED', 'R. PATEL'],
      ['405', 'MRD-14-0901', '$319,000', 'AUDITED', 'K. SHAW'],
      ['406', 'MRD-14-0907', '$41,880', 'FLAGGED', 'M. HALE'],
      ['407', 'MRD-14-0912', '$108,450', 'VERIFIED', 'D. CHO'],
      ['408', 'MRD-14-0918', '--------', 'SEALED', 'NO RECORD'],
    ];
    dataRows.forEach((row, rIdx) => {
      const y = 96 + rIdx * 22;
      wsCtx.fillStyle = rIdx === 7 ? '#d98f46' : '#89aebf';
      row.forEach((val, cIdx) => wsCtx.fillText(val, cols[cIdx], y));
    });

    // Status bar
    wsCtx.fillStyle = '#243038';
    wsCtx.fillRect(10, 354, 492, 20);
    wsCtx.fillStyle = '#7ea4b5';
    wsCtx.fillText('READY  |  NUM  |  AUTO-LOCK 00:15', 18, 368);

    // Subtle scanlines
    wsCtx.fillStyle = 'rgba(0,0,0,0.24)';
    for (let y = 0; y < 384; y += 3) {
      wsCtx.fillRect(0, y, 512, 1);
    }
  }
  const workstationScreen = track(finalizeTexture(wsC, { srgb: true, maxAnisotropy }));

  // 24. Institutional Steel Locker Door Face (pressed ventilation louvers + number badge)
  const [lckC, lckCtx] = makeCanvas(256, 512);
  {
    const rand = mulberry32(3104);
    lckCtx.fillStyle = '#4e585f';
    lckCtx.fillRect(0, 0, 256, 512);

    // Subtle powder-coated steel speckle (direct ImageData pass)
    const lckImg = lckCtx.getImageData(0, 0, 256, 512);
    for (let i = 0; i < 4000; i++) {
      const x = rand() * 256;
      const y = rand() * 512;
      if (rand() > 0.5) {
        blendRectRgba(lckImg, x, y, 2, 2, 255, 255, 255, 0.035);
      } else {
        blendRectRgba(lckImg, x, y, 2, 2, 0, 0, 0, 0.045);
      }
    }
    lckCtx.putImageData(lckImg, 0, 0);

    // Perimeter door seam bevel
    lckCtx.strokeStyle = '#272e33';
    lckCtx.lineWidth = 8;
    lckCtx.strokeRect(4, 4, 248, 504);

    // Top & bottom stamped louver vents
    const drawLouvers = (startY: number) => {
      for (let i = 0; i < 6; i++) {
        const y = startY + i * 16;
        lckCtx.fillStyle = '#1b2024';
        lckCtx.fillRect(42, y, 172, 7);
        lckCtx.fillStyle = 'rgba(210,220,228,0.18)';
        lckCtx.fillRect(42, y + 7, 172, 2);
      }
    };
    drawLouvers(42);
    drawLouvers(374);

    // Brass-tinted small nameplate slot
    lckCtx.fillStyle = '#20262b';
    lckCtx.fillRect(92, 160, 72, 26);
    lckCtx.strokeStyle = '#9aa3aa';
    lckCtx.lineWidth = 2;
    lckCtx.strokeRect(92, 160, 72, 26);
    lckCtx.fillStyle = '#cfd4d8';
    lckCtx.font = '700 13px "IBM Plex Mono", monospace';
    lckCtx.fillText('F14-08', 103, 178);
  }
  const lockerLouvers = track(finalizeTexture(lckC, { srgb: true, maxAnisotropy }));

  // 25. Painted / Powder-Coated Steel Micro-Wear (orange-peel bump + scuff roughness breakup)
  const [stWearB, stWearBCtx] = makeCanvas(256, 256);
  const [stWearR, stWearRCtx] = makeCanvas(256, 256);
  {
    const rand = mulberry32(4101);
    stWearBCtx.fillStyle = '#808080';
    stWearBCtx.fillRect(0, 0, 256, 256);
    // Roughness map centered around ~0.88 multiplier so base roughness can stay tuned per material
    stWearRCtx.fillStyle = '#dadada';
    stWearRCtx.fillRect(0, 0, 256, 256);

    const bImg = stWearBCtx.getImageData(0, 0, 256, 256);
    const rImg = stWearRCtx.getImageData(0, 0, 256, 256);
    for (let i = 0; i < 6500; i++) {
      const x = (rand() * 256) | 0;
      const y = (rand() * 256) | 0;
      const v = 112 + ((rand() * 34) | 0);
      fillRectGray(bImg, x, y, 2, 2, v);
      const rv = 192 + ((rand() * 54) | 0);
      fillRectGray(rImg, x, y, 3, 3, rv);
    }
    stWearBCtx.putImageData(bImg, 0, 0);
    stWearRCtx.putImageData(rImg, 0, 0);

    // Subtle handling scuffs & hairline scratches that catch grazing flashlight speculars
    for (let i = 0; i < 42; i++) {
      const sx = rand() * 256;
      const sy = rand() * 256;
      const len = 10 + rand() * 28;
      const ang = (rand() - 0.5) * 1.4;
      stWearBCtx.strokeStyle = rand() > 0.5 ? 'rgba(60,60,60,0.45)' : 'rgba(195,195,195,0.35)';
      stWearBCtx.lineWidth = 1;
      stWearBCtx.beginPath();
      stWearBCtx.moveTo(sx, sy);
      stWearBCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      stWearBCtx.stroke();

      stWearRCtx.strokeStyle = 'rgba(138,138,138,0.55)';
      stWearRCtx.lineWidth = 1.5;
      stWearRCtx.beginPath();
      stWearRCtx.moveTo(sx, sy);
      stWearRCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      stWearRCtx.stroke();
    }
  }
  const paintedSteelWearBump = track(
    finalizeTexture(stWearB, { srgb: false, repeatX: 2, repeatY: 2, maxAnisotropy }),
  );
  const paintedSteelWearRoughness = track(
    finalizeTexture(stWearR, { srgb: false, repeatX: 2, repeatY: 2, maxAnisotropy }),
  );

  // 26. Molded Early-2000s ABS Polymer Grain (subtle matte speckle + finger-oil sheen breakup)
  const [polyB, polyBCtx] = makeCanvas(256, 256);
  const [polyR, polyRCtx] = makeCanvas(256, 256);
  {
    const rand = mulberry32(4102);
    polyBCtx.fillStyle = '#808080';
    polyBCtx.fillRect(0, 0, 256, 256);
    polyRCtx.fillStyle = '#d8d8d8';
    polyRCtx.fillRect(0, 0, 256, 256);

    const bImg = polyBCtx.getImageData(0, 0, 256, 256);
    const rImg = polyRCtx.getImageData(0, 0, 256, 256);
    for (let i = 0; i < 8200; i++) {
      const x = (rand() * 256) | 0;
      const y = (rand() * 256) | 0;
      const v = 114 + ((rand() * 28) | 0);
      fillRectGray(bImg, x, y, 2, 2, v);
      const rv = 200 + ((rand() * 44) | 0);
      fillRectGray(rImg, x, y, 2, 2, rv);
    }
    polyBCtx.putImageData(bImg, 0, 0);
    polyRCtx.putImageData(rImg, 0, 0);

    // Subtle soft hand-oil sheen patches (lower roughness in blotches)
    for (let i = 0; i < 14; i++) {
      const cx = rand() * 256;
      const cy = rand() * 256;
      const rad = 18 + rand() * 34;
      const g = polyRCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      g.addColorStop(0, 'rgba(150,150,150,0.45)');
      g.addColorStop(1, 'rgba(216,216,216,0)');
      polyRCtx.fillStyle = g;
      polyRCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  }
  const agedPolymerBump = track(
    finalizeTexture(polyB, { srgb: false, repeatX: 3, repeatY: 3, maxAnisotropy }),
  );
  const agedPolymerRoughness = track(
    finalizeTexture(polyR, { srgb: false, repeatX: 3, repeatY: 3, maxAnisotropy }),
  );

  // 27. Institutional Melamine Laminate Micro-Speckle Bump
  const [lamB, lamBCtx] = makeCanvas(256, 256);
  {
    const rand = mulberry32(4103);
    lamBCtx.fillStyle = '#808080';
    lamBCtx.fillRect(0, 0, 256, 256);
    const lImg = lamBCtx.getImageData(0, 0, 256, 256);
    for (let i = 0; i < 5500; i++) {
      const x = (rand() * 256) | 0;
      const y = (rand() * 256) | 0;
      fillRectGray(lImg, x, y, 2, 2, 118 + ((rand() * 22) | 0));
    }
    lamBCtx.putImageData(lImg, 0, 0);
  }
  const laminateGrainBump = track(
    finalizeTexture(lamB, { srgb: false, repeatX: 3, repeatY: 3, maxAnisotropy }),
  );

  // 28. VHF Dispatch Radio Amber Backlit Frequency LCD (Ch. 04)
  const [radC, radCtx] = makeCanvas(256, 96);
  {
    const bg = radCtx.createLinearGradient(0, 0, 0, 96);
    bg.addColorStop(0, '#c88928');
    bg.addColorStop(1, '#9e681c');
    radCtx.fillStyle = bg;
    radCtx.fillRect(0, 0, 256, 96);

    radCtx.strokeStyle = 'rgba(35,22,8,0.55)';
    radCtx.lineWidth = 4;
    radCtx.strokeRect(4, 4, 248, 88);

    // Signal strength bar ticks along top
    for (let i = 0; i < 10; i++) {
      radCtx.fillStyle = i < 7 ? '#261808' : 'rgba(38,24,8,0.22)';
      radCtx.fillRect(14 + i * 14, 14, 10, 8);
    }
    radCtx.fillStyle = '#241506';
    radCtx.font = '700 13px "IBM Plex Mono", monospace';
    radCtx.fillText('VHF-HI', 180, 23);

    radCtx.font = '700 32px "IBM Plex Mono", monospace';
    radCtx.fillText('CH 04', 14, 62);
    radCtx.font = '600 15px "IBM Plex Mono", monospace';
    radCtx.fillText('154.600 MHz', 132, 58);

    radCtx.font = '600 11px "IBM Plex Mono", monospace';
    radCtx.fillText('MERIDIAN DISPATCH · SQL', 14, 82);
  }
  const radioFaceplate = track(finalizeTexture(radC, { srgb: true, maxAnisotropy }));

  // 29. Patrol Checkpoint Magnetic Keycard Scanner Brushed Aluminum Nameplate
  const [scnC, scnCtx] = makeCanvas(256, 128);
  {
    scnCtx.fillStyle = '#9aa0a4';
    scnCtx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 2) {
      scnCtx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      scnCtx.fillRect(0, y, 256, 1);
    }
    scnCtx.fillStyle = '#23292f';
    scnCtx.fillRect(10, 10, 236, 36);
    scnCtx.fillStyle = '#d9dee2';
    scnCtx.font = '700 19px "Barlow Condensed", sans-serif';
    scnCtx.fillText('MERIDIAN SEC-CHECK', 22, 34);

    scnCtx.fillStyle = '#1f252b';
    scnCtx.font = '700 14px "IBM Plex Mono", monospace';
    scnCtx.fillText('FLOOR 14 PATROL', 22, 74);
    scnCtx.font = '600 13px "IBM Plex Mono", monospace';
    scnCtx.fillStyle = '#333b42';
    scnCtx.fillText('SWIPE BADGE  >>>', 22, 104);

    scnCtx.strokeStyle = '#3a4248';
    scnCtx.lineWidth = 4;
    scnCtx.strokeRect(4, 4, 248, 120);
  }
  const scannerFaceplate = track(finalizeTexture(scnC, { srgb: true, maxAnisotropy }));

  // 30. Suite 1408 Crystalline Hoarfrost Bump (V0.5 Frost Variations Ready)
  const [frB, frBCtx] = makeCanvas(256, 256);
  {
    const rand = mulberry32(4105);
    frBCtx.fillStyle = '#707070';
    frBCtx.fillRect(0, 0, 256, 256);
    const fImg = frBCtx.getImageData(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const x = (rand() * 256) | 0;
      const y = (rand() * 256) | 0;
      fillRectGray(fImg, x, y, 2, 2, rand() > 0.45 ? 165 + ((rand() * 70) | 0) : 65 + ((rand() * 45) | 0));
    }
    frBCtx.putImageData(fImg, 0, 0);
  }
  const hoarfrostBump = track(
    finalizeTexture(frB, { srgb: false, repeatX: 2, repeatY: 2, maxAnisotropy }),
  );

  return {
    carpetColor,
    carpetBump,
    tileColor,
    tileBump,
    drywallColor,
    drywallBump,
    ceilingColor,
    ceilingBump,
    woodColor,
    woodBump,
    metalBrushed,
    meridianPlaque,
    crtTerminal,
    crtCameraFeed,
    exitSign,
    corkboard,
    hazardStripe,
    memoSheet,
    clockFace,
    concreteColor,
    concreteBump,
    restroomTileColor,
    restroomTileBump,
    nightSkyline,
    cubicleFabricColor,
    cubicleFabricBump,
    bankerBoxColor,
    whiteboardFace,
    directoryBoardFace,
    printerPanel,
    workstationScreen,
    lockerLouvers,
    paintedSteelWearBump,
    paintedSteelWearRoughness,
    agedPolymerBump,
    agedPolymerRoughness,
    laminateGrainBump,
    radioFaceplate,
    scannerFaceplate,
    hoarfrostBump,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
