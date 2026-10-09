'use strict';
// Offline preparation only. No database connections, provider APIs or worker activation.
const crypto = require('node:crypto');
const { stableJson, validateEvent } = require('../contracts');
const { canonicalEvidence, validateEvidenceForEvent } = require('../evidence');
const policy = require('../policies/release-3-production-candidate-v1');
const digest = value => 'sha256:'+crypto.createHash('sha256').update(stableJson(value)).digest('hex');
const fail = code => { throw new Error(code); };
const id = value => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
const fingerprint = value => /^sha256:[a-f0-9]{64}$/.test(value || '');
function prepare(input, now = new Date()) {
  const isolation = input.isolation;
  if (!isolation || isolation.environment !== 'staging' || isolation.api !== 'https://cyberdope-api-staging.onrender.com' || isolation.frontend !== 'https://cyberdope-staging.vercel.app') fail('ISOLATION_EVIDENCE_REQUIRED');
  const age = now - new Date(isolation.observedAt);
  if (!Number.isFinite(age) || age < 0 || age > 86400000 || isolation.evidenceReviewed !== true) fail('ISOLATION_EVIDENCE_STALE_OR_UNREVIEWED');
  for (const field of ['cluster','database','credentialPrincipal','workerService']) {
    if (!fingerprint(isolation.staging?.[field]) || !fingerprint(isolation.production?.[field]) || isolation.staging[field] === isolation.production[field]) fail('SHARED_OR_UNKNOWN_'+field.toUpperCase());
  }
  if (isolation.crossEnvironmentAccessDenied !== true || isolation.activeWorkers !== 0 || isolation.apiShadowWorkerEnabled !== false || isolation.schedulerEnabled !== false || isolation.workerGatesDisabled !== true) fail('COMPETING_WORKER_OR_PERMISSION_RISK');
  if (!/^[a-f0-9]{40}$/.test(input.revision || '')) fail('REVIEWED_REVISION_REQUIRED');
  if (!Array.isArray(input.accounts) || input.accounts.length < 2 || input.accounts.length > 3 || input.accounts.some(a => !id(a.userId) || a.controlled !== true || !(a.faction === null || typeof a.faction === 'string' && /^[a-z_]{1,50}$/.test(a.faction)))) fail('CONTROLLED_ACCOUNTS_REQUIRED');
  const accounts = new Map(input.accounts.map(a => [a.userId,a]));
  if (accounts.size !== input.accounts.length || !input.accounts.some(a => a.faction === null) || !input.accounts.some(a => a.faction)) fail('MEMBER_AND_UNAFFILIATED_REQUIRED');
  if (!Array.isArray(input.events) || input.events.length < 2 || input.events.length > 6) fail('BOUNDED_EVENTS_REQUIRED');
  const evidence = (input.evidence || []).map(canonicalEvidence);
  const eventIds = [], evidenceIds = new Set();
  for (const event of input.events) {
    validateEvent(event);
    if (!accounts.has(event.actorId) || !accounts.has(event.beneficiaryId) || event.economic || event.correction || !['creation.published','engagement.received','relationship.formed'].includes(event.eventType) || !['user-api','social-service'].includes(event.provenance.producer)) fail('EVENT_OUTSIDE_APPROVED_SCOPE');
    const expected = event.eventType === 'creation.published' ? ['CREATE','user-api','APPLICATION'] : ['ENGAGE','social-service','SOCIAL'];
    if (event.activityClass !== expected[0] || event.provenance.producer !== expected[1] || event.provenance.authority !== expected[2]) fail('EVENT_AUTHORITY_MISMATCH');
    const account = accounts.get(event.beneficiaryId);
    if (account.faction ? event.affiliations.beneficiary.factionId !== account.faction : event.affiliations.beneficiary.state !== 'unaffiliated') fail('AFFILIATION_MISMATCH');
    const refs = new Set(event.evidenceRefs), selected = evidence.filter(e => refs.has(e.evidenceId));
    if (selected.length !== refs.size || !['reach','fraud_trust'].every(type => selected.some(e => e.type === type))) fail('TRUST_REACH_EVIDENCE_REQUIRED');
    validateEvidenceForEvent(event, selected, { contractVersions: policy.artifact.evidenceContractVersions, eligibility: policy.artifact.evidenceEligibility, producers: { reach: ['social-service'], fraud_trust: ['moderation-service'] }, generation: '1' });
    if (selected.some(e => e.type === 'fraud_trust' && e.body.detectorVersion !== policy.artifact.detectorVersions.fraud_trust)) fail('DETECTOR_VERSION_MISMATCH');
    selected.forEach(e => evidenceIds.add(e.evidenceId)); eventIds.push(event.eventId);
  }
  if (new Set(eventIds).size !== eventIds.length || evidence.some(e => !evidenceIds.has(e.evidenceId))) fail('DUPLICATE_OR_UNSCOPED_INPUT');
  if (!input.accounts.every(a => input.events.some(e => e.beneficiaryId === a.userId))) fail('ACCOUNT_ACTIVITY_REQUIRED');
  const plan = { version: 1, activation: 'NOT_AUTHORIZED', revision: input.revision, isolationDigest: digest(isolation), inputDigest: digest(input), eventIds, eventDigests: Object.fromEntries(input.events.map(e => [e.eventId,digest(e)])), evidenceDigests: Object.fromEntries(evidence.map(e => [e.evidenceId,digest(e)])), evidenceIds: [...evidenceIds].sort(), userIds: [...accounts.keys()].sort(), factionIds: [...new Set(input.accounts.map(a => a.faction).filter(Boolean))].sort(), policyIdentity: { policyId: policy.policyId, version: policy.version, artifactDigest: policy.artifactDigest }, limits: { maxAttempts: 2, maxEvents: 6, durationMs: 15000, rssBytes: 512*1024*1024, concurrency: 1, scheduler: false } };
  return { ...plan, planDigest: digest(plan) };
}
function verifyPlan(plan) {
  const { planDigest, ...body } = plan;
  if (digest(body) !== planDigest || plan.activation !== 'NOT_AUTHORIZED') fail('PLAN_CHANGED');
}
function assess(plan, before, after, replay, health) {
  verifyPlan(plan);
  const reasons = new Set();
  const selected = new Set(plan.eventIds), refs = new Set(plan.evidenceIds);
  const allowed = (name,row) => name === 'evidence' ? refs.has(row.evidenceId) : name === 'projections' ? (row.scope === 'personal' ? plan.userIds.includes(row.subjectId) : row.scope === 'faction' && plan.factionIds.includes(row.subjectId)) : ['outbox','events','decisions','contributions'].includes(name) && selected.has(row.eventId);
  const key = (name,row) => String(row._id || (name === 'projections' ? [row.scope,row.subjectId,row.projectionContextId].join(':') : row.evidenceId || row.decisionId || row.eventId));
  for (const name of ['outbox','events','evidence','decisions','contributions','projections','leases','operations']) {
    if (!Array.isArray(before[name]) || !Array.isArray(after[name])) fail('COMPLETE_SNAPSHOTS_REQUIRED');
    const old = new Map(before[name].map(row => [key(name,row),row]));
    const next = new Map(after[name].map(row => [key(name,row),row]));
    if (old.size !== before[name].length || next.size !== after[name].length) reasons.add('DUPLICATE_RECORD');
    for (const k of new Set([...old.keys(),...next.keys()])) {
      const prior = old.get(k), row = next.get(k);
      if (digest(prior || null) === digest(row || null)) continue;
      if (!allowed(name,row || prior)) reasons.add('UNEXPECTED_WRITE');
      if (prior && !row) reasons.add('RECORD_DELETED');
      if (prior && ['events','evidence','decisions','contributions'].includes(name)) reasons.add('IMMUTABLE_RECORD_CHANGED');
      if (prior && name === 'outbox' && digest({event:prior.event,evidence:prior.evidence}) !== digest({event:row?.event,evidence:row?.evidence})) reasons.add('OUTBOX_PAYLOAD_CHANGED');
    }
  }
  for (const eventId of selected) {
    const initial = before.outbox.filter(r => r.eventId === eventId);
    if (initial.length !== 1 || initial[0].status !== 'pending' || initial[0].attempts !== 0 || before.events.some(r => r.eventId === eventId)) reasons.add('INITIAL_SCOPE_NOT_FRESH');
    const rows = after.outbox.filter(r => r.eventId === eventId);
    if (rows.length !== 1 || rows[0].status !== 'processed' || rows[0].lockedAt || rows[0].attempts < 1 || rows[0].attempts > plan.limits.maxAttempts) reasons.add('INCOMPLETE_OR_FAILED_RETRY');
    for (const name of ['events','decisions','contributions']) if (after[name].filter(r => r.eventId === eventId).length !== 1) reasons.add('DUPLICATE_OR_MISSING_EFFECT');
    if (!rows[0]?.event || digest(rows[0].event) !== plan.eventDigests[eventId]) reasons.add('OUTBOX_PAYLOAD_DRIFT');
    const storedEvent = after.events.find(r => r.eventId === eventId);
    if (!storedEvent?.canonicalPayload || digest(storedEvent.canonicalPayload) !== plan.eventDigests[eventId]) reasons.add('EVENT_PAYLOAD_DRIFT');
    for (const name of ['decisions','contributions']) {
      const row = after[name].find(r => r.eventId === eventId);
      if (!row?.canonicalPayload || !replay?.effects?.[eventId]?.[name] || digest(row.canonicalPayload) !== replay.effects[eventId][name]) reasons.add('IMMUTABLE_REPLAY_DRIFT');
    }
    for (const row of after.decisions.filter(r => r.eventId === eventId)) if (row.policyId !== plan.policyIdentity.policyId || row.policyVersion !== plan.policyIdentity.version || row.policyArtifactDigest !== plan.policyIdentity.artifactDigest) reasons.add('POLICY_DRIFT');
  }
  for (const evidenceId of refs) {
    const rows = after.evidence.filter(r => r.evidenceId === evidenceId);
    if (rows.length !== 1 || digest(rows[0].canonicalPayload || rows[0]) !== plan.evidenceDigests[evidenceId]) reasons.add('EVIDENCE_DRIFT');
  }
  for (const [scope,subjects] of [['personal',plan.userIds],['faction',plan.factionIds]]) for (const subjectId of subjects) {
    const current = after.projections.filter(r => r.scope === scope && r.subjectId === subjectId).sort((a,b) => new Date(b.rebuiltAt)-new Date(a.rebuiltAt))[0];
    if (!current || !replay?.[scope]?.[subjectId] || digest(current.checkpoint) !== digest(replay[scope][subjectId])) reasons.add('PROJECTION_DRIFT');
  }
  for (const field of ['durationMs','rssBytes']) if (!Number.isFinite(health?.[field]) || health[field] < 0 || health[field] > plan.limits[field]) reasons.add('EXCESSIVE_OR_UNKNOWN_LOAD');
  if (health?.activeWorkers !== 1 || health?.schedulerEnabled !== false || health?.failedRetries !== 0 || health?.trustEvidenceVerified !== true) reasons.add('WORKER_OR_TRUST_HEALTH_FAILURE');
  return { status: reasons.size ? 'STOP' : 'PASS', reasons: [...reasons].sort(), planDigest: plan.planDigest, liveActionsPerformed: false };
}
function rollback(plan) {
  verifyPlan(plan);
  return { activation: 'NOT_AUTHORIZED', planDigest: plan.planDigest, stop: 'Stop and drain only the approved dedicated staging canary process; restore its recorded disabled gates.', preserve: 'Preserve immutable events, evidence, decisions, contributions and outbox payloads. Do not delete or reset retry counts.', reconcile: { userIds: plan.userIds, factionIds: plan.factionIds, eventIds: plan.eventIds }, approvalRequired: ['staging worker deployment/activation and controlled activity writes','process stop or gate restoration','scoped canonical replay/rebuild writes','any correction, recovery, deletion or wider scope'], automaticWrites: false };
}
module.exports = { prepare, assess, rollback, digest };
