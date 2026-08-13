'use strict';

const PRIORITIES = { HIGH: 'HIGH', MEDIUM: 'MEDIUM', LOW: 'LOW' };

class PriorityQueue {
  constructor() {
    this._buckets = { HIGH: [], MEDIUM: [], LOW: [] };
  }

  enqueue(job) {
    const bucket = this._buckets[job.priority] || this._buckets.LOW;
    bucket.push(job);
  }

  dequeue() {
    for (const priority of ['HIGH', 'MEDIUM', 'LOW']) {
      if (this._buckets[priority].length > 0) {
        return this._buckets[priority].shift();
      }
    }
    return null;
  }

  peek() {
    for (const priority of ['HIGH', 'MEDIUM', 'LOW']) {
      if (this._buckets[priority].length > 0) {
        return this._buckets[priority][0];
      }
    }
    return null;
  }

  remove(jobId) {
    for (const priority of ['HIGH', 'MEDIUM', 'LOW']) {
      const idx = this._buckets[priority].findIndex(j => j.jobId === jobId);
      if (idx !== -1) {
        this._buckets[priority].splice(idx, 1);
        return true;
      }
    }
    return false;
  }

  size() {
    return this._buckets.HIGH.length + this._buckets.MEDIUM.length + this._buckets.LOW.length;
  }

  snapshot() {
    return {
      HIGH:   [...this._buckets.HIGH],
      MEDIUM: [...this._buckets.MEDIUM],
      LOW:    [...this._buckets.LOW],
    };
  }

  restore(snapshot) {
    if (!snapshot) return;
    this._buckets.HIGH   = snapshot.HIGH   || [];
    this._buckets.MEDIUM = snapshot.MEDIUM || [];
    this._buckets.LOW    = snapshot.LOW    || [];
  }

  stats() {
    return {
      HIGH:   this._buckets.HIGH.length,
      MEDIUM: this._buckets.MEDIUM.length,
      LOW:    this._buckets.LOW.length,
      total:  this.size(),
    };
  }
}

module.exports = { PriorityQueue, PRIORITIES };
