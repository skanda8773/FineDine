const express = require('express');

module.exports = ({ models, twilioClient, twilioFrom }) => {
  const router = express.Router();

  // POST /api/send-otp { phone }
  router.post('/api/send-otp', async (req, res) => {
    try {
      const { phone } = req.body;
      if (!phone) return res.status(400).json({ error: 'Phone required' });

      const code = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 5); // 5 minutes

      await models.Otp.create({ phone, code, expiresAt });

      if (twilioClient && twilioFrom) {
        try {
          await twilioClient.messages.create({
            body: `Your Fine Dine OTP is ${code}`,
            from: twilioFrom,
            to: phone,
          });
        } catch (twErr) {
          console.warn('Twilio send failed:', twErr.message || twErr);
          console.log('OTP for', phone, 'is', code);
        }
      } else {
        console.log('OTP for', phone, 'is', code);
      }

      res.json({ ok: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to send OTP' });
    }
  });

  // POST /api/verify-otp { phone, code }
  router.post('/api/verify-otp', async (req, res) => {
    try {
      const { phone, code, name } = req.body;
      if (!phone || !code) return res.status(400).json({ error: 'Phone and code required' });

      const otp = await models.Otp.findOne({ phone, code }).sort({ createdAt: -1 });
      if (!otp || new Date() > new Date(otp.expiresAt)) {
        return res.status(400).json({ error: 'Invalid or expired code' });
      }

      let user = await models.User.findOne({ phone });
      if (!user) {
        user = await models.User.create({ phone, name: name || '' });
      } else {
        if (name && !user.name) {
          user.name = name;
          await user.save();
        }
      }

      const sessionId = 'sess_' + Math.random().toString(36).slice(2, 12);
      await models.Session.create({ sessionId });

      res.json({ ok: true, user: { phone: user.phone, name: user.name }, sessionId });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to verify OTP' });
    }
  });

  return router;
};
