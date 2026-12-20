import React, { useMemo, useState } from 'react';
import { DRIPS_MEMORIES_ENABLED } from '../../config';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import DripView from './DripView';
import { Lock, Play, Video, EyeOff } from 'lucide-react';

export interface DripExploreItem {
  id: string;
  thumbnail: string;
  title: string;
  type: string;
  dripStyleId?: string | null;
  factionKey?: string | null;
  isNSFW?: boolean;
  isPremium?: boolean;
  price?: number;
  blurThumb?: boolean;
}

interface DripExploreTileProps {
  item: DripExploreItem;
  viewMode: 'grid' | 'list';
  onOpen: () => void;
  typeIcon?: React.ReactNode;
  nsfwBlurred?: boolean;
  visualVariant?: 'default' | 'artifact';
}

const DripExploreTile: React.FC<DripExploreTileProps> = ({
  item,
  viewMode,
  onOpen,
  typeIcon,
  nsfwBlurred,
  visualVariant = 'default',
}) => {
  const artifact = visualVariant === 'artifact';
  const [revealed, setRevealed] = useState(false);
  const descriptor = useMemo(
    () =>
      deriveDripDescriptor({
        contentId: item.id,
        mediaFingerprint: item.thumbnail,
        styleId: item.dripStyleId,
        factionKey: item.factionKey,
      }),
    [item],
  );

  const handleActivate = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (DRIPS_MEMORIES_ENABLED && !revealed) {
      setRevealed(true);
      const reduced = typeof window !== 'undefined'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(() => onOpen(), reduced ? 0 : 320);
      return;
    }
    onOpen();
  };

  return (
    <div
      data-testid="drip-explore-tile"
      className={`relative overflow-hidden ${artifact ? 'drip-artifact-shell' : ''} ${viewMode === 'grid' ? 'aspect-[3/4]' : 'w-48 h-32 flex-shrink-0'}`}
      onClick={handleActivate}
      onKeyDown={(event) => {
        if (['Enter', ' '].includes(event.key)) {
          event.preventDefault();
          handleActivate(event as unknown as React.MouseEvent);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={revealed ? `Play ${item.title}` : `Reveal memory drip for ${item.title}`}
    >
      {DRIPS_MEMORIES_ENABLED && !revealed ? (
        <DripView
          descriptor={descriptor}
          mediaUrl={item.thumbnail}
          organic={artifact && DRIPS_MEMORIES_ENABLED}
          compact
          className={artifact ? 'drip-artifact-canvas' : ''}
        />
      ) : (
        <img
          src={item.thumbnail}
          alt=""
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            item.blurThumb ? 'blur-xl' : ''
          }`}
        />
      )}
      {DRIPS_MEMORIES_ENABLED && !revealed && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center px-2 z-10">
          <span className="text-[9px] uppercase tracking-widest bg-black/75 border border-[#39FF14]/40 text-[#39FF14] px-2 py-1">
            Tap to reveal
          </span>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
      {typeIcon && (
        <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 backdrop-blur px-2 py-1 rounded text-[10px] text-white pointer-events-none">
          {typeIcon}
          <span className="uppercase">{item.type}</span>
        </div>
      )}
      {item.isNSFW && (
        <div className="absolute top-2 right-2 bg-pink-600/90 px-2 py-1 rounded text-[10px] text-white font-bold flex items-center gap-1 pointer-events-none">
          <EyeOff size={10} />
          18+
        </div>
      )}
      {item.isPremium && (
        <div className="absolute bottom-2 right-2 bg-yellow-500/90 px-2 py-1 rounded text-[10px] text-black font-bold flex items-center gap-1 pointer-events-none">
          <Lock size={10} />
          {item.price ? `$${item.price}` : 'SUB'}
        </div>
      )}
      {item.type === 'live' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-500 px-3 py-1 rounded-full text-xs text-white font-bold animate-pulse pointer-events-none">
          LIVE
        </div>
      )}
      {revealed && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <div className="w-16 h-16 rounded-full bg-[#39FF14]/80 flex items-center justify-center">
            {item.type === 'video' ? (
              <Video className="w-8 h-8 text-black ml-1" fill="currentColor" aria-hidden />
            ) : (
              <Play size={28} className="text-black ml-0.5" aria-hidden />
            )}
          </div>
        </div>
      )}
      {nsfwBlurred && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
          <div className="text-center">
            <EyeOff size={32} className="text-pink-500 mx-auto mb-2" />
            <p className="text-pink-500 text-xs font-bold">18+ CONTENT</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DripExploreTile;