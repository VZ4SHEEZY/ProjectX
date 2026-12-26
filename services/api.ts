import axios, { AxiosError, AxiosInstance } from 'axios';
import { API_BASE_URL } from '../config';

// API Configuration - Hardcoded URL with trailing slash
// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage?.getItem?.('cdToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('Could not read auth token:', err);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => {
    const normalize = (value: any): any => {
      if (typeof value === 'string' && value.startsWith('/api/upload/')) return new URL(value, API_BASE_URL).toString();
      if (Array.isArray(value)) return value.map(normalize);
      if (value && typeof value === 'object' && !(value instanceof Blob)) return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, normalize(child)]));
      return value;
    };
    response.data = normalize(response.data);
    return response;
  },
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      try {
        localStorage?.removeItem?.('cdToken');
        localStorage?.removeItem?.('cdUser');
      } catch (err) {
        console.warn('Could not clear auth from localStorage:', err);
      }
      try {
        window?.location?.assign?.('/');
      } catch (err) {
        console.warn('Could not redirect to login:', err);
      }
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH API ====================
export const authAPI = {
  register: (data: { username: string; email: string; password: string; displayName?: string; faction: string; dateOfBirth?: string }) =>
    api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),

  getMe: () =>
    api.get('/auth/me'),

  logout: () =>
    api.post('/auth/logout'),

  verifyAge: () =>
    api.post('/auth/verify-age'),
};

// ==================== USER API ====================
export const userAPI = {
  getUsers: (params?: { search?: string; faction?: string; isCreator?: boolean; page?: number; limit?: number }) =>
    api.get('/users', { params }),

  searchUsers: (search: string) =>
    api.get('/users', { params: { search } }),

  getSuggestedUsers: () =>
    api.get('/users/suggested'),

  getUser: (username: string) =>
    api.get(`/users/${username}`),

  updateProfile: (data: any) =>
    api.put('/users/profile', data),

  saveProfile: (data: { bio?: string; avatar?: string; banner?: string; faction?: string; displayName?: string; location?: string; website?: string; theme?: any }) =>
    api.put('/users/profile', data),

  followUser: (userId: string) =>
    api.post(`/users/${userId}/follow`),

  unfollowUser: (userId: string) =>
    api.post(`/users/${userId}/follow`), // Same endpoint, toggles

  getFollowers: (userId: string, params?: { page?: number; limit?: number }) =>
    api.get(`/users/${userId}/followers`, { params }),

  getFollowing: (userId: string, params?: { page?: number; limit?: number }) =>
    api.get(`/users/${userId}/following`, { params }),

  getStats: (userId: string) =>
    api.get(`/users/${userId}/stats`),

  // Notifications
  getNotifications: (params?: { limit?: number; skip?: number; unreadOnly?: boolean }) =>
    api.get('/notifications', { params }),

  getUnreadCount: () =>
    api.get('/notifications/count/unread'),

  markNotificationAsRead: (notificationId: string) =>
    api.patch(`/notifications/${notificationId}/read`),

  markAllNotificationsAsRead: () =>
    api.patch('/notifications/read/all'),

  deleteNotification: (notificationId: string) =>
    api.delete(`/notifications/${notificationId}`),

  clearAllNotifications: () =>
    api.delete('/notifications'),
};

export const socialAPI = {
  getFriends: () => api.get('/social/friends'),
  getFriendRequests: () => api.get('/social/friends/requests'),
  sendFriendRequest: (userId: string) => api.post(`/social/friends/requests/${userId}`),
  respondFriendRequest: (requestId: string, status: 'accepted' | 'declined') => api.patch(`/social/friends/requests/${requestId}`, { status }),
  removeFriend: (userId: string) => api.delete(`/social/friends/${userId}`),
  getFollowRequests: () => api.get('/social/follow-requests'),
  respondFollowRequest: (requestId: string, status: 'accepted' | 'declined') => api.patch(`/social/follow-requests/${requestId}`, { status }),
  getTopFriends: (userId: string) => api.get(`/social/top-friends/${userId}`),
  setTopFriends: (friendIds: string[]) => api.put('/social/top-friends', { friendIds }),
  getBlocks: () => api.get('/social/blocks'),
  block: (userId: string) => api.put(`/social/blocks/${userId}`),
  unblock: (userId: string) => api.delete(`/social/blocks/${userId}`),
  getMutes: () => api.get('/social/mutes'),
  mute: (userId: string) => api.put(`/social/mutes/${userId}`),
  unmute: (userId: string) => api.delete(`/social/mutes/${userId}`),
};

export const profileAPI = {
  getPublic: (identifier: string) => api.get(`/profiles/${identifier}`),
  getPublicCollections: (identifier: string) => api.get(`/profiles/${encodeURIComponent(identifier)}/collections`),
  getMine: () => api.get('/profiles/me'),
  updateMine: (profile: Record<string, unknown>, layout?: Record<string, unknown>) => api.put('/profiles/me', { profile, layout }),
  saveModules: (modules: unknown[]) => api.put('/profiles/me/modules', { modules }),
  saveAccessRules: (rules: unknown[]) => api.put('/profiles/me/access-rules', { rules }),
};

