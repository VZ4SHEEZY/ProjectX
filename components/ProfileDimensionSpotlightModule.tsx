import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { USER_FACING_PROGRESSION_ENABLED } from '../config';
import { progressionAPI } from '../services/api';
import { PROGRESSION_DIMENSION_OPTIONS } from '../utils/progressionUnlockCatalog';

type ProgressionDimension = { key: string; label: string; contribution: number };

const shell = 'profile-v2-card border bg-black/70 backdrop-blur-md';

const ProfileDimensionSpotlightModule: React.FC<{
  userId: string;
  spotlightDimension?: string | null;
  preview?: boolean;
}> = ({ userId, spotlightDimension, preview }) => {
  const [state, setState] = useState<'hidden' | 'loading' | 'ready' | 'locked'>('hidden');
  const [spotlight, setSpotlight] = useState<ProgressionDimension | null>(null);
  const [tier, setTier] = useState<string | null>(null);

  useEffect(() => {
    if (!USER_FACING_PROGRESSION_ENABLED || !userId) {
      setState('hidden');
      return;
    }
    let active = true;
    setState('loading');
    progressionAPI
      .getUser(userId)
      .then(res => {
        if (!active) return;
        const data = res.data?.data;
        if (!data || data.projectionState !== 'available') {
          setState(preview ? 'locked' : 'hidden');
          return;
        }
        const unlocked = data.unlocks?.unlocked?.some((u: { id: string }) => u.id === 'dimension_spotlight');
        if (!unlocked) {
          setState(preview ? 'locked' : 'hidden');
          return;
        }
        const dimensions: ProgressionDimension[] = data.dimensions || [];
        const labelMap = Object.fromEntries(PROGRESSION_DIMENSION_OPTIONS);
        const preferred = spotlightDimension && dimensions.find(d => d.key === spotlightDimension);
        const fallback = [...dimensions].sort((a, b) => b.contribution - a.contribution)[0];
        const pick = preferred || fallback;
        if (!pick) {
          setState('hidden');
          return;
        }
        setSpotlight({
          ...pick,
          label: pick.label || labelMap[pick.key] || pick.key,
        });
        setTier(data.tier || null);
        setState('ready');
      })
      .catch(() => active && setState(preview ? 'locked' : 'hidden'));
    return () => {
      active = false;
    };
  }, [userId, spotlightDimension, preview]);

  if (state === 'hidden') return null;
  if (state === 'loading') {
    return (
      <section data-module="dimension_spotlight" className={`${shell} p-5`}>
        <p className="text-[10px] uppercase tracking-widest text-gray-500">Syncing dimension spotlight…</p>
      </section>
    );
  }
  if (state === 'locked') {
    return (
      <section data-module="dimension_spotlight" data-testid="dimension-spotlight-locked" className={`${shell} p-5 border-dashed border-[#ff00ff]/30`}>
        <p className="profile-kicker">Participation reward</p>
        <h2 className="text-white">Dimension Spotlight</h2>
        <p className="mt-2 text-sm text-gray-400">Unlocks at L26 when your progression signal reaches the Influential tier.</p>
      </section>
    );
  }
  if (!spotlight) return null;

  return (
    <section
      data-module="dimension_spotlight"
      data-testid="dimension-spotlight-module"
      className={`${shell} p-5 md:p-7 border-[#ff00ff]/40 shadow-[0_0_28px_rgba(255,0,255,0.1)]`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="profile-kicker text-[#ff9cf7]">Dimension spotlight</p>
          <h2 className="!text-2xl text-white">{spotlight.label}</h2>
          {tier && <p className="mt-1 text-[10px] uppercase tracking-widest text-gray-500">{tier} tier signal</p>}
        </div>
        <Sparkles className="shrink-0 text-[#ff00ff]" size={28} aria-hidden />
      </div>
      <p className="mt-4 text-4xl font-black tabular-nums text-[#ff00ff]">{spotlight.contribution}</p>
      <p className="mt-2 text-sm text-gray-300 max-w-xl">
        Highlighted progression dimension — earned through legitimate participation, separate from tips or affiliate tiers.
      </p>
      <div className="mt-4 h-1.5 bg-white/10 overflow-hidden rounded-full">
        <div className="h-full bg-gradient-to-r from-[#ff00ff] to-[#39FF14] w-2/3" />
      </div>
    </section>
  );
};

export default ProfileDimensionSpotlightModule;