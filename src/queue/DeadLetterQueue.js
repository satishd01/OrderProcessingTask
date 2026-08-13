'use strict';

const logger = require('../logger/logger');

class DeadLetterQueue {
  constructor() {
    this._store = new Map();
  }

  push(job) {
    this._store.set(job.jobId, {
      ...job,
      movedToDeadLetterAt: new Date().toISOString(),
    });
    logger.warn('JOB_DEAD_LETTERED', { jobId: job.jobId, type: job.type, attempts: job.attempts });
  }

  list() {
    return Array.from(this._store.values());
  }

  get(jobId) {
    return this._store.get(jobId) || null;
  }

  remove(jobId) {
    this._store.delete(jobId);
  }

  size() {
    return this._store.size;
  }
}

module.exports = { DeadLetterQueue: new DeadLetterQueue() };