export const progressionAPI = {
  getUser: (userId: string) => api.get(`/progression/users/${userId}`),
  getMyParticipation: () => api.get('/progression/me/participation'),
};

export const territoryAPI = {
  policy: () => api.get('/territory/policy'),
};

export const aiInhabitantAPI = {
  socialAnchor: () => api.get('/ai-inhabitants/social-anchor'),
  bridge: (agentId: string) => api.get(`/ai-inhabitants/bridge/${encodeURIComponent(agentId)}`),
  relationshipsTimeline: (aiUserId: string) => api.get(`/ai-inhabitants/relationships/${aiUserId}/timeline`),
  agentRelationships: (agentId: string) => api.get(`/ai-inhabitants/agent-relationships/${encodeURIComponent(agentId)}`),
};

export const factionAPI = {
  list: () => api.get('/factions'),
  get: (key: string) => api.get(`/factions/${encodeURIComponent(key)}`),
  civilizationStandings: () => api.get('/factions/civilization/standings'),
  civilizationSeason: () => api.get('/factions/civilization/season'),
  civilizationAiInhabitants: () => api.get('/factions/civilization/ai-inhabitants'),
  civilizationFeed: () => api.get('/factions/civilization/feed'),
  civilizationRelationships: () => api.get('/factions/civilization/relationships'),
  join: (key: string) => api.post(`/factions/${encodeURIComponent(key)}/join`),
  leave: (key: string) => api.post(`/factions/${encodeURIComponent(key)}/leave`),
};

export const referralAPI = {
  tiers: () => api.get('/referrals/tiers'),
  me: () => api.get('/referrals/me'),
  ensureCode: () => api.post('/referrals/code'),
};

export const outriderAPI = {
  snapshot: () => api.get('/internal/outrider/snapshot'),
  enter: (spaceId: string) => api.post('/internal/outrider/observer/enter', { spaceId }),
  address: (spaceId: string, agentId: string, text: string) => api.post('/internal/outrider/observer/address', { spaceId, agentId, text }),
  operatorStatus: () => api.get('/internal/outrider/operator/status'),
  run: (agentIds: string[]) => api.post('/internal/outrider/operator/run', { agentIds }),
  signalDemo: (payload: Record<string, unknown> = {}) => api.post('/internal/outrider/operator/signal-demo', payload),
  proposalDemo: (payload: Record<string, unknown> = {}) => api.post('/internal/outrider/operator/proposal-demo', payload),
  emergencyPause: (paused: boolean) => api.post('/internal/outrider/operator/emergency-pause', { paused }),
  schedulerTick: () => api.post('/internal/outrider/operator/scheduler/tick', {}),
  publishProposal: (proposalId: string, simulated = true) => api.post(`/internal/outrider/operator/proposals/${encodeURIComponent(proposalId)}/publish`, { simulated }),
};

// ==================== POST API ====================
export const dripAPI = {
  getCatalog: () => api.get('/drip/catalog'),
  getCatalogMe: () => api.get('/drip/catalog/me'),
};

export const postAPI = {
  getPosts: (params?: { type?: string; visibility?: string; sort?: string; page?: number; limit?: number; following?: boolean; author?: string }) =>
    api.get('/posts', { params }),

  getForYouFeed: (params?: { page?: number; limit?: number }) =>
    api.get('/posts/feed/foryou', { params }),

  getFollowingFeed: (params?: { page?: number; limit?: number }) =>
    api.get('/posts/feed/following', { params }),

  getFactionFeed: (params?: { page?: number; limit?: number }) =>
    api.get('/posts/feed/faction', { params }),

  getTrending: (params?: { page?: number; limit?: number; timeframe?: string }) =>
    api.get('/posts/feed/trending', { params }),

  getPost: (id: string) =>
    api.get(`/posts/${id}`),

  createPost: (data: any) =>
    api.post('/posts', data),

  updatePost: (id: string, data: any) =>
    api.put(`/posts/${id}`, data),

  deletePost: (id: string) =>
    api.delete(`/posts/${id}`),

  likePost: (id: string) =>
    api.post(`/posts/${id}/like`),

  unlikePost: (id: string) =>
    api.post(`/posts/${id}/like`), // Backend toggles like state

  viewPost: (id: string) =>
    api.post(`/posts/${id}/view`),
};

// ==================== COMMENT API ====================
export const commentAPI = {
  getComments: (postId: string, params?: { page?: number; limit?: number }) =>
    api.get(`/posts/${postId}/comments`, { params }),

  createComment: (postId: string, data: { content: string; parentCommentId?: string }) =>
    api.post(`/posts/${postId}/comments`, data),

  updateComment: (commentId: string, data: { content: string }) =>
    api.put(`/comments/${commentId}`, data),

  deleteComment: (commentId: string) =>
    api.delete(`/comments/${commentId}`),

  likeComment: (commentId: string) =>
    api.post(`/comments/${commentId}/like`),
};

