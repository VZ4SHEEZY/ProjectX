'use strict';
const fs = require('fs');
const path = require('path');
const env = Object.fromEntries(fs.readFileSync(path.join(process.env.HOME, '.local/state/cybot/staging-credentials/base-sepolia-deploy.env'), 'utf8')
  .split(/\r?\n/).filter(Boolean).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)]; }));
const { ethers } = require('ethers');
const deployer = new ethers.Wallet(env.TIP_ROUTER_PRIVATE_KEY).address;
const tipper = new ethers.Wallet(env.TEST_TIPPER_PRIVATE_KEY).address;

async function circle(addr) {
  const query = `mutation RequestToken($input: RequestTokenInput!) { requestToken(input: $input) { amount txHash } }`;
  const res = await fetch('https://faucet.circle.com/api/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { input: { address: addr, blockchain: 'BASE', token: 'USDC' } } }),
  });
  return { addr, status: res.status, body: (await res.text()).slice(0, 400) };
}

async function bware(addr) {
  const res = await fetch('https://bwarelabs.com/faucets/base-sepolia', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address: addr }),
  });
  return { addr, status: res.status, body: (await res.text()).slice(0, 200) };
}

(async () => {
  const results = [];
  for (const fn of [circle, bware]) {
    for (const addr of [deployer, tipper]) {
      results.push({ fn: fn.name, ...(await fn(addr)) });
      await new Promise(r => setTimeout(r, 1500));
    }
  }
  console.log(JSON.stringify(results, null, 2));
})().catch(e => { console.error(e); process.exit(1); });