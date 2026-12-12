import { CHARACTER_CATALOG } from '../data/presets';
import { SceneConfig } from '../types/story';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawSceneMotionGraphics(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: SceneConfig,
  sceneElapsed: number,
) {
  // Subtle bottom gradient scrim for crisp caption legibility
  const scrim = ctx.createLinearGradient(0, height * 0.65, 0, height);
  scrim.addColorStop(0, 'rgba(0,0,0,0)');
  scrim.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, height * 0.65, width, height * 0.35);

  // 1. Top Badge
  if (scene.topBadge) {
    ctx.font = '700 24px "Outfit", sans-serif';
    const textW = ctx.measureText(scene.topBadge).width;
    const boxW = Math.min(width - 64, textW + 52);
    const boxX = (width - boxW) / 2;
    const boxY = 86;

    ctx.fillStyle =
      scene.topBadgeStyle === 'live'
        ? 'rgba(220, 38, 38, 0.94)'
        : scene.topBadgeStyle === 'alert'
          ? 'rgba(245, 158, 11, 0.96)'
          : 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, boxX, boxY, boxW, 52, 26);
    ctx.fill();

    ctx.strokeStyle =
      scene.topBadgeStyle === 'alert' ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = scene.topBadgeStyle === 'alert' ? '#0F172A' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.topBadge, width / 2, boxY + 26);
  }

  // 2. Metrics Card (if any)
  if (scene.metricsCard) {
    const cardW = width - 96;
    const cardH = 190;
    const cardX = 48;
    const cardY = 165;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(scene.metricsCard.title, cardX + 28, cardY + 22);

    const cols = scene.metricsCard.items.slice(0, 2);
    cols.forEach((item, idx) => {
      const colX = cardX + 28 + idx * ((cardW - 56) / 2);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(item.label, colX, cardY + 64);

      ctx.fillStyle = idx === 1 ? '#F59E0B' : '#FFFFFF';
      ctx.font = '800 36px "Outfit", sans-serif';
      ctx.fillText(item.value, colX, cardY + 96);
    });
  }

  // 3. Pop-up Slanted Stamp
  if (scene.stampText) {
    const popScale = Math.min(1, sceneElapsed * 5.5);
    ctx.save();
    ctx.translate(width * 0.72, 260);
    ctx.rotate(-0.14);
    ctx.scale(popScale, popScale);

    ctx.font = '800 34px "Outfit", sans-serif';
    const sw = ctx.measureText(scene.stampText).width + 44;
    ctx.fillStyle = '#DC2626';
    drawRoundedRect(ctx, -sw / 2, -32, sw, 64, 14);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.stampText, 0, 0);
    ctx.restore();
  }

  // 4. Bottom Speaker Card & Subtitle
  const subX = 48;
  const subY = height - 250;
  const accent =
    scene.speakerId === 'narrator'
      ? '#F59E0B'
      : CHARACTER_CATALOG[scene.speakerId]?.accentColor ?? '#F59E0B';

  // Speaker badge circle
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(subX + 38, subY + 40, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 24px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const initial = scene.speakerLabel.slice(0, 2).toUpperCase();
  ctx.fillText(initial, subX + 38, subY + 41);

  // Speaker name label
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(scene.speakerLabel, subX + 92, subY + 6);

  // Subtitle lines with highlight
  ctx.font = '800 34px "Outfit", sans-serif';
  const lines = wrapLines(ctx, scene.subtitle, width - (subX + 92) - 42);
  lines.slice(0, 3).forEach((line, idx) => {
    const ly = subY + 40 + idx * 44;
    // Draw subtle shadow
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(line, subX + 94, ly + 3);

    if (scene.highlightWord && line.includes(scene.highlightWord)) {
      const parts = line.split(scene.highlightWord);
      let curX = subX + 92;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(parts[0], curX, ly);
      curX += ctx.measureText(parts[0]).width;

      ctx.fillStyle = '#FACC15';
      ctx.fillText(scene.highlightWord, curX, ly);
      curX += ctx.measureText(scene.highlightWord).width;

      if (parts[1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(parts[1], curX, ly);
      }
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(line, subX + 92, ly);
    }
  });
}
