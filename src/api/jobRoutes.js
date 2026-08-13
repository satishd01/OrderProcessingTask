'use strict';

const { Router } = require('express');
const { JobStore, STATUS } = require('../queue/JobStore');
const { DeadLetterQueue }  = require('../queue/DeadLetterQueue');
const { WorkerPool }       = require('../workers/WorkerPool');
const logger               = require('../logger/logger');

const router = Router();

router.get('/', (req, res) => {
  const { status } = req.query;
  return res.json(JobStore.getAll(status ? status.toUpperCase() : null));
});

router.get('/dlq', (req, res) => {
  return res.json(DeadLetterQueue.list());
});

router.get('/:jobId', (req, res) => {
  const job = JobStore.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  return res.json(job);
});

router.post('/:jobId/retry', (req, res) => {
  const dlqJob = DeadLetterQueue.get(req.params.jobId);
  if (!dlqJob) return res.status(404).json({ error: 'Job not found in dead letter queue' });

  const fresh = {
    ...dlqJob,
    status:   STATUS.PENDING,
    attempts: 0,
    error:    null,
    result:   null,
  };

  JobStore.update(fresh.jobId, {
    status:   STATUS.PENDING,
    attempts: 0,
    error:    null,
    result:   null,
  });

  DeadLetterQueue.remove(fresh.jobId);
  WorkerPool.enqueue(fresh);

  logger.info('JOB_RETRIED_FROM_DLQ', { jobId: fresh.jobId, type: fresh.type });
  return res.json({ message: 'Job re-queued', jobId: fresh.jobId });
});

router.delete('/:jobId', (req, res) => {
  const job = JobStore.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  if (job.status !== STATUS.PENDING && job.status !== STATUS.RETRIED) {
    return res.status(400).json({ error: `Cannot cancel job with status: ${job.status}` });
  }

  JobStore.update(req.params.jobId, { status: STATUS.CANCELLED });
  WorkerPool.queue.remove(req.params.jobId);

  logger.info('JOB_CANCELLED', { jobId: req.params.jobId });
  return res.json({ message: 'Job cancelled', jobId: req.params.jobId });
});

module.exports = router;
