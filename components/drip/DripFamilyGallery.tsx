import React, { useMemo } from 'react';
import { DRIPS_MEMORIES_ENABLED } from '../../config';
import { DRIP_EFFECT_FAMILIES } from '../../utils/drip/styleCatalog.js';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import DripCanvas from './DripCanvas';

/**
 * Staging documentation surface — renders all eight effect families without entitlement checks.
 * Not linked from production navigation; reachable at `/drip-gallery` when Drips flag is on.
 */
const DripFamilyGallery: React.FC = () => {
  const tiles = useMemo(
    () =>
      DRIP_EFFECT_FAMILIES.map(row => ({
        row,
        descriptor: deriveDripDescriptor({
          contentId: `gallery-${row.id}`,
          mediaFingerprint: row.id,
          styleId: row.id,
        }),
      })),
    [],
  );

  if (!DRIPS_MEMORIES_ENABLED) {
    return (
      <div className="p-8 text-gray-400 text-sm">
        Drip gallery is available on staging when Drips are enabled.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 pb-24 space-y-6">
      <header>
        <p className="cd-kicker text-violet-200">Drip families</p>
        <h1 className="text-lg text-white font-semibold tracking-wide">Staging visual catalog</h1>
        <p className="text-xs text-gray-500 mt-2 max-w-xl">
          Procedural variation per content id; fixed style id per tile for buyer documentation.
        </p>
        <a
          href="/experience-preview/drip-lab"
          className="inline-block mt-3 text-[10px] uppercase tracking-widest border border-[#39FF14]/50 text-[#39FF14] px-3 py-1.5"
        >
          Organic Drip lab →
        </a>
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {tiles.map(({ row, descriptor }) => (
          <article
            key={row.id}
            data-testid={`drip-family-tile-${row.id}`}
            className="border border-white/10 bg-black overflow-hidden"
          >
            <div className="relative aspect-video">
              <DripCanvas descriptor={descriptor} />
            </div>
            <p className="px-3 py-2 text-[11px] uppercase tracking-wider text-[#39FF14] border-t border-white/10">
              {row.label}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
};

export default DripFamilyGallery;