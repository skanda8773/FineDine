const express = require('express');

module.exports = ({ models }) => {
  const router = express.Router();

  router.post('/api/reservations', async (req, res) => {
    try {
      const payload = { ...req.body };
      if (req.body.userPhone) payload.userPhone = req.body.userPhone;

      const r = await models.Reservation.create(payload);
      res.json({ ok: true, reservation: r });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to save reservation' });
    }
  });

  router.get('/api/reservations', async (req, res) => {
    try {
      const { userPhone } = req.query;
      if (!userPhone) return res.json({ reservations: [] });

      const reservations = await models.Reservation.find({ userPhone }).sort({ createdAt: -1 });
      res.json({ reservations });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch reservations' });
    }
  });

  // DELETE /api/reservations/:id?userPhone=
  router.delete('/api/reservations/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { userPhone } = req.query;

      // find the reservation first
      const existing = await models.Reservation.findById(id);
      if (!existing) {
        console.warn('DELETE reservation: not found', { id, userPhone });
        return res.status(404).json({ error: 'Reservation not found' });
      }

      // if userPhone provided, ensure it matches the reservation's userPhone
      if (userPhone && String(existing.userPhone || '') !== String(userPhone)) {
        console.warn('DELETE reservation: userPhone mismatch', { id, userPhone, existingUserPhone: existing.userPhone });
        return res.status(403).json({ error: 'Permission denied' });
      }

      await models.Reservation.deleteOne({ _id: id });
      res.json({ ok: true });
    } catch (e) {
      console.error('DELETE /api/reservations/:id error', e);
      res.status(500).json({ error: 'Failed to delete reservation' });
    }
  });

  // PUT /api/reservations/:id (update reservation) - requires matching userPhone when provided
  router.put('/api/reservations/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const { userPhone } = req.query;
      const payload = { ...req.body };

      const filter = { _id: id };
      if (userPhone) filter.userPhone = userPhone;

      const updated = await models.Reservation.findOneAndUpdate(filter, { $set: payload }, { new: true });
      if (!updated) return res.status(404).json({ error: 'Reservation not found or permission denied' });

      res.json({ ok: true, reservation: updated });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to update reservation' });
    }
  });

  return router;
};
