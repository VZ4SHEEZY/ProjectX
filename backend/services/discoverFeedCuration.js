'use strict';

/** Tag applied to disposable participation E2E posts (and matching content heuristics). */
const QA_AUTOMATION_TAG = 'qa_automation';
const QA_PARTICIPATION_TAG = 'qa_participation';

function isQaAutomationPost(post) {
  if (!post || typeof post !== 'object') return false;
  const tags = Array.isArray(post.tags) ? post.tags : [];
  if (tags.includes(QA_AUTOMATION_TAG) || tags.includes(QA_PARTICIPATION_TAG)) return true;
  const text = `${post.content || ''} ${post.description || ''} ${post.title || ''}`.trim();
  if (/^Staging participation qa_part_/i.test(text)) return true;
  if (/Staging participation qa_part_/i.test(text)) return true;
  return false;
}

function hasDiscoverMedia(post) {
  const url = String(post.mediaUrl || '');
  if (!url) return false;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return true;
  if (/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url)) return true;
  if (url.includes('gtv-videos-bucket/sample/')) return true;
  if (url.includes('picsum.photos') || url.includes('unsplash.com')) return true;
  return post.type === 'image' || post.type === 'video';
}

function isStagingDemoPost(post) {
  const tags = Array.isArray(post.tags) ? post.tags : [];
  return tags.some(t => String(t).startsWith('demo_dataset'))
    || post.isStagingDemo === true;
}

function prioritizeDiscoverFeedPosts(posts) {
  const eligible = posts.filter(p => !isQaAutomationPost(p) && !isRecruitmentNoisePost(p));
  const withMedia = eligible.filter(hasDiscoverMedia);
  const rest = eligible.filter(p => !hasDiscoverMedia(p));
  const byDemoThenRecency = (a, b) => {
    const demoDelta = Number(isStagingDemoPost(b)) - Number(isStagingDemoPost(a));
    if (demoDelta !== 0) return demoDelta;
    const at = new Date(a.createdAt || 0).getTime();
    const bt = new Date(b.createdAt || 0).getTime();
    return bt - at;
  };
  withMedia.sort(byDemoThenRecency);
  rest.sort(byDemoThenRecency);
  return [...withMedia, ...rest];
}

function discoverSurfaceMongoExclusions() {
  return {
    $nor: [
      { tags: QA_AUTOMATION_TAG },
      { tags: QA_PARTICIPATION_TAG },
      { content: /^Staging participation qa_part_/i },
    ],
  };
}

function isRecruitmentNoisePost(post) {
  const tags = Array.isArray(post.tags) ? post.tags : [];
  if (tags.some(t => String(t).startsWith('faction_recruitment'))) return true;
  if (tags.some(t => String(t).startsWith('frec_'))) return true;
  return false;
}

function maybeTagQaAutomation(content, tags = []) {
  const next = Array.isArray(tags) ? [...tags] : [];
  if (process.env.NODE_ENV === 'production') return next;
  const text = String(content || '');
  if (/^Staging participation qa_part_/i.test(text) || /Staging participation qa_part_/i.test(text)) {
    if (!next.includes(QA_AUTOMATION_TAG)) next.push(QA_AUTOMATION_TAG);
    if (!next.includes(QA_PARTICIPATION_TAG)) next.push(QA_PARTICIPATION_TAG);
  }
  return next;
}

module.exports = {
  QA_AUTOMATION_TAG,
  isQaAutomationPost,
  hasDiscoverMedia,
  discoverSurfaceMongoExclusions,
  prioritizeDiscoverFeedPosts,
  maybeTagQaAutomation,
};