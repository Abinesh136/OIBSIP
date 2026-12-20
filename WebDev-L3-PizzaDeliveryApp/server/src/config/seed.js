const User = require('../models/User');
const InventoryItem = require('../models/InventoryItem');
const Pizza = require('../models/Pizza');

const INITIAL_INVENTORY = [
  // 5 Pizza Bases (Step 1) — default low-stock threshold = 20 as specified in the brief
  {
    name: 'Classic Hand-Tossed',
    category: 'base',
    description: '48-hour cold-fermented dough stretched by hand for an airy, golden cornicione.',
    price: 160,
    stock: 32,
    threshold: 20,
    unit: 'bases',
    colorHex: '#E8B87D',
    accentHex: '#B87B3A',
  },
  {
    name: 'Thin & Crispy Roman',
    category: 'base',
    description: 'Ultra-crisp Roman-style cracker crust with olive oil sheen and light char.',
    price: 170,
    stock: 28,
    threshold: 20,
    unit: 'bases',
    colorHex: '#DFAC6C',
    accentHex: '#A6692A',
  },
  {
    name: 'Wood-Fired Sourdough',
    category: 'base',
    description: 'Wild starter sourdough with complex tang, blistered edges, and chewy crumb.',
    price: 200,
    stock: 22,
    threshold: 20,
    unit: 'bases',
    colorHex: '#D8A366',
    accentHex: '#8C5220',
  },
  {
    name: 'Cheese-Burst Deep Pan',
    category: 'base',
    description: 'Plush golden pan crust with a molten aged-cheddar and mozzarella rim.',
    price: 230,
    stock: 25,
    threshold: 20,
    unit: 'bases',
    colorHex: '#F0C37E',
    accentHex: '#C27D2C',
  },
  {
    name: 'Whole Wheat Artisanal',
    category: 'base',
    description: 'Stone-milled whole grain dough brushed with roasted garlic herb oil.',
    price: 185,
    stock: 21,
    threshold: 20,
    unit: 'bases',
    colorHex: '#C6905A',
    accentHex: '#7F5027',
  },

  // 5 Sauces (Step 2)
  {
    name: 'San Marzano Marinara',
    category: 'sauce',
    description: 'Crushed Italian plum tomatoes simmered with sweet basil, sea salt, and EVOO.',
    price: 45,
    stock: 40,
    threshold: 15,
    unit: 'portions',
    colorHex: '#C63D2F',
    accentHex: '#8F241A',
  },
  {
    name: 'Smoked Hickory BBQ',
    category: 'sauce',
    description: 'Tangy caramelized tomato molasses glaze with gentle hickory smoke.',
    price: 55,
    stock: 30,
    threshold: 15,
    unit: 'portions',
    colorHex: '#6F2A1E',
    accentHex: '#471810',
  },
  {
    name: 'Creamy Garlic Alfredo',
    category: 'sauce',
    description: 'Velvety Parmigiano cream infused with roasted garlic and cracked black pepper.',
    price: 65,
    stock: 28,
    threshold: 15,
    unit: 'portions',
    colorHex: '#F3E8D2',
    accentHex: '#D5C3A1',
  },
  {
    name: 'Genovese Basil Pesto',
    category: 'sauce',
    description: 'Vibrant fresh sweet basil, toasted pine nuts, aged pecorino, and cold-pressed olive oil.',
    price: 70,
    stock: 24,
    threshold: 15,
    unit: 'portions',
    colorHex: '#4F7942',
    accentHex: '#2F5225',
  },
  {
    name: 'Fiery Calabrian Arrabbiata',
    category: 'sauce',
    description: 'Slow-cooked spicy tomato reduction spiked with Calabrian chilies and oregano.',
    price: 55,
    stock: 26,
    threshold: 15,
    unit: 'portions',
    colorHex: '#B8291E',
    accentHex: '#7A160E',
  },

  // 5 Cheeses (Step 3)
  {
    name: 'Fresh Buffalo Mozzarella',
    category: 'cheese',
    description: 'Creamy fior di latte medallions that melt into tender milky pools.',
    price: 75,
    stock: 45,
    threshold: 15,
    unit: 'portions',
    colorHex: '#FFF8E7',
    accentHex: '#EFE2C1',
  },
  {
    name: 'Aged Sharp Cheddar',
    category: 'cheese',
    description: '12-month aged golden cheddar delivering a rich, nutty bite.',
    price: 80,
    stock: 35,
    threshold: 15,
    unit: 'portions',
    colorHex: '#F4B942',
    accentHex: '#D4921D',
  },
  {
    name: 'Quattro Formaggi Blend',
    category: 'cheese',
    description: 'Artisanal harmony of Mozzarella, Fontina, Gorgonzola, and Parmigiano-Reggiano.',
    price: 105,
    stock: 30,
    threshold: 15,
    unit: 'portions',
    colorHex: '#FCECC2',
    accentHex: '#DEC27D',
  },
  {
    name: 'Whipped Burrata Ricotta',
    category: 'cheese',
    description: 'Cloud-soft stracciatella cream finished with cracked pepper and lemon zest.',
    price: 115,
    stock: 22,
    threshold: 15,
    unit: 'portions',
    colorHex: '#FFFDF7',
    accentHex: '#E5DCCB',
  },
  {
    name: 'Plant-Based Cashew Mozza',
    category: 'cheese',
    description: '100% dairy-free cultured cashew mozzarella that stretches and browns cleanly.',
    price: 95,
    stock: 24,
    threshold: 15,
    unit: 'portions',
    colorHex: '#F7EBD3',
    accentHex: '#D9C5A0',
  },

  // 8 Vegetables (Step 4 — Multi-select)
  {
    name: 'Tri-Color Bell Peppers',
    category: 'veggie',
    description: 'Crisp fire-roasted red, yellow, and green bell pepper strips.',
    price: 30,
    stock: 60,
    threshold: 20,
    unit: 'portions',
    colorHex: '#E63946',
    accentHex: '#F4A261',
  },
  {
    name: 'Caramelized Red Onions',
    category: 'veggie',
    description: 'Thinly shaved purple onions sweetened lightly in balsamic glaze.',
    price: 25,
    stock: 65,
    threshold: 20,
    unit: 'portions',
    colorHex: '#9B4D82',
    accentHex: '#6B2C57',
  },
  {
    name: 'Charred Sweet Corn',
    category: 'veggie',
    description: 'Wood-oven blistered golden kernels with a pop of natural sweetness.',
    price: 30,
    stock: 55,
    threshold: 20,
    unit: 'portions',
    colorHex: '#F6C945',
    accentHex: '#C99714',
  },
  {
    name: 'Pickled Jalapeños',
    category: 'veggie',
    description: 'Zesty sliced green jalapeños for crisp heat and brightness.',
    price: 35,
    stock: 50,
    threshold: 20,
    unit: 'portions',
    colorHex: '#438A3E',
    accentHex: '#285C24',
  },
  {
    name: 'Kalamata Black Olives',
    category: 'veggie',
    description: 'Briny, pitted Mediterranean olives sliced into rich dark rings.',
    price: 40,
    stock: 48,
    threshold: 20,
    unit: 'portions',
    colorHex: '#2E2A36',
    accentHex: '#17141C',
  },
  {
    name: 'Cremini Mushrooms',
    category: 'veggie',
    description: 'Thyme-sautéed earthy cremini mushroom slices.',
    price: 45,
    stock: 44,
    threshold: 20,
    unit: 'portions',
    colorHex: '#9C8169',
    accentHex: '#634E3C',
  },
  {
    name: 'Organic Baby Spinach',
    category: 'veggie',
    description: 'Tender young spinach leaves wilted lightly over hot cheese.',
    price: 30,
    stock: 52,
    threshold: 20,
    unit: 'portions',
    colorHex: '#2D6A4F',
    accentHex: '#1B4332',
  },
  {
    name: 'Sun-Dried Cherry Tomatoes',
    category: 'veggie',
    description: 'Concentrated sweet-tart ruby tomatoes marinated in oregano oil.',
    price: 45,
    stock: 40,
    threshold: 20,
    unit: 'portions',
    colorHex: '#D62828',
    accentHex: '#9B1B1B',
  },
];

