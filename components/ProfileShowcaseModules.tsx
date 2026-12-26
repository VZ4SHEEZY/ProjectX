import React, { useEffect, useMemo, useState } from 'react';
import { Award, FolderOpen, Star } from 'lucide-react';
import { SecureImage } from './SecureMedia';
import { profileAPI, progressionAPI } from '../services/api';
import { PROGRESSION_UNLOCK_CATALOG } from '../utils/progressionUnlockCatalog';

const shell = 'profile-v2-card border bg-black/70 backdrop-blur-md';

const placementAttr = (config?: Record<string, unknown>) =>
  config?.placement && config.placement !== 'auto'
    ? { 'data-module-placement': String(config.placement) }
    : {};

export const FeaturedPostsModule: React.FC<{
  config?: Record<string, unknown>;
  posts?: Array<Record<string, unknown>>;
}> = ({ config, posts = [] }) => {
  const ids = Array.isArray(config?.postIds) ? (config.postIds as string[]) : [];
  const featured = useMemo(() => {
    if (!ids.length) {
      return posts.filter(p => p.mediaUrl || p.thumbnailUrl).slice(0, 3);
    }
    const byId = new Map(posts.map(p => [String(p._id), p]));
    return ids.map(id => byId.get(id)).filter(Boolean).slice(0, 6);
  }, [ids, posts]);

  return (
    <section
      data-module="featured_posts"
      {...placementAttr(config)}
      className={`${shell} p-5 md:p-7`}
    >
      <p className="profile-kicker">Pinned signals</p>
      <h2>
        <Star className="inline mr-2" size={18} />
        {(config?.heading as string) || 'Featured'}
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-4">
        {featured.map((post: any) => (
          <article key={post._id} className="relative aspect-[4/5] border border-white/10 overflow-hidden">
            {post.thumbnailUrl || post.mediaUrl ? (
              <SecureImage
                src={post.thumbnailUrl || post.mediaUrl}
                alt={post.title || 'Featured post'}
                className="w-full h-full object-cover"
              />
            ) : (
              <p className="p-3 text-xs text-gray-300 line-clamp-8">{post.content || post.description}</p>
            )}
          </article>
        ))}
      </div>
      {!featured.length && (
        <p className="text-gray-500 text-sm mt-4">Choose featured posts in Profile Studio → Modules.</p>
      )}
    </section>
  );
};

export const AchievementsModule: React.FC<{
  userId: string;
  config?: Record<string, unknown>;
  preview?: boolean;
}> = ({ userId, config, preview }) => {
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (preview || !userId) return;
    void progressionAPI
      .getUser(userId)
      .then(res => {
        const ids = (res.data?.data?.unlocks?.unlocked || []).map((u: { id: string }) => u.id);
        setUnlocked(new Set(ids));
      })
      .catch(() => setUnlocked(new Set()));
  }, [userId, preview]);

  const showLocked = config?.showLocked !== false;
  const rows = PROGRESSION_UNLOCK_CATALOG.filter(item => showLocked || unlocked.has(item.id));

  return (
    <section
      data-module="achievements"
      {...placementAttr(config)}
      className={`${shell} p-5 md:p-7`}
    >
      <p className="profile-kicker">Participation ledger</p>
      <h2>
        <Award className="inline mr-2" size={18} />
        Achievements
      </h2>
      <ul className="mt-4 grid gap-2 md:grid-cols-2">
        {rows.map(item => {
          const earned = preview || unlocked.has(item.id);
          return (
            <li
              key={item.id}
              className={`text-xs border rounded p-3 flex justify-between gap-2 ${earned ? 'border-[#39FF14]/40 text-[#39FF14]' : 'border-gray-800 text-gray-500'}`}
            >
              <span>
                L{item.level} · {item.name}
              </span>
              <span>{earned ? '✓' : '○'}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

type PublicCollection = {
  _id: string;
  title: string;
  description?: string;
  coverUrl?: string;
  coverThumbnailUrl?: string;
  dripStyleId?: string | null;
  postCount?: number;
};

export const CollectionsShowcaseModule: React.FC<{
  owner: Record<string, unknown>;
  config?: Record<string, unknown>;
  preview?: boolean;
}> = ({ owner, config, preview }) => {
  const [collections, setCollections] = useState<PublicCollection[]>([]);
  const username = String(owner.username || '');

  useEffect(() => {
    if (!username || preview) return;
    void profileAPI
      .getPublicCollections(username)
      .then(res => setCollections(res.data?.data || []))
      .catch(() => setCollections([]));
  }, [username, preview]);

  const max = Math.min(6, Number(config?.max) || 4);
  const layout = config?.layout === 'strip' ? 'strip' : 'grid';
  const visible = collections.slice(0, max);

  return (
    <section
      data-module="collections_showcase"
      {...placementAttr(config)}
      className={`${shell} p-5 md:p-7`}
    >
      <p className="profile-kicker">Creator albums</p>
      <h2>
        <FolderOpen className="inline mr-2" size={18} />
        {(config?.heading as string) || 'Collections'}
      </h2>
      {layout === 'strip' ? (
        <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
          {visible.map(col => (
            <div key={col._id} className="min-w-[140px] w-[140px] shrink-0">
              <div className="aspect-square border border-white/10 overflow-hidden bg-black/50">
                {(col.coverThumbnailUrl || col.coverUrl) && (
                  <SecureImage
                    src={col.coverThumbnailUrl || col.coverUrl || ''}
                    alt={col.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <p className="text-[10px] mt-1 truncate">{col.title}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-4">
          {visible.map(col => (
            <article key={col._id} className="border border-white/10 overflow-hidden">
              <div className="aspect-square bg-black/50">
                {(col.coverThumbnailUrl || col.coverUrl) && (
                  <SecureImage
                    src={col.coverThumbnailUrl || col.coverUrl || ''}
                    alt={col.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-2">
                <p className="text-xs font-bold truncate">{col.title}</p>
                <p className="text-[10px] text-gray-500">{col.postCount || 0} items</p>
              </div>
            </article>
          ))}
        </div>
      )}
      {!visible.length && (
        <p className="text-gray-500 text-sm mt-4">
          {preview ? 'Collections preview when published.' : 'No published collections yet.'}
        </p>
      )}
    </section>
  );
};