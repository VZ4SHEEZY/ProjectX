import { SecureImage } from './SecureMedia';
import React, { useMemo } from 'react';
import VideoPlayer from './VideoPlayer';
import { Video, User } from '../types';
import { userAPI } from '../services/api';

interface DesktopFeedWrapperProps {
  video: Video;
  currentUser: User;
  allVideos: Video[];
  onTipClick: (creatorId: string) => void;
  onVideoSelect?: (video: Video) => void;
  onCreatorClick?: (username: string) => void;
  onCommentClick: (postId: string) => void;
  onLoadMore?: () => void;
  onRefresh?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

const DesktopFeedWrapper: React.FC<DesktopFeedWrapperProps> = ({ 
  video, 
  currentUser, 
  allVideos,
  onTipClick, 
  onVideoSelect, 
  onCreatorClick,
  onCommentClick,
  onLoadMore,
  onRefresh,
  hasMore,
  isLoadingMore,
}) => {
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
  // Get creator's other videos from the feed
  const creatorVideos = useMemo(() => {
    return allVideos
      .filter(v => v.user?.id === video.user?.id && v.id !== video.id)
      .slice(0, 4);
  }, [video.user?.id, video.id, allVideos]);

  return (
    <div className="w-full h-full bg-black flex gap-4 p-4">
      {/* LEFT: Video Player (65%) */}
      <div className="flex-[0.65] flex flex-col gap-4">
        <div className="flex-1 bg-gray-950 rounded-lg overflow-hidden">
          <VideoPlayer
            video={video}
            isActive={true}
            onTip={onTipClick}
            onComment={onCommentClick}
            userAgeVerified={currentUser.isAgeVerified}
          />
        </div>
      </div>

      {/* RIGHT: Sidebar (35%) */}
      <div className="flex-[0.35] bg-gray-950 border border-[#39FF14]/20 rounded-lg p-4 flex flex-col gap-4 overflow-y-auto">
        <div className="flex gap-2">
          <button onClick={onRefresh} disabled={isLoadingMore} className="flex-1 border border-white/20 px-3 py-2 text-xs text-white disabled:opacity-50">REFRESH</button>
          {hasMore && <button onClick={onLoadMore} disabled={isLoadingMore} className="flex-1 border border-[#39FF14] px-3 py-2 text-xs text-[#39FF14] disabled:opacity-50">{isLoadingMore ? 'LOADING…' : 'LOAD MORE'}</button>}
        </div>
        {/* Creator Card */}
        <div className="border-b border-[#39FF14]/20 pb-4">
          <div 
            className="flex items-center gap-3 mb-3 cursor-pointer" 
            onClick={() => onCreatorClick?.(video.user?.username || '')}
          >
            <SecureImage
              src={video.user?.avatar}
              alt="creator"
              className="w-12 h-12 rounded-full border border-[#39FF14] hover:opacity-80 transition-opacity"
            />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white truncate hover:text-[#39FF14] transition-colors">
                {video.user?.username}
              </p>
              <p className="text-xs text-gray-400">{video.user?.followersCount || 0} followers</p>
            </div>
          </div>

          {/* Faction Badge */}
          {video.user?.faction && (
            <div className="mb-3 px-3 py-1 bg-[#39FF14]/10 border border-[#39FF14]/30 rounded text-xs text-[#39FF14] font-mono text-center">
              {video.user.faction}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button onClick={handleFollow} className="flex-1 py-2 bg-[#39FF14] text-black rounded text-xs font-bold hover:bg-[#39FF14]/80 transition-all">
              {isFollowing ? 'Following' : 'Follow'}
            </button>
            <button onClick={() => onTipClick(video.user.id)} className="flex-1 py-2 border border-[#FF00FF] text-[#FF00FF] rounded text-xs font-bold hover:bg-[#FF00FF]/10 transition-all">
              Tip Creator
            </button>
          </div>
        </div>

        {/* Latest Videos */}
        <div>
          <h3 className="text-white font-bold text-sm mb-3">Latest Videos</h3>
          <div className="grid grid-cols-2 gap-2">
            {creatorVideos.length === 0 ? (
              <div className="col-span-2 text-center text-gray-400 text-xs py-4">No more videos</div>
            ) : (
              creatorVideos.map(v => (
                <div
                  key={v.id}
                  onClick={() => onVideoSelect?.(v)}
                  className="aspect-video bg-gray-800 rounded border border-gray-700 cursor-pointer hover:border-[#39FF14] transition-colors overflow-hidden group"
                >
                  <SecureImage
                    src={v.thumbnail || v.user?.avatar}
                    alt="video"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bio */}
        {video.description && (
          <div className="border-t border-[#39FF14]/20 pt-3">
            <p className="text-xs text-gray-300 line-clamp-3">{video.description}</p>
          </div>
        )}

      </div>
    </div>
  );
};

export default DesktopFeedWrapper;
