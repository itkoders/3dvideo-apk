import { CharacterId, EmotionType, SceneConfig, StudioMode } from '../types/story';
import { drawSceneMotionGraphics } from '../three/overlayRenderer';

const CHAR_PALETTES: Record<CharacterId, { shirt: string; hair: string; iris: string; hat?: string }> = {
  nosir: { shirt: '#1E3A8A', hair: '#F1F5F9', iris: '#451A03', hat: 'doppi' },
  hanifa: { shirt: '#DB2777', hair: '#F1F5F9', iris: '#3B2314', hat: 'romol' },
  sardor: { shirt: '#F97316', hair: '#1E293B', iris: '#1D4ED8' },
  ravshan: { shirt: '#1D4ED8', hair: '#1E293B', iris: '#365314', hat: 'paper' },
  eshmat: { shirt: '#18181B', hair: '#111827', iris: '#1F2937', hat: 'cap' },
  alien: { shirt: '#94A3B8', hair: '#A3E635', iris: '#0EA5E9' },
  olima: { shirt: '#F8FAFC', hair: '#78350F', iris: '#0F766E' },
};

function drawExpressive2DCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  charId: CharacterId,
  emotion: EmotionType,
  speaking: boolean,
  t: number,
  outlined: boolean,
) {
  const pal = CHAR_PALETTES[charId] ?? CHAR_PALETTES.nosir;
  const isAlien = charId === 'alien';
  const skinColor = isAlien ? '#A3E635' : '#F4C29B';

  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * (speaking ? 6 : 2.2)) * 8 * scale);
  ctx.scale(scale, scale);

  const strokeIf = (lw = 5) => {
    if (outlined) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  };

  // Torso / Shoulders
  ctx.fillStyle = pal.shirt;
  ctx.beginPath();
  ctx.roundRect(-95, 95, 190, 175, [65, 65, 24, 24]);
  ctx.fill();
  strokeIf(6);

  // Neck
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.roundRect(-24, 58, 48, 52, 16);
  ctx.fill();
  strokeIf(4);

  // Head
  const headTilt = speaking ? Math.sin(t * 4.5) * 0.04 : Math.sin(t * 1.4) * 0.02;
  ctx.save();
  ctx.rotate(headTilt);

  // Ears
  ctx.fillStyle = skinColor;
  [-82, 82].forEach((ex) => {
    ctx.beginPath();
    ctx.ellipse(ex, 6, 16, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    strokeIf(4);
  });

  // Main Head Oval
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 78, 88, 0, 0, Math.PI * 2);
  ctx.fill();
  strokeIf(5);

  // Cheek warmth
  ctx.fillStyle = emotion === 'happy' || emotion === 'love' ? 'rgba(244,63,94,0.32)' : 'rgba(244,63,94,0.16)';
  [-42, 42].forEach((bx) => {
    ctx.beginPath();
    ctx.ellipse(bx, 22, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Eyes with moving pupils, catchlights & organic blink
  const blinkCycle = (t + cx * 0.01) % 3.3;
  const blinkAmt = blinkCycle > 3.12 ? Math.sin(((blinkCycle - 3.12) / 0.18) * Math.PI) : 0;
  const eyeOpenH = Math.max(1.5, 17 * (1 - blinkAmt));
  const gazeX = Math.sin(t * 1.7) * 5;
  const gazeY = Math.cos(t * 1.1) * 2.5;

  [-30, 30].forEach((ex) => {
    // Sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, -8, 17, eyeOpenH, 0, 0, Math.PI * 2);
    ctx.fill();
    if (outlined) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (eyeOpenH > 5) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, -8, 17, eyeOpenH, 0, 0, Math.PI * 2);
      ctx.clip();

      // Iris
      ctx.fillStyle = pal.iris;
      ctx.beginPath();
      ctx.arc(ex + gazeX, -8 + gazeY, 9.5, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#090D16';
      ctx.beginPath();
      ctx.arc(ex + gazeX, -8 + gazeY, 5, 0, Math.PI * 2);
      ctx.fill();

      // Glint
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + gazeX + 3, -11 + gazeY, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

  // Eyebrows
  const browY = emotion === 'surprised' ? -38 : emotion === 'angry' ? -27 : -31;
  const browAngle = emotion === 'angry' ? 0.25 : emotion === 'surprised' ? -0.14 : 0;
  ctx.strokeStyle = pal.hair === '#F1F5F9' ? '#CBD5E1' : '#0F172A';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  [-30, 30].forEach((ex, i) => {
    ctx.save();
    ctx.translate(ex, browY);
    ctx.rotate(i === 0 ? browAngle : -browAngle);
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.restore();
  });

  // Nose
  if (!isAlien) {
    ctx.strokeStyle = 'rgba(120,53,15,0.45)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 10, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // Expressive Lip-Sync Mouth
  const mouthOpen = speaking
    ? 6 + Math.abs(Math.sin(t * 16)) * 16
    : emotion === 'surprised'
      ? 17
      : emotion === 'happy' || emotion === 'love'
        ? 11
        : 3;

  ctx.fillStyle = '#7F1D1D';
  ctx.beginPath();
  ctx.ellipse(0, 40, emotion === 'surprised' ? 14 : 22, mouthOpen, 0, 0, Math.PI * 2);
  ctx.fill();
  if (mouthOpen > 7) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-13, 40 - mouthOpen * 0.72, 26, 4.5);
  }
  strokeIf(3);

  // Hair / Hat
  if (charId === 'nosir') {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-56, -104, 112, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-20, -86, 5, 0, Math.PI * 2);
    ctx.arc(20, -86, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (charId === 'olima') {
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.arc(0, -96, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -14, 79, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    [-30, 30].forEach((gx) => {
      ctx.beginPath();
      ctx.arc(gx, -8, 22, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(8, -8);
    ctx.stroke();
  } else if (!isAlien) {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -12, 79, Math.PI, Math.PI * 2);
    ctx.fill();
  } else {
    [-34, 34].forEach((ax) => {
      ctx.strokeStyle = '#A3E635';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax, -76);
      ctx.lineTo(ax * 1.25, -112);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(ax * 1.25, -116, 9, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.restore();
  ctx.restore();
}

export function renderMotionScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mode: StudioMode,
  scene: SceneConfig,
  elapsed: number,
): void {
  const leadChar = scene.characters[0] ?? {
    id: 'olima',
    slot: 'center',
    emotion: 'happy',
    action: 'point',
    speaking: true,
  };
  const secondChar = scene.characters[1];

  if (mode === 'flat_design' || mode === 'vector_animation') {
    const isVector = mode === 'vector_animation';
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, isVector ? '#0F172A' : '#1E3A8A');
    bg.addColorStop(0.65, isVector ? '#1E293B' : '#3B82F6');
    bg.addColorStop(1, isVector ? '#090D16' : '#1D4ED8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Geometric background shapes
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.22, 160 + Math.sin(elapsed) * 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251,191,36,0.16)';
    ctx.beginPath();
    ctx.roundRect(40, 220, width - 80, 580, 44);
    ctx.fill();

    // Characters with expressive blinking & talking face rigs
    if (secondChar) {
      drawExpressive2DCharacter(
        ctx,
        width * 0.3,
        540,
        1.02,
        leadChar.id,
        leadChar.emotion,
        Boolean(leadChar.speaking),
        elapsed,
        isVector,
      );
      drawExpressive2DCharacter(
        ctx,
        width * 0.72,
        545,
        0.96,
        secondChar.id,
        secondChar.emotion,
        Boolean(secondChar.speaking),
        elapsed + 0.6,
        isVector,
      );
    } else {
      drawExpressive2DCharacter(
        ctx,
        width * 0.5,
        530,
        1.32,
        leadChar.id,
        leadChar.emotion,
        Boolean(leadChar.speaking),
        elapsed,
        isVector,
      );
    }
  } else if (mode === 'whiteboard') {
    // Paper texture background
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(148,163,184,0.2)';
    ctx.lineWidth = 1;
    for (let y = 80; y < height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const reveal = Math.min(1, elapsed / Math.max(1.8, scene.durationSec * 0.65));

    // Sketch frame box
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeRect(56, 200, width - 112, 620);

    // Progressive hand-drawn illustration (globe + rocket + ideas bulb)
    ctx.save();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 6;
    ctx.setLineDash([1200]);
    ctx.lineDashOffset = 1200 * (1 - reveal);

    // Lightbulb / Idea sketch
    ctx.beginPath();
    ctx.arc(width / 2, 410, 95, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#2563EB';
    ctx.beginPath();
    ctx.moveTo(width / 2 - 42, 505);
    ctx.lineTo(width / 2 + 42, 505);
    ctx.moveTo(width / 2 - 34, 525);
    ctx.lineTo(width / 2 + 34, 525);
    ctx.stroke();

    // Rays
    ctx.strokeStyle = '#F59E0B';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(width / 2 + Math.cos(a) * 115, 410 + Math.sin(a) * 115);
      ctx.lineTo(width / 2 + Math.cos(a) * 145, 410 + Math.sin(a) * 145);
      ctx.stroke();
    }
    ctx.restore();

    // Marker Headline on board
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 36px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(scene.title.toUpperCase(), width / 2, 635);

    ctx.fillStyle = '#475569';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(scene.visualConcept ? scene.visualConcept.slice(0, 44) : "Vizual reja va g'oya", width / 2, 690);

    // Animated Marker Pen tip
    if (reveal < 0.99) {
      const penX = width / 2 + Math.cos(elapsed * 5) * 110;
      const penY = 410 + Math.sin(elapsed * 5) * 110;
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(penX, penY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(penX + 4, penY - 75, 16, 75);
    }
  } else if (mode === 'typography') {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#090D16');
    bg.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Kinetic Diagonal Grid Bars
    ctx.fillStyle = 'rgba(245,158,11,0.12)';
    const offset = (elapsed * 90) % 120;
    for (let i = -2; i < 14; i++) {
      ctx.fillRect(0, i * 120 + offset, width, 24);
    }

    const words = scene.subtitle.split(/\s+/).filter(Boolean);
    const activeWordIdx = Math.min(words.length - 1, Math.floor((elapsed / Math.max(2, scene.durationSec)) * words.length));

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    words.slice(0, 6).forEach((w, idx) => {
      const y = 310 + idx * 110;
      const isCurrent = idx === activeWordIdx;
      const scale = isCurrent ? 1.16 + Math.sin(elapsed * 12) * 0.04 : 0.94;
      ctx.save();
      ctx.translate(width / 2, y);
      ctx.scale(scale, scale);

      if (isCurrent) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.roundRect(-240, -42, 480, 84, 18);
        ctx.fill();
        ctx.fillStyle = '#090D16';
      } else {
        ctx.fillStyle = idx < activeWordIdx ? '#F8FAFC' : 'rgba(248,250,252,0.35)';
      }

      ctx.font = '800 48px "Outfit", sans-serif';
      ctx.fillText(w.toUpperCase(), 0, 2);
      ctx.restore();
    });
  } else if (mode === 'infographic') {
    ctx.fillStyle = '#0B1220';
    ctx.fillRect(0, 0, width, height);

    // Clean Grid
    ctx.strokeStyle = 'rgba(56,189,248,0.12)';
    ctx.lineWidth = 1;
    for (let x = 60; x < width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 180);
      ctx.lineTo(x, 940);
      ctx.stroke();
    }

    const grow = Math.min(1, elapsed / 1.4);
    const bars = [
      { label: '2022', val: 0.35, color: '#38BDF8' },
      { label: '2023', val: 0.52, color: '#0EA5E9' },
      { label: '2024', val: 0.71, color: '#6366F1' },
      { label: '2025', val: 0.86, color: '#A855F7' },
      { label: '2026', val: 1.0, color: '#F59E0B' },
    ];

    // Rising Bar Chart
    bars.forEach((b, idx) => {
      const bx = 95 + idx * 112;
      const maxH = 340;
      const bh = maxH * b.val * grow;
      const by = 780 - bh;

      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(bx, by, 72, bh, [14, 14, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, bx + 36, 815);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${Math.round(b.val * 100 * grow)}%`, bx + 36, by - 14);
    });

    // Donut Gauge at top center
    const gaugePct = 0.88 * grow;
    ctx.lineWidth = 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(width / 2, 310, 78, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#10B981';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(width / 2, 310, 78, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gaugePct);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "JetBrains Mono", monospace';
    ctx.fillText(`${Math.round(gaugePct * 100)}%`, width / 2, 322);
  } else if (mode === 'fractal') {
    ctx.fillStyle = '#070410';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width / 2, height * 0.45);
    const branches = 120;
    for (let i = 0; i < branches; i++) {
      const ang = i * 0.24 + elapsed * 0.55;
      const rad = 14 + i * 2.8;
      const size = 10 + Math.sin(elapsed * 2 + i * 0.15) * 6 + (i % 6) * 4;
      const hue = (i * 5 + elapsed * 45) % 360;

      ctx.save();
      ctx.rotate(ang);
      ctx.strokeStyle = `hsla(${hue}, 88%, 62%, 0.72)`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.rect(rad, -size / 2, size * 1.4, size);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (mode === 'particle') {
    ctx.fillStyle = '#050812';
    ctx.fillRect(0, 0, width, height);

    const count = 260;
    for (let i = 0; i < count; i++) {
      const angle = i * 0.31 + elapsed * (0.45 + (i % 5) * 0.08);
      const radius = 40 + (i * 1.35) + Math.sin(elapsed * 1.8 + i) * 18;
      const px = width / 2 + Math.cos(angle) * radius * 0.92;
      const py = height * 0.46 + Math.sin(angle * 1.15) * radius * 1.2;
      const r = 1.8 + (i % 4) * 1.2;
      const hue = 180 + ((i * 3 + elapsed * 30) % 120);

      ctx.fillStyle = `hsla(${hue}, 95%, 68%, 0.85)`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'liquid') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#041426');
    bg.addColorStop(1, '#082F49');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const layers = [
      { yBase: 520, amp: 46, freq: 0.012, speed: 2.3, color: 'rgba(14,165,233,0.45)' },
      { yBase: 610, amp: 58, freq: 0.009, speed: -1.8, color: 'rgba(34,211,238,0.52)' },
      { yBase: 710, amp: 42, freq: 0.015, speed: 3.1, color: 'rgba(56,189,248,0.68)' },
    ];

    layers.forEach((l) => {
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 18) {
        const y =
          l.yBase +
          Math.sin(x * l.freq + elapsed * l.speed) * l.amp +
          Math.cos(x * l.freq * 1.7 - elapsed * l.speed * 0.7) * (l.amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    });

    // Floating liquid droplets
    for (let i = 0; i < 14; i++) {
      const dx = (Math.sin(i * 4.2 + elapsed * 0.9) * 0.5 + 0.5) * width;
      const dy = 240 + ((i * 75 + elapsed * 55) % 620);
      const dr = 10 + (i % 4) * 8;
      ctx.fillStyle = 'rgba(186,230,253,0.45)';
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'smoke') {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#09090B');
    bg.addColorStop(1, '#18181B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Volumetric backlit swirling smoke plumes
    for (let i = 0; i < 28; i++) {
      const progress = ((elapsed * 0.22 + i / 28) % 1);
      const px =
        width / 2 +
        Math.sin(progress * 6 + i) * (40 + progress * 160) +
        Math.cos(elapsed + i) * 28;
      const py = 920 - progress * 760;
      const r = 42 + progress * 155;
      const alpha = Math.sin(progress * Math.PI) * 0.22;

      const grad = ctx.createRadialGradient(px, py, 8, px, py, r);
      const tint = i % 3 === 0 ? '245,158,11' : i % 3 === 1 ? '56,189,248' : '226,232,240';
      grad.addColorStop(0, `rgba(${tint},${alpha})`);
      grad.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Always draw high-contrast Uzbek motion graphics & subtitles on top
  drawSceneMotionGraphics(ctx, width, height, scene, elapsed);
}
