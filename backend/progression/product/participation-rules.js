'use strict';

/** Public earning rules — participation only (not referrals or tips). */
const PARTICIPATION_EARNING_RULES = Object.freeze([
  { id: 'create', label: 'Create', detail: 'Publish posts, stories, and legitimate media. Self-interaction does not qualify.' },
  { id: 'engage', label: 'Engage', detail: 'Receive likes, comments, and follows from distinct accounts. Rings and bots are diminished.' },
  { id: 'relate', label: 'Connect', detail: 'Form verified social relationships. Duplicate relationship events are deduplicated by stable event identity.' },
  { id: 'achieve', label: 'Achieve', detail: 'Reach creator or community milestones through qualified activity — not spend.' },
  { id: 'support', label: 'Support signal', detail: 'Confirmed tips enqueue a separate economic signal. Tips never replace participation badges or referral ledgers.' },
  { id: 'faction', label: 'Faction contribution', detail: 'Affiliated members may contribute faction totals separately from personal level. War points exclude tips and referrals on staging.' },
]);

const SEPARATION_COPY = Object.freeze({
  participation: 'Participation rewards are non-monetary profile unlocks and progression levels.',
  referral: 'Referral tiers track attributed platform revenue separately — payouts remain disabled until authorized.',
  tips: 'Tips are on-chain creator support. They do not appear as wallet balances in progression.',
});

const EVENT_ACTIVITY_LABELS = Object.freeze({
  'creation.published': 'Creation published',
  'engagement.received': 'Engagement received',
  'relationship.formed': 'Connection formed',
  'achievement.reached': 'Milestone reached',
  'economy.support.final': 'Support signal (tip finalized)',
  'builder.adopted': 'Builder / AI adoption',
});

module.exports = Object.freeze({
  PARTICIPATION_EARNING_RULES,
  SEPARATION_COPY,
  EVENT_ACTIVITY_LABELS,
  labelForEventType: (type) => EVENT_ACTIVITY_LABELS[type] || 'Qualified activity',
});