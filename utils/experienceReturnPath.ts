const KEY = 'cdExperienceReturn';

/** Remember experience-preview route before leaving for classic surfaces (messages, factions, etc.). */
export function markExperienceReturnPath(): void {
  if (typeof window === 'undefined') return;
  if (!window.location.pathname.startsWith('/experience-preview')) return;
  sessionStorage.setItem(KEY, window.location.pathname);
}

export function consumeExperienceReturnPath(): string | null {
  if (typeof window === 'undefined') return null;
  const path = sessionStorage.getItem(KEY);
  if (path?.startsWith('/experience-preview')) {
    sessionStorage.removeItem(KEY);
    return path;
  }
  return null;
}

/** Close a classic full-screen surface and return to experience-preview when applicable. */
export function exitClassicToExperienceOr(fallback: () => void): void {
  const path = consumeExperienceReturnPath();
  if (path) window.location.assign(path);
  else fallback();
}