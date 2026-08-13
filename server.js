'use strict';

const express = require('express');
const config  = require('./src/config');
const logger  = require('./src/logger/logger');

const { JobStore }       = require('./src/queue/JobStore');
const { WorkerPool }     = require('./src/workers/WorkerPool');
const { CronScheduler }  = require('./src/scheduler/CronScheduler');
const { archiveCompletedOrders, generateDailySalesReport, removeExpiredCarts } = require('./src/scheduler/cronTasks');

const orderRoutes   = require('./src/api/orderRoutes');
const jobRoutes     = require('./src/api/jobRoutes');
const workerRoutes  = require('./src/api/workerRoutes');
const metricsRoutes = require('./src/api/metricsRoutes');

const app = express();
app.use(express.json());

app.use('/orders',  orderRoutes);
app.use('/jobs',    jobRoutes);
app.use('/workers', workerRoutes);
app.use('/metrics', metricsRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

async function bootstrap() {
  const snapshot = JobStore.restore();
  WorkerPool.restoreQueue(snapshot);
  WorkerPool.start();

  CronScheduler.register('archiveCompletedOrders', 0, 0, archiveCompletedOrders);
  CronScheduler.register('generateDailySalesReport', 0, 0, generateDailySalesReport);
  CronScheduler.register('removeExpiredCarts', 0, 0, removeExpiredCarts);
  CronScheduler.start();

  app.listen(config.port, () => {
    logger.info('SERVER_STARTED', { port: config.port, workers: config.workerCount });
  });
}

async function shutdown(signal) {
  logger.info('SHUTDOWN_SIGNAL', { signal });
  CronScheduler.stop();
  await WorkerPool.stop();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

bootstrap().catch(err => {
  logger.error('BOOTSTRAP_FAILED', { error: err.message });
  process.exit(1);
});

module.exports = app;
