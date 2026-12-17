import React, { useEffect, useState } from 'react';
import { ChevronRight, Crown, Sparkles, Users } from 'lucide-react';
import { USER_FACING_PROGRESSION_ENABLED } from '../config';
import { progressionAPI } from '../services/api';

export interface ProgressionView {
  presentationVersion: string;
  projectionState: 'available';
  level: number;
  tier: string;
  contribution: number;
  progress: number;
  contributionToNextLevel: number;
  dimensions: Array<{ key: string; label: string; contribution: number }>;
  faction: { state: 'unaffiliated' } | { state: 'affiliated'; name: string; color: string; contribution: number };
  creatorMode: boolean;
  unlocks: { unlocked: ProgressionUnlock[]; next: ProgressionUnlock[] };
  updatedAt: string;
  freshness: { state: 'current' | 'stale'; policyVersion: string };
  dataSource?: 'staging_demonstration';
}

export interface UnavailableProgressionView {
  presentationVersion: string;
  projectionState: 'unavailable';
  faction: { state: 'unaffiliated' } | { state: 'affiliated'; name: string; color: string; contribution: number };
  creatorMode: boolean;
  unlocks: { unlocked: []; next: [] };
  updatedAt: null;
  freshness: { state: 'unavailable'; policyVersion: string };
}

export interface ProgressionUnlock { id: string; level: number; type: string; name: string; description: string }

