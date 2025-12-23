require('dotenv').config();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const mongoose = require('mongoose');

(async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error('MONGO_URI not set in .env');
      process.exit(1);
    }

    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // use centralized models
    const models = require('./models');
    const MenuItem = models.MenuItem;

    // load frontend dishes file
    const dishesPath = path.resolve(__dirname, '..', 'frontend', 'src', 'data', 'dishes.js');
    let code = fs.readFileSync(dishesPath, 'utf8');

    // strip ESM export to make the file evaluable in this context
    code = code.replace(/export\s+const\s+allDishes\s*=\s*/, 'const allDishes = ');

    // evaluate file and extract `allDishes`
    const sandbox = {};
    vm.createContext(sandbox);
    // run code and capture allDishes into sandbox.result
    vm.runInContext(code + '\nresult = allDishes;', sandbox);
    const dishes = sandbox.result;
    if (!Array.isArray(dishes)) {
      throw new Error('Failed to parse dishes array from ' + dishesPath);
    }

    const restaurantName = process.env.SEED_RESTAURANT_NAME || 'Demo';
    const restaurantCity = process.env.SEED_RESTAURANT_CITY || 'City';

    let upserted = 0;
    for (const d of dishes) {
      const payload = {
        itemId: d.id,
        name: d.name,
        price: d.price,
        category: d.category,
        desc: d.desc,
        img: d.img,
        restaurantName,
        restaurantCity,
      };

      const res = await MenuItem.updateOne(
        { itemId: payload.itemId, restaurantName, restaurantCity },
        { $set: payload },
        { upsert: true }
      );
      if (res.upserted || res.modifiedCount) upserted++;
    }

    console.log(`Seed complete. Upserted/updated ${upserted} items.`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err && err.message ? err.message : err);
    process.exit(1);
  }
})();
