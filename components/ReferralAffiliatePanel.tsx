import React, { useEffect, useState } from 'react';
import { Link2, Shield } from 'lucide-react';
import { referralAPI } from '../services/api';

type ReferralSummary = {
  code: string;
  sharePath: string;
  attributions: number;
  tier: { id: string; name: string; platformCutSharePercent: number };
  nextTier: { id: string; name: string; minAttributions: number } | null;
  referredCreatorActivity?: {
    referredCreators: number;
    confirmedTips: number;
    platformShareLabel: string;
    payoutsEnabled: boolean;
  };
  payoutsEnabled: boolean;
  disclaimer: string;
};

const ReferralAffiliatePanel: React.FC = () => {
  const [data, setData] = useState<ReferralSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    referralAPI.me()
      .then(res => { if (active) setData(res.data.data); })
      .catch(() => { if (active) setError('Referral program unavailable'); });
    return () => { active = false; };
  }, []);

  if (error) return <p className="text-xs text-gray-500">{error}</p>;
  if (!data) return <p className="text-xs text-gray-500">Loading referral tier…</p>;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const link = `${origin}${data.sharePath}`;

  return (
    <section data-testid="referral-affiliate-panel" className="border border-white/10 bg-black/40 p-5">
      <div className="flex items-center gap-2 text-[#39FF14]">
        <Link2 size={16} />
        <h3 className="font-bold text-white">Affiliate tier (blueprint)</h3>
      </div>
      <p className="mt-2 text-xs text-gray-400">{data.disclaimer}</p>
      <p className="mt-2 text-[10px] text-gray-500 border-l-2 border-white/10 pl-2">
        Participation progression (levels, faction contribution, war-season points) is separate from affiliate tiers — it is earned through legitimate activity, not referral signups alone. Payouts remain off on staging.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="border border-white/10 p-3">
          <p className="text-[10px] uppercase tracking-widest text-gray-500">Current tier</p>
          <p className="mt-1 text-xl font-black text-white">{data.tier.name}</p>
          <p className="text-xs text-gray-400">{data.tier.platformCutSharePercent}% of platform share (demo policy)</p>
        </div>
        <div className="border border-white/10 p-3">
          <p className="text-[10px] uppercase tracking-widest text-gray-500">Attributions</p>
          <p className="mt-1 text-xl font-black text-white tabular-nums">{data.attributions}</p>
          {data.nextTier && (
            <p className="text-xs text-gray-400">Next: {data.nextTier.name} at {data.nextTier.minAttributions}</p>
          )}
        </div>
        {data.referredCreatorActivity && (
          <div className="border border-white/10 p-3 sm:col-span-2">
            <p className="text-[10px] uppercase tracking-widest text-gray-500">Referred creator tips (read-only)</p>
            <p className="mt-1 text-sm text-white tabular-nums">
              {data.referredCreatorActivity.confirmedTips} confirmed tips across{' '}
              {data.referredCreatorActivity.referredCreators} referred creators
            </p>
            <p className="text-xs text-gray-400">{data.referredCreatorActivity.platformShareLabel}</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="text-xs bg-white/5 px-2 py-1 text-[#39FF14]">{data.code}</code>
        <button
          type="button"
          className="text-[10px] uppercase tracking-widest border border-white/20 px-3 py-1 text-white hover:border-[#39FF14]"
          onClick={() => navigator.clipboard?.writeText(link)}
        >
          Copy link
        </button>
      </div>
      <p className="mt-3 flex items-start gap-1 text-[10px] text-gray-500">
        <Shield size={12} className="mt-0.5 shrink-0" />
        Payouts disabled on staging. Tips and progression ledgers remain separate per FINANCIAL-CONTROLS.
      </p>
    </section>
  );
};

export default ReferralAffiliatePanel;