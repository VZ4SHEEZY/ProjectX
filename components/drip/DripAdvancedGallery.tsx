import React, { useEffect, useMemo, useState } from 'react';
import { DRIPS_MEMORIES_ENABLED } from '../../config';
import { DRIP_ORGANIC_VISUAL_FAMILIES } from '../../utils/drip/organicVisualMap.js';
import { DRIP_EFFECT_FAMILIES } from '../../utils/drip/styleCatalog.js';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import { getDripRenderCapabilities, type DripRenderTier } from '../../utils/drip/dripRenderTier';
import { activeOrganicGpuCount, maxOrganicGpuSlots } from '../../utils/drip/dripGpuBudget';
import DripView from './DripView';
import { postAPI } from '../../services/api';

type StagingTile = {
  id: string;
  label: string;
  thumbnail?: string;
  styleId?: string;
  visualId?: string;
};

/**
 * Advanced organic Drip lab — live animation, staging media samples, perf readout.
 * Staging only; not promoted on classic /feed navigation.
 */
const DripAdvancedGallery: React.FC = () => {
  const [stagingTiles, setStagingTiles] = useState<StagingTile[]>([]);
  const [tier, setTier] = useState<DripRenderTier>('canvas');
  const [gpuActive, setGpuActive] = useState(0);

  useEffect(() => {
    setTier(getDripRenderCapabilities().tier);
    const tick = window.setInterval(() => setGpuActive(activeOrganicGpuCount()), 500);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!DRIPS_MEMORIES_ENABLED) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await postAPI.getForYouFeed({ page: 1, limit: 12 });
        const posts = res.data?.posts || res.data || [];
        if (!Array.isArray(posts) || cancelled) return;
        const mapped: StagingTile[] = posts.slice(0, 6).map((p: {
          _id?: string;
          id?: string;
          thumbnail?: string;
          thumbnailUrl?: string;
          dripStyleId?: string;
          description?: string;
        }) => ({
          id: p._id || p.id || `post-${Math.random()}`,
          label: (p.description || 'Staging signal').slice(0, 48),
          thumbnail: p.thumbnail || p.thumbnailUrl,
          styleId: p.dripStyleId || undefined,
        }));
        if (mapped.length > 0) setStagingTiles(mapped);
      } catch {
        // Unauthenticated or API asleep — fallback tiles below
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const organicLabTiles = useMemo(() => {
    const styleForVisual: Record<string, string> = {
      liquid_lava: 'vertical_bleed',
      liquid_mercury: 'signal_rings',
      liquid_glass: 'hex_weave',
      ferrofluid: 'circuit_lattice',
      bio_organic: 'void_blobs',
      fractured_memories: 'memory_shards',
    };
    return DRIP_ORGANIC_VISUAL_FAMILIES.map(row => {
      const styleId = styleForVisual[row.id] || 'memory_shards';
      return {
        row,
        descriptor: deriveDripDescriptor({
          contentId: `organic-lab-${row.id}`,
          mediaFingerprint: row.id,
          styleId,
        }),
      };
    });
  }, []);

  const legacyTiles = useMemo(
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
        Organic Drip lab requires staging with Drips enabled.
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 pb-28 space-y-8">
      <header className="space-y-2">
        <p className="cd-kicker text-violet-200">Organic Drip lab</p>
        <h1 className="text-lg text-white font-semibold tracking-wide">Mobile-first advanced rendering</h1>
        <p className="text-xs text-gray-500 max-w-2xl">
          Canvas 2D metaballs + media fragments. Visible tiles animate only; GPU slots capped at {maxOrganicGpuSlots()}.
          Classic SVG catalog preserved for fallback and reduced-motion.
        </p>
        <div className="flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-wider">
          <span className="border border-[#39FF14]/40 text-[#39FF14] px-2 py-1">tier: {tier}</span>
          <span className="border border-white/20 text-gray-400 px-2 py-1">gpu active: {gpuActive}/{maxOrganicGpuSlots()}</span>
          <a href="/drip-gallery" className="border border-white/20 text-gray-300 px-2 py-1 hover:border-[#39FF14]/50">
            SVG catalog →
          </a>
          <a href="/experience-preview/discover" className="border border-white/20 text-gray-300 px-2 py-1 hover:border-[#39FF14]/50">
            Experience discover →
          </a>
        </div>
      </header>

      <section>
        <h2 className="text-sm text-white mb-3">Priority visual families (live)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {organicLabTiles.map(({ row, descriptor }) => (
            <article
              key={row.id}
              data-testid={`drip-organic-tile-${row.id}`}
              className="border border-white/10 bg-black overflow-hidden"
            >
              <div className="relative aspect-[3/4] sm:aspect-video">
                <DripView descriptor={descriptor} organic renderMode="organic" showPerf animate />
              </div>
              <div className="px-3 py-2 border-t border-white/10">
                <p className="text-[11px] uppercase tracking-wider text-[#39FF14]">{row.label}</p>
                <p className="text-[10px] text-gray-500 mt-1">{row.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {stagingTiles.length > 0 && (
        <section>
          <h2 className="text-sm text-white mb-3">Staging media (For You samples)</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {stagingTiles.map(tile => {
              const descriptor = deriveDripDescriptor({
                contentId: tile.id,
                mediaFingerprint: tile.thumbnail || tile.id,
                styleId: tile.styleId,
              });
              return (
                <article key={tile.id} className="border border-white/10 bg-black">
                  <div className="relative aspect-[3/4]">
                    <DripView
                      descriptor={descriptor}
                      mediaUrl={tile.thumbnail}
                      organic
                      compact
                      animate
                    />
                  </div>
                  <p className="px-2 py-1 text-[9px] text-gray-500 truncate">{tile.label}</p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-sm text-white mb-3">SVG baseline (eight catalog families)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 opacity-80">
          {legacyTiles.map(({ row, descriptor }) => (
            <div key={row.id} className="relative aspect-square border border-white/5">
              <DripView descriptor={descriptor} renderMode="svg" compact />
              <span className="absolute bottom-0 inset-x-0 text-[8px] bg-black/80 text-gray-500 px-1 truncate">{row.label}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default DripAdvancedGallery;