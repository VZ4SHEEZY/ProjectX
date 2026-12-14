const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { body, validationResult } = require('express-validator');
const cdpService = require('../services/cdp');
const { protect } = require('../middleware/auth');
const Faction = require('../models/Faction');
const FactionMembership = require('../models/FactionMembership');
const Profile = require('../models/Profile');
const ProfileLayout = require('../models/ProfileLayout');
const ProfileModule = require('../models/ProfileModule');

const router = express.Router();
const validator = require('validator');

const isLoopbackPreview = () => {
  const frontend = process.env.FRONTEND_URL || '';
  return process.env.NODE_ENV === 'development' && frontend.includes('127.0.0.1');
};

const findUserForLogin = async (identifier) => {
  const value = String(identifier || '').trim();
  if (!value) return null;
  if (value.includes('@')) {
    if (!validator.isEmail(value)) return null;
    const email = validator.normalizeEmail(value, { gmail_remove_dots: false }) || value.toLowerCase();
    return User.findOne({ email }).select('+password');
  }
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(value)) return null;
  return User.findOne({ username: value.toLowerCase() }).select('+password');
};

// --- Zodiac + Faction Logic ---
function getZodiacSign(dateStr) {
  const date = new Date(dateStr);
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Aries';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Taurus';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Gemini';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Cancer';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Leo';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Virgo';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Libra';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Scorpio';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Sagittarius';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Capricorn';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Aquarius';
  return 'Pisces';
}

const ZODIAC_FACTIONS = {
  Aries:       { name: 'Inferno Grid',    color: '#FF4500' },
  Taurus:      { name: 'Iron Veil',       color: '#8C8C8C' },
  Gemini:      { name: 'Void Circuit',    color: '#00FFFF' },
  Cancer:      { name: 'Steel Covenant',  color: '#4A7FA5' },
  Leo:         { name: 'Gold Syndicate',  color: '#FFD700' },
  Virgo:       { name: 'Toxic Bloom',     color: '#7FFF00' },
  Libra:       { name: 'Azure Phantom',   color: '#00CCFF' },
  Scorpio:     { name: 'Neon Wraith',     color: '#9B59B6' },
  Sagittarius: { name: 'Nova Rift',       color: '#FF69B4' },
  Capricorn:   { name: 'Obsidian Pact',   color: '#4B0082' },
  Aquarius:    { name: 'Quantum Veil',    color: '#7DF9FF' },
  Pisces:      { name: 'Phantom Signal',  color: '#E8E8E8' },
};

const FACTION_COLORS = Object.values(ZODIAC_FACTIONS).reduce((colors, faction) => {
  colors[faction.name] = faction.color;
  return colors;
}, { Unaffiliated: '#39FF14' });
Object.assign(FACTION_COLORS, {
  'Crimson Static': '#DC143C', 'Scarlet Dominion': '#8B0000',
  'Chrome Legion': '#C0C0C0', 'Ember Protocol': '#FF6B00',
  'Violet Surge': '#8A2BE2', 'Binary Ghost': '#00FF41',
  'Copper Throne': '#B87333', 'Silver Wraith': '#B8B8B8'
});

