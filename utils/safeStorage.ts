/** Best-effort localStorage access (private browsing, quota, disabled storage). */

export function storageGetItem(key: string): string | null {
  try {
    return localStorage?.getItem?.(key) ?? null;
  } catch {
    return null;
  }
}

export function storageSetItem(key: string, value: string): boolean {
  try {
    localStorage?.setItem?.(key, value);
    return true;
  } catch (err) {
    console.warn('localStorage unavailable for setItem:', err);
    return false;
  }
}

export function storageRemoveItem(key: string): void {
  try {
    localStorage?.removeItem?.(key);
  } catch (err) {
    console.warn('localStorage unavailable for removeItem:', err);
  }
}