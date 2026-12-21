import { SecureImage, SecureVideo, useMediaUrl } from './SecureMedia';
import React, { useState, useEffect, useRef } from 'react';
import { User, ProfileTheme } from '../types';
import GlitchButton from './GlitchButton';
import TopFriendsWidget from './TopFriendsWidget';
import ProfileDesignModal from './ProfileDesignModal';
import EditProfileModal from './EditProfileModal';
import { renderWidget, ProfileWidgetColumn } from './ProfileWidgetRenderer';
import { Copy, Wallet, Edit, Save, PaintBucket, Layers, Crown, Eye, EyeOff, Sparkles, MessageSquare, UserPlus, Heart, Eye as EyeIcon, Zap, Music } from 'lucide-react';
import { authAPI, userAPI, postAPI, profileAPI } from '../services/api';
import ProfileV2Modules, { ProfileV2Module } from './ProfileV2Modules';
import { factionVisualClass, profileThemeStyle, resolveProfileTheme, type ProfileThemeTokens } from '../profileV2Themes';
import VideoModal from './VideoModal';
import ProgressionPanel from './ProgressionPanel';
import ParticipationLedgerPanel from './ParticipationLedgerPanel';
import { USER_FACING_PROGRESSION_ENABLED } from '../config';
import { progressionAPI } from '../services/api';
import { progressionUnlockClassNames } from '../utils/progressionUnlockCosmetics';
import { badgePresentation, normalizeCosmeticsPrefs } from '../utils/applyProgressionCosmetics';
import { notifyParticipationActivity } from '../utils/participationActivity';
import { previewModulesForViewer } from '../utils/profileViewerState';
import { atmosphereFromThemeTokens } from '../utils/personalWorldAtmosphere';

interface ProfileGridProps {
  onOpenAdmin?: () => void;
  onFollowUpdate?: () => void;
  user: User;
  onTip?: (creatorId: string) => void;
  onProfileUpdate?: (updates: Partial<User>) => void;
  creatorModeEnabled?: boolean;
  onUsernameClick?: (userId: string) => void;
  onEditSubscriptionTiers?: () => void;
  /** Opens canonical Profile Studio (ThemeEditor) with REWARDS tab; legacy appearance modal if omitted. */
  onOpenProfileStudio?: () => void;
  presentation?: 'classic' | 'personal-world';
  viewerPreview?: import('../utils/profileViewerState').ProfileViewerState;
  onLayoutThemeResolved?: (theme: ProfileThemeTokens) => void;
}

interface Post {
  _id: string;
  title: string;
  mediaUrl: string;
  thumbnailUrl: string;
  author: { _id: string; username: string; avatar: string };
  createdAt: string;
  type: string;
  description?: string;
  likesCount?: number;
  commentsCount?: number;
}

const SparkleTrail: React.FC = () => {
  const [sparkles, setSparkles] = useState<Array<{ id: number; x: number; y: number; color: string }>>([]);
  const sparkleId = useRef(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const colors = ['#FF00FF', '#39FF14', '#00FFFF', '#FFFF00', '#FF0080'];
      const newSparkle = {
        id: sparkleId.current++,
        x: e.clientX,
        y: e.clientY,
        color: colors[Math.floor(Math.random() * colors.length)]
      };
      setSparkles(prev => [...prev.slice(-15), newSparkle]);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {sparkles.map((sparkle) => (
        <div
          key={sparkle.id}
          className="absolute w-2 h-2"
          style={{
            left: sparkle.x,
            top: sparkle.y,
            backgroundColor: sparkle.color,
            borderRadius: '50%',
            transform: 'translate(-50%, -50%)',
            animation: 'ping 0.6s ease-out forwards, fadeOut 0.6s ease-out forwards'
          }}
        />
      ))}
      <style>{`@keyframes fadeOut { to { opacity: 0; } }`}</style>
    </div>
  );
};

const VisitorCounter: React.FC = () => {
  return (
    <div className="flex items-center gap-2 text-[10px] font-mono text-[#39FF14]">
      <EyeIcon size={12} />
      <span>PROFILE VIEWS UNAVAILABLE</span>
    </div>
  );
};

