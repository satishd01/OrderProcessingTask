'use strict';

const _attemptTracker = new Map();

async function sendEmail(payload) {
  const key   = payload.orderId + '_email';
  const count = (_attemptTracker.get(key) || 0) + 1;
  _attemptTracker.set(key, count);

  if (count < 3) {
    throw new Error(`SMTP temporarily unavailable (attempt ${count})`);
  }

  await new Promise(resolve => setTimeout(resolve, 200));
  _attemptTracker.delete(key);

  return { sent: true, to: payload.customerEmail, orderId: payload.orderId };
}

module.exports = sendEmail;
