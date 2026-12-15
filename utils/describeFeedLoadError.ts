/** User-facing copy for feed load failures — never show raw status codes in the UI. */
export function describeFeedLoadError(err: unknown): string {
  const anyErr = err as { response?: { status?: number; data?: { message?: string } }; message?: string };
  const status = anyErr?.response?.status;
  const apiMessage = anyErr?.response?.data?.message;
  const raw = apiMessage || anyErr?.message || '';

  if (status === 401) return 'Your session expired. Open Settings to sign in again.';
  if (status === 403) return 'This feed is not available for your account right now.';
  if (status === 429) return 'Too many requests — wait a moment, then tap Retry.';
  if (status && status >= 500) return 'CyberDope is busy. Wait a few seconds and tap Retry.';
  if (/malformed/i.test(raw)) return 'Feed data could not be read. Try Retry or open Explore.';
  if (/network|fetch|timeout/i.test(raw)) return 'Connection interrupted. Check your network and retry.';
  return 'Feed could not load. Tap Retry or browse Explore for creators.';
}