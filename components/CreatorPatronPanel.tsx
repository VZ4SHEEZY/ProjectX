import React, { useCallback, useEffect, useState } from 'react';
import { Crown, Lock, Sparkles } from 'lucide-react';
import { subscriptionAPI, type SubscriptionTier } from '../services/api';

type Props = {
  creatorId: string;
  creatorUsername?: string;
  isCreator?: boolean;
  isOwnProfile?: boolean;
  onRequireAuth?: () => void;
  onEntitlementChange?: () => void;
};

type StatusPayload = {
  authorityEnabled: boolean;
  syntheticOnly: boolean;
  tiers: SubscriptionTier[];
  entitlement: { active: boolean; status: string | null; tierName?: string | null };
};

export const CreatorPatronPanel: React.FC<Props> = ({
  creatorId,
  isCreator,
  isOwnProfile,
  onRequireAuth,
  onEntitlementChange,
}) => {
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isCreator || isOwnProfile || !creatorId) return;
    try {
      const res = await subscriptionAPI.getStatus(creatorId);
      setStatus(res.data?.data || null);
    } catch {
      setStatus(null);
    }
  }, [creatorId, isCreator, isOwnProfile]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!isCreator || isOwnProfile) return null;
  if (!status?.authorityEnabled || !status.tiers?.length) return null;

  const active = status.entitlement?.active === true;

  const handleSubscribe = async () => {
    if (!localStorage.getItem('cdToken')) {
      onRequireAuth?.();
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const tierId = status.tiers[0]?.id;
      await subscriptionAPI.syntheticSubscribe({ creatorId, tierId });
      setMessage('Patron access activated (staging synthetic — no charge).');
      await load();
      onEntitlementChange?.();
      window.dispatchEvent(new Event('followingUpdated'));
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setMessage(msg || 'Could not update patron status.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await subscriptionAPI.syntheticCancel(creatorId);
      setMessage('Patron enrollment cancelled on staging.');
      await load();
      onEntitlementChange?.();
    } catch {
      setMessage('Could not cancel patron enrollment.');
    } finally {
      setBusy(false);
    }
  };

  const tier = status.tiers[0];

  return (
    <section
      className="w-full border border-amber-500/40 bg-amber-500/5 rounded-lg p-3 md:p-4"
      data-testid="creator-patron-panel"
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-amber-300/90 flex items-center gap-1">
            <Crown size={12} /> Patron access
          </p>
          <h3 className="text-sm font-bold text-white mt-1">{tier.name}</h3>
          <p className="text-xs text-gray-400 mt-1">{tier.description}</p>
          <p className="text-[10px] text-gray-500 mt-2">
            Staging synthetic tier · ${tier.price.toFixed(2)}/mo list price · no real-money charge
          </p>
          {active && (
            <p className="text-[10px] text-[#39FF14] mt-2 flex items-center gap-1">
              <Sparkles size={11} /> Active patron
              {status.entitlement.tierName ? ` · ${status.entitlement.tierName}` : ''}
            </p>
          )}
          {message && <p className="text-[11px] text-cyan-300 mt-2">{message}</p>}
        </div>
        <div className="flex flex-col gap-2 w-full sm:w-auto shrink-0">
          {active ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCancel()}
              className="px-4 py-2 text-xs font-bold border border-gray-600 text-gray-300 rounded hover:border-gray-400"
            >
              Manage / cancel
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              data-testid="patron-subscribe-cta"
              onClick={() => void handleSubscribe()}
              className="px-4 py-2 text-xs font-bold bg-amber-400 text-black rounded hover:bg-amber-300 flex items-center justify-center gap-2"
            >
              <Lock size={14} /> Become a patron
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default CreatorPatronPanel;