const express = require('express');
const mongoose = require('mongoose');

module.exports = ({ models }) => {
  const router = express.Router();

  // Get cart by userPhone
  router.get('/api/cart/:userPhone', async (req, res) => {
    try {
      const { userPhone } = req.params;
      // prefer active cart for responses
      const cart = await models.Cart.findOne({ userPhone, active: true }).lean();
      if (!cart) return res.json({ cart: { userPhone, items: [], subtotal: 0 } });
      res.json({ cart });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch cart' });
    }
  });

  // Add or increment an item in cart
  router.post('/api/cart/:userPhone/items', async (req, res) => {
    try {
      const { userPhone } = req.params;
      const payload = req.body || {};
      const { itemId, name, price = 0, qty = 1, restaurantName, restaurantCity, img } = payload;

      if (!itemId && !name) return res.status(400).json({ error: 'itemId or name required' });

      // prefer active cart; if none exists create a new active cart
      let cart = await models.Cart.findOne({ userPhone, active: true });
      if (!cart) {
        cart = new models.Cart({
          userPhone,
          userName: payload.userName || undefined,
          offers: Array.isArray(payload.offers) ? payload.offers : [],
          couponCode: payload.couponCode || undefined,
          items: [],
          active: true,
        });
      }
      if (!cart) {
        cart = new models.Cart({
          userPhone,
          userName: payload.userName || undefined,
          offers: Array.isArray(payload.offers) ? payload.offers : [],
          couponCode: payload.couponCode || undefined,
          items: [],
        });
      }

      const existing = cart.items.find((it) => String(it.itemId) === String(itemId) && itemId);
      if (existing) {
        existing.qty = Number(existing.qty || 0) + Number(qty || 1);
        existing.price = Number(price || existing.price || 0);
      } else {
        cart.items.push({ itemId, name, price: Number(price || 0), qty: Number(qty || 1), restaurantName, restaurantCity, img });
      }

      // update cart-level optional fields if provided
      if (typeof payload.userName !== 'undefined') cart.userName = payload.userName;
      if (typeof payload.offers !== 'undefined') cart.offers = Array.isArray(payload.offers) ? payload.offers : cart.offers;
      if (typeof payload.couponCode !== 'undefined') cart.couponCode = payload.couponCode;

      // recompute subtotal
      cart.subtotal = cart.items.reduce((s, it) => s + (Number(it.price || 0) * Number(it.qty || 0)), 0);

      await cart.save();
      res.json({ cart: cart.toObject() });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to add item to cart' });
    }
  });

  // Update item quantity or replace item fields
  router.put('/api/cart/:userPhone/items/:itemId', async (req, res) => {
    try {
      const { userPhone, itemId } = req.params;
      const { qty, price, name, restaurantName, restaurantCity, img, userName, offers, couponCode } = req.body || {};

      const cart = await models.Cart.findOne({ userPhone });
      if (!cart) return res.status(404).json({ error: 'Cart not found' });

      const idx = cart.items.findIndex((it) => String(it.itemId) === String(itemId));
      if (idx === -1) return res.status(404).json({ error: 'Item not found in cart' });

      if (typeof qty !== 'undefined') {
        cart.items[idx].qty = Number(qty);
      }
      if (typeof price !== 'undefined') cart.items[idx].price = Number(price);
      if (typeof name !== 'undefined') cart.items[idx].name = name;
      if (typeof restaurantName !== 'undefined') cart.items[idx].restaurantName = restaurantName;
      if (typeof restaurantCity !== 'undefined') cart.items[idx].restaurantCity = restaurantCity;
      if (typeof img !== 'undefined') cart.items[idx].img = img;

      // allow updating cart-level metadata
      if (typeof userName !== 'undefined') cart.userName = userName;
      if (typeof offers !== 'undefined') cart.offers = Array.isArray(offers) ? offers : cart.offers;
      if (typeof couponCode !== 'undefined') cart.couponCode = couponCode;

      // if qty <= 0 remove item
      if (Number(cart.items[idx].qty || 0) <= 0) {
        cart.items.splice(idx, 1);
      }

      cart.subtotal = cart.items.reduce((s, it) => s + (Number(it.price || 0) * Number(it.qty || 0)), 0);

      if ((cart.items || []).length === 0) {
        // user removed last item -> delete all cart documents for this user
        await models.Cart.deleteMany({ userPhone });
        return res.json({ cart: { userPhone, items: [], subtotal: 0 } });
      }

      await cart.save();
      res.json({ cart: cart.toObject() });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to update cart item' });
    }
  });

  // Remove item from cart
  router.delete('/api/cart/:userPhone/items/:itemId', async (req, res) => {
    try {
      const { userPhone, itemId } = req.params;
      const cart = await models.Cart.findOne({ userPhone });
      if (!cart) return res.status(404).json({ error: 'Cart not found' });

      const before = cart.items.length;
      cart.items = cart.items.filter((it) => String(it.itemId) !== String(itemId));
      if (cart.items.length === before) return res.status(404).json({ error: 'Item not found in cart' });

      cart.subtotal = cart.items.reduce((s, it) => s + (Number(it.price || 0) * Number(it.qty || 0)), 0);

      if ((cart.items || []).length === 0) {
        // last item removed -> delete all cart documents for this user
        await models.Cart.deleteMany({ userPhone });
        return res.json({ cart: { userPhone, items: [], subtotal: 0 } });
      }

      await cart.save();
      res.json({ cart: cart.toObject() });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to remove item from cart' });
    }
  });

  // Clear entire cart (default: clear active carts). If ?all=true delete all cart documents for the user.
  router.delete('/api/cart/:userPhone', async (req, res) => {
    try {
      const { userPhone } = req.params;
      const { all } = req.query;
      if (all === 'true') {
        await models.Cart.deleteMany({ userPhone });
        return res.json({ ok: true });
      }

      // delete active carts only
      await models.Cart.deleteMany({ userPhone, active: true });
      return res.json({ ok: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to clear cart' });
    }
  });

  // Deactivate current active carts for a user (used when an order is placed)
  router.post('/api/cart/:userPhone/deactivate', async (req, res) => {
    try {
      const { userPhone } = req.params;
      await models.Cart.updateMany({ userPhone, active: true }, { $set: { active: false } });
      res.json({ ok: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to deactivate cart' });
    }
  });

  return router;
};
