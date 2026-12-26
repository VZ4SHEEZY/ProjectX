import type { OrganicVisualId } from '../../../utils/drip/organicSceneTypes';

type Blob = {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  wobble: number;
};

type Fragment = {
  cx: number;
  cy: number;
  scale: number;
  rotation: number;
  opacity: number;
  u: number;
  v: number;
  uw: number;
  vh: number;
};

export interface OrganicScene {
  visualId: OrganicVisualId;
  blobs: Blob[];
  mediaFragments: Fragment[];
  palette: {
    primary: string;
    secondary: string;
    glow: string;
    background: string;
  };
  motion: {
    breath: number;
    spike: number;
    flow: number;
  };
}

function metaballColor(
  visualId: OrganicVisualId,
  palette: OrganicScene['palette'],
  t: number,
  i: number,
): string {
  if (visualId === 'liquid_mercury') {
    const g = 40 + Math.sin(t * 2 + i) * 18;
    return `hsl(210, 8%, ${g}%)`;
  }
  if (visualId === 'liquid_lava') {
    return i % 2 ? palette.secondary : palette.primary;
  }
  if (visualId === 'liquid_glass') {
    return i % 2 ? palette.glow : palette.primary;
  }
  if (visualId === 'ferrofluid') return palette.background;
  return i % 2 ? palette.primary : palette.secondary;
}

function drawMetaballs(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: OrganicScene,
  time: number,
) {
  const { blobs, visualId, palette, motion } = scene;
  ctx.globalCompositeOperation = 'lighter';
  blobs.forEach((b, i) => {
    const pulse = visualId === 'bio_organic'
      ? 1 + Math.sin(time * motion.breath + b.phase) * 0.12 * b.wobble
      : 1;
    const ox = Math.sin(time * b.speed + b.phase) * 0.04 * motion.flow;
    const oy = Math.cos(time * b.speed * 0.9 + b.phase) * 0.04 * motion.flow;
    const cx = (b.x + ox) * w;
    const cy = (b.y + oy) * h;
    const baseR = b.r * Math.min(w, h) * pulse;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * (visualId === 'ferrofluid' ? 1.35 : 1.1));
    const core = metaballColor(visualId, palette, time, i);
    grad.addColorStop(0, core);
    grad.addColorStop(0.45, core.replace(/[\d.]+\)$/, '0.55)'));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (visualId === 'ferrofluid') {
      const spikes = 10 + Math.floor(motion.spike * 8);
      for (let s = 0; s < spikes; s += 1) {
        const a = (s / spikes) * Math.PI * 2 + time * 1.6;
        const spike = baseR * (0.55 + 0.45 * Math.sin(a * 3 + b.phase));
        const px = cx + Math.cos(a) * spike;
        const py = cy + Math.sin(a) * spike;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    }
    ctx.fill();
  });
  ctx.globalCompositeOperation = 'source-over';
}

function drawMediaFragments(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: OrganicScene,
  media: CanvasImageSource | null,
  time: number,
) {
  if (!media || scene.mediaFragments.length === 0) return;
  scene.mediaFragments.forEach((frag, i) => {
    const fw = frag.scale * w;
    const fh = frag.scale * h;
    const cx = frag.cx * w;
    const cy = frag.cy * h;
    const rot = ((frag.rotation + time * 6) * Math.PI) / 180;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha = frag.opacity;
    ctx.beginPath();
    ctx.moveTo(-fw * 0.5, -fh * 0.35);
    ctx.lineTo(fw * 0.45, -fh * 0.5);
    ctx.lineTo(fw * 0.55, fh * 0.4);
    ctx.lineTo(-fw * 0.35, fh * 0.5);
    ctx.closePath();
    ctx.clip();
    try {
      const img = media as HTMLImageElement;
      const mw = img.naturalWidth || img.width || 1;
      const mh = img.naturalHeight || img.height || 1;
      ctx.drawImage(
        media,
        frag.u * mw,
        frag.v * mh,
        frag.uw * mw,
        frag.vh * mh,
        -fw * 0.5,
        -fh * 0.5,
        fw,
        fh,
      );
    } catch {
      // CORS or decode failure — skip fragment
    }
    ctx.strokeStyle = scene.palette.glow;
    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.65;
    ctx.stroke();
    ctx.restore();
    if (i === 0 && scene.visualId === 'fractured_memories') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = scene.palette.glow;
      ctx.globalAlpha = 0.35;
      ctx.strokeRect(-fw * 0.5, -fh * 0.5, fw, fh);
      ctx.restore();
    }
  });
  ctx.globalAlpha = 1;
}

export function drawOrganicFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: OrganicScene,
  time: number,
  media: CanvasImageSource | null,
) {
  const { palette, visualId } = scene;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, palette.background);
  bg.addColorStop(1, '#000000');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (visualId === 'liquid_glass') {
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = palette.glow;
    ctx.fillRect(0, 0, width, height);
    const caustic = ctx.createLinearGradient(0, 0, width, height);
    caustic.addColorStop(0, 'rgba(255,255,255,0)');
    caustic.addColorStop(0.35 + Math.sin(time * 0.7) * 0.08, 'rgba(255,255,255,0.12)');
    caustic.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = caustic;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
  }

  if (visualId === 'fractured_memories' || visualId === 'liquid_glass') {
    drawMediaFragments(ctx, width, height, scene, media, time);
  }

  drawMetaballs(ctx, width, height, scene, time);

  if (visualId === 'liquid_mercury') {
    const sweep = (time * 0.35) % 1;
    const band = ctx.createLinearGradient(width * sweep, 0, width * (sweep + 0.65), height);
    band.addColorStop(0, 'rgba(255,255,255,0.14)');
    band.addColorStop(0.4, 'rgba(220,235,255,0.22)');
    band.addColorStop(1, 'rgba(140,160,180,0.06)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, width, height);
  }

  const vignette = ctx.createRadialGradient(width * 0.5, height * 0.35, height * 0.1, width * 0.5, height * 0.5, height * 0.85);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}