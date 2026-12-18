#!/usr/bin/env node
'use strict';
/**
 * Compare feed query cost: full Mongoose docs vs .select().populate().lean().
 * Disposable in-memory DB only; safe to run locally or in CI diagnostics.
 */
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');

const POST_COUNT = 300;
const SAMPLES = 25;

async function seed() {
  const author = await User.create({
    username: 'benchauthor',
    email: 'bench@example.test',
    password: 'password',
    faction: 'Neon Wraith',
  });
  const docs = [];
  for (let i = 0; i < POST_COUNT; i += 1) {
    docs.push({
      author: author._id,
      type: 'text',
      status: 'published',
      visibility: 'public',
      description: `bench ${i}`,
      tags: ['bench'],
      stats: { likes: i % 7, comments: i % 3 },
      createdAt: new Date(Date.now() - i * 1000),
    });
  }
  await Post.insertMany(docs);
  return author;
}

function median(nums) {
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function timeFeed(label, queryFn) {
  const timings = [];
  for (let i = 0; i < SAMPLES; i += 1) {
    const start = process.hrtime.bigint();
    await queryFn();
    timings.push(Number(process.hrtime.bigint() - start) / 1e6);
  }
  return { label, medianMs: median(timings), samples: SAMPLES };
}

async function main() {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri('feed-bench'));
  await seed();

  const authorFields =
    'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus isActive';
  const baseQuery = { status: 'published', visibility: 'public', isNSFW: false };

  const baseline = await timeFeed('mongoose_documents', () =>
    Post.find(baseQuery)
      .populate('author', authorFields)
      .sort({ createdAt: -1, _id: -1 })
      .limit(20)
  );

  const optimized = await timeFeed('select_populate_lean', () =>
    Post.find(baseQuery)
      .select(
        'type title content description mediaUrl thumbnailUrl createdAt visibility isNSFW monetizationType price tags stats author faction'
      )
      .populate('author', authorFields)
      .sort({ createdAt: -1, _id: -1 })
      .limit(20)
      .lean()
  );

  await mongoose.disconnect();
  await mongo.stop();

  const deltaPct = ((baseline.medianMs - optimized.medianMs) / baseline.medianMs) * 100;
  console.log(
    JSON.stringify(
      {
        ok: true,
        postCount: POST_COUNT,
        baseline,
        optimized,
        medianImprovementPercent: Number(deltaPct.toFixed(1)),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});