'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { getZodiacSign, ZODIAC_FACTIONS, resolveSignupFaction } = require('../lib/zodiacFactionAssignment');

test('each zodiac sign maps to the blueprint founding faction', () => {
  const samples = {
    Aries: '2000-04-01',
    Taurus: '2000-05-01',
    Gemini: '2000-06-01',
    Cancer: '2000-07-01',
    Leo: '2000-08-01',
    Virgo: '2000-09-01',
    Libra: '2000-10-01',
    Scorpio: '1990-11-15',
    Sagittarius: '2000-12-01',
    Capricorn: '2000-01-05',
    Aquarius: '2000-01-25',
    Pisces: '2000-03-01',
  };
  for (const [sign, dob] of Object.entries(samples)) {
    assert.equal(getZodiacSign(dob), sign, dob);
    const resolved = resolveSignupFaction({ dateOfBirth: dob, independent: false });
    assert.equal(resolved.zodiacSign, sign);
    assert.equal(resolved.faction, ZODIAC_FACTIONS[sign].name);
    assert.equal(resolved.membershipSource, 'zodiac_signup');
    assert.equal(resolved.factionAssignmentLocked, true);
  }
});

test('independent signup stays unaffiliated without birth date', () => {
  const resolved = resolveSignupFaction({ independent: true });
  assert.equal(resolved.faction, 'Unaffiliated');
  assert.equal(resolved.membershipSource, null);
  assert.equal(resolved.factionAssignmentLocked, false);
});