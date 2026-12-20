const mongoose = require('mongoose');

const stockAlertSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InventoryItem',
      required: true,
    },
    itemName: { type: String, required: true },
    category: {
      type: String,
      enum: ['base', 'sauce', 'cheese', 'veggie'],
      required: true,
    },
    stockAtAlert: { type: Number, required: true },
    threshold: { type: Number, required: true },
    recipientEmail: { type: String, required: true },
    triggeredBy: {
      type: String,
      enum: ['cron', 'order', 'manual'],
      default: 'cron',
    },
    emailDelivery: {
      type: String,
      enum: ['smtp', 'dev_mailbox', 'failed'],
      default: 'dev_mailbox',
    },
    message: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StockAlert', stockAlertSchema);
