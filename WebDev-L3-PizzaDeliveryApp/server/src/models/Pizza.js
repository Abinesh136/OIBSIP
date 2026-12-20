const mongoose = require('mongoose');

const pizzaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    tagline: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      required: true,
    },
    badge: {
      type: String,
      default: 'Chef Special',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    prepTimeMins: {
      type: Number,
      default: 18,
    },
    rating: {
      type: Number,
      default: 4.8,
    },
    spiceLevel: {
      type: String,
      enum: ['Mild', 'Medium', 'Fiery'],
      default: 'Mild',
    },
    baseName: { type: String, required: true },
    sauceName: { type: String, required: true },
    cheeseName: { type: String, required: true },
    veggieNames: [{ type: String }],
    accentColor: {
      type: String,
      default: '#C84B31',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pizza', pizzaSchema);
