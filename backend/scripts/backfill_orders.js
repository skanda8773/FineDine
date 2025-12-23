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

  // local fallback data
  let allDishes = [];
  try {
    allDishes = require(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'data', 'dishes.js')).allDishes || [];
  } catch (e) {
    console.warn('Could not load frontend allDishes fallback:', e.message);
  }

  // find orders that have items with missing name/price/qty
  const orders = await Order.find({
    $and: [
      { items: { $exists: true } },
      { items: { $not: { $size: 0 } } },
      {
        $or: [
          { items: { $elemMatch: { name: { $exists: false } } } },
          { items: { $elemMatch: { price: { $exists: false } } } },
          { items: { $elemMatch: { qty: { $exists: false } } } },
        ],
      },
    ],
  }).limit(1000);

  console.log('Orders to process:', orders.length);

  let updatedCount = 0;

  for (const ord of orders) {
    let changed = false;
    for (let i = 0; i < ord.items.length; i++) {
      const it = ord.items[i];
      const needsName = !it.name;
      const needsPrice = typeof it.price === 'undefined' || it.price === null;
      const needsQty = typeof it.qty === 'undefined' || it.qty === null;

      if (!needsName && !needsPrice && !needsQty) continue;

      // try to find MenuItem by itemId or by id
      let menu = null;
      if (it.itemId) {
        menu = await MenuItem.findOne({ itemId: String(it.itemId) }).lean();
      }
      if (!menu && it.id) {
        // in some older orders items saved with id pointing to menu _id
        try {
          menu = await MenuItem.findById(it.id).lean();
        } catch (e) {
          menu = null;
        }
      }

      // fallback to frontend allDishes by id match
      if (!menu && allDishes && it.itemId) {
        menu = allDishes.find((d) => String(d.id) === String(it.itemId));
      }

      if (menu) {
        if (needsName && menu.name) {
          ord.items[i].name = menu.name;
          changed = true;
        }
        if (needsPrice && (menu.price || menu.price === 0)) {
          ord.items[i].price = Number(menu.price || 0);
          changed = true;
        }
        if (needsQty) {
          ord.items[i].qty = Number(it.qty || it.quantity || 1);
          changed = true;
        }
      } else {
        // if no menu found, at least fill defaults
        if (needsName) {
          ord.items[i].name = ord.items[i].name || 'Item';
          changed = true;
        }
        if (needsPrice) {
          ord.items[i].price = Number(ord.items[i].price || 0);
          changed = true;
        }
        if (needsQty) {
          ord.items[i].qty = Number(ord.items[i].qty || ord.items[i].quantity || 1);
          changed = true;
        }
      }
    }

    if (changed) {
      try {
        await ord.save();
        updatedCount++;
        console.log('Updated order', ord._id);
      } catch (e) {
        console.error('Failed to save order', ord._id, e.message);
      }
    }
  }

  console.log('Backfill complete. Orders updated:', updatedCount);
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
