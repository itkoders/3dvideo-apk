import { CHARACTER_CATALOG } from '../data/presets';
import { CharacterId, SceneConfig } from '../types/story';
import { drawSceneMotionGraphics } from '../three/overlayRenderer';

const PIXEL_W = 180;
const PIXEL_H = 320;

let offscreenCanvas: HTMLCanvasElement | null = null;
let offscreenCtx: CanvasRenderingContext2D | null = null;

function getOffscreen(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = PIXEL_W;
    offscreenCanvas.height = PIXEL_H;
    offscreenCtx = offscreenCanvas.getContext('2d')!;
  }
  return [offscreenCanvas, offscreenCtx!];
}

function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPixelCharacter(
  ctx: CanvasRenderingContext2D,
  id: CharacterId,
  cx: number,
  baseY: number,
  t: number,
  speaking: boolean,
  celebrating: boolean,
) {
  const bounce = celebrating
    ? Math.round(Math.abs(Math.sin(t * 8)) * 5)
    : speaking
      ? Math.round(Math.abs(Math.sin(t * 10)) * 2)
      : 0;
  const y = baseY - bounce;

  const outfitMap: Record<CharacterId, string> = {
    nosir: '#1D4ED8',
    hanifa: '#DB2777',
    sardor: '#F97316',
    ravshan: '#2563EB',
    eshmat: '#1F2937',
    alien: '#94A3B8',
    olima: '#F8FAFC',
  };
  const skin = id === 'alien' ? '#84CC16' : '#F3C19D';
  const outfit = outfitMap[id];

  // Boots / Legs
  pxRect(ctx, cx - 6, y - 12, 4, 12, '#0F172A');
  pxRect(ctx, cx + 2, y - 12, 4, 12, '#0F172A');

  // Torso
  pxRect(ctx, cx - 8, y - 28, 16, 16, outfit);
  if (id === 'nosir') {
    pxRect(ctx, cx - 2, y - 28, 4, 16, '#FACC15');
    pxRect(ctx, cx - 8, y - 16, 16, 3, '#DC2626');
  } else if (id === 'hanifa') {
    pxRect(ctx, cx - 9, y - 20, 18, 8, '#FDE047');
  }

  // Arms
  const armWave = celebrating ? -6 : Math.round(Math.sin(t * 5) * 1.5);
  pxRect(ctx, cx - 12, y - 27 + armWave, 4, 12, outfit);
  pxRect(ctx, cx + 8, y - 27 - armWave, 4, 12, outfit);

  // Head
  pxRect(ctx, cx - 7, y - 43, 14, 15, skin);

  // Hats & Hair
  if (id === 'nosir') {
    pxRect(ctx, cx - 7, y - 46, 14, 4, '#111827');
    pxRect(ctx, cx - 4, y - 45, 2, 2, '#FFFFFF');
    pxRect(ctx, cx + 2, y - 45, 2, 2, '#FFFFFF');
    pxRect(ctx, cx - 6, y - 33, 12, 5, '#F8FAFC');
  } else if (id === 'hanifa') {
    pxRect(ctx, cx - 8, y - 46, 16, 6, '#0F766E');
    pxRect(ctx, cx - 8, y - 40, 2, 10, '#0F766E');
    pxRect(ctx, cx + 6, y - 40, 2, 10, '#0F766E');
  } else if (id === 'alien') {
    pxRect(ctx, cx - 5, y - 49, 2, 6, '#84CC16');
    pxRect(ctx, cx + 3, y - 49, 2, 6, '#84CC16');
    pxRect(ctx, cx - 5, y - 51, 2, 2, '#FACC15');
    pxRect(ctx, cx + 3, y - 51, 2, 2, '#FACC15');
  } else {
    pxRect(ctx, cx - 7, y - 45, 14, 4, '#1E293B');
  }

  // Pixel Eyes
  pxRect(ctx, cx - 4, y - 38, 2, 2, '#09090B');
  pxRect(ctx, cx + 2, y - 38, 2, 2, '#09090B');

  // Animated Pixel Mouth
  const mouthOpen = speaking && Math.sin(t * 16) > 0;
  pxRect(ctx, cx - 2, y - 33, 4, mouthOpen ? 3 : 1, '#7F1D1D');
}

