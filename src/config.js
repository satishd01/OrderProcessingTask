'use strict';

const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  workerCount: parseInt(process.env.WORKER_COUNT || '4', 10),
  retryCount: parseInt(process.env.RETRY_COUNT || '3', 10),
  retryDelayMs: parseInt(process.env.RETRY_DELAY_MS || '1000', 10),
  jobTimeoutMs: parseInt(process.env.JOB_TIMEOUT_MS || '30000', 10),
  cronIntervalMs: parseInt(process.env.CRON_INTERVAL_MS || '60000', 10),
  persistenceFile: process.env.QUEUE_PERSISTENCE_FILE || './queue_state.json',
  nodeEnv: process.env.NODE_ENV || 'development',
};

module.exports = config;
