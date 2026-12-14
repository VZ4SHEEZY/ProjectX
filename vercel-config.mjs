const PRODUCTION_API_ORIGIN = 'https://cyberdope-api.onrender.com';
const STAGING_API_ORIGIN = 'https://cyberdope-api-staging.onrender.com';
const RELEASE_A_STAGING_API_ORIGIN = 'https://cyberdope-release-a-api-staging.onrender.com';

function originOf(value, name) {
  try { return new URL(value).origin; }
  catch { throw new Error(`${name} must be an absolute URL`); }
}

function socketOrigin(origin) {
  const url = new URL(origin);
  if (url.protocol === 'https:') url.protocol = 'wss:';
  else if (url.protocol === 'http:') url.protocol = 'ws:';
  return url.origin;
}

/** Vercel Preview often inherits production VITE_* from the linked project — never treat that as authoritative. */
function resolvedViteTargets(env, { staging, production, defaultApiBase, releaseAStaging }) {
  let apiUrl = env.VITE_API_URL;
  let socketUrl = env.VITE_SOCKET_URL;
  if (staging && !releaseAStaging && env.VERCEL_ENV === 'preview') {
    try {
      if (apiUrl && originOf(apiUrl, 'VITE_API_URL') === PRODUCTION_API_ORIGIN) apiUrl = undefined;
    } catch { apiUrl = undefined; }
    try {
      if (socketUrl && originOf(socketUrl, 'VITE_SOCKET_URL') === PRODUCTION_API_ORIGIN) socketUrl = undefined;
    } catch { socketUrl = undefined; }
  }
  if (production) {
    return {
      apiUrl: apiUrl || `${PRODUCTION_API_ORIGIN}/api`,
      socketUrl: socketUrl || PRODUCTION_API_ORIGIN,
    };
  }
  return {
    apiUrl: apiUrl || `${defaultApiBase}/api`,
    socketUrl: socketUrl || defaultApiBase,
  };
}

export function frontendDeployment(env = process.env) {
  const releaseAStaging = env.CYBERDOPE_RELEASE_A_STAGING === 'true';
  const staging = env.VITE_DEPLOYMENT_ENV === 'staging' || (env.VERCEL_ENV === 'preview' && !releaseAStaging);
  const production = env.VERCEL_ENV !== 'preview' && !releaseAStaging && !staging;
  const defaultApiBase = releaseAStaging
    ? RELEASE_A_STAGING_API_ORIGIN
    : staging
      ? STAGING_API_ORIGIN
      : PRODUCTION_API_ORIGIN;
  const { apiUrl, socketUrl } = resolvedViteTargets(env, { staging, production, defaultApiBase, releaseAStaging });
  const apiOrigin = originOf(apiUrl, 'VITE_API_URL');
  const socketOriginBinding = originOf(socketUrl, 'VITE_SOCKET_URL');

  if (releaseAStaging && (apiOrigin !== RELEASE_A_STAGING_API_ORIGIN || socketOriginBinding !== RELEASE_A_STAGING_API_ORIGIN)) {
    throw new Error('Release A staging must target the isolated Release A staging API');
  }

  if (staging && (apiOrigin !== STAGING_API_ORIGIN || socketOriginBinding !== STAGING_API_ORIGIN)) {
    throw new Error('Staging VITE_API_URL and VITE_SOCKET_URL must target the staging API');
  }
  if (production && (apiOrigin !== PRODUCTION_API_ORIGIN || socketOriginBinding !== PRODUCTION_API_ORIGIN)) {
    throw new Error('Production VITE_API_URL and VITE_SOCKET_URL must target the production API');
  }

  const connectOrigins = new Set([
    apiOrigin,
    socketOrigin(apiOrigin),
    socketOriginBinding,
    socketOrigin(socketOriginBinding),
    'https://sepolia.base.org'
  ]);
  if (production && (connectOrigins.has(STAGING_API_ORIGIN) || connectOrigins.has(socketOrigin(STAGING_API_ORIGIN)))) {
    throw new Error('Production CSP must not contain staging backend origins');
  }

  const csp = `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: https://res.cloudinary.com; connect-src 'self' ${[...connectOrigins].join(' ')}; upgrade-insecure-requests`;
  return { production, staging, apiOrigin, socketOrigin: socketOriginBinding, csp };
}

function stagingViteBuildPrefix(env = process.env) {
  const releaseAStaging = env.CYBERDOPE_RELEASE_A_STAGING === 'true';
  // Git-linked preview deploys only — manual staging promote sets VITE_* on the build process env.
  const autoPreview = env.VERCEL_ENV === 'preview' && !releaseAStaging;
  if (!autoPreview) return '';
  return `VITE_DEPLOYMENT_ENV=staging VITE_API_URL=${STAGING_API_ORIGIN}/api VITE_SOCKET_URL=${STAGING_API_ORIGIN} VITE_USER_FACING_PROGRESSION_ENABLED=true VITE_PROGRESSION_ROLLOUT_STAGE=4 VITE_OUTRIDER_ENABLED=true `;
}

export function createVercelConfig({ appRoot = false, env = process.env } = {}) {
  const { csp } = frontendDeployment(env);
  const vitePrefix = stagingViteBuildPrefix(env);
  return {
    ...(appRoot ? { $schema: 'https://openapi.vercel.sh/vercel.json' } : {}),
    installCommand: appRoot ? 'cd .. && npm ci' : 'npm ci',
    buildCommand: appRoot ? `cd .. && ${vitePrefix}npm run build -- --outDir app/dist` : `${vitePrefix}npm run build`,
    outputDirectory: 'dist',
    framework: 'vite',
    // This release branch is deployed manually to the isolated staging project.
    git: { deploymentEnabled: { 'feature/cyberdope-current': false } },
    headers: [{ source: '/(.*)', headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), payment=()' }
    ] }],
    rewrites: [{ source: '/(.*)', destination: '/index.html' }]
  };
}

export const deploymentOrigins = Object.freeze({ PRODUCTION_API_ORIGIN, STAGING_API_ORIGIN, RELEASE_A_STAGING_API_ORIGIN });
