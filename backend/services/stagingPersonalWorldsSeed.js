'use strict';

const User = require('../models/User');
const Profile = require('../models/Profile');
const ProfileLayout = require('../models/ProfileLayout');
const ProfileModule = require('../models/ProfileModule');
const AccessRule = require('../models/AccessRule');
const Post = require('../models/Post');
const FactionMembership = require('../models/FactionMembership');
const { findOrCreateFaction } = require('./factionBootstrap');

const DATASET_ID = 'personal_worlds_showcase';
const DEMO_FOOTER = '\n\n— Personal Worlds staging showcase (fictional).';
const SYNTHETIC_NSFW_URL = 'https://synthetic.cyberdope.test/restricted/nsfw-sample.jpg';
const SYNTHETIC_SUBSCRIBER_URL = 'https://synthetic.cyberdope.test/restricted/subscribers-only.mp4';

const WORLDS = [
  {
    username: 'pw_neon_parlor',
    displayName: 'Rae /// Neon Parlor',
    faction: 'Neon Wraith',
    isCreator: true,
    bio: 'Custom backgrounds, loud colors, and a Top 8 that actually means something.',
    layoutStyle: 'masonry',
    fontFamily: 'display',
    spacing: 'spacious',
    borderRadius: 'large',
    glowEffects: true,
    scanlines: false,
    borderStyle: 'glow',
    bannerSeed: 'pw-neon-parlor',
    visualIdentity: { motif: 'shards', surface: 'glass', silhouette: 'cut', rhythm: 'cinematic' },
    modules: ['identity', 'bio', 'music', 'faction', 'top_friends', 'featured_posts', 'achievements', 'posts', 'creator_summary', 'links'],
    musicConfig: {
      title: 'Neon Parlor broadcast',
      embedUrl: 'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT',
      caption: 'Tap load — no autoplay 🎵',
    },
    identityConfig: { tagline: 'Phosphor nights · expressive color 🫧' },
    nsfwSyntheticGate: true,
    creatorConfig: { heading: 'Signals from the parlor' },
  },
  {
    username: 'pw_gold_archive',
    displayName: 'Sable Gold Archive',
    faction: 'Gold Syndicate',
    isCreator: true,
    bio: 'Museum walls for patrons. Premium grid up top, free teasers below.',
    layoutStyle: 'sidebar-left',
    fontFamily: 'serif',
    spacing: 'comfortable',
    borderRadius: 'medium',
    glowEffects: true,
    borderStyle: 'double',
    bannerSeed: 'pw-gold-archive',
    visualIdentity: { motif: 'rays', surface: 'paper', silhouette: 'ornate', rhythm: 'cinematic' },
    modules: ['identity', 'bio', 'faction', 'top_friends', 'media', 'collections_showcase', 'achievements', 'creator_summary', 'posts'],
    identityConfig: { tagline: 'Serif luxury · subscriber shrine 👑' },
    creatorConfig: { heading: 'Patron gallery' },
    subscriberCreatorModule: true,
    subscriberSyntheticPost: true,
  },
  {
    username: 'pw_binary_ops',
    displayName: 'OPS//BINARY',
    faction: 'Binary Ghost',
    isCreator: false,
    bio: 'Matrix-inspired theme — same modules and customization as every Personal World.',
    layoutStyle: 'single',
    fontFamily: 'mono',
    spacing: 'compact',
    borderRadius: 'small',
    glowEffects: false,
    scanlines: true,
    borderStyle: 'minimal',
    bannerSeed: 'pw-binary-ops',
    visualIdentity: { motif: 'circuit', surface: 'void', silhouette: 'square', rhythm: 'tight' },
    modules: ['identity', 'bio', 'faction', 'top_friends', 'achievements', 'posts', 'links'],
    identityConfig: { tagline: 'Scanlines & monospace · CyberDope matrix 🖥️' },
  },
];

const PALETTES = {
  'Neon Wraith': { primaryColor: '#B8FF3D', secondaryColor: '#B026FF', accentColor: '#61E7FF', backgroundColor: '#07070D' },
  'Gold Syndicate': { primaryColor: '#FFD447', secondaryColor: '#8C6518', accentColor: '#FFF0A6', backgroundColor: '#0E0A03' },
  'Binary Ghost': { primaryColor: '#4DFFB8', secondaryColor: '#176B52', accentColor: '#D9FFF2', backgroundColor: '#020907' },
};

