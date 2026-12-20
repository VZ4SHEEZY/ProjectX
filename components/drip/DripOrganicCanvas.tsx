import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { DripDescriptor } from '../../utils/drip/types';
import { deriveOrganicScene } from '../../utils/drip/deriveOrganicScene.js';
import { getDripRenderCapabilities } from '../../utils/drip/dripRenderTier';
import { drawOrganicFrame } from './organic/drawOrganicFrame';
import type { OrganicScene } from '../../utils/drip/organicSceneTypes';
import { useDripMediaSample } from '../../hooks/useDripMediaSample';
import { useDripAnimationGate } from '../../hooks/useDripAnimationGate';

interface Props {
  descriptor: DripDescriptor;
  mediaUrl?: string | null;
  className?: string;
  compact?: boolean;
  animate?: boolean;
  showPerf?: boolean;
  'data-testid'?: string;
}

function sceneFromDescriptor(descriptor: DripDescriptor): OrganicScene {
  return deriveOrganicScene(descriptor) as OrganicScene;
}

const DripOrganicCanvas: React.FC<Props> = ({
  descriptor,
  mediaUrl,
  className = '',
  compact = false,
  animate = true,
  showPerf = false,
  'data-testid': testId = 'drip-organic-canvas',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const fpsRef = useRef({ frames: 0, last: performance.now() });
  const [fpsLabel, setFpsLabel] = useState(0);
  const scene = useMemo(() => sceneFromDescriptor(descriptor), [descriptor]);
  const caps = useMemo(() => getDripRenderCapabilities(), []);
  const { image } = useDripMediaSample(mediaUrl);
  const gate = useDripAnimationGate({ contentId: descriptor.contentId, enabled: animate });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const parent = canvas.parentElement;
    if (!parent) return undefined;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(caps.maxDpr, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const paintStatic = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      drawOrganicFrame(ctx, canvas.width, canvas.height, scene, 0, image);
    };

    if (!gate.shouldAnimate) {
      paintStatic();
      return () => ro.disconnect();
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return () => ro.disconnect();

  let start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      drawOrganicFrame(ctx, canvas.width, canvas.height, scene, t, image);
      if (showPerf) {
        fpsRef.current.frames += 1;
        if (now - fpsRef.current.last > 500) {
          const fps = Math.round((fpsRef.current.frames * 1000) / (now - fpsRef.current.last));
          fpsRef.current.frames = 0;
          fpsRef.current.last = now;
          setFpsLabel(fps);
        }
      }
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);

    return () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      ro.disconnect();
    };
  }, [scene, image, gate.shouldAnimate, caps.maxDpr, showPerf]);

  return (
    <div
      ref={gate.ref}
      data-testid={testId}
      data-drip-family={descriptor.familyId}
      data-drip-organic={scene.visualId}
      data-drip-tier={caps.tier}
      data-drip-content={descriptor.contentId}
      className={`drip-organic-root absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      <canvas ref={canvasRef} className="drip-organic-canvas block w-full h-full" role="presentation" />
      {!compact && (
        <div className="pointer-events-none absolute left-1 bottom-1 text-[9px] font-mono text-[#39FF14]/70 tracking-wider">
          {scene.visualId.replace(/_/g, '·')}
          {showPerf && fpsLabel > 0 ? ` · ${fpsLabel}fps` : ''}
        </div>
      )}
      <div className="drip-canvas-vignette pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/35" />
    </div>
  );
};

export default DripOrganicCanvas;