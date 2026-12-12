#!/usr/bin/env node
'use strict';
/**
 * Request testnet ETH/USDC from public faucets. Never logs private keys.
 */
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const CRED_DIR = path.join(process.env.HOME || '/tmp', '.local/state/cybot/staging-credentials');

function loadCred() {
  const envPath = path.join(CRED_DIR, 'base-sepolia-deploy.env');
  const text = fs.readFileSync(envPath, 'utf8');
  const env = Object.fromEntries(text.split(/\r?\n/).filter(Boolean).map(line => {
    const i = line.indexOf('=');
    return [line.slice(0, i), line.slice(i + 1)];
  }));
  return env;
}

async function dripQuickNode(address) {
  const url = 'https://faucet.quicknode.com/base/sepolia';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ address }),
  });
  return { provider: 'quicknode-base-sepolia', status: res.status, ok: res.ok, body: (await res.text()).slice(0, 200) };
}

async function dripCirclePublic(address) {
  // Public UI backend (no API key); may rate-limit or require CF — best-effort.
  const res = await fetch('https://faucet.circle.com/api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      operationName: 'RequestTokens',
      variables: { input: { address, blockchain: 'BASE', USDC: true } },
      query: 'mutation RequestTokens($input: RequestTokensInput!) { requestTokens(input: $input) { amount } }',
    }),
  });
  return { provider: 'circle-public-graphql', status: res.status, ok: res.ok, body: (await res.text()).slice(0, 200) };
}

async function balanceReport(rpc, addresses) {
  const provider = new ethers.JsonRpcProvider(rpc, 84532, { staticNetwork: true });
  const usdc = new ethers.Contract(
    '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
    ['function balanceOf(address) view returns (uint256)'],
    provider,
  );
  const out = {};
  for (const [role, addr] of Object.entries(addresses)) {
    const eth = await provider.getBalance(addr);
    const usdcBal = await usdc.balanceOf(addr);
    out[role] = { address: addr, eth: ethers.formatEther(eth), usdc: ethers.formatUnits(usdcBal, 6) };
  }
  return out;
}

async function main() {
  const env = loadCred();
  const addresses = {
    deployer: new ethers.Wallet(env.TIP_ROUTER_PRIVATE_KEY).address,
    treasury: env.TIP_ROUTER_TREASURY_ADDRESS,
    tipper: new ethers.Wallet(env.TEST_TIPPER_PRIVATE_KEY).address,
    creator: new ethers.Wallet(env.TEST_CREATOR_PRIVATE_KEY).address,
  };

  const attempts = [];
  for (const addr of [addresses.deployer, addresses.tipper, addresses.creator]) {
    attempts.push(await dripQuickNode(addr));
    await new Promise(r => setTimeout(r, 2000));
  }
  for (const addr of [addresses.tipper, addresses.creator, addresses.deployer]) {
    attempts.push(await dripCirclePublic(addr));
    await new Promise(r => setTimeout(r, 2000));
  }

  const balances = await balanceReport(env.BASE_SEPOLIA_RPC_URL, addresses);
  console.log(JSON.stringify({ attempts, balances }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });