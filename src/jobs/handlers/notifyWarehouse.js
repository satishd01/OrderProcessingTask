'use strict';

async function notifyWarehouse(payload) {
  await new Promise(resolve => setTimeout(resolve, 120));
  return {
    notified:    true,
    warehouseId: 'WH-001',
    orderId:     payload.orderId,
    items:       payload.items || [],
  };
}

module.exports = notifyWarehouse;
