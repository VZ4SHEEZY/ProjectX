export type ComposerStep =
  | 'upload'
  | 'edit'
  | 'drip'
  | 'classify'
  | 'audience'
  | 'preview'
  | 'publish';

export const COMPOSER_STEPS: ComposerStep[] = [
  'upload',
  'edit',
  'drip',
  'classify',
  'audience',
  'preview',
  'publish',
];

export const STEP_LABELS: Record<ComposerStep, string> = {
  upload: 'Upload',
  edit: 'Edit',
  drip: 'Drip',
  classify: 'Classify',
  audience: 'Audience',
  preview: 'Preview',
  publish: 'Publish',
};

export function audienceFromMonetization(monetization: string) {
  if (monetization === 'subscribers') {
    return { visibility: 'subscribers', monetizationType: 'subscribers' as const };
  }
  if (monetization === 'ppv') {
    return { visibility: 'ppv', monetizationType: 'ppv' as const };
  }
  return { visibility: 'public', monetizationType: 'free' as const };
}

export function audienceSummary(monetization: string, isNSFW: boolean) {
  const parts = [];
  if (isNSFW) parts.push('Age-verified viewers only (18+)');
  if (monetization === 'subscribers') parts.push('Subscribers only (entitlement enforced server-side)');
  else if (monetization === 'ppv') parts.push('Pay-per-view unlock required');
  else parts.push('Public feed & followers');
  parts.push('Unauthorized clients never receive restricted media bytes');
  return parts.join(' · ');
}