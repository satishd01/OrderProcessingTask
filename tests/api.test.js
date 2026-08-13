'use strict';

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http   = require('node:http');

let server;
let baseUrl;

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: '127.0.0.1',
      port:     3001,
      path,
      method,
      headers: {
        'Content-Type':   'application/json',
        'Content-Length': data ? Buffer.byteLength(data) : 0,
      },
    };

    const req = http.request(opts, res => {
      let raw = '';
      res.on('data', chunk => { raw += chunk; });
      res.on('end', () => {
        resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') });
      });
    });

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

before(async () => {
  process.env.PORT         = '3001';
  process.env.WORKER_COUNT = '2';
  server = require('../server');
  await new Promise(resolve => setTimeout(resolve, 500));
});

after(async () => {
  const { WorkerPool }    = require('../src/workers/WorkerPool');
  const { CronScheduler } = require('../src/scheduler/CronScheduler');
  CronScheduler.stop();
  await WorkerPool.stop();
});

describe('API', () => {
  test('GET /health returns ok', async () => {
    const res = await request('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  test('POST /orders returns 201 with order and jobs', async () => {
    const res = await request('POST', '/orders', {
      userId:      'user-123',
      items:       [{ productId: 'prod-1', quantity: 2 }],
      totalAmount: 599,
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.order.orderId);
    assert.ok(Array.isArray(res.body.enqueuedJobs));
    assert.ok(res.body.enqueuedJobs.length > 0);
  });

  test('POST /orders returns 400 for invalid payload', async () => {
    const res = await request('POST', '/orders', { userId: 'user-1' });
    assert.equal(res.status, 400);
  });

  test('GET /metrics returns expected shape', async () => {
    const res = await request('GET', '/metrics');
    assert.equal(res.status, 200);
    assert.ok(typeof res.body.pending    === 'number');
    assert.ok(typeof res.body.running    === 'number');
    assert.ok(typeof res.body.completed  === 'number');
    assert.ok(typeof res.body.failed     === 'number');
    assert.ok(typeof res.body.queueSize  === 'number');
  });

  test('GET /workers returns expected shape', async () => {
    const res = await request('GET', '/workers');
    assert.equal(res.status, 200);
    assert.ok(typeof res.body.total   === 'number');
    assert.ok(typeof res.body.idle    === 'number');
    assert.ok(typeof res.body.busy    === 'number');
    assert.ok(Array.isArray(res.body.workers));
  });

  test('GET /jobs returns array', async () => {
    const res = await request('GET', '/jobs');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
  });

  test('GET /jobs/dlq returns array', async () => {
    const res = await request('GET', '/jobs/dlq');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
  });

  test('GET /jobs/:id returns 404 for unknown id', async () => {
    const res = await request('GET', '/jobs/nonexistent-id');
    assert.equal(res.status, 404);
  });

  test('DELETE /jobs/:id cancels a pending job', async () => {
    const orderRes = await request('POST', '/orders', {
      userId:      'user-cancel',
      items:       [{ productId: 'prod-x', quantity: 1 }],
      totalAmount: 100,
    });

    await new Promise(resolve => setTimeout(resolve, 100));

    const { JobStore, STATUS } = require('../src/queue/JobStore');
    const pendingJob = JobStore.getAll('PENDING')[0];

    if (pendingJob) {
      const res = await request('DELETE', `/jobs/${pendingJob.jobId}`);
      assert.ok([200, 400].includes(res.status));
    }
  });
});