const MarqueeText: React.FC<{ text: string; user: User }> = ({ text, user }) => (
  <div className="w-full overflow-hidden bg-black/60 border-y border-[#39FF14]/30 py-1">
    <div className="whitespace-nowrap animate-[marquee_15s_linear_infinite] text-[11px] font-mono text-[#FF00FF]">
      <span className="mx-8">★ WELCOME TO {user.username.toUpperCase()}'S CYBER-PROFILE ★</span>
      <span className="mx-8">{text}</span>
      <span className="mx-8">★ ADD ME TO YOUR TOP FRIENDS ★</span>
      <span className="mx-8">{text}</span>
      <span className="mx-8">★ SEND ME A MESSAGE ★</span>
    </div>
    <style>{`@keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }`}</style>
  </div>
);

const MoodStatus: React.FC<{ mood?: string }> = ({ mood }) => {
  const moods = [
    { emoji: '⚡', text: 'HACKING THE MAINFRAME' },
    { emoji: '💜', text: 'IN LOVE WITH THE MATRIX' },
    { emoji: '🔥', text: 'BURNING BRIGHT' },
    { emoji: '🌙', text: 'NIGHT OWL MODE' },
    { emoji: '💻', text: 'CODING...' },
    { emoji: '🎵', text: 'VIBING TO SYNTHWAVE' }
  ];
  const [defaultMood] = useState(moods[Math.floor(Math.random() * moods.length)]);
  const displayMood = mood || defaultMood.text;
  const emoji = moods.find(m => m.text === displayMood)?.emoji || '⚡';

  return (
    <div className="flex items-center gap-2 bg-black/40 px-3 py-1 rounded border border-[#39FF14]/30">
      <span className="text-lg">{emoji}</span>
      <span className="text-[10px] font-mono text-[#39FF14]">{displayMood}</span>
    </div>
  );
};

const OnlineNow: React.FC = () => (
  <div className="flex items-center gap-2">
    <div className="relative">
      <div className="w-3 h-3 bg-[#39FF14] rounded-full animate-pulse" />
      <div className="absolute inset-0 w-3 h-3 bg-[#39FF14] rounded-full animate-ping opacity-50" />
    </div>
    <span className="text-[10px] font-mono text-[#39FF14]">ONLINE NOW</span>
  </div>
);

const AboutMeSection: React.FC<{ user: User; bio: string }> = ({ user, bio }) => (
  <div className="bg-black/60 backdrop-blur-md border-2 border-[#FF00FF] p-4 relative overflow-hidden">
    <div className="absolute top-0 left-0 right-0 h-6 bg-gradient-to-r from-[#FF00FF] via-[#FF00FF]/50 to-[#FF00FF] flex items-center px-3">
      <span className="text-black text-[10px] font-bold font-mono">ABOUT_ME.txt</span>
    </div>
    <div className="mt-6 space-y-3">
      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
        <div className="text-gray-500">NAME:</div>
        <div className="text-white">{user.username}</div>
        <div className="text-gray-500">FACTION:</div>
        <div className="text-[#39FF14]">{user.faction || 'UNAFFILIATED'}</div>
        <div className="text-gray-500">STATUS:</div>
        <div className="text-[#FF00FF]">ACTIVE NODE</div>
        <div className="text-gray-500">MEMBER SINCE:</div>
        <div className="text-white">
          {user.memberSince ? new Date(user.memberSince).toLocaleDateString() : 'UNKNOWN'}
        </div>
        <div className="text-gray-500">VERIFIED:</div>
        <div className={user.isVerified ? 'text-[#39FF14]' : 'text-gray-500'}>
          {user.isVerified ? '✓ VERIFIED' : 'UNVERIFIED'}
        </div>
        <div className="text-gray-500">AGE VERIFIED:</div>
        <div className={user.isAgeVerified ? 'text-[#FF00FF]' : 'text-gray-500'}>
          {user.isAgeVerified ? '✓ 18+ CONFIRMED' : 'NOT VERIFIED'}
        </div>
      </div>
      <div className="border-t border-gray-800 pt-3">
        <p className="text-[11px] text-gray-300 leading-relaxed font-mono">{bio}</p>
      </div>
      {user.interests && user.interests.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2">
          {user.interests.map((interest, i) => (
            <span key={i} className="text-[9px] px-2 py-1 bg-[#39FF14]/20 text-[#39FF14] border border-[#39FF14]/30 rounded">
              #{interest}
            </span>
          ))}
        </div>
      )}
      {(!user.interests || user.interests.length === 0) && (
        <div className="flex flex-wrap gap-2 pt-2">
          <span className="text-[9px] px-2 py-1 bg-[#39FF14]/20 text-[#39FF14] border border-[#39FF14]/30 rounded">#Cyberpunk</span>
          <span className="text-[9px] px-2 py-1 bg-[#FF00FF]/20 text-[#FF00FF] border border-[#FF00FF]/30 rounded">#Matrix</span>
          <span className="text-[9px] px-2 py-1 bg-[#00FFFF]/20 text-[#00FFFF] border border-[#00FFFF]/30 rounded">#Hacker</span>
        </div>
      )}
    </div>
  </div>
);

