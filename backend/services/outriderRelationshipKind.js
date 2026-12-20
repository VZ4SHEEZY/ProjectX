'use strict';

/** Canonical kinds for new bonds. */
const CANONICAL_RELATIONSHIP_KINDS = Object.freeze([
  'ally',
  'rival',
  'mentor',
  'student',
  'collaborator',
  'neutral',
]);

/**
 * Legacy persisted values (staging + early seeds). Kept readable/writable without migration.
 * `mentor_alliance` is semantically equivalent to `mentor` for civilization demos.
 */
const LEGACY_RELATIONSHIP_KINDS = Object.freeze(['mentor_alliance']);

const ALL_RELATIONSHIP_KINDS = Object.freeze([
  ...CANONICAL_RELATIONSHIP_KINDS,
  ...LEGACY_RELATIONSHIP_KINDS,
]);

const KIND_ALIASES = Object.freeze({
  mentor_alliance: 'mentor',
});

function canonicalRelationshipKind(kind) {
  const key = String(kind || '').trim();
  return KIND_ALIASES[key] || key;
}

function isAllowedRelationshipKind(kind) {
  return ALL_RELATIONSHIP_KINDS.includes(String(kind || '').trim());
}

module.exports = {
  CANONICAL_RELATIONSHIP_KINDS,
  LEGACY_RELATIONSHIP_KINDS,
  ALL_RELATIONSHIP_KINDS,
  canonicalRelationshipKind,
  isAllowedRelationshipKind,
};