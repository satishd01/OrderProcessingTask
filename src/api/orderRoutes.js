'use strict';

const { Router } = require('express');
const { createOrder } = require('../services/orderService');
const { JobStore }    = require('../queue/JobStore');
const { WorkerPool }  = require('../workers/WorkerPool');
const logger          = require('../logger/logger');

const router = Router();

const JOB_CONFIGS = [
  { type: 'SEND_EMAIL',       priority: 'LOW'    },
  { type: 'GENERATE_INVOICE', priority: 'LOW'    },
  { type: 'REDUCE_INVENTORY', priority: 'MEDIUM' },
  { type: 'UPDATE_ANALYTICS', priority: 'LOW'    },
  { type: 'NOTIFY_WAREHOUSE', priority: 'LOW'    },
];

router.post('/', (req, res) => {
  const { userId, items, totalAmount, customerEmail } = req.body;

  let order;
  try {
    order = createOrder({ userId, items, totalAmount });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  logger.info('ORDER_CREATED', { orderId: order.orderId, userId });

  const payload = {
    orderId:       order.orderId,
    userId,
    items,
    totalAmount,
    customerEmail: customerEmail || `${userId}@example.com`,
    productId:     items[0]?.productId,
    quantity:      items[0]?.quantity,
  };

  const enqueued = [];

  for (const cfg of JOB_CONFIGS) {
    const job = JobStore.create({ type: cfg.type, payload, priority: cfg.priority });
    if (job) {
      WorkerPool.enqueue(job);
      logger.info('JOB_ADDED', { jobId: job.jobId, type: job.type, priority: job.priority });
      enqueued.push({ jobId: job.jobId, type: job.type, priority: job.priority });
    }
  }

  return res.status(201).json({ order, enqueuedJobs: enqueued });
});

router.get('/', (req, res) => {
  const { getOrder, getAllOrders } = require('../services/orderService');
  return res.json(getAllOrders());
});

router.get('/:orderId', (req, res) => {
  const { getOrder } = require('../services/orderService');
  const order = getOrder(req.params.orderId);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  return res.json(order);
});

module.exports = router;
