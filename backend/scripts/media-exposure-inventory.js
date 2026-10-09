// Offline metadata only: no database, provider, credential, network or deletion APIs.
const crypto = require('node:crypto');
function inventory(snapshot, salt = crypto.randomBytes(32).toString('hex')) {
  if (!Array.isArray(snapshot.posts) || !Array.isArray(snapshot.users)) throw new Error('Explicit posts/users metadata snapshot required');
  const users = new Map(snapshot.users.map(u => [String(u._id), u]));
  const risks = [];
  for (const post of snapshot.posts) {
    const owner = users.get(String(post.author?._id || post.author));
    const restricted = post.isNSFW === true;
    const gated = (post.visibility && post.visibility !== 'public') || (post.monetizationType && post.monetizationType !== 'free') || owner?.isPrivate || owner?.profilePrivacy && owner.profilePrivacy !== 'public';
    const urls = [post.mediaUrl, post.thumbnailUrl].filter(u => typeof u === 'string');
    const publicCdn = urls.some(u => /^https:\/\/res\.cloudinary\.com\//.test(u) && u.includes('/upload/'));
    const directCdn = urls.some(u => /^https:\/\/res\.cloudinary\.com\//.test(u));
    const legacyStatic = urls.some(u => u.startsWith('/uploads/'));
    if ((restricted || gated) && (directCdn || legacyStatic)) risks.push({ reference: crypto.createHash('sha256').update(salt+String(post._id)).digest('hex'), restricted, privateOrPaid: Boolean(gated), publicCdn, directCdn, legacyStatic, ownerUnknown: !owner });
  }
  return { inspectedMetadata: snapshot.posts.length, riskCount: risks.length, risks, liveAccessPerformed: false, contentRead: false, deletionPerformed: false, approvalRequired: true };
}
module.exports = { inventory };
if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error('Provide an explicitly approved offline metadata snapshot. Live inventory is not performed.'); process.exitCode=1; }
  else { try { const fs=require('node:fs'); if(fs.statSync(file).size > 32*1024*1024) throw new Error('Snapshot exceeds bounded size'); console.log(JSON.stringify(inventory(JSON.parse(fs.readFileSync(file,'utf8'))),null,2)); } catch { console.error('Offline metadata inventory failed; no content or provider action performed.'); process.exitCode=1; } }
}
