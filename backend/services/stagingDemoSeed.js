'use strict';

const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Follow = require('../models/Follow');
const Profile = require('../models/Profile');
const ProfileLayout = require('../models/ProfileLayout');
const ProfileModule = require('../models/ProfileModule');
const FactionMembership = require('../models/FactionMembership');
const Announcement = require('../models/Announcement');
const TopFriend = require('../models/TopFriend');
const { findOrCreateFaction } = require('./factionBootstrap');

const DATASET_ID = 'cyberdope_v1_demo';
const DEMO_BIO_FOOTER = '\n\n— Staging demonstration persona (fictional). Not a real individual.';

const FACTIONS = [
  'Neon Wraith', 'Iron Veil', 'Crimson Static', 'Void Circuit',
  'Gold Syndicate', 'Azure Phantom', 'Toxic Bloom', 'Scarlet Dominion',
  'Chrome Legion', 'Phantom Signal', 'Obsidian Pact', 'Ember Protocol',
  'Violet Surge', 'Steel Covenant', 'Binary Ghost', 'Copper Throne',
  'Nova Rift', 'Silver Wraith', 'Inferno Grid', 'Quantum Veil',
];

const CREATOR_PERSONAS = [
  { slug: 'kira_volt', displayName: 'Kira Volt', vibe: 'netrunner storyteller' },
  { slug: 'marcus_steel', displayName: 'Marcus Steel', vibe: 'builder and tactician' },
  { slug: 'ren_flare', displayName: 'Ren Flare', vibe: 'street documentarian' },
  { slug: 'yuki_cipher', displayName: 'Yuki Cipher', vibe: 'systems engineer' },
  { slug: 'amara_gold', displayName: 'Amara Gold', vibe: 'faction broker' },
  { slug: 'jax_runner', displayName: 'Jax Runner', vibe: 'free-route courier' },
  { slug: 'dr_elara', displayName: 'Dr. Elara Moss', vibe: 'biohacker educator' },
  { slug: 'vex_dominion', displayName: 'Vex Dominion', vibe: 'strategist broadcaster' },
  { slug: 'unit_713', displayName: 'Unit 713', vibe: 'chrome legionnaire' },
  { slug: 'echo_null', displayName: 'Echo Null', vibe: 'signal interceptor' },
  { slug: 'lyra_obsidian', displayName: 'Lyra Obsidian', vibe: 'occult archivist' },
  { slug: 'rio_embers', displayName: 'Rio Embers', vibe: 'revolutionary poet' },
  { slug: 'nova_violet', displayName: 'Nova Violet', vibe: 'visual artist' },
  { slug: 'hana_covenant', displayName: 'Hana Covenant', vibe: 'honor-bound mentor' },
  { slug: 'bit_ghost', displayName: 'Bit Ghost', vibe: 'research dropout' },
  { slug: 'king_copper', displayName: 'King Copper IV', vibe: 'dynasty chronicler' },
  { slug: 'skye_rift', displayName: 'Skye Rift', vibe: 'explorer pilot' },
  { slug: 'mira_wraith', displayName: 'Mira Wraith', vibe: 'memory archivist' },
  { slug: 'ash_inferno', displayName: 'Ash Inferno', vibe: 'frontline correspondent' },
  { slug: 'theo_quantum', displayName: 'Theo Quantum', vibe: 'philosopher coder' },
];

const VIDEO_TEMPLATES = require('../seed-feed-videos');

const IMAGE_POSTS = [
  { title: 'Neon alley study', faction: 'Neon Wraith', seed: 'demo-neon-alley' },
  { title: 'Chrome courtyard', faction: 'Chrome Legion', seed: 'demo-chrome-court' },
  { title: 'Signal shrine', faction: 'Binary Ghost', seed: 'demo-signal-shrine' },
  { title: 'Violet rooftop', faction: 'Violet Surge', seed: 'demo-violet-roof' },
  { title: 'Rift hangar', faction: 'Nova Rift', seed: 'demo-rift-hangar' },
  { title: 'Quantum lab', faction: 'Quantum Veil', seed: 'demo-quantum-lab' },
];

const COMMENT_SNIPPETS = [
  'This signal hits different.',
  'Saving this for the next faction brief.',
  'The aesthetic is clean — more of this.',
  'Who mixed this visual? Respect.',
  'Faction pride without the spam. Love it.',
  'Need a follow-up from this angle.',
];