const ContactButtons: React.FC<{ onMessage?: () => void; onAddFriend?: () => void; isFollowing?: boolean }> = ({ onMessage, onAddFriend, isFollowing }) => (
  <div className="grid grid-cols-2 gap-2">
    <button
      onClick={onMessage}
      className="flex items-center justify-center gap-2 px-4 py-3 bg-[#39FF14]/10 border-2 border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14] hover:text-black transition-all group"
    >
      <MessageSquare size={16} className="group-hover:scale-110 transition-transform" />
      <span className="text-[10px] font-bold font-mono">SEND_MSG</span>
    </button>
    <button
      onClick={onAddFriend}
      className={`flex items-center justify-center gap-2 px-4 py-3 border-2 transition-all group ${
        isFollowing
          ? 'bg-[#FF00FF] border-[#FF00FF] text-black'
          : 'bg-[#FF00FF]/10 border-[#FF00FF] text-[#FF00FF] hover:bg-[#FF00FF] hover:text-black'
      }`}
    >
      <UserPlus size={16} className="group-hover:scale-110 transition-transform" />
      <span className="text-[10px] font-bold font-mono">{isFollowing ? 'FOLLOWING' : 'FOLLOW'}</span>
    </button>
  </div>
);

const ProfileGrid: React.FC<ProfileGridProps> = ({
  user,
  onTip,
  onProfileUpdate,
  onUsernameClick,
  onOpenAdmin,
  onEditSubscriptionTiers,
  onOpenProfileStudio,
  presentation = 'classic',
  viewerPreview = 'owner',
  onLayoutThemeResolved,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDesignOpen, setIsDesignOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [localUser, setLocalUser] = useState(user);
  const [isHudVisible, setIsHudVisible] = useState(true);
  const [isFollowing, setIsFollowing] = useState(user.isFollowing || false);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [selectedVideoForModal, setSelectedVideoForModal] = useState<any>(null);
  const [localTheme, setLocalTheme] = useState<ProfileTheme>(user.theme || {
    backgroundImage: '',
    backgroundColor: '#0a0a0a',
    customCss: '',
    fontFamily: 'mono',
    accentColor: '#39FF14'
  });
  const authorizedBackground = useMediaUrl(localTheme.backgroundImage);
  const authorizedBackgroundVideo = useMediaUrl(
    (localTheme as ProfileTheme & { backgroundVideo?: string }).backgroundVideo,
  );
  const [bio, setBio] = useState(user.bio);
  const [showSparkles, setShowSparkles] = useState(true);
  const [v2Modules, setV2Modules] = useState<ProfileV2Module[]>([]);
  const [v2Owner, setV2Owner] = useState<Record<string, unknown> | null>(null);
  const [v2Layout, setV2Layout] = useState<Record<string, unknown> | null>(null);
  const [progressionCosmeticClass, setProgressionCosmeticClass] = useState('');
  const cosmeticsPrefs = normalizeCosmeticsPrefs(
    (v2Layout as { progressionCosmetics?: Record<string, unknown> } | null)?.progressionCosmetics,
  );
  const displayV2Modules =
    presentation === 'personal-world' && v2Modules.length
      ? previewModulesForViewer(v2Modules, viewerPreview)
      : v2Modules;
  const isPersonalWorld = presentation === 'personal-world';

  const handleFollow = async () => {
    try {
      const userId = user.id;
      const response = await userAPI.followUser(userId);
      if (response.data?.success) {
        setIsFollowing(response.data.isFollowing);
        // Trigger refresh of following list across app
        window.dispatchEvent(new Event('followingUpdated'));
        notifyParticipationActivity('follow');
      } else {
        console.error('Follow response error:', response.data);
      }
    } catch (err) {
      console.error('Follow failed:', err);
      alert('Failed to follow/unfollow user');
    }
  };

  const handleSave = async () => {
    if (!isEditing) {
      setIsEditModalOpen(true);
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      await userAPI.saveProfile({
        bio,
        theme: localTheme,
      });
      // Update localStorage so session stays fresh
      const storedUser = localStorage.getItem('cdUser');
      if (storedUser) {
        const u = JSON.parse(storedUser);
        u.bio = bio;
        u.theme = localTheme;
        localStorage.setItem('cdUser', JSON.stringify(u));
      }
      onProfileUpdate?.({ bio, theme: localTheme });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
      setIsEditing(false);
    } catch (err) {
      setSaveError('SAVE_FAILED');
      setTimeout(() => setSaveError(null), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (!localStorage.getItem('cdToken')) return;
        const { data } = await authAPI.getMe();
        if (data.user) {
          setBio(data.user.bio || user.bio);
          if (data.user.theme) setLocalTheme(data.user.theme);
        }
        const mine = await profileAPI.getMine();
        const payload = mine.data?.data || {};
        setV2Modules(payload.modules || []);
        setV2Layout(payload.layout || null);
        const themeTokens = payload.layout?.theme as ProfileThemeTokens | undefined;
        if (themeTokens && onLayoutThemeResolved) onLayoutThemeResolved(themeTokens);
        const ownerBase = {
          ...user,
          ...(payload.profile || {}),
          ...(payload.owner || {}),
          id: user.id,
          _id: user.id,
        };
        const prefs = normalizeCosmeticsPrefs(payload.layout?.progressionCosmetics);
        if (USER_FACING_PROGRESSION_ENABLED) {
          try {
            const progression = await progressionAPI.getUser(String(user.id));
            const unlocked = progression.data?.data?.unlocks?.unlocked || [];
            setProgressionCosmeticClass(progressionUnlockClassNames(unlocked, prefs));
            setV2Owner({
              ...ownerBase,
              progressionBadge: badgePresentation(prefs, unlocked),
            });
          } catch {
            setV2Owner(ownerBase);
          }
        } else {
          setV2Owner(ownerBase);
        }
      } catch (err) {
        // silently fail, use props
      }
    };
    void fetchProfile();
    const onProfileV2Updated = () => void fetchProfile();
    window.addEventListener('profileV2Updated', onProfileV2Updated);
    return () => window.removeEventListener('profileV2Updated', onProfileV2Updated);
  }, [user.id]);

  // Load user's posts
  useEffect(() => {
    const loadUserPosts = async () => {
      console.log('PROFILE GRID: user object =', user);
      console.log('PROFILE GRID: user.id =', user?.id);
      console.log('PROFILE GRID: user.username =', user?.username);
      
      if (!user?.id && !user?.username) {
        console.log('PROFILE GRID: No user ID or username, skipping fetch');
        setUserPosts([]);
        return;
      }
      
      setIsLoadingPosts(true);
      try {
        // Pass author ID to backend for server-side filtering
        console.log('PROFILE GRID: Fetching posts with author =', user.id);
        const response = await postAPI.getPosts({ 
          author: user.id,
          limit: 100 
        });
        console.log('POSTS RESPONSE:', response);
        console.log('POSTS RESPONSE.data:', response.data);
        console.log('POSTS RESPONSE.data.data:', response.data?.data);
        
        const allPosts = response.data?.data || response.data || [];
        console.log('ALL POSTS EXTRACTED:', allPosts);
        console.log('ALL POSTS - IS ARRAY?', Array.isArray(allPosts));
        console.log('ALL POSTS LENGTH:', allPosts.length);
        
        if (!Array.isArray(allPosts)) {
          console.log('NOT AN ARRAY - setting empty');
          setUserPosts([]);
          return;
        }
        
        // Backend already filters by author, no need to filter again
        console.log('SETTING USER POSTS:', allPosts.length, 'posts');
        setUserPosts(allPosts || []);
      } catch (err) {
        console.error('POSTS FETCH ERROR:', err);
        console.error('User ID:', user.id);
        console.error('User object:', user);
        setUserPosts([]);
      } finally {
        setIsLoadingPosts(false);
      }
    };
    
    if (user?.id || user?.username) {
      loadUserPosts();
    } else {
      setUserPosts([]);
    }
  }, [user?.id, user?.username]);

  return (
    <div
      className={`w-full min-h-full flex flex-col items-center p-2 md:p-8 relative transition-all duration-500 ${progressionCosmeticClass}`}
      id="profile-root"
      style={{ backgroundColor: localTheme.backgroundColor }}
    >
      {showSparkles &&
        !(
          isPersonalWorld &&
          atmosphereFromThemeTokens((v2Layout?.theme as ProfileThemeTokens) || null) === 'matrix'
        ) && <SparkleTrail />}

      <div className="fixed inset-0 z-[1] pointer-events-none">
        {!localTheme.backgroundImage && (
          <div className="absolute inset-0" style={{ backgroundColor: localTheme.backgroundColor || '#0a0a0a' }} />
        )}
        {authorizedBackgroundVideo && (
          <video
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
            src={authorizedBackgroundVideo}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden
          />
        )}
        {localTheme.backgroundImage && !authorizedBackgroundVideo && (
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-700"
            style={{ backgroundImage: `url('${authorizedBackground || ''}')` }}
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(57,255,20,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(57,255,20,0.03)_1px,transparent_1px)] [background-size:32px_32px]" />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,0,0,0.1)_2px,rgba(0,0,0,0.1)_4px)] pointer-events-none" />
        <div className={`absolute inset-0 bg-black/40 transition-opacity duration-500 ${isHudVisible ? 'opacity-100' : 'opacity-0'}`} />
      </div>


      <div className={`relative z-20 w-full max-w-5xl mb-4 transition-all duration-500 ${isHudVisible ? 'opacity-100' : 'opacity-0'}`}>
        <MarqueeText text="THANKS FOR VISITING MY PROFILE! DROP A COMMENT BELOW!" user={user} />
      </div>

      <div className="relative z-20 w-full max-w-5xl mb-4"><ProgressionPanel userId={user.id} spotlightDimensionOverride={cosmeticsPrefs.spotlightDimension} /></div>
      <div className="relative z-20 w-full max-w-5xl mb-4"><ParticipationLedgerPanel ownProfile /></div>

      <div className={`
        sticky top-16 md:top-0 z-20 w-full max-w-5xl flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6
        border-2 border-[#39FF14]/50 pb-4 gap-4 bg-black/80 p-4 backdrop-blur-md transition-all duration-500
        ${isHudVisible ? 'translate-y-0 opacity-100' : '-translate-y-20 opacity-0 pointer-events-none'}
        shadow-[0_0_30px_rgba(57,255,20,0.2)]
      `}>
        <div className="flex items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#39FF14] tracking-widest uppercase flex items-center gap-2">
              <Zap size={20} className="animate-pulse" />
              {user.username}'s Holo-Deck
              {isEditing && <Layers size={16} className="animate-bounce text-[#FF00FF]" />}
            </h2>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <p className="text-[10px] text-gray-500 font-mono">
                FACTION: <span className="text-[#39FF14]">{user.faction || 'UNAFFILIATED'}</span>
              </p>
              {v2Owner?.progressionBadge && (
                <p
                  data-testid="progression-badge"
                  className="inline-flex items-center gap-1 border border-[#ff00ff]/40 bg-[#ff00ff]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#ff9cf7]"
                >
                  <Sparkles size={11} />
                  {(v2Owner.progressionBadge as { name: string }).name}
                </p>
              )}
              <VisitorCounter />
            </div>
          </div>
          <MoodStatus mood={user.mood} />
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowSparkles(!showSparkles)}
            className={`px-3 py-2 border transition-all ${showSparkles ? 'border-[#FF00FF] text-[#FF00FF]' : 'border-gray-700 text-gray-500'}`}
            title="Toggle Sparkles"
          >
            <Sparkles size={14} />
          </button>
          <button onClick={() => setIsHudVisible(false)} className="px-3 py-2 border border-gray-700 text-gray-400 hover:text-white bg-black/50" title="Hide Interface">
            <EyeOff size={14} />
          </button>
          <button
            type="button"
            data-testid="open-profile-studio"
            onClick={() => (onOpenProfileStudio ? onOpenProfileStudio() : setIsDesignOpen(true))}
            className="flex items-center gap-2 px-4 py-2 border border-gray-700 text-gray-400 text-xs font-bold hover:border-[#39FF14] hover:text-[#39FF14] transition-all bg-black/50"
          >
            <PaintBucket size={14} /> {onOpenProfileStudio ? 'PROFILE STUDIO' : 'DESIGN'}
          </button>
          <button onClick={() => onTip?.(user.id)} className="flex items-center gap-2 px-4 py-2 bg-[#FF00FF]/10 border border-[#FF00FF] text-[#FF00FF] text-xs font-bold hover:bg-[#FF00FF] hover:text-black transition-all">
            <Crown size={14} /> TIP CREATOR
          </button>
          <GlitchButton onClick={handleSave} variant={isEditing ? 'danger' : 'primary'} className="h-9 px-4" disabled={isSaving}>
            {isSaving ? <><Save size={14} /> SAVING...</> : isEditing ? <><Save size={14} /> {saveSuccess ? 'SAVED ✓' : 'SAVE'}</> : <><PaintBucket size={14} /> DESIGN</>}
          </GlitchButton>
          <button 
            onClick={() => setIsEditModalOpen(true)}
            className="h-9 px-4 bg-[#39FF14]/10 border border-[#39FF14] text-[#39FF14] rounded font-bold text-xs hover:bg-[#39FF14]/20 transition-all flex items-center gap-1"
          >
            <Edit size={14} /> EDIT PROFILE
          </button>
          {onUsernameClick && user.id && (
            <button
              type="button"
              onClick={() => onUsernameClick(user.id)}
              className="h-9 px-4 border border-cyan-500/60 text-cyan-300 rounded font-bold text-xs hover:bg-cyan-500/10 transition-all flex items-center gap-1"
              data-testid="own-profile-public-v2"
            >
              <Eye size={14} /> PUBLIC PROFILE (V2)
            </button>
          )}
          {user.isCreator && onEditSubscriptionTiers && <button onClick={onEditSubscriptionTiers} className="h-9 px-4 bg-[#FF00FF]/10 border border-[#FF00FF] text-[#FF00FF] rounded font-bold text-xs hover:bg-[#FF00FF]/20 transition-all flex items-center gap-1"><Crown size={14} /> EDIT TIERS</button>}
          {user.isAdmin === true && (
            <button 
              onClick={onOpenAdmin}
              className="h-9 px-4 bg-[#FF00FF]/20 border border-[#FF00FF] text-[#FF00FF] rounded font-bold text-xs hover:bg-[#FF00FF]/30 transition-all flex items-center gap-1"
            >
              <Crown size={14} /> ADMIN
            </button>
          )}
          {saveError && <span className="text-red-500 text-[10px] font-mono">{saveError}</span>}
        </div>
      </div>

      {!isHudVisible && (
        <button onClick={() => setIsHudVisible(true)} className="fixed top-24 right-4 z-30 bg-black/60 backdrop-blur border-2 border-[#39FF14] text-[#39FF14] p-3 rounded-full shadow-[0_0_20px_#39FF14] animate-bounce">
          <Eye size={24} />
        </button>
      )}

      <div className={`
        relative z-10 w-full max-w-5xl transition-all duration-700
        ${isEditing ? 'shadow-[0_0_30px_rgba(57,255,20,0.1)] border-dashed border-2 border-[#39FF14]/40 rounded-lg p-2 md:p-4' : ''}
        opacity-100 scale-100
      `}>
        {v2Modules.length > 0 && v2Owner && (() => {
          const faction = String(v2Owner.faction || user.faction);
          const layout = v2Layout as { factionStarterTheme?: 'full' | 'partial' | 'off'; theme?: Record<string, unknown> } | null;
          const resolvedTheme = resolveProfileTheme(
            faction,
            layout?.factionStarterTheme || 'full',
            { ...(layout?.theme || {}), ...(localTheme as Partial<ProfileThemeTokens>) },
          );
          return (
          <div
            className={`mb-8 profile-v2-page rounded-lg overflow-hidden border border-[#39FF14]/30 ${factionVisualClass(faction)}`}
            style={profileThemeStyle(resolvedTheme)}
            data-testid="own-profile-v2-modules"
          >
            <ProfileV2Modules modules={displayV2Modules} userId={user.id} owner={v2Owner} posts={userPosts} preview />
          </div>
          );
        })()}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">

          {/* LEFT COLUMN */}
          <div className="space-y-4">
            <div className="bg-black/80 backdrop-blur-md border-2 border-[#39FF14] p-4 relative group">
              <div className="relative">
                <SecureImage
                  src={user.avatar}
                  alt="Avatar"
                  className="w-full aspect-square object-cover border-2 border-[#39FF14] grayscale group-hover:grayscale-0 transition-all duration-300"
                />
                <div className="absolute inset-0 border-2 border-[#39FF14] animate-ping opacity-20" />
                <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-[#FF00FF]" />
                <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-[#FF00FF]" />
                <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-[#FF00FF]" />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-[#FF00FF]" />
              </div>

              {/* Username UNDER avatar */}
              <div className="mt-4 text-center">
                <div className="bg-[#39FF14] text-black text-lg font-bold px-4 py-2 font-mono inline-block rounded-sm mb-4">
                  {user.username}
                </div>
              </div>

              <div className="mt-4 text-center">
                <OnlineNow />
              </div>

              {/* Real Stats */}
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="bg-black/50 p-2 border border-gray-800">
                  <div className="text-[#FF00FF] text-lg font-bold">{user.followingCount ?? 0}</div>
                  <div className="text-[8px] text-gray-500 font-mono">FOLLOWING</div>
                </div>
                <div className="bg-black/50 p-2 border border-gray-800">
                  <div className="text-[#39FF14] text-lg font-bold">{user.followersCount ?? 0}</div>
                  <div className="text-[8px] text-gray-500 font-mono">FOLLOWERS</div>
                </div>
                <div className="bg-black/50 p-2 border border-gray-800">
                  <div className="text-[#00FFFF] text-lg font-bold">{user.postsCount ?? 0}</div>
                  <div className="text-[8px] text-gray-500 font-mono">POSTS</div>
                </div>
              </div>
            </div>

            {/* UPLOADS SECTION - MOVED TO TOP */}
            <div className="mt-6 border-t-4 border-[#39FF14] pt-6 w-full bg-black/50 p-4">
              <div className="mb-4 text-center">
                <h2 className="text-[#39FF14] font-bold text-xl tracking-widest border-b-4 border-[#39FF14] pb-4 animate-pulse">🎬 UPLOADS ({userPosts.length}) 🎬</h2>
              </div>
              {isLoadingPosts ? (
                <div className="text-center text-gray-500 py-8 font-mono">LOADING POSTS...</div>
              ) : !userPosts || userPosts.length === 0 ? (
                <div className="text-center text-gray-500 py-8 border border-gray-800 rounded p-4">NO POSTS YET</div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {userPosts.map((post) => (
                    <div
                      key={post._id}
                      onClick={() => setSelectedVideoForModal({
                        id: post._id,
                        url: post.mediaUrl,
                        mediaUrl: post.mediaUrl,
                        title: post.title,
                        description: post.description || '',
                        user: post.author,
                        likes: post.likesCount || 0,
                        comments: post.commentsCount || 0
                      })}
                      className="relative group cursor-pointer overflow-hidden border-2 border-[#39FF14]/50 hover:border-[#39FF14] transition-all duration-300 aspect-square"
                    >
                      {post.thumbnailUrl || post.mediaUrl ? <SecureImage
                        src={post.thumbnailUrl || post.mediaUrl}
                        alt={post.title || post.description || 'Post'}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      /> : <div className="w-full h-full p-4 bg-gray-950 text-sm text-gray-300 overflow-hidden">
                        {post.description || 'Text post'}
                      </div>}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center">
                        <div className="text-[#39FF14] text-3xl">▶</div>
                        <div className="text-[10px] text-white font-mono mt-2 text-center px-2 truncate">{post.title}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <ContactButtons onMessage={() => {}} onAddFriend={handleFollow} isFollowing={isFollowing} />

            <ProfileWidgetColumn
              widgets={user.profileLayout?.leftZone}
              defaultWidgets={[]}
            />
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-4">
            <AboutMeSection user={user} bio={bio} />

            <ProfileWidgetColumn
              widgets={user.profileLayout?.rightZone}
              defaultWidgets={[
                <div key="topfriends" className="h-72"><TopFriendsWidget userId={user.id} /></div>
              ]}
            />

            <div className="h-48 group">
              <div className="w-full h-full bg-black/80 backdrop-blur-md border-2 border-[#39FF14] p-4 flex flex-col justify-center relative overflow-hidden">
                <div className="absolute top-0 left-0 bg-[#39FF14] text-black text-[9px] font-bold px-2 py-0.5 flex items-center gap-1">
                  <Wallet size={10} /> CRYPTO_VAULT
                </div>
                <div className="mt-2 flex flex-col gap-1">
                  <span className="text-[10px] text-gray-500 uppercase">ETH Address</span>
                  <div className="flex items-center gap-2 bg-black border border-gray-800 p-2 font-mono text-[10px] text-[#39FF14]">
                    <span className="truncate">{user.walletAddress || 'NOT CONNECTED'}</span>
                    <button className="hover:text-white transition-colors"><Copy size={10} /></button>
                  </div>
                </div>
                {user.btcAddress && (
                  <div className="mt-1 flex flex-col gap-1">
                    <span className="text-[10px] text-gray-500 uppercase">BTC Address</span>
                    <div className="flex items-center gap-2 bg-black border border-gray-800 p-2 font-mono text-[10px] text-orange-500">
                      <span className="truncate">{user.btcAddress}</span>
                      <button className="hover:text-white transition-colors"><Copy size={10} /></button>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>



      {/* VIDEO MODAL */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setSelectedPost(null)}
        >
          <div className="relative w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedPost(null)}
              className="absolute -top-10 right-0 text-white hover:text-[#39FF14] text-2xl"
            >
              ✕
            </button>
            <div className="border-2 border-[#39FF14] overflow-hidden">
              <SecureVideo
                src={selectedPost.mediaUrl}
                controls
                autoPlay
                className="w-full h-auto max-h-[70vh] bg-black"
              />
            </div>
            <div className="mt-4 border border-[#39FF14]/30 p-4 bg-black/50">
              <h3 className="text-[#39FF14] font-bold text-sm">{selectedPost.title}</h3>
              <p className="text-gray-400 text-xs mt-2">{new Date(selectedPost.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      )}

      <div className={`mt-8 text-center transition-opacity ${isHudVisible ? 'opacity-100' : 'opacity-0'}`}>
        <div className="text-[9px] text-gray-600 font-mono bg-black/50 px-4 py-2 rounded">
          CYBERDOPE_PROFILE_V3.0 // MYSPACE_PROTOCOL_ENABLED // SYSTEM_STABLE
        </div>
        <div className="mt-2 flex items-center justify-center gap-4 text-[10px] font-mono text-gray-500">
          <span className="flex items-center gap-1"><Heart size={10} className="text-[#FF00FF]" /> Made with love in the Matrix</span>
          <span>|</span>
          <span className="flex items-center gap-1"><Music size={10} className="text-[#39FF14]" /> Now Playing: Cyberpunk Dreams</span>
        </div>
      </div>

      <EditProfileModal
        isOpen={isEditModalOpen}
        currentBio={localUser.bio || ''}
        currentDisplayName={localUser.displayName || ''}
        onClose={() => setIsEditModalOpen(false)}
        onUpdate={(updates) => {
          setLocalUser({ ...localUser, ...updates });
          if (updates.bio) setBio(updates.bio);
          onProfileUpdate?.(updates);
        }}
      />

      <ProfileDesignModal
        isOpen={isDesignOpen}
        onClose={() => setIsDesignOpen(false)}
        currentTheme={localTheme}
        userId={user.id}
        profileLayout={user.profileLayout}
        onLayoutUpdate={(layout) => {
          onProfileUpdate?.({ profileLayout: layout });
        }}
        onSave={async (theme) => {
          setLocalTheme(theme);
          setIsDesignOpen(false);
          // Persist theme to backend immediately
          try {
            await userAPI.saveProfile({ theme });
            const storedUser = localStorage.getItem('cdUser');
            if (storedUser) {
              const u = JSON.parse(storedUser);
              u.theme = theme;
              localStorage.setItem('cdUser', JSON.stringify(u));
            }
          } catch (err) {
            console.warn('Failed to save theme:', err);
          }
        }}
      />

      {/* Video Modal */}
      <VideoModal
        isOpen={!!selectedVideoForModal}
        onClose={() => setSelectedVideoForModal(null)}
        video={selectedVideoForModal}
        currentUser={user}
      />
    </div>
  );
};

export default ProfileGrid;
