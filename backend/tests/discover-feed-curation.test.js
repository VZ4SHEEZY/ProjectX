'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
  isQaAutomationPost,
  hasDiscoverMedia,
  prioritizeDiscoverFeedPosts,
  maybeTagQaAutomation,
} = require('../services/discoverFeedCuration');

describe('discoverFeedCuration', () => {
  it('detects QA automation posts by tag and content', () => {
    assert.equal(isQaAutomationPost({ tags: ['qa_automation'] }), true);
    assert.equal(isQaAutomationPost({ content: 'Staging participation qa_part_abc123' }), true);
    assert.equal(isQaAutomationPost({ content: 'Real creator post', mediaUrl: 'https://x/y.mp4' }), false);
  });

  it('prioritizes media and demo posts ahead of text-only', () => {
    const ordered = prioritizeDiscoverFeedPosts([
      { content: 'Staging participation qa_part_x', createdAt: '2026-12-19T00:00:00Z' },
      { content: 'text only', createdAt: '2026-12-19T01:00:00Z' },
      { tags: ['demo_dataset_video'], mediaUrl: 'https://x/sample.mp4', createdAt: '2026-12-18T00:00:00Z' },
      { mediaUrl: 'https://picsum.photos/200', type: 'image', createdAt: '2026-12-19T02:00:00Z' },
    ]);
    assert.equal(ordered.length, 3);
    assert.ok(hasDiscoverMedia(ordered[0]));
    assert.equal(isQaAutomationPost(ordered[0]), false);
  });

  it('tags participation E2E content on non-production', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'staging';
    try {
      const tags = maybeTagQaAutomation('Staging participation qa_part_ab12cd', []);
      assert.ok(tags.includes('qa_automation'));
    } finally {
      process.env.NODE_ENV = prev;
    }
  });
});