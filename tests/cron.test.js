'use strict';

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { CronSchedulerClass } = require('../src/scheduler/CronScheduler');

describe('CronScheduler', () => {
  test('fires a registered job at the current UTC time', () => {
    const scheduler = new CronSchedulerClass();
    let fired = false;
    const now = new Date();

    scheduler.register('test-job', now.getUTCHours(), now.getUTCMinutes(), async () => {
      fired = true;
    });

    scheduler._tick();
    assert.equal(fired, true);
  });

  test('does not fire the same job twice in one day', () => {
    const scheduler = new CronSchedulerClass();
    let count = 0;
    const now = new Date();

    scheduler.register('dedup-job', now.getUTCHours(), now.getUTCMinutes(), async () => {
      count++;
    });

    scheduler._tick();
    scheduler._tick();
    assert.equal(count, 1);
  });

  test('stop sets _timer to null', () => {
    const scheduler = new CronSchedulerClass();
    scheduler.start();
    scheduler.stop();
    assert.equal(scheduler._timer, null);
  });
});
