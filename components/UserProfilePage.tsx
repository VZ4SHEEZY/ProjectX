import React, { useState, useEffect } from 'react';
import { ArrowLeft, MessageSquare, UserPlus, UserCheck, UserMinus, Ban, VolumeX } from 'lucide-react';
import { User } from '../types';
import { userAPI, postAPI, profileAPI, socialAPI } from '../services/api';
import VideoModal from './VideoModal';
import ProfileV2Modules, { ProfileV2Module } from './ProfileV2Modules';
import { profileThemeStyle, resolveProfileTheme } from '../profileV2Themes';
import { profileVisualClassFrom, sanitizeVisualIdentityOverride } from '../utils/profileVisualIdentity';
import ProgressionPanel from './ProgressionPanel';
import {
  badgeFromStoredLayout,
  normalizeCosmeticsPrefs,
  progressionCosmeticClassNames,
  themeWithProgressionAccent,
} from '../utils/applyProgressionCosmetics';
import { FullPageLoader } from './LoadingStates';
import CreatorPatronPanel from './CreatorPatronPanel';
import { useMediaUrl } from './SecureMedia';

interface UserProfilePageProps {
  userId: string;
  username?: string;
  currentUser?: User;
  onBack: () => void;
  onFollowChange?: (userId: string, isFollowing: boolean) => void;
  onTip?: (creatorId: string) => void;
  onMessage?: (userId: string) => void;
  onRequireAuth?: () => void;
}

