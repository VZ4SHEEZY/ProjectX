const cloudinary = require('cloudinary').v2;
const Asset = require('../models/MediaAsset');
const { isConfigured } = require('./mediaStorage');
const error = (code, status = 503) => Object.assign(new Error(code), { status, code });
const pathFor = asset => `/api/upload/assets/${asset._id}`;
async function upload(buffer, options, owner, kind) {
  if (!isConfigured()) throw error('MEDIA_STORAGE_UNAVAILABLE');
  let result;
  const publicId = require('node:crypto').randomUUID();
  const attemptedId = `${options.folder}/${publicId}`;
  try {
    result = await new Promise((resolve, reject) => {
      let stream;
      const timer = setTimeout(() => { stream?.destroy?.(); reject(error('MEDIA_UPLOAD_TIMEOUT')); }, 20000);
      const finish = (e, data) => { clearTimeout(timer); e ? reject(e) : resolve(data); };
      try { stream = cloudinary.uploader.upload_stream({ ...options, public_id: publicId, type: 'authenticated', timeout: 15000 }, finish); stream.on?.('error', finish); stream.end(buffer); }
      catch (e) { finish(e); }
    });
    if (!result?.public_id || !result?.secure_url) throw error('MEDIA_STORAGE_INVALID_RESPONSE');
    const asset = await Asset.create({ owner, kind, publicId: result.public_id, resourceType: options.resource_type });
    return { ...result, secure_url: pathFor(asset), asset };
  } catch (e) {
    if (result?.public_id || attemptedId) {
      try { await cloudinary.uploader.destroy(result?.public_id || attemptedId, { resource_type: options.resource_type, type: 'authenticated', invalidate: true }); } catch {}
    }
    throw error(e.code === 'MEDIA_STORAGE_UNAVAILABLE' ? e.code : 'MEDIA_UPLOAD_FAILED');
  }
}
async function remove(asset) {
  await Asset.updateOne({ _id: asset._id }, { status: 'deleting' });
  if (!isConfigured()) throw error('MEDIA_STORAGE_UNAVAILABLE');
  try {
    const result = await cloudinary.uploader.destroy(asset.publicId, { resource_type: asset.resourceType, type: 'authenticated', invalidate: true });
    if (!['ok','not found'].includes(result?.result)) throw error('MEDIA_DELETE_FAILED');
    await Asset.updateOne({ _id: asset._id }, { status: 'deleted' });
  } catch { throw error('MEDIA_DELETE_FAILED'); }
}
function canonicalPath(url) {
  if (!url) return url;
  try { const parsed = new URL(url, 'https://internal.invalid'); if (/^\/api\/upload\/(assets|video|image)\//.test(parsed.pathname)) return parsed.pathname; } catch {}
  return url;
}
async function bind(url, owner, post, session) {
  url = canonicalPath(url);
  const gridRef = /^\/api\/upload\/(video|image)\/([a-f0-9]{24})$/.exec(url || '');
  if (gridRef) {
    const file = await require('../utils/gridfs').getFileInfo(new (require('mongoose').Types.ObjectId)(gridRef[2]));
    if (String(file.metadata?.userId) !== String(owner)) throw error('MEDIA_REFERENCE_UNAUTHORIZED',403);
    if (await require('../models/Post').exists({ mediaUrl: url, _id: { $ne: post } }).session(session)) throw error('MEDIA_ALREADY_BOUND',409);
    return;
  }
  if (!url?.startsWith('/api/upload/assets/')) return;
  const id = url.split('/')[4];
  if (!/^[a-f0-9]{24}$/.test(id)) throw error('INVALID_MEDIA_REFERENCE', 400);
  const asset = await Asset.findOneAndUpdate({ _id: id, owner, status: 'ready', post: null }, { post }, { session, new: true });
  if (!asset) throw error('MEDIA_REFERENCE_UNAUTHORIZED', 403);
}
async function removeForPost(post) {
  const match = /^\/api\/upload\/(video|image)\/([a-f0-9]{24})$/.exec(post.mediaUrl || '');
  if (match) {
    const grid = require('../utils/gridfs'), id = new (require('mongoose').Types.ObjectId)(match[2]);
    try { const file = await grid.getFileInfo(id); if (String(file.metadata?.userId) !== String(post.author)) throw error('MEDIA_REFERENCE_UNAUTHORIZED',403); await grid.deleteFromGridFS(id); }
    catch (e) { if (e.message !== 'File not found') throw e; }
    return;
  }
  if (!post.mediaUrl?.startsWith('/api/upload/assets/')) return;
  for (const asset of await Asset.find({ post: post._id, status: { $ne: 'deleted' } }).select('+publicId')) {
    if (String(asset.owner) !== String(post.author)) throw error('MEDIA_REFERENCE_UNAUTHORIZED', 403);
    await remove(asset);
  }
}
module.exports = { upload, remove, bind, pathFor, error, removeForPost, canonicalPath };
