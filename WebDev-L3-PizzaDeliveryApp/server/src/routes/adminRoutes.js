const express = require('express');
const InventoryItem = require('../models/InventoryItem');
const Order = require('../models/Order');
const StockAlert = require('../models/StockAlert');
const User = require('../models/User');
const { protect, requireAdmin } = require('../middleware/auth');
const { checkLowStockAndNotify } = require('../services/stockMonitorService');
const { getCronStatus, recordManualRun } = require('../jobs/inventoryCron');
const { isSmtpConfigured } = require('../services/emailService');
const { isLiveRazorpayConfigured } = require('../services/paymentService');

const router = express.Router();

// Protect every route in this router as Admin-only
router.use(protect, requireAdmin);

const ALLOWED_STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered'];

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [orders, inventory, customersCount, recentAlertsCount] = await Promise.all([
      Order.find({ paymentStatus: 'paid' }).lean(),
      InventoryItem.find().lean(),
      User.countDocuments({ role: 'user' }),
      StockAlert.countDocuments(),
    ]);

    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const activeOrders = orders.filter((o) => o.status !== 'Delivered').length;
    const lowStockItems = inventory.filter((i) => i.stock < i.threshold);

    return res.json({
      totalRevenue,
      totalOrders: orders.length,
      activeOrders,
      customersCount,
      totalInventoryItems: inventory.length,
      lowStockCount: lowStockItems.length,
      recentAlertsCount,
      cron: getCronStatus(),
      integrations: {
        smtpConfigured: isSmtpConfigured(),
        razorpayLiveTest: isLiveRazorpayConfigured(),
      },
    });
  } catch (err) {
    console.error('[Admin Stats]', err);
    return res.status(500).json({ message: 'Failed to load admin statistics.' });
  }
});

// GET /api/admin/inventory
router.get('/inventory', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && ['base', 'sauce', 'cheese', 'veggie'].includes(req.query.category)) {
      filter.category = req.query.category;
    }
    const items = await InventoryItem.find(filter).sort({ category: 1, name: 1 });
    return res.json({ items });
  } catch (err) {
    console.error('[Admin Inventory GET]', err);
    return res.status(500).json({ message: 'Failed to fetch inventory.' });
  }
});

// POST /api/admin/inventory — Add new inventory item
router.post('/inventory', async (req, res) => {
  try {
    const { name, category, description = '', price, stock, threshold = 20, unit = 'portions', colorHex = '#D97706' } = req.body;
    if (!name || !category || price === undefined || stock === undefined) {
      return res.status(400).json({ message: 'Name, category, price, and stock are required.' });
    }

    const item = await InventoryItem.create({
      name: String(name).trim(),
      category,
      description: String(description).trim(),
      price: Number(price),
      stock: Math.max(0, Number(stock)),
      threshold: Math.max(1, Number(threshold)),
      unit: String(unit).trim() || 'units',
      colorHex,
    });

    const io = req.app.get('io');
    if (io) io.emit('inventory:updated', { reason: 'admin_added', itemId: item._id });

    return res.status(201).json({ message: 'Inventory item created.', item });
  } catch (err) {
    console.error('[Admin Inventory POST]', err);
    return res.status(400).json({ message: err.message || 'Could not create inventory item.' });
  }
});

// PATCH /api/admin/inventory/:id — Manual stock/threshold/price update
router.patch('/inventory/:id', async (req, res) => {
  try {
    const item = await InventoryItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Inventory item not found.' });
    }

    const { stock, threshold, price, isAvailable, delta } = req.body;

    if (delta !== undefined && !Number.isNaN(Number(delta))) {
      item.stock = Math.max(0, item.stock + Number(delta));
    } else if (stock !== undefined && !Number.isNaN(Number(stock))) {
      item.stock = Math.max(0, Number(stock));
    }

    if (threshold !== undefined && !Number.isNaN(Number(threshold))) {
      item.threshold = Math.max(1, Number(threshold));
    }
    if (price !== undefined && !Number.isNaN(Number(price))) {
      item.price = Math.max(0, Number(price));
    }
    if (typeof isAvailable === 'boolean') {
      item.isAvailable = isAvailable;
    }

    // If restocked back to healthy level, clear alert cooldown so next drop triggers immediately
    if (item.stock >= item.threshold) {
      item.lastAlertedAt = null;
    }

    await item.save();

    const io = req.app.get('io');
    if (io) io.emit('inventory:updated', { reason: 'admin_updated', itemId: item._id });

    // If manual update lowered stock below threshold, notify admin right away
    let alertTriggered = false;
    if (item.stock < item.threshold) {
      const result = await checkLowStockAndNotify({ triggeredBy: 'manual', force: false, io });
      alertTriggered = result.alertedItems.length > 0;
    }

    return res.json({
      message: `Updated ${item.name} (${item.stock} ${item.unit}).`,
      item,
      alertTriggered,
    });
  } catch (err) {
    console.error('[Admin Inventory PATCH]', err);
    return res.status(400).json({ message: err.message || 'Failed to update inventory item.' });
  }
});

// GET /api/admin/orders
router.get('/orders', async (req, res) => {
  try {
    const filter = { paymentStatus: 'paid' };
    if (req.query.status && ALLOWED_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    console.error('[Admin Orders GET]', err);
    return res.status(500).json({ message: 'Failed to load orders.' });
  }
});

// PATCH /api/admin/orders/:id/status — Update order status & push real-time update to customer via Socket.IO
router.patch('/orders/:id/status', async (req, res) => {
  try {
    const { status, note = '' } = req.body;
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.status = status;
    order.statusHistory.push({
      status,
      note: note || `Updated to "${status}" by ${req.user.name}`,
      updatedAt: new Date(),
    });
    await order.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${order.user.toString()}`).emit('order:statusUpdated', order);
      io.to('admins').emit('order:statusUpdated', order);
    }

    return res.json({
      message: `Order ${order.orderNumber} updated to "${status}".`,
      order,
    });
  } catch (err) {
    console.error('[Admin Order Status PATCH]', err);
    return res.status(500).json({ message: 'Failed to update order status.' });
  }
});

// GET /api/admin/alerts
router.get('/alerts', async (req, res) => {
  try {
    const alerts = await StockAlert.find().sort({ createdAt: -1 }).limit(50);
    return res.json({
      cron: getCronStatus(),
      alerts,
    });
  } catch (err) {
    console.error('[Admin Alerts GET]', err);
    return res.status(500).json({ message: 'Failed to load stock alerts.' });
  }
});

// POST /api/admin/alerts/run-check — Trigger automated stock monitor on demand
router.post('/alerts/run-check', async (req, res) => {
  try {
    const io = req.app.get('io');
    const result = await checkLowStockAndNotify({
      triggeredBy: 'manual',
      force: true,
      io,
    });
    recordManualRun(result);

    return res.json({
      message:
        result.alertedItems.length > 0
          ? `Stock audit complete: sent low-stock email alert for ${result.alertedItems.length} item(s).`
          : 'Stock audit complete: all inventory items are above their configured thresholds.',
      result,
      cron: getCronStatus(),
    });
  } catch (err) {
    console.error('[Admin Manual Stock Check]', err);
    return res.status(500).json({ message: 'Failed to run stock audit.' });
  }
});

module.exports = router;
