import test from 'node:test';
import assert from 'node:assert/strict';
import { createVercelConfig, deploymentOrigins, frontendDeployment } from '../vercel-config.mjs';

const productionEnv = {
  VERCEL_ENV: 'production',
  VITE_API_URL: `${deploymentOrigins.PRODUCTION_API_ORIGIN}/api`,
  VITE_SOCKET_URL: deploymentOrigins.PRODUCTION_API_ORIGIN
};
const stagingEnv = {
  VERCEL_ENV: 'preview',
  VITE_API_URL: `${deploymentOrigins.STAGING_API_ORIGIN}/api`,
  VITE_SOCKET_URL: deploymentOrigins.STAGING_API_ORIGIN
};
const releaseAStagingEnv = {
  VERCEL_ENV: 'production',
  CYBERDOPE_RELEASE_A_STAGING: 'true',
  VITE_API_URL: `${deploymentOrigins.RELEASE_A_STAGING_API_ORIGIN}/api`,
  VITE_SOCKET_URL: deploymentOrigins.RELEASE_A_STAGING_API_ORIGIN
};
const stableStagingEnv = {
  ...stagingEnv,
  VERCEL_ENV: 'production',
  VITE_DEPLOYMENT_ENV: 'staging'
};

test('production binding and CSP include production and exclude staging', () => {
  const deployment = frontendDeployment(productionEnv);
  assert.equal(deployment.apiOrigin, deploymentOrigins.PRODUCTION_API_ORIGIN);
  assert.equal(deployment.socketOrigin, deploymentOrigins.PRODUCTION_API_ORIGIN);
  assert.match(deployment.csp, /https:\/\/cyberdope-api\.onrender\.com/);
  assert.match(deployment.csp, /wss:\/\/cyberdope-api\.onrender\.com/);
  assert.doesNotMatch(deployment.csp, /cyberdope-api-staging/);
  assert.throws(() => frontendDeployment({ ...productionEnv, VITE_API_URL: `${deploymentOrigins.STAGING_API_ORIGIN}/api` }), /must target the production API/);
});

test('preview binding and CSP permit only the isolated staging backend', () => {
  const deployment = frontendDeployment(stagingEnv);
  assert.equal(deployment.apiOrigin, deploymentOrigins.STAGING_API_ORIGIN);
  assert.equal(deployment.socketOrigin, deploymentOrigins.STAGING_API_ORIGIN);
  for (const origin of [deploymentOrigins.STAGING_API_ORIGIN, 'wss://cyberdope-api-staging.onrender.com']) assert.ok(deployment.csp.includes(origin), origin);
  assert.doesNotMatch(deployment.csp, /(?:https|wss):\/\/cyberdope-api\.onrender\.com/);
});

test('dedicated Release A staging is exact-origin bound and cannot target production or shared Outrider staging', () => {
  const deployment = frontendDeployment(releaseAStagingEnv);
  assert.equal(deployment.production, false);
  assert.match(deployment.csp, /cyberdope-release-a-api-staging/);
  for (const origin of [deploymentOrigins.PRODUCTION_API_ORIGIN, deploymentOrigins.STAGING_API_ORIGIN]) {
    assert.throws(() => frontendDeployment({ ...releaseAStagingEnv, VITE_API_URL: `${origin}/api`, VITE_SOCKET_URL: origin }), /must target the isolated Release A staging API/);
  }
});

test('explicit stable staging deployment requires the isolated staging API', () => {
  const deployment = frontendDeployment(stableStagingEnv);
  assert.equal(deployment.production, false);
  assert.equal(deployment.staging, true);
  assert.equal(deployment.apiOrigin, deploymentOrigins.STAGING_API_ORIGIN);
  assert.throws(() => frontendDeployment({ ...stableStagingEnv, VITE_API_URL: `${deploymentOrigins.PRODUCTION_API_ORIGIN}/api` }), /must target the staging API/);
});