// ==================== NOTIFICATION API ====================
export const notificationAPI = {
  getNotifications: (params?: { unreadOnly?: boolean; page?: number; limit?: number }) =>
    api.get('/notifications', { params }),

  markAsRead: (id: string) =>
    api.patch(`/notifications/${id}/read`),

  markAllAsRead: () =>
    api.patch('/notifications/read/all'),

  deleteNotification: (id: string) =>
    api.delete(`/notifications/${id}`),

  deleteAllRead: () =>
    api.delete('/notifications'),
};

// ==================== MESSAGE API ====================
export const messageAPI = {
  getConversations: () =>
    api.get('/messages'),

  sendMessage: (recipientId: string, content: string, mediaUrl?: string, isVanishing?: boolean) =>
    api.post('/messages', { recipientId, content, mediaUrl, isVanishing }),

  getMessages: (recipientId: string, params?: { limit?: number; skip?: number }) =>
    api.get(`/messages/${recipientId}`, { params }),

  markMessageAsRead: (messageId: string) =>
    api.patch(`/messages/${messageId}/read`),

  screenshotAlert: (messageId: string) =>
    api.post(`/messages/${messageId}/screenshot-alert`),

  getUnreadMessageCount: () =>
    api.get('/messages/unread/count'),

  deleteMessage: (messageId: string) =>
    api.delete(`/messages/${messageId}`),

  clearChat: (recipientId: string) =>
    api.delete(`/messages/chat/${recipientId}`),
};

// ==================== TIP & SUBSCRIPTION API ====================
export const tipAPI = {
  sendTip: (data: { creatorId: string; amount: string; message?: string; postId?: string }) =>
    api.post('/tips/send', data),

  getSentTips: (params?: { page?: number; limit?: number }) =>
    api.get('/tips/sent', { params }),

  getReceivedTips: (params?: { page?: number; limit?: number }) =>
    api.get('/tips/received', { params }),

  subscribe: (data: { creatorId: string; tierId: string; paymentMethod?: string }) =>
    api.post('/subscriptions/synthetic', { action: 'subscribe', ...data }),

  getSubscriptions: () =>
    api.get('/subscriptions/me'),

  purchaseContent: (data: { postId: string; paymentMethod?: string }) =>
    api.post('/tips/purchases', data),
};

export const subscriptionAPI = {
  getStatus: (creatorId: string) => api.get(`/subscriptions/status/${creatorId}`),
  listMine: () => api.get('/subscriptions/me'),
  syntheticSubscribe: (data: { creatorId: string; tierId?: string }) =>
    api.post('/subscriptions/synthetic', { action: 'subscribe', ...data }),
  syntheticCancel: (creatorId: string) =>
    api.post('/subscriptions/synthetic', { action: 'cancel', creatorId }),
};

export const creatorAPI = {
  getSubscriptionTiers: () =>
    api.get('/creator/subscription-tiers'),

  saveSubscriptionTiers: (tiers: SubscriptionTier[]) =>
    api.put('/creator/subscription-tiers', { tiers }),

  listCollections: () => api.get('/creator/collections'),

  createCollection: (data: Record<string, unknown>) =>
    api.post('/creator/collections', data),

  updateCollection: (id: string, data: Record<string, unknown>) =>
    api.put(`/creator/collections/${id}`, data),

  deleteCollection: (id: string) => api.delete(`/creator/collections/${id}`),
};

export interface SubscriptionTier {
  id: string;
  name: string;
  price: number;
  description: string;
  benefits: string[];
  color: string;
  icon: string;
  isActive: boolean;
}

export interface AdminStats {
  totals: { users: number; posts: number; likes: number; activeFactions: number };
  factions: Array<{ name: string; users: number; posts: number; likes: number; engagementSignals: number; trustedForProgression: false }>;
  generatedAt: string;
}

export const adminAPI = {
  getStats: () => api.get<{ success: true; data: AdminStats }>('/admin/stats'),
  createAnnouncement: (data: { message: string; targetType: 'all' | 'faction'; targetFaction?: string }) =>
    api.post('/announcements', data),
};

// ==================== SEARCH API ====================
export const searchAPI = {
  search: (query: string, type?: 'all' | 'users' | 'posts', params?: { page?: number; limit?: number }) =>
    api.get('/search', { params: { q: query, type, ...params } }),

  getTrending: () =>
    api.get('/search/trending'),

  getSuggestions: (query: string) =>
    api.get('/search/suggestions', { params: { q: query } }),
};

// ==================== UPLOAD API ====================
export const uploadAPI = {
  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  uploadVideo: (file: File) => {
    const formData = new FormData();
    formData.append('video', file);
    return api.post('/upload/video', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  uploadAudio: (file: File) => {
    const formData = new FormData();
    formData.append('audio', file);
    return api.post('/upload/audio', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append('avatar', file);
    return api.post('/upload/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  uploadBanner: (file: File) => {
    const formData = new FormData();
    formData.append('banner', file);
    return api.post('/upload/banner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default api;
