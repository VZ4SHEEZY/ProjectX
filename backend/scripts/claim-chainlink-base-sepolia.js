#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
const { chromium } = require('playwright');

const CRED = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/base-sepolia-deploy.env');

function loadEnv() {
  const text = fs.readFileSync(CRED, 'utf8');
  return Object.fromEntries(text.split(/\r?\n/).filter(Boolean).map(line => {
    const i = line.indexOf('=');
    return [line.slice(0, i), line.slice(i + 1)];
  }));
}

async function setupWallet(page, wallet) {
  let chainId = '0x14a34';
  await page.exposeFunction('__qaWalletRequest', async ({ method, params }) => {
    if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [wallet.address];
    if (method === 'eth_chainId') return chainId;
    if (method === 'wallet_switchEthereumChain' || method === 'wallet_addEthereumChain') {
      chainId = params?.[0]?.chainId || '0x14a34';
      return null;
    }
    if (method === 'personal_sign') {
      const [message] = params;
      return wallet.signMessage(typeof message === 'string' ? message : ethers.getBytes(message));
    }
    throw new Error(`unsupported ${method}`);
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'ethereum', {
      configurable: true,
      value: { isMetaMask: true, request: req => window.__qaWalletRequest(req) },
    });
  });
}

async function claim(privateKey, label) {
  const wallet = new ethers.Wallet(privateKey);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await setupWallet(page, wallet);
  await page.goto('https://faucets.chain.link/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.getByRole('button', { name: 'Continue', exact: true }).click({ timeout: 20000 });
  await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Connect', exact: true }).click({ timeout: 20000 });
  await page.waitForTimeout(1500);
  await page.getByText(/MetaMask|Browser wallet|Injected/i).first().click({ timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(2000);
  const action = page.getByRole('button', { name: /Send request|Continue|Get tokens|Claim/i }).first();
  await action.click({ timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(20000);
  const snippet = (await page.locator('body').innerText()).slice(0, 500);
  await page.screenshot({ path: `artifacts/chainlink-claim-${label}.png`, fullPage: true });
  await browser.close();
  return { label, address: wallet.address, snippet: snippet.replace(/\s+/g, ' ') };
}

async function main() {
  const env = loadEnv();
  const roles = [['deployer', env.TIP_ROUTER_PRIVATE_KEY], ['tipper', env.TEST_TIPPER_PRIVATE_KEY]];
  const results = [];
  for (const [label, pk] of roles) {
    results.push(await claim(pk, label));
    await new Promise(r => setTimeout(r, 5000));
  }
  const provider = new ethers.JsonRpcProvider(env.BASE_SEPOLIA_RPC_URL, 84532, { staticNetwork: true });
  const balances = {};
  for (const [label, pk] of roles) {
    balances[label] = ethers.formatEther(await provider.getBalance(new ethers.Wallet(pk).address));
  }
  console.log(JSON.stringify({ results, balances }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });