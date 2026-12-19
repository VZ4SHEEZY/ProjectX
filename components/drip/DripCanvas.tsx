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

    if (familyId === 'vertical_bleed') {
      return (
        <g>
          {drips.map((d, i) => (
            <path
              key={i}
              d={`M ${d.x} 0 Q ${d.x + d.w} ${d.h * 0.35} ${d.x} ${d.h} L ${d.x + d.w * 0.6} ${d.h} Q ${d.x + d.w * 1.4} ${d.h * 0.5} ${d.x + d.w * 0.5} 0 Z`}
              fill={i % 2 ? colors.secondary : colors.primary}
              opacity={0.32 + (i % 3) * 0.1}
            >
              {!reducedMotion && (
                <animate attributeName="opacity" values="0.25;0.55;0.3" dur={`${motion.bleedSpeed * 2}s`} begin={`${d.delay}s`} repeatCount="indefinite" />
              )}
            </path>
          ))}
        </g>
      );
    }

    if (familyId === 'drip_cascade') {
      return (
        <g>
          {drips.map((d, i) => (
            <g key={i}>
              <ellipse cx={d.x} cy={8 + i * 3} rx={d.w * 1.2} ry={d.w * 0.8} fill={colors.glow} opacity={0.35} />
              <path
                d={`M ${d.x - d.w} 12 C ${d.x} ${d.h * 0.5} ${d.x + d.w * 2} ${d.h * 0.8} ${d.x} ${d.h + 8}`}
                fill="none"
                stroke={colors.primary}
                strokeWidth={1.4}
                opacity={0.55}
              />
            </g>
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

    if (familyId === 'circuit_lattice') {
      const nodes = [];
      for (let x = latticeStep; x < 100; x += latticeStep) {
        for (let y = latticeStep; y < 100; y += latticeStep) {
          nodes.push(
            <g key={`${x}-${y}`}>
              <line x1={x - latticeStep} y1={y} x2={x} y2={y} stroke={colors.primary} strokeWidth={0.35} opacity={0.4} />
              <line x1={x} y1={y - latticeStep} x2={x} y2={y} stroke={colors.secondary} strokeWidth={0.35} opacity={0.35} />
              <circle cx={x} cy={y} r={0.9} fill={colors.glow} opacity={0.65} />
            </g>,
          );
        }
      }
      return <g transform={`rotate(${motion.rotation * 0.12} 50 50)`}>{nodes}</g>;
    }

    if (familyId === 'hex_weave') {
      const hex = [];
      const r = latticeStep * 0.55;
      for (let row = 0; row < 6; row += 1) {
        for (let col = 0; col < 6; col += 1) {
          const cx = 12 + col * (r * 1.75) + (row % 2 ? r * 0.85 : 0);
          const cy = 10 + row * (r * 1.5);
          const pts = Array.from({ length: 6 }).map((_, i) => {
            const a = (Math.PI / 3) * i - Math.PI / 6;
            return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
          });
          hex.push(
            <polygon
              key={`${row}-${col}`}
              points={polygonPoints(pts)}
              fill="none"
              stroke={col % 2 ? colors.secondary : colors.primary}
              strokeWidth={0.45}
              opacity={0.42}
            />,
          );
        }
      }
      return <g transform={`rotate(${motion.rotation * 0.08} 50 50)`}>{hex}</g>;
    }

    if (familyId === 'arc_burst') {
      return (
        <g transform={`rotate(${motion.rotation} 50 50)`}>
          {Array.from({ length: 12 }).map((_, i) => {
            const a0 = (i / 12) * Math.PI * 2;
            const a1 = a0 + 0.55 + motion.asymmetry * 0.15;
            const r0 = 8 + (i % 4) * 2;
            const r1 = 44 + (i % 5) * 5;
            const x0 = 50 + Math.cos(a0) * r0;
            const y0 = 50 + Math.sin(a0) * r0;
            const x1 = 50 + Math.cos(a1) * r1;
            const y1 = 50 + Math.sin(a1) * r1;
            const cx = 50 + Math.cos((a0 + a1) / 2) * (r1 * 0.55);
            const cy = 50 + Math.sin((a0 + a1) / 2) * (r1 * 0.55);
            return (
              <path
                key={i}
                d={`M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`}
                fill="none"
                stroke={i % 3 === 0 ? colors.glow : i % 2 ? colors.primary : colors.secondary}
                strokeWidth={1.2 + (i % 3) * 0.35}
                opacity={0.42 + (i % 4) * 0.06}
                strokeLinecap="round"
              >
                {!reducedMotion && (
                  <animate attributeName="opacity" values="0.3;0.65;0.35" dur={`${1.8 + i * 0.12}s`} repeatCount="indefinite" />
                )}
              </path>
            );
          })}
          <circle cx={50} cy={50} r={4} fill={colors.glow} opacity={0.85} />
        </g>
      );
    }

    if (familyId === 'void_blobs') {
      return (
        <g filter="url(#void-blur)">
          {shards.slice(0, 6).map((verts, i) => {
            const cx = verts.reduce((s, [x]) => s + x, 0) / verts.length;
            const cy = verts.reduce((s, [, y]) => s + y, 0) / verts.length;
            return (
              <g key={i}>
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={6 + (i % 3) * 4}
                  ry={8 + (i % 4) * 3}
                  fill={i % 2 ? colors.secondary : colors.primary}
                  opacity={0.22 + i * 0.05}
                  transform={`rotate(${motion.rotation * (0.1 + i * 0.04)} ${cx} ${cy})`}
                />
                <polygon
                  points={polygonPoints(verts.map(([x, y]) => [x * 1.04, y * 1.02]))}
                  fill={colors.glow}
                  opacity={0.12}
                />
              </g>
            );
          })}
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
          <filter id="void-blur">
            <feGaussianBlur stdDeviation="0.8" />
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