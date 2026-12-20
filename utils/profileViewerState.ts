import type { ProfileV2Module } from '../components/ProfileV2Modules';

export type ProfileViewerState =
  | 'owner'
  | 'logged_out'
  | 'visitor'
  | 'follower'
  | 'subscriber'
  | 'admin';

export const VIEWER_STATE_OPTIONS: ReadonlyArray<{ id: ProfileViewerState; label: string; emoji: string }> = [
  { id: 'owner', label: 'You', emoji: '🎨' },
  { id: 'logged_out', label: 'Guest', emoji: '👀' },
  { id: 'visitor', label: 'Signed in', emoji: '🧑' },
  { id: 'follower', label: 'Follower', emoji: '🤝' },
  { id: 'subscriber', label: 'Patron', emoji: '⭐' },
  { id: 'admin', label: 'Moderator', emoji: '🛡️' },
];

/** Client-side preview only — server still enforces real entitlements on media URLs. */
export function previewModulesForViewer(
  modules: ProfileV2Module[],
  viewer: ProfileViewerState,
): ProfileV2Module[] {
  if (viewer === 'owner' || viewer === 'admin') {
    return modules.map(m => ({ ...m, locked: false }));
  }
  return modules.map(module => {
    const type = module.type;
    const requiresFollower = ['top_friends', 'posts', 'media'].includes(type);
    const requiresSubscriber = module.type === 'creator_summary' && module.config?.subscriberOnly;
    const requiresAuth = type === 'faction';
    let locked = false;
    if (viewer === 'logged_out') {
      locked = requiresAuth || requiresFollower || requiresSubscriber || module.accessRule != null;
    } else if (viewer === 'visitor') {
      locked = requiresFollower || requiresSubscriber;
    } else if (viewer === 'follower') {
      locked = Boolean(requiresSubscriber);
    }
    return { ...module, locked };
  });
}

export function viewerActionLabel(viewer: ProfileViewerState): string {
  switch (viewer) {
    case 'logged_out':
      return 'Guests see the public layer';
    case 'visitor':
      return 'Follow to unlock more';
    case 'follower':
      return 'Patron perks may apply';
    case 'subscriber':
      return 'Full supporter view';
    case 'admin':
      return 'Moderation tools available';
    default:
      return 'Your live profile';
  }
}