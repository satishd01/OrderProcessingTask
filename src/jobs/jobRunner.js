'use strict';

const config  = require('../config');
const logger  = require('../logger/logger');

const sendEmail       = require('./handlers/sendEmail');
const generateInvoice = require('./handlers/generateInvoice');
const reduceInventory = require('./handlers/reduceInventory');
const updateAnalytics = require('./handlers/updateAnalytics');
const notifyWarehouse = require('./handlers/notifyWarehouse');

const handlers = {
  SEND_EMAIL:       sendEmail,
  GENERATE_INVOICE: generateInvoice,
  REDUCE_INVENTORY: reduceInventory,
  UPDATE_ANALYTICS: updateAnalytics,
  NOTIFY_WAREHOUSE: notifyWarehouse,
};

function rejectAfter(ms, jobId) {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Job ${jobId} timed out after ${ms}ms`)), ms)
  );
}

async function run(job) {
  const handler = handlers[job.type];
  if (!handler) {
    throw new Error(`No handler for job type: ${job.type}`);
  }

  logger.info('JOB_STARTED', { jobId: job.jobId, type: job.type, attempt: job.attempts + 1 });

  return Promise.race([
    handler(job.payload),
    rejectAfter(config.jobTimeoutMs, job.jobId),
  ]);
}

module.exports = { run, handlers };
