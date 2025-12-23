require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');

async function main() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');
  const models = require('../models');
  const { Order, MenuItem } = models;

  let allDishes = [];
  try {
    allDishes = require(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'data', 'dishes.js')).allDishes || [];
  } catch (e) {
    console.warn('Could not load frontend allDishes fallback:', e.message);
  }

  const orders = await Order.find().cursor();
  let processed = 0;
  for (let ord = await orders.next(); ord != null; ord = await orders.next()) {
    let changed = false;
    if (!Array.isArray(ord.items)) ord.items = [];
    for (let i = 0; i < ord.items.length; i++) {
      const it = ord.items[i] || {};
      const normalized = {};
      normalized.itemId = it.itemId || it.id || null;
      // try to find menu
      let menu = null;
      if (normalized.itemId) menu = await MenuItem.findOne({ itemId: String(normalized.itemId) }).lean();
      if (!menu && it.id) {
        try { menu = await MenuItem.findById(it.id).lean(); } catch(e) { menu = null }
      }
      if (!menu && allDishes && normalized.itemId) {
        menu = allDishes.find((d) => String(d.id) === String(normalized.itemId));
      }

      normalized.name = it.name || (menu && (menu.name || menu.title)) || 'Item';
      normalized.price = Number(it.price ?? (menu && (menu.price || 0)) ?? 0);
      normalized.qty = Number(it.qty ?? it.quantity ?? 1);
      normalized.img = it.img || (menu && (menu.img || menu.image)) || '/images/placeholder.png';

      // replace item
      ord.items[i] = normalized;
      changed = true;
    }

    if (changed) {
      try {
        await ord.save();
        processed++;
      } catch (e) {
        console.error('Failed to save', ord._id, e.message);
      }
    }
  }

  console.log('Normalization complete. Orders processed:', processed);
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e)=>{ console.error(e); process.exit(1) });
