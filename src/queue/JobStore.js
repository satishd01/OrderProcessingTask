'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const config = require('../config');
const logger = require('../logger/logger');

const STATUS = {
  PENDING:   'PENDING',
  RUNNING:   'RUNNING',
  COMPLETED: 'COMPLETED',
  FAILED:    'FAILED',
  RETRIED:   'RETRIED',
  CANCELLED: 'CANCELLED',
};

class JobStore {
  constructor() {
    this._jobs    = new Map();
    this._seenIds = new Set();
  }

  generateId(type, payload) {
    return crypto
      .createHash('sha256')
      .update(type + JSON.stringify(payload))
      .digest('hex')
      .slice(0, 16);
  }

  isDuplicate(jobId) {
    return this._seenIds.has(jobId);
  }

  create({ type, payload, priority = 'LOW', delay = 0, maxAttempts }) {
    const jobId = this.generateId(type, payload);

    if (this.isDuplicate(jobId)) {
      logger.warn('DUPLICATE_SKIPPED', { jobId, type });
      return null;
    }

    const job = {
      jobId,
      type,
      payload,
      priority,
      status:      STATUS.PENDING,
      attempts:    0,
      maxAttempts: maxAttempts ?? config.retryCount,
      delay,
      runAt:       delay > 0 ? Date.now() + delay : null,
      createdAt:   new Date().toISOString(),
      startedAt:   null,
      completedAt: null,
      error:       null,
      result:      null,
    };

    this._jobs.set(jobId, job);
    this._seenIds.add(jobId);
    return job;
  }

  update(jobId, fields) {
    const job = this._jobs.get(jobId);
    if (!job) return null;
    Object.assign(job, fields);
    return job;
  }

  get(jobId) {
    return this._jobs.get(jobId) || null;
  }

  getAll(filterStatus = null) {
    const jobs = Array.from(this._jobs.values());
    if (filterStatus) return jobs.filter(j => j.status === filterStatus);
    return jobs;
  }

  metrics() {
    const jobs = Array.from(this._jobs.values());
    const completedJobs = jobs.filter(j => j.status === STATUS.COMPLETED && j.startedAt && j.completedAt);
    const avgProcessingTimeMs = completedJobs.length
      ? Math.round(
          completedJobs.reduce((sum, j) =>
            sum + (new Date(j.completedAt) - new Date(j.startedAt)), 0
          ) / completedJobs.length
        )
      : 0;

    return {
      pending:              jobs.filter(j => j.status === STATUS.PENDING).length,
      running:              jobs.filter(j => j.status === STATUS.RUNNING).length,
      completed:            jobs.filter(j => j.status === STATUS.COMPLETED).length,
      failed:               jobs.filter(j => j.status === STATUS.FAILED).length,
      retried:              jobs.filter(j => j.status === STATUS.RETRIED).length,
      cancelled:            jobs.filter(j => j.status === STATUS.CANCELLED).length,
      avgProcessingTimeMs,
    };
  }

  persist(queueSnapshot) {
    try {
      const state = {
        jobs:    Array.from(this._jobs.entries()),
        seenIds: Array.from(this._seenIds),
        queue:   queueSnapshot,
        savedAt: new Date().toISOString(),
      };
      fs.writeFileSync(config.persistenceFile, JSON.stringify(state, null, 2));
      logger.info('PERSIST_SUCCESS', { file: config.persistenceFile, jobCount: this._jobs.size });
    } catch (err) {
      logger.error('PERSIST_FAILED', { error: err.message });
    }
  }

  restore() {
    try {
      if (!fs.existsSync(config.persistenceFile)) return null;
      const raw   = fs.readFileSync(config.persistenceFile, 'utf8');
      const state = JSON.parse(raw);

      this._jobs    = new Map(state.jobs || []);
      this._seenIds = new Set(state.seenIds || []);

      for (const [, job] of this._jobs) {
        if (job.status === STATUS.RUNNING) {
          job.status = STATUS.PENDING;
        }
      }

      logger.info('RESTORE_SUCCESS', { jobCount: this._jobs.size });
      return state.queue || null;
    } catch (err) {
      logger.warn('RESTORE_FAILED', { error: err.message });
      return null;
    }
  }
}

module.exports = { JobStore: new JobStore(), STATUS };
