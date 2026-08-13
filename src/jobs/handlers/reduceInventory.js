'use strict';

const inventory = new Map();

async function reduceInventory(payload) {
  await new Promise(resolve => setTimeout(resolve, 100));

  const { productId, quantity } = payload;
  const current = inventory.get(productId) ?? 1000;
  const updated = Math.max(0, current - (quantity || 1));
  inventory.set(productId, updated);

  return { productId, previousStock: current, updatedStock: updated };
}

reduceInventory._inventory = inventory;

module.exports = reduceInventory;
