export type ParticipationActivityKind = 'follow' | 'like' | 'comment' | 'post' | 'message';

export function notifyParticipationActivity(kind: ParticipationActivityKind) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('cyberdopeParticipationActivity', { detail: { kind, at: Date.now() } }),
  );
}