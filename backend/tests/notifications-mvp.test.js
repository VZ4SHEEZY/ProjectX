'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'notifications-mvp-test';
process.env.PAYMENT_EXECUTION_ENABLED = 'false';

const User = require('../models/User');
const Notification = require('../models/Notification');
const Message = require('../models/Message');

const app = express();
app.use(express.json());
app.set('io', { to: () => ({ emit: () => {} }) });
for (const route of ['users', 'messages', 'notifications']) {
  app.use(`/api/${route}`, require(`../routes/${route}`));
}

let mongo;
const auth = user => ({ Authorization: `Bearer ${jwt.sign({ userId: user._id }, process.env.JWT_SECRET)}` });
const makeUser = (name, extra = {}) => User.create({
  username: name,
  email: `${name}@example.test`,
  password: 'password',
  faction: 'Unaffiliated',
  ...extra,
});

test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 }, binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
});

test('follow creates a persisted notification for the recipient', async () => {
  const fan = await makeUser('fan');
  const creator = await makeUser('creator', { isCreator: true });
  const res = await request(app).post(`/api/users/${creator._id}/follow`).set(auth(fan));
  assert.equal(res.status, 200);
  const rows = await Notification.find({ recipient: creator._id, type: 'follow' });
  assert.equal(rows.length, 1);
  assert.equal(String(rows[0].actor), String(fan._id));
  assert.equal(rows[0].read, false);
});

test('direct message creates a message notification and supports mark read', async () => {
  const a = await makeUser('alice');
  const b = await makeUser('bob');
  const sent = await request(app).post('/api/messages').set(auth(a)).send({
    recipientId: String(b._id),
    content: 'Phase 1 notification MVP ping',
  });
  assert.equal(sent.status, 200);
  const note = await Notification.findOne({ recipient: b._id, type: 'message' });
  assert.ok(note);
  assert.match(note.message, /Phase 1/);
  const list = await request(app).get('/api/notifications').set(auth(b));
  assert.equal(list.status, 200);
  assert.equal(list.body.unreadCount, 1);
  const read = await request(app).patch(`/api/notifications/${note._id}/read`).set(auth(b));
  assert.equal(read.status, 200);
  const count = await request(app).get('/api/notifications/count/unread').set(auth(b));
  assert.equal(count.body.unreadCount, 0);
  const unreadMessages = await Message.countDocuments({ recipient: b._id, read: false });
  assert.equal(unreadMessages, 1);
});

test('follow notification is suppressed when recipient disabled follow alerts', async () => {
  const fan = await makeUser('fan2');
  const creator = await makeUser('creator2', {
    isCreator: true,
    notificationSettings: { follows: false, likes: true, comments: true, messages: true, tips: true },
  });
  const res = await request(app).post(`/api/users/${creator._id}/follow`).set(auth(fan));
  assert.equal(res.status, 200);
  assert.equal(await Notification.countDocuments({ recipient: creator._id, type: 'follow' }), 0);
});

test('message notification is suppressed when recipient disabled message alerts', async () => {
  const a = await makeUser('alice2');
  const b = await makeUser('bob2', { notificationSettings: { messages: false, follows: true, likes: true, comments: true, tips: true } });
  const sent = await request(app).post('/api/messages').set(auth(a)).send({
    recipientId: String(b._id),
    content: 'should not notify',
  });
  assert.equal(sent.status, 200);
  assert.equal(await Notification.countDocuments({ recipient: b._id, type: 'message' }), 0);
});