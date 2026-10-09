const express = require('express');
const router = express.Router();
const multer = require('multer');
const { protect, optionalAuth } = require('../middleware/auth');
const publicMediaUpload = require('../middleware/publicMediaUpload');
const { uploadToGridFS, downloadFromGridFS, getFileInfo, deleteFromGridFS } = require('../utils/gridfs');
const Post = require('../models/Post');
const { withProgressionOutbox } = require('../progression/runtime/outbox');
const { canViewPost } = require('../services/accessPolicy');
const mongoose = require('mongoose');

async function authorizeStoredPost(req, res, mediaUrl) {
  res.setHeader('Cache-Control', 'private, no-store');
  const post = await Post.findOne({ mediaUrl }).populate('author', '_id profilePrivacy isPrivate faction isActive');
  if (!post) { res.status(404).json({ success: false, message: 'Media not found' }); return false; }
  if (!(await canViewPost(req.user, post, post.author)).allowed) { res.status(403).json({ success: false, message: 'Media access denied' }); return false; }
  try {
    const file = await getFileInfo(new mongoose.Types.ObjectId(mediaUrl.split('/').pop()));
    if (String(file.metadata?.userId) !== String(post.author._id)) { res.status(403).json({ success: false, message: 'Media access denied' }); return false; }
  } catch { res.status(404).json({ success: false, message: 'Media not found' }); return false; }
  return true;
}

// Use memory storage — stream directly to GridFS, no disk writes
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const allowed = file.fieldname === 'video'
      ? ['video/mp4', 'video/webm', 'video/quicktime', 'video/mpeg']
      : ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type.'), false);
    }
  }
});

// Helper: generate thumbnail filename
const generateThumbnailFilename = (videoFileId) => {
  return `thumbnail-${videoFileId}.jpg`;
};

// @route   POST /api/upload/video-gridfs
// @desc    Upload video to GridFS
// @access  Private
router.post('/video-gridfs', protect, upload.single('video'), publicMediaUpload, async (req, res) => {
  let uploaded, committed = false;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file provided' });
    }

    const { title, description, isNSFW, monetizationType, price } = req.body;

    // Upload video to GridFS
    const videoResult = await uploadToGridFS(req.file.buffer, req.file.originalname, {
      userId: req.user._id,
      type: 'video',
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size
    });

    uploaded = videoResult;
    // Create a simple thumbnail (just a placeholder for now)
    // In production, you'd extract frame from video using ffmpeg
    const thumbnailUrl = `/api/upload/thumbnail/${videoResult.fileId}`;

    // Create post document
    const post = await withProgressionOutbox(async ({ session, enqueue }) => {
      const [created] = await Post.create([{
      author: req.user._id,
      type: 'video',
      title: title || 'Untitled Video',
      description: description || '',
      mediaUrl: `/api/upload/video/${videoResult.fileId}`,
      thumbnailUrl,
      duration: parseInt(req.body.duration) || 0,
      isNSFW: isNSFW === 'true' || isNSFW === true,
      monetizationType: monetizationType || 'free',
      price: price ? parseFloat(price) : 0,
      stats: {
        views: 0,
        likes: 0,
        comments: 0
      }
      }], { session });
      await enqueue({ principal: 'user', eventType: 'creation.published', activityClass: 'CREATE', actorId: req.user._id, beneficiaryId: req.user._id,
        occurredAt: created.createdAt, subject: { type: 'user', id: String(req.user._id) }, object: { type: 'post', id: String(created._id) },
        source: { objectType: 'post', objectId: created._id, transition: 'created', version: '1' } });
      return created;
    });

    committed = true;
    // Populate author
    await post.populate('author', 'username avatar walletAddress isVerified');

    res.status(201).json({
      success: true,
      data: {
        postId: post._id,
        fileId: videoResult.fileId,
        url: `/api/upload/video/${videoResult.fileId}`,
        thumbnailUrl,
        size: videoResult.size,
        post
      },
      message: 'Video uploaded successfully'
    });
  } catch (error) {
    if (uploaded && !committed) { try { await deleteFromGridFS(uploaded.fileId); } catch {} }
    console.error('Video upload error:', error);
    res.status(error.message === 'File not found' ? 404 : 503).json({ success: false, message: 'Media unavailable' });
  }
});

// @route   GET /api/upload/video/:fileId
// @desc    Stream video from GridFS
// @access  Public
router.get('/video/:fileId', optionalAuth, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Validate ObjectId format
    if (!fileId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid file ID' });
    }

    if (!await authorizeStoredPost(req, res, `/api/upload/video/${fileId}`)) return;
    const objectId = new mongoose.Types.ObjectId(fileId);
    const fileInfo = await getFileInfo(objectId);

    const size = fileInfo.length;
    let start = 0, end = size - 1;
    if (req.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (!match || (!match[1] && !match[2])) return res.status(416).set('Content-Range', `bytes */${size}`).end();
      if (!match[1]) start = Math.max(0, size - Number(match[2]));
      else { start = Number(match[1]); if (match[2]) end = Math.min(Number(match[2]), end); }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) return res.status(416).set('Content-Range', `bytes */${size}`).end();
      res.status(206).set('Content-Range', `bytes ${start}-${end}/${size}`);
    }
    res.setHeader('Content-Type', fileInfo.metadata?.mimeType || 'video/mp4');
    res.setHeader('Content-Length', end - start + 1);
    res.setHeader('Accept-Ranges', 'bytes');
    const stream = require('../utils/gridfs').getGridFSBucket().openDownloadStream(objectId, { start, end: end + 1 });
    stream.on('error', () => res.destroy()); res.on('close', () => stream.destroy()); stream.pipe(res);
  } catch (error) {
    console.error('Video retrieval error:', error);
    res.status(error.message === 'File not found' ? 404 : 503).json({ success: false, message: 'Media unavailable' });
  }
});

