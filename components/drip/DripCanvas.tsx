import React, { useId, useMemo } from 'react';
import type { DripDescriptor } from '../../utils/drip/types';

interface DripCanvasProps {
  descriptor: DripDescriptor;
  className?: string;
  compact?: boolean;
  'data-testid'?: string;
}

function polygonPoints(vertices: number[][]) {
  return vertices.map(([x, y]) => `${x},${y}`).join(' ');
}

const DripCanvas: React.FC<DripCanvasProps> = ({
  descriptor,
  className = '',
  compact = false,
  'data-testid': testId = 'drip-canvas',
}) => {
  const uid = useId().replace(/:/g, '');
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const body = useMemo(() => {
    const { familyId, colors, geometry, motion } = descriptor;
    const { shards, drips, ringCount, latticeStep } = geometry;

    if (familyId === 'vertical_bleed' || familyId === 'drip_cascade') {
      return (
        <g>
          {drips.map((d, i) => (
            <rect
              key={i}
              x={d.x}
              y={0}
              width={d.w}
              height={d.h}
              rx={d.w}
              fill={colors.primary}
              opacity={0.35 + (i % 3) * 0.12}
            >
              {!reducedMotion && (
                <animate
                  attributeName="height"
                  values={`${d.h * 0.6};${d.h};${d.h * 0.75}`}
                  dur={`${motion.bleedSpeed * 2.4}s`}
                  begin={`${d.delay}s`}
                  repeatCount="indefinite"
                />
              )}
            </rect>
          ))}
        </g>
      );
    }

    if (familyId === 'signal_rings') {
      return (
        <g transform={`rotate(${motion.rotation} 50 50)`}>
          {Array.from({ length: ringCount }).map((_, i) => (
            <ellipse
              key={i}
              cx={50 + i * motion.asymmetry * 3}
              cy={50 - i * 2}
              rx={18 + i * 14}
              ry={12 + i * 16}
              fill="none"
              stroke={i % 2 ? colors.secondary : colors.primary}
              strokeWidth={1.2}
              opacity={0.55 - i * 0.08}
            />
          ))}
        </g>
      );
    }

    if (familyId === 'circuit_lattice' || familyId === 'hex_weave') {
      const lines = [];
      for (let x = 0; x <= 100; x += latticeStep) {
        lines.push(
          <line key={`v${x}`} x1={x} y1={0} x2={x} y2={100} stroke={colors.secondary} strokeWidth={0.4} opacity={0.35} />,
        );
      }
      for (let y = 0; y <= 100; y += latticeStep) {
        lines.push(
          <line key={`h${y}`} x1={0} y1={y} x2={100} y2={y} stroke={colors.primary} strokeWidth={0.4} opacity={0.3} />,
        );
      }
      return <g transform={`rotate(${motion.rotation * 0.2} 50 50)`}>{lines}</g>;
    }

    if (familyId === 'arc_burst') {
      return (
        <g transform={`rotate(${motion.rotation} 50 50)`}>
          {Array.from({ length: 10 }).map((_, i) => {
            const a0 = (i / 10) * Math.PI * 2;
            const a1 = a0 + 0.35;
            const r0 = 12;
            const r1 = 48 + (i % 3) * 6;
            const x0 = 50 + Math.cos(a0) * r0;
            const y0 = 50 + Math.sin(a0) * r0;
            const x1 = 50 + Math.cos(a1) * r1;
            const y1 = 50 + Math.sin(a1) * r1;
            return (
              <path
                key={i}
                d={`M ${x0} ${y0} L ${x1} ${y1}`}
                stroke={i % 2 ? colors.glow : colors.primary}
                strokeWidth={1.5}
                opacity={0.5}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      );
    }

    if (familyId === 'void_blobs') {
      return (
        <g>
          {shards.slice(0, 4).map((verts, i) => (
            <polygon
              key={i}
              points={polygonPoints(verts.map(([x, y]) => [x * 1.1, y * 1.05]))}
              fill={colors.secondary}
              opacity={0.22 + i * 0.08}
            />
          ))}
        </g>
      );
    }

    // memory_shards (default)
    return (
      <g transform={`rotate(${motion.rotation * 0.15} 50 50)`}>
        {shards.map((verts, i) => (
          <polygon
            key={i}
            points={polygonPoints(verts)}
            fill={i % 2 ? colors.primary : colors.secondary}
            opacity={0.28 + (i % 4) * 0.1}
            stroke={colors.glow}
            strokeWidth={0.35}
            strokeOpacity={0.45}
          />
        ))}
      </g>
    );
  }, [descriptor, reducedMotion]);

  return (
    <div
      data-testid={testId}
      data-drip-family={descriptor.familyId}
      data-drip-content={descriptor.contentId}
      className={`drip-canvas-root absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      <svg
        className="drip-canvas-svg w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        role="presentation"
      >
        <defs>
          <radialGradient id={`${uid}-bg`} cx="50%" cy="30%" r="75%">
            <stop offset="0%" stopColor={descriptor.colors.primary} stopOpacity={0.18} />
            <stop offset="100%" stopColor={descriptor.colors.background} />
          </radialGradient>
          <filter id={`${uid}-glow`}>
            <feGaussianBlur stdDeviation="1.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="100" height="100" fill={`url(#${uid}-bg)`} />
        <g filter={compact ? undefined : `url(#${uid}-glow)`}>{body}</g>
        {!compact && (
          <text
            x="4"
            y="96"
            fill={descriptor.colors.glow}
            fontSize="3.2"
            fontFamily="'Share Tech Mono', monospace"
            opacity={0.55}
          >
            DRIP·{descriptor.seedLabel}
          </text>
        )}
      </svg>
      <div className="drip-canvas-vignette pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/35" />
    </div>
  );
};

export default DripCanvas;