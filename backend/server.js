const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const { protect } = require('./middleware/auth');
const { requireAdmin } = require('./middleware/admin');
const { validateEnv, createCorsOrigin, shouldSkipApplicationRateLimit } = require('./config/env');
const { registerAuthorizedSocketHandlers } = require('./services/socketAuthorization');
const observability = require('./services/observability');
const { startShadowWorker } = require('./progression/runtime/worker');
const { resolveApiShadowWorkerStart } = require('./progression/operations/api-worker');
require('dotenv').config();

validateEnv();
const corsOrigin = createCorsOrigin();

const app = express();
app.use(observability.requestContext);
// Render terminates TLS and forwards the original client IP through one proxy.
// This must be set before express-rate-limit derives its per-client key.
app.set('trust proxy', 1);
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"]
  }
});
app.set('io', io);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Render probes this endpoint frequently. Keep it outside the application rate
// limiter so infrastructure health checks cannot make a healthy instance fail.
app.get('/api/health', require('./routes/health'));

// CORS before rate limiting so preflight and throttled responses still carry ACAO headers.
app.use(cors({
  origin: corsOrigin,
  credentials: true
}));

// Rate limiting (hosted E2E + mobile/desktop projects can burst past 100/15m on staging)
const defaultRateLimitMax = process.env.NODE_ENV === 'staging' ? 500 : 100;
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number.parseInt(process.env.RATE_LIMIT_MAX || String(defaultRateLimitMax), 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => shouldSkipApplicationRateLimit(req),
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Static files for uploads
app.use('/uploads', express.static('uploads'));

// MongoDB Connection
const connectDB = async () => {
  const mongoOptions = require('./config/runtimeDatabase').runtimeMongoOptions();
  const maxAttempts = process.env.NODE_ENV === 'staging' ? 5 : 1;
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const conn = await mongoose.connect(process.env.MONGODB_URI, mongoOptions);
      if (attempt > 1) {
        console.log(`MongoDB connected after ${attempt} attempts`);
      }
      console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Initialize GridFS after connection
    try {
      const { initGridFS } = require('./utils/gridfs');
      initGridFS(conn.connection);
      console.log('GridFS initialized successfully');
    } catch (gridfsError) {
      console.error('Failed to initialize GridFS:', gridfsError.message);
      // Continue anyway - GridFS errors will be caught at upload time
    }
    
      return conn;
    } catch (error) {
      lastError = error;
      console.error(`MongoDB connect attempt ${attempt}/${maxAttempts}: ${error.message}`);
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
      }
    }
  }
  throw lastError;
};

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/social', require('./routes/social'));
app.use('/api/profiles', require('./routes/profiles'));
app.use('/api/progression', require('./routes/progression'));
app.use('/api/territory', require('./routes/territory'));
app.use('/api/factions', require('./routes/factions'));
app.use('/api/ai-inhabitants', require('./routes/aiInhabitants'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api/drip', require('./routes/drip'));
app.use('/api', require('./routes/comments'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/search', require('./routes/search'));
app.use('/api/tips', require('./routes/tips'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/upload', require('./routes/upload-gridfs')); // GridFS uploads
app.use('/api/age-verification', require('./routes/age-verification'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/verify/yoti', require('./routes/verify-yoti'));

// NEW FEATURES - AI, Live Streams, Wallet, Stories, Voice, Groups, Creator
app.use('/api/ai', require('./routes/ai'));
app.use('/api/streams', (req, res) => res.status(410).json({ success: false, code: 'LIVE_STREAMING_UNAVAILABLE', message: 'Live streaming is not supported.' }));
app.use('/api/wallet', require('./routes/wallet'));
app.use('/api/stories', require('./routes/stories'));
app.use('/api/voice', require('./routes/voice'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/moderation', require('./routes/moderation'));
app.use('/api/creator', require('./routes/creator'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/referrals', require('./routes/referrals'));
app.use('/api/admin', require('./routes/admin'));
if (process.env.QA_E2E_ENABLED === 'true' && process.env.NODE_ENV !== 'production') {
  app.use('/api/qa', require('./routes/qa'));
}
if (process.env.OUTRIDER_ENABLED === 'true' && process.env.OUTRIDER_OBSERVER_ENABLED === 'true' && process.env.NODE_ENV !== 'production') {
  app.use('/api/internal/outrider', require('./routes/outrider'));
}

// Seed endpoint - populate feed with test videos
app.post('/api/seed-feed', protect, requireAdmin, async (req, res) => {
  try {
    const Post = require('./models/Post');
    const User = require('./models/User');
    const seedVideos = require('./seed-feed-videos');

    // Clear old posts
    await Post.deleteMany({});
    console.log('Cleared old posts');

    let created = 0;
    const userCache = {};

    // Create/update posts with video URLs
    for (const videoData of seedVideos) {
      // Find or create user
      if (!userCache[videoData.username]) {
        userCache[videoData.username] = await User.findOne({ username: videoData.username });
      }
      const user = userCache[videoData.username];
      
      if (!user) {
        console.log('User not found:', videoData.username);
        continue;
      }

      const { username, views, likes, comments, ...postFields } = videoData;
      
      await Post.create({
        author: user._id,
        status: 'published',
        visibility: 'public',
        monetizationType: 'free',
        description: postFields.content,
        stats: { 
          views: views || 0, 
          likes: likes || 0, 
          comments: comments || 0, 
          shares: 0 
        },
        ...postFields,
      });
      created++;
    }

    const total = await Post.countDocuments();
    res.json({
      success: true,
      message: `Seeded ${created} posts with videos`,
      total: total
    });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({
      success: false,
      message: 'Seed failed',
      error: error.message
    });
  }
});

// Socket.io for real-time features. Identity comes only from a verified JWT.
const connectedUsers = new Map();

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      observability.increment('authFailures');
      observability.increment('socketErrors');
      observability.write('warn', 'socket_auth_failure', { reason: 'missing_token' });
      return next(new Error('Authentication required'));
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('_id isActive isCreator');
    if (!user || user.isActive === false) {
      observability.increment('authFailures');
      observability.increment('socketErrors');
      observability.write('warn', 'socket_auth_failure', { reason: 'user_unavailable' });
      return next(new Error('Authentication failed'));
    }
    socket.userId = user._id.toString();
    socket.isCreator = user.isCreator === true;
    next();
  } catch (error) {
    observability.increment('authFailures');
    observability.increment('socketErrors');
    observability.write('warn', 'socket_auth_failure', { reason: 'invalid_credentials' });
    next(new Error('Authentication failed'));
  }
});

io.on('connection', (socket) => {
  observability.increment('socketConnections');
  observability.write('info', 'socket_connected', { socketId: socket.id });
  
  const userSockets = connectedUsers.get(socket.userId) || new Set();
  userSockets.add(socket.id);
  connectedUsers.set(socket.userId, userSockets);
  socket.join(`user:${socket.userId}`);

  registerAuthorizedSocketHandlers(io, socket);

  socket.on('error', (error) => {
    observability.increment('socketErrors');
    observability.recordError('socket_error', error, { socketId: socket.id });
  });

  socket.on('disconnect', (reason) => {
    observability.increment('socketDisconnects');
    observability.write('info', 'socket_disconnected', { socketId: socket.id, reason });
    if (socket.userId) {
      const sockets = connectedUsers.get(socket.userId);
      sockets?.delete(socket.id);
      if (!sockets?.size) connectedUsers.delete(socket.userId);
    }
  });
});

// Error handling middleware
app.use(observability.errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
const PORT = process.env.PORT || 5000;
let stopProgressionWorker = () => {};
let stopOutriderSchedulerLoop = () => {};
let stopScheduledPublishingLoop = () => {};

connectDB().then(() => {
  if (process.env.OUTRIDER_ENABLED === 'true' && process.env.OUTRIDER_SCHEDULER_ENABLED === 'true') {
    const { startOutriderSchedulerLoop, stopOutriderSchedulerLoop: stop } = require('./outrider/services/schedulerLoop');
    const started = startOutriderSchedulerLoop();
    if (started.started) {
      stopOutriderSchedulerLoop = stop;
      observability.write('info', 'outrider_scheduler_loop_started', { intervalMs: started.intervalMs });
    }
  }
  const { startScheduledPublishingLoop } = require('./services/scheduledPublishing');
  const scheduledLoop = startScheduledPublishingLoop();
  if (scheduledLoop.started) {
    stopScheduledPublishingLoop = scheduledLoop.stop;
    observability.write('info', 'scheduled_publish_loop_started', { intervalMs: scheduledLoop.intervalMs });
  }
  const progressionWorker = resolveApiShadowWorkerStart();
  if (progressionWorker.start) {
    stopProgressionWorker = startShadowWorker({
      ...progressionWorker.options,
      onError: error => observability.recordError('progression_shadow_worker_error', error),
    });
    observability.write('info', 'progression_shadow_worker_started', { mode: progressionWorker.mode });
  } else if (process.env.PROGRESSION_SHADOW_WORKER_ENABLED === 'true' && process.env.PROGRESSION_OPERATIONS_ENABLED === 'true') {
    observability.write('warn', 'progression_shadow_worker_skipped', {
      reason: progressionWorker.reason,
      message: progressionWorker.message || null,
    });
  }
  httpServer.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 CYBERDOPE BACKEND SERVER                              ║
║                                                            ║
║   Status: RUNNING                                          ║
║   Port: ${PORT}                                               ║
║   Environment: ${process.env.NODE_ENV || 'development'}                          ║
║   API: http://localhost:${PORT}/api                          ║
║   Socket.io: ws://localhost:${PORT}                          ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
  });
}).catch((error) => {
  console.error(`Startup failed: ${error.message}`);
  process.exit(1);
});

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down`);
  stopOutriderSchedulerLoop();
  stopScheduledPublishingLoop();
  await stopProgressionWorker();
  io.close();
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.connection.close();
  process.exit(0);
};

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

module.exports = { io, app };
