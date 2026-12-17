import React, { useEffect, useState } from 'react';
import { Gift, Shield, Sparkles } from 'lucide-react';
import { USER_FACING_PROGRESSION_ENABLED } from '../config';
import { progressionAPI } from '../services/api';

type Ledger = {
  counts: { pending: number; processed: number; failed: number };
  recentActivity: Array<{ label: string; status: string; occurredAt: string }>;
  earningRules: Array<{ id: string; label: string; detail: string }>;
  separation: { participation: string; referral: string; tips: string };
  pipelineEstimate?: { approximatePoints: number; disclaimer: string } | null;
  recognition?: {
    nextCosmeticUnlock: { id: string; level: number; name: string; description: string };
    firstSignalEarned: boolean;
    collectiveNote: string;
    hint: string;
  };
  safeguards: { duplicatePrevention: string; antiAbuse: string; workerState: 'live' | 'processing_queued' | 'queued_only' };
};

const ParticipationLedgerPanel: React.FC<{ ownProfile?: boolean }> = ({ ownProfile }) => {
  const [state, setState] = useState<'hidden' | 'loading' | 'ready' | 'error'>('hidden');
  const [data, setData] = useState<Ledger | null>(null);

  const load = () => {
    if (!USER_FACING_PROGRESSION_ENABLED || !ownProfile) {
      setState('hidden');
      return;
    }
    setState('loading');
    progressionAPI
      .getMyParticipation()
      .then(res => {
        setData(res.data?.data || null);
        setState(res.data?.data ? 'ready' : 'error');
      })
      .catch(() => setState('error'));
  };

  useEffect(() => {
    let active = true;
    const wrapped = () => active && load();
    wrapped();
    const onActivity = () => wrapped();
    window.addEventListener('cyberdopeParticipationActivity', onActivity);
    return () => {
      active = false;
      window.removeEventListener('cyberdopeParticipationActivity', onActivity);
    };
  }, [ownProfile]);

  if (state === 'hidden') return null;
  if (state === 'loading') {
    return (
      <section data-testid="participation-ledger-loading" className="mb-4 border border-white/10 bg-black/50 px-4 py-3 text-[10px] uppercase tracking-widest text-gray-500">
        Syncing participation ledger…
      </section>
    );
  }
  if (state === 'error' || !data) {
    return (
      <section data-testid="participation-ledger-panel" className="mb-4 border border-white/10 bg-black/50 px-4 py-3">
        <p className="text-xs font-black uppercase tracking-[.2em] text-gray-400">Participation rewards</p>
        <p className="mt-2 text-xs text-gray-500">
          Ledger sync paused—eligible activity still routes through progression policy. Refresh to retry.
        </p>
      </section>
    );
  }

  const hasActivity = data.counts.pending + data.counts.processed > 0;

  return (
    <section data-testid="participation-ledger-panel" className="mb-4 border border-[#39FF14]/25 bg-black/60 p-4">
      <div className="flex items-start gap-3">
        <Gift className="shrink-0 text-[#39FF14]" size={18} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-black uppercase tracking-[.2em] text-[#39FF14]">Participation rewards</p>
          <p className="mt-1 text-xs text-gray-400">{data.separation.participation}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[10px] uppercase tracking-wider">
            <span className="border border-amber-400/30 px-2 py-1 text-amber-200">Queued {data.counts.pending}</span>
            <span className="border border-white/15 px-2 py-1 text-gray-300">Counted {data.counts.processed}</span>
            {data.safeguards.workerState === 'live' && (
              <span className="border border-[#39FF14]/40 px-2 py-1 text-[#39FF14]">Live processing</span>
            )}
            {data.pipelineEstimate && data.safeguards.workerState !== 'live' && (
              <span className="border border-cyan-400/30 px-2 py-1 text-cyan-200" title={data.pipelineEstimate.disclaimer}>
                Pipeline ~{data.pipelineEstimate.approximatePoints} pts
              </span>
            )}
          </div>
          {data.recognition && (
            <div className="mt-3 border border-[#ff00ff]/20 bg-[#ff00ff]/5 px-3 py-3" data-testid="participation-recognition-path">
              <p className="text-[10px] uppercase tracking-widest text-[#ff9cf7]">Next unlock · L{data.recognition.nextCosmeticUnlock.level}</p>
              <p className="mt-1 text-sm font-bold text-white">{data.recognition.nextCosmeticUnlock.name}</p>
              <p className="mt-1 text-xs text-gray-400">{data.recognition.hint}</p>
              {data.recognition.firstSignalEarned && (
                <p className="mt-2 text-[10px] text-[#39FF14] font-bold uppercase tracking-wide" data-testid="first-participation-signal">
                  First participation signal recorded
                </p>
              )}
              <p className="mt-2 text-[10px] text-gray-500" data-testid="participation-collective-note">
                {data.recognition.collectiveNote}
              </p>
            </div>
          )}
          {!hasActivity && !data.recognition?.firstSignalEarned && (
            <p className="mt-3 text-sm text-gray-300">Post, follow creators, and join conversations to earn non-monetary unlocks.</p>
          )}
          {data.recentActivity.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-gray-300">
              {data.recentActivity.slice(0, 4).map(row => (
                <li key={row.label + row.occurredAt} className="flex justify-between gap-2 border-b border-white/5 py-1">
                  <span>{row.label}</span>
                  <span className="text-[10px] uppercase text-gray-500">{row.status}</span>
                </li>
              ))}
            </ul>
          )}
          <details className="mt-3 group">
            <summary className="cursor-pointer text-[10px] uppercase tracking-widest text-gray-500 hover:text-white">How earning works</summary>
            <ul className="mt-2 space-y-2">
              {data.earningRules.map(rule => (
                <li key={rule.id} className="text-[11px] text-gray-400">
                  <span className="font-bold text-gray-200">{rule.label}: </span>
                  {rule.detail}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] text-gray-600">
              <Shield size={10} className="inline mr-1" />
              {data.safeguards.duplicatePrevention}
            </p>
            <p className="mt-1 text-[10px] text-gray-600">{data.separation.referral}</p>
            <p className="mt-1 text-[10px] text-gray-600">{data.separation.tips}</p>
          </details>
          <p className="mt-2 inline-flex items-center gap-1 text-[10px] text-gray-500">
            <Sparkles size={11} className="text-[#ff00ff]" />
            Separate from affiliate payouts and wallet tips.
          </p>
        </div>
      </div>
    </section>
  );
};

export default ParticipationLedgerPanel;