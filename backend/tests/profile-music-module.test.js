'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateModuleConfig, validateProfileUpdate } = require('../services/profileValidation');

test('music module rejects synthetic restricted hosts', () => {
  const bad = validateModuleConfig('music', {
    embedUrl: 'https://synthetic.cyberdope.test/restricted/track.mp3',
  });
  assert.match(bad.error, /safe http/);
  const theme = validateProfileUpdate({
    theme: { backgroundVideo: 'https://synthetic.cyberdope.test/restricted/bg.mp4' },
  });
  assert.match(theme.error, /http/);
});

test('music module accepts safe https config', () => {
  const ok = validateModuleConfig('music', {
    title: 'Night drive',
    embedUrl: 'https://open.spotify.com/embed/track/abc123',
    caption: 'Tap to play',
  });
  assert.equal(ok.error, undefined);
  assert.ok(ok.update.embedUrl.includes('open.spotify.com'));
});