
import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import VideoPlayer from './VideoPlayer';
import DesktopFeedWrapper from './DesktopFeedWrapper';
import AnnouncementBanner from './AnnouncementBanner';
import { postAPI } from '../services/api';
import { generateSystemMessage } from '../services/aiService';
import { IS_STAGING_DEPLOY } from '../config';
import { describeFeedLoadError } from '../utils/describeFeedLoadError';
import { User, Video } from '../types';
import { ChevronUp, ChevronDown, Radio, Wifi, Battery } from 'lucide-react';

interface FeedProps {
  onTipClick: (creatorId: string) => void;
  onCommentClick: (postId: string) => void;
  currentUser: User;
  activeTab: 'discover' | 'following' | 'faction';
  onTabChange?: (tab: 'discover' | 'following' | 'faction') => void;
  onCreate?: () => void;
  onDiscoverPeople?: () => void;
  onDiscoverFactions?: () => void;
  onCreatorClick?: (username: string) => void;
  /** Experience preview: less chrome, content-first layout */
  presentation?: 'classic' | 'experience-v2';
}

type FeedTab = 'discover' | 'following' | 'faction';

// Progress Indicator Component
const ProgressIndicator: React.FC<{ total: number; current: number }> = ({ total, current }) => {
  // Limit visible indicators on mobile
  const maxVisible = typeof window !== 'undefined' && window.innerWidth < 640 ? 8 : total;
  const startIndex = Math.max(0, Math.min(current - Math.floor(maxVisible / 2), total - maxVisible));
  const visibleIndicators = Array.from({ length: Math.min(total, maxVisible) }).map((_, i) => startIndex + i);
  
  return (
    <div className="absolute top-32 left-3 sm:left-4 z-40 flex flex-col gap-1">
      {visibleIndicators.map((i) => (
        <div
          key={i}
          className={`w-1 sm:w-1.5 h-5 sm:h-6 rounded-full transition-all duration-300 ${
            i === current 
              ? 'bg-[#39FF14] shadow-[0_0_10px_#39FF14]' 
              : i < current 
                ? 'bg-[#39FF14]/50' 
                : 'bg-white/20'
          }`}
        />
      ))}
    </div>
  );
};

// Status Bar Component
const StatusBar: React.FC<{ systemMsg: string }> = ({ systemMsg }) => {
  const [time, setTime] = useState(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
  
  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute top-0 left-0 w-full z-40 px-3 sm:px-4 py-2 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
      <div className="flex items-center gap-2">
        <span className="text-white text-[10px] sm:text-xs font-medium">{time}</span>
      </div>
      <div className="flex items-center gap-1 sm:gap-1.5">
        <Radio size={10} className="text-white sm:w-3 sm:h-3" />
        <Wifi size={12} className="text-white sm:w-3.5 sm:h-3.5" />
        <Battery size={14} className="text-white sm:w-4 sm:h-4" />
      </div>
    </div>
  );
};

// Navigation Arrows
const NavigationArrows: React.FC<{ 
  onPrev: () => void; 
  onNext: () => void;
  canGoPrev: boolean;
  canGoNext: boolean;
}> = ({ onPrev, onNext, canGoPrev, canGoNext }) => {
  return (
    <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-3 sm:gap-4">
      <button
        onClick={onPrev}
        disabled={!canGoPrev}
        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/60 backdrop-blur flex items-center justify-center transition-all btn-touch ${
          canGoPrev 
            ? 'text-white hover:bg-[#39FF14] hover:text-black hover:scale-110 active:scale-95' 
            : 'text-gray-600 cursor-not-allowed'
        }`}
      >
        <ChevronUp size={24} className="sm:w-7 sm:h-7" />
      </button>
      <button
        onClick={onNext}
        disabled={!canGoNext}
        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/60 backdrop-blur flex items-center justify-center transition-all btn-touch ${
          canGoNext 
            ? 'text-white hover:bg-[#39FF14] hover:text-black hover:scale-110 active:scale-95' 
            : 'text-gray-600 cursor-not-allowed'
        }`}
      >
        <ChevronDown size={24} className="sm:w-7 sm:h-7" />
      </button>
    </div>
  );
};

