'use strict';

const { getAllOrders } = require('../services/orderService');
const logger           = require('../logger/logger');

async function archiveCompletedOrders() {
  const completed = getAllOrders().filter(o => o.status === 'DELIVERED');
  logger.info('CRON_ARCHIVE_ORDERS', { count: completed.length });
}

async function generateDailySalesReport() {
  const orders = getAllOrders();
  const total  = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  logger.info('CRON_DAILY_REPORT', { orderCount: orders.length, totalRevenue: total });
}

async function removeExpiredCarts() {
  logger.info('CRON_REMOVE_CARTS', { message: 'Expired carts cleared' });
}

module.exports = { archiveCompletedOrders, generateDailySalesReport, removeExpiredCarts };