// Generate JWT Token
const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('faction')
    .isString()
    .custom(value => Object.prototype.hasOwnProperty.call(FACTION_COLORS, value))
    .withMessage('Choose a valid faction or remain Unaffiliated')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password, dateOfBirth, faction, referralCode } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username: username.toLowerCase() }]
    });

    if (existingUser) {
      return res.status(400).json({
        error: existingUser.email === email 
          ? 'Email already registered' 
          : 'Username already taken'
      });
    }

    // Faction identity is an explicit user choice. DOB may still describe a zodiac
    // sign, but it never assigns or changes faction membership.
    const factionColor = FACTION_COLORS[faction];
    const zodiacSign = dateOfBirth ? getZodiacSign(dateOfBirth) : '';

    // Create new user
    const user = await User.create({
      username: username.toLowerCase(),
      email,
      password,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      faction,
      factionColor,
      zodiacSign,
      dateOfBirth: dateOfBirth || ''
    });

    // Establish normalized Release 1 identity records immediately. Legacy fields remain
    // dual-written until reconciliation proves the normalized records authoritative.
    if (faction !== 'Unaffiliated') {
      const factionRecord = await Faction.findOneAndUpdate({ name: faction }, { $setOnInsert: { key: faction.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name: faction, color: factionColor, founding: true }, $set: { status: 'active' } }, { upsert: true, new: true });
      await FactionMembership.create({ user: user._id, faction: factionRecord._id, status: 'active', source: 'native', joinedAt: new Date() });
    }
    const profile = await Profile.create({ user: user._id, displayName: req.body.displayName || '', avatar: user.avatar, privacy: 'public', source: 'native' });
    await ProfileLayout.create({ profile: profile._id, factionStarterTheme: faction === 'Unaffiliated' ? 'off' : 'full', version: 1 });
    await ProfileModule.insertMany(['identity','bio','faction','top_friends','posts','media','links'].map((type, position) => ({ profile: profile._id, type, position, enabled: true, config: {}, schemaVersion: 1 })));

    // Create embedded wallet (silent, no user interaction)
    try {
      const walletData = await cdpService.createEmbeddedWallet(email, user._id.toString());
      user.embeddedWalletAddress = walletData.address;
      user.embeddedWalletCreatedAt = walletData.createdAt;
      await user.save();
    } catch (walletError) {
      // Log but don't fail signup if wallet creation fails
      console.error('Warning: Embedded wallet creation failed during signup:', walletError.message);
      // User can still use platform, wallet will be retried on login
    }

    const { attributeSignupReferral } = require('../services/referralAttribution');
    const { ensureReferralProfile } = require('../services/referralEconomy');
    let referralAttribution = { attributed: false };
    try {
      referralAttribution = await attributeSignupReferral(user, referralCode);
      await ensureReferralProfile(user);
    } catch (referralError) {
      console.warn('Referral attribution skipped:', referralError.message);
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      referralAttribution,
      user: { ...user.toPublicProfile({ includePrivateVerification: true }), isAdmin: await require('../services/platformAuthorization').hasPlatformRole(user, 'admin'), isModerator: await require('../services/platformAuthorization').hasPlatformRole(user, 'moderator') }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').trim().notEmpty().withMessage('Email or username is required'),
  body('password').exists()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email: loginIdentifier, password } = req.body;

    const user = await findUserForLogin(loginIdentifier);

    if (!user) {
      if (isLoopbackPreview()) {
        return res.status(401).json({
          error: 'No account in the local preview database matches that email or username. This preview uses the recovered QA acceptance dataset (not production accounts).',
        });
      }
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last active
    user.lastActive = new Date();
    user.isOnline = true;

    // Create embedded wallet if not exists (for existing users)
    if (!user.embeddedWalletAddress) {
      try {
        const walletData = await cdpService.createEmbeddedWallet(user.email, user._id.toString());
        user.embeddedWalletAddress = walletData.address;
        user.embeddedWalletCreatedAt = walletData.createdAt;
      } catch (walletError) {
        console.error('Warning: Embedded wallet creation failed during login:', walletError.message);
        // Don't fail login if wallet creation fails
      }
    }

    await user.save();

    // Generate token
    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: { ...user.toPublicProfile({ includePrivateVerification: true }), isAdmin: await require('../services/platformAuthorization').hasPlatformRole(user, 'admin'), isModerator: await require('../services/platformAuthorization').hasPlatformRole(user, 'moderator') }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', protect, async (req, res) => {
  try {
    // In a real app with token blacklisting, add token to blacklist here
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    res.json({
      success: true,
      user: { ...req.user.toPublicProfile({ includePrivateVerification: true }), isAdmin: await require('../services/platformAuthorization').hasPlatformRole(req.user, 'admin'), isModerator: await require('../services/platformAuthorization').hasPlatformRole(req.user, 'moderator') }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// @route   POST /api/auth/wallet
// @desc    Connect wallet
// @access  Private
router.post('/wallet', protect, async (req, res) => {
  res.status(410).json({ error: 'Use the signed /api/wallet/nonce and /api/wallet/connect flow' });
});

// @route   POST /api/auth/verify-age
// @desc    Verify age (18+)
// @access  Private
router.post('/verify-age', protect, async (req, res) => {
  try {
    res.status(501).json({
      success: false,
      message: 'Age verification provider is not configured'
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
