const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');

module.exports = ({ models }) => {
  const router = express.Router();

  // Create order
  router.post('/api/orders', async (req, res) => {
    try {
      const { sessionId, userPhone, restaurantName, restaurantCity, items, dishName, qty, price, total } = req.body;

      // accept either items array OR parallel arrays (dishName, qty, price)
      let names = [];
      let qtys = [];
      let prices = [];
      let itemIds = [];

      if (Array.isArray(items) && items.length > 0) {
        items.forEach((it) => {
          itemIds.push(it.itemId || it.id || null);
          names.push(it.name || '');
          prices.push(Number(it.price || 0));
          qtys.push(Number(it.qty || it.quantity || 1));
        });
      } else if (Array.isArray(dishName)) {
        names = dishName.map((n) => String(n));
        qtys = Array.isArray(qty) ? qty.map((q) => Number(q || 1)) : names.map(() => Number(qty || 1));
        prices = Array.isArray(price) ? price.map((p) => Number(p || 0)) : names.map(() => Number(price || 0));
      } else if (dishName) {
        // single value
        names = [String(dishName)];
        qtys = [Number(qty || 1)];
        prices = [Number(price || 0)];
      }

      const computedTotal = Number(total || names.reduce((s, _, i) => s + (Number(prices[i] || 0) * Number(qtys[i] || 1)), 0));

      const orderPayload = {
        sessionId,
        userPhone,
        restaurantName,
        restaurantCity,
        itemId: itemIds,
        dishName: names,
        qty: qtys,
        price: prices,
        total: computedTotal,
      };

      // associate checkout record if provided (store reference)
      if (req.body.checkoutId) {
        orderPayload.checkoutId = req.body.checkoutId;
      }

      // ensure a short human-friendly orderId is present
      if (!orderPayload.orderId) {
        try {
          orderPayload.orderId = `OD-${crypto.randomBytes(3).toString('hex')}`;
        } catch (e) {
          orderPayload.orderId = `OD-${Math.random().toString(36).slice(2,8)}`;
        }
      }

      const order = await models.Order.create(orderPayload);
      console.log('POST /api/orders saved orderId:', order._id);

      // for compatibility with frontend, construct an `items` array in response
      const respOrder = order.toObject();
      // try to enrich with img by looking up MenuItem by id or name
      const ids = (respOrder.itemId || []).filter(Boolean);
      const respNames = (respOrder.dishName || []).filter(Boolean);
      const menuMapById = {};
      const menuMapByName = {};
      try {
        const menuItems = await models.MenuItem.find({
          $or: [ { itemId: { $in: ids } }, { name: { $in: respNames } } ],
        }).lean();
        menuItems.forEach((m) => { if (m.itemId) menuMapById[String(m.itemId)] = m; if (m.name) menuMapByName[String(m.name)] = m; });
      } catch (e) {}

      respOrder.items = (respOrder.dishName || []).map((n, i) => {
        const id = respOrder.itemId?.[i] || null;
        const name = respOrder.dishName?.[i] || n;
        const menu = id ? menuMapById[id] : (menuMapByName[name] || null);
        const img = respOrder.items?.[i]?.img || menu?.img || null;
        return {
          itemId: id,
          name: name,
          price: respOrder.price?.[i] ?? 0,
          qty: respOrder.qty?.[i] ?? 1,
          img,
        };
      });

      res.json({ orderId: order._id, order: respOrder });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to create order' });
    }
  });

  // Get orders by session OR userPhone
  router.get('/api/orders', async (req, res) => {
    try {
      const { sessionId, userPhone } = req.query;

      if (userPhone) {
        const orders = await models.Order.find({ userPhone }).sort({ createdAt: -1 });
        // provide `items` array for frontend compatibility
        // enrich with menu images where possible
        const allItemIds = [].concat(...orders.map((o) => (o.itemId || []).filter(Boolean)));
        const allNames = [].concat(...orders.map((o) => (o.dishName || []).filter(Boolean)));
        const menuMapById = {};
        const menuMapByName = {};
        try {
          const menuItems = await models.MenuItem.find({
            $or: [
              { itemId: { $in: allItemIds } },
              { name: { $in: allNames } },
            ],
          }).lean();
          menuItems.forEach((m) => {
            if (m.itemId) menuMapById[String(m.itemId)] = m;
            if (m.name) menuMapByName[String(m.name)] = m;
          });
        } catch (e) {}

        const mapped = orders.map((o) => {
          const oo = o.toObject();
          if (!oo.items) {
            oo.items = (oo.dishName || []).map((n, i) => {
              const id = oo.itemId?.[i] || null;
              const name = oo.dishName?.[i] || n;
              const menu = id ? menuMapById[id] : (menuMapByName[name] || null);
              return {
                itemId: id,
                name: name,
                price: oo.price?.[i] ?? 0,
                qty: oo.qty?.[i] ?? 1,
                img: menu?.img || null,
              };
            });
          }
          return oo;
        });
        return res.json({ orders: mapped });
      }

      if (!sessionId) return res.json({ orders: [] });

      const orders = await models.Order.find({ sessionId }).sort({ createdAt: -1 });
      const mapped = orders.map((o) => {
        const oo = o.toObject();
        if (!oo.items) {
          oo.items = (oo.dishName || []).map((n, i) => ({
            itemId: oo.itemId?.[i] || null,
            name: oo.dishName?.[i] || n,
            price: oo.price?.[i] ?? 0,
            qty: oo.qty?.[i] ?? 1,
          }));
        }
        return oo;
      });
      res.json({ orders: mapped });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });

  // Get single order
  router.get('/api/orders/:id', async (req, res) => {
    try {
      // validate id to avoid Mongoose CastError for invalid ids
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ error: 'Invalid order id' });
      }
      const order = await models.Order.findById(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      const respOrder = order.toObject();

      // try to enrich with img by looking up MenuItem by id or name
      const ids = (respOrder.itemId || []).filter(Boolean);
      const respNames = (respOrder.dishName || []).filter(Boolean);
      const menuMapById = {};
      const menuMapByName = {};
      try {
        const menuItems = await models.MenuItem.find({
          $or: [ { itemId: { $in: ids } }, { name: { $in: respNames } } ],
        }).lean();
        menuItems.forEach((m) => { if (m.itemId) menuMapById[String(m.itemId)] = m; if (m.name) menuMapByName[String(m.name)] = m; });
      } catch (e) {}

      // Preserve existing items if they are present (older orders may have `items` array)
      if (!Array.isArray(respOrder.items) || respOrder.items.length === 0) {
        respOrder.items = (respOrder.dishName || []).map((n, i) => {
          const id = respOrder.itemId?.[i] || null;
          const name = respOrder.dishName?.[i] || n;
          const menu = id ? menuMapById[id] : (menuMapByName[name] || null);
          return {
            itemId: id,
            name: name,
            price: respOrder.price?.[i] ?? 0,
            qty: respOrder.qty?.[i] ?? 1,
            img: menu?.img || null,
          };
        });
      } else {
        // Ensure each existing item has img (try to fill from menu lookup or parallel arrays)
        respOrder.items = respOrder.items.map((it, i) => {
          const id = it.itemId || respOrder.itemId?.[i] || null;
          const name = it.name || respOrder.dishName?.[i] || '';
          const menu = id ? menuMapById[id] : (menuMapByName[name] || null);
          return {
            itemId: id,
            name: it.name || name,
            price: it.price ?? respOrder.price?.[i] ?? 0,
            qty: it.qty ?? respOrder.qty?.[i] ?? 1,
            img: it.img || menu?.img || null,
          };
        });
      }

      res.json({ order: respOrder });
    } catch (e) {
      console.error('GET /api/orders/:id error:', e && e.stack ? e.stack : e);
      res.status(500).json({ error: 'Failed to fetch order', details: e?.message || String(e) });
    }
  });

  return router;
};
