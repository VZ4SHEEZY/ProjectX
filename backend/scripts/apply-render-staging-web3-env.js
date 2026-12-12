#!/usr/bin/env node
'use strict';
/**
 * Push TipRouter + payment env to Render staging API only. Never logs secret values.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const RENDER_KEY = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
const REPO_SECRETS = path.join(__dirname, '../../.secrets/base-sepolia.env');
const DEFAULT_DEPLOY = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/base-sepolia-deploy.env');
const DEPLOY_ENV = process.env.STAGING_DEPLOY_ENV || (fs.existsSync(REPO_SECRETS) ? REPO_SECRETS : DEFAULT_DEPLOY);
const DEPLOY_JSON = process.env.STAGING_TIPROUTER_JSON
  || path.join(process.env.HOME, '.local/state/cybot/staging-credentials/tiprouter-deployment.json');

function parseEnv(file) {
  return Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map(line => {
    const i = line.indexOf('=');
    return [line.slice(0, i), line.slice(i + 1)];
  }));
}

async function listEnv() {
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars?limit=100`, {
    headers: { Authorization: `Bearer ${RENDER_KEY}` },
  });
  if (!res.ok) throw new Error(`list env failed ${res.status}`);
  return res.json();
}

async function putEnv(key, value) {
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${RENDER_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) throw new Error(`put ${key} failed ${res.status}`);
}

async function main() {
  const enable = process.env.PAYMENT_EXECUTION_ENABLED === 'true';
  const local = parseEnv(DEPLOY_ENV);
  const deployed = JSON.parse(fs.readFileSync(DEPLOY_JSON, 'utf8'));

  const vars = {
    BASE_SEPOLIA_RPC_URL: local.BASE_SEPOLIA_RPC_URL,
    USDC_SEPOLIA_ADDRESS: local.USDC_SEPOLIA_ADDRESS || '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
    TIP_ROUTER_CONTRACT_ADDRESS: deployed.contractAddress,
    TIP_ROUTER_CODE_HASH: deployed.runtimeCodeHash,
    TIP_ROUTER_TREASURY_ADDRESS: local.TIP_ROUTER_TREASURY_ADDRESS,
    TIP_WEBHOOK_SECRET: local.TIP_WEBHOOK_SECRET || crypto.randomBytes(32).toString('hex'),
    PAYMENT_EMERGENCY_FREEZE: 'false',
    PAYMENT_EXECUTION_ENABLED: enable ? 'true' : 'false',
    PAYMENT_MAX_DAILY_INTENTS_PER_USER: process.env.PAYMENT_MAX_DAILY_INTENTS_PER_USER || '40',
    PAYMENT_MAX_DAILY_USDC_UNITS_PER_USER: process.env.PAYMENT_MAX_DAILY_USDC_UNITS_PER_USER || '10000000000',
  };

  for (const [key, value] of Object.entries(vars)) {
    if (!value) throw new Error(`missing value for ${key}`);
    await putEnv(key, value);
  }

  const trigger = await fetch(`https://api.render.com/v1/services/${SERVICE}/deploys`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${RENDER_KEY}`, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const dep = await trigger.json();

  const keys = Object.keys(vars);
  console.log(JSON.stringify({
    ok: true,
    service: SERVICE,
    paymentExecutionEnabled: enable,
    envKeysUpdated: keys,
    deployId: dep.id,
    contractAddress: deployed.contractAddress,
  }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });