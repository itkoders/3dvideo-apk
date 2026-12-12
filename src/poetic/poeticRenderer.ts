import { PoeticSceneConfig } from '../types/story';

function drawDiamondDressPattern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#7C2D56';
  ctx.fillRect(x, y, w, h);

  const stepX = 28;
  const stepY = 32;
  for (let row = -1; row <= Math.ceil(h / stepY) + 1; row++) {
    for (let col = -1; col <= Math.ceil(w / stepX) + 1; col++) {
      const cx = x + col * stepX + (row % 2) * (stepX / 2);
      const cy = y + row * stepY;

      ctx.fillStyle = '#B45373';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx, cy + 12);
      ctx.lineTo(cx - 10, cy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawNightRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  doorOpenProgress: number,
  showSunrise: boolean,
) {
  // Base brick wall
  ctx.fillStyle = '#1E2336';
  ctx.fillRect(0, 0, w, h);

  const brickH = 44;
  const brickW = 92;
  for (let r = 0; r < 23; r++) {
    const y = r * brickH;
    const offset = (r % 2) * (brickW / 2);
    for (let c = -1; c < 10; c++) {
      const x = c * brickW + offset;
      const shade = ((r * 7 + c * 13) % 5) * 3;
      ctx.fillStyle = `rgb(${30 + shade}, ${35 + shade}, ${54 + shade})`;
      ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
    }
  }

  // Floor boards
  const floorY = h * 0.78;
  ctx.fillStyle = '#111420';
  ctx.fillRect(0, floorY, w, h - floorY);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const bx = i * 110 - 90;
    ctx.beginPath();
    ctx.moveTo(bx + 120, floorY);
    ctx.lineTo(bx - 60, h);
    ctx.stroke();
  }

  // Arched moonlit window on left
  const winX = 28;
  const winY = 230;
  const winW = 215;
  const winH = 330;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX, winY + 100);
  ctx.arc(winX + winW / 2, winY + 100, winW / 2, Math.PI, 0);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.closePath();
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  skyGrad.addColorStop(0, '#0F1B3D');
  skyGrad.addColorStop(1, '#263E7A');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(winX, winY, winW, winH);

  // Stars in window
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 12; i++) {
    const sx = winX + 20 + ((i * 37) % (winW - 40));
    const sy = winY + 30 + ((i * 53) % (winH - 80));
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing crescent moon
  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.arc(winX + 122, winY + 175, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#192B5B';
  ctx.beginPath();
  ctx.arc(winX + 108, winY + 166, 31, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Window frame & mullions
  ctx.strokeStyle = '#0F1322';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX, winY + 100);
  ctx.arc(winX + winW / 2, winY + 100, winW / 2, Math.PI, 0);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.closePath();
  ctx.stroke();

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.moveTo(winX, winY + 165);
  ctx.lineTo(winX + winW, winY + 165);
  ctx.moveTo(winX, winY + 255);
  ctx.lineTo(winX + winW, winY + 255);
  ctx.stroke();

  // Carved wooden door on right
  const doorX = 435;
  const doorY = 395;
  const doorW = 245;
  const doorH = floorY - doorY + 15;

  // Doorway interior (sunrise desert or dark hallway)
  ctx.save();
  ctx.beginPath();
  ctx.rect(doorX, doorY, doorW, doorH);
  ctx.clip();

  if (showSunrise) {
    const sunSky = ctx.createLinearGradient(doorX, doorY, doorX, doorY + doorH);
    sunSky.addColorStop(0, '#43386B');
    sunSky.addColorStop(0.55, '#EA8C55');
    sunSky.addColorStop(1, '#FDE047');
    ctx.fillStyle = sunSky;
    ctx.fillRect(doorX, doorY, doorW, doorH);

    // Desert hills
    ctx.fillStyle = '#6D3D4A';
    ctx.beginPath();
    ctx.moveTo(doorX, doorY + doorH);
    ctx.quadraticCurveTo(doorX + 65, doorY + 280, doorX + 140, doorY + 340);
    ctx.quadraticCurveTo(doorX + 200, doorY + 270, doorX + doorW, doorY + 350);
    ctx.lineTo(doorX + doorW, doorY + doorH);
    ctx.fill();

    // Glowing Sun Orb rising
    const sunY = doorY + 260 - Math.min(1, t * 0.25) * 45;
    const sunGlow = ctx.createRadialGradient(
      doorX + doorW / 2,
      sunY,
      10,
      doorX + doorW / 2,
      sunY,
      115,
    );
    sunGlow.addColorStop(0, '#FEF9C3');
    sunGlow.addColorStop(0.35, 'rgba(251, 191, 36, 0.9)');
    sunGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(doorX + doorW / 2, sunY, 115, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(doorX + doorW / 2, sunY, 48, 0, Math.PI * 2);
    ctx.fill();

    // Golden path
    ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
    ctx.beginPath();
    ctx.moveTo(doorX + doorW / 2 - 18, doorY + 330);
    ctx.lineTo(doorX + doorW / 2 + 18, doorY + 330);
    ctx.lineTo(doorX + doorW / 2 + 55, doorY + doorH);
    ctx.lineTo(doorX + doorW / 2 - 55, doorY + doorH);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#090B12';
    ctx.fillRect(doorX, doorY, doorW, doorH);
  }
  ctx.restore();

  // Swinging wooden door leaf
  const leafW = Math.max(18, doorW * (1 - doorOpenProgress * 0.92));
  ctx.fillStyle = '#4B2816';
  ctx.fillRect(doorX + (doorW - leafW), doorY, leafW, doorH);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 4;
  ctx.strokeRect(doorX + (doorW - leafW) + 8, doorY + 12, Math.max(4, leafW - 16), doorH - 24);

  // Volumetric moonlight beam shaft
  ctx.save();
  const beamGrad = ctx.createLinearGradient(winX + 40, winY + 80, 560, floorY + 100);
  beamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
  beamGrad.addColorStop(0.65, 'rgba(147, 197, 253, 0.12)');
  beamGrad.addColorStop(1, 'rgba(147, 197, 253, 0.0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(winX + 10, winY + 120);
  ctx.lineTo(winX + winW, winY + 95);
  ctx.lineTo(620, floorY + 60);
  ctx.lineTo(140, floorY + 150);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWarmRoom(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  // Warm terracotta wall
  const wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
  wallGrad.addColorStop(0, '#5A2B18');
  wallGrad.addColorStop(1, '#7C3E21');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, h);

  // 5 Arched Tokcha niches with colorful ceramic vases
  const vaseColors = ['#0EA5E9', '#3B82F6', '#EF4444', '#FACC15', '#1D4ED8'];
  for (let i = 0; i < 5; i++) {
    const nx = 44 + i * 132;
    const ny = 290;
    const nw = 104;
    const nh = 165;

    ctx.fillStyle = '#33150B';
    ctx.beginPath();
    ctx.moveTo(nx, ny + nh);
    ctx.lineTo(nx, ny + 52);
    ctx.arc(nx + nw / 2, ny + 52, nw / 2, Math.PI, 0);
    ctx.lineTo(nx + nw, ny + nh);
    ctx.closePath();
    ctx.fill();

    // Ceramic vase inside niche
    const vx = nx + nw / 2;
    const vy = ny + nh - 8;
    ctx.fillStyle = vaseColors[i];
    ctx.beginPath();
    ctx.ellipse(vx, vy - 36, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(vx - 8, vy - 82, 16, 22);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(vx - 11, vy - 86, 22, 6);
  }

  // Large Suzani concentric medallion backdrop
  const medX = w / 2;
  const medY = 665;
  const medSize = 370;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(medX - medSize / 2, medY - medSize / 2, medSize, medSize);
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 8;
  ctx.strokeRect(medX - medSize / 2 + 8, medY - medSize / 2 + 8, medSize - 16, medSize - 16);

  const rings = [
    { r: 158, color: '#DC2626' },
    { r: 122, color: '#F8FAFC' },
    { r: 92, color: '#1E3A8A' },
    { r: 58, color: '#F8FAFC' },
  ];
  rings.forEach((ring) => {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(medX, medY, ring.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Pearl dots around medallion
  ctx.fillStyle = '#FACC15';
  for (let i = 0; i < 16; i++) {
    const ang = (i * Math.PI * 2) / 16 + t * 0.1;
    ctx.beginPath();
    ctx.arc(medX + Math.cos(ang) * 140, medY + Math.sin(ang) * 140, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Red Uzbek Gilam carpet floor
  const floorY = h * 0.75;
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(0, floorY, w, h - floorY);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      const gx = col * 95 + (row % 2) * 45;
      const gy = floorY + 26 + row * 72;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(gx, gy - 16);
      ctx.lineTo(gx + 22, gy);
      ctx.lineTo(gx, gy + 16);
      ctx.lineTo(gx - 22, gy);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Cream round Dasturxon mat
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(w / 2, floorY + 85, 290, 58, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pomegranate & Piyola
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(290, floorY + 82, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(465, floorY + 78, 22, 0, Math.PI);
  ctx.fill();

  // Candle flame glow
  const flameH = 18 + Math.sin(t * 14) * 3;
  const glow = ctx.createRadialGradient(355, floorY + 45, 4, 355, floorY + 45, 75);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(355, floorY + 45, 75, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(355, floorY + 48, 7, flameH / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGroom(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);

  // Blue chopon robe
  ctx.fillStyle = '#3B6E8C';
  ctx.beginPath();
  ctx.moveTo(-45, 0);
  ctx.lineTo(-36, -240);
  ctx.lineTo(36, -240);
  ctx.lineTo(48, 0);
  ctx.closePath();
  ctx.fill();

  // Gold belbog' belt
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(-38, -145, 76, 22);

  // Arm
  ctx.fillStyle = '#2C536B';
  ctx.fillRect(-52, -230, 26, 120);
  ctx.fillStyle = '#E6B89C';
  ctx.beginPath();
  ctx.arc(-40, -104, 12, 0, Math.PI * 2);
  ctx.fill();

  // Head profile facing left
  ctx.fillStyle = '#E6B89C';
  ctx.beginPath();
  ctx.ellipse(0, -280, 28, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beard
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(-6, -264, 24, 0.2, Math.PI - 0.1);
  ctx.fill();

  // Do'ppi
  ctx.fillStyle = '#111827';
  ctx.fillRect(-26, -322, 52, 22);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(-18, -314, 10, 8);
  ctx.fillRect(6, -314, 10, 8);

  ctx.restore();
}

function drawMaiden(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  reachOut: boolean,
  showDove: boolean,
) {
  const breathe = Math.sin(t * 2.2) * 3;
  ctx.save();
  ctx.translate(x, y + breathe);

  // Kneeling ornate skirt
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-125, 0);
  ctx.quadraticCurveTo(-115, -180, -52, -290);
  ctx.lineTo(28, -290);
  ctx.quadraticCurveTo(95, -160, 125, 0);
  ctx.closePath();
  drawDiamondDressPattern(ctx, -130, -300, 260, 305);
  ctx.restore();

  // Long dark braided hair
  ctx.fillStyle = '#0F172A';
  for (let b = 0; b < 10; b++) {
    const bx = -72 - b * 3 + Math.sin(t * 1.8 + b) * 2.5;
    const by = -320 + b * 24;
    ctx.beginPath();
    ctx.arc(bx, by, 10 - b * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso jacket (crimson-velvet vest)
  ctx.fillStyle = '#6D1D45';
  ctx.beginPath();
  ctx.moveTo(-48, -245);
  ctx.lineTo(-40, -355);
  ctx.lineTo(26, -355);
  ctx.lineTo(38, -245);
  ctx.closePath();
  ctx.fill();

  // Articulated reaching sleeve + hand
  ctx.save();
  ctx.translate(-5, -335);
  const armAng = reachOut ? -0.25 + Math.sin(t * 2) * 0.04 : 0.42 + Math.sin(t * 2.4) * 0.05;
  ctx.rotate(armAng);
  ctx.beginPath();
  ctx.roundRect(0, -18, 138, 42, 16);
  drawDiamondDressPattern(ctx, 0, -20, 140, 44);
  ctx.fillStyle = '#E6B89C';
  ctx.beginPath();
  ctx.ellipse(152, 4, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head in right-facing side profile
  ctx.fillStyle = '#E6B89C';
  ctx.beginPath();
  ctx.ellipse(-6, -405, 32, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nose profile
  ctx.beginPath();
  ctx.moveTo(22, -412);
  ctx.lineTo(34, -398);
  ctx.lineTo(22, -392);
  ctx.closePath();
  ctx.fill();

  // Eye & brow
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(11, -412, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(2, -422);
  ctx.quadraticCurveTo(12, -427, 22, -420);
  ctx.stroke();

  // Dark hair bun + golden tiara
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(-20, -420, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(4, -440, 12, Math.PI, 0);
  ctx.fill();

  // Translucent gossamer veil trailing behind
  ctx.save();
  ctx.fillStyle = 'rgba(241, 245, 249, 0.24)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-25, -445);
  ctx.quadraticCurveTo(22, -440, 14, -415);
  ctx.lineTo(-140, -10);
  ctx.lineTo(-225, -25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // White Dove resting in hand
  if (showDove) {
    const dx = reachOut ? 132 : 108;
    const dy = reachOut ? -295 : -205;
    const flap = Math.sin(t * 8) * 10;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 20, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Wing
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.ellipse(-8, -8 + flap * 0.4, 24, 12, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(28, -14, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(38, -16);
    ctx.lineTo(48, -13);
    ctx.lineTo(38, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPoeticLyrics(
  ctx: CanvasRenderingContext2D,
  w: number,
  scene: PoeticSceneConfig,
) {
  const lines = [scene.lyricLine1, scene.lyricLine2].filter(Boolean) as string[];
  const highlightFill = scene.highlightColor === 'amber' ? '#FBBF24' : '#EF4444';

  ctx.save();
  ctx.font = 'italic 700 40px Georgia, "Times New Roman", serif';
  ctx.textBaseline = 'middle';

  lines.forEach((line, idx) => {
    const ly = 185 + idx * 54;
    const totalW = ctx.measureText(line).width;
    let curX = (w - totalW) / 2;

    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    if (scene.highlightWord && line.includes(scene.highlightWord)) {
      const parts = line.split(scene.highlightWord);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(parts[0], curX, ly);
      curX += ctx.measureText(parts[0]).width;

      ctx.fillStyle = highlightFill;
      ctx.fillText(scene.highlightWord, curX, ly);
      curX += ctx.measureText(scene.highlightWord).width;

      if (parts[1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(parts[1], curX, ly);
      }
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(line, w / 2, ly);
    }
  });
  ctx.restore();
}

export function renderPoeticFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: PoeticSceneConfig,
  elapsedSec: number,
) {
  ctx.clearRect(0, 0, w, h);

  if (scene.room === 'eclipse_void') {
    // Dramatic sunrise eye / eclipse closing into single floating feather
    const closeAmt = Math.min(1, elapsedSec / Math.max(1.5, scene.durationSec * 0.7));
    ctx.fillStyle = '#07080D';
    ctx.fillRect(0, 0, w, h);

    if (closeAmt < 0.85) {
      const r = 180 * (1 - closeAmt * 0.7);
      const sunGrad = ctx.createRadialGradient(w / 2, h * 0.48, 10, w / 2, h * 0.48, r * 1.4);
      sunGrad.addColorStop(0, '#EA580C');
      sunGrad.addColorStop(0.6, '#9A3412');
      sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.48, r * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Vertical eclipse pupil
      ctx.fillStyle = '#07080D';
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.48, 12 + closeAmt * 65, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Single luminous white feather at center
    ctx.save();
    ctx.translate(w / 2, h * 0.56 + Math.sin(elapsedSec * 2) * 8);
    ctx.rotate(-0.4 + Math.sin(elapsedSec * 1.5) * 0.08);
    ctx.fillStyle = '#F8FAFC';
    ctx.shadowColor = '#FFFFFF';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawPoeticLyrics(ctx, w, scene);
    return;
  }

  if (scene.room === 'warm_room') {
    drawWarmRoom(ctx, w, h, elapsedSec);

    if (scene.showShadowSilhouette) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 8, 12, 0.72)';
      ctx.beginPath();
      ctx.ellipse(w * 0.54, h * 0.58, 155, 290, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w * 0.54, h * 0.27, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (scene.showGroom) {
      drawGroom(ctx, 560, h * 0.79);
    }

    drawMaiden(
      ctx,
      195,
      h * 0.83,
      elapsedSec,
      true,
      scene.effects.includes('dove_feathers'),
    );
  } else {
    const isSunrise = scene.room === 'sunrise_door' || scene.effects.includes('door_open');
    const doorOpen = isSunrise ? Math.min(1, elapsedSec * 0.7) : 0;
    drawNightRoom(ctx, w, h, elapsedSec, doorOpen, isSunrise);

    drawMaiden(
      ctx,
      205,
      h * 0.86,
      elapsedSec,
      isSunrise,
      scene.effects.includes('dove_feathers'),
    );
  }

  // Falling teardrops
  if (scene.effects.includes('tears')) {
    for (let i = 0; i < 3; i++) {
      const cycle = (elapsedSec * 0.9 + i * 0.35) % 1;
      const tx = 216 + Math.sin(i * 2) * 3;
      const ty = h * 0.86 - 398 + cycle * 280;
      ctx.fillStyle = `rgba(186, 230, 253, ${1 - cycle * 0.75})`;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 14);
      ctx.quadraticCurveTo(tx + 9, ty, tx, ty + 8);
      ctx.quadraticCurveTo(tx - 9, ty, tx, ty - 14);
      ctx.fill();
    }
  }

  // Drifting white dove feathers & glowing dust motes
  if (scene.effects.includes('dove_feathers')) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    for (let i = 0; i < 6; i++) {
      const fx = 280 + Math.sin(elapsedSec * 1.1 + i * 1.3) * 75 + i * 25;
      const fy = 620 + ((elapsedSec * 45 + i * 65) % 340);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(elapsedSec * 0.8 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Atmospheric floating dust motes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 24; i++) {
    const mx = ((i * 97 + elapsedSec * 12) % w);
    const my = ((i * 131 + elapsedSec * 18) % h);
    ctx.beginPath();
    ctx.arc(mx, my, 1.8 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Swirling dark shadow ravens
  if (scene.effects.includes('shadow_ravens')) {
    ctx.fillStyle = '#09090B';
    for (let i = 0; i < 14; i++) {
      const prog = (elapsedSec * 0.45 + i * 0.08) % 1;
      const rx = 240 + prog * 460;
      const ry = 690 - prog * 360 + Math.sin(elapsedSec * 5 + i) * 28;
      const wing = Math.sin(elapsedSec * 14 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(rx - 14, ry + wing);
      ctx.quadraticCurveTo(rx, ry - 10, rx + 14, ry + wing);
      ctx.quadraticCurveTo(rx, ry - 2, rx - 14, ry + wing);
      ctx.fill();
    }
  }

  drawPoeticLyrics(ctx, w, scene);
}
