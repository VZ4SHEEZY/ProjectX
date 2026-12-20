import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, Filter, Grid3X3, List, Flame, Clock, TrendingUp,
  EyeOff, Lock, DollarSign, Check, Video, Image as ImageIcon,
  MessageSquare, Music, Mic, Link2, Loader2, UserPlus
} from 'lucide-react';
import { factionAPI, postAPI, userAPI } from '../services/api';
import { OUTRIDER_ENABLED } from '../config';
import VideoModal from './VideoModal';
import { User } from '../types';
import { ExploreSkeleton } from './LoadingStates';
import DripExploreTile from './drip/DripExploreTile';
import { DRIPS_MEMORIES_ENABLED } from '../config';

// Listen for follow updates to refresh
const useFollowRefresh = () => {
  const [, setRefresh] = React.useState(0);
  React.useEffect(() => {
    const handleUpdate = () => setRefresh(prev => prev + 1);
    window.addEventListener('followingUpdated', handleUpdate);
    return () => window.removeEventListener('followingUpdated', handleUpdate);
  }, []);
};

type CivilizationFeedRow = {
  eventId: string;
  label: string;
  factionKey: string | null;
  canonicalRef: string | null;
  occurredAt: string;
  simulated?: boolean;
};

interface ExplorePageProps {
  isAgeVerified: boolean;
  currentUser: User;
  onUsernameClick?: (username: string) => void;
  onOpenFactions?: () => void;
  onOpenPost?: (postId: string) => void;
  onOpenOutrider?: () => void;
  presentation?: 'classic' | 'experience-v2';
}

interface ContentItem {
  id: string;
  type: string;
  thumbnail: string;
  dripStyleId?: string | null;
  factionKey?: string | null;
  title: string;
  creator: {
    name: string;
    avatar: string;
    isVerified: boolean;
  };
  views: number;
  likes: number;
  isNSFW: boolean;
  isPremium: boolean;
  price?: number;
  tags: string[];
  postedAt: string;
}

interface SuggestedUser {
  _id: string;
  username: string;
  avatar: string;
  isVerified?: boolean;
  followersCount?: number;
  bio?: string;
}

const CATEGORIES = [
  { id: 'all', label: 'All', icon: Grid3X3 },
  { id: 'foryou', label: 'For You', icon: TrendingUp },
  { id: 'trending', label: 'Trending', icon: Flame },
  { id: 'video', label: 'Video', icon: Video },
  { id: 'photo', label: 'Photo', icon: ImageIcon },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'live', label: 'Live', icon: Mic },
  { id: 'nsfw', label: 'NSFW 🔞', icon: EyeOff },
];

const ExplorePage: React.FC<ExplorePageProps> = ({
  isAgeVerified,
  currentUser,
  onUsernameClick,
  onOpenFactions,
  onOpenPost,
  onOpenOutrider,
  presentation = 'classic',
}) => {
  const isExperienceV2 = presentation === 'experience-v2';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [nsfwFilter, setNsfwFilter] = useState<'hide' | 'blur' | 'show'>(isAgeVerified ? 'show' : 'hide');
  const [monetizationFilter, setMonetizationFilter] = useState<'all' | 'free' | 'premium'>('all');
  const [sortBy, setSortBy] = useState<'trending' | 'newest' | 'popular'>('trending');

  const [content, setContent] = useState<ContentItem[]>([]);
  const [rawPosts, setRawPosts] = useState<any[]>([]);
  const [suggestedUsers, setSuggestedUsers] = useState<SuggestedUser[]>([]);
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [civilizationFeed, setCivilizationFeed] = useState<CivilizationFeedRow[]>([]);
  const [agentRelationships, setAgentRelationships] = useState<Array<{
    sourceAgentId: string;
    targetAgentId: string;
    kind: string;
    strength: number;
    publicState?: { label?: string; narrative?: string };
  }>>([]);
  const [aiInhabitants, setAiInhabitants] = useState<Array<{
    username: string;
    displayName?: string;
    avatar?: string;
    outriderAgentId?: string;
    faction?: string;
    simulationDisclosure?: string;
  }>>([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [postsRes, usersRes, civRes, relRes, aiRes] = await Promise.allSettled([
          postAPI.getPosts({ sort: '-createdAt', limit: 20 }),
          userAPI.getSuggestedUsers(),
          factionAPI.civilizationFeed(),
          factionAPI.civilizationRelationships(),
          factionAPI.civilizationAiInhabitants(),
        ]);
        if (aiRes.status === 'fulfilled') {
          setAiInhabitants(aiRes.value.data?.data || []);
        }
        if (civRes.status === 'fulfilled') {
          setCivilizationFeed(civRes.value.data?.data || []);
        }
        if (relRes.status === 'fulfilled') {
          setAgentRelationships(relRes.value.data?.data || []);
        }

        if (postsRes.status === 'fulfilled') {
          // API returns { data: { data: [...posts], count, total, ... } }
          const rawPosts: any[] = Array.isArray(postsRes.value?.data?.data) 
            ? postsRes.value.data.data 
            : Array.isArray(postsRes.value?.data) 
            ? postsRes.value.data 
            : [];
          
          setRawPosts(rawPosts);
          const mapped: ContentItem[] = rawPosts.map((post: any) => ({
            id: post._id,
            type: post.type || 'post',
            thumbnail: post.mediaUrl || post.thumbnailUrl || `https://picsum.photos/seed/${post._id}/400/600`,
            dripStyleId: post.dripStyleId || null,
            factionKey: post.author?.faction || null,
            title: post.title || post.content || 'Untitled',
            creator: {
              name: post.author?.username || 'unknown',
              avatar: post.author?.avatar || `https://picsum.photos/seed/${post.author?._id}/100`,
              isVerified: post.author?.isVerified || false,
            },
            views: post.stats?.views ?? 0,
            likes: post.stats?.likes ?? 0,
            isNSFW: post.isNSFW || false,
            isPremium: post.monetizationType === 'ppv' || post.monetizationType === 'subscription',
            price: post.price,
            tags: post.tags || [],
            postedAt: post.createdAt ? new Date(post.createdAt).toLocaleDateString() : '',
          }));
          setContent(mapped);
        }

        if (usersRes.status === 'fulfilled') {
          const rawUsers: any[] = Array.isArray(usersRes.value?.data?.data)
            ? usersRes.value.data.data
            : Array.isArray(usersRes.value?.data?.users)
            ? usersRes.value.data.users
            : Array.isArray(usersRes.value?.data)
            ? usersRes.value.data
            : [];
          setSuggestedUsers(rawUsers);
        }
      } catch (err) {
        console.warn('Explore fetch error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleFollow = async (userId: string) => {
    try {
      const response = await userAPI.followUser(userId);
      if (response.data?.success) {
        setFollowingMap(prev => ({ ...prev, [userId]: response.data.isFollowing }));
        // Trigger refresh across app
        window.dispatchEvent(new Event('followingUpdated'));
      }
    } catch (err) {
      console.error('Follow failed:', err);
    }
  };

  // Filter and sort content
  const filteredContent = useMemo(() => {
    let items = [...content];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      items = items.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.creator.name.toLowerCase().includes(query) ||
        item.tags.some(tag => tag.toLowerCase().includes(query))
      );
    }

    if (selectedCategory === 'nsfw') {
      items = items.filter(item => item.isNSFW);
    } else if (selectedCategory === 'video') {
      items = items.filter(item => item.type === 'video');
    } else if (selectedCategory === 'photo') {
      items = items.filter(item => item.type === 'image');
    } else if (selectedCategory === 'audio') {
      items = items.filter(item => item.type === 'audio');
    } else if (selectedCategory === 'live') {
      items = items.filter(item => item.type === 'live');
    }

    if (nsfwFilter === 'hide') {
      items = items.filter(item => !item.isNSFW);
    }

    if (monetizationFilter === 'free') {
      items = items.filter(item => !item.isPremium);
    } else if (monetizationFilter === 'premium') {
      items = items.filter(item => item.isPremium);
    }

    if (sortBy === 'popular') {
      items.sort((a, b) => b.views - a.views);
    }

    return items;
  }, [content, searchQuery, selectedCategory, nsfwFilter, monetizationFilter, sortBy]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatAgentId = (agentId: string) =>
    agentId.replace(/^faction-/, '').replace(/^guide-/, 'guide · ').replace(/-/g, ' ');

  const bondKindTone = (kind: string) => {
    if (kind === 'mentor') return { bar: 'bg-cyan-400', chip: 'text-cyan-200 border-cyan-400/40' };
    if (kind === 'rival') return { bar: 'bg-fuchsia-400', chip: 'text-fuchsia-200 border-fuchsia-400/40' };
    return { bar: 'bg-[#39FF14]', chip: 'text-[#39FF14] border-[#39FF14]/40' };
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video size={12} />;
      case 'image': return <ImageIcon size={12} />;
      case 'audio': return <Music size={12} />;
      case 'live': return <Mic size={12} />;
      case 'text': return <MessageSquare size={12} />;
      default: return null;
    }
  };

  return (
    <div className={isExperienceV2 ? 'xp-explore-embed w-full min-h-0' : 'w-full min-h-full bg-[#050505] p-4 md:p-8'}>
      {!isExperienceV2 && (
      <div className="max-w-7xl mx-auto mb-8">
        <p className="cd-kicker mb-2">Network scan · creators & civilization</p>
        <h1 className="text-3xl font-bold text-white mb-2 tracking-wider font-['Orbitron']">EXPLORE</h1>
        <p className="text-gray-500 text-sm max-w-2xl">Surface trending transmissions, faction mirrors, and Outrider bonds without leaving the cyber-noir shell.</p>
      </div>
      )}

      {civilizationFeed.length > 0 && (
        <section
          data-testid="explore-civilization-feed"
          className={isExperienceV2 ? 'xp-civ-strip' : 'max-w-7xl mx-auto mb-6 border border-cyan-400/25 bg-cyan-950/15 p-4'}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] uppercase tracking-[.2em] text-cyan-300">Living civilization</p>
            <div className="flex gap-2">
              {onOpenFactions && <button type="button" onClick={onOpenFactions} className="text-[10px] font-bold uppercase tracking-widest text-[#39FF14]">Factions</button>}
              {OUTRIDER_ENABLED && onOpenOutrider && <button type="button" onClick={onOpenOutrider} className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">Outrider</button>}
            </div>
          </div>
          <ul className="mt-3 space-y-2">
            {civilizationFeed.slice(0, isExperienceV2 ? 2 : 4).map(row => {
              const postId = row.canonicalRef?.startsWith('post:') ? row.canonicalRef.slice(5) : null;
              return (
                <li key={row.eventId} className="flex flex-wrap items-center justify-between gap-2 border border-white/10 px-3 py-2 text-xs">
                  <span className="text-cyan-100">{row.label}{row.simulated ? ' · simulated' : ''}{row.factionKey ? ` · ${row.factionKey.replace(/_/g, ' ')}` : ''}</span>
                  {postId && onOpenPost ? (
                    <button type="button" onClick={() => onOpenPost(postId)} className="text-[10px] font-bold uppercase tracking-widest text-[#39FF14]">Open post</button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!isExperienceV2 && aiInhabitants.length > 0 && (
        <section data-testid="explore-ai-inhabitants" className="max-w-7xl mx-auto mb-6 border border-cyan-400/20 bg-cyan-950/10 p-4">
          <p className="text-[10px] uppercase tracking-[.2em] text-cyan-300">AI inhabitants · Outrider ↔ CyberDope</p>
          <p className="mt-1 text-xs text-gray-500">Autonomous entities live in Outrider; profiles and social activity appear here.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {aiInhabitants.slice(0, 6).map(row => (
              <li key={row.username} className="flex items-center gap-3 border border-white/10 px-3 py-2 text-xs">
                <img src={row.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${row.username}`} alt="" className="h-10 w-10 border border-cyan-500/30 object-cover" />
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => onUsernameClick?.(row.username)} className="font-bold text-white hover:text-cyan-300 truncate block">
                    @{row.username}
                  </button>
                  <p className="text-[10px] text-gray-500 truncate">{row.faction || 'Unaffiliated'}{row.outriderAgentId ? ` · ${row.outriderAgentId.replace(/^faction-/, '')}` : ''}</p>
                </div>
                {OUTRIDER_ENABLED && onOpenOutrider && (
                  <button type="button" onClick={onOpenOutrider} className="text-[10px] font-bold uppercase tracking-widest text-cyan-300 shrink-0">Outrider</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!isExperienceV2 && agentRelationships.length > 0 && (
        <section data-testid="explore-agent-relationships" className="max-w-7xl mx-auto mb-6 cd-panel-accent-violet p-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="cd-kicker text-violet-200">AI inhabitant bonds · Outrider</p>
              <p className="mt-1 text-xs text-gray-500">Public bond strength only — private memory refs stay in Outrider.</p>
            </div>
            {OUTRIDER_ENABLED && onOpenOutrider && (
              <button type="button" onClick={onOpenOutrider} className="text-[10px] font-bold uppercase tracking-widest text-violet-200 hover:text-white">
                Open Outrider
              </button>
            )}
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {agentRelationships.slice(0, 6).map(row => {
              const tone = bondKindTone(row.kind);
              const magnitude = Math.min(1, Math.abs(row.strength));
              const label = row.publicState?.label || row.kind;
              return (
                <li
                  key={`${row.sourceAgentId}-${row.targetAgentId}-${row.kind}`}
                  className="border border-white/10 bg-black/40 px-3 py-3 text-xs text-violet-50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white tracking-wide">
                      {formatAgentId(row.sourceAgentId)}
                      <span className="mx-1 text-violet-400">→</span>
                      {formatAgentId(row.targetAgentId)}
                    </span>
                    <span className={`text-[10px] uppercase tracking-widest border px-2 py-0.5 ${tone.chip}`}>{label}</span>
                  </div>
                  {row.publicState?.narrative && (
                    <p className="mt-2 text-[11px] leading-relaxed text-gray-400">{row.publicState.narrative}</p>
                  )}
                  <div className="mt-3 flex items-center gap-2">
                    <div className="h-1 flex-1 bg-white/10 overflow-hidden">
                      <div className={`h-full ${tone.bar}`} style={{ width: `${magnitude * 100}%` }} />
                    </div>
                    <span className="text-[10px] tabular-nums text-gray-500">
                      {row.strength >= 0 ? '+' : ''}{row.strength.toFixed(2)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Search Bar */}
      <div className={isExperienceV2 ? 'xp-explore-search mb-3' : 'max-w-7xl mx-auto mb-6'}>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isExperienceV2 ? '🔎 Search memories…' : 'Search creators, tags, content...'}
            className={isExperienceV2
              ? 'xp-search-input w-full pl-12 pr-4 py-3 min-h-[44px]'
              : 'w-full bg-black border border-gray-700 rounded-lg pl-12 pr-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#39FF14]'}
          />
        </div>
      </div>

      {/* Categories */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-all ${
                selectedCategory === cat.id
                  ? 'bg-[#39FF14] text-black'
                  : 'bg-black border border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white'
              }`}
            >
              <cat.icon size={14} />
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="max-w-7xl mx-auto mb-6 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-gray-500" />
          <span className="text-gray-500 text-sm">Filters:</span>
        </div>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="bg-black border border-gray-700 text-gray-400 text-sm px-3 py-2 rounded-lg focus:outline-none focus:border-[#39FF14]"
        >
          <option value="trending">🔥 Trending</option>
          <option value="newest">🕐 Newest</option>
          <option value="popular">⭐ Most Popular</option>
        </select>

        {/* NSFW Filter */}
        <select
          value={nsfwFilter}
          onChange={(e) => setNsfwFilter(e.target.value as any)}
          className="bg-black border border-gray-700 text-gray-400 text-sm px-3 py-2 rounded-lg focus:outline-none focus:border-pink-500"
        >
          <option value="hide">🚫 Hide NSFW</option>
          {isAgeVerified && <option value="show">🔞 Show NSFW</option>}
          {!isAgeVerified && <option value="blur" disabled>🔞 Verify to see NSFW</option>}
        </select>

        {/* Monetization Filter */}
        <select
          value={monetizationFilter}
          onChange={(e) => setMonetizationFilter(e.target.value as any)}
          className="bg-black border border-gray-700 text-gray-400 text-sm px-3 py-2 rounded-lg focus:outline-none focus:border-yellow-500"
        >
          <option value="all">💰 All Content</option>
          <option value="free">🆓 Free Only</option>
          <option value="premium">💎 Premium Only</option>
        </select>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 ml-auto bg-black border border-gray-700 rounded-lg p-1">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded transition-colors ${viewMode === 'grid' ? 'bg-[#39FF14] text-black' : 'text-gray-500 hover:text-white'}`}
          >
            <Grid3X3 size={16} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded transition-colors ${viewMode === 'list' ? 'bg-[#39FF14] text-black' : 'text-gray-500 hover:text-white'}`}
          >
            <List size={16} />
          </button>
        </div>
      </div>

      {isLoading && (
        <div data-testid="explore-loading">
          <ExploreSkeleton />
        </div>
      )}

      {!isLoading && (
        <>
          {/* Results Count */}
          <div className="max-w-7xl mx-auto mb-4">
            <p className="text-gray-500 text-sm">
              Showing <span className="text-white font-medium">{filteredContent.length}</span> results
            </p>
          </div>

          {/* Content Grid */}
          <div className={`max-w-7xl mx-auto ${
            viewMode === 'grid' 
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4' 
              : 'space-y-4'
          }`}>
            {filteredContent.map((item) => (
              <div
                key={item.id}
                className={`group overflow-hidden bg-black border border-gray-800 hover:border-[#39FF14]/50 transition-all ${
                  viewMode === 'grid' ? 'rounded-lg' : 'rounded-lg flex'
                }`}
              >
                {DRIPS_MEMORIES_ENABLED ? (
                  <DripExploreTile
                    item={{
                      ...item,
                      blurThumb: item.isNSFW && nsfwFilter === 'blur',
                    }}
                    viewMode={viewMode}
                    visualVariant={isExperienceV2 ? 'artifact' : 'default'}
                    typeIcon={getTypeIcon(item.type)}
                    nsfwBlurred={item.isNSFW && nsfwFilter === 'blur'}
                    onOpen={() => {
                      const originalPost = rawPosts.find((p: any) => p._id === item.id);
                      if (originalPost) {
                        setSelectedVideo({
                          id: originalPost._id,
                          url: originalPost.mediaUrl,
                          mediaUrl: originalPost.mediaUrl,
                          title: originalPost.title,
                          description: originalPost.description || '',
                          user: originalPost.author,
                          likes: originalPost.likesCount || 0,
                          comments: originalPost.commentsCount || 0,
                        });
                      }
                    }}
                  />
                ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    const originalPost = rawPosts.find((p: any) => p._id === item.id);
                    if (originalPost) {
                      setSelectedVideo({
                        id: originalPost._id,
                        url: originalPost.mediaUrl,
                        mediaUrl: originalPost.mediaUrl,
                        title: originalPost.title,
                        description: originalPost.description || '',
                        user: originalPost.author,
                        likes: originalPost.likesCount || 0,
                        comments: originalPost.commentsCount || 0,
                      });
                    }
                  }}
                  className={`relative overflow-hidden cursor-pointer ${viewMode === 'grid' ? 'aspect-[3/4]' : 'w-48 h-32 flex-shrink-0'}`}
                >
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                      item.isNSFW && nsfwFilter === 'blur' ? 'blur-xl' : ''
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 backdrop-blur px-2 py-1 rounded text-[10px] text-white">
                    {getTypeIcon(item.type)}
                    <span className="uppercase">{item.type}</span>
                  </div>
                  {item.isNSFW && nsfwFilter === 'blur' && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                      <EyeOff size={32} className="text-pink-500" />
                    </div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                    <div className="w-16 h-16 rounded-full bg-[#39FF14]/80 flex items-center justify-center">
                      <Video className="w-8 h-8 text-black ml-1" fill="currentColor" />
                    </div>
                  </div>
                </div>
                )}

                {/* Info */}
                <div className={`p-3 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                  <h3 className="text-white text-sm font-medium line-clamp-2 group-hover:text-[#39FF14] transition-colors">
                    {item.title}
                  </h3>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <img
                      src={item.creator.avatar}
                      alt={item.creator.name}
                      className="w-5 h-5 rounded-full"
                    />
                    <span className="text-gray-400 text-xs">@{item.creator.name}</span>
                    {item.creator.isVerified && (
                      <Check size={12} className="text-[#39FF14]" />
                    )}
                  </div>

                  <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-500">
                    <span>{formatNumber(item.views)} views</span>
                    <span>•</span>
                    <span>{item.postedAt}</span>
                  </div>

                  {viewMode === 'list' && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {item.tags.map((tag) => (
                        <span key={tag} className="text-[10px] text-[#39FF14]/70">#{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Empty State */}
          {filteredContent.length === 0 && (
            <div className="max-w-7xl mx-auto text-center py-20">
              <div className="w-20 h-20 bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search size={32} className="text-gray-600" />
              </div>
              <h3 className="text-white text-lg font-medium mb-2">No content found</h3>
              <p className="text-gray-500 text-sm">Try adjusting your filters or search query</p>
            </div>
          )}

          {/* Suggested Users */}
          {suggestedUsers.length > 0 && (
            <div className="max-w-7xl mx-auto mt-12">
              <h2 className="text-white text-lg font-bold mb-4 tracking-wider">SUGGESTED CREATORS</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {suggestedUsers.slice(0, 8).map((user) => (
                  <div key={user._id} className="bg-black border border-gray-800 rounded-lg p-4 flex flex-col items-center gap-3">
                    <button
                      onClick={() => onUsernameClick(user.username)}
                      className="w-16 h-16 rounded-full object-cover border-2 border-gray-700 hover:border-[#39FF14] transition-colors overflow-hidden"
                    >
                      <img
                        src={user.avatar || `https://picsum.photos/seed/${user._id}/100`}
                        alt={user.username}
                        className="w-full h-full object-cover"
                      />
                    </button>
                    <div className="text-center">
                      <button
                        onClick={() => {
                          onUsernameClick?.(user.username);
                        }}
                        className="text-white text-sm font-medium flex items-center justify-center gap-1 hover:text-[#39FF14] transition-colors"
                      >
                        @{user.username}
                        {user.isVerified && <Check size={12} className="text-[#39FF14]" />}
                      </button>
                      {user.followersCount !== undefined && (
                        <p className="text-gray-500 text-xs">{formatNumber(user.followersCount)} followers</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleFollow(user._id)}
                      className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border transition-all w-full justify-center ${
                        followingMap[user._id]
                          ? 'bg-[#39FF14] text-black border-[#39FF14]'
                          : 'bg-transparent text-[#39FF14] border-[#39FF14] hover:bg-[#39FF14] hover:text-black'
                      }`}
                    >
                      <UserPlus size={12} />
                      {followingMap[user._id] ? 'FOLLOWING' : 'FOLLOW'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Video Modal */}
      <VideoModal
        isOpen={!!selectedVideo}
        onClose={() => setSelectedVideo(null)}
        video={selectedVideo}
        currentUser={currentUser}
        onUsernameClick={onUsernameClick}
      />
    </div>
  );
};

export default ExplorePage;
