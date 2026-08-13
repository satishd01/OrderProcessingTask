'use strict';

const { test, describe, before, after } = require('node:test');
const assert  = require('node:assert/strict');
const { PriorityQueue } = require('../src/queue/PriorityQueue');
const Worker  = require('../src/workers/Worker');

function makeJob(overrides = {}) {
  return {
    jobId:       'test-job-001',
    type:        'UPDATE_ANALYTICS',
    payload:     { orderId: 'ORD-1', totalAmount: 100 },
    priority:    'LOW',
    status:      'PENDING',
    attempts:    0,
    maxAttempts: 3,
    delay:       0,
    runAt:       null,
    ...overrides,
  };
}

describe('Worker', () => {
  test('processes a job and marks it COMPLETED', async () => {
    const { JobStore } = require('../src/queue/JobStore');
    const q   = new PriorityQueue();
    const job = makeJob({ jobId: 'w-test-001' });

    JobStore._jobs.set(job.jobId, { ...job });
    JobStore._seenIds.add(job.jobId);

    q.enqueue(job);

    const worker = new Worker('W-TEST', q);
    worker.start();

    await new Promise(resolve => setTimeout(resolve, 500));
    worker.stop();

    const updated = JobStore.get(job.jobId);
    assert.equal(updated.status, 'COMPLETED');
  });

  test('skips a CANCELLED job', async () => {
    const { JobStore } = require('../src/queue/JobStore');
    const q  = new PriorityQueue();
    const job = makeJob({ jobId: 'w-cancel-001', status: 'CANCELLED' });

    JobStore._jobs.set(job.jobId, { ...job });
    q.enqueue(job);

    const worker = new Worker('W-TEST-2', q);
    worker.start();

    await new Promise(resolve => setTimeout(resolve, 300));
    worker.stop();

    const updated = JobStore.get(job.jobId);
    assert.equal(updated.status, 'CANCELLED');
  });

  test('worker reports IDLE when no jobs', async () => {
    const q      = new PriorityQueue();
    const worker = new Worker('W-IDLE', q);
    worker.start();

    await new Promise(resolve => setTimeout(resolve, 200));
    assert.equal(worker.status, 'IDLE');
    worker.stop();
  });
});
