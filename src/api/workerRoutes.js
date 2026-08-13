'use strict';

const { Router } = require('express');
const { WorkerPool } = require('../workers/WorkerPool');

const router = Router();

router.get('/', (req, res) => {
  return res.json(WorkerPool.getStatus());
});

module.exports = router;
