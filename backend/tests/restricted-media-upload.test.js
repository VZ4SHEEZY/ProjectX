const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const cloudinary = require('cloudinary').v2;
process.env.CLOUDINARY_CLOUD_NAME = 'test'; process.env.CLOUDINARY_API_KEY = 'test'; process.env.CLOUDINARY_API_SECRET = 'test';
process.env.JWT_SECRET = 'restricted-media-disposable-test-secret';
const User = require('../models/User');
const Post = require('../models/Post');
const Outbox = require('../models/ProgressionOutbox');
const gridfs = require('../utils/gridfs');
const originalUpload = cloudinary.uploader.upload_stream;
const app = express(); app.use(express.json());
app.use('/api/upload', require('../routes/upload'));
app.use('/api/upload', require('../routes/upload-gridfs'));
let mongo, uploads;
const auth = user => ({ Authorization: `Bearer ${jwt.sign({ userId: String(user._id) }, process.env.JWT_SECRET)}` });
const makeUser = (extra = {}) => User.create({ username: 'upload_user', email: 'upload@example.invalid', password: 'disposable-password', faction: 'Unaffiliated', ...extra });
const routes = [
  ['video', 'video', 'video/mp4'], ['image', 'image', 'image/png'], ['audio', 'audio', 'audio/mpeg'],
  ['avatar', 'avatar', 'image/png'], ['banner', 'banner', 'image/png'],
  ['video-gridfs', 'video', 'video/mp4'], ['image-gridfs', 'image', 'image/png']
];
const upload = (route, headers, fields = {}) => {
  let req = request(app).post('/api/upload/' + route[0]).set(headers);
  for (const [key, value] of Object.entries(fields)) req = req.field(key, value);
  return req.attach(route[1], Buffer.from('disposable-media'), { filename: 'media', contentType: route[2] });
};
const noSideEffects = async () => {
  assert.equal(uploads, 0);
  assert.equal(await Post.countDocuments(), 0);
  assert.equal(await Outbox.countDocuments(), 0);
  assert.equal(await mongoose.connection.db.collection('files.files').countDocuments(), 0);
  assert.equal(await mongoose.connection.db.collection('files.chunks').countDocuments(), 0);
};
const noReference = response => {
  assert.equal(response.body.data, undefined);
  assert.doesNotMatch(JSON.stringify(response.body), /secure_url|publicId|fileId|thumbnailUrl|mediaUrl|https:\/\//);
};
test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 }, binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri()); gridfs.initGridFS(mongoose.connection);
});
test.after(async () => { cloudinary.uploader.upload_stream = originalUpload; await mongoose.disconnect(); await mongo.stop(); });
test.beforeEach(async () => {
  await mongoose.connection.dropDatabase(); uploads = 0;
  cloudinary.uploader.upload_stream = (options, callback) => ({ end: () => {
    uploads += 1;
    callback(null, { secure_url: 'https://media.example.invalid/upload/test.mp4', public_id: 'cyberdope/test', duration: 1, width: 1, height: 1 });
  } });
});

