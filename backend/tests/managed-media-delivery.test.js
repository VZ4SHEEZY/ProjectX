const test = require('node:test'), assert = require('node:assert/strict');
const express = require('express'), request = require('supertest'), jwt = require('jsonwebtoken'), mongoose = require('mongoose');
const { Readable } = require('node:stream');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
process.env.JWT_SECRET = 'managed-media-test';
for (const key of ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET']) process.env[key] = 'disposable-test';
const cloud = require('cloudinary').v2, axios = require('axios');
const User = require('../models/User'), Post = require('../models/Post'), Asset = require('../models/MediaAsset');
const grid = require('../utils/gridfs');
const app = express(); app.use(express.json()); app.use('/api/upload', require('../routes/upload')); app.use('/api/upload', require('../routes/upload-gridfs')); app.use('/api/posts', require('../routes/posts'));
let db, writes, deletes, reads;
const originals = { upload: cloud.uploader.upload_stream, destroy: cloud.uploader.destroy, get: axios.get };
const auth = u => ({ Authorization: 'Bearer '+jwt.sign({ userId: String(u._id) }, process.env.JWT_SECRET) });
const user = (name = 'owner', extra = {}) => User.create({ username:name,email:name+'@example.invalid',password:'disposable-password',faction:'Unaffiliated',...extra });
const upload = (u, kind = 'video', fields = {}) => { let q=request(app).post('/api/upload/'+kind).set(auth(u)); for(const [k,v] of Object.entries(fields))q=q.field(k,v); return q.attach(kind.split('-')[0],Buffer.from('sample-bytes'),{filename:'sample',contentType:kind.includes('video')?'video/mp4':'image/png'}); };
test.before(async()=>{db=await MongoMemoryReplSet.create({replSet:{count:1},binary:{version:'7.0.14'}});await mongoose.connect(db.getUri());grid.initGridFS(mongoose.connection);});
test.after(async()=>{cloud.uploader.upload_stream=originals.upload;cloud.uploader.destroy=originals.destroy;axios.get=originals.get;await mongoose.disconnect();await db.stop();});
test.beforeEach(async()=>{await mongoose.connection.dropDatabase();writes=[];deletes=[];reads=[];process.env.CLOUDINARY_API_SECRET='disposable-test';
 cloud.uploader.upload_stream=(options,done)=>({end:()=>{writes.push(options);done(null,{public_id:'cyberdope/sample'+writes.length,secure_url:'https://res.cloudinary.com/disposable-test/video/authenticated/SECRET/sample.mp4',duration:1});}});
 cloud.uploader.destroy=async(id,options)=>{deletes.push({id,options});return {result:'ok'};};
 axios.get=async(url,options)=>{reads.push({url,options});return {status:200,headers:{'content-type':'video/mp4','content-length':'12'},data:Readable.from([Buffer.from('sample-bytes')])};};
});
test('Cloudinary stores authenticated assets and proxies authorized bytes without issuing CDN signatures',async()=>{
 const u=await user(),r=await upload(u);assert.equal(r.status,201,JSON.stringify(r.body));assert.equal(writes[0].type,'authenticated');assert.doesNotMatch(JSON.stringify(r.body),/SECRET|res.cloudinary|cyberdope\/sample/);
 const get=await request(app).get(r.body.data.url);assert.equal(get.status,200);assert.equal(get.headers['cache-control'],'private, no-store');assert.equal(get.headers.location,undefined);assert.equal(reads[0].options.maxRedirects,0);
 const thumb=await request(app).get(r.body.data.thumbnailUrl);assert.equal(thumb.status,200);assert.match(reads[1].url,/so_0/);assert.match(reads[1].url,/authenticated/);
});
test('private post and restricted legacy flags deny delivery before any provider read',async()=>{
 const u=await user(),v=await user('viewer');const r=await upload(u);await User.updateOne({_id:u._id},{profilePrivacy:'private'});
 assert.equal((await request(app).get(r.body.data.url)).status,403);assert.equal((await request(app).get(r.body.data.thumbnailUrl).set(auth(v))).status,403);assert.equal(reads.length,0);
 assert.equal((await request(app).get(r.body.data.url).set(auth(u))).status,200);
 await Post.updateOne({_id:r.body.data.post._id},{isNSFW:true});await User.updateOne({_id:u._id},{isAgeVerified:true});assert.equal((await request(app).get(r.body.data.url).set(auth(u))).status,403);
});
test('image references are owner-only until bound, and another user cannot publish them',async()=>{
 const u=await user(),v=await user('viewer');const r=await upload(u,'image');assert.equal(r.status,200);
 assert.equal((await request(app).get(r.body.data.url)).status,403);
 assert.equal((await request(app).post('/api/posts').set(auth(v)).send({type:'image',mediaUrl:r.body.data.url})).status,403);assert.equal(await Post.countDocuments(),0);
 const posted=await request(app).post('/api/posts').set(auth(u)).send({type:'image',mediaUrl:'https://api.example.invalid'+r.body.data.url});assert.equal(posted.status,201);assert.equal((await request(app).get(r.body.data.url)).status,200);
});
test('missing credentials and failed uploads return no reference or persistent post',async()=>{
 const u=await user();delete process.env.CLOUDINARY_API_SECRET;let r=await upload(u);assert.equal(r.status,503);assert.equal(writes.length,0);assert.equal(await Asset.countDocuments(),0);
 process.env.CLOUDINARY_API_SECRET='disposable-test';cloud.uploader.upload_stream=(_,done)=>({end:()=>done(new Error('SECRET provider error'))});r=await upload(u);assert.equal(r.status,503);assert.doesNotMatch(JSON.stringify(r.body),/SECRET/);assert.equal(await Post.countDocuments(),0);
});
test('failed post persistence compensates provider storage and leaves no accessible asset',async()=>{
 const u=await user();const r=await upload(u,'video',{title:'x'.repeat(201)});assert.equal(r.status,500);assert.equal(deletes.length,1);assert.equal(await Post.countDocuments(),0);const a=await Asset.findOne();assert.equal(a.status,'deleted');assert.equal((await request(app).get('/api/upload/assets/'+a._id).set(auth(u))).status,404);
});
test('deletion is owner-only and failed provider deletion keeps delivery closed with retry',async()=>{
 const u=await user(),v=await user('viewer'),r=await upload(u);
 assert.equal((await request(app).delete(r.body.data.url).set(auth(v))).status,403);assert.equal(deletes.length,0);
 delete process.env.CLOUDINARY_API_SECRET;assert.equal((await request(app).delete(r.body.data.url).set(auth(u))).status,503);
 process.env.CLOUDINARY_API_SECRET='disposable-test';assert.equal((await request(app).get(r.body.data.url).set(auth(u))).status,404);
 cloud.uploader.destroy=async()=>({result:'error'});assert.equal((await request(app).delete(r.body.data.url).set(auth(u))).status,503);assert.equal((await request(app).get(r.body.data.url)).status,404);
 cloud.uploader.destroy=async()=>({result:'not found'});assert.equal((await request(app).delete(r.body.data.url).set(auth(u))).status,200);assert.equal((await request(app).delete(r.body.data.url).set(auth(u))).status,200);
});
test('post deletion removes its managed provider asset and access stays denied',async()=>{
 const u=await user(),r=await upload(u);assert.equal((await request(app).delete('/api/posts/'+r.body.data.post._id).set(auth(u))).status,200);assert.equal(deletes.length,1);assert.equal((await request(app).get(r.body.data.url)).status,404);
});
test('GridFS video supports ranges and image deletion denies deleted media',async()=>{
 const u=await user();const r=await upload(u,'video-gridfs');assert.equal(r.status,201);const partial=await request(app).get(r.body.data.url).set('Range','bytes=0-5');assert.equal(partial.status,206);assert.equal(partial.headers['content-range'],'bytes 0-5/12');assert.equal(partial.body.toString(),'sample');
 assert.equal((await request(app).get(r.body.data.url).set('Range','bytes=500-')).status,416);
 const image=await request(app).post('/api/upload/image-gridfs').set(auth(u)).attach('image',Buffer.from('image'),{filename:'image.png',contentType:'image/png'});assert.equal(image.status,201);assert.equal((await request(app).delete(image.body.data.url).set(auth(u))).status,200);assert.equal((await request(app).get(image.body.data.url)).status,404);
});

test('offline exposure inventory redacts identifiers and URLs and performs no live operations',()=>{
 const result=require('../scripts/media-exposure-inventory').inventory({users:[{_id:'owner',profilePrivacy:'private'}],posts:[{_id:'secret-id',author:'owner',isNSFW:true,mediaUrl:'https://res.cloudinary.com/private-cloud/video/upload/PRIVATE-ID.mp4'},{_id:'sfw',author:'other',mediaUrl:'/api/upload/assets/0123',isNSFW:false}]},'test-salt');
 assert.equal(result.riskCount,1);assert.equal(result.liveAccessPerformed,false);assert.equal(result.deletionPerformed,false);assert.doesNotMatch(JSON.stringify(result),/secret-id|PRIVATE-ID|private-cloud|https:\/\//);
});

test('new private voice media delivers only to sender/recipient and revokes on deletion', async()=>{
 const sender=await user(),recipient=await user('recipient'),stranger=await user('stranger');
 const stored=await require('../services/mediaStorage').storeVoiceAudio({buffer:Buffer.from('voice'),ownerId:sender._id,mimeType:'audio/webm',originalName:'voice.webm'});
 const Voice=require('../models/VoiceMessage');await Voice.create({sender:sender._id,recipient:recipient._id,audioUrl:stored.url,storageKey:stored.storageKey,duration:1});
 assert.equal((await request(app).get(stored.url)).status,403);assert.equal((await request(app).get(stored.url).set(auth(stranger))).status,403);
 assert.equal((await request(app).get(stored.url).set(auth(recipient))).status,200);
 await require('../services/mediaStorage').deleteVoiceAudio(stored.storageKey);assert.equal((await request(app).get(stored.url).set(auth(sender))).status,404);
});

test('another account cannot bind or deliver an orphaned GridFS file under a forged post',async()=>{
 const owner=await user(),attacker=await user('attacker');
 const uploaded=await upload(owner,'video-gridfs');assert.equal(uploaded.status,201);
 await Post.deleteMany({author:owner._id});
 const forged=await request(app).post('/api/posts').set(auth(attacker)).send({type:'video',mediaUrl:uploaded.body.data.url});assert.equal(forged.status,403);
 await Post.create({author:attacker._id,type:'video',mediaUrl:uploaded.body.data.url});
 assert.equal((await request(app).get(uploaded.body.data.url)).status,403);
});
