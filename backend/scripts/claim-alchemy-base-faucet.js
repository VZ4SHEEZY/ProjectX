#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
const { chromium } = require('playwright');

const env = Object.fromEntries(fs.readFileSync(path.join(process.env.HOME, '.local/state/cybot/staging-credentials/base-sepolia-deploy.env'), 'utf8')
  .split(/\r?\n/).filter(Boolean).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)]; }));
const address = new ethers.Wallet(env.TIP_ROUTER_PRIVATE_KEY).address;

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('https://www.alchemy.com/faucets/base-sepolia', { waitUntil: 'domcontentloaded', timeout: 120000 });
  const input = page.locator('input[placeholder*="0x"], input[name*="address"], input[type="text"]').first();
  await input.fill(address, { timeout: 30000 });
  const submit = page.getByRole('button', { name: /send me eth|claim|receive|submit|get eth/i }).first();
  await submit.click({ timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(10000);
  await page.screenshot({ path: 'artifacts/alchemy-faucet.png', fullPage: true });
  const body = (await page.locator('body').innerText()).slice(0, 500);
  await browser.close();
  const provider = new ethers.JsonRpcProvider(env.BASE_SEPOLIA_RPC_URL, 84532, { staticNetwork: true });
  const eth = await provider.getBalance(address);
  console.log(JSON.stringify({ address, eth: ethers.formatEther(eth), bodySnippet: body.replace(/\s+/g, ' ') }, null, 2));
})().catch(e => { console.error(e.message); process.exit(1); });