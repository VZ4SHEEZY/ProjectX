
import React, { useEffect, useRef, useState } from 'react';
import { 
  X, User, Bell, Shield, Wallet, Palette, Globe, 
  Lock, Eye, EyeOff, Moon, Sun, ChevronRight, 
  Check, AlertTriangle, Download, Trash2, LogOut,
  Key, Fingerprint, Mail, Smartphone
} from 'lucide-react';
import GlitchButton from './GlitchButton';
import { authAPI, uploadAPI, userAPI, profileAPI } from '../services/api';
import { User as UserType } from '../types';
import TopFriendsEditor from './TopFriendsEditor';
import {
  isExperiencePreviewMobileNavEnabled,
  setExperiencePreviewMobileNavEnabled,
} from '../utils/experiencePreviewOptIn';

type SettingsTab = 'profile' | 'notifications' | 'privacy' | 'wallet' | 'appearance' | 'advanced';

interface SettingsPageProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
  currentUser: {
    name: string;
    email?: string;
    bio?: string;
    avatar?: string;
    isAgeVerified?: boolean;
  };
  onVerify: (status: boolean) => void;
  onCreatorModeToggle?: (enabled: boolean) => void;
  onProfileUpdate?: (updates: Partial<UserType>) => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ isOpen, onClose, currentUser, onVerify, onProfileUpdate, initialTab }) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab || 'profile');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (isOpen && initialTab) setActiveTab(initialTab);
  }, [isOpen, initialTab]);
  
  // Profile settings
  const [displayName, setDisplayName] = useState(currentUser.name);
  const [bio, setBio] = useState(currentUser.bio || '');
  
  const [notifFollows, setNotifFollows] = useState(true);
  const [notifLikes, setNotifLikes] = useState(true);
  const [notifComments, setNotifComments] = useState(true);
  const [notifMessages, setNotifMessages] = useState(true);
  const [notifTips, setNotifTips] = useState(true);
  
  // Privacy settings
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);
  const [allowDMs, setAllowDMs] = useState(true);
  const [profilePrivacy, setProfilePrivacy] = useState('public');
  const [privateAccount, setPrivateAccount] = useState(false);
  const [dmAudience, setDmAudience] = useState('everyone');
  const [friendRequestAudience, setFriendRequestAudience] = useState('everyone');
  const [factionStarterTheme, setFactionStarterTheme] = useState('full');
  const [showWallet, setShowWallet] = useState(false);
  
  // Appearance settings
  const [darkMode, setDarkMode] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [experienceMobileNav, setExperienceMobileNav] = useState(() => isExperiencePreviewMobileNavEnabled());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [avatar, setAvatar] = useState(currentUser.avatar || '');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    void authAPI.getMe().then((response) => {
      const me = response.data?.user;
      if (!me) return;
      const settings = me.notificationSettings || {};
      setNotifFollows(settings.follows !== false);
      setNotifLikes(settings.likes !== false);
      setNotifComments(settings.comments !== false);
      setNotifMessages(settings.messages !== false);
      setNotifTips(settings.tips !== false);
      if (me.dmAudience) setDmAudience(me.dmAudience);
      if (me.friendRequestAudience) setFriendRequestAudience(me.friendRequestAudience);
      if (me.profilePrivacy) setProfilePrivacy(me.profilePrivacy);
      if (typeof me.isPrivate === 'boolean') setPrivateAccount(me.isPrivate);
      if (typeof me.showOnlineStatus === 'boolean') setShowOnlineStatus(me.showOnlineStatus);
    }).catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError('');
    try {
      await userAPI.updateProfile({
        displayName,
        bio,
        profilePrivacy,
        isPrivate: privateAccount,
        dmAudience,
        friendRequestAudience,
        showOnlineStatus,
        notificationSettings: {
          follows: notifFollows,
          likes: notifLikes,
          comments: notifComments,
          messages: notifMessages,
          tips: notifTips,
        },
      });
      await profileAPI.updateMine({ displayName, bio, profilePrivacy, isPrivate: privateAccount, dmAudience, friendRequestAudience }, { factionStarterTheme });
      onProfileUpdate?.({ displayName, bio });
      onClose();
    } catch {
      setSaveError('Profile changes could not be saved.');
    } finally {
      setIsSaving(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy', icon: Shield },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'advanced', label: 'Advanced', icon: Globe },
  ];

  const handleAvatarUpload = async (file?: File) => {
    if (!file) return;
    setSaveError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSaveError('Avatar must be a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSaveError('Avatar must be 5MB or smaller.');
      return;
    }
    setIsUploadingAvatar(true);
    try {
      const response = await uploadAPI.uploadAvatar(file);
      const nextAvatar = response.data.data.url as string;
      setAvatar(nextAvatar);
      onProfileUpdate?.({ avatar: nextAvatar });
    } catch (error: any) {
      setSaveError(error.response?.data?.message || 'Avatar could not be uploaded.');
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-xl">
      <div className="relative w-full max-w-4xl mx-4 bg-[#0a0a0a] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center">
              <Key className="text-[#39FF14]" size={20} />
            </div>
            <h2 className="text-white font-bold text-xl">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="text-gray-500 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
          {/* Sidebar */}
          <div className="w-64 shrink-0 border-r border-gray-800 hidden md:block overflow-y-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`settings-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id as SettingsTab)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                  activeTab === tab.id 
                    ? 'bg-[#39FF14]/10 text-[#39FF14] border-r-2 border-[#39FF14]' 
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <tab.icon size={18} />
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Mobile Tab Selector */}
          <div className="md:hidden shrink-0 w-full border-b border-gray-800 overflow-x-auto flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`settings-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id as SettingsTab)}
                className={`flex items-center gap-2 px-4 py-3 whitespace-nowrap text-sm font-medium transition-colors ${
                  activeTab === tab.id 
                    ? 'text-[#39FF14] border-b-2 border-[#39FF14]' 
                    : 'text-gray-400'
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Settings Content */}
          <div className="flex-1 overflow-y-auto p-6">
            
            {/* PROFILE TAB */}
            {activeTab === 'profile' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-white font-bold text-lg mb-4">Profile Information</h3>
                <div className="flex gap-3 border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-gray-300"><AlertTriangle className="shrink-0 text-amber-400" size={18} /><div><p className="font-bold text-amber-300">Identity verification unavailable</p><p className="mt-1 text-xs text-gray-400">No verification provider is configured. CyberDope will not collect your ID or selfie.</p></div></div>
                
                {/* Avatar */}
                <div className="flex items-center gap-4">
                  {avatar ? <img src={avatar} alt="Current avatar" className="h-20 w-20 rounded-full border border-gray-700 object-cover" /> : <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#39FF14] to-[#FF00FF] flex items-center justify-center text-3xl">{currentUser.name.charAt(0).toUpperCase()}</div>}
                  <div>
                    <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Choose avatar image" onChange={(event) => handleAvatarUpload(event.target.files?.[0])} />
                    <button type="button" disabled={isUploadingAvatar} onClick={() => avatarInputRef.current?.click()} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-white text-sm font-bold rounded-lg">
                      {isUploadingAvatar ? 'Uploading…' : avatar ? 'Replace avatar' : 'Upload avatar'}
                    </button>
                    <p className="text-gray-500 text-xs mt-2">JPG, PNG or WebP. Max 5MB.</p>
                  </div>
                </div>

                {/* Display Name */}
                <div className="space-y-2">
                  <label className="text-gray-400 text-sm">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-black border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#39FF14]"
                  />
                </div>

                {/* Bio */}
                <div className="space-y-2">
                  <label className="text-gray-400 text-sm">Bio</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us about yourself..."
                    maxLength={500}
                    className="w-full bg-black border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-[#39FF14] resize-none h-24"
                  />
                  <p className="text-gray-500 text-xs text-right">{bio.length}/500</p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-gray-400 text-sm flex items-center gap-3"><input type="checkbox" checked={privateAccount} onChange={e => setPrivateAccount(e.target.checked)} /> Require approval for new followers</label>
                  <label className="text-gray-400 text-sm">Profile privacy
                    <select aria-label="Profile privacy" value={profilePrivacy} onChange={e => setProfilePrivacy(e.target.value)} className="mt-2 w-full bg-black border border-gray-700 rounded px-3 py-2 text-white">
                      <option value="public">Public</option><option value="users">CyberDope users only</option><option value="followers">Followers</option><option value="friends">Friends</option><option value="private">Owner only</option>
                    </select>
                  </label>
                  <label className="text-gray-400 text-sm">Who can message you
                    <select aria-label="DM audience" value={dmAudience} onChange={e => setDmAudience(e.target.value)} className="mt-2 w-full bg-black border border-gray-700 rounded px-3 py-2 text-white">
                      <option value="nobody">Nobody</option><option value="friends">Friends only</option><option value="mutual_follows">Mutual follows</option><option value="subscribers">Subscribers</option><option value="friends_subscribers">Friends + subscribers</option><option value="everyone">Everyone</option>
                    </select>
                  </label>
                  <label className="text-gray-400 text-sm">Friend requests
                    <select aria-label="Friend request audience" value={friendRequestAudience} onChange={e => setFriendRequestAudience(e.target.value)} className="mt-2 w-full bg-black border border-gray-700 rounded px-3 py-2 text-white">
                      <option value="nobody">Nobody</option><option value="users">CyberDope users</option><option value="followers">Followers</option><option value="friends_of_friends">Friends of friends</option><option value="everyone">Everyone</option>
                    </select>
                  </label>
                  <label className="text-gray-400 text-sm">Faction theme influence
                    <select aria-label="Faction theme" value={factionStarterTheme} onChange={e => setFactionStarterTheme(e.target.value)} className="mt-2 w-full bg-black border border-gray-700 rounded px-3 py-2 text-white">
                      <option value="full">Full</option><option value="partial">Partial</option><option value="off">Off</option>
                    </select>
                  </label>
                </div>
                <TopFriendsEditor />

              </div>
            )}

            {/* NOTIFICATIONS TAB */}
            {activeTab === 'notifications' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-white font-bold text-lg mb-4">Notification Preferences</h3>
                
                <p className="text-xs text-gray-500">In-app notifications on CyberDope. Email and push are not available in V1.</p>
                {[
                  { id: 'follows', label: 'Follows', desc: 'When someone follows you', state: notifFollows, setState: setNotifFollows, icon: User },
                  { id: 'likes', label: 'Likes', desc: 'When someone likes your post', state: notifLikes, setState: setNotifLikes, icon: Bell },
                  { id: 'comments', label: 'Comments & replies', desc: 'When someone comments on your content', state: notifComments, setState: setNotifComments, icon: Mail },
                  { id: 'messages', label: 'Direct messages', desc: 'When you receive a new DM', state: notifMessages, setState: setNotifMessages, icon: Smartphone },
                  { id: 'tips', label: 'Testnet tip receipts', desc: 'When a Base Sepolia tip is confirmed', state: notifTips, setState: setNotifTips, icon: Wallet },
                ].map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg">
                    <div className="flex items-center gap-3">
                      <item.icon size={18} className="text-gray-500" />
                      <div>
                        <p className="text-white font-medium">{item.label}</p>
                        <p className="text-gray-500 text-sm">{item.desc}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => item.setState(!item.state)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${
                        item.state ? 'bg-[#39FF14]' : 'bg-gray-700'
                      }`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                        item.state ? 'left-7' : 'left-1'
                      }`} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* PRIVACY TAB */}
            {activeTab === 'privacy' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-white font-bold text-lg mb-4">Privacy & Security</h3>
                
                {/* Age Verification */}
                <div className="p-4 bg-pink-500/10 border border-pink-500/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center flex-shrink-0">
                      <Shield className="text-pink-500" size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-medium">Age Verification</p>
                      <p className="text-gray-400 text-sm mt-1">
                        {currentUser.isAgeVerified 
                          ? '✅ You are verified to view 18+ content'
                          : 'Verify your age to access adult content'
                        }
                      </p>
                      {!currentUser.isAgeVerified && (
                        <button 
                          onClick={() => onVerify(true)}
                          className="mt-3 px-4 py-2 bg-pink-500 text-white text-sm font-bold rounded-lg hover:bg-pink-600 transition-colors"
                        >
                          Verify Now
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Two-Factor Auth */}
                <div className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Fingerprint size={18} className="text-gray-500" />
                    <div>
                      <p className="text-white font-medium">Two-Factor Authentication</p>
                      <p className="text-gray-500 text-sm">Add an extra layer of security</p>
                    </div>
                  </div>
                  <button className="px-4 py-2 border border-gray-700 text-gray-400 text-sm rounded-lg hover:text-white hover:border-white transition-colors">
                    Enable
                  </button>
                </div>

                {/* Blocked Users */}
                <div className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg cursor-pointer hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3">
                    <Lock size={18} className="text-gray-500" />
                    <div>
                      <p className="text-white font-medium">Blocked Users</p>
                      <p className="text-gray-500 text-sm">Manage who can interact with you</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 text-sm">0 blocked</span>
                    <ChevronRight size={18} className="text-gray-500" />
                  </div>
                </div>

                {/* Show Online Status */}
                <div className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Eye size={18} className="text-gray-500" />
                    <div>
                      <p className="text-white font-medium">Show Online Status</p>
                      <p className="text-gray-500 text-sm">Let others see when you're active</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowOnlineStatus(!showOnlineStatus)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
                      showOnlineStatus ? 'bg-[#39FF14]' : 'bg-gray-700'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      showOnlineStatus ? 'left-7' : 'left-1'
                    }`} />
                  </button>
                </div>
              </div>
            )}

            {/* WALLET TAB */}
            {activeTab === 'wallet' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-white font-bold text-lg mb-4">Connected Wallets</h3>
                
                <div className="p-4 bg-[#39FF14]/10 border border-[#39FF14]/30 rounded-lg">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="text-2xl">🦊</div>
                    <div className="flex-1">
                      <p className="text-white font-medium">MetaMask</p>
                      <p className="text-gray-400 text-sm font-mono">0x1234...5678</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-[#39FF14] animate-pulse" />
                      <span className="text-[#39FF14] text-xs">Connected</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-black/50 rounded-lg p-3">
                      <p className="text-gray-500 text-xs">ETH Balance</p>
                      <p className="text-white font-mono font-bold">2.4567 ETH</p>
                      <p className="text-gray-500 text-xs">~$8,598.45</p>
                    </div>
                    <div className="bg-black/50 rounded-lg p-3">
                      <p className="text-gray-500 text-xs">USDC Balance</p>
                      <p className="text-white font-mono font-bold">1,250.00 USDC</p>
                      <p className="text-gray-500 text-xs">~$1,250.00</p>
                    </div>
                  </div>
                </div>

                <button className="w-full flex items-center justify-center gap-2 p-4 border border-dashed border-gray-700 text-gray-500 rounded-lg hover:border-[#39FF14] hover:text-[#39FF14] transition-colors">
                  <Wallet size={18} />
                  Connect Another Wallet
                </button>
              </div>
            )}

            {/* APPEARANCE TAB */}
            {activeTab === 'appearance' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-white font-bold text-lg mb-4">Appearance</h3>
                
                {/* Theme */}
                <div className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    {darkMode ? <Moon size={18} className="text-gray-500" /> : <Sun size={18} className="text-yellow-500" />}
                    <div>
                      <p className="text-white font-medium">Dark Mode</p>
                      <p className="text-gray-500 text-sm">Easier on the eyes</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setDarkMode(!darkMode)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
                      darkMode ? 'bg-[#39FF14]' : 'bg-gray-700'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      darkMode ? 'left-7' : 'left-1'
                    }`} />
                  </button>
                </div>

                {/* Font Size */}
                <div className="space-y-3">
                  <label className="text-gray-400 text-sm">Font Size</label>
                  <div className="flex gap-2">
                    {(['small', 'medium', 'large'] as const).map((size) => (
                      <button
                        key={size}
                        onClick={() => setFontSize(size)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                          fontSize === size 
                            ? 'bg-[#39FF14] text-black' 
                            : 'bg-black border border-gray-700 text-gray-400 hover:text-white'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Reduced Motion */}
                <div className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg">
                  <div>
                    <p className="text-white font-medium">Reduced Motion</p>
                    <p className="text-gray-500 text-sm">Minimize animations</p>
                  </div>
                  <button
                    onClick={() => setReducedMotion(!reducedMotion)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
                      reducedMotion ? 'bg-[#39FF14]' : 'bg-gray-700'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      reducedMotion ? 'left-7' : 'left-1'
                    }`} />
                  </button>
                </div>

                <div
                  className="flex items-center justify-between p-4 bg-black/50 border border-[#39FF14]/25 rounded-lg md:hidden"
                  data-testid="experience-preview-opt-in-row"
                >
                  <div>
                    <p className="text-white font-medium">Experience OS nav (mobile)</p>
                    <p className="text-gray-500 text-sm">
                      Opt in to open Personal World and Creator Studio in the phosphor preview shell. Classic feed stays default.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="experience-preview-opt-in-toggle"
                    aria-pressed={experienceMobileNav}
                    onClick={() => {
                      const next = !experienceMobileNav;
                      setExperienceMobileNav(next);
                      setExperiencePreviewMobileNavEnabled(next);
                    }}
                    className={`w-12 h-6 shrink-0 rounded-full transition-colors relative ${
                      experienceMobileNav ? 'bg-[#39FF14]' : 'bg-gray-700'
                    }`}
                  >
                    <div
                      className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                        experienceMobileNav ? 'left-7' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            )}

            {/* ADVANCED TAB */}
            {activeTab === 'advanced' && (
              <div className="space-y-6 animate-in fade-in">
                <h3 className="text-white font-bold text-lg mb-4">Advanced Settings</h3>
                
                {/* Data Export */}
                <div className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg cursor-pointer hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3">
                    <Download size={18} className="text-gray-500" />
                    <div>
                      <p className="text-white font-medium">Download Your Data</p>
                      <p className="text-gray-500 text-sm">Export all your content and information</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-500" />
                </div>

                {/* Language */}
                <div className="flex items-center justify-between p-4 bg-black/50 border border-gray-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Globe size={18} className="text-gray-500" />
                    <div>
                      <p className="text-white font-medium">Language</p>
                      <p className="text-gray-500 text-sm">English (US)</p>
                    </div>
                  </div>
                  <ChevronRight size={18} className="text-gray-500" />
                </div>

                {/* Delete Account */}
                <div className="mt-8 pt-8 border-t border-gray-800">
                  <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <div>
                      <p className="text-red-500 font-medium">Delete Account</p>
                      <p className="text-gray-500 text-sm">This action cannot be undone</p>
                    </div>
                    <button 
                      disabled
                      title="Account deletion is not supported by the API"
                      className="px-4 py-2 bg-gray-800 text-gray-500 text-sm font-bold rounded-lg cursor-not-allowed"
                    >
                      Unavailable
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-black/50 flex items-center justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-6 py-2 text-gray-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          {saveError && <span className="text-xs text-red-400">{saveError}</span>}
          <GlitchButton onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save Changes'}
          </GlitchButton>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 bg-black/90 backdrop-blur flex items-center justify-center z-10">
            <div className="bg-[#0a0a0a] border border-red-500/50 rounded-2xl p-6 max-w-md mx-4">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="text-red-500" size={24} />
                <h3 className="text-white font-bold text-lg">Delete Account?</h3>
              </div>
              <p className="text-gray-400 text-sm mb-6">
                This will permanently delete your account, all your content, and any earnings. This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 border border-gray-700 text-gray-400 rounded-lg hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
