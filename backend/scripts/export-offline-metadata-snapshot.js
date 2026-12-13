#!/usr/bin/env node
'use strict';
/**
 * Read-only metadata export for approved offline media inventory.
 * Default source: loopback prod-dev-mirror (cyberdope-production-20261211T1626Z restore).
 * Does not contact Atlas production or download media bytes.
 */
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');

const DEFAULT_URI = 'mongodb://127.0.0.1:27030/cyberdope';
const uri = process.env.MONGODB_URI || DEFAULT_URI;
const outArg = process.argv[2];

const POST_FIELDS = ['_id', 'author', 'isNSFW', 'visibility', 'monetizationType', 'mediaUrl', 'thumbnailUrl', 'status'];
const USER_FIELDS = ['_id', 'isPrivate', 'profilePrivacy'];

async function main() {
  if (uri.includes('mongodb.net') && !process.env.ALLOW_REMOTE_METADATA_EXPORT) {
    throw new Error('Remote Atlas export blocked; use loopback mirror or set ALLOW_REMOTE_METADATA_EXPORT with explicit approval');
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const posts = await mongoose.connection.db.collection('posts').find({})
    .project(Object.fromEntries(POST_FIELDS.map(f => [f, 1])))
  .toArray();
  const users = await mongoose.connection.db.collection('users').find({})
    .project(Object.fromEntries(USER_FIELDS.map(f => [f, 1])))
  .toArray();
  const snapshot = {
    exportedAt: new Date().toISOString(),
    sourceUri: uri.replace(/\/\/[^@]+@/, '//***@'),
    provenance: 'cyberdope-production-20261211T1626Z-verified-mirror',
    readOnly: true,
    posts: posts.map(p => ({ ...p, _id: String(p._id), author: p.author ? String(p.author) : p.author })),
    users: users.map(u => ({ ...u, _id: String(u._id) })),
  };
  const text = JSON.stringify(snapshot);
  if (outArg) {
    fs.mkdirSync(path.dirname(path.resolve(outArg)), { recursive: true });
    fs.writeFileSync(path.resolve(outArg), text, { mode: 0o600 });
    console.log(JSON.stringify({ ok: true, path: path.resolve(outArg), posts: posts.length, users: users.length }));
  } else {
    process.stdout.write(text);
  }
  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err.message || 'metadata export failed');
  process.exitCode = 1;
});