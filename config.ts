// API Configuration
// Local `npm run dev` uses the Vite /api proxy unless VITE_API_URL is set explicitly.
const configuredApiUrl =
  import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? '/api' : 'https://cyberdope-api.onrender.com/api');
export const API_BASE_URL = configuredApiUrl.replace(/\/$/, '');
export const API_ORIGIN = API_BASE_URL.startsWith('/')
  ? ''
  : API_BASE_URL.replace(/\/api$/, '');
const defaultSocketUrl = import.meta.env.DEV ? 'http://localhost:5000' : API_ORIGIN;
export const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || defaultSocketUrl).replace(/\/$/, '');
const progressionRolloutStage = Number.parseInt(import.meta.env.VITE_PROGRESSION_ROLLOUT_STAGE || '0', 10);
export const USER_FACING_PROGRESSION_ENABLED = import.meta.env.VITE_USER_FACING_PROGRESSION_ENABLED === 'true'
  && Number.isInteger(progressionRolloutStage) && progressionRolloutStage >= 1 && progressionRolloutStage <= 4;
export const OUTRIDER_ENABLED = import.meta.env.VITE_OUTRIDER_ENABLED === 'true';
export const IS_STAGING_DEPLOY = import.meta.env.VITE_DEPLOYMENT_ENV === 'staging';
/** Staging prototype: procedural Drips before media resolve. Off in production builds by default. */
export const DRIPS_MEMORIES_ENABLED =
  IS_STAGING_DEPLOY && import.meta.env.VITE_DRIPS_MEMORIES_ENABLED === 'true';

// No API keys here! They're safely stored on the backend server only.
export const OPENAI_CONFIG = {
  model: 'gpt-4o-mini', // Fast and cheap
  maxTokens: 150,
  temperature: 0.9, // Creative responses
};
