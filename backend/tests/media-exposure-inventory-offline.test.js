'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { inventory } = require('../scripts/media-exposure-inventory');

test('production backup-shaped metadata inventory is offline-only', () => {
  const snapshot = {
    posts: [
      { _id: 'a'.repeat(24), author: 'b'.repeat(24), isNSFW: true, mediaUrl: 'https://res.cloudinary.com/demo/image/upload/v1/x.jpg', visibility: 'public' },
      { _id: 'c'.repeat(24), author: 'b'.repeat(24), mediaUrl: '/uploads/legacy.mp4', visibility: 'public' },
    ],
    users: [{ _id: 'b'.repeat(24), profilePrivacy: 'public', isPrivate: false }],
  };
  const report = inventory(snapshot, 'test-salt-fixed-for-ci');
  assert.equal(report.liveAccessPerformed, false);
  assert.equal(report.inspectedMetadata, 2);
  assert.ok(report.riskCount >= 1);
  assert.ok(report.risks.every(r => typeof r.reference === 'string' && r.reference.length === 64));
  assert.equal(JSON.stringify(report).includes('cloudinary.com'), false);
});