const express = require('express');

module.exports = ({ models }) => {
  const router = express.Router();

  // GET /api/restaurants  -> optional query: ?city=CityName
  router.get('/api/restaurants', async (req, res) => {
    try {
      const { city, q } = req.query;
      const filter = {};
      if (city) filter.city = city;
      if (q) filter.name = { $regex: q, $options: 'i' };

      const restaurants = await models.Restaurant.find(filter).sort({ name: 1 });
      res.json({ restaurants });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch restaurants' });
    }
  });

  // GET /api/restaurants/:id  -> fetch single restaurant by restId
  router.get('/api/restaurants/:id', async (req, res) => {
    try {
      const rest = await models.Restaurant.findOne({ restId: req.params.id });
      if (!rest) return res.status(404).json({ error: 'Restaurant not found' });
      res.json({ restaurant: rest });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch restaurant' });
    }
  });

  return router;
};
