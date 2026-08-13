'use strict';

const analyticsLog = [];

async function updateAnalytics(payload) {
  await new Promise(resolve => setTimeout(resolve, 80));
  analyticsLog.push({
    orderId:    payload.orderId,
    amount:     payload.totalAmount,
    recordedAt: new Date().toISOString(),
  });
  return { recorded: true, totalEvents: analyticsLog.length };
}

updateAnalytics._log = analyticsLog;

module.exports = updateAnalytics;
