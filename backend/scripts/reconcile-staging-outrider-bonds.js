#!/usr/bin/env node
'use strict';
/**
 * Additive staging reconcile: founding leader ↔ guide bonds for civilization/relationships API.
 * Non-destructive upsert only; uses staging Mongo via Render env (same as outrider seed).
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { assertIsolated } = require('../migrations/008-outrider-phase-1');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';

async function stagingMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars?limit=100`, {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  const uri = rows.find(row => row.envVar?.key === 'MONGODB_URI')?.envVar?.value;
  if (!uri) throw new Error('MONGODB_URI not found on staging Render service');
  return uri;
}

async function main() {
  const uri = await stagingMongoUri();
  process.env.OUTRIDER_ENV = 'staging';
  assertIsolated(uri, process.env.OUTRIDER_ENV);
  await mongoose.connect(uri);
  const { upsertRelationship } = require('../outrider/persistence/repository');

  const pairs = [
    { sourceAgentId: 'guide-lumen', targetAgentId: 'faction-neon-wraith', kind: 'mentor', strength: 0.72, publicState: { label: 'Observer bond', narrative: 'Lumen tracks Neon Wraith collective objectives for staging demos.' } },
    { sourceAgentId: 'faction-neon-wraith', targetAgentId: 'guide-lumen', kind: 'ally', strength: 0.68, publicState: { label: 'Founding trust', narrative: 'Synth Veil relays civilization mirrors to CyberDope.' } },
    { sourceAgentId: 'faction-iron-veil', targetAgentId: 'faction-neon-wraith', kind: 'rival', strength: -0.35, publicState: { label: 'Season rivalry (non-combat)', narrative: 'Diplomatic tension without combat activation on staging.' } },
  ];

  for (const row of pairs) await upsertRelationship(row);
  console.log(JSON.stringify({ ok: true, bondsUpserted: pairs.length, database: mongoose.connection.name }, null, 2));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});