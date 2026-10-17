'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const roles = require('../../deployment/staging/atlas-roles.json');
const media = require('../../deployment/staging/media-isolation.json');
const persistence = require('../progression/persistence/service');
const policy = require('../progression/policies/release-3-production-candidate-v1');
const { withProgressionOutbox } = require('../progression/runtime/outbox');
const { processNext } = require('../progression/runtime/worker');
const User = require('../models/User');
const Post = require('../models/Post');
const Outbox = require('../models/ProgressionOutbox');
const Membership = require('../models/FactionMembership');
const Operation = require('../models/ProgressionOperation');
const { runtimeMongoOptions } = require('../config/runtimeDatabase');
const DB = 'cyberdope_staging';
let mongo, uri, root, eventId;
const password = crypto.randomBytes(32).toString('hex');
const connect = (user, authSource = DB) => mongoose.connect(uri, { user, pass: password, authSource, ...runtimeMongoOptions({ NODE_ENV: 'staging' }) });
const denied = operation => assert.rejects(operation, error => error.code === 13);
test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, auth: { enable: true, customRootName: 'local-role-root', customRootPwd: password } }, binary: { version: '7.0.14' } });
  uri = mongo.getUri(DB);
  assert.match(uri, /^mongodb:\/\/(127\.0\.0\.1|localhost):/);
  await connect('local-role-root','admin');
  root = mongoose.connection.getClient();
  for (const file of ['004-release-3b-shadow-foundation','005-release-3c-shadow-ingestion','007-release-3x-live-pipeline']) await require('../migrations/'+file).applyMigration();
  await persistence.appendPolicy(policy.artifact);
  // Pre-created schema is a deployment prerequisite of strict runtime roles.
  const db = mongoose.connection.db;
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name));
  const names = new Set(roles.roles.flatMap(r => r.actions.flatMap(a => a.resources.map(resource => resource.collection))));
  for (const name of names) if (!existing.has(name)) await db.createCollection(name);
  await Membership.createCollection(); await Operation.createCollection();
  await db.collection('files.files').createIndex({filename:1,uploadDate:1});
  await db.collection('files.chunks').createIndex({files_id:1,n:1},{unique:true});
  for (const role of roles.roles) {
    const privileges = role.actions.flatMap(a => a.resources.map(r => ({ resource: {db:r.db,collection:r.collection}, actions:[{FIND:'find',INSERT:'insert',UPDATE:'update',REMOVE:'remove',LIST_INDEXES:'listIndexes'}[a.action]] })));
    await db.command({ createRole: role.roleName, privileges, roles: [] });
  }
  await db.command({createUser:'api',pwd:password,roles:[roles.roles[0].roleName]});
  await db.command({createUser:'worker',pwd:password,roles:[roles.roles[1].roleName]});
  await mongoose.disconnect();
});
test.after(async () => { await mongoose.disconnect(); if(mongo)await mongo.stop(); });
test('review-only specifications restrict credentials, namespaces, storage and gates', () => {
  assert.equal(roles.apply,false);assert.equal(media.apply,false);
  assert.equal(roles.target.atlasProjectId,null);
  assert.equal(media.targets.vercelProjectId,null);
  assert.equal(media.provider.approvedStagingCloudName,null);
  for(const role of roles.roles) {
    assert.deepEqual(role.inheritedRoles,[]);
    for(const action of role.actions) {
      assert.ok(['FIND','INSERT','UPDATE','REMOVE','LIST_INDEXES'].includes(action.action));
      for(const resource of action.resources) {assert.equal(resource.db,DB);assert.equal(resource.cluster,false);assert.ok(resource.collection);}
    }
  }
  assert.notEqual(media.secretBindings.apiOnly.MONGODB_URI,media.secretBindings.workerOnly.MONGODB_URI);
  for(const k of ['PROGRESSION_OPERATIONS_ENABLED','PROGRESSION_SHADOW_WORKER_ENABLED','PROGRESSION_LIVE_PIPELINE_ENABLED','PROGRESSION_REBUILD_SCHEDULER_ENABLED','PAYMENT_EXECUTION_ENABLED'])assert.equal(media.apiEnvironment[k],'false');
  for(const k of ['PROGRESSION_OPERATIONS_ENABLED','PROGRESSION_SHADOW_WORKER_ENABLED','PROGRESSION_LIVE_PIPELINE_ENABLED','PROGRESSION_REBUILD_SCHEDULER_ENABLED'])assert.equal(media.workerEnvironment[k],'false');
  assert.equal(media.workerEnvironment.PROGRESSION_PROCESSING_MODE,'bounded');
  assert.equal(media.workerEnvironment.PROGRESSION_BOUNDED_EVENT_IDS,'');
  assert.equal(media.constraints.restrictedMediaEnabled,false);
  assert.equal(media.provider.frontendReceivesStorageCredentials,false);
  assert.equal(media.provider.workerReceivesStorageCredentials,false);
});
test('API role commits real post/outbox activity but cannot mutate scores or immutable ledger', async () => {
  await connect('api');
  const user = await User.create({username:'role-test',email:'role@example.invalid',password:'local-only-password',faction:'Unaffiliated'});
  const postId = new mongoose.Types.ObjectId();
  await withProgressionOutbox(async ({ session, enqueue }) => {
    await Post.create([{_id:postId,author:user._id,type:'text',content:'Local authenticated role acceptance'}],{session});
    const item = await enqueue({principal:'user',eventType:'creation.published',activityClass:'CREATE',actorId:user._id,beneficiaryId:user._id,occurredAt:new Date(),object:{type:'post',id:String(postId)},source:{objectType:'post',objectId:postId,transition:'created',version:'1'}});
    eventId = item.eventId;
  });
  assert.equal(await Outbox.countDocuments({eventId}),1);
  const db=mongoose.connection.db;
  await denied(db.collection('progression_outbox').updateOne({eventId},{$set:{status:'processed'}}));
  await denied(db.collection('progression_activity_events').insertOne({eventId:'forged'}));
  await denied(db.collection('verificationassertions').insertOne({verified:true}));
  await denied(db.collection('progression_projections').updateOne({},{$set:{checkpoint:{contribution:99999}}}));
  await denied(db.command({createRole:'forged-role',privileges:[],roles:[]}));
  const { GridFSBucket } = require('mongodb');
  const bucket = new GridFSBucket(db,{bucketName:'files'});
  const upload = bucket.openUploadStream('local-sfw.png');
  await new Promise((resolve,reject)=>{upload.on('finish',resolve);upload.on('error',reject);upload.end(Buffer.from('local-disposable-content'));});
  const chunks=[];for await(const chunk of bucket.openDownloadStream(upload.id))chunks.push(chunk);
  assert.equal(Buffer.concat(chunks).toString(),'local-disposable-content');
  await bucket.delete(upload.id);
  assert.equal(await db.collection('files.files').countDocuments({_id:upload.id}),0);
  await denied(mongoose.connection.getClient().db('outside_staging').collection('users').findOne({}));
  await mongoose.disconnect();
});
test('worker role advances the bounded canonical pipeline but cannot rewrite policy, ledger or users', async () => {
  await connect('worker');
  const result = await processNext({policyIdentity:{policyId:policy.policyId,version:policy.version,artifactDigest:policy.artifactDigest},processingScope:{mode:'bounded',eventIds:[eventId]}});
  assert.equal(result?.status,'processed',result?.error?.message);
  assert.ok(result.advancement.personal.contribution>0);
  assert.equal(result.advancement.faction,null);
  const db=mongoose.connection.db;
  await denied(db.collection('progression_activity_events').deleteOne({eventId}));
  await denied(db.collection('progression_qualification_decisions').updateOne({eventId},{$set:{state:'qualified'}}));
  await denied(db.collection('progression_policy_artifacts').insertOne({artifactDigest:'forged'}));
  await denied(db.collection('users').updateOne({},{$set:{isAdmin:true}}));
  await denied(db.collection('outrider_agent_memories').findOne({}));
  await denied(db.command({dropDatabase:1}));
  await mongoose.disconnect();
});

test('strict bootstrap applies only to staging and leaves production/default options unchanged',()=>{
  assert.deepEqual(runtimeMongoOptions({NODE_ENV:'staging'}),{serverSelectionTimeoutMS:10000,autoCreate:false,autoIndex:false});
  for(const env of [{NODE_ENV:'production'},{NODE_ENV:'test'},{}])assert.deepEqual(runtimeMongoOptions(env),{serverSelectionTimeoutMS:10000});
});
