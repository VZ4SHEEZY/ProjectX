'use strict';

class InferenceQueue {
  constructor({ concurrency = 2, maxPerMinute = 30 } = {}) {
    this.concurrency = Math.max(1, concurrency);
    this.maxPerMinute = Math.max(1, maxPerMinute);
    this.active = 0;
    this.queue = [];
    this.minuteWindow = [];
  }

  _pruneWindow(now) {
    const cutoff = now - 60_000;
    this.minuteWindow = this.minuteWindow.filter(ts => ts > cutoff);
  }

  async enqueue(task) {
    const now = Date.now();
    this._pruneWindow(now);
    if (this.minuteWindow.length >= this.maxPerMinute) throw new Error('INFERENCE_RATE_LIMIT');
    return new Promise((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this._drain();
    });
  }

  _drain() {
    while (this.active < this.concurrency && this.queue.length) {
      const { task, resolve, reject } = this.queue.shift();
      this.active += 1;
      this.minuteWindow.push(Date.now());
      Promise.resolve()
        .then(task)
        .then(resolve, reject)
        .finally(() => {
          this.active -= 1;
          this._drain();
        });
    }
  }

  snapshot() {
    return { active: this.active, queued: this.queue.length, minuteCount: this.minuteWindow.length };
  }
}

let shared;
function getInferenceQueue(config) {
  if (!shared) {
    shared = new InferenceQueue({
      concurrency: config.inferenceConcurrency,
      maxPerMinute: config.inferenceMaxPerMinute,
    });
  }
  return shared;
}

function resetInferenceQueueForTests() {
  shared = null;
}

module.exports = { InferenceQueue, getInferenceQueue, resetInferenceQueueForTests };