export const ProgressionPanel: React.FC<{ userId: string; spotlightDimensionOverride?: string | null }> = ({ userId, spotlightDimensionOverride = null }) => {
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'hidden'>('loading');
  const [data, setData] = useState<ProgressionView | UnavailableProgressionView | null>(null);
  const [resolvedUserId, setResolvedUserId] = useState<string | null>(null);
  useEffect(() => {
    if (!USER_FACING_PROGRESSION_ENABLED || !userId) return;
    let active = true;
    setState('loading');
    setResolvedUserId(null);
    progressionAPI.getUser(userId).then(response => {
      if (active) { setData(response.data?.data || null); setResolvedUserId(userId); setState(response.data?.data ? 'ready' : 'error'); }
    }).catch(error => {
      if (!active) return;
      setData(null);
      setResolvedUserId(userId);
      setState([403, 404].includes(error?.response?.status) ? 'hidden' : 'error');
    });
    return () => { active = false; };
  }, [userId]);

  if (!USER_FACING_PROGRESSION_ENABLED || state === 'hidden') return null;
  if (state === 'loading' || resolvedUserId !== userId) return <ProgressionStatus message="Syncing progression signal…" />;
  if (state === 'error' || !data) return <ProgressionStatus message="Progression signal is temporarily unavailable." />;
  if (data.projectionState === 'unavailable') return (
    <section data-testid="progression-onboarding-hint">
      <ProgressionStatus message="Personal progression has not been evaluated yet." />
      <p className="mt-3 text-xs text-gray-300 border border-[#39FF14]/20 bg-[#39FF14]/5 px-3 py-3">
        Earn your first unlocks through legitimate participation—likes, comments, posts, and profile depth feed the participation pipeline. Rewards are never purchased; they reflect real activity.
      </p>
      <div data-testid="faction-contribution" className="mt-3 border border-white/10 bg-black/60 p-4 text-xs text-gray-400">
        {data.faction.state === 'unaffiliated'
          ? 'Unaffiliated · Independent. Full personal progression. No faction score is assigned.'
          : `${data.faction.name} · Faction contribution is separate from personal progression.`}
      </div>
    </section>
  );
  const updatedAt = new Date(data.updatedAt);
  const stale = data.freshness.state === 'stale';
  const strongest = [...data.dimensions].sort((a, b) => b.contribution - a.contribution).slice(0, 4);
  const dimensionSpotlight = data.unlocks.unlocked.some(item => item.id === 'dimension_spotlight');
  const spotlightKey = dimensionSpotlight
    ? (spotlightDimensionOverride && data.dimensions.some(d => d.key === spotlightDimensionOverride)
      ? spotlightDimensionOverride
      : strongest[0]?.key)
    : null;
  return <section data-testid="progression-panel" className="w-full border border-[var(--profile-primary,#39FF14)]/30 bg-black/75 backdrop-blur-md p-4 md:p-5 shadow-[0_0_28px_rgba(57,255,20,0.08)]">
    {data.dataSource === 'staging_demonstration' && <p data-testid="progression-demo-label" className="mb-3 text-[10px] uppercase tracking-[.22em] text-amber-200/90 border border-amber-400/25 bg-amber-950/30 px-3 py-2">Demonstration checkpoint — seeded progression sample. New activity still flows through the live participation pipeline when workers are enabled.</p>}
    <div className="flex items-start gap-4">
      <div className="shrink-0 h-14 w-14 border border-[var(--profile-primary,#39FF14)]/50 bg-[var(--profile-primary,#39FF14)]/10 flex flex-col items-center justify-center">
        <span className="text-[9px] uppercase tracking-[.2em] text-gray-400">Level</span>
        <strong className="text-2xl leading-none text-[var(--profile-primary,#39FF14)]">{data.level}</strong>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-base md:text-lg font-black uppercase tracking-wider text-white">{data.tier} · Personal progression</h2>{data.creatorMode && <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#ff4fd8]"><Crown size={11}/> Creator dimension</span>}</div>
        <div className="mt-2 h-1.5 overflow-hidden bg-white/10" aria-label={`${Math.round(data.progress * 100)}% toward next level`}><div className="h-full bg-[linear-gradient(90deg,var(--profile-primary,#39FF14),#ff00ff)]" style={{ width: `${data.progress * 100}%` }}/></div>
        <p className="mt-1.5 text-[10px] uppercase tracking-wider text-gray-500">{data.level === 100 ? 'Apex signal reached' : `${data.contributionToNextLevel} progression to level ${data.level + 1}`} · <time dateTime={data.updatedAt} title={updatedAt.toLocaleString()}>{stale ? 'Update pending' : 'Signal current'}</time></p>
        <p className="mt-2 max-w-2xl text-xs text-gray-400">A record of meaningful creation, social, community, and exploration activity. Spending does not buy progression.</p>
      </div>
    </div>
    <div className="mt-4 grid gap-4 md:grid-cols-[1.25fr_.75fr]">
      <div><p className="text-[10px] uppercase tracking-[.18em] text-gray-500 mb-2">Personal dimensions{dimensionSpotlight && spotlightKey && <span className="ml-2 text-[#ff00ff]" data-testid="dimension-spotlight-label">· spotlight</span>}</p><div className="grid grid-cols-2 gap-2">{strongest.map(item => <div key={item.key} data-testid={item.key === spotlightKey ? 'dimension-spotlight' : undefined} className={`flex items-center justify-between border px-3 py-2 text-xs ${item.key === spotlightKey ? 'border-[#ff00ff]/50 bg-[#ff00ff]/10 shadow-[0_0_16px_rgba(255,0,255,0.12)]' : 'border-white/10 bg-white/[.025]'}`}><span className="text-gray-300">{item.label}</span><strong className="text-white tabular-nums">{item.contribution}</strong></div>)}</div></div>
      <div data-testid="faction-contribution"><p className="text-[10px] uppercase tracking-[.18em] text-gray-500 mb-2">Faction contribution · separate</p>{data.faction.state === 'affiliated' ? <a href={`/factions/${data.faction.name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')}`} className="border border-white/10 px-3 py-2.5 flex items-center gap-3 hover:border-white/30"><Users size={16} style={{ color: data.faction.color }}/><div className="min-w-0"><p className="text-xs text-white truncate">{data.faction.name}</p><p className="text-[10px] text-gray-500">{data.faction.contribution} legitimate activity contributed</p></div></a> : <div className="border border-dashed border-white/15 px-3 py-2.5"><p className="text-xs text-gray-300">Unaffiliated · Independent</p><p className="text-[10px] text-gray-500">Full personal progression. No faction score is assigned.</p></div>}</div>
    </div>
    <div className="mt-4 border-t border-white/10 pt-3" data-testid="participation-unlocks">
      <p className="text-[10px] uppercase tracking-[.18em] text-gray-500 mb-2">Participation rewards · non-monetary</p>
      <div className="grid gap-2 sm:grid-cols-2">{data.unlocks.unlocked.slice(-4).map(item => <div key={item.id} className="border border-white/10 bg-white/[.02] px-3 py-2"><p className="text-xs font-bold text-white">{item.name} <span className="text-gray-500 font-normal">· L{item.level}</span></p><p className="mt-1 text-[11px] text-gray-400">{item.description}</p></div>)}</div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-2 text-xs text-gray-300"><Sparkles size={13} className="text-[#ff00ff]"/>{data.unlocks.unlocked.at(-1)?.name || 'Signal Mark'} unlocked</div>{data.unlocks.next[0] && <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-gray-500">Next: {data.unlocks.next[0].name} · L{data.unlocks.next[0].level}<ChevronRight size={12}/></div>}</div>
      <p className="mt-2 text-[10px] text-gray-600">Earned through legitimate creation and community activity. Separate from affiliate referral tiers and from tips.</p>
    </div>
  </section>;
};

const ProgressionStatus: React.FC<{ message: string }> = ({ message }) => <section data-testid="progression-panel-status" className="w-full border border-[var(--profile-primary,#39FF14)]/20 bg-black/60 px-4 py-3 backdrop-blur-md"><p className="text-[10px] uppercase tracking-[.16em] text-gray-500">{message}</p></section>;

export default ProgressionPanel;
