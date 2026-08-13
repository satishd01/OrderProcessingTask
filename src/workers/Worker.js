'use strict';

const { JobStore, STATUS } = require('../queue/JobStore');
const { DeadLetterQueue }  = require('../queue/DeadLetterQueue');
const { run }              = require('../jobs/jobRunner');
const config               = require('../config');
const logger               = require('../logger/logger');

const POLL_INTERVAL_MS = 100;

class Worker {
  constructor(workerId, queue) {
    this.workerId   = workerId;
    this.queue      = queue;
    this.status     = 'IDLE';
    this.currentJob = null;
    this._running   = false;
    this._timer     = null;
  }

  start() {
    this._running = true;
    logger.info('WORKER_STARTED', { workerId: this.workerId });
    this._poll();
  }

  stop() {
    this._running = false;
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    logger.info('WORKER_STOPPED', { workerId: this.workerId, status: this.status });
  }

  _poll() {
    if (!this._running) return;

    const job = this.queue.dequeue();

    if (!job) {
      this._timer = setTimeout(() => this._poll(), POLL_INTERVAL_MS);
      return;
    }

    this._process(job).then(() => {
      if (this._running) setImmediate(() => this._poll());
    });
  }

  async _process(job) {
    if (job.status === STATUS.CANCELLED) {
      logger.info('JOB_SKIPPED_CANCELLED', { jobId: job.jobId, workerId: this.workerId });
      return;
    }

    if (job.runAt && Date.now() < job.runAt) {
      this.queue.enqueue(job);
      this._timer = setTimeout(() => this._poll(), POLL_INTERVAL_MS);
      return;
    }

    this.status     = 'BUSY';
    this.currentJob = job.jobId;
    JobStore.update(job.jobId, { status: STATUS.RUNNING, startedAt: new Date().toISOString() });

    try {
      const result = await run(job);
      JobStore.update(job.jobId, {
        status:      STATUS.COMPLETED,
        completedAt: new Date().toISOString(),
        result,
      });
      logger.info('JOB_COMPLETED', { jobId: job.jobId, type: job.type, workerId: this.workerId });
    } catch (err) {
      await this._handleFailure(job, err);
    } finally {
      this.status     = 'IDLE';
      this.currentJob = null;
    }
  }

  async _handleFailure(job, err) {
    const attempts = job.attempts + 1;
    JobStore.update(job.jobId, { attempts, error: err.message });

    if (attempts < job.maxAttempts) {
      const delay = config.retryDelayMs * Math.pow(2, attempts - 1);
      logger.warn('RETRY_STARTED', {
        jobId: job.jobId, type: job.type,
        attempt: attempts, nextRetryInMs: delay, error: err.message,
      });

      JobStore.update(job.jobId, { status: STATUS.RETRIED });

      setTimeout(() => {
        const fresh = JobStore.get(job.jobId);
        if (fresh && fresh.status !== STATUS.CANCELLED) {
          this.queue.enqueue({ ...fresh, attempts });
        }
      }, delay);
    } else {
      logger.error('JOB_FAILED', { jobId: job.jobId, type: job.type, attempts, error: err.message });
      JobStore.update(job.jobId, { status: STATUS.FAILED });
      DeadLetterQueue.push({ ...job, attempts, error: err.message });
    }
  }

  getState() {
    return {
      workerId:   this.workerId,
      status:     this.status,
      currentJob: this.currentJob,
    };
  }
}

module.exports = Worker;
