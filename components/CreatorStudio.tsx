import React, { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import CreatorDashboard from './CreatorDashboard';
import RewardsGlossaryStrip from './RewardsGlossaryStrip';
import DripStylePicker from './drip/DripStylePicker';
import { User } from '../types';
import { VIEWER_STATE_OPTIONS, type ProfileViewerState } from '../utils/profileViewerState';

interface Props {
  user: User;
  onActivated: () => Promise<void>;
  onCreate: () => void;
  onProfileStudio: () => void;
  onTiers: () => void;
  onDiscover: () => void;
  onEditInComposer?: (postId: string) => void;
}

type StudioPost = {
  _id: string;
  title?: string;
  content?: string;
  type?: string;
  status?: string;
  visibility?: string;
  moderationState?: string;
  isNSFW?: boolean;
  dripStyleId?: string | null;
  scheduledFor?: string;
  scheduleStatus?: string;
  collectionId?: string | null;
};

const visibilityLabel: Record<string, string> = {
  public: 'Public',
  followers: 'Followers',
  subscribers: 'Patrons',
  ppv: 'PPV',
  faction: 'Faction',
};

type StudioCollection = {
  _id: string;
  title: string;
  status?: string;
  visibility?: string;
  postIds?: string[];
  coverUrl?: string;
  coverThumbnailUrl?: string;
  description?: string;
  dripStyleId?: string | null;
  scheduledFor?: string;
  scheduleStatus?: string;
};

const CreatorStudio: React.FC<Props> = ({
  user,
  onActivated,
  onCreate,
  onProfileStudio,
  onTiers,
  onDiscover,
  onEditInComposer,
}) => {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyPostId, setBusyPostId] = useState<string | null>(null);
  const [editing, setEditing] = useState<StudioPost | null>(null);
  const [contentFilter, setContentFilter] = useState<'all' | 'draft' | 'published' | 'archived'>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all');
  const [previewLens, setPreviewLens] = useState<ProfileViewerState>('owner');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [collectionDraft, setCollectionDraft] = useState({ title: '', visibility: 'public' });
  const [editingCollection, setEditingCollection] = useState<StudioCollection | null>(null);
  const [collectionPostIds, setCollectionPostIds] = useState<string[]>([]);

  const saveContent = async () => {
    if (!editing) return;
    setBusy(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        title: editing.title || '',
        content: editing.content || '',
        visibility: editing.visibility,
        dripStyleId: editing.dripStyleId ?? null,
        collectionId: editing.collectionId || null,
      };
      const scheduleLocal = (editing as StudioPost & { scheduleLocal?: string }).scheduleLocal;
      if (scheduleLocal) {
        payload.scheduledFor = new Date(scheduleLocal).toISOString();
        payload.status = 'draft';
      }
      await api.put(`/posts/${editing._id}`, payload);
      setEditing(null);
      await load();
    } catch (e: any) {
      setError(e.response?.data?.message || 'Content changes could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const cancelPostSchedule = async (postId: string) => {
    setBusy(true);
    setError('');
    try {
      await api.put(`/posts/${postId}`, { scheduleStatus: 'cancelled' });
      await load();
    } catch (e: any) {
      setError(e.response?.data?.message || 'Schedule could not be cancelled.');
    } finally {
      setBusy(false);
    }
  };

  const saveCollection = async () => {
    if (!editingCollection) return;
    setBusy(true);
    setError('');
    try {
      await api.put(`/creator/collections/${editingCollection._id}`, {
        title: editingCollection.title,
        description: editingCollection.description || '',
        visibility: editingCollection.visibility,
        status: editingCollection.status,
        coverUrl: editingCollection.coverUrl || '',
        coverThumbnailUrl: editingCollection.coverThumbnailUrl || '',
        dripStyleId: editingCollection.dripStyleId ?? null,
        postIds: collectionPostIds,
        scheduledFor: editingCollection.scheduledFor,
        scheduleStatus: editingCollection.scheduleStatus,
      });
      setEditingCollection(null);
      setCollectionPostIds([]);
      await load();
    } catch (e: any) {
      setError(e.response?.data?.message || 'Collection could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const openCollectionEditor = (col: StudioCollection) => {
    setEditingCollection({ ...col });
    setCollectionPostIds((col.postIds || []).map(id => String(id)));
  };

  const load = async () => {
    setError('');
    try {
      setData((await api.get('/creator/studio')).data);
    } catch {
      setError('Creator Studio could not be loaded. Retry to recover.');
    }
  };

  useEffect(() => {
    void load();
  }, [user.isCreator]);

  const activate = async () => {
    setBusy(true);
    setError('');
    try {
      await api.post('/creator/apply');
      await onActivated();
      await load();
    } catch (e: any) {
      setError(e.response?.data?.error || 'Activation failed. Your existing profile is preserved.');
    } finally {
      setBusy(false);
    }
  };

  const setPostStatus = async (postId: string, status: 'archived' | 'published') => {
    setBusy(true);
    setBusyPostId(postId);
    setError('');
    try {
      await api.put(`/posts/${postId}`, { status });
      await load();
    } catch (e: any) {
      setError(e.response?.data?.message || 'Content could not be updated.');
    } finally {
      setBusyPostId(null);
      setBusy(false);
    }
  };

  const createCollection = async () => {
    if (!collectionDraft.title.trim()) return;
    setBusy(true);
    setError('');
    try {
      await api.post('/creator/collections', {
        title: collectionDraft.title.trim(),
        visibility: collectionDraft.visibility,
        status: 'draft',
      });
      setCollectionDraft({ title: '', visibility: 'public' });
      await load();
    } catch (e: any) {
      setError(e.response?.data?.message || 'Collection could not be created.');
    } finally {
      setBusy(false);
    }
  };

  const filteredPosts = useMemo(() => {
    const posts: StudioPost[] = data?.posts || [];
    return posts.filter(post => {
      if (contentFilter !== 'all' && post.status !== contentFilter) return false;
      if (visibilityFilter !== 'all' && post.visibility !== visibilityFilter) return false;
      if (collectionFilter !== 'all' && (post as StudioPost & { collectionId?: string }).collectionId !== collectionFilter) {
        return false;
      }
      if (previewLens === 'subscriber' && post.visibility !== 'subscribers' && post.visibility !== 'public') {
        return false;
      }
      if (previewLens === 'follower' && post.visibility === 'subscribers') return false;
      if (
        (previewLens === 'logged_out' || previewLens === 'visitor') &&
        post.visibility !== 'public'
      ) {
        return false;
      }
      return true;
    });
  }, [data?.posts, contentFilter, visibilityFilter, previewLens, collectionFilter]);

  const collections: StudioCollection[] = data?.collections || [];

  const button =
    'px-4 py-3 rounded border border-gray-700 text-sm hover:border-[#39FF14] disabled:opacity-50 min-h-[44px]';

  return (
    <div className="creator-studio-shell h-full overflow-y-auto p-3 md:p-8 text-white" data-testid="creator-studio-page">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold text-[#39FF14]">Creator Studio</h1>
        <p className="text-sm text-gray-400">
          Create from your existing identity. Faction, friends, progression, and Personal Worlds stay connected.
        </p>
        <button type="button" className={button} onClick={onDiscover}>
          Discover creators
        </button>
        {error && (
          <div role="alert" className="border border-red-500 p-4 text-red-300">
            {error}{' '}
            <button type="button" className={button} onClick={load}>
              Retry
            </button>
          </div>
        )}
        {!data && !error && <p>Loading Creator Studio…</p>}
        {data && !data.isCreator && (
          <section className="border border-gray-800 p-6 space-y-4">
            <h2 className="text-xl">Enable Creator Mode</h2>
            <p className="text-gray-400">
              Unlock creator profile modules and content management. Staging patrons use synthetic enroll only — no
              real-money checkout.
            </p>
            <button type="button" className={button} disabled={busy} onClick={activate}>
              {busy ? 'Activating…' : 'Activate Creator Mode'}
            </button>
          </section>
        )}
        {data?.isCreator && (
          <>
            <div className="flex flex-wrap gap-3">
              <button type="button" className={button} onClick={onCreate}>
                Create content
              </button>
              <button type="button" className={button} onClick={onProfileStudio}>
                Profile Studio modules
              </button>
              <button type="button" className={button} onClick={onTiers}>
                Patron tiers & benefits
              </button>
            </div>

            <section className="border border-gray-800 p-5 space-y-3" data-testid="creator-analytics-panel">
              <h2 className="text-lg font-bold">Studio pulse</h2>
              <p className="text-xs text-gray-500">
                Live counts from your account — not revenue analytics. Testnet tips are experimental only.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                <div className="border border-white/10 rounded p-3">
                  <p className="text-gray-500 text-[10px] uppercase">Followers</p>
                  <p className="text-xl font-bold text-[#39FF14]">{data.audience.followers}</p>
                </div>
                <div className="border border-white/10 rounded p-3">
                  <p className="text-gray-500 text-[10px] uppercase">Following</p>
                  <p className="text-xl font-bold">{data.audience.following}</p>
                </div>
                <div className="border border-white/10 rounded p-3">
                  <p className="text-gray-500 text-[10px] uppercase">Drafts</p>
                  <p className="text-xl font-bold">{data.contentCounts?.draft ?? 0}</p>
                </div>
                <div className="border border-white/10 rounded p-3">
                  <p className="text-gray-500 text-[10px] uppercase">Scheduled</p>
                  <p className="text-xl font-bold">{data.scheduledCount ?? 0}</p>
                </div>
              </div>
              {data.engagement && (
                <p className="text-xs text-cyan-200/90">
                  Confirmed Sepolia test tips: <strong>{data.engagement.confirmedTips}</strong> (
                  {data.engagement.confirmedTipGross} gross) — not cash revenue.
                </p>
              )}
            </section>

            <section className="border border-gray-800 p-5 space-y-3" data-testid="creator-audience-panel">
              <h2 className="text-lg font-bold">Audience overview</h2>
              <p>
                {data.audience.followers} followers · {data.audience.following} following
              </p>
              {data.patrons?.authorityEnabled && (
                <p className="text-sm text-amber-200">
                  Active patrons (staging synthetic): <strong>{data.patrons.active}</strong>
                  {(data.patrons.byStatus || []).map((row: { _id: string; count: number }) => (
                    <span key={row._id} className="text-gray-500 ml-2">
                      {row._id}: {row.count}
                    </span>
                  ))}
                </p>
              )}
              <p className="text-xs text-gray-500">Reach and impression analytics are not available — counts are live from your account.</p>
            </section>

            <section className="border border-[#39FF14]/30 p-5 space-y-3">
              <h2 className="text-lg font-bold">Patron tiers</h2>
              {!data.subscriptionTiers?.length && (
                <p className="text-sm text-gray-400">No tiers yet — configure draft tiers for staging patron UX.</p>
              )}
              <ul className="space-y-2">
                {(data.subscriptionTiers || []).map((tier: any) => (
                  <li key={tier.id} className="text-sm border border-white/10 rounded p-3">
                    <strong>{tier.name}</strong> · ${tier.price}/mo list ·{' '}
                    {tier.isActive ? 'Active' : 'Hidden'}
                    <p className="text-xs text-gray-500 mt-1">{tier.description}</p>
                  </li>
                ))}
              </ul>
              <button type="button" className={button} onClick={onTiers}>
                Edit tiers in Profile Studio
              </button>
            </section>

            <section className="border border-gray-800 p-5 space-y-3" data-testid="creator-collections-panel">
              <h2 className="text-lg font-bold">Collections & albums</h2>
              <p className="text-xs text-gray-500">
                Group images and videos under one cover and Drip. Each item keeps its own authorization.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  aria-label="Collection title"
                  placeholder="Album title"
                  value={collectionDraft.title}
                  onChange={e => setCollectionDraft(current => ({ ...current, title: e.target.value }))}
                  className="flex-1 min-w-[140px] bg-black border border-gray-700 rounded p-2 text-sm"
                />
                <select
                  aria-label="Collection visibility"
                  value={collectionDraft.visibility}
                  onChange={e => setCollectionDraft(current => ({ ...current, visibility: e.target.value }))}
                  className="bg-black border border-gray-700 rounded p-2 text-xs"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers</option>
                  <option value="subscribers">Patrons</option>
                  <option value="ppv">PPV</option>
                  <option value="faction">Faction</option>
                </select>
                <button type="button" className={button} disabled={busy} onClick={createCollection}>
                  New collection
                </button>
              </div>
              {!collections.length && <p className="text-sm text-gray-400">No collections yet.</p>}
              <ul className="space-y-2">
                {collections.map((col: StudioCollection) => (
                  <li key={col._id} className="text-sm border border-white/10 rounded p-3 flex flex-wrap justify-between gap-2">
                    <span>
                      <strong>{col.title}</strong> · {col.status} · {visibilityLabel[col.visibility || 'public'] || col.visibility}
                      {col.postIds?.length ? ` · ${col.postIds.length} items` : ''}
                      {col.scheduleStatus === 'scheduled' && col.scheduledFor
                        ? ` · scheduled ${new Date(col.scheduledFor).toLocaleString()}`
                        : ''}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="text-xs text-[#39FF14]"
                        onClick={() => setCollectionFilter(col._id)}
                      >
                        Filter
                      </button>
                      <button
                        type="button"
                        className="text-xs text-cyan-300"
                        onClick={() => openCollectionEditor(col)}
                      >
                        Manage
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {collectionFilter !== 'all' && (
                <button type="button" className="text-xs text-gray-400" onClick={() => setCollectionFilter('all')}>
                  Clear collection filter
                </button>
              )}
            </section>

            <section className="border border-gray-800 p-5 space-y-3">
              <h2 className="text-lg font-bold">Content library</h2>
              <div className="flex flex-wrap gap-2 text-xs">
                {(data.visibilityCounts || []).map((row: { _id: string; count: number }) => (
                  <span key={row._id} className="profile-chip">
                    {visibilityLabel[row._id] || row._id}: {row.count}
                  </span>
                ))}
                {data.scheduledCount > 0 && (
                  <span className="profile-chip">Scheduled: {data.scheduledCount}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                <label className="text-xs text-gray-400">
                  Status
                  <select
                    className="ml-2 bg-black border border-gray-700 rounded p-2"
                    value={contentFilter}
                    onChange={e => setContentFilter(e.target.value as typeof contentFilter)}
                  >
                    <option value="all">All</option>
                    <option value="draft">Drafts</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
                <label className="text-xs text-gray-400">
                  Visibility
                  <select
                    className="ml-2 bg-black border border-gray-700 rounded p-2"
                    value={visibilityFilter}
                    onChange={e => setVisibilityFilter(e.target.value)}
                  >
                    <option value="all">All audiences</option>
                    <option value="public">Public</option>
                    <option value="followers">Followers</option>
                    <option value="subscribers">Patrons</option>
                    <option value="ppv">PPV</option>
                    <option value="faction">Faction</option>
                  </select>
                </label>
                <label className="text-xs text-gray-400">
                  Preview as
                  <select
                    className="ml-2 bg-black border border-gray-700 rounded p-2"
                    value={previewLens}
                    onChange={e => setPreviewLens(e.target.value as ProfileViewerState)}
                    data-testid="creator-preview-lens"
                  >
                    {VIEWER_STATE_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>
                        {opt.emoji} {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="text-[10px] text-gray-500">
                Preview lens filters the list for planning — server enforcement stays authoritative on publish.
              </p>
              {!filteredPosts.length && <p className="text-gray-400">No posts match these filters.</p>}
              {filteredPosts.map((post: StudioPost) => (
                <article
                  key={post._id}
                  data-post-id={post._id}
                  className="border-t border-gray-800 py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="break-words">
                      {post.title || post.content?.slice(0, 120) || 'Untitled content'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {post.type} · {post.status} · {visibilityLabel[post.visibility || 'public'] || post.visibility}
                      {post.dripStyleId ? ` · drip ${post.dripStyleId}` : ''}
                      {post.scheduledFor ? ` · scheduled ${new Date(post.scheduledFor).toLocaleString()}` : ''}
                      {post.moderationState === 'removed' ? ' · Removed by moderation' : ''}
                    </p>
                  </div>
                  {(post.scheduleStatus === 'scheduled' || post.scheduledFor) && (
                    <button
                      type="button"
                      className={button}
                      disabled={busy}
                      onClick={() => cancelPostSchedule(post._id)}
                    >
                      Cancel schedule
                    </button>
                  )}
                  <button
                    type="button"
                    className={button}
                    disabled={busyPostId === post._id || post.moderationState === 'removed' || post.isNSFW}
                    onClick={() =>
                      setEditing({
                        ...post,
                        scheduleLocal: post.scheduledFor
                          ? new Date(post.scheduledFor).toISOString().slice(0, 16)
                          : '',
                      } as StudioPost & { scheduleLocal?: string })
                    }
                  >
                    Quick edit
                  </button>
                  {onEditInComposer && (
                    <button
                      type="button"
                      className={button}
                      disabled={busyPostId === post._id || post.moderationState === 'removed' || post.isNSFW}
                      onClick={() => onEditInComposer(post._id)}
                    >
                      Composer
                    </button>
                  )}
                  <button
                    type="button"
                    className={button}
                    data-testid="creator-status-toggle"
                    disabled={busyPostId === post._id || post.moderationState === 'removed' || post.isNSFW}
                    onClick={() =>
                      void setPostStatus(
                        post._id,
                        post.status === 'published' ? 'archived' : 'published',
                      )
                    }
                  >
                    {post.status === 'published' ? 'Archive' : 'Publish'}
                  </button>
                </article>
              ))}
            </section>

            {editing && (
              <section className="border border-gray-700 p-5 space-y-3" data-testid="creator-edit-post-panel">
                <h2>Edit content</h2>
                <label className="block">
                  Title
                  <input
                    aria-label="Content title"
                    maxLength={200}
                    value={editing.title || ''}
                    onChange={e => setEditing({ ...editing, title: e.target.value })}
                    className="block w-full bg-black border border-gray-700 p-3 mt-2"
                  />
                </label>
                <label className="block">
                  Text
                  <textarea
                    aria-label="Content text"
                    maxLength={5000}
                    value={editing.content || ''}
                    onChange={e => setEditing({ ...editing, content: e.target.value })}
                    className="block w-full bg-black border border-gray-700 p-3 mt-2 min-h-[120px]"
                  />
                </label>
                <label className="block text-xs text-gray-400">
                  Audience
                  <select
                    className="block w-full mt-2 bg-black border border-gray-700 p-3"
                    value={editing.visibility || 'public'}
                    onChange={e => setEditing({ ...editing, visibility: e.target.value })}
                  >
                    <option value="public">Public</option>
                    <option value="followers">Followers</option>
                    <option value="subscribers">Patrons</option>
                    <option value="ppv">PPV</option>
                    <option value="faction">Faction</option>
                  </select>
                </label>
                <label className="block text-xs text-gray-400">
                  Collection
                  <select
                    className="block w-full mt-2 bg-black border border-gray-700 p-3"
                    value={editing.collectionId || ''}
                    onChange={e =>
                      setEditing({ ...editing, collectionId: e.target.value || null })
                    }
                  >
                    <option value="">None</option>
                    {collections.map(col => (
                      <option key={col._id} value={col._id}>
                        {col.title}
                      </option>
                    ))}
                  </select>
                </label>
                <DripStylePicker
                  value={editing.dripStyleId ?? null}
                  onChange={id => setEditing({ ...editing, dripStyleId: id })}
                  mediaFingerprint={editing.content || editing.title || ''}
                />
                <label className="block text-xs text-gray-400">
                  Reschedule (local time)
                  <input
                    type="datetime-local"
                    className="block w-full mt-2 bg-black border border-gray-700 p-3"
                    value={(editing as StudioPost & { scheduleLocal?: string }).scheduleLocal || ''}
                    onChange={e =>
                      setEditing({ ...editing, scheduleLocal: e.target.value } as StudioPost & {
                        scheduleLocal?: string;
                      })
                    }
                  />
                </label>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={button} disabled={busy} onClick={saveContent}>
                    Save content
                  </button>
                  <button type="button" className={button} disabled={busy} onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                </div>
              </section>
            )}

            {editingCollection && (
              <section className="border border-cyan-500/40 p-5 space-y-3" data-testid="creator-edit-collection-panel">
                <h2>Manage collection</h2>
                <label className="block">
                  Title
                  <input
                    className="block w-full bg-black border border-gray-700 p-3 mt-2"
                    value={editingCollection.title}
                    onChange={e =>
                      setEditingCollection({ ...editingCollection, title: e.target.value })
                    }
                  />
                </label>
                <label className="block">
                  Description
                  <textarea
                    className="block w-full bg-black border border-gray-700 p-3 mt-2 min-h-[80px]"
                    value={editingCollection.description || ''}
                    onChange={e =>
                      setEditingCollection({ ...editingCollection, description: e.target.value })
                    }
                  />
                </label>
                <label className="block text-xs text-gray-400">
                  Cover image URL
                  <input
                    className="block w-full mt-2 bg-black border border-gray-700 p-3 text-sm"
                    value={editingCollection.coverUrl || ''}
                    onChange={e =>
                      setEditingCollection({ ...editingCollection, coverUrl: e.target.value })
                    }
                  />
                </label>
                <label className="block text-xs text-gray-400">
                  Visibility
                  <select
                    className="block w-full mt-2 bg-black border border-gray-700 p-3"
                    value={editingCollection.visibility || 'public'}
                    onChange={e =>
                      setEditingCollection({ ...editingCollection, visibility: e.target.value })
                    }
                  >
                    <option value="public">Public</option>
                    <option value="followers">Followers</option>
                    <option value="subscribers">Patrons</option>
                    <option value="ppv">PPV</option>
                    <option value="faction">Faction</option>
                  </select>
                </label>
                <DripStylePicker
                  value={editingCollection.dripStyleId ?? null}
                  onChange={id => setEditingCollection({ ...editingCollection, dripStyleId: id })}
                  mediaFingerprint={editingCollection.coverUrl || editingCollection.title}
                />
                <label className="block text-xs text-gray-400">
                  Schedule collection (optional)
                  <input
                    type="datetime-local"
                    className="block w-full mt-2 bg-black border border-gray-700 p-3"
                    value={
                      editingCollection.scheduledFor
                        ? new Date(editingCollection.scheduledFor).toISOString().slice(0, 16)
                        : ''
                    }
                    onChange={e =>
                      setEditingCollection({
                        ...editingCollection,
                        scheduledFor: e.target.value ? new Date(e.target.value).toISOString() : undefined,
                        scheduleStatus: e.target.value ? 'scheduled' : 'none',
                      })
                    }
                  />
                </label>
                <label className="block text-xs text-gray-400">
                  Cover from library post
                  <select
                    className="block w-full mt-2 bg-black border border-gray-700 p-3 text-sm"
                    value=""
                    onChange={e => {
                      const postId = e.target.value;
                      if (!postId) return;
                      const post = (data?.posts || []).find((p: StudioPost) => p._id === postId) as StudioPost & {
                        thumbnailUrl?: string;
                        mediaUrl?: string;
                      };
                      const cover = post?.thumbnailUrl || post?.mediaUrl;
                      if (cover) {
                        setEditingCollection({
                          ...editingCollection,
                          coverUrl: cover,
                          coverThumbnailUrl: post?.thumbnailUrl || cover,
                        });
                      }
                    }}
                  >
                    <option value="">Select a post thumbnail…</option>
                    {(data?.posts || []).map((post: StudioPost & { thumbnailUrl?: string; mediaUrl?: string }) => {
                      if (post.isNSFW || post.moderationState === 'removed') return null;
                      const thumb = post.thumbnailUrl || post.mediaUrl;
                      if (!thumb) return null;
                      return (
                        <option key={post._id} value={post._id}>
                          {post.title || post.content?.slice(0, 40) || 'Untitled'}
                        </option>
                      );
                    })}
                  </select>
                </label>
                <fieldset className="border border-white/10 rounded p-3 max-h-48 overflow-y-auto">
                  <legend className="text-xs text-gray-400 px-1">Posts in album</legend>
                  {(data?.posts || []).map((post: StudioPost) => {
                    if (post.isNSFW || post.moderationState === 'removed') return null;
                    const id = post._id;
                    const checked = collectionPostIds.includes(id);
                    return (
                      <label key={id} className="flex gap-2 text-sm py-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setCollectionPostIds(current =>
                              checked ? current.filter(x => x !== id) : [...current, id],
                            )
                          }
                        />
                        <span className="truncate">
                          {post.title || post.content?.slice(0, 60) || 'Untitled'}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    className={button}
                    disabled={busy}
                    onClick={async () => {
                      if (!editingCollection) return;
                      setBusy(true);
                      setError('');
                      try {
                        await api.put(`/creator/collections/${editingCollection._id}`, {
                          title: editingCollection.title,
                          description: editingCollection.description || '',
                          visibility: editingCollection.visibility,
                          status: 'published',
                          coverUrl: editingCollection.coverUrl || '',
                          coverThumbnailUrl: editingCollection.coverThumbnailUrl || '',
                          dripStyleId: editingCollection.dripStyleId ?? null,
                          postIds: collectionPostIds,
                          scheduledFor: editingCollection.scheduledFor,
                          scheduleStatus: editingCollection.scheduleStatus,
                        });
                        setEditingCollection(null);
                        setCollectionPostIds([]);
                        await load();
                      } catch (e: any) {
                        setError(e.response?.data?.message || 'Collection could not be published.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Save & publish album
                  </button>
                  <button type="button" className={button} disabled={busy} onClick={saveCollection}>
                    Save collection
                  </button>
                  <button
                    type="button"
                    className={button}
                    disabled={busy}
                    onClick={() => {
                      setEditingCollection(null);
                      setCollectionPostIds([]);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </section>
            )}

            <RewardsGlossaryStrip className="mb-2" />

            <section className="border border-amber-500/30 p-5 space-y-2">
              <h2 className="text-lg font-bold">Monetization settings</h2>
              <p>Base Sepolia testnet only. Test tokens have no monetary value.</p>
              <p className="text-sm text-gray-400">
                Tipping:{' '}
                {data.monetization.paymentExecutionEnabled ? 'Ready on testnet' : 'Unavailable until verified testnet configuration is enabled'}
                . Patrons:{' '}
                {data.monetization.membershipsAvailable
                  ? 'Staging synthetic enroll only (no card checkout).'
                  : 'Unavailable in this environment.'}
              </p>
              <p className="text-xs break-all text-gray-500">
                Receipt wallet: {data.monetization.wallet || 'Connect and verify a wallet in the navigation bar'}
              </p>
              <p className="text-xs text-gray-500">
                Confirmed testnet tips: {data.engagement?.confirmedTips ?? 0} (gross{' '}
                {data.engagement?.confirmedTipGross ?? '0'} USDC)
              </p>
            </section>

            <section className="border border-gray-800 p-5 space-y-3" aria-labelledby="creator-testnet-earnings">
              <h2 id="creator-testnet-earnings" className="text-lg font-bold">
                Testnet tip earnings
              </h2>
              <p className="text-xs text-amber-300">
                Confirmed receipts from Base Sepolia USDC tips. Not mainnet; not withdrawable cash.
              </p>
              <CreatorDashboard isCreator userToken={localStorage.getItem('cdToken') || ''} />
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default CreatorStudio;