test('both Vercel project-root configurations use the environment-derived CSP', () => {
  const root = createVercelConfig({ env: stagingEnv });
  const app = createVercelConfig({ appRoot: true, env: stagingEnv });
  assert.equal(root.headers[0].headers[0].value, app.headers[0].headers[0].value);
  const vitePrefix = 'VITE_DEPLOYMENT_ENV=staging VITE_API_URL=https://cyberdope-api-staging.onrender.com/api VITE_SOCKET_URL=https://cyberdope-api-staging.onrender.com VITE_USER_FACING_PROGRESSION_ENABLED=true VITE_PROGRESSION_ROLLOUT_STAGE=4 VITE_OUTRIDER_ENABLED=true ';
  assert.equal(root.buildCommand, `${vitePrefix}npm run build`);
  assert.equal(app.buildCommand, `cd .. && ${vitePrefix}npm run build -- --outDir app/dist`);
});

test('the release branch cannot auto-deploy to shared Git-linked projects', () => {
  for (const appRoot of [true, false]) {
    const config = createVercelConfig({ appRoot });
    assert.equal(config.git.deploymentEnabled['feature/cyberdope-current'], false);
    assert.equal(config.git.deploymentEnabled.master, undefined);
  }
});


test('all staging deployment targets exclude production and other staging backends', () => {
  for (const env of [stagingEnv, stableStagingEnv, { ...stableStagingEnv, VERCEL_ENV: 'preview' }, releaseAStagingEnv]) {
    for (const appRoot of [false, true]) {
      const csp = createVercelConfig({ env, appRoot }).headers[0].headers[0].value;
      const connect = csp.split(';').find(directive => directive.trim().startsWith('connect-src')).trim().split(/\s+/).slice(1);
      assert.ok(connect.includes(new URL(env.VITE_API_URL).origin));
      assert.ok(connect.includes(new URL(env.VITE_SOCKET_URL).origin.replace('https:', 'wss:')));
      assert.ok(!connect.includes(deploymentOrigins.PRODUCTION_API_ORIGIN));
      assert.ok(!connect.includes('wss://cyberdope-api.onrender.com'));
      assert.ok(!connect.includes(env === releaseAStagingEnv ? deploymentOrigins.STAGING_API_ORIGIN : deploymentOrigins.RELEASE_A_STAGING_API_ORIGIN));
      assert.ok(connect.includes('https://sepolia.base.org'));
    }
  }
});

test('preview defaults to isolated staging API when VITE URLs are unset', () => {
  const deployment = frontendDeployment({ VERCEL_ENV: 'preview' });
  assert.equal(deployment.staging, true);
  assert.equal(deployment.apiOrigin, deploymentOrigins.STAGING_API_ORIGIN);
});

test('preview and stable staging reject foreign API/socket settings', () => {
  for (const env of [stagingEnv, stableStagingEnv, { VERCEL_ENV: 'preview' }]) {
    for (const overrides of [
      { VITE_API_URL: 'https://other.example.invalid/api' },
      { VITE_SOCKET_URL: 'https://other.example.invalid' },
    ]) assert.throws(() => frontendDeployment({ ...env, ...overrides }), /must target the staging API/);
  }
});

test('explicit stable staging env rejects production API/socket overrides', () => {
  for (const env of [stableStagingEnv]) {
    for (const overrides of [
      { VITE_API_URL: deploymentOrigins.PRODUCTION_API_ORIGIN + '/api' },
      { VITE_SOCKET_URL: deploymentOrigins.PRODUCTION_API_ORIGIN },
    ]) assert.throws(() => frontendDeployment({ ...env, ...overrides }), /must target the staging API/);
  }
});

test('preview build command injects staging Vite env for automatic branch deploys', () => {
  const config = createVercelConfig({ env: { VERCEL_ENV: 'preview' } });
  assert.match(config.buildCommand, /VITE_API_URL=https:\/\/cyberdope-api-staging\.onrender\.com\/api/);
  assert.match(config.buildCommand, /VITE_OUTRIDER_ENABLED=true/);
});

test('preview ignores inherited production VITE URLs from the linked Vercel project', () => {
  const env = {
    VERCEL_ENV: 'preview',
    VITE_API_URL: `${deploymentOrigins.PRODUCTION_API_ORIGIN}/api`,
    VITE_SOCKET_URL: deploymentOrigins.PRODUCTION_API_ORIGIN,
  };
  const deployment = frontendDeployment(env);
  assert.equal(deployment.staging, true);
  assert.equal(deployment.apiOrigin, deploymentOrigins.STAGING_API_ORIGIN);
  assert.doesNotThrow(() => createVercelConfig({ env }));
});
