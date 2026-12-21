'use strict';

function resolvePublishState(body) {
  const scheduledFor = body.scheduledFor ? new Date(body.scheduledFor) : null;
  if (body.scheduleStatus === 'cancelled') {
    const draft = body.status === 'draft';
    return {
      status: draft ? 'draft' : 'published',
      scheduleStatus: 'cancelled',
      scheduledFor: null,
      isPublished: !draft,
      publishNow: !draft,
    };
  }
  const wantsSchedule =
    scheduledFor && !Number.isNaN(scheduledFor.getTime()) && scheduledFor.getTime() > Date.now();
  if (wantsSchedule) {
    return {
      status: 'draft',
      scheduleStatus: 'scheduled',
      scheduledFor,
      isPublished: false,
      publishNow: false,
    };
  }
  if (body.status === 'draft') {
    return {
      status: 'draft',
      scheduleStatus: 'none',
      scheduledFor: null,
      isPublished: false,
      publishNow: false,
    };
  }
  if (body.status === 'archived') {
    return {
      status: 'archived',
      scheduleStatus: 'none',
      scheduledFor: null,
      isPublished: false,
      publishNow: false,
    };
  }
  return {
    status: 'published',
    scheduleStatus: 'none',
    scheduledFor: null,
    isPublished: true,
    publishNow: true,
  };
}

module.exports = { resolvePublishState };