const INITIAL_PIZZAS = [
  {
    name: 'Margherita Classica DOP',
    tagline: 'Pure Neapolitan harmony in three iconic colors',
    description: 'Hand-tossed 48-hour dough topped with San Marzano marinara, fresh buffalo mozzarella, and sun-dried cherry tomatoes.',
    badge: 'Bestseller',
    price: 319,
    prepTimeMins: 16,
    rating: 4.9,
    spiceLevel: 'Mild',
    baseName: 'Classic Hand-Tossed',
    sauceName: 'San Marzano Marinara',
    cheeseName: 'Fresh Buffalo Mozzarella',
    veggieNames: ['Sun-Dried Cherry Tomatoes', 'Organic Baby Spinach'],
    accentColor: '#C84B31',
  },
  {
    name: 'Verde Pesto Giardino',
    tagline: 'Bright Genovese basil meets charred garden harvest',
    description: 'Wood-fired sourdough layered with Genovese basil pesto, whipped burrata ricotta, baby spinach, cremini mushrooms, and kalamata olives.',
    badge: 'Chef Signature',
    price: 449,
    prepTimeMins: 18,
    rating: 4.8,
    spiceLevel: 'Mild',
    baseName: 'Wood-Fired Sourdough',
    sauceName: 'Genovese Basil Pesto',
    cheeseName: 'Whipped Burrata Ricotta',
    veggieNames: ['Organic Baby Spinach', 'Cremini Mushrooms', 'Kalamata Black Olives'],
    accentColor: '#3E6B48',
  },
  {
    name: 'Diavola Arrabbiata',
    tagline: 'Calabrian chili heat balanced with sweet roasted peppers',
    description: 'Crisp Roman crust brushed with fiery arrabbiata sauce, fresh mozzarella, pickled jalapeños, tri-color bell peppers, and red onions.',
    badge: 'Spicy Favorite',
    price: 379,
    prepTimeMins: 15,
    rating: 4.7,
    spiceLevel: 'Fiery',
    baseName: 'Thin & Crispy Roman',
    sauceName: 'Fiery Calabrian Arrabbiata',
    cheeseName: 'Fresh Buffalo Mozzarella',
    veggieNames: ['Pickled Jalapeños', 'Tri-Color Bell Peppers', 'Caramelized Red Onions'],
    accentColor: '#B8291E',
  },
  {
    name: 'Smokehouse BBQ Harvest',
    tagline: 'Hickory smoke, molten cheddar, and sweet charred corn',
    description: 'Cheese-burst pan crust glazed in smoked hickory BBQ sauce with aged sharp cheddar, charred sweet corn, red onions, and bell peppers.',
    badge: 'Crowd Pleaser',
    price: 429,
    prepTimeMins: 20,
    rating: 4.8,
    spiceLevel: 'Medium',
    baseName: 'Cheese-Burst Deep Pan',
    sauceName: 'Smoked Hickory BBQ',
    cheeseName: 'Aged Sharp Cheddar',
    veggieNames: ['Charred Sweet Corn', 'Caramelized Red Onions', 'Tri-Color Bell Peppers'],
    accentColor: '#8B4513',
  },
  {
    name: 'Truffle Bianca Quattro',
    tagline: 'Four Italian cheeses on velvety roasted garlic cream',
    description: 'Wood-fired sourdough smothered in creamy garlic Alfredo, Quattro Formaggi blend, sautéed cremini mushrooms, and baby spinach.',
    badge: 'Artisan White',
    price: 459,
    prepTimeMins: 19,
    rating: 4.9,
    spiceLevel: 'Mild',
    baseName: 'Wood-Fired Sourdough',
    sauceName: 'Creamy Garlic Alfredo',
    cheeseName: 'Quattro Formaggi Blend',
    veggieNames: ['Cremini Mushrooms', 'Organic Baby Spinach'],
    accentColor: '#B68938',
  },
  {
    name: 'Mediterranean Whole-Grain Vegan',
    tagline: 'Wholesome, plant-forward, bursting with coastal flavor',
    description: 'Stone-milled whole wheat crust with San Marzano marinara, plant-based cashew mozzarella, kalamata olives, sun-dried tomatoes, and bell peppers.',
    badge: 'Plant-Based',
    price: 399,
    prepTimeMins: 17,
    rating: 4.7,
    spiceLevel: 'Mild',
    baseName: 'Whole Wheat Artisanal',
    sauceName: 'San Marzano Marinara',
    cheeseName: 'Plant-Based Cashew Mozza',
    veggieNames: ['Kalamata Black Olives', 'Sun-Dried Cherry Tomatoes', 'Tri-Color Bell Peppers'],
    accentColor: '#5B6E49',
  },
];

