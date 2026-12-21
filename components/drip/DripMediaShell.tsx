import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DRIPS_MEMORIES_ENABLED } from '../../config';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import DripView from './DripView';

export type DripRevealMode = 'tap' | 'auto';

interface DripMediaShellProps {
  contentId: string;
  mediaFingerprint?: string;
  styleId?: string | null;
  factionKey?: string | null;
  isActive: boolean;
  isTransitioning?: boolean;
  revealAllowed?: boolean;
  revealMode?: DripRevealMode;
  children: React.ReactNode;
  className?: string;
  onRevealChange?: (revealed: boolean) => void;
  /** Experience-preview organic metaball renderer (staging). */
  organicRender?: boolean;
  mediaPreviewUrl?: string | null;
}

const DripMediaShell: React.FC<DripMediaShellProps> = ({
  contentId,
  mediaFingerprint = '',
  styleId = null,
  factionKey = null,
  isActive,
  isTransitioning = false,
  revealAllowed = true,
  revealMode = 'tap',
  children,
  className = '',
  onRevealChange,
  organicRender = false,
  mediaPreviewUrl,
}) => {
  const descriptor = useMemo(
    () => deriveDripDescriptor({ contentId, mediaFingerprint, styleId, factionKey }),
    [contentId, mediaFingerprint, styleId, factionKey],
  );

  const [revealed, setRevealed] = useState(!DRIPS_MEMORIES_ENABLED);
  const [awaitingTap, setAwaitingTap] = useState(false);

  const applyRevealed = useCallback(
    (next: boolean) => {
      setRevealed(next);
      onRevealChange?.(next);
    },
  []);

  useEffect(() => {
    if (!DRIPS_MEMORIES_ENABLED || !revealAllowed) {
      applyRevealed(true);
      setAwaitingTap(false);
      return;
    }
    if (!isActive || isTransitioning) {
      applyRevealed(false);
      setAwaitingTap(false);
      return;
    }
    if (revealMode === 'auto') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const delay = reduced ? 80 : 420;
      const timer = window.setTimeout(() => applyRevealed(true), delay);
      setAwaitingTap(false);
      return () => window.clearTimeout(timer);
    }
    applyRevealed(false);
    setAwaitingTap(true);
  }, [contentId, isActive, isTransitioning, revealAllowed, revealMode, applyRevealed]);

  const handleRevealTap = (event: React.MouseEvent | React.KeyboardEvent) => {
    event.stopPropagation();
    if (!awaitingTap || revealed || !revealAllowed) return;
    applyRevealed(true);
    setAwaitingTap(false);
  };

  if (!DRIPS_MEMORIES_ENABLED) {
    return <div className={`relative w-full h-full ${className}`}>{children}</div>;
  }

  return (
    <div
      data-testid="drip-media-shell"
      className={`relative w-full h-full overflow-hidden ${className}`}
    >
      <div
        className={`drip-media-layer absolute inset-0 z-20 ${
          revealed ? 'opacity-0 pointer-events-none drip-media-layer--revealed' : 'opacity-100'
        }`}
        role={awaitingTap ? 'button' : undefined}
        tabIndex={awaitingTap ? 0 : -1}
        aria-label={awaitingTap ? 'Open memory drip and reveal content' : undefined}
        onClick={handleRevealTap}
        onKeyDown={(event) => {
          if (['Enter', ' '].includes(event.key)) {
            event.preventDefault();
            handleRevealTap(event);
          }
        }}
      >
        <DripView
          descriptor={descriptor}
          organic={organicRender}
          mediaUrl={mediaPreviewUrl || mediaFingerprint}
          animate={isActive && !revealed}
        />
        {awaitingTap && (
          <div className="absolute inset-x-0 bottom-[max(2rem,env(safe-area-inset-bottom))] flex justify-center pointer-events-none px-4">
            <span className="drip-reveal-pill">Tap to reveal 🫧</span>
          </div>
        )}
      </div>
      <div
        className={`relative z-10 w-full h-full transition-opacity duration-500 ease-out ${
          revealed ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden={!revealed}
      >
        {children}
      </div>
    </div>
  );
};

export default DripMediaShell;
export type { DripMediaShellProps };