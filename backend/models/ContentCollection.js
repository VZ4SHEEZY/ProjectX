const mongoose = require('mongoose');

const contentCollectionSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    coverUrl: { type: String, default: '' },
    coverThumbnailUrl: { type: String, default: '' },
    dripStyleId: { type: String, default: null },
    visibility: {
      type: String,
      enum: ['public', 'followers', 'subscribers', 'ppv', 'faction'],
      default: 'public',
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
    },
    postIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    scheduledFor: Date,
    scheduleStatus: {
      type: String,
      enum: ['none', 'scheduled', 'cancelled'],
      default: 'none',
    },
    publishedAt: Date,
  },
  { timestamps: true },
);

contentCollectionSchema.index({ author: 1, status: 1, updatedAt: -1 });

module.exports = mongoose.model('ContentCollection', contentCollectionSchema);