// Video Counter
const VideoCounter: React.FC<{ current: number; total: number }> = ({ current, total }) => {
  return (
    <div className="absolute bottom-20 sm:bottom-24 left-3 sm:left-4 z-30">
      <div className="bg-black/60 backdrop-blur px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full border border-white/20">
        <span className="text-white text-[10px] sm:text-xs font-mono">
          <span className="text-[#39FF14] font-bold">{current + 1}</span>
          <span className="text-gray-400"> / {total}</span>
        </span>
      </div>
    </div>
  );
};

const Feed: React.FC<FeedProps> = ({ onTipClick, onCommentClick, currentUser, activeTab, onTabChange, onCreate, onDiscoverPeople, onDiscoverFactions, onCreatorClick, presentation = 'classic' }) => {
  const isExperienceV2 = presentation === 'experience-v2';
  const containerRef = useRef<HTMLDivElement>(null);
  const feedRequestId = useRef(0);
  const feedLoadAttempts = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [systemMsg, setSystemMsg] = useState("SYSTEM_ONLINE");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);
  const [apiVideos, setApiVideos] = useState<Video[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' && window.innerWidth >= 1024);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isPlayableFeedMedia = (url: string) => {
    if (!url) return false;
    if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return true;
    return url.includes('gtv-videos-bucket/sample/');
  };

  const isDiscoverSurfaceMedia = (url: string, postType?: string) => {
    if (isPlayableFeedMedia(url)) return true;
    if (!IS_STAGING_DEPLOY || !url) return false;
    if (postType === 'image' || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url)) return true;
    return url.includes('picsum.photos') || url.includes('unsplash.com');
  };

  const mapPostToVideo = (post: any): Video => ({
    id: post._id || post.id,
    url: post.mediaUrl || '',
    thumbnail: post.thumbnailUrl || post.thumbnail || '',
    description: post.description || post.title || '',
    likes: post.stats?.likes ?? post.likesCount ?? 0,
    comments: post.stats?.comments ?? post.commentsCount ?? 0,
    views: post.stats?.views ?? post.views ?? 0,
    isSensitive: post.isSensitive || false,
    isNSFW: post.isNSFW || false,
    isPremium: post.monetizationType && post.monetizationType !== 'free',
    price: post.price ? String(post.price) : undefined,
    tags: post.tags || [],
    createdAt: post.createdAt,
    postType: post.type || 'video',
    dripStyleId: post.dripStyleId || null,
    user: {
      id: post.author?._id || post.author?.id || '',
      username: post.author?.username || 'Unknown',
      walletAddress: post.author?.walletAddress || '',
      avatar: post.author?.avatar || '',
      bio: '',
      faction: post.author?.faction,
      isVerified: post.author?.isVerified || false,
      isAiActor: post.contentOrigin?.kind === 'ai_agent' || Boolean(post.author?.isAiActor),
    },
  });

  const loadFeed = useCallback(async (nextPage = 1, replace = true) => {
      const requestId = ++feedRequestId.current;
      if (replace) setFeedLoading(true);
      else setIsRefreshing(true);
      if (replace) { setApiVideos([]); setActiveIndex(0); setIsTransitioning(true); }
      if (replace) setFeedError(null);

      try {
        let response;
        
        switch (activeTab) {
          case 'following':
            response = await postAPI.getFollowingFeed({ page: nextPage, limit: 20 });
            break;
          case 'faction':
            response = await postAPI.getFactionFeed({ page: nextPage, limit: 20 });
            break;
          case 'discover':
          default:
            response = await postAPI.getForYouFeed({ page: nextPage, limit: 20 });
        }
        
        if (requestId !== feedRequestId.current) return;
        const rawPosts = response?.data?.data;
        if (rawPosts !== undefined && !Array.isArray(rawPosts)) {
          throw new Error('Feed response payload is malformed');
        }
        const posts = Array.isArray(rawPosts) ? rawPosts : [];
        const mapped = posts.map(mapPostToVideo);
        setApiVideos(current => {
          const combined = replace ? mapped : [...current, ...mapped];
          return Array.from(new Map<string, Video>(combined.map(video => [video.id, video] as [string, Video])).values());
        });
        setPage(nextPage);
        setHasMore(response.data?.hasMore ?? nextPage < (response.data?.totalPages || 1));
        if (replace) feedLoadAttempts.current = 0;
      } catch (err: any) {
        if (requestId !== feedRequestId.current) return;
        const status = err?.response?.status ?? err?.status;
        const transient = status === 502 || status === 503 || status === 504 || err?.code === 'ECONNABORTED' || /network|timeout/i.test(String(err?.message || ''));
        if (replace && transient && feedLoadAttempts.current < 1) {
          feedLoadAttempts.current += 1;
          await new Promise(resolve => window.setTimeout(resolve, 2500));
          if (requestId === feedRequestId.current) return loadFeed(nextPage, replace);
        }
        console.error(`Feed error [${activeTab}]:`, err);
        setFeedError(describeFeedLoadError(err));
        if (replace) setApiVideos([]);
      } finally {
        if (requestId !== feedRequestId.current) return;
        setFeedLoading(false);
        setIsRefreshing(false);
        setIsTransitioning(false);
        // Force scroll to top when tab changes
        if (containerRef.current) {
          containerRef.current.scrollTop = 0;
        }
      }
  }, [activeTab]);

  useEffect(() => { void loadFeed(1, true); return () => { feedRequestId.current += 1; }; }, [loadFeed, currentUser.id]);

  // Filter Videos: Remove NSFW if user is not age verified
  const visibleVideos = useMemo(() => {
    return apiVideos.filter(video => {
      if (video.isNSFW && !currentUser.isAgeVerified) return false;
      if (!isDiscoverSurfaceMedia(video.url || '', video.postType)) return false;
      return true;
    });
  }, [apiVideos, currentUser.isAgeVerified]);

  // Handle Scroll to determine active video
  const handleScroll = useCallback(() => {
    if (containerRef.current && !isTransitioning) {
      const { scrollTop, clientHeight } = containerRef.current;
      const index = Math.round(scrollTop / clientHeight);
      if (index !== activeIndex && index >= 0 && index < visibleVideos.length) {
        setIsTransitioning(true);
        setActiveIndex(index);
        // Trigger AI system message on new video roughly
        if (Math.random() > 0.7) {
            updateSystemMessage();
        }
        setTimeout(() => setIsTransitioning(false), 300);
      }
    }
  }, [activeIndex, visibleVideos.length, isTransitioning]);

  // Navigate to specific video
  const navigateToVideo = useCallback((index: number) => {
    if (index < 0 || index >= visibleVideos.length) return;
    setIsTransitioning(true);
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: index * containerRef.current.clientHeight,
        behavior: 'smooth'
      });
    }
    setActiveIndex(index);
    setTimeout(() => setIsTransitioning(false), containerRef.current ? 500 : 300);
  }, [visibleVideos.length]);

  const goToPrev = useCallback(() => {
    if (activeIndex > 0) {
      navigateToVideo(activeIndex - 1);
    }
  }, [activeIndex, navigateToVideo]);

  const goToNext = useCallback(() => {
    if (activeIndex < visibleVideos.length - 1) {
      navigateToVideo(activeIndex + 1);
    } else if (hasMore && !isRefreshing) {
      void loadFeed(page + 1, false);
    }
  }, [activeIndex, navigateToVideo, visibleVideos.length, hasMore, isRefreshing, loadFeed, page]);

  // Touch handlers for swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.targetTouches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndY.current = e.targetTouches[0].clientY;
  };

  const handleTouchEnd = () => {
    const diff = touchStartY.current - touchEndY.current;
    const threshold = 50;
    
    if (Math.abs(diff) > threshold) {
      if (diff > 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }
  };

  // Wheel handler for mouse scroll
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (isTransitioning) return;
    
    const threshold = 50;
    if (Math.abs(e.deltaY) > threshold) {
      if (e.deltaY > 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }
  }, [goToNext, goToPrev, isTransitioning]);

  const updateSystemMessage = async () => {
    const msgs = ["SCANNING...", "DECRYPTING METADATA...", "TRACKING USER EYE MOVEMENT...", "DATA HARVEST COMPLETE", "NEURAL LINK ESTABLISHED"];
    setSystemMsg(msgs[Math.floor(Math.random() * msgs.length)]);
    
    // Occasionally hit the real API
    if (Math.random() > 0.8) {
       const newMsg = await generateSystemMessage("A user is scrolling through a cyberpunk video feed.");
       setSystemMsg(newMsg);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goToPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev]);

  if (feedLoading && apiVideos.length === 0) {
    return (
      <div className={`w-full h-full flex items-center justify-center ${isExperienceV2 ? 'xp-feed-loading' : 'bg-black'}`}>
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-2 border-gray-800 relative mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-[#39FF14] border-t-transparent animate-spin" />
          </div>
          <p className="text-[#39FF14] font-mono text-sm animate-pulse">{isExperienceV2 ? 'Syncing…' : 'LOADING FEED...'}</p>
        </div>
      </div>
    );
  }

  const independentFactionFeed = activeTab === 'faction' && (!currentUser.faction || currentUser.faction === 'Unaffiliated');
  if (visibleVideos.length === 0) {
      const hasNonPlayablePosts = !feedLoading && apiVideos.length > 0;
      return (
          <div data-testid="feed-empty-state" className="w-full h-full flex items-center justify-center bg-black text-center p-8">
              <div className="border-2 border-[#39FF14] p-8 max-w-sm">
                  <h2 className="text-[#39FF14] font-bold text-lg mb-3 tracking-wider">{independentFactionFeed ? 'INDEPENDENT BY CHOICE' : hasNonPlayablePosts ? 'NO VIDEO SIGNALS' : 'NO CONTENT YET'}</h2>
                  {feedError && (
                    <p data-testid="feed-error-message" className="text-amber-200/90 text-xs mb-3 leading-relaxed">{feedError}</p>
                  )}
                  <p className="text-gray-400 text-xs font-mono mb-6 leading-relaxed">
                      {independentFactionFeed
                        ? 'Your personal progression and social connections stand on their own. Explore faction communities without joining one.'
                        : hasNonPlayablePosts
                          ? 'This tab prioritizes video transmissions. Browse Explore for images and mixed media.'
                          : IS_STAGING_DEPLOY
                            ? 'Discover is quiet for your graph. Explore creators and factions — staging demo personas are labeled in profiles.'
                            : 'The feed is empty. Be the first to post and shape the network.'}
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
                  <button onClick={feedError ? () => loadFeed(1, true) : hasNonPlayablePosts ? onDiscoverPeople : independentFactionFeed ? onDiscoverFactions : activeTab === 'following' ? onDiscoverPeople : onCreate} className="min-h-11 px-6 py-2 border border-[#39FF14] text-[#39FF14] text-xs font-bold hover:bg-[#39FF14] hover:text-black transition-all">
                      {feedError ? 'RETRY' : hasNonPlayablePosts ? 'OPEN EXPLORE' : independentFactionFeed ? 'EXPLORE FACTIONS' : activeTab === 'following' ? 'DISCOVER PEOPLE' : 'CREATE POST'}
                  </button>
                  {!feedError && !hasNonPlayablePosts && activeTab === 'discover' && (
                    <button type="button" onClick={onDiscoverPeople} className="min-h-11 px-6 py-2 border border-white/25 text-gray-200 text-xs font-bold hover:border-white/50">EXPLORE CREATORS</button>
                  )}
                  </div>
              </div>
          </div>
      );
  }

  const handleTabChange = (tab: FeedTab) => {
    if (activeTab === tab) return; // Prevent re-loading same tab
    setActiveIndex(0);
    setIsTransitioning(false);
    if (onTabChange) {
      onTabChange(tab);
    }
  };

  const isFactionDisabled = !currentUser.faction || currentUser.faction === 'Unaffiliated';

  // STEP 1: Show desktop layout if on desktop with videos loaded
  if (isDesktop && visibleVideos.length > 0 && !feedLoading) {
    return (
      <DesktopFeedWrapper
        key={activeIndex}
        video={visibleVideos[activeIndex]}
        currentUser={currentUser}
        allVideos={visibleVideos}
        activeIndex={activeIndex}
        feedLabel={activeTab}
        presentation={presentation}
        onTipClick={onTipClick}
        onCommentClick={onCommentClick}
        hasMore={hasMore}
        isLoadingMore={isRefreshing}
        onLoadMore={() => loadFeed(page + 1, false)}
        onRefresh={() => loadFeed(1, true)}
        onCreatorClick={onCreatorClick}
        onPrev={goToPrev}
        onNext={goToNext}
        canGoPrev={activeIndex > 0}
        canGoNext={activeIndex < visibleVideos.length - 1 || hasMore}
        onVideoSelect={(selectedVideo) => {
          const index = visibleVideos.findIndex(v => v.id === selectedVideo.id);
          if (index !== -1) navigateToVideo(index);
        }}
      />
    );
  }

  return (
    <div className={`relative w-full h-full ${isExperienceV2 ? 'xp-mobile-feed' : 'bg-[#050505]'}`}>
      {!isExperienceV2 && <AnnouncementBanner />}
      {!isExperienceV2 && <StatusBar systemMsg={systemMsg} />}
      {!isExperienceV2 && (
        <div className="absolute top-16 left-0 w-full z-30 p-3 sm:p-4 pointer-events-none flex justify-center">
          <div className="bg-black/80 backdrop-blur border border-[#39FF14]/30 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full flex items-center gap-2">
            <div className="w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-[#39FF14] animate-pulse" />
            <span className="text-[9px] sm:text-[10px] text-[#39FF14] font-mono tracking-widest truncate max-w-[150px] sm:max-w-none">{systemMsg}</span>
          </div>
        </div>
      )}
      {!isExperienceV2 && <ProgressIndicator total={visibleVideos.length} current={activeIndex} />}
      {!isExperienceV2 && (
        <NavigationArrows
          onPrev={goToPrev}
          onNext={goToNext}
          canGoPrev={activeIndex > 0}
          canGoNext={activeIndex < visibleVideos.length - 1 || hasMore}
        />
      )}
      {!isExperienceV2 && <VideoCounter current={activeIndex} total={visibleVideos.length} />}

      {/* Snap Scroll Container */}
      <div 
        ref={containerRef}
        className={`w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar ${isExperienceV2 ? 'pt-2 xp-snap-feed' : 'pt-20'}`}
        onScroll={handleScroll}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        style={{ scrollSnapType: 'y mandatory' }}
      >
        {visibleVideos.map((video, index) => (
          <div 
            key={video.id} 
            className="w-full h-screen snap-start snap-always relative"
            style={{ scrollSnapAlign: 'start' }}
          >
             <VideoPlayer 
                video={video} 
                isActive={index === activeIndex} 
                onTip={onTipClick}
                onComment={onCommentClick}
                userAgeVerified={currentUser.isAgeVerified}
                isTransitioning={isTransitioning}
                dripOrganic={isExperienceV2}
             />
          </div>
        ))}
      </div>

      {!isExperienceV2 && (
        <div className="absolute bottom-0 left-0 w-full h-20 bg-gradient-to-t from-black/80 to-transparent pointer-events-none z-20" />
      )}
      {!isExperienceV2 && (
        <button
          onClick={() => loadFeed(1, true)}
          disabled={feedLoading || isRefreshing}
          className="absolute top-20 right-3 z-40 bg-black/70 border border-white/20 px-3 py-1.5 text-[10px] text-white disabled:opacity-50"
        >
          {isRefreshing ? 'LOADING…' : 'REFRESH'}
        </button>
      )}
    </div>
  );
};

export default Feed;
