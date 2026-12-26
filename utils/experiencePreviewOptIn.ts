const KEY = 'cdExperiencePreviewMobileNav';
const CHANGE_EVENT = 'cdExperiencePreviewMobileNavChange';

/** Opt-in: classic mobile nav opens Personal World + Creator Studio in /experience-preview (default off). */
export function isExperiencePreviewMobileNavEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setExperiencePreviewMobileNavEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) window.localStorage.setItem(KEY, '1');
    else window.localStorage.removeItem(KEY);
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {
    /* ignore quota / private mode */
  }
}

export function onExperiencePreviewMobileNavChange(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}