export function renderPixelScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: SceneConfig,
  elapsedSec: number,
) {
  const [off, pctx] = getOffscreen();

  // 1. Stepped Retro Sky
  const skyBands =
    scene.environment === 'space'
      ? ['#050814', '#0B1026', '#111836', '#17224B']
      : scene.environment === 'teahouse'
        ? ['#1E1B4B', '#4C1D95', '#9D174D', '#D97706']
        : ['#1A0B2E', '#451A2B', '#7C2D12', '#C2410C'];

  skyBands.forEach((col, i) => {
    pxRect(pctx, 0, i * 52, PIXEL_W, 54, col);
  });

  // Pixel Stars
  for (let i = 0; i < 28; i++) {
    const sx = (i * 43 + 11) % PIXEL_W;
    const sy = (i * 29 + 7) % 130;
    const blink = (Math.floor(elapsedSec * 3) + i) % 4 === 0 ? 2 : 1;
    pxRect(pctx, sx, sy, blink, blink, '#FEF08A');
  }

  // Pixel Moon / Sun
  pxRect(pctx, 132, 32, 16, 16, '#FDE047');
  pxRect(pctx, 134, 30, 12, 20, '#FDE047');

  // Distant Pixel Mountains / Craters
  for (let x = 0; x < PIXEL_W; x += 6) {
    const mh = 22 + Math.round(Math.sin(x * 0.08) * 12 + Math.cos(x * 0.04) * 8);
    pxRect(pctx, x, 204 - mh, 6, mh, '#581C1C');
  }

  // Ground Plane
  pxRect(pctx, 0, 204, PIXEL_W, PIXEL_H - 204, '#9A3412');
  for (let i = 0; i < 18; i++) {
    pxRect(pctx, (i * 29) % PIXEL_W, 210 + (i % 5) * 14, 8, 3, '#7C2D12');
  }

  // Pixel Props
  if (scene.props.includes('darvoza')) {
    pxRect(pctx, 48, 124, 16, 82, '#0284C7');
    pxRect(pctx, 116, 124, 16, 82, '#0284C7');
    pxRect(pctx, 48, 116, 84, 12, '#0EA5E9');
    pxRect(pctx, 64, 128, 52, 78, '#78350F');
    pxRect(pctx, 52, 108, 8, 8, '#38BDF8');
    pxRect(pctx, 120, 108, 8, 8, '#38BDF8');
  }

  if (scene.props.includes('rocket')) {
    pxRect(pctx, 78, 92, 24, 90, '#F8FAFC');
    pxRect(pctx, 84, 78, 12, 14, '#EF4444');
    pxRect(pctx, 78, 134, 24, 10, '#1D4ED8');
    pxRect(pctx, 70, 164, 8, 18, '#DC2626');
    pxRect(pctx, 102, 164, 8, 18, '#DC2626');
  }

  if (scene.props.includes('ufo') || scene.props.includes('taxi_ufo')) {
    const uy = 72 + Math.round(Math.sin(elapsedSec * 3) * 4);
    pxRect(pctx, 62, uy, 56, 10, '#94A3B8');
    pxRect(pctx, 76, uy - 10, 28, 10, '#38BDF8');
    pxRect(pctx, 68, uy + 4, 6, 3, '#FACC15');
    pxRect(pctx, 106, uy + 4, 6, 3, '#FACC15');
  }

  if (scene.props.includes('qozon') || scene.props.includes('lagan_osh')) {
    pxRect(pctx, 76, 206, 28, 10, '#18181B');
    pxRect(pctx, 80, 203, 20, 4, '#FACC15');
    const flame = Math.floor(elapsedSec * 8) % 2 === 0 ? '#F97316' : '#EF4444';
    pxRect(pctx, 82, 216, 16, 4, flame);
  }

  // Pixel Characters
  const slotX: Record<string, number> = {
    left: 44,
    back_left: 66,
    center: 90,
    back_right: 114,
    right: 136,
  };

  scene.characters.forEach((sc) => {
    const cx = slotX[sc.slot] ?? 90;
    const cy = sc.slot.startsWith('back') ? 198 : 226;
    drawPixelCharacter(
      pctx,
      sc.id,
      cx,
      cy,
      elapsedSec,
      Boolean(sc.speaking),
      sc.action === 'celebrate',
    );
  });

  // Upscale crisp pixel art to 720x1280
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(off, 0, 0, w, h);
  ctx.restore();

  // Crisp Motion Graphics & Subtitle Layer
  drawSceneMotionGraphics(ctx, w, h, scene, elapsedSec);

  // Subtle top-left speaker badge accent
  const accent =
    scene.speakerId === 'narrator'
      ? '#F59E0B'
      : CHARACTER_CATALOG[scene.speakerId]?.accentColor ?? '#F59E0B';
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 6);
}
