'use strict';

const config = require('../config');
const logger = require('../logger/logger');

class CronScheduler {
  constructor() {
    this._jobs    = [];
    this._timer   = null;
    this._lastRun = {};
  }

  register(name, utcHour, utcMinute, handler) {
    this._jobs.push({ name, utcHour, utcMinute, handler });
  }

  start() {
    this._timer = setInterval(() => this._tick(), config.cronIntervalMs);
    logger.info('CRON_STARTED', { intervalMs: config.cronIntervalMs });
  }

  stop() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    logger.info('CRON_STOPPED');
  }

  _tick() {
    const now    = new Date();
    const hour   = now.getUTCHours();
    const minute = now.getUTCMinutes();
    const dayKey = now.toISOString().slice(0, 10);

    for (const job of this._jobs) {
      const runKey = `${job.name}:${dayKey}`;

      if (hour === job.utcHour && minute >= job.utcMinute && !this._lastRun[runKey]) {
        this._lastRun[runKey] = true;
        logger.info('CRON_TICK', { job: job.name });
        Promise.resolve(job.handler()).catch(err =>
          logger.error('CRON_JOB_FAILED', { job: job.name, error: err.message })
        );
      }
    }
  }
}

const instance = new CronScheduler();

module.exports = { CronScheduler: instance, CronSchedulerClass: CronScheduler };
