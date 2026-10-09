const mongoose = require('mongoose');
module.exports = mongoose.model('MediaAsset', new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['image','video','audio','voice','avatar','banner'], required: true },
  publicId: { type: String, required: true, select: false },
  resourceType: { type: String, enum: ['image','video'], required: true },
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
  status: { type: String, enum: ['ready','deleting','deleted'], default: 'ready' }
}, { timestamps: true }));
