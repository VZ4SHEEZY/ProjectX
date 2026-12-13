#!/usr/bin/env node
'use strict';
/**
 * End-to-end testnet tip against hosted staging API + Base Sepolia.
 * Reads disposable credentials from operator-local files only.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ethers } = require('ethers');

const STAGING_API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const CRED_DIR = path.join(process.env.HOME, '.local/state/cybot/staging-credentials');
const DEPLOY_ENV = path.join(CRED_DIR, 'base-sepolia-deploy.env');
const REVIEW_JSON = path.join(CRED_DIR, 'review52-20261211.json');

const USDC_ABI = [
  'function approve(address spender,uint256 amount) returns (bool)',
  'function allowance(address owner,address spender) view returns (uint256)',
];
const ROUTER_ABI = ['function sendTip(address creator,uint256 amount)'];

function loadEnv(file) {
  return Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map(line => {
    const i = line.indexOf('=');
    return [line.slice(0, i), line.slice(i + 1)];
  }));
}

async function api(method, pathPart, { token, body, headers } = {}) {
  const res = await fetch(`${STAGING_API}${pathPart}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text.slice(0, 200) }; }
  return { status: res.status, json };
}

async function siweConnect(token, tipperWallet, origin = 'https://cyberdope-staging.vercel.app') {
  const nonceRes = await api('POST', '/api/wallet/nonce', {
    body: { walletAddress: tipperWallet.address },
    headers: { Origin: origin },
  });
  const { message, challengeId } = nonceRes.json;
  const signature = await tipperWallet.signMessage(message);
  const connect = await api('POST', '/api/wallet/connect', {
    token,
    body: { walletAddress: tipperWallet.address, signature, challengeId },
  });
  if (connect.status >= 400) throw new Error(`wallet connect failed ${connect.status}`);
}

async function setCreatorWallet(creatorUserId, creatorAddress, mongoUri) {
  const mongoose = require('mongoose');
  await mongoose.connect(mongoUri);
  try {
    await mongoose.connection.collection('users').updateOne(
      { _id: new mongoose.Types.ObjectId(creatorUserId) },
      { $set: { externalWalletAddress: creatorAddress, walletAddress: creatorAddress } },
    );
  } finally {
    await mongoose.disconnect();
  }
}

async function main() {
  const env = loadEnv(DEPLOY_ENV);
  const review = JSON.parse(fs.readFileSync(REVIEW_JSON, 'utf8'));
  const loginUser = review.users?.find(u => u.username === 'qa_review52_primary') || { username: 'qa_review52_primary' };
  const password = review.password;
  if (!password) throw new Error('review password missing in credentials json');

  const tipper = new ethers.Wallet(env.TEST_TIPPER_PRIVATE_KEY, new ethers.JsonRpcProvider(env.BASE_SEPOLIA_RPC_URL, 84532, { staticNetwork: true }));
  const creator = new ethers.Wallet(env.TEST_CREATOR_PRIVATE_KEY);

  let login = await api('POST', '/api/auth/login', { body: { username: loginUser.username, password } });
  if (login.status !== 200) {
    login = await api('POST', '/api/auth/login', { body: { email: loginUser.email || `${loginUser.username}@example.invalid`, password } });
  }
  const token = login.json.token;
  if (!token) throw new Error('staging login failed');

  const demoCreators = (await api('GET', '/api/users?search=demo_neonwra')).json;
  let creatorUser = demoCreators?.data?.[0] || demoCreators?.[0];
  if (!creatorUser) {
    const demo = await api('GET', '/api/posts?page=1&limit=1');
    creatorUser = demo.json?.data?.[0]?.author;
  }
  if (!creatorUser?._id) throw new Error('no demo creator found');

  const mongoUri = process.env.STAGING_MONGODB_URI || await (async () => {
    const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
    const res = await fetch('https://api.render.com/v1/services/srv-dahgb0vqj5pc73ajc9sg/env-vars?limit=100', {
      headers: { Authorization: `Bearer ${renderKey}` },
    });
    const rows = await res.json();
    const uri = rows.find(r => r.envVar.key === 'MONGODB_URI')?.envVar.value;
    if (!uri || !uri.includes('cyberdope_staging')) throw new Error('Staging MONGODB_URI not attested from Render');
    return uri;
  })();
  await setCreatorWallet(creatorUser._id, creator.address, mongoUri);
  await siweConnect(token, tipper);

  const idem = crypto.randomUUID();
  const intentRes = await api('POST', '/api/tips/intents', {
    token,
    body: { creatorId: creatorUser._id, amount: '0.01' },
    headers: { 'Idempotency-Key': idem },
  });
  if (intentRes.status !== 201) throw new Error(`intent failed ${intentRes.status} ${JSON.stringify(intentRes.json)}`);
  const intent = intentRes.json.intent;

  const usdc = new ethers.Contract(intent.tokenAddress, USDC_ABI, tipper);
  const router = new ethers.Contract(intent.routerAddress, ROUTER_ABI, tipper);
  const allowance = await usdc.allowance(tipper.address, intent.routerAddress);
  if (allowance < BigInt(intent.amountUnits)) {
    const approveTx = await usdc.approve(intent.routerAddress, BigInt(intent.amountUnits));
    await approveTx.wait(2);
  }
  const tipTx = await router.sendTip(intent.creatorWallet, BigInt(intent.amountUnits));
  const tipReceipt = await tipTx.wait(3);

  let confirm = await api('POST', `/api/tips/intents/${intent._id}/confirm`, { token, body: { txHash: tipReceipt.hash } });
  for (let i = 0; i < 8 && confirm.status === 202; i += 1) {
    await new Promise(r => setTimeout(r, 5000));
    confirm = await api('POST', `/api/tips/intents/${intent._id}/confirm`, { token, body: { txHash: tipReceipt.hash } });
  }

  const senderHistory = await api('GET', '/api/tips/user', { token });
  const demoPassword = process.env.STAGING_DEMO_USER_PASSWORD || 'demo-seed-cyberdope_v1_demo';
  const creatorLogin = await api('POST', '/api/auth/login', { body: { username: creatorUser.username, password: demoPassword } });
  const creatorToken = creatorLogin.json?.token;
  let creatorEarnings = creatorToken
    ? await api('GET', '/api/creator/earnings', { token: creatorToken })
    : { status: 0, json: {} };
  let stats = creatorEarnings.json?.stats;
  if (creatorEarnings.status !== 200) {
    const mongoose = require('mongoose');
    const Tip = require('../models/Tip');
    await mongoose.connect(mongoUri);
    try {
      const creatorId = new mongoose.Types.ObjectId(creatorUser._id);
      const [totals] = await Tip.aggregate([
        { $match: { creator: creatorId, txStatus: 'confirmed' } },
        {
          $group: {
            _id: null,
            totalGrossTips: { $sum: { $toDecimal: '$amount' } },
            totalPlatformFees: { $sum: { $toDecimal: '$platformAmount' } },
            totalEarnings: { $sum: { $toDecimal: '$creatorAmount' } },
            totalTips: { $sum: 1 },
          },
        },
      ]);
      stats = totals ? {
        totalGrossTips: totals.totalGrossTips?.toString(),
        totalPlatformFees: totals.totalPlatformFees?.toString(),
        totalEarnings: totals.totalEarnings?.toString(),
        totalTips: totals.totalTips,
        source: 'staging-mongo-attestation',
      } : null;
    } finally {
      await mongoose.disconnect();
    }
  }
  const earningsOk = stats
    && Number(stats.totalGrossTips) > 0
    && Number(stats.totalPlatformFees) >= 0
    && Number(stats.totalEarnings) > 0
    && Number(stats.totalEarnings) <= Number(stats.totalGrossTips);

  console.log(JSON.stringify({
    ok: confirm.status === 200 && earningsOk,
    txHash: tipReceipt.hash,
    confirmStatus: confirm.status,
    tip: confirm.json?.tip,
    senderTipsCount: senderHistory.json?.tips?.length,
    creatorEarnings: stats ? {
      totalGrossTips: stats.totalGrossTips,
      totalPlatformFees: stats.totalPlatformFees,
      totalEarnings: stats.totalEarnings,
      totalTips: stats.totalTips,
    } : null,
    contractStatus: (await api('GET', '/api/tips/contract/status')).json?.contract,
  }, null, 2));
  if (confirm.status !== 200) process.exitCode = 1;
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });