'use strict';

const User = require('../models/User');
const Faction = require('../models/Faction');
const FactionMembership = require('../models/FactionMembership');
const { findIdentity } = require('./factionCatalog');
const { isZodiacLockedMembershipSource } = require('../lib/zodiacFactionAssignment');

const ALLOWED_FACTION_NAMES = new Set([
  'Neon Wraith', 'Iron Veil', 'Crimson Static', 'Void Circuit', 'Gold Syndicate', 'Azure Phantom',
  'Toxic Bloom', 'Scarlet Dominion', 'Chrome Legion', 'Phantom Signal', 'Obsidian Pact', 'Ember Protocol',
  'Violet Surge', 'Steel Covenant', 'Binary Ghost', 'Copper Throne', 'Nova Rift', 'Silver Wraith',
  'Inferno Grid', 'Quantum Veil',
]);

async function joinFaction(userId, factionKey) {
  const faction = await Faction.findOne({ key: factionKey, status: 'active' });
  if (!faction) throw Object.assign(new Error('FACTION_NOT_FOUND'), { status: 404 });
  if (!ALLOWED_FACTION_NAMES.has(faction.name)) throw Object.assign(new Error('FACTION_NOT_JOINABLE'), { status: 400 });

  const user = await User.findById(userId);
  if (!user || user.isActive === false) throw Object.assign(new Error('USER_NOT_FOUND'), { status: 404 });

  const existing = await FactionMembership.findOne({ user: userId, status: 'active' });
  if (existing) {
    if (String(existing.faction) === String(faction._id)) {
      return { outcome: 'already_member', factionKey: faction.key, factionName: faction.name };
    }
    if (isZodiacLockedMembershipSource(existing.source)) {
      throw Object.assign(new Error('FACTION_ASSIGNMENT_LOCKED'), { status: 403 });
    }
    throw Object.assign(new Error('FACTION_SWITCH_REQUIRES_LEAVE'), { status: 409 });
  }

  const identity = findIdentity(faction);
  await FactionMembership.create({
    user: userId,
    faction: faction._id,
    status: 'active',
    source: 'native',
    joinedAt: new Date(),
  });
  await User.updateOne({ _id: userId }, {
    $set: {
      faction: faction.name,
      factionColor: faction.color && faction.color !== '#39FF14' ? faction.color : identity.color,
    },
  });
  return { outcome: 'joined', factionKey: faction.key, factionName: faction.name };
}

async function leaveFaction(userId) {
  const membership = await FactionMembership.findOne({ user: userId, status: 'active' });
  if (!membership) return { outcome: 'not_a_member' };
  if (isZodiacLockedMembershipSource(membership.source)) {
    throw Object.assign(new Error('FACTION_ASSIGNMENT_LOCKED'), { status: 403 });
  }

  await FactionMembership.updateOne(
    { _id: membership._id },
    { $set: { status: 'former', endedAt: new Date() } },
  );
  await User.updateOne({ _id: userId }, { $set: { faction: 'Unaffiliated', factionColor: '#39FF14' } });
  return { outcome: 'left' };
}

module.exports = { joinFaction, leaveFaction, ALLOWED_FACTION_NAMES };