test('original restricted video exploit fails before storage, post or outbox writes', async () => {
  const user = await makeUser(); const res = await upload(routes[0], auth(user), { isNSFW: 'true' });
  assert.equal(res.status, 403); assert.equal(res.body.code, 'AGE_VERIFICATION_REQUIRED');
  noReference(res); await noSideEffects();
});
test('all Cloudinary and GridFS ingress paths fail closed for declared restricted media', async () => {
  const user = await makeUser();
  for (const route of routes) { const res = await upload(route, auth(user), { isNSFW: ' TRUE ' }); assert.equal(res.status, 403, route[0]); noReference(res); }
  await noSideEffects();
});
test('legacy verified creator and administrator flags cannot replace provider verification', async () => {
  const user = await makeUser({ isAgeVerified: true, isCreatorVerified: true, isCreator: true, isAdmin: true });
  for (const route of routes) { const res = await upload(route, auth(user), { isNSFW: 'true' }); assert.equal(res.status, 403); assert.equal(res.body.requiresAgeVerification, true); noReference(res); }
  await noSideEffects();
});
test('anonymous, invalid-token and suspended accounts cannot upload or receive references', async () => {
  const user = await makeUser({ isActive: false });
  for (const headers of [{}, { Authorization: 'Bearer invalid' }, auth(user)]) {
    for (const route of routes) { const res = await upload(route, headers); assert.equal(res.status, 401, route[0]); noReference(res); }
  }
  await noSideEffects();
});
test('ambiguous flags and gated delivery metadata cannot become public storage uploads', async () => {
  const user = await makeUser();
  for (const fields of [{ isNSFW: ['false', 'true'] }, { isNSFW: '1' }, { isNSFW: '{}' }, { isSensitive: 'unknown' }]) {
    const res = await upload(routes[0], auth(user), fields); assert.equal(res.status, 400); noReference(res);
  }
  for (const fields of [{ visibility: 'private' }, { visibility: 'faction' }, { monetizationType: 'ppv' }, { monetizationType: 'subscribers' }, { accessRuleId: 'restricted' }]) {
    for (const route of routes) { const res = await upload(route, auth(user), fields); assert.equal(res.status, 403); noReference(res); }
  }
  await noSideEffects();
});
test('even a verified decision cannot grant public restricted delivery permissions', () => {
  // Test-only policy substitution; no provider or verification bypass is installed.
  const policy = require('../services/accessPolicy'), original = policy.hasVerifiedAge;
  const path = require.resolve('../middleware/publicMediaUpload');
  try {
    policy.hasVerifiedAge = () => true; delete require.cache[path];
    let status, body;
    require(path)({ body: { isNSFW: 'true' }, user: { isAgeVerified: true, isCreator: true } }, {
      status(code) { status = code; return this; }, json(value) { body = value; }
    }, () => assert.fail('public restricted delivery must not be authorized'));
    assert.equal(status, 403); assert.equal(body.code, 'RESTRICTED_MEDIA_DELIVERY_UNAVAILABLE');
  } finally { policy.hasVerifiedAge = original; delete require.cache[path]; }
});
test('legitimate SFW Cloudinary uploads retain their existing URL and post contracts', async () => {
  const user = await makeUser();
  for (const route of routes.slice(0, 5)) {
    const res = await upload(route, auth(user), { isNSFW: 'false', isSensitive: 'false', visibility: 'public', monetizationType: 'free' });
    assert.equal(res.status, route[0] === 'video' ? 201 : 200, JSON.stringify(res.body)); assert.ok(res.body.data.url);
    if (route[0] === 'video') { assert.equal(res.body.data.post.isNSFW, false); assert.equal(res.body.data.post.author._id, String(user._id)); }
  }
  assert.equal(uploads, 5); assert.equal(await Post.countDocuments(), 1); assert.equal(await Outbox.countDocuments(), 1);
});
test('legitimate SFW GridFS uploads persist and anonymous public delivery still works', async () => {
  const user = await makeUser();
  for (const route of routes.slice(5)) {
    const res = await upload(route, auth(user), { isNSFW: 'false' }); assert.equal(res.status, 201, JSON.stringify(res.body));
    const read = await request(app).get(res.body.data.url); assert.equal(read.status, 200); assert.equal(read.body.toString(), 'disposable-media');
    assert.equal(read.headers['cache-control'], 'private, no-store');
    if (route[0] === 'video-gridfs') assert.equal((await request(app).get(res.body.data.thumbnailUrl)).status, 200);
  }
  assert.equal(await Post.countDocuments(), 2); assert.equal(await Outbox.countDocuments(), 2);
});
test('stored restricted media and thumbnails deny anonymous, unverified and legacy-verified owner access', async () => {
  const owner = await makeUser({ isAgeVerified: true, isCreator: true });
  for (const type of ['video', 'image']) {
    const id = new mongoose.Types.ObjectId(); const path = `/api/upload/${type}/${id}`;
    await Post.create({ author: owner._id, type, mediaUrl: path, isNSFW: true });
    for (const headers of [{}, auth(owner)]) {
      for (const target of type === 'video' ? [path, `/api/upload/thumbnail/${id}`] : [path]) {
        const res = await request(app).get(target).set(headers); assert.equal(res.status, 403); noReference(res);
        assert.equal(res.headers['cache-control'], 'private, no-store');
      }
    }
  }
});
test('private, removed and deactivated-author media cannot be delivered to unauthorized viewers', async () => {
  const owner = await makeUser();
  const uploaded = await upload(routes[5], auth(owner)); assert.equal(uploaded.status, 201, JSON.stringify(uploaded.body));
  await User.updateOne({ _id: owner._id }, { profilePrivacy: 'private' });
  const viewer = await User.create({ username: 'viewer', email: 'viewer@example.invalid', password: 'disposable-password', faction: 'Unaffiliated' });
  const id = uploaded.body.data.fileId, path = uploaded.body.data.url;
  const post = await Post.findById(uploaded.body.data.postId);
  for (const target of [path, `/api/upload/thumbnail/${id}`]) {
    assert.equal((await request(app).get(target).set(auth(viewer))).status, 403);
    assert.equal((await request(app).get(target).set(auth(owner))).status, 200);
  }
  await Post.updateOne({ _id: post._id }, { moderationState: 'removed' });
  assert.equal((await request(app).get(`/api/upload/thumbnail/${id}`).set(auth(owner))).status, 403);
  assert.equal((await request(app).get(path).set(auth(owner))).status, 403);
  await Post.updateOne({ _id: post._id }, { moderationState: 'clear' }); await User.updateOne({ _id: owner._id }, { profilePrivacy: 'public', isActive: false });
  assert.equal((await request(app).get(path)).status, 403);
  assert.equal((await request(app).get(`/api/upload/thumbnail/${id}`)).status, 403);
});

test('GridFS deletion checks ownership and completes with the installed driver', async () => {
  const owner = await makeUser();
  const viewer = await User.create({ username: 'viewer', email: 'viewer@example.invalid', password: 'disposable-password', faction: 'Unaffiliated' });
  const uploaded = await upload(routes[5], auth(owner)); assert.equal(uploaded.status, 201);
  const path = uploaded.body.data.url;
  assert.equal((await request(app).delete(path).set(auth(viewer))).status, 403);
  assert.equal((await request(app).get(path)).status, 200);
  assert.equal((await request(app).delete(path).set(auth(owner))).status, 200);
  assert.equal((await request(app).get(path)).status, 404);
  assert.equal(await Post.countDocuments(), 0);
  assert.equal(await mongoose.connection.db.collection('files.files').countDocuments(), 0);
  assert.equal(await mongoose.connection.db.collection('files.chunks').countDocuments(), 0);
});
