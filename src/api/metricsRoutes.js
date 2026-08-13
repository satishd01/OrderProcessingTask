'use strict';

const { Router } = require('express');
const { JobStore }       = require('../queue/JobStore');
const { DeadLetterQueue } = require('../queue/DeadLetterQueue');
const { WorkerPool }     = require('../workers/WorkerPool');

const router = Router();

router.get('/', (req, res) => {
  const jobMetrics = JobStore.metrics();
  return res.json({
    ...jobMetrics,
    queueSize:  WorkerPool.queueSize(),
    queueStats: WorkerPool.queueStats(),
    dlqSize:    DeadLetterQueue.size(),
    uptime:     process.uptime(),
  });
});

module.exports = router;
