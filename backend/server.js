require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();

/* ---------------- MIDDLEWARE ---------------- */
app.use(
  cors({
    origin: 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

/* ---------------- MONGO CONNECTION ---------------- */
if (!process.env.MONGO_URI) {
  console.error(
    '❌ MongoDB error: MONGO_URI is not set. Create a .env file with MONGO_URI or set the environment variable. See .env.example'
  );
} else {
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB connected'))
    .catch((err) => console.error('❌ MongoDB error:', err));
}

/* ---------------- MODELS (centralized) ---------------- */
const models = require('./models');

/* ---------------- MAILTRAP SETUP ---------------- */
const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST, // sandbox.smtp.mailtrap.io
  port: process.env.MAIL_PORT, // 2525
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

/* ---------------- TWILIO / OTP HELPERS ---------------- */
const twilioSid = process.env.TWILIO_SID;
// support either TWILIO_AUTH or TWILIO_TOKEN (the example used TWILIO_TOKEN)
const twilioAuth = process.env.TWILIO_AUTH || process.env.TWILIO_TOKEN;
const twilioFrom = process.env.TWILIO_FROM;
let twilioClient = null;
if (twilioSid && twilioAuth) {
  try {
    const twilio = require('twilio');
    twilioClient = twilio(twilioSid, twilioAuth);
    console.log('✅ Twilio configured');
  } catch (e) {
    console.warn('Twilio not available', e.message);
    twilioClient = null;
  }
}

/* ---------------- MOUNT ROUTES ---------------- */
app.use(require('./routes/session')({ models }));
app.use(require('./routes/auth')({ models, twilioClient, twilioFrom }));
app.use(require('./routes/orders')({ models }));
app.use(require('./routes/reservations')({ models }));
app.use(require('./routes/contact')({ models, transporter }));
app.use(require('./routes/menu')({ models }));
app.use(require('./routes/checkouts')({ models }));
app.use(require('./routes/cart')({ models }));
app.use(require('./routes/restaurants')({ models }));

// Debug route: list registered routes (useful when debugging 404s)
app.get('/__routes', (req, res) => {
  try {
    const routes = [];
    app._router.stack.forEach((middleware) => {
      if (middleware.route) {
        // routes registered directly on the app
        const path = middleware.route.path;
        const methods = Object.keys(middleware.route.methods).map((m) => m.toUpperCase());
        routes.push({ path, methods });
      } else if (middleware.name === 'router' && middleware.handle && middleware.handle.stack) {
        // router middleware
        middleware.handle.stack.forEach((handler) => {
          if (handler.route) {
            const path = handler.route.path;
            const methods = Object.keys(handler.route.methods).map((m) => m.toUpperCase());
            routes.push({ path, methods });
          }
        });
      }
    });
    res.json({ routes });
  } catch (e) {
    res.status(500).json({ error: 'Failed to enumerate routes' });
  }
});

/* ---------------- SERVER START ---------------- */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
