const express = require('express');
const Pizza = require('../models/Pizza');
const InventoryItem = require('../models/InventoryItem');

const router = express.Router();

// GET /api/menu — Public menu of signature pizzas + live grouped inventory for the 4-step Custom Builder
router.get('/', async (req, res) => {
  try {
    const [pizzas, inventory] = await Promise.all([
      Pizza.find().sort({ createdAt: 1 }).lean(),
      InventoryItem.find({ isAvailable: true }).sort({ category: 1, price: 1 }).lean(),
    ]);

    const byName = new Map(inventory.map((i) => [i.name, i]));

    const enrichedPizzas = pizzas.map((pizza) => {
      const base = byName.get(pizza.baseName) || null;
      const sauce = byName.get(pizza.sauceName) || null;
      const cheese = byName.get(pizza.cheeseName) || null;
      const veggies = (pizza.veggieNames || []).map((vn) => byName.get(vn)).filter(Boolean);

      const allInStock =
        Boolean(base && base.stock > 0) &&
        Boolean(sauce && sauce.stock > 0) &&
        Boolean(cheese && cheese.stock > 0) &&
        veggies.every((v) => v.stock > 0);

      return {
        ...pizza,
        inStock: allInStock,
        ingredients: {
          base: base ? { _id: base._id, name: base.name, price: base.price, colorHex: base.colorHex, stock: base.stock } : null,
          sauce: sauce ? { _id: sauce._id, name: sauce.name, price: sauce.price, colorHex: sauce.colorHex, stock: sauce.stock } : null,
          cheese: cheese ? { _id: cheese._id, name: cheese.name, price: cheese.price, colorHex: cheese.colorHex, stock: cheese.stock } : null,
          veggies: veggies.map((v) => ({ _id: v._id, name: v.name, price: v.price, colorHex: v.colorHex, stock: v.stock })),
        },
      };
    });

    const grouped = {
      bases: inventory.filter((i) => i.category === 'base'),
      sauces: inventory.filter((i) => i.category === 'sauce'),
      cheeses: inventory.filter((i) => i.category === 'cheese'),
      veggies: inventory.filter((i) => i.category === 'veggie'),
    };

    return res.json({ pizzas: enrichedPizzas, options: grouped });
  } catch (err) {
    console.error('[Menu GET]', err);
    return res.status(500).json({ message: 'Failed to load menu.' });
  }
});

module.exports = router;
