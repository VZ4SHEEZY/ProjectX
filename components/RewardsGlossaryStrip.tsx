import React from 'react';
import { Info } from 'lucide-react';

/** UX-013: one place for participation vs referral vs tips (Profile Studio + Creator). */
const RewardsGlossaryStrip: React.FC<{ className?: string }> = ({ className = '' }) => (
  <aside
    className={`border border-white/10 bg-black/50 px-3 py-3 text-[11px] text-gray-400 leading-relaxed ${className}`}
    data-testid="rewards-glossary-strip"
  >
    <p className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-gray-500 mb-2">
      <Info size={12} className="text-[#39FF14]" aria-hidden />
      Rewards glossary
    </p>
    <ul className="space-y-1.5">
      <li>
        <span className="font-semibold text-gray-200">Participation</span> — likes, comments, posts, and profile depth feed
        the live ledger; unlock cosmetics in Profile Studio. Never purchased.
      </li>
      <li>
        <span className="font-semibold text-gray-200">Referral</span> — invite attribution tracked separately; staging has no
        payout activation.
      </li>
      <li>
        <span className="font-semibold text-gray-200">Tips</span> — Base Sepolia test tokens to creators only; separate from
        level progression and faction objectives.
      </li>
    </ul>
  </aside>
);

export default RewardsGlossaryStrip;