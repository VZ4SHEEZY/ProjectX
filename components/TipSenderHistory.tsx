import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface TipRow {
  id: string;
  amount: string;
  status: string;
  txHash?: string;
  createdAt: string;
}

const TipSenderHistory: React.FC = () => {
  const [tips, setTips] = useState<TipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await api.get('/tips/user');
        if (!active) return;
        setTips((res.data?.tips || []).map((t: any) => ({
          id: t.id,
          amount: t.amount,
          status: t.status,
          txHash: t.txHash,
          createdAt: t.createdAt,
        })));
      } catch {
        if (active) setError('Could not load tip history.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <p className="text-xs text-gray-500 py-2">Loading testnet tip history…</p>;
  if (error) return <p className="text-xs text-red-400 py-2">{error}</p>;
  if (!tips.length) {
    return <p className="text-xs text-gray-500 py-2">No testnet tips sent yet.</p>;
  }

  return (
    <div className="mt-3 border-t border-gray-800 pt-3 space-y-2 max-h-40 overflow-y-auto">
      <p className="text-[10px] uppercase tracking-widest text-gray-500">Your testnet tips</p>
      {tips.slice(0, 8).map(tip => (
        <div key={tip.id} className="flex justify-between gap-2 text-xs">
          <span className="text-gray-300">${tip.amount}</span>
          <span className={tip.status === 'confirmed' ? 'text-green-400' : tip.status === 'failed' ? 'text-red-400' : 'text-yellow-400'}>
            {tip.status}
          </span>
          {tip.txHash && (
            <a className="text-blue-400 truncate max-w-[120px]" href={`https://sepolia.basescan.org/tx/${tip.txHash}`} target="_blank" rel="noreferrer">
              receipt
            </a>
          )}
        </div>
      ))}
    </div>
  );
};

export default TipSenderHistory;