import React, { useEffect, useMemo, useState } from 'react';
import { DRIPS_MEMORIES_ENABLED } from '../../config';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import DripCanvas from './DripCanvas';

interface DripMediaShellProps {
  contentId: string;
  mediaFingerprint?: string;
  factionKey?: string | null;
  isActive: boolean;
  isTransitioning?: boolean;
  revealAllowed?: boolean;
  children: React.ReactNode;
  className?: string;
  onRevealChange?: (revealed: boolean) => void;
}

/**
 * Separates Drip presentation from underlying media.
 * Identity is content-stable (seed); viewer history does not change the Drip shape.
 */
const DripMediaShell: React.FC<DripMediaShellProps> = ({
  contentId,
  mediaFingerprint = '',
  factionKey = null,
  isActive,
  isTransitioning = false,
  revealAllowed = true,
  children,
  className = '',
  onRevealChange,
}) => {
  const descriptor = useMemo(
    () => deriveDripDescriptor({ contentId, mediaFingerprint, factionKey }),
    [contentId, mediaFingerprint, factionKey],
  );

  const [revealed, setRevealed] = useState(!DRIPS_MEMORIES_ENABLED);

  useEffect(() => {
    if (!DRIPS_MEMORIES_ENABLED || !revealAllowed) {
      setRevealed(true);
      onRevealChange?.(true);
      return;
    }
    if (!isActive || isTransitioning) {
      setRevealed(false);
      onRevealChange?.(false);
      return;
    }
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : 420;
    const timer = window.setTimeout(() => {
      setRevealed(true);
      onRevealChange?.(true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [contentId, isActive, isTransitioning, revealAllowed, onRevealChange]);

  if (!DRIPS_MEMORIES_ENABLED) {
    return <div className={`relative w-full h-full ${className}`}>{children}</div>;
  }

  return (
    <div
      data-testid="drip-media-shell"
      className={`relative w-full h-full overflow-hidden ${className}`}
    >
      <div
        className={`drip-media-layer absolute inset-0 z-20 transition-opacity duration-500 ease-out ${
          revealed ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <DripCanvas descriptor={descriptor} />
        <div className="absolute bottom-6 left-0 right-0 flex justify-center pointer-events-none">
          <span className="cd-kicker text-[9px] bg-black/50 px-3 py-1 border border-white/10">
            Memory drip · resolving signal
          </span>
        </div>
      </div>
      <div
        className={`relative z-10 w-full h-full transition-opacity duration-500 ease-out ${
          revealed ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {children}
      </div>
    </div>
  );
};

export default DripMediaShell;
export type { DripMediaShellProps };