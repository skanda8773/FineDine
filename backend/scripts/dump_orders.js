require('dotenv').config();
const mongoose = require('mongoose');

async function main() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
  console.log('Connected to MongoDB');
  const models = require('../models');
  const orders = await models.Order.find().limit(25).lean();
  for (const o of orders) {
    console.log('ORDER', String(o._id));
    console.log(JSON.stringify(o.items, null, 2));
  }
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1) });
