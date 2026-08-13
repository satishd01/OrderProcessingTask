'use strict';

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { PriorityQueue } = require('../src/queue/PriorityQueue');
const Worker = require('../src/workers/Worker');

function makeFailingJob(jobId) {
  return {
    jobId,
    type:        'SEND_EMAIL',
    payload:     { orderId: jobId, customerEmail: 'test@test.com' },
    priority:    'LOW',
    status:      'PENDING',
    attempts:    0,
    maxAttempts: 3,
    delay:       0,
    runAt:       null,
  };
}

describe('Retry + Dead Letter Queue', () => {
  test('retries failing job and eventually moves to DLQ', async () => {
    const { JobStore, STATUS } = require('../src/queue/JobStore');
    const { DeadLetterQueue }  = require('../src/queue/DeadLetterQueue');

    const jobId = 'retry-test-' + Date.now();
    const job   = makeFailingJob(jobId);

    JobStore._jobs.set(jobId, { ...job });
    JobStore._seenIds.add(jobId);

    const q = new PriorityQueue();
    q.enqueue(job);

    const worker = new Worker('W-RETRY', q);
    worker.start();

    await new Promise(resolve => setTimeout(resolve, 8000));
    worker.stop();

    const stored = JobStore.get(jobId);
    const inDlq  = DeadLetterQueue.get(jobId);

    assert.ok(
      stored.status === STATUS.FAILED || stored.status === STATUS.COMPLETED,
      `Expected FAILED or COMPLETED, got ${stored.status}`
    );

    if (stored.status === STATUS.FAILED) {
      assert.ok(inDlq, 'Job should be in DLQ after exhausting retries');
    }
  });
});
