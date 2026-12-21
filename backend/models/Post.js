const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Content
  type: {
    type: String,
    enum: ['video', 'image', 'text', 'audio', 'live'],
    required: true
  },
  title: {
    type: String,
    required: false,
    default: '',
    maxlength: 200
  },
  description: {
    type: String,
    maxlength: 2000,
    default: ''
  },
  
  // Media
  mediaUrl: { type: String, default: '' },
  thumbnailUrl: { type: String, default: '' },
  /** Presentation-only Drip style catalog id; does not gate media access. */
  dripStyleId: { type: String, default: null },
  duration: { type: Number, default: 0 }, // in seconds
  
  // Monetization
  monetizationType: {
    type: String,
    enum: ['free', 'subscribers', 'ppv', 'nft'],
    default: 'free'
  },
  price: { type: Number, default: 0 }, // for PPV
  
  // Content flags
  isNSFW: { type: Boolean, default: false },
  isSensitive: { type: Boolean, default: false },
  
  // Stats
  views: { type: Number, default: 0 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  likesCount: { type: Number, default: 0 },
  commentsCount: { type: Number, default: 0 },
  sharesCount: { type: Number, default: 0 },
  
  // Earnings
  earnings: { type: Number, default: 0 },
  unlocks: [{ 
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: Number,
    unlockedAt: { type: Date, default: Date.now }
  }],
  
  // Tags
  tags: [{ type: String, maxlength: 50 }],
  
  // For live streams
  isLive: { type: Boolean, default: false },
  streamStartedAt: Date,
  streamEndedAt: Date,
  
  // Scheduling
  scheduledFor: Date,
  scheduleStatus: {
    type: String,
    enum: ['none', 'scheduled', 'cancelled'],
    default: 'none',
  },
  publishedAt: Date,
  isPublished: { type: Boolean, default: true },
  collectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ContentCollection', default: null },
  
  // Moderation
  moderationState: { type: String, enum: ['clear', 'removed'], default: 'clear' },
  isReported: { type: Boolean, default: false },
  reports: [{ 
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: String,
    reportedAt: { type: Date, default: Date.now }
  }],
  
  // Pinned
  isPinned: { type: Boolean, default: false },

  // Status & Visibility
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'published'
  },
  visibility: {
    type: String,
    enum: ['public', 'followers', 'subscribers', 'ppv', 'faction'],
    default: 'public'
  },

  // Stats sub-document
  stats: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    shares: { type: Number, default: 0 }
  },

  // Liked by (array of user refs)
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

  // Text content
  content: { type: String, maxlength: 5000, default: '' },
  contentOrigin: {
    kind: { type: String, enum: ['human', 'ai_agent'], default: 'human' },
    outriderAgentId: { type: String, default: '' },
    outriderProposalId: { type: String, default: '' },
    publishedByAdminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    inference: {
      provider: { type: String, default: '' },
      model: { type: String, default: '' },
      simulated: { type: Boolean, default: true },
    },
  },

  // Faction
  faction: {
    type: String,
    enum: [
      'Neon Wraith', 'Iron Veil', 'Crimson Static', 'Void Circuit',
      'Gold Syndicate', 'Azure Phantom', 'Toxic Bloom', 'Scarlet Dominion',
      'Chrome Legion', 'Phantom Signal', 'Obsidian Pact', 'Ember Protocol',
      'Violet Surge', 'Steel Covenant', 'Binary Ghost', 'Copper Throne',
      'Nova Rift', 'Silver Wraith', 'Inferno Grid', 'Quantum Veil',
      'Unaffiliated', ''
    ],
    default: ''
  }
}, {
  timestamps: true
});

// Indexes for performance
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1 });
postSchema.index({ views: -1 });
postSchema.index({ status: 1 });
postSchema.index({ visibility: 1 });
postSchema.index({ faction: 1 });
postSchema.index({ status: 1, visibility: 1, createdAt: -1 });
postSchema.index({ status: 1, visibility: 1, isNSFW: 1, createdAt: -1, _id: -1 });
postSchema.index({ author: 1, status: 1, createdAt: -1 });
postSchema.index({ faction: 1, visibility: 1, status: 1, createdAt: -1 });

// Virtual for engagement rate
postSchema.virtual('engagementRate').get(function() {
  if (this.views === 0) return 0;
  return ((this.likesCount + this.commentsCount) / this.views * 100).toFixed(2);
});

// Method to check if user has access
postSchema.methods.canAccess = function(userOrId, userSubscriptions = []) {
  const userId = userOrId?._id?.toString?.() || userOrId?.toString?.();
  if (!userId) return this.visibility === 'public' && this.monetizationType === 'free';
  if (Array.isArray(userOrId?.subscriptions)) {
    userSubscriptions = userOrId.subscriptions
      .filter((subscription) => subscription.status === 'active' && subscription.expiresAt > new Date())
      .map((subscription) => subscription.creator.toString());
  }
  // Author always has access
  if (this.author.toString() === userId) return true;

  if (this.visibility === 'faction') return userOrId?.faction === this.faction;
  const accessType = ['subscribers', 'ppv'].includes(this.visibility)
    ? this.visibility
    : this.monetizationType;
  
  // Free content
  if (accessType === 'free') return true;
  
  // Check if user unlocked PPV
  if (accessType === 'ppv') {
    return this.unlocks.some(u => u.user.toString() === userId);
  }
  
  // Check subscription
  if (accessType === 'subscribers') {
    return userSubscriptions.includes(this.author.toString());
  }
  
  return false;
};

module.exports = mongoose.model('Post', postSchema);
