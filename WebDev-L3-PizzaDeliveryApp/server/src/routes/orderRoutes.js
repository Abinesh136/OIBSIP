const express = require('express');
const crypto = require('crypto');
const Order = require('../models/Order');
const Pizza = require('../models/Pizza');
const InventoryItem = require('../models/InventoryItem');
const { protect, requireUser } = require('../middleware/auth');
const {
  createRazorpayOrder,
  generateSandboxSignature,
  verifyRazorpaySignature,
} = require('../services/paymentService');
const { checkLowStockAndNotify } = require('../services/stockMonitorService');
const { sendEmail } = require('../services/emailService');

const router = express.Router();

function generateOrderNumber() {
  const num = Math.floor(1000 + Math.random() * 9000);
  const tag = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `FV-${num}-${tag}`;
}

async function resolveAndValidateItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Your cart is empty. Add at least one pizza before checking out.');
  }

  const allInventory = await InventoryItem.find();
  const byId = new Map(allInventory.map((i) => [i._id.toString(), i]));
  const byName = new Map(allInventory.map((i) => [i.name, i]));

  const resolvedItems = [];
  const demandByItemId = new Map();

  const addDemand = (invItem, qty) => {
    const key = invItem._id.toString();
    demandByItemId.set(key, (demandByItemId.get(key) || 0) + qty);
  };

  for (const raw of rawItems) {
    const quantity = Math.max(1, Math.min(20, parseInt(raw.quantity, 10) || 1));

    if (raw.type === 'signature' && raw.pizzaId) {
      const pizza = await Pizza.findById(raw.pizzaId);
      if (!pizza) throw new Error('One of the selected signature pizzas no longer exists.');

      const base = byName.get(pizza.baseName);
      const sauce = byName.get(pizza.sauceName);
      const cheese = byName.get(pizza.cheeseName);
      const veggies = (pizza.veggieNames || []).map((n) => byName.get(n)).filter(Boolean);

      if (!base || !sauce || !cheese) {
        throw new Error(`Ingredients for "${pizza.name}" are currently unavailable.`);
      }

      addDemand(base, quantity);
      addDemand(sauce, quantity);
      addDemand(cheese, quantity);
      veggies.forEach((v) => addDemand(v, quantity));

      resolvedItems.push({
        type: 'signature',
        name: pizza.name,
        quantity,
        unitPrice: pizza.price,
        base: { itemId: base._id, name: base.name, price: base.price },
        sauce: { itemId: sauce._id, name: sauce.name, price: sauce.price },
        cheese: { itemId: cheese._id, name: cheese.name, price: cheese.price },
        veggies: veggies.map((v) => ({ itemId: v._id, name: v.name, price: v.price })),
      });
    } else {
      // Custom pizza
      const base = byId.get(String(raw.baseId || ''));
      const sauce = byId.get(String(raw.sauceId || ''));
      const cheese = byId.get(String(raw.cheeseId || ''));
      const veggieIds = Array.isArray(raw.veggieIds) ? raw.veggieIds : [];
      const veggies = veggieIds.map((vid) => byId.get(String(vid))).filter(Boolean);

      if (!base || base.category !== 'base') throw new Error('Please choose a valid pizza base.');
      if (!sauce || sauce.category !== 'sauce') throw new Error('Please choose a valid sauce.');
      if (!cheese || cheese.category !== 'cheese') throw new Error('Please choose a valid cheese.');

      addDemand(base, quantity);
      addDemand(sauce, quantity);
      addDemand(cheese, quantity);
      veggies.forEach((v) => addDemand(v, quantity));

      const unitPrice =
        base.price +
        sauce.price +
        cheese.price +
        veggies.reduce((sum, v) => sum + v.price, 0);

      resolvedItems.push({
        type: 'custom',
        name: raw.name ? String(raw.name).trim() : `Custom ${base.name} Pizza`,
        quantity,
        unitPrice,
        base: { itemId: base._id, name: base.name, price: base.price },
        sauce: { itemId: sauce._id, name: sauce.name, price: sauce.price },
        cheese: { itemId: cheese._id, name: cheese.name, price: cheese.price },
        veggies: veggies.map((v) => ({ itemId: v._id, name: v.name, price: v.price })),
      });
    }
  }

  // Validate stock across all demanded ingredients
  for (const [itemId, needed] of demandByItemId.entries()) {
    const inv = byId.get(itemId);
    if (!inv || inv.stock < needed) {
      throw new Error(
        `Insufficient stock for "${inv ? inv.name : 'ingredient'}" (requested ${needed}, available ${inv ? inv.stock : 0}).`
      );
    }
  }

  const subtotal = resolvedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const taxAmount = Math.round(subtotal * 0.05); // 5% GST
  const deliveryFee = subtotal >= 599 ? 0 : 40;
  const totalAmount = subtotal + taxAmount + deliveryFee;

  return { resolvedItems, demandByItemId, subtotal, taxAmount, deliveryFee, totalAmount };
}