const UserProfilePage: React.FC<UserProfilePageProps> = ({ userId, username, currentUser, onBack, onMessage, onRequireAuth, onTip }) => {
  const [user, setUser] = useState<any>(null);
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followStatus, setFollowStatus] = useState('none');
  const [isFriend, setIsFriend] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<any>(null);
  const [topFriends, setTopFriends] = useState<any[]>([]);
  const [profileModules, setProfileModules] = useState<ProfileV2Module[]>([]);
  const [profileLayout, setProfileLayout] = useState<any>(null);

  // Listen for follow updates from other components
  useEffect(() => {
    const handleFollowUpdate = () => {
      loadUserProfile();
    };
    window.addEventListener('followingUpdated', handleFollowUpdate);
    return () => window.removeEventListener('followingUpdated', handleFollowUpdate);
  }, []);

  useEffect(() => {
    loadUserProfile();
  }, [userId, username]);

  const loadUserProfile = async () => {
    setIsLoading(true);
    try {
      // Fetch user by ID or username
      const userRes = await userAPI.getUser(userId || username!);
      const payload = userRes.data?.data || userRes.data;
      const userData = payload?.user || payload;
      
      setUser(userData);
      setIsFollowing(userData.isFollowing || false);
      setFollowStatus(userData.followStatus || (userData.isFollowing ? 'following' : 'none'));
      setIsFriend(Boolean(userData.isFriend));
      try {
        const normalized = await profileAPI.getPublic(userData._id);
        const normalizedData = normalized.data?.data || {};
        setProfileModules(normalizedData.modules || []);
        setProfileLayout(normalizedData.layout || null);
        setUser((current:any) => ({ ...current, ...(normalizedData.profile || {}), ...(normalizedData.owner || {}), location: normalizedData.profile?.locationLabel || current.location }));
      } catch { setProfileModules([]); setProfileLayout(null); }

      // Check if profile is private
      if (userData.profilePrivacy === 'private' && !userData.isFollowing && userData._id !== currentUser?.id) {
        setUserPosts([]);
        setTopFriends([]);
      } else {
        // Load user's posts
        const postsRes = await postAPI.getPosts({ author: userData._id, limit: 100 });
        const posts = postsRes.data?.data || [];
        setUserPosts(posts);

        // Load top friends (followers + following mix)
        try {
          const topFriendsRes = await socialAPI.getTopFriends(userData._id);
          setTopFriends((topFriendsRes.data?.data || []).map((entry: any) => entry.friend));
        } catch (err) {
          console.error('Load top friends error:', err);
        }
      }
    } catch (error) {
      console.error('Load user profile error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUser) { onRequireAuth?.(); return; }
    try {
      const response = await userAPI.followUser(user._id);
      if (response.data?.success) {
        setIsFollowing(response.data.isFollowing);
        setFollowStatus(response.data.followStatus || (response.data.isFollowing ? 'following' : 'none'));
        setUser((current: any) => current ? {
          ...current,
          followersCount: response.data.followersCount ?? current.followersCount
        } : current);
        // Trigger refresh across app
        window.dispatchEvent(new Event('followingUpdated'));
      }
    } catch (error) {
      console.error('Follow error:', error);
    }
  };

  const handleFriend = async () => {
    if (!currentUser) { onRequireAuth?.(); return; }
    try { if (isFriend) { await socialAPI.removeFriend(user._id); setIsFriend(false); } else { await socialAPI.sendFriendRequest(user._id); } } catch (error) { console.error('Friend action error:', error); }
  };

  const handleBlock = async () => { if (!currentUser) { onRequireAuth?.(); return; } if (window.confirm(`Block ${user.username}?`)) { await socialAPI.block(user._id); onBack(); } };

  const cosmeticsPrefs = normalizeCosmeticsPrefs(profileLayout?.progressionCosmetics);
  const resolvedTheme = themeWithProgressionAccent(
    resolveProfileTheme(user?.faction, profileLayout?.factionStarterTheme || 'full', profileLayout?.theme || user?.theme || {}),
    cosmeticsPrefs,
  );
  const authorizedBackgroundVideo = useMediaUrl(
    (resolvedTheme as { backgroundVideo?: string }).backgroundVideo,
  );
  const authorizedBackground = useMediaUrl(resolvedTheme.backgroundImage);

  if (isLoading) {
    return (
      <div className="w-full h-full bg-black flex items-center justify-center">
        <FullPageLoader message="Syncing profile signal…" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full h-full bg-black flex items-center justify-center">
        <div className="text-gray-500">User not found</div>
      </div>
    );
  }

  const isPrivate = user.profilePrivacy === 'private' && !isFollowing && user._id !== currentUser?.id;

  const cosmeticClass = progressionCosmeticClassNames(cosmeticsPrefs);
  const visualClass = profileVisualClassFrom(
    user.faction,
    sanitizeVisualIdentityOverride(profileLayout?.visualIdentity),
  );
  const profileOwner = {
    ...user,
    progressionBadge: badgeFromStoredLayout(profileLayout),
  };
  return (
    <div className={`w-full h-full bg-black overflow-y-auto profile-v2-page profile-layout-${resolvedTheme.layoutStyle} profile-border-${resolvedTheme.borderStyle} ${visualClass} ${cosmeticClass} ${resolvedTheme.scanlines?'profile-scanlines':''} ${resolvedTheme.glowEffects?'profile-glow':''}`} style={profileThemeStyle(resolvedTheme)}>
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden>
        {!resolvedTheme.backgroundImage && !authorizedBackgroundVideo && (
          <div className="absolute inset-0" style={{ backgroundColor: resolvedTheme.backgroundColor || '#0a0a0a' }} />
        )}
        {authorizedBackgroundVideo && (
          <video
            className="absolute inset-0 w-full h-full object-cover"
            src={authorizedBackgroundVideo}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
          />
        )}
        {resolvedTheme.backgroundImage && !authorizedBackgroundVideo && (
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url('${authorizedBackground || ''}')` }}
          />
        )}
        <div className="absolute inset-0 bg-black/45" />
      </div>
      {/* Header with back button */}
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur border-b border-[#39FF14]/20 p-4 flex items-center gap-3 profile-public-toolbar relative">
        <button
          onClick={onBack}
          className="text-white hover:text-[#39FF14] transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="text-white font-bold flex items-center gap-2 flex-wrap">
            {user.displayName || user.username}
            {user.isAiActor && <span className="text-[9px] uppercase tracking-widest text-cyan-300 border border-cyan-400/40 px-1.5 py-0.5">AI · Outrider</span>}
          </h2>
          <p className="text-gray-400 text-xs">@{user.username} · {user.faction || 'Unaffiliated'}</p>
          {user.isAiActor && user.bio && <p className="text-gray-500 text-[11px] mt-1 max-w-md line-clamp-2">{user.bio}</p>}
        </div>
      </div>

      {/* Relationship controls remain outside customizable modules. */}
      <div className="p-4 border-b border-white/10 bg-black/80 relative z-10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-4">
          <div className="flex gap-6 mr-auto">
              <div className="text-center">
                <div className="text-[#39FF14] font-bold text-lg">{user.followersCount || 0}</div>
                <div className="text-gray-400 text-xs">Followers</div>
              </div>
              <div className="text-center">
                <div className="text-[#39FF14] font-bold text-lg">{user.followingCount || 0}</div>
                <div className="text-gray-400 text-xs">Following</div>
              </div>
              <div className="text-center">
                <div className="text-[#39FF14] font-bold text-lg">{user.postsCount || 0}</div>
                <div className="text-gray-400 text-xs">Posts</div>
              </div>
          </div>
            {user._id !== currentUser?.id && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleFollow}
                  className={`flex items-center gap-2 px-4 py-2 rounded font-bold transition-all ${
                    isFollowing
                      ? 'bg-[#39FF14] text-black border border-[#39FF14]'
                      : 'border border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14] hover:text-black'
                  }`}
                >
                  {isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />}
                  {followStatus === 'requested' ? 'REQUESTED' : isFollowing ? 'FOLLOWING' : 'FOLLOW'}
                </button>
                <button onClick={handleFriend} className="flex items-center gap-2 px-4 py-2 border border-[#FF00FF] text-[#FF00FF] rounded font-bold">
                  {isFriend ? <UserMinus size={16} /> : <UserPlus size={16} />}{isFriend ? 'UNFRIEND' : 'ADD FRIEND'}
                </button>
                <button onClick={() => currentUser ? onMessage?.(user._id) : onRequireAuth?.()} className="flex items-center gap-2 px-4 py-2 border border-[#39FF14] text-[#39FF14] rounded hover:bg-[#39FF14] hover:text-black transition-all font-bold">
                  <MessageSquare size={16} />
                  MESSAGE
                </button>
                {user.isCreator && <button type="button" data-testid="profile-tip-base-sepolia" onClick={() => currentUser ? onTip?.(user._id) : onRequireAuth?.()} className="p-3 border border-amber-500 text-amber-300 rounded">Tip on Base Sepolia (testnet)</button>}
                {currentUser && <button aria-label="Mute user" onClick={() => socialAPI.mute(user._id)} className="p-2 border border-gray-700 text-gray-400 rounded"><VolumeX size={16} /></button>}
                <button aria-label="Block user" onClick={handleBlock} className="p-2 border border-red-800 text-red-400 rounded"><Ban size={16} /></button>
              </div>
            )}
        </div>
        <div className="max-w-6xl mx-auto mt-3 w-full">
          <CreatorPatronPanel
            creatorId={user._id}
            creatorUsername={user.username}
            isCreator={user.isCreator}
            isOwnProfile={user._id === currentUser?.id}
            onRequireAuth={onRequireAuth}
            onEntitlementChange={loadUserProfile}
          />
        </div>
      </div>

      {/* Private profile message */}
      {isPrivate ? (
        <div className="p-8 text-center">
          <div className="text-gray-400 mb-4">
            <p className="text-lg font-bold mb-2">This profile is private</p>
            <p className="text-sm">Follow {user.username} to view their content</p>
          </div>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto p-4 md:p-8 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-8 relative z-10">
          {currentUser && <div className="mb-4"><ProgressionPanel userId={user._id} spotlightDimensionOverride={cosmeticsPrefs.spotlightDimension} /></div>}
          {profileModules.length > 0 ? <ProfileV2Modules modules={profileModules} userId={user._id} owner={profileOwner} posts={userPosts} progressionCosmetics={cosmeticsPrefs} /> : <div className="p-6 border-b border-[#39FF14]/20">
            <h3 className="text-white font-bold text-lg mb-4">Posts ({userPosts.length})</h3>
            {userPosts.length === 0 ? (
              <div className="text-gray-500 text-center py-8">No posts yet</div>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                {userPosts.map((post) => (
                  <div
                    key={post._id}
                    onClick={() => setSelectedVideo({
                      id: post._id,
                      url: post.mediaUrl,
                      mediaUrl: post.mediaUrl,
                      title: post.title,
                      description: post.description || '',
                      user: post.author,
                      likes: post.likesCount || 0,
                      comments: post.commentsCount || 0
                    })}
                    className="relative group cursor-pointer overflow-hidden border border-[#39FF14]/30 rounded aspect-square"
                  >
                    {post.thumbnailUrl || post.mediaUrl ? (
                      <img
                        src={post.thumbnailUrl || post.mediaUrl}
                        alt={post.title || post.description || 'Post'}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full p-4 bg-gray-950 text-sm text-gray-300 overflow-hidden">
                        {post.description || post.content || 'Text post'}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="text-[#39FF14] text-3xl">▶</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>}
        </div>
      )}

      {/* Video Modal */}
      <VideoModal
        isOpen={!!selectedVideo}
        onClose={() => setSelectedVideo(null)}
        video={selectedVideo}
        currentUser={currentUser}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );
};

export default UserProfilePage;