function usernameFor(persona, faction) {
  const key = faction.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10);
  return `demo_${key}_${persona.slug}`.slice(0, 30);
}

function demoEmail(username) {
  return `${username}@demo.cyberdope.staging`;
}

function avatarFor(seed) {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
}

function bannerFor(seed) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/1400/440`;
}

function mediaImage(seed) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/1080/1350`;
}

function commonModules(profileId) {
  const types = ['identity', 'bio', 'faction', 'top_friends', 'posts', 'media', 'links'];
  return types.map((type, position) => ({
    profile: profileId,
    type,
    position,
    enabled: true,
    config: type === 'bio'
      ? { text: 'Fictional staging persona for CyberDope product review.' }
      : type === 'identity'
        ? { tagline: 'Demonstration signal — not production data.' }
        : type === 'media'
          ? { limit: 6 }
          : {},
  }));
}

async function removeStagingDemoDataset(datasetId = DATASET_ID) {
  const users = await User.find({ isStagingDemo: true, stagingDemoDataset: datasetId }).select('_id');
  const ids = users.map(u => u._id);
  if (!ids.length) return { deletedUsers: 0, deletedPosts: 0 };
  const posts = await Post.find({ author: { $in: ids } }).select('_id');
  const postIds = posts.map(p => p._id);
  const profiles = await Profile.find({ user: { $in: ids } }).select('_id');
  const profileIds = profiles.map(p => p._id);
  await Promise.all([
    Comment.deleteMany({ $or: [{ author: { $in: ids } }, { post: { $in: postIds } }] }),
    Post.deleteMany({ _id: { $in: postIds } }),
    Follow.deleteMany({ $or: [{ follower: { $in: ids } }, { followed: { $in: ids } }] }),
    TopFriend.deleteMany({ $or: [{ owner: { $in: ids } }, { friend: { $in: ids } }] }),
    ProfileModule.deleteMany({ profile: { $in: profileIds } }),
    ProfileLayout.deleteMany({ profile: { $in: profileIds } }),
    Profile.deleteMany({ _id: { $in: profileIds } }),
    FactionMembership.deleteMany({ user: { $in: ids } }),
    Announcement.deleteMany({ createdBy: { $in: ids } }),
    User.updateMany({}, { $pull: { followers: { $in: ids }, following: { $in: ids } } }),
  ]);
  await User.deleteMany({ _id: { $in: ids }, isStagingDemo: true, stagingDemoDataset: datasetId });
  return { deletedUsers: ids.length, deletedPosts: postIds.length };
}

async function linkReviewFollows(creators) {
  const reviewer = await User.findOne({ username: 'qa_review52_primary' }).select('_id username following followers');
  if (!reviewer) return { linkedReviewer: false };
  const followTargets = creators.slice(0, 8).map(c => c.user._id);
  for (const targetId of followTargets) {
    const exists = await Follow.exists({ follower: reviewer._id, followed: targetId });
    if (!exists) {
      await Follow.create({ follower: reviewer._id, followed: targetId });
      await User.updateOne({ _id: reviewer._id }, { $addToSet: { following: targetId } });
      await User.updateOne({ _id: targetId }, { $addToSet: { followers: reviewer._id } });
    }
  }
  return { linkedReviewer: true, reviewer: reviewer.username, followsAdded: followTargets.length };
}

function datasetPostTag(datasetId, kind, key) {
  return `demo_ds_${datasetId}_${kind}_${key}`.slice(0, 50);
}

async function upsertDemoUser({ username, email, password, fields }) {
  let user = await User.findOne({ username });
  if (user) {
    Object.assign(user, fields);
    if (password) user.password = password;
    user.isStagingDemo = true;
    await user.save();
    return { user, created: false };
  }
  user = await User.create({
    username,
    email,
    password,
    ...fields,
    isStagingDemo: true,
  });
  return { user, created: true };
}

/**
 * Idempotent staging demonstration dataset. Does not remove QA (`isQaAccount`) users.
 * Default mode is **additive** (upsert). Pass `replace: true` to wipe dataset-scoped demo rows first.
 */