// POST /api/orders/checkout — Creates Order + Razorpay Test Order
router.post('/checkout', protect, requireUser, async (req, res) => {
  try {
    const { items, deliveryAddress, phone, notes = '' } = req.body;
    if (!deliveryAddress || String(deliveryAddress).trim().length < 6) {
      return res.status(400).json({ message: 'Please enter a complete delivery address.' });
    }
    if (!phone || String(phone).trim().length < 7) {
      return res.status(400).json({ message: 'Please provide a valid contact phone number.' });
    }

    const { resolvedItems, subtotal, taxAmount, deliveryFee, totalAmount } =
      await resolveAndValidateItems(items);

    const orderNumber = generateOrderNumber();
    const razorpay = await createRazorpayOrder({
      amountInr: totalAmount,
      receipt: orderNumber,
    });

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      phone: String(phone).trim(),
      deliveryAddress: String(deliveryAddress).trim(),
      notes: String(notes).trim(),
      items: resolvedItems,
      subtotal,
      taxAmount,
      deliveryFee,
      totalAmount,
      paymentStatus: 'pending',
      paymentMode: razorpay.mode,
      razorpayOrderId: razorpay.razorpayOrderId,
      status: 'Order Received',
      statusHistory: [
        {
          status: 'Order Received',
          note: 'Awaiting Razorpay payment confirmation',
        },
      ],
    });

    return res.status(201).json({
      order,
      razorpay,
    });
  } catch (err) {
    console.error('[Order Checkout]', err);
    return res.status(400).json({ message: err.message || 'Unable to initiate checkout.' });
  }
});

// POST /api/orders/sandbox-pay — Razorpay Test Mode Simulator endpoint (when live Razorpay test keys aren't in .env)
router.post('/sandbox-pay', protect, requireUser, async (req, res) => {
  try {
    const { orderId, outcome = 'success' } = req.body;
    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (order.paymentMode !== 'razorpay_sandbox_test') {
      return res.status(400).json({ message: 'This order is configured for live Razorpay Checkout.' });
    }

    if (outcome !== 'success') {
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(400).json({
        message: 'Simulated Razorpay Test payment failed. You can retry checkout anytime.',
      });
    }

    const razorpayPaymentId = `pay_test_${crypto.randomBytes(7).toString('hex')}`;
    const razorpaySignature = generateSandboxSignature(order.razorpayOrderId, razorpayPaymentId);

    return res.json({
      razorpay_order_id: order.razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    });
  } catch (err) {
    console.error('[Sandbox Pay]', err);
    return res.status(500).json({ message: 'Sandbox payment simulation failed.' });
  }
});

