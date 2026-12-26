
import React, { lazy, Suspense, useState, useEffect } from 'react';
import AuthPage from './components/AuthPage';
import { authAPI, userAPI, messageAPI } from './services/api';
import { API_BASE_URL, OUTRIDER_ENABLED, DRIPS_MEMORIES_ENABLED } from './config';
import { storageGetItem, storageSetItem, storageRemoveItem } from './utils/safeStorage';
import { exitClassicToExperienceOr, markExperienceReturnPath } from './utils/experienceReturnPath';
import {
  isExperiencePreviewMobileNavEnabled,
  onExperiencePreviewMobileNavChange,
} from './utils/experiencePreviewOptIn';
import type { ComposerStep } from './components/postComposer/publishWizard';

import FirstRunProfileSetup from './components/FirstRunProfileSetup';
import FactionReveal from './components/FactionReveal';
import WalletConnect from './components/WalletConnect';


import { User } from './types';
import { 
  Wallet, Zap, User as UserIcon, Settings, 
  Mail, Bell, Search, LogOut, LayoutGrid, Crown, Plus,
  BarChart3, Home, Compass, Image, Users, Menu, X, Palette, Eye, Flag
} from 'lucide-react';

const VideoFeed = lazy(() => import('./components/Feed'));
const CivilizationWelcomeBanner = lazy(() => import('./components/CivilizationWelcomeBanner'));
const ProfileGrid = lazy(() => import('./components/ProfileGrid'));
const TipModal = lazy(() => import('./components/TipModal'));
const UploadModal = lazy(() => import('./components/UploadModal'));
const AgeVerificationModal = lazy(() => import('./components/AgeVerificationModal'));
const NSFWPrompt = lazy(() => import('./components/NSFWPrompt'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const PostComposer = lazy(() => import('./components/PostComposer'));
const ExplorePage = lazy(() => import('./components/ExplorePage'));
const DripFamilyGallery = lazy(() => import('./components/drip/DripFamilyGallery'));
const UserProfilePage = lazy(() => import('./components/UserProfilePage'));
const NotificationPanel = lazy(() => import('./components/NotificationPanel'));
const SubscriptionTiers = lazy(() => import('./components/SubscriptionTiers'));
const SearchSystem = lazy(() => import('./components/SearchSystem'));
const CommentSystem = lazy(() => import('./components/CommentSystem'));
const DMSystem = lazy(() => import('./components/DMSystem'));
const SettingsPage = lazy(() => import('./components/SettingsPage'));
const ThemeEditor = lazy(() => import('./components/ThemeEditor'));
const Stories = lazy(() => import('./components/Stories').then(module => ({ default: module.Stories })));
const CreateStory = lazy(() => import('./components/Stories').then(module => ({ default: module.CreateStory })));
const Groups = lazy(() => import('./components/Groups').then(module => ({ default: module.Groups })));
const OutriderGlass = lazy(() => import('./components/OutriderGlass'));
const CreatorDiscovery = lazy(() => import('./components/CreatorDiscovery'));
const CreatorStudio = lazy(() => import('./components/CreatorStudio'));
const FactionsPage = lazy(() => import('./components/FactionsPage'));
const ParticipationSignalToast = lazy(() => import('./components/ParticipationSignalToast'));
const ExperiencePreviewRouter = lazy(() =>
  import('./components/experience/ExperiencePreviewRouter').then(m => ({ default: m.ExperiencePreviewRouter }))
);

type OnboardingStep = 'auth' | 'faction-reveal' | 'profile-setup' | 'app';
type MainView = 'feed' | 'explore' | 'factions' | 'messages' | 'profile' | 'userprofile' | 'admin' | 'outrider' | 'creator' | 'creators' | 'drip-gallery';
type FeedTab = 'discover' | 'following' | 'faction';
// Cache bust: force redeploy

const routeFromLocation = (): { view: MainView; userId?: string; factionKey?: string } => {
  const segments = window.location.pathname.split('/').filter(Boolean);
  if (segments[0] === 'users' && segments[1]) {
    return { view: 'userprofile', userId: decodeURIComponent(segments[1]) };
  }
  if (segments[0] === 'factions') return { view: 'factions', factionKey: segments[1] ? decodeURIComponent(segments[1]) : undefined };
  if (segments[0] === 'drip-gallery') {
    return { view: 'drip-gallery' };
  }
  if (['feed', 'explore', 'factions', 'messages', 'profile', 'creator', 'creators', 'admin', ...(OUTRIDER_ENABLED ? ['outrider'] : [])].includes(segments[0])) {
    return { view: segments[0] as MainView };
  }
  return { view: 'feed' };
};

const pathForRoute = (view: MainView, identifier?: string) =>
  view === 'userprofile' && identifier ? `/users/${encodeURIComponent(identifier)}` : view === 'factions' && identifier ? `/factions/${encodeURIComponent(identifier)}` : `/${view}`;

const mapApiUser = (apiUser: any): User => ({
  id: apiUser.id || apiUser._id,
  username: apiUser.username,
  walletAddress: apiUser.walletAddress || '',
  btcAddress: apiUser.btcAddress || '',
  avatar: apiUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${apiUser.username}`,
  bio: apiUser.bio || '',
  faction: apiUser.faction || 'Unaffiliated',
  factionColor: apiUser.factionColor,
  zodiacSign: apiUser.zodiacSign,
  factionAssignmentLocked: apiUser.factionAssignmentLocked === true,
  isVerified: apiUser.isVerified || false,
  isAgeVerified: apiUser.isAgeVerified || false,
  isCreator: apiUser.isCreator || false,
  isAdmin: apiUser.isAdmin || false,
  isModerator: apiUser.isModerator || false,
  followersCount: apiUser.followersCount || 0,
  followingCount: apiUser.followingCount || 0,
  postsCount: apiUser.postsCount || 0,
});

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>('auth');
  const [isLoading, setIsLoading] = useState(true);
  const [guestAuthOpen, setGuestAuthOpen] = useState(false);
  
  const initialRoute = routeFromLocation();
  const [currentView, setCurrentView] = useState<MainView>(initialRoute.view);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(initialRoute.userId || null);
  const [sessionRestoreFailed, setSessionRestoreFailed] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [selectedFactionKey, setSelectedFactionKey] = useState<string | null>(initialRoute.factionKey || null);
  const [messageRecipientId, setMessageRecipientId] = useState<string | null>(null);
  const [feedTab, setFeedTab] = useState<FeedTab>('discover');
  const [creatorModeEnabled, setCreatorModeEnabled] = useState(false);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  
  // New modals
  const [isAgeVerificationOpen, setIsAgeVerificationOpen] = useState(false);
  const [agePromptDismissed, setAgePromptDismissed] = useState(false);
  const [isPostComposerOpen, setIsPostComposerOpen] = useState(false);
  const [composerEditPostId, setComposerEditPostId] = useState<string | null>(null);
  const [isSubscriptionTiersOpen, setIsSubscriptionTiersOpen] = useState(false);
  
  // New functional components
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [activePostId, setActivePostId] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<
    'profile' | 'notifications' | 'privacy' | 'wallet' | 'appearance' | 'advanced' | undefined
  >(undefined);
  const [isThemeEditorOpen, setIsThemeEditorOpen] = useState(false);
  const [themeEditorInitialTab, setThemeEditorInitialTab] = useState<
    'design' | 'rewards' | 'modules' | 'access' | 'friends' | 'social' | undefined
  >(undefined);
  const [composerInitialStep, setComposerInitialStep] = useState<ComposerStep>('upload');
  const [composerJourneyStep, setComposerJourneyStep] = useState<ComposerStep>('upload');
  
  // New Feature States
  const [isStoriesOpen, setIsStoriesOpen] = useState(false);
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);
  const [isGroupsOpen, setIsGroupsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  
  // Wallet state (managed by WalletConnect component)
  const [walletAddress, setWalletAddress] = useState<string>('');
  
  const [activeCreatorId, setActiveCreatorId] = useState<string>('');

  // Admin modal state (inside component)
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [showNSFWPrompt, setShowNSFWPrompt] = useState(false);
  const [experienceMobileNavOptIn, setExperienceMobileNavOptIn] = useState(false);

  useEffect(() => {
    const sync = () => setExperienceMobileNavOptIn(isExperiencePreviewMobileNavEnabled());
    sync();
    return onExperiencePreviewMobileNavChange(sync);
  }, []);

  const openMobilePersonalSurface = () => {
    setIsMobileMenuOpen(false);
    if (experienceMobileNavOptIn) window.location.assign('/experience-preview/profile');
    else navigateTo('profile');
  };

  const openMobileCreatorSurface = () => {
    setIsMobileMenuOpen(false);
    if (experienceMobileNavOptIn) window.location.assign('/experience-preview/creator');
    else navigateTo('creator');
  };

  // Initial loading + session restore (validates token against real API)
  useEffect(() => {
    const restore = async () => {
      setIsLoading(true);
      setSessionRestoreFailed(false);
      const token = storageGetItem('cdToken');
      const storedUser = storageGetItem('cdUser');

      if (!token || !storedUser) {
        // No credentials at all — go to auth
        setIsLoading(false);
        return;
      }

      try {
        // Validate token with a 8s timeout (Render cold starts can be slow)
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);

        const res = await fetch(
          `${API_BASE_URL}/auth/me`,
          { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal }
        );
        clearTimeout(timeout);

        if (res.ok) {
          const data = await res.json();
          const freshUser = data.user || JSON.parse(storedUser);
          storageSetItem('cdUser', JSON.stringify(freshUser));
          setUser(mapApiUser(freshUser));
          setOnboardingStep('app');
        } else if ([401, 403].includes(res.status)) {
          // Token invalid or expired — wipe and send to auth
          storageRemoveItem('cdToken');
          storageRemoveItem('cdUser');
        } else {
          setSessionRestoreFailed(true);
        }
      } catch (e) {
        // Preserve credentials through transient backend failures/cold starts.
        // Cached roles are not activated until the server validates them.
        setSessionRestoreFailed(true);
      }

      setIsLoading(false);
    };
    restore();
  }, [restoreAttempt]);

  useEffect(() => {
    const handlePopState = () => {
      const route = routeFromLocation();
      setCurrentView(route.view);
      setSelectedUserId(route.userId || null);
      setSelectedFactionKey(route.factionKey || null);
      setIsMobileMenuOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Verification is unavailable; display its explanation only on explicit request.

  // Fetch unread notifications count periodically
  useEffect(() => {
    if (!user) return;

    const refreshUnreadCounts = async () => {
      try {
        const [notificationRes, messageRes] = await Promise.all([
          userAPI.getUnreadCount(),
          messageAPI.getUnreadMessageCount(),
        ]);
        if (notificationRes.data?.success) {
          setUnreadNotifications(notificationRes.data.unreadCount);
        }
        if (messageRes.data?.success) {
          setUnreadMessages(messageRes.data.unreadCount);
        }
      } catch (error) {
        console.error('Failed to fetch unread counts:', error);
      }
    };

    void refreshUnreadCounts();
    const onCountsUpdated = () => { void refreshUnreadCounts(); };
    window.addEventListener('notificationsUpdated', onCountsUpdated);
    window.addEventListener('messagesUpdated', onCountsUpdated);
    const interval = setInterval(refreshUnreadCounts, 30000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('notificationsUpdated', onCountsUpdated);
      window.removeEventListener('messagesUpdated', onCountsUpdated);
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let service: typeof import('./services/socket').socketService | undefined;
    let cancelled = false;
    void import('./services/socket').then(({ socketService }) => {
      if (cancelled) return;
      service = socketService;
      socketService.connect(user.id);
      socketService.onNotification(() => {
        window.dispatchEvent(new Event('notificationsUpdated'));
      });
      socketService.onMessage((payload: { recipient?: { _id?: string } }) => {
        if (payload?.recipient?._id === user.id) {
          window.dispatchEvent(new Event('messagesUpdated'));
        }
      });
    });
    return () => {
      cancelled = true;
      service?.offNotification();
      service?.offMessage();
      service?.disconnect();
    };
  }, [user?.id]);

  // 1. Auth Success -> Handle Routing based on user status
  const handleLoginSuccess = (isNewUser: boolean) => {
    const storedUser = storageGetItem('cdUser');
    if (storedUser) {
      try {
        setUser(mapApiUser(JSON.parse(storedUser)));
      } catch (e) {
        console.error('Failed to parse user:', e);
      }
    }
    setGuestAuthOpen(false);
    if (isNewUser) {
      try {
        const parsed = storedUser ? JSON.parse(storedUser) : null;
        const assigned = parsed?.faction && parsed.faction !== 'Unaffiliated';
        setOnboardingStep(assigned ? 'faction-reveal' : 'profile-setup');
      } catch {
        setOnboardingStep('profile-setup');
      }
    } else {
      setOnboardingStep('app');
    }
  };

  const handleFirstRunComplete = (updates: Partial<User>, openStudio: boolean) => {
    handleProfileUpdate(updates);
    setOnboardingStep('app');
    const returningToPublicProfile = currentView === 'userprofile' && Boolean(selectedUserId);
    setCurrentView(returningToPublicProfile ? 'userprofile' : openStudio ? 'profile' : 'explore');
    setIsThemeEditorOpen(!returningToPublicProfile && openStudio);
  };

  // Tip Modal Handler
  const handleTipClick = (creatorId: string) => {
    setActiveCreatorId(creatorId);
    setIsTipModalOpen(true);
  };

  // Handle profile updates from profile save
  const handleProfileUpdate = (updates: Partial<User>) => {
    if (user) {
      const updated = { ...user, ...updates };
      setUser(updated);
      const storedUser = storageGetItem('cdUser');
      if (storedUser) {
        try {
          const u = JSON.parse(storedUser);
          storageSetItem('cdUser', JSON.stringify({ ...u, ...updates }));
        } catch (e) {}
      }
    }
  };

  // Handle Age Verification from Settings
  const handleVerificationUpdate = (status: boolean) => {
    if (user) {
      setUser({ ...user, isAgeVerified: status });
      const storedUser = storageGetItem('cdUser');
      if (storedUser) {
        try {
          const u = JSON.parse(storedUser);
          u.isAgeVerified = status;
          storageSetItem('cdUser', JSON.stringify(u));
        } catch (e) {}
      }
    }
  };

  // Logout function - clears all local state and auth
  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Local logout must still complete if the server is unavailable.
    } finally {
      storageRemoveItem('cdToken');
      storageRemoveItem('cdUser');
      setIsTipModalOpen(false);
      setActiveCreatorId('');
      setUser(null);
      setOnboardingStep('auth');
      setCurrentView('feed');
      window.history.replaceState({}, '', '/');
    }
  };

  // Navigation handler - switches between main views
  const navigateTo = (view: MainView, userId?: string) => {
    if (view === 'userprofile' && userId) {
      setSelectedUserId(userId);
    }
    if (view === 'factions') setSelectedFactionKey(userId || null);
    setCurrentView(view);
    const nextPath = pathForRoute(view, userId);
    if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath);
    setIsMobileMenuOpen(false);
  };

  const handleViewUserProfile = (userId: string) => {
    if (!userId) return;
    navigateTo('userprofile', userId);
  };

  const handleMessageUser = (userId: string) => {
    setMessageRecipientId(userId);
    navigateTo('messages');
  };

  // Handle post publish
  const handlePublishPost = (post: any) => {
    console.log('Publishing post:', post);
    setIsPostComposerOpen(false);
  };

  // Handle subscription tiers save
  const handleSaveTiers = (tiers: import('./types').SubscriptionTier[]) => {
    setUser(current => current ? { ...current, subscriptionTiers: tiers } : current);
    setIsSubscriptionTiersOpen(false);
  };

  // Handle creator mode toggle from Settings
  const handleCreatorModeToggle = (enabled: boolean) => {
    setCreatorModeEnabled(enabled);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // CMD+K for search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      // ESC to close modals
      if (e.key === 'Escape') {
        if (isSearchOpen) setIsSearchOpen(false);
        if (isNotificationsOpen) setIsNotificationsOpen(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, isNotificationsOpen]);

  // --- RENDER FLOW ---

  // Loading Screen
  if (isLoading) {
    return (
      <div className="fixed inset-0 z-[300] bg-black flex flex-col items-center justify-center">
        <div className="relative mb-8">
          <div className="w-20 h-20 rounded-full border-4 border-gray-800" />
          <div className="absolute inset-0 rounded-full border-4 border-[#39FF14] border-t-transparent animate-spin" />
        </div>
        <h1 className="text-2xl font-bold tracking-tighter italic text-white mb-2">CYBER//DOPE</h1>
        <p className="text-[#39FF14] font-mono text-sm animate-pulse">INITIALIZING...</p>
      </div>
    );
  }

  // Public profile routes remain useful without a session. Authenticated actions
  // open login while the canonical URL and profile context stay intact.
  if (sessionRestoreFailed) return <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-4 px-6 text-center"><p className="text-white">Your session is saved. The network is temporarily unavailable.</p><button onClick={() => setRestoreAttempt(value => value + 1)} className="border border-[#39FF14] px-5 py-3 text-[#39FF14]">RETRY CONNECTION</button></div>;

  if (!user && currentView === 'userprofile' && selectedUserId) {
    if (guestAuthOpen) return <AuthPage onLoginSuccess={handleLoginSuccess} />;
    return <UserProfilePage userId={selectedUserId} username={selectedUserId} onBack={() => window.history.length > 1 ? window.history.back() : window.location.assign('/')} onRequireAuth={() => setGuestAuthOpen(true)} />;
  }

  // Step 1: Authentication
  if (!user || onboardingStep === 'auth') {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  if (onboardingStep === 'faction-reveal' && user) {
    return (
      <FactionReveal
        onComplete={() => setOnboardingStep('profile-setup')}
        initialFaction={user.faction}
      />
    );
  }

  if (onboardingStep === 'profile-setup' && user) {
    return <FirstRunProfileSetup user={user} onComplete={handleFirstRunComplete} />;
  }

  if (
    user &&
    onboardingStep === 'app' &&
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith('/experience-preview')
  ) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-black text-white flex items-center justify-center">Loading preview…</div>}>
        <ExperiencePreviewRouter
          user={user}
          unreadNotifications={unreadNotifications}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onOpenSettings={() => {
            setSettingsInitialTab('appearance');
            setIsSettingsOpen(true);
          }}
          composerStep={composerJourneyStep}
          onCommentClick={(postId) => {
            setActivePostId(postId);
            setIsCommentsOpen(true);
          }}
          onTipClick={handleTipClick}
          onCreatorClick={(username) => {
            if (!username) return;
            markExperienceReturnPath();
            window.location.assign(`/users/${encodeURIComponent(username)}`);
          }}
          onOpenProfileStudio={() => {
            setThemeEditorInitialTab(undefined);
            setIsThemeEditorOpen(true);
          }}
          onOpenProfileStudioModules={() => {
            setThemeEditorInitialTab('modules');
            setIsThemeEditorOpen(true);
          }}
          onOpenComposer={(editId?: string, step?: ComposerStep) => {
            setComposerEditPostId(editId || null);
            const nextStep = step || 'upload';
            setComposerInitialStep(nextStep);
            setComposerJourneyStep(nextStep);
            setIsPostComposerOpen(true);
          }}
          onOpenSubscriptionTiers={() => setIsSubscriptionTiersOpen(true)}
          onOpenAdmin={() => window.location.assign('/admin')}
          onUserRefresh={async () => {
            const response = await authAPI.getMe();
            const nextUser = mapApiUser(response.data.user);
            setUser(nextUser);
            storageSetItem('cdUser', JSON.stringify(nextUser));
          }}
        />
        {isNotificationsOpen && (
          <NotificationPanel
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
            onUserClick={(username) => {
              handleViewUserProfile(username);
              setIsNotificationsOpen(false);
            }}
            onFactionClick={(key) => {
              markExperienceReturnPath();
              window.location.assign(key ? `/factions/${encodeURIComponent(key)}` : '/factions');
              setIsNotificationsOpen(false);
            }}
            onPostClick={(postId) => {
              setActivePostId(postId);
              setIsCommentsOpen(true);
              setIsNotificationsOpen(false);
            }}
            onMessagesClick={(senderId) => {
              markExperienceReturnPath();
              if (senderId) setMessageRecipientId(senderId);
              window.location.assign('/messages');
              setIsNotificationsOpen(false);
            }}
            onProgressionClick={() => {
              window.location.assign('/experience-preview/profile');
              setIsNotificationsOpen(false);
            }}
          />
        )}
        {isSettingsOpen && (
          <SettingsPage
            isOpen={isSettingsOpen}
            initialTab={settingsInitialTab}
            onClose={() => {
              setIsSettingsOpen(false);
              setSettingsInitialTab(undefined);
            }}
            currentUser={{
              name: user.username,
              email: '',
              avatar: user.avatar,
              bio: user.bio,
              isAgeVerified: user.isAgeVerified,
            }}
            onVerify={handleVerificationUpdate}
            onCreatorModeToggle={handleCreatorModeToggle}
            onProfileUpdate={handleProfileUpdate}
          />
        )}
        {isThemeEditorOpen && (
          <ThemeEditor
            isOpen={isThemeEditorOpen}
            initialTab={themeEditorInitialTab}
            onClose={() => {
              setIsThemeEditorOpen(false);
              setThemeEditorInitialTab(undefined);
            }}
          />
        )}
        {isPostComposerOpen && (
          <PostComposer
            isOpen={isPostComposerOpen}
            editPostId={composerEditPostId}
            initialStep={composerInitialStep}
            onStepChange={setComposerJourneyStep}
            onClose={() => {
              setComposerEditPostId(null);
              setIsPostComposerOpen(false);
              setComposerInitialStep('upload');
            }}
            onPublish={handlePublishPost}
          />
        )}
        {isSubscriptionTiersOpen && (
          <SubscriptionTiers
            isOpen={isSubscriptionTiersOpen}
            onClose={() => setIsSubscriptionTiersOpen(false)}
            onSave={handleSaveTiers}
          />
        )}
        {isCommentsOpen && activePostId && (
          <CommentSystem
            isOpen={isCommentsOpen}
            onClose={() => setIsCommentsOpen(false)}
            contentId={activePostId}
            currentUser={{ name: user.username, avatar: user.avatar }}
          />
        )}
        {isTipModalOpen && activeCreatorId && (
          <TipModal isOpen={isTipModalOpen} onClose={() => setIsTipModalOpen(false)} creatorId={activeCreatorId} />
        )}
      </Suspense>
    );
  }

  // Step 4: Main Application
  if (!user) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-black">
        <div className="text-center">
          <div className="text-[#39FF14] font-mono animate-pulse">INITIALIZING...</div>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-black text-[#39FF14] flex items-center justify-center font-mono animate-pulse">LOADING MODULE...</div>}>
    <div className="min-h-screen bg-[var(--background-color,#050505)] text-[var(--primary-color,#39FF14)] font-mono flex flex-col relative overflow-hidden">
      {/* Scanlines Effect */}
      <div className="scanlines-effect fixed inset-0 pointer-events-none z-[1] opacity-30" 
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)'
        }}
      />
      
      {/* 1. Header - Always Visible */}
      <header className="fixed top-0 left-0 w-full z-40 bg-black/95 backdrop-blur-xl border-b border-[var(--primary-color,#39FF14)]/20 h-14 md:h-16 flex items-center justify-between px-3 md:px-4 safe-top">
        {/* Left: Logo + Mobile Menu Button */}
        <div className="flex items-center gap-2">
          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            className={`md:hidden w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
              ['factions', 'outrider', 'creator'].includes(currentView)
                ? 'text-[#39FF14] bg-[#39FF14]/10'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          
          {/* Glitch Logo */}
          <div className="relative group cursor-pointer" onClick={() => navigateTo('feed')}>
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tighter italic text-white mix-blend-difference z-10 relative">
              CYBER//DOPE
            </h1>
            <div className="absolute top-0 left-0 text-[var(--primary-color,#39FF14)] opacity-50 translate-x-[2px] group-hover:translate-x-1 transition-transform hidden sm:block">CYBER//DOPE</div>
            <div className="absolute top-0 left-0 text-[var(--secondary-color,#FF00FF)] opacity-50 translate-x-[-2px] group-hover:translate-x-[-1px] transition-transform hidden sm:block">CYBER//DOPE</div>
          </div>
        </div>

        {/* Desktop Center Navigation - Main Views */}
        <nav className="hidden md:flex items-center gap-1 bg-black/50 rounded-lg p-1 border border-gray-800">
          <NavButton 
            active={currentView === 'feed'}
            onClick={() => navigateTo('feed')}
            icon={Home}
            label="HOME"
          />
          <NavButton 
            active={currentView === 'explore'}
            onClick={() => navigateTo('explore')}
            icon={Compass}
            label="EXPLORE"
          />
          <NavButton active={currentView === 'factions'} onClick={() => navigateTo('factions')} icon={Flag} label="FACTIONS" />
          <NavButton 
            active={currentView === 'messages'}
            onClick={() => setIsPostComposerOpen(true)}
            icon={Plus}
            label="CREATE"
          />
          <NavButton 
            active={currentView === 'messages'}
            onClick={() => navigateTo('messages')}
            icon={Mail}
            label="MESSAGES"
            badge={unreadMessages}
          />
          <NavButton 
            active={currentView === 'profile'}
            onClick={() => navigateTo('profile')}
            icon={UserIcon}
            label="PROFILE"
          />
          <NavButton active={currentView === 'creator'} onClick={() => navigateTo('creator')} icon={Crown} label="CREATOR" />
          {OUTRIDER_ENABLED && <NavButton active={currentView === 'outrider'} onClick={() => navigateTo('outrider')} icon={Eye} label="OUTRIDER" />}
          {(user?.isAdmin === true || user?.isModerator === true) && (
            <NavButton 
              active={currentView === 'admin'}
              onClick={() => navigateTo('admin')}
              icon={UserIcon}
              label="ADMIN"
            />
          )}
        </nav>

        {/* Right Side Actions */}
        <div className="flex items-center gap-0.5 sm:gap-1 md:gap-2">
          {/* Search - Always visible */}
          <button 
            onClick={() => setIsSearchOpen(true)}
            className="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center text-gray-500 hover:text-[var(--primary-color,#39FF14)] hover:bg-[var(--primary-color,#39FF14)]/10 rounded-lg transition-all btn-touch"
            title="Search (CMD+K)"
          >
             <Search size={18} />
          </button>

          {/* Notifications */}
          <button 
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative w-9 h-9 md:w-10 md:h-10 flex items-center justify-center text-gray-500 hover:text-[#39FF14] hover:bg-[#39FF14]/10 rounded-lg transition-colors"
            title="Notifications"
          >
             <Bell size={18} />
             {unreadNotifications > 0 && (
               <span className="absolute top-0 right-0 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                 {unreadNotifications > 9 ? '9+' : unreadNotifications}
               </span>
             )}
          </button>

          {/* Wallet Connect - Main visible wallet button */}
          <WalletConnect 
            onConnect={(address) => {
              setWalletAddress(address);
              const storedUser = storageGetItem('cdUser');
              if (storedUser) {
                try {
                  const u = JSON.parse(storedUser);
                  u.walletAddress = address;
                  storageSetItem('cdUser', JSON.stringify(u));
                } catch (e) {}
              }
            }}
            onDisconnect={() => {
              setWalletAddress('');
              const storedUser = storageGetItem('cdUser');
              if (storedUser) {
                try {
                  const u = JSON.parse(storedUser);
                  delete u.walletAddress;
                  storageSetItem('cdUser', JSON.stringify(u));
                } catch (e) {}
              }
            }}
          />

          {/* Settings */}
          <button
            onClick={() => setIsThemeEditorOpen(true)}
            title="Profile Studio"
            aria-label="Open Profile Studio"
            className="hidden md:flex w-10 h-10 items-center justify-center text-gray-500 hover:text-[#39FF14] hover:bg-[#39FF14]/10 rounded-lg transition-colors"
          >
            <Palette size={18} />
          </button>
          <button 
            onClick={() => setIsSettingsOpen(true)}
            title="Settings"
            className="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
             <Settings size={18} />
          </button>

          {/* Logout */}
          <button 
            onClick={handleLogout}
            className="w-9 h-9 md:w-10 md:h-10 flex items-center justify-center text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
            title="Logout"
          >
             <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-30 bg-black/95 backdrop-blur-xl pt-14">
          <div className="p-4 space-y-2">
            <MobileMenuItem active={currentView === 'feed'} onClick={() => navigateTo('feed')} icon={Home} label="HOME" />
            <MobileMenuItem active={currentView === 'explore'} onClick={() => navigateTo('explore')} icon={Compass} label="EXPLORE" />
            <MobileMenuItem active={currentView === 'factions'} onClick={() => navigateTo('factions')} icon={Flag} label="FACTIONS" />
            <MobileMenuItem active={currentView === 'messages'} onClick={() => navigateTo('messages')} icon={Mail} label="MESSAGES" />
            <MobileMenuItem active={currentView === 'profile'} onClick={openMobilePersonalSurface} icon={UserIcon} label={experienceMobileNavOptIn ? 'PERSONAL WORLD' : 'PROFILE'} />
            <MobileMenuItem active={currentView === 'creator'} onClick={openMobileCreatorSurface} icon={Crown} label="CREATOR STUDIO" />
            {OUTRIDER_ENABLED && <MobileMenuItem active={currentView === 'outrider'} onClick={() => navigateTo('outrider')} icon={Eye} label="OUTRIDER" />}
            <MobileMenuItem onClick={() => { setIsStoriesOpen(true); setIsMobileMenuOpen(false); }} icon={Image} label="STORIES" />
            <MobileMenuItem onClick={() => { setIsGroupsOpen(true); setIsMobileMenuOpen(false); }} icon={Users} label="COMMUNITIES" />
            <MobileMenuItem onClick={() => { setIsThemeEditorOpen(true); setIsMobileMenuOpen(false); }} icon={Palette} label="PROFILE STUDIO" />
            {(user.isAdmin || user.isModerator) && (
              <MobileMenuItem active={currentView === 'admin'} onClick={() => navigateTo('admin')} icon={BarChart3} label="ADMIN" />
            )}
          </div>
        </div>
      )}

      {/* 2. Main Content Area - Switches based on currentView */}
      <main className="flex-1 relative overflow-hidden pt-14 md:pt-16 pb-16 md:pb-10">
        
        {/* FEED VIEW - with 3 tabs (Discover, Friends, Faction) */}
        {currentView === 'feed' && (
          <div className="h-full w-full flex flex-col">
            {/* Feed Tab Navigation */}
            <div className="flex items-center gap-2 px-3 md:px-4 py-3 border-b border-[var(--primary-color,#39FF14)]/20 bg-black/50">
              <button
                onClick={() => setFeedTab('discover')}
                className={`px-4 py-2 rounded-lg font-mono text-sm transition-all ${
                  feedTab === 'discover'
                    ? 'bg-[var(--primary-color,#39FF14)] text-black'
                    : 'bg-black/50 border border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                DISCOVER
              </button>
              <button
                onClick={() => setFeedTab('following')}
                className={`px-4 py-2 rounded-lg font-mono text-sm transition-all ${
                  feedTab === 'following'
                    ? 'bg-[var(--primary-color,#39FF14)] text-black'
                    : 'bg-black/50 border border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                FOLLOWING
              </button>
              <button
                onClick={() => setFeedTab('faction')}
                className={`px-4 py-2 rounded-lg font-mono text-sm transition-all ${
                  feedTab === 'faction'
                    ? 'bg-[var(--primary-color,#39FF14)] text-black'
                    : 'bg-black/50 border border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                FACTION
              </button>
            </div>
            <Suspense fallback={null}>
              <CivilizationWelcomeBanner
                factionName={user?.faction}
                zodiacSign={user?.zodiacSign}
                onOpenExplore={() => navigateTo('explore')}
                onOpenFactions={() => navigateTo('factions')}
                onOpenOutrider={() => navigateTo('outrider')}
              />
            </Suspense>
            {/* Feed Content */}
            <div className="flex-1 overflow-y-auto">
              <VideoFeed 
                onTipClick={handleTipClick} 
                onCommentClick={(postId) => {
                  setActivePostId(postId);
                  setIsCommentsOpen(true);
                }}
                currentUser={user}
                activeTab={feedTab}
                onTabChange={setFeedTab}
                onCreate={() => setIsPostComposerOpen(true)}
                onDiscoverPeople={() => navigateTo('explore')}
                onDiscoverFactions={() => navigateTo('factions')}
                onCreatorClick={handleViewUserProfile}
              />
            </div>
          </div>
        )}
        
        {/* EXPLORE VIEW */}
        {currentView === 'drip-gallery' && DRIPS_MEMORIES_ENABLED && (
          <div className="h-full w-full overflow-y-auto bg-[#0a0a0a]">
            <Suspense fallback={<div className="p-8 text-gray-500 text-sm">Loading…</div>}>
              <DripFamilyGallery />
            </Suspense>
          </div>
        )}
        {currentView === 'explore' && (
          <div className="h-full w-full overflow-y-auto">
            <ExplorePage 
              isAgeVerified={user.isAgeVerified || false}
              currentUser={user}
              onUsernameClick={handleViewUserProfile}
              onOpenFactions={() => navigateTo('factions')}
              onOpenPost={(postId) => { setActivePostId(postId); setIsCommentsOpen(true); }}
              onOpenOutrider={() => navigateTo('outrider')}
            />
          </div>
        )}
        {currentView === 'factions' && <div className="h-full w-full overflow-y-auto"><FactionsPage currentUser={user} factionKey={selectedFactionKey} onOpen={(key) => navigateTo('factions', key)} onBack={() => navigateTo('factions')} onUserClick={handleViewUserProfile} onOpenPost={(postId) => { setActivePostId(postId); setIsCommentsOpen(true); navigateTo('feed'); }} onOpenOutrider={() => navigateTo('outrider')} /></div>}
        
        {/* MESSAGES VIEW */}
        {currentView === 'messages' && (
          <DMSystem
            isOpen={true}
            onClose={() => exitClassicToExperienceOr(() => navigateTo('feed'))}
            currentUser={{ _id: user.id, name: user.username, avatar: user.avatar }}
            initialRecipientId={messageRecipientId}
          />
        )}
        {currentView === 'creators' && <CreatorDiscovery onProfile={handleViewUserProfile}/>}
        {currentView === 'creator' && <CreatorStudio user={user} onActivated={async () => { const response = await authAPI.getMe(); const nextUser = mapApiUser(response.data.user); setUser(nextUser); storageSetItem('cdUser', JSON.stringify(nextUser)); }} onCreate={() => { setComposerEditPostId(null); setIsPostComposerOpen(true); }} onEditInComposer={(id) => { setComposerEditPostId(id); setIsPostComposerOpen(true); }} onProfileStudio={() => setIsThemeEditorOpen(true)} onTiers={() => setIsSubscriptionTiersOpen(true)} onDiscover={() => navigateTo('creators')} />}
        {currentView === 'outrider' && OUTRIDER_ENABLED && <OutriderGlass user={user} />}
        
        {/* PROFILE VIEW - with conditional Creator tab */}
        {/* Admin Modal - Overlay */}
        {isAdminOpen && (user?.isAdmin === true || user?.isModerator === true) && (
          <div className="fixed inset-0 z-[9999] bg-black/95">
            <button
              onClick={() => setIsAdminOpen(false)}
              className="absolute top-4 right-4 z-[10000] text-gray-400 hover:text-white text-2xl"
            >
              ×
            </button>
            <AdminDashboard user={user} />
          </div>
        )}

        {/* Old route - no longer used */}
        {currentView === 'admin' && (user?.isAdmin === true || user?.isModerator === true) && !isAdminOpen && (
          <AdminDashboard user={user} />
        )}

        {currentView === 'profile' && (
          <div className="h-full w-full overflow-y-auto">
             <ProfileGrid 
               user={user} 
               onTip={handleTipClick} 
               onProfileUpdate={handleProfileUpdate}
               creatorModeEnabled={creatorModeEnabled}
               onUsernameClick={handleViewUserProfile}
               onOpenAdmin={() => setIsAdminOpen(true)}
               onEditSubscriptionTiers={() => setIsSubscriptionTiersOpen(true)}
               onOpenProfileStudio={() => setIsThemeEditorOpen(true)}
             />
          </div>
        )}

        {currentView === 'userprofile' && selectedUserId && (
          <div className="h-full w-full overflow-y-auto">
            <UserProfilePage
              userId={selectedUserId}
              username={selectedUserId}
              currentUser={user}
              onBack={() => window.history.length > 1 ? window.history.back() : navigateTo('feed')}
              onMessage={handleMessageUser}
              onTip={handleTipClick}
              onRequireAuth={() => setOnboardingStep('auth')}
            />
          </div>
        )}
      </main>

      <Suspense fallback={null}><ParticipationSignalToast /></Suspense>

      {/* Notification Panel */}
      {isNotificationsOpen && <NotificationPanel
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onUserClick={(username) => {
          handleViewUserProfile(username);
          setIsNotificationsOpen(false);
        }}
        onFactionClick={(key) => { navigateTo('factions', key); setIsNotificationsOpen(false); }}
        onPostClick={(postId) => { setActivePostId(postId); setIsCommentsOpen(true); setIsNotificationsOpen(false); }}
        onMessagesClick={(senderId) => {
          if (senderId) setMessageRecipientId(senderId);
          navigateTo('messages');
          setIsNotificationsOpen(false);
        }}
        onProgressionClick={() => { navigateTo('profile'); setIsNotificationsOpen(false); }}
      />}

      {/* 3. Mobile Bottom Navigation Bar - 5 items: Home, Explore, Create, Messages, Profile */}
      {!isThemeEditorOpen && <nav className="md:hidden fixed bottom-0 left-0 right-0 z-[9999] h-[calc(3.5rem+var(--sab))] bg-black/95 backdrop-blur-xl border-t border-[var(--primary-color,#39FF14)]/30 grid grid-cols-5 items-start pt-2 safe-bottom will-change-transform">
        
        {/* HOME (Feed) */}
        <MobileNavButton 
          active={currentView === 'feed'}
          onClick={() => navigateTo('feed')}
          icon={Home}
          label="HOME"
        />

        {/* EXPLORE */}
        <MobileNavButton 
          active={currentView === 'explore'}
          onClick={() => navigateTo('explore')}
          icon={Compass}
          label="EXPLORE"
        />

        {/* CREATE (Center) */}
        <div className="relative flex items-center justify-center -mt-6">
          <button 
            onClick={() => setIsPostComposerOpen(true)}
            aria-label="CREATE"
            className="w-14 h-14 bg-gradient-to-br from-[var(--primary-color,#39FF14)] to-[#2dd412] rounded-full flex items-center justify-center shadow-[0_0_25px_rgba(57,255,20,0.6)] hover:scale-110 active:scale-95 transition-all btn-touch"
          >
            <Plus size={26} className="text-black" strokeWidth={3} />
          </button>
        </div>
        
        {/* MESSAGES */}
        <MobileNavButton 
          active={currentView === 'messages'}
          onClick={() => navigateTo('messages')}
          icon={Mail}
          label="MESSAGES"
          badge={unreadMessages}
        />

        {/* PROFILE */}
        <MobileNavButton 
          active={currentView === 'profile' && !experienceMobileNavOptIn}
          onClick={openMobilePersonalSurface}
          icon={UserIcon}
          label={experienceMobileNavOptIn ? 'WORLD' : 'PROFILE'}
        />

      </nav>}

      {/* Desktop Bottom Status Bar */}
      {!isThemeEditorOpen && currentView !== 'userprofile' && <div className="hidden md:flex fixed bottom-0 left-0 w-full z-50 h-10 bg-black/90 backdrop-blur border-t border-gray-800 items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-2 lg:gap-4 text-[10px] text-gray-500">
          <span className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[var(--primary-color,#39FF14)] animate-pulse" />
            <span className="hidden sm:inline">SYSTEM ONLINE</span>
            <span className="sm:hidden">ONLINE</span>
          </span>
          <span className="text-gray-700 hidden sm:inline">|</span>
          <span className="hidden sm:inline">v2.0.1</span>
          <span className="text-gray-700">|</span>
          <span className="truncate max-w-[80px] lg:max-w-none">{user.username}</span>
          {user.isAgeVerified && (
            <>
              <span className="text-gray-700 hidden sm:inline">|</span>
              <span className="text-pink-500 flex items-center gap-1 hidden sm:flex">
                <span>🔞</span>
                <span className="hidden lg:inline">18+ VERIFIED</span>
              </span>
            </>
          )}
        </div>
        
        <div className="flex items-center gap-2 lg:gap-4">
          {!user.isAgeVerified && (
            <button 
              onClick={() => {
                setAgePromptDismissed(false);
                setIsAgeVerificationOpen(true);
              }}
              className="flex items-center gap-2 text-pink-500 hover:text-pink-400 text-xs transition-colors"
            >
              <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
              <span className="hidden lg:inline">18+ VERIFICATION UNAVAILABLE</span>
              <span className="lg:hidden hidden sm:inline">VERIFICATION STATUS</span>
            </button>
          )}
        </div>
      </div>}

      {/* 4. Global Modals - All the new functional components */}
      
      {/* Search */}
      {isSearchOpen && <SearchSystem
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onResultClick={(result) => {
          if (result.type === 'user') handleViewUserProfile(result.title);
        }}
        isAgeVerified={user.isAgeVerified || false}
      />}

      {/* Wallet Connect - embedded in header via WalletConnect component */}

      {/* Comments */}
      {isCommentsOpen && <CommentSystem
        isOpen={isCommentsOpen}
        onClose={() => setIsCommentsOpen(false)}
        contentId={activePostId}
        currentUser={{ name: user.username, avatar: user.avatar }}
      />}

      {/* Settings */}
      {isSettingsOpen && <SettingsPage
        isOpen={isSettingsOpen}
        initialTab={settingsInitialTab}
        onClose={() => {
          setIsSettingsOpen(false);
          setSettingsInitialTab(undefined);
        }}
        currentUser={{ 
          name: user.username, 
          email: '',
          avatar: user.avatar,
          bio: user.bio, 
          isAgeVerified: user.isAgeVerified 
        }}
        onVerify={handleVerificationUpdate}
        onCreatorModeToggle={handleCreatorModeToggle}
        onProfileUpdate={handleProfileUpdate}
      />}

      {/* Theme Editor */}
      {isThemeEditorOpen && <ThemeEditor
        isOpen={isThemeEditorOpen}
        initialTab={themeEditorInitialTab}
        onClose={() => {
          setIsThemeEditorOpen(false);
          setThemeEditorInitialTab(undefined);
        }}
      />}

      {/* Legacy Modals */}
      {isTipModalOpen && <TipModal
        isOpen={isTipModalOpen} 
        onClose={() => setIsTipModalOpen(false)} 
        creatorId={activeCreatorId}
      />}

      {isUploadModalOpen && <UploadModal
        isOpen={isUploadModalOpen} 
        onClose={() => setIsUploadModalOpen(false)} 
        currentUser={user}
      />}



      {isAgeVerificationOpen && <AgeVerificationModal
        isOpen={isAgeVerificationOpen}
        onClose={() => {
          setAgePromptDismissed(true);
          setIsAgeVerificationOpen(false);
        }}
        onVerifySuccess={() => {
          setAgePromptDismissed(true);
          setIsAgeVerificationOpen(false);
          // Refresh user data
          const storedUser = storageGetItem('cdUser');
          if (storedUser) {
            const updatedUser = JSON.parse(storedUser);
            updatedUser.isAgeVerified = true;
            storageSetItem('cdUser', JSON.stringify(updatedUser));
            setUser(mapApiUser(updatedUser));
          }
        }}
      />}

      {showNSFWPrompt && (
        <NSFWPrompt
          onClose={() => setShowNSFWPrompt(false)}
          onVerify={() => {
            setShowNSFWPrompt(false);
            setAgePromptDismissed(false);
            setIsAgeVerificationOpen(true);
          }}
        />
      )}

      {isPostComposerOpen && <PostComposer
        isOpen={isPostComposerOpen}
        editPostId={composerEditPostId}
        onClose={() => {
          setComposerEditPostId(null);
          setIsPostComposerOpen(false);
        }}
        onPublish={handlePublishPost}
      />}

      {isSubscriptionTiersOpen && <SubscriptionTiers
        isOpen={isSubscriptionTiersOpen}
        onClose={() => setIsSubscriptionTiersOpen(false)}
        onSave={handleSaveTiers}
      />}

      {/* NEW FEATURES */}
      
      {/* Stories */}
      {isStoriesOpen && (
        <div className="fixed inset-0 z-50 bg-black overflow-y-auto">
          <div className="max-w-2xl mx-auto p-3 sm:p-4">
            <div className="flex items-center justify-between mb-4 sm:mb-6 sticky top-0 bg-black/90 backdrop-blur-xl py-3 z-10">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Stories</h2>
              <button 
                onClick={() => setIsStoriesOpen(false)}
                className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors btn-touch"
              >
                <X size={24} />
              </button>
            </div>
            <Stories 
              onCreateStory={() => setIsCreateStoryOpen(true)}
            />
          </div>
        </div>
      )}

      {/* Create Story */}
      {isCreateStoryOpen && (
        <CreateStory 
          onClose={() => setIsCreateStoryOpen(false)}
          onCreated={() => {
            setIsCreateStoryOpen(false);
            // Refresh stories
          }}
        />
      )}

      {/* Groups */}
      {isGroupsOpen && (
        <div className="fixed inset-0 z-50 bg-black overflow-y-auto">
          <div className="max-w-4xl mx-auto p-3 sm:p-4">
            <div className="flex items-center justify-between mb-4 sm:mb-6 sticky top-0 bg-black/90 backdrop-blur-xl py-3 z-10">
              <h2 className="text-xl sm:text-2xl font-bold text-white">Communities</h2>
              <button 
                onClick={() => setIsGroupsOpen(false)}
                className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors btn-touch"
              >
                <X size={24} />
              </button>
            </div>
            <Groups />
          </div>
        </div>
      )}

    </div>
    </Suspense>
  );
};

// Desktop Navigation Button Component
interface NavButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  accent?: string;
  badge?: number;
}

const NavButton: React.FC<NavButtonProps> = ({ active, onClick, icon: Icon, label, accent = 'var(--primary-color,#39FF14)', badge = 0 }) => {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`
        relative flex items-center gap-2 px-3 py-2 rounded-md text-xs font-bold tracking-wider transition-all duration-200
        ${active 
          ? 'bg-white/10 text-white' 
          : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
        }
      `}
      style={{
        color: active ? accent : undefined,
        backgroundColor: active ? `${accent}20` : undefined
      }}
    >
      <Icon size={16} />
      {badge > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF00FF] text-black text-[9px] font-bold flex items-center justify-center">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
      <span className="hidden 2xl:inline">{label}</span>
    </button>
  );
};

// Mobile Navigation Button Component
interface MobileNavButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  accent?: string;
  badge?: number;
}

const MobileNavButton: React.FC<MobileNavButtonProps> = ({ active, onClick, icon: Icon, label, accent = 'var(--primary-color,#39FF14)', badge = 0 }) => {
  return (
    <button
      onClick={onClick}
      className={`
        relative flex flex-col items-center justify-center gap-0.5 h-full transition-all duration-200 btn-touch
        ${active ? 'text-white' : 'text-gray-500'}
      `}
      style={{ color: active ? accent : undefined }}
    >
      <Icon size={20} className={active ? 'fill-current' : ''} style={{ fill: active ? `${accent}30` : 'transparent' }} />
      {badge > 0 && (
        <span className="absolute top-1 right-2 min-w-[14px] h-3.5 px-0.5 rounded-full bg-[#FF00FF] text-black text-[8px] font-bold flex items-center justify-center">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
      <span className="text-[7px] font-bold tracking-wider">{label}</span>
    </button>
  );
};

// Mobile Menu Item Component
interface MobileMenuItemProps {
  active?: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  accent?: string;
  color?: string;
  badge?: boolean;
}

const MobileMenuItem: React.FC<MobileMenuItemProps> = ({ 
  active = false, 
  onClick, 
  icon: Icon, 
  label, 
  accent = 'var(--primary-color,#39FF14)',
  color,
  badge
}) => {
  return (
    <button
      onClick={onClick}
      className={`
        w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-200 btn-touch
        ${active 
          ? 'bg-white/10 text-white' 
          : 'text-gray-400 hover:text-white hover:bg-white/5'
        }
      `}
      style={{ color: active ? accent : color }}
    >
      <div className="relative">
        <Icon size={22} />
        {badge && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[var(--secondary-color,#FF00FF)] rounded-full animate-pulse" />
        )}
      </div>
      <span className="text-sm font-medium">{label}</span>
      {active && (
        <div 
          className="ml-auto w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: accent }}
        />
      )}
    </button>
  );
};

export default App;
