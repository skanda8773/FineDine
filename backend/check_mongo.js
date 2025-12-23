require('dotenv').config();
const mongoose = require('mongoose');

(async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('ERROR: MONGO_URI is not set in backend/.env');
    process.exit(1);
  }

  // mask password for safe logging
  const masked = uri.replace(/(\/\/[^:]+:)([^@]+)(@)/, '$1****$3');
  console.log('Using MONGO_URI:', masked);

  try {
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true, serverSelectionTimeoutMS: 10000 });
    console.log('✅ MongoDB connection successful');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ MongoDB connection failed');
    console.error(err && err.message ? err.message : err);
    if (err && err.reason) console.error('Reason:', err.reason);
    process.exit(1);
  }
})();
