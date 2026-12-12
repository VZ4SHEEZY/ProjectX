#!/usr/bin/env node
'use strict';
/**
 * Generate disposable Base Sepolia wallets for staging only.
 * Writes operator-local credentials (mode 0600). Never prints private keys.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const OUT_DIR = process.env.STAGING_WEB3_CRED_DIR
  || path.join(process.env.HOME || '/tmp', '.local/state/cybot/staging-credentials');
const OUT_JSON = path.join(OUT_DIR, `base-sepolia-staging-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.json`);
const OUT_ENV = path.join(OUT_DIR, 'base-sepolia-deploy.env');
const RPC = process.env.BASE_SEPOLIA_RPC_URL || 'https://base-sepolia-rpc.publicnode.com';
const USDC = '0x036CbD53842c5426634e7929541eC2318f3dCF7e';

function wallet(label) {
  const w = ethers.Wallet.createRandom();
  return { label, address: w.address, privateKey: w.privateKey };
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true, mode: 0o700 });
  const deployer = wallet('deployer');
  const treasury = wallet('treasury');
  const tipper = wallet('tipper');
  const creator = wallet('creator');
  const webhookSecret = crypto.randomBytes(32).toString('hex');

  const payload = {
    network: 'base-sepolia',
    chainId: 84532,
    rpcUrl: RPC,
    usdcAddress: USDC,
    createdAt: new Date().toISOString(),
    disposable: true,
    roles: {
      deployer: { address: deployer.address },
      treasury: { address: treasury.address },
      tipper: { address: tipper.address },
      creator: { address: creator.address },
    },
    keys: {
      TIP_ROUTER_PRIVATE_KEY: deployer.privateKey,
      TIP_ROUTER_TREASURY_ADDRESS: treasury.address,
      TEST_TIPPER_PRIVATE_KEY: tipper.privateKey,
      TEST_CREATOR_PRIVATE_KEY: creator.privateKey,
    },
    TIP_WEBHOOK_SECRET: webhookSecret,
  };

  fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2), { mode: 0o600 });
  const envLines = [
    `BASE_SEPOLIA_RPC_URL=${RPC}`,
    `USDC_SEPOLIA_ADDRESS=${USDC}`,
    `TIP_ROUTER_PRIVATE_KEY=${deployer.privateKey}`,
    `TIP_ROUTER_TREASURY_ADDRESS=${treasury.address}`,
    `TEST_TIPPER_PRIVATE_KEY=${tipper.privateKey}`,
    `TEST_CREATOR_PRIVATE_KEY=${creator.privateKey}`,
    `TIP_WEBHOOK_SECRET=${webhookSecret}`,
  ];
  fs.writeFileSync(OUT_ENV, `${envLines.join('\n')}\n`, { mode: 0o600 });

  console.log(JSON.stringify({
    ok: true,
    jsonPath: OUT_JSON,
    envPath: OUT_ENV,
    deployer: deployer.address,
    treasury: treasury.address,
    tipper: tipper.address,
    creator: creator.address,
  }, null, 2));
}

main();