const express = require('express');

module.exports = ({ models }) => {
  const router = express.Router();

  // Create checkout record
  router.post('/api/checkouts', async (req, res) => {
    try {
      const { sessionId, userPhone, name, mobile, address, subtotal, deliveryFee, total, restaurantName, userName } = req.body;
      const payload = { sessionId, userPhone, name, mobile, address, subtotal, deliveryFee, total, restaurantName, userName };
      const chk = await models.Checkout.create(payload);
      console.log('POST /api/checkouts created:', String(chk._id));
      res.json({ checkoutId: chk._id, checkout: chk });
    } catch (e) {
      console.error('Failed to create checkout', e);
      res.status(500).json({ error: 'Failed to create checkout', details: e?.message || String(e) });
    }
  });

  // optional: fetch a checkout
  router.get('/api/checkouts/:id', async (req, res) => {
    try {
      const chk = await models.Checkout.findById(req.params.id);
      if (!chk) return res.status(404).json({ error: 'Not found' });
      res.json({ checkout: chk });
    } catch (e) {
      console.error('Failed to fetch checkout', e);
      res.status(500).json({ error: 'Failed to fetch checkout' });
    }
  });

  return router;
};