// POST /api/orders/verify-payment — Verifies Razorpay signature, confirms order, decrements stock, triggers alerts & socket push
router.post('/verify-payment', protect, requireUser, async (req, res) => {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (order.paymentStatus === 'paid') {
      return res.json({ message: 'Order already confirmed.', order });
    }

    const valid = verifyRazorpaySignature({
      mode: order.paymentMode,
      razorpayOrderId: razorpay_order_id || order.razorpayOrderId,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!valid) {
      order.paymentStatus = 'failed';
      await order.save();
      return res.status(400).json({ message: 'Razorpay payment signature verification failed.' });
    }

    // Aggregate all ingredient decrements for this order
    const decrements = new Map();
    const addDec = (snap, qty) => {
      if (!snap || !snap.itemId) return;
      const id = snap.itemId.toString();
      decrements.set(id, (decrements.get(id) || 0) + qty);
    };

    for (const item of order.items) {
      addDec(item.base, item.quantity);
      addDec(item.sauce, item.quantity);
      addDec(item.cheese, item.quantity);
      (item.veggies || []).forEach((v) => addDec(v, item.quantity));
    }

    // Verify stock and decrement atomically
    for (const [itemId, qty] of decrements.entries()) {
      const updated = await InventoryItem.findOneAndUpdate(
        { _id: itemId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );
      if (!updated) {
        // Fallback floor at 0 if race occurred after payment
        await InventoryItem.findByIdAndUpdate(itemId, { $set: { stock: 0 } });
      }
    }

    order.paymentStatus = 'paid';
    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature;
    order.status = 'Order Received';
    order.statusHistory = [
      {
        status: 'Order Received',
        note: `Payment verified (${razorpay_payment_id}). Sent to Forno Vivo kitchen.`,
        updatedAt: new Date(),
      },
    ];
    await order.save();

    // Update user's saved address/phone for convenience
    await req.user.updateOne({
      phone: order.phone,
      defaultAddress: order.deliveryAddress,
    });

    const io = req.app.get('io');
    if (io) {
      io.to('admins').emit('order:new', order);
      io.to(`user:${req.user._id.toString()}`).emit('order:statusUpdated', order);
      io.emit('inventory:updated', { reason: 'order_confirmed', orderNumber: order.orderNumber });
    }

    // Send customer confirmation email (non-blocking)
    sendEmail({
      to: order.customerEmail,
      subject: `Order Confirmed — ${order.orderNumber} (₹${order.totalAmount})`,
      category: 'order_confirmation',
      text: `Thank you ${order.customerName}! Your order ${order.orderNumber} totaling ₹${order.totalAmount} has been received by our kitchen. Payment ID: ${order.razorpayPaymentId}.`,
      html: `<p>Hi <strong>${order.customerName}</strong>,</p><p>Your Forno Vivo order <strong>${order.orderNumber}</strong> (₹${order.totalAmount}) is confirmed! Payment ID: <code>${order.razorpayPaymentId}</code>.</p><p>Track your pizza live from Order Received &rarr; In Kitchen &rarr; Sent to Delivery in your dashboard.</p>`,
      actionUrl: `${process.env.CLIENT_URL || 'http://localhost:5173'}/orders`,
      actionLabel: 'Track Order Live',
    }).catch((e) => console.error('[Order Email]', e.message));

    // Check low-stock thresholds immediately after decrementing inventory
    const stockCheck = await checkLowStockAndNotify({
      triggeredBy: 'order',
      force: false,
      io,
    });

    return res.json({
      message: 'Payment verified and order confirmed!',
      order,
      lowStockTriggered: stockCheck.alertedItems.length > 0,
    });
  } catch (err) {
    console.error('[Verify Payment]', err);
    return res.status(500).json({ message: err.message || 'Payment verification failed.' });
  }
});

// GET /api/orders/my — Authenticated user's confirmed orders
router.get('/my', protect, requireUser, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
      paymentStatus: 'paid',
    }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    console.error('[My Orders]', err);
    return res.status(500).json({ message: 'Failed to fetch your orders.' });
  }
});

module.exports = router;