async function seedStagingDemoDataset(options = {}) {
  const datasetId = options.datasetId || DATASET_ID;
  const preserveReviewUser = options.preserveReviewUsername || 'qa_review52_primary';
  const replace = options.replace === true || options.mode === 'replace';
  if (replace) await removeStagingDemoDataset(datasetId);

  const password = options.password || `demo-seed-${datasetId}`;
  const creators = [];
  const factionDocs = new Map();

  for (const factionName of FACTIONS) {
    factionDocs.set(factionName, await findOrCreateFaction(factionName));
  }

  for (let i = 0; i < FACTIONS.length; i += 1) {
    const factionName = FACTIONS[i];
    const persona = CREATOR_PERSONAS[i];
    const username = usernameFor(persona, factionName);
    const email = demoEmail(username);
    const bio = `${persona.displayName} — ${persona.vibe} for ${factionName}.${DEMO_BIO_FOOTER}`;
    const { user } = await upsertDemoUser({
      username,
      email,
      password,
      fields: {
        displayName: persona.displayName,
        bio,
        faction: factionName,
        avatar: avatarFor(username),
        isAgeVerified: true,
        isCreator: true,
        creatorStatus: 'approved',
        stagingDemoDataset: datasetId,
      },
    });
    let profile = await Profile.findOne({ user: user._id });
    if (!profile) {
      profile = await Profile.create({
        user: user._id,
        displayName: persona.displayName,
        bio,
        avatar: user.avatar,
        banner: bannerFor(`${username}-banner`),
        locationLabel: `${factionName} relay`,
        website: '',
        privacy: 'public',
        source: 'native',
      });
      await ProfileLayout.create({ profile: profile._id, factionStarterTheme: 'partial', theme: { primaryColor: '#39ff14' } });
      await ProfileModule.insertMany(commonModules(profile._id));
    }
    const membershipExists = await FactionMembership.exists({
      user: user._id,
      faction: factionDocs.get(factionName)._id,
      status: 'active',
    });
    if (!membershipExists) {
      await FactionMembership.create({
        user: user._id,
        faction: factionDocs.get(factionName)._id,
        status: 'active',
        source: 'native',
      });
    }
    creators.push({ user, profile, factionName, persona });
  }

  const posts = [];
  for (let i = 0; i < VIDEO_TEMPLATES.length; i += 1) {
    const template = VIDEO_TEMPLATES[i];
    const creator = creators[i % creators.length];
    const tag = datasetPostTag(datasetId, 'video', String(i));
    let post = await Post.findOne({ tags: tag });
    if (!post) {
      post = await Post.findOne({ author: creator.user._id, type: 'video', mediaUrl: template.mediaUrl });
    }
    if (!post) {
      post = await Post.create({
        author: creator.user._id,
        type: 'video',
        status: 'published',
        visibility: 'public',
        title: template.title,
        description: template.content,
        content: template.content,
        mediaUrl: template.mediaUrl,
        thumbnailUrl: template.thumbnailUrl,
        tags: [...(template.tags || []), 'demo', 'staging', tag, `demo_dataset_${datasetId}`],
        faction: creator.factionName,
        isNSFW: false,
        views: 0,
        likedBy: [],
        stats: { views: 0, likes: 0, comments: 0, shares: 0 },
      });
    } else {
      await Post.updateOne(
        { _id: post._id },
        { $addToSet: { tags: { $each: [tag, `demo_dataset_${datasetId}`] } } },
      );
    }
    posts.push(post);
  }

  for (const image of IMAGE_POSTS) {
    const creator = creators.find(c => c.factionName === image.faction) || creators[0];
    const tag = datasetPostTag(datasetId, 'image', image.seed);
    const imageUrl = mediaImage(image.seed);
    let post = await Post.findOne({ tags: tag });
    if (!post) {
      post = await Post.findOne({ author: creator.user._id, type: 'image', mediaUrl: imageUrl });
    }
    if (!post) {
      post = await Post.create({
        author: creator.user._id,
        type: 'image',
        status: 'published',
        visibility: 'public',
        title: image.title,
        description: `${image.title} — staging demonstration still.`,
        mediaUrl: imageUrl,
        thumbnailUrl: imageUrl,
        tags: ['demo', 'staging', tag, `demo_dataset_${datasetId}`],
        faction: creator.factionName,
        isNSFW: false,
        views: 0,
        likedBy: [],
        stats: { views: 0, likes: 0, comments: 0, shares: 0 },
      });
    } else {
      await Post.updateOne(
        { _id: post._id },
        { $addToSet: { tags: { $each: [tag, `demo_dataset_${datasetId}`] } } },
      );
    }
    posts.push(post);
  }

  // Real interaction records (modest counts; views remain zero). Skip when already present (additive re-run).
  for (const post of posts) {
    const existingComments = await Comment.countDocuments({ post: post._id });
    const current = await Post.findById(post._id).select('likedBy stats').lean();
    if ((current?.stats?.likes || 0) < 1) {
      const likers = creators.filter(c => c.user._id.toString() !== post.author.toString()).slice(0, 4 + (post._id.toString().charCodeAt(0) % 3));
      const likedBy = likers.map(c => c.user._id);
      await Post.updateOne(
        { _id: post._id },
        { $set: { likedBy, 'stats.likes': likedBy.length } },
      );
    }
    if (existingComments < 1) {
      const likers = creators.filter(c => c.user._id.toString() !== post.author.toString()).slice(0, 2);
      for (let c = 0; c < likers.length; c += 1) {
        await Comment.create({
          post: post._id,
          author: likers[c].user._id,
          text: COMMENT_SNIPPETS[(c + post._id.toString().charCodeAt(2)) % COMMENT_SNIPPETS.length],
        });
      }
      await Post.updateOne({ _id: post._id }, { $set: { 'stats.comments': likers.length, commentsCount: likers.length } });
    }
  }

  for (let i = 0; i < creators.length; i += 1) {
    const owner = creators[i];
    const friends = [creators[(i + 3) % creators.length], creators[(i + 7) % creators.length], creators[(i + 11) % creators.length]];
    for (let position = 0; position < friends.length; position += 1) {
      const f = friends[position];
      const exists = await TopFriend.exists({ owner: owner.user._id, friend: f.user._id });
      if (!exists) {
        await TopFriend.create({ owner: owner.user._id, friend: f.user._id, position });
      }
    }
    for (let f = 1; f <= 3; f += 1) {
      const target = creators[(i + f) % creators.length];
      if (target.user._id.equals(owner.user._id)) continue;
      const exists = await Follow.exists({ follower: owner.user._id, followed: target.user._id });
      if (!exists) {
        await Follow.create({ follower: owner.user._id, followed: target.user._id });
        await User.updateOne({ _id: owner.user._id }, { $addToSet: { following: target.user._id } });
        await User.updateOne({ _id: target.user._id }, { $addToSet: { followers: owner.user._id } });
      }
    }
  }

  const herald = creators[0].user;
  const globalTitle = 'Staging demonstration data refreshed';
  if (!(await Announcement.exists({ title: globalTitle, targetType: 'all' }))) {
    await Announcement.create({
      title: globalTitle,
      message: 'Fictional creators and posts below are for CyberDope product review on staging only — not production activity.',
      targetType: 'all',
      createdBy: herald._id,
      isActive: true,
    });
  }
  const factionTitle = `${creators[2].factionName} — weekly signal brief`;
  if (!(await Announcement.exists({ title: factionTitle, targetType: 'faction' }))) {
    await Announcement.create({
      title: factionTitle,
      message: 'Faction channels are active in this demonstration environment. Content is fictional.',
      targetType: 'faction',
      targetFaction: creators[2].factionName,
      createdBy: creators[2].user._id,
      isActive: true,
    });
  }

  const reviewLink = await linkReviewFollows(creators);
  if (preserveReviewUser && !reviewLink.linkedReviewer) {
    reviewLink.note = `Reviewer ${preserveReviewUser} not found; QA accounts were not modified.`;
  }

  return {
    datasetId,
    mode: replace ? 'replace' : 'additive',
    demonstrationOnly: true,
    fictionalPersonas: true,
    creators: creators.map(c => ({
      username: c.user.username,
      displayName: c.persona.displayName,
      faction: c.factionName,
      id: c.user._id.toString(),
    })),
    posts: { videos: VIDEO_TEMPLATES.length, images: IMAGE_POSTS.length, total: posts.length },
    reviewLink,
    mediaSources: ['commondatastorage.googleapis.com/gtv-videos-bucket (sample videos)', 'picsum.photos', 'images.unsplash.com', 'api.dicebear.com'],
    passwordNote: 'Demo creator passwords are disposable and not used for operator review login.',
  };
}

module.exports = {
  DATASET_ID,
  seedStagingDemoDataset,
  removeStagingDemoDataset,
};