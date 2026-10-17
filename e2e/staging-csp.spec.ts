import { test, expect } from '@playwright/test';
import { createServer, Server } from 'node:http';
import { frontendDeployment } from '../vercel-config.mjs';
let server: Server, origin: string;
const production = 'https://cyberdope-api.onrender.com';
const staging = 'https://cyberdope-api-staging.onrender.com';
test.beforeAll(async () => {
  server = createServer((req, res) => {
    const prod = req.url === '/production';
    const api = prod ? production : staging;
    const config = frontendDeployment({ VERCEL_ENV: 'production', ...(prod ? {} : { VITE_DEPLOYMENT_ENV: 'staging' }), VITE_API_URL: api+'/api', VITE_SOCKET_URL: api });
    res.writeHead(200, { 'Content-Type': 'text/html', 'Content-Security-Policy': config.csp });
    res.end('<!doctype html><html><body>Local CSP acceptance fixture</body></html>');
  });
  await new Promise<void>(resolve => server.listen(0,'127.0.0.1',resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Local CSP fixture unavailable');
  origin = `http://127.0.0.1:${address.port}`;
});
test.afterAll(async () => { await new Promise<void>(resolve => { server.close(()=>resolve()); server.closeAllConnections(); }); });
for (const prod of [false,true]) test(`${prod?'production':'staging'} CSP blocks the opposite authenticated API`, async ({page}) => {
  const allowed = prod ? production : staging, denied = prod ? staging : production;
  let deniedRequests = 0;
  // Every external URL in this fixture is intercepted; no cloud traffic is sent.
  await page.route(allowed+'/**', route => route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"localFixture":true}'}));
  await page.route(denied+'/**', route => { deniedRequests++; return route.abort(); });
  await page.goto(origin+(prod?'/production':'/staging'));
  expect(await page.evaluate(async url => (await fetch(url+'/api/health')).json(),allowed)).toEqual({localFixture:true});
  const blocked = await page.evaluate(async url => {
    try { await fetch(url+'/api/private',{headers:{Authorization:'Bearer LOCAL_ONLY_SENTINEL'}}); return false; } catch { return true; }
  },denied);
  expect(blocked).toBe(true);
  expect(deniedRequests).toBe(0);
});
