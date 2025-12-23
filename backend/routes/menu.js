const express = require('express');

module.exports = ({ models }) => {
  const router = express.Router();

  // GET /api/menu
  router.get('/api/menu', async (req, res) => {
    try {
      const { restaurantName, city, category, search } = req.query;

      const filter = {};
      if (restaurantName) filter.restaurantName = restaurantName;
      if (city) filter.restaurantCity = city;
      if (category) filter.category = category;
      if (search) filter.name = { $regex: search, $options: 'i' };

      const items = await models.MenuItem.find(filter).sort({ createdAt: 1 });
      res.json({ items });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch menu' });
    }
  });

  // POST /api/menu
  router.post('/api/menu', async (req, res) => {
    try {
      const payload = { ...req.body };
      const item = await models.MenuItem.create(payload);
      res.json({ ok: true, item });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to create menu item' });
    }
  });

  return router;
};