function avatarFor(seed) {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
}

function bannerFor(seed) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/1400/440`;
}

async function upsertUser(spec, password) {
  const email = `${spec.username}@demo.cyberdope.staging`;
  let user = await User.findOne({ username: spec.username });
  const fields = {
    displayName: spec.displayName,
    bio: `${spec.bio}${DEMO_FOOTER}`,
    faction: spec.faction,
    avatar: avatarFor(spec.username),
    isAgeVerified: true,
    isCreator: spec.isCreator,
    creatorStatus: spec.isCreator ? 'approved' : 'none',
    isStagingDemo: true,
    stagingDemoDataset: DATASET_ID,
    profilePrivacy: 'public',
  };
  if (user) {
    Object.assign(user, fields);
    if (password) user.password = password;
    await user.save();
  } else {
    user = await User.create({ username: spec.username, email, password: password || `pw-seed-${DATASET_ID}`, ...fields });
  }
  return user;
}

async function seedPersonalWorldsShowcase(options = {}) {
  const password = options.password || `pw-seed-${DATASET_ID}`;
  const results = [];
  for (const spec of WORLDS) {
    const factionDoc = await findOrCreateFaction(spec.faction);
    const user = await upsertUser(spec, password);
    let profile = await Profile.findOne({ user: user._id });
    if (!profile) {
      profile = await Profile.create({
        user: user._id,
        displayName: spec.displayName,
        bio: user.bio,
        avatar: user.avatar,
        banner: bannerFor(spec.bannerSeed),
        privacy: 'public',
        source: 'native',
      });
    } else {
      await Profile.updateOne(
        { _id: profile._id },
        {
          $set: {
            displayName: spec.displayName,
            bio: user.bio,
            banner: bannerFor(spec.bannerSeed),
          },
        },
      );
    }
    const palette = PALETTES[spec.faction] || PALETTES['Neon Wraith'];
    const theme = {
      ...palette,
      fontFamily: spec.fontFamily,
      fontSize: 'medium',
      layoutStyle: spec.layoutStyle,
      spacing: spec.spacing,
      borderRadius: spec.borderRadius,
      borderStyle: spec.borderStyle,
      animations: true,
      glowEffects: spec.glowEffects,
      scanlines: spec.scanlines,
      backgroundImage: bannerFor(`${spec.bannerSeed}-bg`),
      effectIntensity: 'low',
      cursorEffect: 'none',
    };
    await ProfileLayout.findOneAndUpdate(
      { profile: profile._id },
      {
        $set: {
          factionStarterTheme: 'full',
          theme,
          ...(spec.visualIdentity ? { visualIdentity: spec.visualIdentity } : {}),
        },
      },
      { upsert: true },
    );
    const membershipExists = await FactionMembership.exists({
      user: user._id,
      faction: factionDoc._id,
      status: 'active',
    });
    if (!membershipExists) {
      await FactionMembership.create({ user: user._id, faction: factionDoc._id, status: 'active', source: 'native' });
    }
    let subscriberRuleId = null;
    if (spec.subscriberCreatorModule) {
      const rule = await AccessRule.findOneAndUpdate(
        { owner: user._id, name: 'Patrons only' },
        {
          $set: {
            expression: { op: 'predicate', type: 'subscribers' },
            presentation: 'locked_preview',
            enabled: true,
          },
        },
        { upsert: true, new: true },
      );
      subscriberRuleId = rule._id;
    }
    await ProfileModule.deleteMany({ profile: profile._id });
    const moduleDocs = spec.modules.map((type, position) => {
      let config = {};
      if (type === 'identity') config = spec.identityConfig || {};
      if (type === 'creator_summary') config = spec.creatorConfig || {};
      if (type === 'media') config = { limit: 9, placement: 'feature' };
      if (type === 'music') config = { ...(spec.musicConfig || { title: 'Profile soundtrack' }), placement: 'sidebar' };
      if (type === 'featured_posts') config = { heading: 'Neon picks', placement: 'full' };
      if (type === 'achievements') config = { showLocked: true, placement: 'half' };
      if (type === 'collections_showcase') config = { heading: 'Archive albums', layout: 'grid', max: 4, placement: 'full' };
      const doc = {
        profile: profile._id,
        type,
        position,
        enabled: true,
        config,
        schemaVersion: 1,
      };
      if (type === 'creator_summary' && subscriberRuleId) doc.accessRule = subscriberRuleId;
      return doc;
    });
    if (moduleDocs.length) await ProfileModule.insertMany(moduleDocs);
    const postTag = `pw_showcase_${spec.username}`;
    const imageUrl = `https://picsum.photos/seed/${encodeURIComponent(spec.username)}/1080/1350`;
    await Post.findOneAndUpdate(
      { tags: postTag },
      {
        $setOnInsert: {
          author: user._id,
          type: 'image',
          status: 'published',
          visibility: 'public',
          title: `${spec.displayName} — showcase still`,
          description: 'Personal Worlds staging sample media.',
          mediaUrl: imageUrl,
          thumbnailUrl: imageUrl,
          faction: spec.faction,
          isNSFW: false,
          tags: [postTag, DATASET_ID, 'personal_world'],
          stats: { views: 0, likes: 0, comments: 0, shares: 0 },
        },
      },
      { upsert: true },
    );
    if (spec.nsfwSyntheticGate) {
      await Post.findOneAndUpdate(
        { tags: `pw_nsfw_gate_${spec.username}` },
        {
          $setOnInsert: {
            author: user._id,
            type: 'image',
            status: 'published',
            visibility: 'public',
            title: `${spec.displayName} — auth gate sample`,
            description: 'Synthetic NSFW URL for staging authorization tests only.',
            mediaUrl: SYNTHETIC_NSFW_URL,
            thumbnailUrl: SYNTHETIC_NSFW_URL,
            faction: spec.faction,
            isNSFW: true,
            tags: [`pw_nsfw_gate_${spec.username}`, DATASET_ID, 'synthetic_restricted'],
            stats: { views: 0, likes: 0, comments: 0, shares: 0 },
          },
        },
        { upsert: true },
      );
    }
    if (spec.subscriberSyntheticPost) {
      await Post.findOneAndUpdate(
        { tags: `pw_sub_gate_${spec.username}` },
        {
          $setOnInsert: {
            author: user._id,
            type: 'video',
            status: 'published',
            visibility: 'subscribers',
            monetizationType: 'subscribers',
            title: `${spec.displayName} — patron reel`,
            description: 'Synthetic subscriber media for staging authorization tests only.',
            mediaUrl: SYNTHETIC_SUBSCRIBER_URL,
            thumbnailUrl: SYNTHETIC_SUBSCRIBER_URL,
            faction: spec.faction,
            isNSFW: false,
            tags: [`pw_sub_gate_${spec.username}`, DATASET_ID, 'synthetic_restricted'],
            stats: { views: 0, likes: 0, comments: 0, shares: 0 },
          },
        },
        { upsert: true },
      );
    }
    if (spec.username === 'pw_gold_archive' && spec.isCreator) {
      const tiers = [
        {
          name: 'Archive Patron',
          price: 4.99,
          description: 'Patron gallery access on staging (synthetic — no charge).',
          benefits: ['Patron gallery', 'Subscriber-only media'],
          color: 'yellow',
          icon: 'crown',
          isActive: true,
        },
      ];
      if (!user.subscriptionTiers?.length) {
        user.subscriptionTiers = tiers;
        await user.save();
      }
    }
    results.push({ username: spec.username, profileId: String(profile._id), layoutStyle: spec.layoutStyle });
  }
  let subscriptions = { skipped: true };
  try {
    const { seedSyntheticSubscriptionMatrix } = require('./stagingSyntheticSubscriptionsSeed');
    subscriptions = await seedSyntheticSubscriptionMatrix({ password });
  } catch (err) {
    subscriptions = { ok: false, error: err.message };
  }
  return { ok: true, datasetId: DATASET_ID, mode: 'additive', worlds: results, subscriptions };
}

module.exports = { seedPersonalWorldsShowcase, DATASET_ID, WORLDS };