// @route   GET /api/upload/thumbnail/:fileId
// @desc    Get thumbnail placeholder
// @access  Public
router.get('/thumbnail/:fileId', optionalAuth, async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.fileId)) return res.status(400).json({ success: false, message: 'Invalid file ID' });
    if (!await authorizeStoredPost(req, res, `/api/upload/video/${req.params.fileId}`)) return;
    await getFileInfo(new mongoose.Types.ObjectId(req.params.fileId));
    // For now, return a placeholder gradient image
    // In production, extract actual frame from video using ffmpeg
    const svgPlaceholder = `
      <svg width="400" height="600" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#39FF14;stop-opacity:0.3" />
            <stop offset="100%" style="stop-color:#FF00FF;stop-opacity:0.3" />
          </linearGradient>
        </defs>
        <rect width="400" height="600" fill="#050505"/>
        <rect width="400" height="600" fill="url(#grad)"/>
        <text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" 
              fill="#39FF14" font-size="24" font-family="monospace" font-weight="bold">
          VIDEO THUMBNAIL
        </text>
      </svg>
    `;
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(svgPlaceholder);
  } catch (error) {
    res.status(error.message === 'File not found' ? 404 : 503).json({ success: false, message: 'Media unavailable' });
  }
});

// @route   DELETE /api/upload/video/:fileId
// @desc    Delete video from GridFS
// @access  Private
router.delete('/:mediaType(video|image)/:fileId', protect, async (req, res) => {
  try {
    const { fileId } = req.params;

    // Validate ObjectId format
    if (!fileId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid file ID' });
    }

    const objectId = new mongoose.Types.ObjectId(fileId);

    // Get file info to verify ownership (optional but recommended)
    const fileInfo = await getFileInfo(objectId);
    if (String(fileInfo.metadata?.userId) !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    // Delete from GridFS
    await deleteFromGridFS(objectId);

    // Delete associated post
    await Post.findOneAndDelete({ mediaUrl: `/api/upload/${req.params.mediaType}/${fileId}` });

    res.json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(error.message === 'File not found' ? 404 : 503).json({ success: false, message: 'Media unavailable' });
  }
});

// @route   POST /api/upload/image-gridfs
// @desc    Upload image to GridFS
// @access  Private
router.post('/image-gridfs', protect, upload.single('image'), publicMediaUpload, async (req, res) => {
  let uploaded, committed = false;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file provided' });
    }

    // Upload image to GridFS
    const imageResult = await uploadToGridFS(req.file.buffer, req.file.originalname, {
      userId: req.user._id,
      type: 'image',
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size
    });

    uploaded = imageResult;
    const { title, description, isNSFW } = req.body;

    // Create post document
    const post = await withProgressionOutbox(async ({ session, enqueue }) => {
      const [created] = await Post.create([{
      author: req.user._id,
      type: 'image',
      title: title || 'Untitled Image',
      description: description || '',
      mediaUrl: `/api/upload/image/${imageResult.fileId}`,
      isNSFW: isNSFW === 'true' || isNSFW === true
      }], { session });
      await enqueue({ principal: 'user', eventType: 'creation.published', activityClass: 'CREATE', actorId: req.user._id, beneficiaryId: req.user._id,
        occurredAt: created.createdAt, subject: { type: 'user', id: String(req.user._id) }, object: { type: 'post', id: String(created._id) },
        source: { objectType: 'post', objectId: created._id, transition: 'created', version: '1' } });
      return created;
    });

    committed = true;
    await post.populate('author', 'username avatar walletAddress isVerified');

    res.status(201).json({
      success: true,
      data: {
        postId: post._id,
        fileId: imageResult.fileId,
        url: `/api/upload/image/${imageResult.fileId}`,
        size: imageResult.size,
        post
      }
    });
  } catch (error) {
    if (uploaded && !committed) { try { await deleteFromGridFS(uploaded.fileId); } catch {} }
    console.error('Image upload error:', error);
    res.status(error.message === 'File not found' ? 404 : 503).json({ success: false, message: 'Media unavailable' });
  }
});

// @route   GET /api/upload/image/:fileId
// @desc    Serve image from GridFS
// @access  Public
router.get('/image/:fileId', optionalAuth, async (req, res) => {
  try {
    const { fileId } = req.params;

    if (!fileId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid file ID' });
    }

    if (!await authorizeStoredPost(req, res, `/api/upload/image/${fileId}`)) return;
    const objectId = new mongoose.Types.ObjectId(fileId);
    const fileInfo = await getFileInfo(objectId);
    res.setHeader('Content-Type', fileInfo.metadata?.mimeType || 'image/jpeg');
    res.setHeader('Content-Length', fileInfo.length);

    const downloadStream = require('../utils/gridfs').getGridFSBucket().openDownloadStream(
      objectId
    );

    downloadStream.on('error', (err) => {
      res.status(404).json({ success: false, message: 'File not found' });
    });

    downloadStream.pipe(res);
  } catch (error) {
    console.error('Image retrieval error:', error);
    res.status(error.message === 'File not found' ? 404 : 503).json({ success: false, message: 'Media unavailable' });
  }
});

// Multer error handler
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, message: 'File too large. Max 100MB.' });
  }
  res.status(400).json({ success: false, message: error.message });
});

module.exports = router;