async function seedDatabase() {
  // 1. Seed Admin Account (strictly outside user registration)
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@fornovivo.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminName = process.env.ADMIN_NAME || 'Marco Rossi (Admin)';

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isVerified: true,
      phone: '+91 98000 00001',
      defaultAddress: 'Forno Vivo Flagship Kitchen, Bengaluru',
    });
    console.log(`[Seed] Created Admin account: ${adminEmail}`);
  }

  // 2. Seed Verified Demo Customer Account (for convenient testing/demoing alongside full registration flow)
  const demoEmail = 'customer@fornovivo.com';
  const existingCustomer = await User.findOne({ email: demoEmail });
  if (!existingCustomer) {
    await User.create({
      name: 'Aarav Sharma',
      email: demoEmail,
      password: 'User@123',
      role: 'user',
      isVerified: true,
      phone: '+91 98765 43210',
      defaultAddress: '42 Indiranagar 100ft Road, Bengaluru 560038',
    });
    console.log(`[Seed] Created Demo Customer account: ${demoEmail} / User@123`);
  }

  // 3. Seed Inventory Items (idempotent)
  for (const item of INITIAL_INVENTORY) {
    await InventoryItem.updateOne(
      { name: item.name },
      { $setOnInsert: item },
      { upsert: true }
    );
  }

  // 4. Seed Signature Pizzas (idempotent)
  for (const pizza of INITIAL_PIZZAS) {
    await Pizza.updateOne(
      { name: pizza.name },
      { $setOnInsert: pizza },
      { upsert: true }
    );
  }

  console.log('[Seed] Inventory & Signature Menu verified.');
}

module.exports = { seedDatabase, INITIAL_INVENTORY, INITIAL_PIZZAS };
