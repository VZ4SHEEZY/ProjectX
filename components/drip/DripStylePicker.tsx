import React, { useEffect, useMemo, useState } from 'react';
import { DRIPS_MEMORIES_ENABLED } from '../../config';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import DripCanvas from './DripCanvas';
import { dripAPI } from '../../services/api';
import { Lock } from 'lucide-react';

type CatalogRow = {
  id: string;
  name: string;
  tier: string;
  progressionUnlockId?: string | null;
  description: string;
  entitled: boolean;
};

interface DripStylePickerProps {
  value: string | null;
  onChange: (styleId: string | null) => void;
  previewContentId?: string;
  mediaFingerprint?: string;
}

const DripStylePicker: React.FC<DripStylePickerProps> = ({
  value,
  onChange,
  previewContentId = 'creator-preview',
  mediaFingerprint = '',
}) => {
  const [catalog, setCatalog] = useState<CatalogRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!DRIPS_MEMORIES_ENABLED) return;
    dripAPI
      .getCatalog()
      .then(res => setCatalog(res.data?.data || []))
      .catch(() => setError('Could not load Drip catalog.'));
  }, []);

  const previewDescriptor = useMemo(
    () =>
      deriveDripDescriptor({
        contentId: previewContentId,
        mediaFingerprint,
        styleId: value,
      }),
    [previewContentId, mediaFingerprint, value],
  );

  if (!DRIPS_MEMORIES_ENABLED) return null;

  return (
    <section data-testid="drip-style-picker" className="border border-violet-500/25 bg-violet-950/10 p-4 space-y-3">
      <div>
        <p className="cd-kicker text-violet-200">Drip style</p>
        <p className="text-xs text-gray-500 mt-1">
          Presentation shell for this transmission. Procedural variation stays unique per post.
        </p>
      </div>
      {error && <p className="text-xs text-amber-300">{error}</p>}
      <div className="relative aspect-video max-h-40 border border-white/10 overflow-hidden bg-black">
        <DripCanvas descriptor={previewDescriptor} />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`min-h-11 text-[10px] uppercase tracking-wider border px-2 py-2 ${
            value == null ? 'border-[#39FF14] text-[#39FF14]' : 'border-white/15 text-gray-400'
          }`}
        >
          Auto vary
        </button>
        {catalog.map(row => (
          <button
            key={row.id}
            type="button"
            disabled={!row.entitled}
            data-testid={row.entitled ? `drip-style-unlocked-${row.id}` : `drip-style-locked-${row.id}`}
            onClick={() => onChange(row.id)}
            title={row.description}
            className={`min-h-11 text-[10px] uppercase tracking-wider border px-2 py-2 flex items-center justify-center gap-1 ${
              value === row.id ? 'border-[#39FF14] text-[#39FF14]' : 'border-white/15 text-gray-300'
            } ${!row.entitled ? 'opacity-45 cursor-not-allowed' : ''}`}
          >
            {!row.entitled && <Lock size={10} aria-hidden />}
            {row.name}
          </button>
        ))}
      </div>
    </section>
  );
};

export default DripStylePicker;