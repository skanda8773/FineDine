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

    const models = require('./models');
    const Restaurant = models.Restaurant;

    const restaurantsPath = path.resolve(__dirname, '..', 'frontend', 'src', 'data', 'restaurants.js');
    let code = fs.readFileSync(restaurantsPath, 'utf8');

    // remove ESM `export` keywords so the file can be evaluated in this context
    code = code.replace(/export\s+const\s+/g, 'const ');

    const sandbox = {};
    vm.createContext(sandbox);
    vm.runInContext(code + '\nresult = RESTAURANTS;', sandbox);
    const restaurants = sandbox.result;
    if (!Array.isArray(restaurants)) {
      throw new Error('Failed to parse RESTAURANTS from ' + restaurantsPath);
    }

    let upserted = 0;
    for (const r of restaurants) {
      const payload = {
        restId: r.id,
        name: r.name,
        city: r.city,
        rating: r.rating,
        eta: r.eta,
        image: r.image,
        offers: r.offers || [],
        menu: r.menu || [],
      };

      const res = await Restaurant.updateOne(
        { restId: payload.restId },
        { $set: payload },
        { upsert: true }
      );
      if (res.upserted || res.modifiedCount) upserted++;
    }

    console.log(`Seed complete. Upserted/updated ${upserted} restaurants.`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err && err.message ? err.message : err);
    process.exit(1);
  }
})();
