'use strict';

async function generateInvoice(payload) {
  await new Promise(resolve => setTimeout(resolve, 2000));
  return {
    invoiceId:   `INV-${payload.orderId}-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    amount:      payload.totalAmount,
  };
}

module.exports = generateInvoice;
