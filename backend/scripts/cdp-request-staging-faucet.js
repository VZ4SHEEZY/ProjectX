#!/usr/bin/env node
'use strict';
/**
 * Request Base Sepolia test ETH/USDC via Coinbase CDP Faucets API (free tier).
 * Credentials: ~/.local/state/cybot/staging-credentials/cdp-api.env
 *   CDP_API_KEY_ID=...
 *   CDP_API_KEY_SECRET=...   (Ed25519 secret from CDP portal)
 * Never prints secrets or private keys.
 */
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const CDP_ENV = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/cdp-api.env');
const DEPLOY_ENV = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/base-sepolia-deploy.env');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) throw new Error(`Missing ${filePath}`);
  const text = fs.readFileSync(filePath, 'utf8');
  return Object.fromEntries(text.split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(line => {
    const i = line.indexOf('=');
    return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
  }));
}

async function main() {
  const cdp = parseEnvFile(CDP_ENV);
  const staging = parseEnvFile(DEPLOY_ENV);
  process.env.CDP_API_KEY_ID = cdp.CDP_API_KEY_ID;
  process.env.CDP_API_KEY_SECRET = cdp.CDP_API_KEY_SECRET;

  const { CdpClient } = await import('@coinbase/cdp-sdk');
  const client = new CdpClient();
  const addresses = {
    deployer: new ethers.Wallet(staging.TIP_ROUTER_PRIVATE_KEY).address,
    tipper: new ethers.Wallet(staging.TEST_TIPPER_PRIVATE_KEY).address,
  };

  const requests = [
    { label: 'deployer-eth', address: addresses.deployer, token: 'eth' },
    { label: 'tipper-eth', address: addresses.tipper, token: 'eth' },
    { label: 'tipper-usdc', address: addresses.tipper, token: 'usdc' },
  ];

  const results = [];
  for (const req of requests) {
    try {
      const res = await client.evm.requestFaucet({
        address: req.address,
        network: 'base-sepolia',
        token: req.token,
      });
      results.push({ ...req, ok: true, tx: res.transactionHash || null });
    } catch (error) {
      results.push({ ...req, ok: false, error: error.message || 'faucet failed' });
    }
    await new Promise(r => setTimeout(r, 2000));
  }

  const provider = new ethers.JsonRpcProvider(staging.BASE_SEPOLIA_RPC_URL, 84532, { staticNetwork: true });
  const usdc = new ethers.Contract(
    '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
    ['function balanceOf(address) view returns (uint256)'],
    provider,
  );
  const balances = {};
  for (const [role, addr] of Object.entries(addresses)) {
    balances[role] = {
      eth: ethers.formatEther(await provider.getBalance(addr)),
      usdc: ethers.formatUnits(await usdc.balanceOf(addr), 6),
    };
  }
  console.log(JSON.stringify({ results, balances }, null, 2));
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});