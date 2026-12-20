import { SecureImage } from './SecureMedia';
import DripThumbnail from './drip/DripThumbnail';
import { DRIPS_MEMORIES_ENABLED } from '../config';
import React, { useMemo } from 'react';
import VideoPlayer from './VideoPlayer';
import { Video, User } from '../types';
import { userAPI } from '../services/api';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Play,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';

type FeedLabel = 'discover' | 'following' | 'faction';

interface DesktopFeedWrapperProps {
  video: Video;
  currentUser: User;
  allVideos: Video[];
  activeIndex: number;
  feedLabel: FeedLabel;
  onTipClick: (creatorId: string) => void;
  onVideoSelect?: (video: Video) => void;
  onCreatorClick?: (username: string) => void;
  onCommentClick: (postId: string) => void;
  onLoadMore?: () => void;
  onRefresh?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  canGoPrev?: boolean;
  canGoNext?: boolean;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  presentation?: 'classic' | 'experience-v2';
}

const feedChannelLabel: Record<FeedLabel, string> = {
  discover: 'DISCOVERY CHANNEL',
  following: 'FOLLOWING SIGNAL',
  faction: 'FACTION FEED',
};

const formatCount = (value?: number) => {
  if (!value) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
};

const formatSignalAge = (createdAt?: string) => {
  if (!createdAt) return null;
  const ms = Date.now() - new Date(createdAt).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

const DesktopFeedWrapper: React.FC<DesktopFeedWrapperProps> = ({
  video,
  currentUser,
  allVideos,
  activeIndex,
  feedLabel,
  onTipClick,
  onVideoSelect,
  onCreatorClick,
  onCommentClick,
  onLoadMore,
  onRefresh,
  onPrev,
  onNext,
  canGoPrev,
  canGoNext,
  hasMore,
  isLoadingMore,
  presentation = 'classic',
}) => {
  const isXp = presentation === 'experience-v2';
  const [isFollowing, setIsFollowing] = React.useState(false);

  const handleFollow = async () => {
    if (!video.user?.id) return;
    try {
      const response = await userAPI.followUser(video.user.id);
      setIsFollowing(Boolean(response.data?.isFollowing));
    } catch (error) {
      console.error('Follow failed:', error);
    }
  };

  const creatorVideos = useMemo(() => {
    return allVideos
      .filter(v => v.user?.id === video.user?.id && v.id !== video.id)
      .slice(0, 4);
  }, [video.user?.id, video.id, allVideos]);

  const signalAge = formatSignalAge(video.createdAt);

  return (
    <div
      data-testid="desktop-discovery-feed"
      data-presentation={presentation}
      className={`desktop-discovery-feed w-full h-full min-h-0 flex gap-3 lg:gap-5 ${isXp ? 'xp-desktop-feed p-2 lg:p-3' : 'p-3 md:p-4 lg:p-5'}`}
    >
      <div className="flex-[0.65] min-w-0 flex flex-col gap-2.5 lg:gap-3">
        {!isXp && (
        <div className="flex items-center justify-between gap-3 px-0.5">
          <div className="min-w-0">
            <p className="desktop-discovery-kicker text-[#39FF14]/85 uppercase">
              {feedChannelLabel[feedLabel]}
            </p>
            <p className="desktop-discovery-meta mt-1 tracking-widest truncate uppercase">
              Discover transmission · signal live
              {signalAge ? ` · ${signalAge}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-3 py-1.5">
              {allVideos.slice(0, 12).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-1.5 rounded-full transition-all ${
                    i === activeIndex
                      ? 'bg-[#39FF14] shadow-[0_0_8px_#39FF14] scale-125'
                      : i < activeIndex
                        ? 'bg-[#39FF14]/45'
                        : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
            <div className="rounded-full border border-[#39FF14]/25 bg-black/60 px-3 py-1.5 font-mono text-[11px]">
              <span className="text-[#39FF14] font-bold">{activeIndex + 1}</span>
              <span className="text-gray-500"> / {allVideos.length}</span>
            </div>
          </div>
        </div>
        )}
        {isXp && (
          <p className="xp-feed-counter" aria-live="polite">
            Signal <strong>{activeIndex + 1}</strong> of {allVideos.length}
            {signalAge ? ` · ${signalAge}` : ''}
          </p>
        )}

        <div className="desktop-discovery-stage relative flex-1 min-h-[320px] rounded-2xl overflow-hidden bg-black/80">
          <VideoPlayer
            video={video}
            isActive={true}
            onTip={onTipClick}
            onComment={onCommentClick}
            userAgeVerified={currentUser.isAgeVerified}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />
        </div>

        <div className="flex items-center justify-between gap-3 px-0.5">
          <div className="desktop-discovery-meta flex flex-wrap items-center gap-1.5">
            <span className="desktop-discovery-meta-chip">
              <Heart size={11} className="text-[#FF00FF]" aria-hidden />
              <span className="text-gray-300">{formatCount(video.likes)}</span>
              <span className="text-gray-500">likes</span>
            </span>
            <span className="desktop-discovery-meta-chip">
              <MessageCircle size={11} className="text-[#39FF14]" aria-hidden />
              <span className="text-gray-300">{formatCount(video.comments)}</span>
              <span className="text-gray-500">comments</span>
            </span>
            {video.views != null && (
              <span className="desktop-discovery-meta-chip hidden md:inline-flex">
                <Users size={11} className="text-cyan-300" aria-hidden />
                <span className="text-gray-300">{formatCount(video.views)}</span>
                <span className="text-gray-500">views</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Feed navigation">
            <button
              type="button"
              onClick={onPrev}
              disabled={!canGoPrev}
              aria-label="Previous video"
              className={`desktop-discovery-btn desktop-discovery-btn--nav ${
                canGoPrev ? 'desktop-discovery-btn--nav-enabled' : 'desktop-discovery-btn--nav-disabled'
              }`}
            >
              <ChevronUp size={18} />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!canGoNext}
              aria-label="Next video"
              className={`desktop-discovery-btn desktop-discovery-btn--nav ${
                canGoNext ? 'desktop-discovery-btn--nav-enabled' : 'desktop-discovery-btn--nav-disabled'
              }`}
            >
              <ChevronDown size={18} />
            </button>
          </div>
        </div>
      </div>

      <aside className="desktop-discovery-rail flex-[0.35] min-w-[280px] max-w-md rounded-2xl p-3.5 lg:p-5 flex flex-col gap-3.5 overflow-y-auto">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoadingMore}
            className="desktop-discovery-btn desktop-discovery-btn--ghost flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5"
          >
            <RefreshCw size={12} className={isLoadingMore ? 'animate-spin' : ''} aria-hidden />
            REFRESH
          </button>
          {hasMore && (
            <button
              type="button"
              onClick={onLoadMore}
              disabled={isLoadingMore}
              className="desktop-discovery-btn desktop-discovery-btn--accent flex-1 px-3 py-2.5"
            >
              {isLoadingMore ? 'LOADING…' : 'LOAD MORE'}
            </button>
          )}
        </div>

        <section className="rounded-xl border border-white/8 bg-black/35 p-3.5 lg:p-4">
          <p className="desktop-discovery-kicker text-gray-500 mb-3">CREATOR NODE</p>
          <button
            type="button"
            className="desktop-discovery-profile flex w-full items-center gap-3 mb-3 text-left group"
            onClick={() => onCreatorClick?.(video.user?.username || '')}
            aria-label={`Open creator profile for ${video.user?.username || 'creator'}`}
          >
            <SecureImage
              src={video.user?.avatar}
              alt="creator"
              className="w-14 h-14 rounded-full border-2 border-[#39FF14]/60 group-hover:border-[#39FF14] transition-colors object-cover"
            />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white truncate group-hover:text-[#39FF14] transition-colors text-base">
                {video.user?.username}
              </p>
              <p className="desktop-discovery-meta mt-0.5 normal-case tracking-normal">
                <span className="text-gray-300">{formatCount(video.user?.followersCount)}</span>
                <span className="text-gray-500"> followers</span>
              </p>
            </div>
            <Sparkles size={16} className="text-[#FF00FF]/70 shrink-0" />
          </button>

          {video.user?.faction && (
            <div className="mb-3 px-3 py-1.5 bg-[#39FF14]/8 border border-[#39FF14]/25 rounded-lg text-[10px] text-[#39FF14] font-mono text-center tracking-wider">
              {video.user.faction}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleFollow}
              className="desktop-discovery-btn desktop-discovery-btn--solid flex-1 py-2.5"
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
            <button
              type="button"
              onClick={() => onTipClick(video.user.id)}
              className="desktop-discovery-btn desktop-discovery-btn--outline-magenta flex-1 py-2.5"
            >
              Tip Creator
            </button>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="desktop-discovery-kicker text-white text-[11px]">Latest Videos</h3>
            <span className="text-[10px] text-gray-600 font-mono">{creatorVideos.length} clips</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {creatorVideos.length === 0 ? (
              <div className="col-span-2 text-center text-gray-500 text-xs py-6 border border-dashed border-white/10 rounded-xl bg-black/20">
                No more videos from this creator
              </div>
            ) : (
              creatorVideos.map(v => (
                <button
                  type="button"
                  key={v.id}
                  onClick={() => onVideoSelect?.(v)}
                  className="desktop-discovery-thumb relative aspect-video bg-gray-900 rounded-lg cursor-pointer overflow-hidden group text-left"
                >
                  {DRIPS_MEMORIES_ENABLED ? (
                    <DripThumbnail
                      contentId={v.id}
                      mediaFingerprint={v.thumbnail || v.thumbnailUrl || v.url || ''}
                      styleId={v.dripStyleId}
                      factionKey={v.user?.faction || null}
                    />
                  ) : (
                    <SecureImage
                      src={v.thumbnail || v.user?.avatar}
                      alt="video"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-90" />
                  <span className="absolute bottom-2 left-2 right-2 text-[10px] text-white/90 font-mono truncate">
                    {v.description || 'Untitled signal'}
                  </span>
                  <span className="absolute top-2 right-2 grid place-items-center w-7 h-7 rounded-full bg-black/55 border border-white/15 text-white group-hover:border-[#39FF14]/50 transition-colors">
                    <Play size={12} className="ml-0.5" />
                  </span>
                </button>
              ))
            )}
          </div>
        </section>

        {video.description && (
          <section className="mt-auto rounded-xl border border-[#39FF14]/15 bg-black/30 p-4">
            <p className="desktop-discovery-kicker text-gray-500 mb-2">Signal transcript</p>
            <p className="text-xs leading-relaxed text-gray-300 line-clamp-4">{video.description}</p>
            {video.tags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {video.tags.slice(0, 6).map(tag => (
                  <span
                    key={tag}
                    className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-gray-400 font-mono"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}
      </aside>
    </div>
  );
};

export default DesktopFeedWrapper;