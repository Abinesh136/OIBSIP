const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['base', 'sauce', 'cheese', 'veggie'],
      index: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 50,
    },
    threshold: {
      type: Number,
      required: true,
      min: 1,
      default: 20,
    },
    unit: {
      type: String,
      default: 'units',
    },
    colorHex: {
      type: String,
      default: '#D97706',
    },
    accentHex: {
      type: String,
      default: '#92400E',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    lastAlertedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

inventoryItemSchema.virtual('isLowStock').get(function isLowStock() {
  return this.stock < this.threshold;
});

inventoryItemSchema.set('toJSON', { virtuals: true });
inventoryItemSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);
