'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const canary = require('../progression/canary/preparation');
const { canonicalEvent } = require('../progression/contracts');
const { canonicalEvidence } = require('../progression/evidence');
const policy = require('../progression/policies/release-3-production-candidate-v1');
const now = new Date('2026-10-09T00:00:00Z');
const ids = ['a'.repeat(24),'b'.repeat(24)];
function fixture() {
  const evidence = [], events = ids.map((userId,index) => {
    const object = {type:'post',id: String(index)}, time = now.toISOString();
    const common = { contractVersion:'1.0.0', subject:object, generation:'1', observedAt:time, confidence:1, lineage:['LOCAL-SYNTHETIC-ONLY'], privacyClassification:'restricted', retentionClass:'audit' };
    const records = [canonicalEvidence({...common,type:'reach',producer:'social-service',body:{windowStart:'2026-10-08T00:00:00.000Z',windowEnd:time,deduplicationMethod:'local-fixture',audienceAggregate:'fixture',uniquePeople:0,uniqueFactions:0,sameFaction:0,crossFaction:0,unaffiliated:0,unknownOrIneligible:0,sourceChannel:'local-test'}}),canonicalEvidence({...common,type:'fraud_trust',producer:'moderation-service',body:{detectorVersion:policy.artifact.detectorVersions.fraud_trust,signals:{trustConfidence:1}}})];
    evidence.push(...records);
    return canonicalEvent({eventType:'creation.published',activityClass:'CREATE',actorId:userId,beneficiaryId:userId,occurredAt:time,ingestedAt:time,object,sourceIdentity:{objectType:'post',objectId:object.id,transition:'created',version:'1'},provenance:{producer:'user-api',authority:'APPLICATION'},affiliations:{actor:index?{state:'unaffiliated'}:{state:'affiliated',factionId:'neon_wraith',effectiveAt:time,membershipRef:'local-fixture',source:'native'},beneficiary:index?{state:'unaffiliated'}:{state:'affiliated',factionId:'neon_wraith',effectiveAt:time,membershipRef:'local-fixture',source:'native'}},evidenceRefs:records.map(e=>e.evidenceId)});
  });
  const staging = {}, production = {};
  for (const key of ['cluster','database','credentialPrincipal','workerService']) { staging[key]=canary.digest('staging-'+key);production[key]=canary.digest('production-'+key); }
  const input = {revision:'a'.repeat(40),accounts:ids.map((userId,index)=>({userId,controlled:true,faction:index?null:'neon_wraith'})),events,evidence,isolation:{environment:'staging',api:'https://cyberdope-api-staging.onrender.com',frontend:'https://cyberdope-staging.vercel.app',observedAt:now.toISOString(),evidenceReviewed:true,staging,production,crossEnvironmentAccessDenied:true,activeWorkers:0,apiShadowWorkerEnabled:false,schedulerEnabled:false,workerGatesDisabled:true}};
  const plan = canary.prepare(input,now);
  const before = Object.fromEntries(['outbox','events','evidence','decisions','contributions','projections','leases','operations'].map(n=>[n,[]]));
  before.outbox = events.map(e=>({eventId:e.eventId,status:'pending',attempts:0,event:e,evidence:e.evidenceRefs}));
  const after = structuredClone(before);
  after.outbox.forEach(r=>{r.status='processed';r.attempts=1;r.lockedAt=null;});
  after.events = events.map(e=>({eventId:e.eventId,canonicalPayload:e}));
  after.evidence = evidence;
  after.decisions = events.map(e=>({eventId:e.eventId,policyId:policy.policyId,policyVersion:policy.version,policyArtifactDigest:policy.artifactDigest}));
  after.contributions = events.map(e=>({eventId:e.eventId}));
  const { qualifyLedger } = require('../progression/qualification'), { project } = require('../progression/projection');
  const context = {evidenceByRef:Object.fromEntries(evidence.map(e=>[e.evidenceId,e]))};
  const decisions = qualifyLedger(events,policy.qualification,context);
  const replay = project(events,decisions,policy.qualification,context);
  replay.effects = Object.fromEntries(decisions.map(d => [d.eventId,{decisions:canary.digest(d),contributions:canary.digest(d.contributionResult)}]));
  after.decisions.forEach(r => r.canonicalPayload = decisions.find(d => d.eventId === r.eventId));
  after.contributions.forEach(r => r.canonicalPayload = decisions.find(d => d.eventId === r.eventId).contributionResult);
  for (const scope of ['personal','faction']) for (const [subjectId,checkpoint] of Object.entries(replay[scope])) after.projections.push({scope,subjectId,projectionContextId:replay.projectionContext.projectionContextId,checkpoint:structuredClone(checkpoint),rebuiltAt:now.toISOString()});
  const health = {durationMs:100,rssBytes:1000,activeWorkers:1,schedulerEnabled:false,failedRetries:0,trustEvidenceVerified:true};
  return {input,plan,before,after,replay,health,decisions};
}
test('controlled member/Unaffiliated simulation qualifies, reconciles and replays idempotently',()=>{
  const f=fixture();assert.equal(canary.assess(f.plan,f.before,f.after,f.replay,f.health).status,'PASS');
  assert.ok(f.replay.personal[ids[0]].contribution>0);assert.ok(f.replay.personal[ids[1]].contribution>0);assert.deepEqual(Object.keys(f.replay.faction),['neon_wraith']);
  const {qualifyLedger}=require('../progression/qualification'),{project}=require('../progression/projection');
  const context={evidenceByRef:Object.fromEntries(f.input.evidence.map(e=>[e.evidenceId,e]))};
  const replayAgain=project(f.input.events,qualifyLedger(f.input.events,policy.qualification,context),policy.qualification,context);
  const {effects,...canonicalReplay}=f.replay;assert.deepEqual(replayAgain,canonicalReplay);
  assert.equal(canary.prepare(f.input,now).planDigest,f.plan.planDigest);
});
test('shared, unknown, stale isolation and competing workers fail closed',()=>{
  const f=fixture();
  for(const mutate of [i=>delete i.isolation,i=>i.isolation.staging.database=i.isolation.production.database,i=>i.isolation.observedAt='2020-01-01',i=>i.isolation.activeWorkers=1,i=>i.isolation.apiShadowWorkerEnabled=true,i=>i.isolation.crossEnvironmentAccessDenied=false]) {const i=structuredClone(f.input);mutate(i);assert.throws(()=>canary.prepare(i,now));}
});
test('missing trust evidence, oversized scope and duplicate events block preparation',()=>{
  const f=fixture();for(const mutate of [i=>i.evidence=[],i=>i.events.push(i.events[0]),i=>i.events=Array(7).fill(i.events[0]),i=>i.accounts[0].controlled=false]){const i=structuredClone(f.input);mutate(i);assert.throws(()=>canary.prepare(i,now));}
});
test('drift, duplicates, failed retries, unexpected writes and excessive load stop acceptance',()=>{
  for(const mutate of [f=>f.after.events.push(f.after.events[0]),f=>f.after.projections[0].checkpoint.contribution+=1,f=>f.after.outbox[0].status='failed',f=>f.after.outbox[0].attempts=3,f=>f.after.operations.push({_id:'unexpected'}),f=>f.health.durationMs=15001,f=>f.health.trustEvidenceVerified=false,f=>f.after.decisions[0].policyArtifactDigest='wrong',f=>f.after.contributions[0].canonicalPayload={personal:999999},f=>f.after.evidence=[]]) {const f=fixture();mutate(f);assert.equal(canary.assess(f.plan,f.before,f.after,f.replay,f.health).status,'STOP');}
});
test('out-of-scope and immutable edits are detected; rollback never performs writes',()=>{
  const f=fixture();f.before.events.push({eventId:'outside',canonicalPayload:{x:1}});f.after.events.push({eventId:'outside',canonicalPayload:{x:2}});
  const r=canary.assess(f.plan,f.before,f.after,f.replay,f.health);assert.ok(r.reasons.includes('UNEXPECTED_WRITE'));assert.ok(r.reasons.includes('IMMUTABLE_RECORD_CHANGED'));
  const rollback=canary.rollback(f.plan);assert.equal(rollback.automaticWrites,false);assert.equal(rollback.activation,'NOT_AUTHORIZED');
  const tampered=structuredClone(f.plan);tampered.eventIds=[];assert.throws(()=>canary.rollback(tampered),/PLAN_CHANGED/);
});
test('trusted fraud evidence rejects manipulated activity without changing scoring',()=>{
  const f=fixture(), original=f.input.evidence.find(e=>e.type==='fraud_trust');
  const blocked=canonicalEvidence({...original,evidenceId:undefined,evidenceDigest:undefined,body:{detectorVersion:original.body.detectorVersion,signals:{sybilConfidence:1}}});
  const events=f.input.events.map(e=>canonicalEvent({...e,evidenceRefs:e.evidenceRefs.map(ref=>ref===original.evidenceId?blocked.evidenceId:ref)}));
  const evidence=f.input.evidence.map(e=>e.evidenceId===original.evidenceId?blocked:e);
  const {qualifyLedger}=require('../progression/qualification');
  const decisions=qualifyLedger(events,policy.qualification,{evidenceByRef:Object.fromEntries(evidence.map(e=>[e.evidenceId,e]))});
  assert.equal(decisions.find(d=>d.eventId===events[0].eventId).state,'rejected');
  assert.equal(decisions.find(d=>d.eventId===events[0].eventId).contributionResult.personal,0);
  assert.equal(decisions.find(d=>d.eventId===events[1].eventId).state,'qualified');
  const forged=canonicalEvidence({...blocked,evidenceId:undefined,evidenceDigest:undefined,producer:'browser'});
  const input=structuredClone(f.input);input.evidence=input.evidence.map(e=>e.evidenceId===original.evidenceId?forged:e);input.events=input.events.map(e=>canonicalEvent({...e,evidenceRefs:e.evidenceRefs.map(ref=>ref===original.evidenceId?forged.evidenceId:ref)}));
  assert.throws(()=>canary.prepare(input,now),/PRODUCER_UNAUTHORIZED/);
});
