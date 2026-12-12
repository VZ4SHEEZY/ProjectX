#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

const CRED = path.join(process.env.HOME, '.local/state/cybot/staging-credentials');
const STAGING_API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

async function main() {
  const hasCdp = fs.existsSync(path.join(CRED, 'cdp-api.env'));
  const hasDeploy = fs.existsSync(path.join(CRED, 'tiprouter-deployment.json'));
  let balances = null;
  if (fs.existsSync(path.join(CRED, 'base-sepolia-deploy.env'))) {
    const env = Object.fromEntries(fs.readFileSync(path.join(CRED, 'base-sepolia-deploy.env'), 'utf8').split(/\r?\n/).filter(Boolean).map(l => {
      const i = l.indexOf('=');
      return [l.slice(0, i), l.slice(i + 1)];
    }));
    const provider = new ethers.JsonRpcProvider(env.BASE_SEPOLIA_RPC_URL, 84532, { staticNetwork: true });
    const usdc = new ethers.Contract('0x036CbD53842c5426634e7929541eC2318f3dCF7e', ['function balanceOf(address) view returns (uint256)'], provider);
    const roles = { deployer: env.TIP_ROUTER_PRIVATE_KEY, tipper: env.TEST_TIPPER_PRIVATE_KEY };
    balances = {};
    for (const [role, pk] of Object.entries(roles)) {
      const address = new ethers.Wallet(pk).address;
      balances[role] = {
        address,
        eth: ethers.formatEther(await provider.getBalance(address)),
        usdc: ethers.formatUnits(await usdc.balanceOf(address), 6),
      };
    }
  }
  const contract = await fetch(`${STAGING_API}/api/tips/contract/status`).then(r => r.json()).catch(() => ({}));
  console.log(JSON.stringify({
    cdpCredentialsFile: hasCdp,
    tiprouterDeploymentJson: hasDeploy,
    balances,
    stagingContract: contract.contract || contract,
    nextDoc: 'docs/STAGING-FAUCET-OPERATOR.md',
  }, null, 2));
}

main().catch(e => { console.error(e.message); process.exitCode = 1; });