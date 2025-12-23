const express = require('express');

module.exports = ({ models }) => {
  const router = express.Router();

  router.post('/api/session', async (req, res) => {
    try {
      let sessionId = req.body?.sessionId;

      if (!sessionId) {
        sessionId = 'sess_' + Math.random().toString(36).slice(2, 12);
        await models.Session.create({ sessionId });
      }

      res.json({ sessionId });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to create session' });
    }
  });

  return router;
};
