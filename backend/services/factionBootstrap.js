'use strict';

const Faction = require('../models/Faction');

const factionKey = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

async function findOrCreateFaction(name) {
  const key = factionKey(name);
  const existingByName = await Faction.findOne({ name });
  if (existingByName) return existingByName;

  const existingByKey = await Faction.findOne({ key });
  if (existingByKey) return existingByKey;

  try {
    return await Faction.create({ key, name, status: 'active', founding: true });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    const concurrentlyCreated = await Faction.findOne({ $or: [{ name }, { key }] });
    if (concurrentlyCreated) return concurrentlyCreated;
    throw error;
  }
}

module.exports = { findOrCreateFaction, factionKey };