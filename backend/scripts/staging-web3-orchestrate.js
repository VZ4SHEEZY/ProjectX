#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { ethers } = require('ethers');

const DEPLOY_ENV = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/base-sepolia-deploy.env');
const CDP_ENV = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/cdp-api.env');
const DEPLOY_OUT = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/tiprouter-deployment.json');

function envMap(file) {
  return Object.fromEntries(fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map(l => {
    const i = l.indexOf('=');
    return [l.slice(0, i), l.slice(i + 1)];
  }));
}

async function fundedEnough(env) {
  const p = new ethers.JsonRpcProvider(env.BASE_SEPOLIA_RPC_URL, 84532, { staticNetwork: true });
  const dep = new ethers.Wallet(env.TIP_ROUTER_PRIVATE_KEY).address;
  const tip = new ethers.Wallet(env.TEST_TIPPER_PRIVATE_KEY).address;
  const ethDep = await p.getBalance(dep);
  const ethTip = await p.getBalance(tip);
  return ethDep > ethers.parseEther('0.00005') && ethTip > ethers.parseEther('0.00005');
}

async function main() {
  if (!fs.existsSync(DEPLOY_ENV)) {
    execSync('node backend/scripts/bootstrap-staging-web3-wallets.js', { stdio: 'inherit', cwd: path.join(__dirname, '../..') });
  }
  const env = envMap(DEPLOY_ENV);
  if (!(await fundedEnough(env))) {
    if (fs.existsSync(CDP_ENV)) {
      execSync('node backend/scripts/cdp-request-staging-faucet.js', { stdio: 'inherit', cwd: path.join(__dirname, '../..') });
    } else {
      console.error('Wallets not funded. Add CDP credentials per docs/STAGING-FAUCET-OPERATOR.md or fund manually.');
      process.exitCode = 2;
      return;
    }
  }
  if (!(await fundedEnough(envMap(DEPLOY_ENV)))) {
    console.error('Balances still too low after faucet attempt.');
    process.exitCode = 2;
    return;
  }

  const root = path.join(__dirname, '../..');
  const log = execSync('npm run contracts:deploy:base-sepolia', {
    cwd: root, env: { ...process.env, ...envMap(DEPLOY_ENV) },
  }).toString();
  const line = log.trim().split('\n').filter(l => l.startsWith('{')).pop();
  fs.writeFileSync(DEPLOY_OUT, line, { mode: 0o600 });

  execSync('node backend/scripts/apply-render-staging-web3-env.js', {
    stdio: 'inherit', cwd: root, env: { ...process.env, PAYMENT_EXECUTION_ENABLED: 'false' },
  });
  execSync('node backend/scripts/apply-render-staging-web3-env.js', {
    stdio: 'inherit', cwd: root, env: { ...process.env, PAYMENT_EXECUTION_ENABLED: 'true' },
  });
  execSync('node backend/scripts/run-staging-tip-e2e.js', { stdio: 'inherit', cwd: root });
}

main().catch(e => { console.error(e.message); process.exitCode = 1; });