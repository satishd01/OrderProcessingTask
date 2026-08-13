'use strict';

const Worker       = require('./Worker');
const { PriorityQueue } = require('../queue/PriorityQueue');
const { JobStore } = require('../queue/JobStore');
const config       = require('../config');
const logger       = require('../logger/logger');

class WorkerPool {
  constructor() {
    this.queue    = new PriorityQueue();
    this.workers  = [];
    this._started = false;
  }

  restoreQueue(snapshot) {
    if (snapshot) {
      this.queue.restore(snapshot);
      logger.info('QUEUE_RESTORED', { stats: this.queue.stats() });
    }
  }

  start() {
    if (this._started) return;
    this._started = true;

    for (let i = 0; i < config.workerCount; i++) {
      const worker = new Worker(`W-${i + 1}`, this.queue);
      this.workers.push(worker);
      worker.start();
    }

    logger.info('WORKER_POOL_STARTED', { count: config.workerCount });
  }

  async stop() {
    logger.info('SHUTDOWN_INITIATED', { activeWorkers: this.workers.length });
    this.workers.forEach(w => w.stop());

    const deadline = Date.now() + 30_000;
    await new Promise(resolve => {
      const check = () => {
        const busy = this.workers.filter(w => w.status === 'BUSY');
        if (busy.length === 0 || Date.now() > deadline) return resolve();
        setTimeout(check, 200);
      };
      check();
    });

    JobStore.persist(this.queue.snapshot());
    logger.info('SHUTDOWN_COMPLETE');
  }

  enqueue(job) {
    this.queue.enqueue(job);
  }

  getStatus() {
    const states = this.workers.map(w => w.getState());
    return {
      total:   this.workers.length,
      busy:    states.filter(w => w.status === 'BUSY').length,
      idle:    states.filter(w => w.status === 'IDLE').length,
      workers: states,
    };
  }

  queueSize()  { return this.queue.size(); }
  queueStats() { return this.queue.stats(); }
}

module.exports = { WorkerPool: new WorkerPool() };
