'use strict';

const crypto = require('node:crypto');

const orders = new Map();

function createOrder({ userId, items, totalAmount }) {
  if (!userId || !items || !Array.isArray(items) || items.length === 0 || !totalAmount) {
    throw new Error('userId, items[], and totalAmount are required');
  }

  const orderId = crypto.randomUUID();
  const order   = {
    orderId,
    userId,
    items,
    totalAmount,
    status:    'CREATED',
    createdAt: new Date().toISOString(),
  };

  orders.set(orderId, order);
  return order;
}

function getOrder(orderId) {
  return orders.get(orderId) || null;
}

function getAllOrders() {
  return Array.from(orders.values());
}

module.exports = { createOrder, getOrder, getAllOrders, orders };
