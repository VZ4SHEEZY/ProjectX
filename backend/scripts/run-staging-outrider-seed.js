#!/usr/bin/env node
'use strict';
/**
 * Re-seed Outrider founding leaders on cyberdope_staging (personas refresh on re-run).
 * Loads MONGODB_URI from Render staging API service — never logs connection strings.
 */
const fs = require('fs');
const path = require('path');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const DEFAULT_GRANTOR = '6b1e6bb10c35377f02667ed8'; // qa_review52_primary on staging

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
  process.env.MONGODB_URI = await stagingMongoUri();
  process.env.OUTRIDER_ENV = 'staging';
  process.env.OUTRIDER_SEED_GRANTED_BY_USER_ID = process.env.OUTRIDER_SEED_GRANTED_BY_USER_ID || DEFAULT_GRANTOR;
  const { seed } = require('./outrider-seed');
  const result = await seed();
  console.log(JSON.stringify({ ok: true, ...result }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });