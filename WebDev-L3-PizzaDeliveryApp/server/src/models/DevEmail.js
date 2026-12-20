const mongoose = require('mongoose');

const devEmailSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, index: true },
    from: { type: String, required: true },
    subject: { type: String, required: true },
    category: {
      type: String,
      enum: ['verification', 'password_reset', 'stock_alert', 'order_confirmation', 'general'],
      default: 'general',
    },
    text: { type: String, default: '' },
    html: { type: String, default: '' },
    actionUrl: { type: String, default: '' },
    actionLabel: { type: String, default: '' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DevEmail', devEmailSchema);
