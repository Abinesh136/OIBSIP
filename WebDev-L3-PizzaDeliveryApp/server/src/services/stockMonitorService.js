const InventoryItem = require('../models/InventoryItem');
const StockAlert = require('../models/StockAlert');
const { sendEmail, buildLowStockEmail } = require('./emailService');

async function checkLowStockAndNotify({ triggeredBy = 'cron', force = false, io = null } = {}) {
  const cooldownMins = Number(process.env.STOCK_ALERT_COOLDOWN_MINUTES || 15);
  const cooldownCutoff = new Date(Date.now() - cooldownMins * 60 * 1000);

  // Find all inventory items strictly below their configurable threshold
  const lowItems = await InventoryItem.find({
    $expr: { $lt: ['$stock', '$threshold'] },
  }).sort({ category: 1, stock: 1 });

  if (lowItems.length === 0) {
    return { checkedAt: new Date(), lowCount: 0, alertedItems: [] };
  }

  // Filter out items already alerted within the cooldown window unless force === true
  const toAlert = force
    ? lowItems
    : lowItems.filter((item) => !item.lastAlertedAt || item.lastAlertedAt < cooldownCutoff);

  if (toAlert.length === 0) {
    return {
      checkedAt: new Date(),
      lowCount: lowItems.length,
      alertedItems: [],
      skippedDueToCooldown: true,
    };
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@fornovivo.com').toLowerCase();
  const { subject, text, html } = buildLowStockEmail({ items: toAlert, triggeredBy });

  const emailRes = await sendEmail({
    to: adminEmail,
    subject,
    text,
    html,
    category: 'stock_alert',
    actionUrl: `${process.env.CLIENT_URL || 'http://localhost:5173'}/admin`,
    actionLabel: 'Open Admin Inventory',
  });

  const now = new Date();
  const alertDocs = [];

  for (const item of toAlert) {
    item.lastAlertedAt = now;
    await item.save();

    const alert = await StockAlert.create({
      item: item._id,
      itemName: item.name,
      category: item.category,
      stockAtAlert: item.stock,
      threshold: item.threshold,
      recipientEmail: adminEmail,
      triggeredBy,
      emailDelivery: emailRes.delivery,
      message: `${item.name} (${item.category}) fell to ${item.stock} ${item.unit} (threshold: ${item.threshold}).`,
    });
    alertDocs.push(alert);
  }

  if (io) {
    io.to('admins').emit('inventory:lowStock', {
      triggeredBy,
      checkedAt: now,
      alerts: alertDocs,
    });
  }

  console.log(
    `[StockMonitor] Alerted ${adminEmail} for ${toAlert.length} low-stock item(s) via ${emailRes.delivery} [${triggeredBy}]`
  );

  return {
    checkedAt: now,
    lowCount: lowItems.length,
    alertedItems: alertDocs,
    emailDelivery: emailRes.delivery,
  };
}

module.exports = { checkLowStockAndNotify };
