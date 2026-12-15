import React, { useEffect, useState } from 'react';
import { Compass, Eye, Sparkles, X } from 'lucide-react';
import { OUTRIDER_ENABLED } from '../config';
import { storageGetItem, storageSetItem } from '../utils/safeStorage';

const STORAGE_KEY = 'cdCivilizationWelcomeDismissed';

const CivilizationWelcomeBanner: React.FC<{
  onOpenFactions: () => void;
  onOpenExplore: () => void;
  onOpenOutrider?: () => void;
}> = ({ onOpenFactions, onOpenExplore, onOpenOutrider }) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try {
      if (storageGetItem(STORAGE_KEY) === '1') return;
      setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  if (!visible) return null;
  const dismiss = () => {
    storageSetItem(STORAGE_KEY, '1');
    setVisible(false);
  };

  return (
    <section
      data-testid="civilization-welcome-banner"
      className="mx-3 mt-3 md:mx-6 border border-[#39FF14]/35 bg-gradient-to-r from-black via-[#39FF14]/5 to-black p-4 shadow-[0_0_24px_rgba(57,255,20,0.08)]"
    >
      <div className="flex items-start gap-3">
        <Sparkles className="shrink-0 text-[#39FF14] mt-0.5" size={18} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#39FF14]">Welcome to the network</p>
          <p className="mt-1 text-sm text-gray-300">
            Discover creators, join a faction when you are ready, or stay independent. On mobile, open the menu (☰) for Factions and Outrider. Progression rewards participation—not spend.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={onOpenExplore} className="min-h-11 px-4 text-xs font-bold border border-white/20 text-white hover:border-[#39FF14]">
              <Compass size={14} className="inline mr-1" />
              Explore
            </button>
            <button type="button" onClick={onOpenFactions} className="min-h-11 px-4 text-xs font-bold border border-[#39FF14]/50 text-[#39FF14] hover:bg-[#39FF14]/10">
              Browse factions
            </button>
            {OUTRIDER_ENABLED && onOpenOutrider && (
              <button type="button" onClick={onOpenOutrider} className="min-h-11 px-4 text-xs font-bold border border-cyan-400/40 text-cyan-200 hover:bg-cyan-950/40" data-testid="welcome-outrider-cta">
                <Eye size={14} className="inline mr-1" />
                Outrider
              </button>
            )}
            <button type="button" onClick={dismiss} className="min-h-11 px-3 text-[10px] uppercase tracking-widest text-gray-500 hover:text-white">
              Dismiss
            </button>
          </div>
        </div>
        <button type="button" onClick={dismiss} aria-label="Dismiss welcome banner" className="text-gray-500 hover:text-white">
          <X size={18} />
        </button>
      </div>
    </section>
  );
};

export default CivilizationWelcomeBanner;