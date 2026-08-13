'use strict';

const { test, describe } = require('node:test');
const assert             = require('node:assert/strict');
const { PriorityQueue }  = require('../src/queue/PriorityQueue');

describe('PriorityQueue', () => {
  test('dequeues HIGH before MEDIUM and LOW', () => {
    const q = new PriorityQueue();
    q.enqueue({ jobId: '1', priority: 'LOW',    type: 'A' });
    q.enqueue({ jobId: '2', priority: 'HIGH',   type: 'B' });
    q.enqueue({ jobId: '3', priority: 'MEDIUM', type: 'C' });

    assert.equal(q.dequeue().jobId, '2');
    assert.equal(q.dequeue().jobId, '3');
    assert.equal(q.dequeue().jobId, '1');
  });

  test('returns null when empty', () => {
    const q = new PriorityQueue();
    assert.equal(q.dequeue(), null);
  });

  test('size returns total job count', () => {
    const q = new PriorityQueue();
    q.enqueue({ jobId: 'a', priority: 'HIGH' });
    q.enqueue({ jobId: 'b', priority: 'LOW'  });
    assert.equal(q.size(), 2);
  });

  test('remove cancels a queued job', () => {
    const q = new PriorityQueue();
    q.enqueue({ jobId: 'x', priority: 'MEDIUM' });
    const removed = q.remove('x');
    assert.equal(removed, true);
    assert.equal(q.size(), 0);
  });

  test('remove returns false for unknown jobId', () => {
    const q = new PriorityQueue();
    assert.equal(q.remove('nonexistent'), false);
  });

  test('snapshot and restore round-trips correctly', () => {
    const q = new PriorityQueue();
    q.enqueue({ jobId: 'r1', priority: 'HIGH'   });
    q.enqueue({ jobId: 'r2', priority: 'MEDIUM' });
    const snap = q.snapshot();

    const q2 = new PriorityQueue();
    q2.restore(snap);
    assert.equal(q2.size(), 2);
    assert.equal(q2.dequeue().jobId, 'r1');
  });
});
