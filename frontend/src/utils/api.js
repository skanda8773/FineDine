// frontend/src/utils/api.js

const BACKEND_URL = "http://localhost:4000";

/* ---------------- CORE API ---------------- */
async function api(path, options = {}) {
  const res = await fetch(BACKEND_URL + path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) throw data;
  return data;
}

/* ---------------- SESSION ---------------- */
export async function getSessionId() {
  let sid = localStorage.getItem("df_session_id");
  if (sid) return sid;

  const res = await api("/api/session", { method: "POST" });
  sid = res.sessionId;
  localStorage.setItem("df_session_id", sid);
  return sid;
}

/* ---------------- AUTH (OTP) ---------------- */
export async function sendOtp(phone) {
  return api("/api/send-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export async function verifyOtp(phone, code, name) {
  const res = await api("/api/verify-otp", {
    method: "POST",
    body: JSON.stringify({ phone, code, name }),
  });

  // store user and sessionId locally
  if (res?.user) {
    localStorage.setItem("df_user", JSON.stringify(res.user));
  }
  if (res?.sessionId) {
    localStorage.setItem("df_session_id", res.sessionId);
  }

  // If there is a local cart, sync it to the server for this user
  try {
    const local = getCart();
    if (local && local.length > 0 && res?.user?.phone) {
      const userPhone = res.user.phone;
      // clear server cart and re-add items to ensure parity
      await api(`/api/cart/${encodeURIComponent(userPhone)}`, { method: 'DELETE' });
      const rest = getCartRestaurant();
      for (const it of local) {
          await api(`/api/cart/${encodeURIComponent(userPhone)}/items`, {
            method: 'POST',
            body: JSON.stringify({
              itemId: it.id || it.itemId || null,
              name: it.name || it.title || null,
              price: Number(it.price || 0),
              qty: Number(it.qty || it.quantity || 1),
              restaurantName: rest?.name,
              restaurantCity: rest?.city,
              userName: res.user?.name || null,
              offers: (() => { try { return JSON.parse(localStorage.getItem('df_restaurant_offers') || '[]'); } catch { return []; } })(),
              couponCode: localStorage.getItem('df_cart_coupon') || null,
            }),
          });
      }
    }
  } catch (e) {
    console.warn('Failed to sync local cart to server', e);
  }

  window.dispatchEvent(new Event("auth-changed"));
  return res.user;
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("df_user") || "null");
  } catch {
    return null;
  }
}

export function logout() {
  // clear user-specific data as requested by user
  localStorage.removeItem("df_user");
  localStorage.removeItem("df_session_id");
  localStorage.removeItem("cart");
  localStorage.removeItem("df_cart_restaurant");
  // clear stored reservations on logout
  localStorage.removeItem("df_reservations");
  window.dispatchEvent(new Event("auth-changed"));
  window.dispatchEvent(new Event("cart-updated"));
}

export function isLoggedIn() {
  return !!getCurrentUser();
}

/* ---------------- CART ---------------- */
export function getCart() {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
}

export function setCart(cart, options = { deleteOnEmpty: true }) {
  localStorage.setItem("cart", JSON.stringify(cart || []));
  window.dispatchEvent(new Event("cart-updated"));

  // mirror full cart to backend when user is logged in (fire-and-forget)
  (async () => {
    try {
      const user = getCurrentUser();
      if (!user) return;
      const userPhone = user.phone;
      const rest = getCartRestaurant();

      // If cart is empty
      if (!cart || (Array.isArray(cart) && cart.length === 0)) {
        if (options.deleteOnEmpty !== false) {
          // delete active carts on server (default behavior)
          await api(`/api/cart/${encodeURIComponent(userPhone)}`, { method: 'DELETE' });
        } else {
          // do not modify server cart (used when order is placed and we want to keep DB doc)
        }
        return;
      }

      // otherwise clear active carts then re-add items to ensure parity
      await api(`/api/cart/${encodeURIComponent(userPhone)}`, { method: 'DELETE' });
      for (const it of cart || []) {
        await api(`/api/cart/${encodeURIComponent(userPhone)}/items`, {
          method: 'POST',
          body: JSON.stringify({
            itemId: it.id || it.itemId || null,
            name: it.name || it.title || null,
            price: Number(it.price || 0),
            qty: Number(it.qty || it.quantity || 1),
            restaurantName: rest?.name,
            restaurantCity: rest?.city,
            userName: user?.name || null,
            offers: (() => { try { return JSON.parse(localStorage.getItem('df_restaurant_offers') || '[]'); } catch { return []; } })(),
            couponCode: localStorage.getItem('df_cart_coupon') || null,
          }),
        });
      }
    } catch (e) {
      console.warn('Failed to sync setCart to server', e);
    }
  })();
}


/* ---------------- CART RESTAURANT ---------------- */
export function getCartRestaurant() {
  try {
    return JSON.parse(localStorage.getItem("df_cart_restaurant"));
  } catch {
    return null;
  }
}

export function setCartRestaurant(name, city) {
  localStorage.setItem(
    "df_cart_restaurant",
    JSON.stringify({ name, city })
  );
}

export function clearCartRestaurant() {
  localStorage.removeItem("df_cart_restaurant");
}

/* ---------------- ADD / REMOVE CART ITEMS ---------------- */
export function addToCart(id, price) {
  const currentRestaurant = getCartRestaurant();

  const newRestaurant = {
    name: localStorage.getItem("df_restaurant_name"),
    city: localStorage.getItem("df_restaurant_city"),
  };

  let cart = getCart();

  if (
    currentRestaurant &&
    currentRestaurant.name !== newRestaurant.name
  ) {
    const ok = window.confirm(
      `Your cart contains items from ${currentRestaurant.name}. ` +
        `Do you want to clear the cart and add items from ${newRestaurant.name}?`
    );
    if (!ok) return cart;
    cart = [];
  }

  setCartRestaurant(newRestaurant.name, newRestaurant.city);

  const idx = cart.findIndex((i) => i.id === id);
  if (idx > -1) cart[idx].qty += 1;
  else cart.push({ id, qty: 1, price });

  setCart(cart);
  
  // mirror change to backend when user is logged in (fire-and-forget)
  (async () => {
    try {
      const user = getCurrentUser();
      if (!user) return;
      const rest = getCartRestaurant();
      await api(`/api/cart/${encodeURIComponent(user.phone)}/items`, {
        method: 'POST',
        body: JSON.stringify({ itemId: id, price: Number(price || 0), qty: 1, name: null, restaurantName: rest?.name, restaurantCity: rest?.city, userName: user?.name || null, offers: (() => { try { return JSON.parse(localStorage.getItem('df_restaurant_offers') || '[]'); } catch { return []; } })(), couponCode: localStorage.getItem('df_cart_coupon') || null }),
      });
    } catch (e) {
      console.warn('Failed to mirror addToCart to server', e);
    }
  })();

  return cart;
}

export function removeFromCart(id) {
  const cart = getCart().filter((i) => i.id !== id);
  if (cart.length === 0) clearCartRestaurant();
  setCart(cart);
  
  // mirror removal to backend when user is logged in (fire-and-forget)
  (async () => {
    try {
      const user = getCurrentUser();
      if (!user) return;
      await api(`/api/cart/${encodeURIComponent(user.phone)}/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('Failed to mirror removeFromCart to server', e);
    }
  })();

  return cart;
}

/* ---------------- ORDERS ---------------- */
export async function createOrder(payload) {
  // ensure payload.items only contains required fields
  const safePayload = { ...payload };
  if (Array.isArray(payload.items)) {
    safePayload.items = payload.items.map((it) => ({
      itemId: it.itemId || it.id || null,
      name: it.name || it.title || '',
      price: Number(it.price || 0),
      qty: Number(it.qty || it.quantity || 1),
    }));
  }

  return api("/api/orders", {
    method: "POST",
    body: JSON.stringify(safePayload),
  });
}

export async function createCheckout(payload) {
  const safe = {
    sessionId: payload.sessionId,
    userPhone: payload.userPhone,
    name: payload.name,
    userName: payload.userName || payload.name || (getCurrentUser() ? getCurrentUser().name : undefined),
    mobile: payload.mobile,
    address: payload.address,
    restaurantName: payload.restaurantName || localStorage.getItem('df_restaurant_name') || undefined,
    subtotal: typeof payload.subtotal === 'number' ? payload.subtotal : Number(payload.subtotal || 0),
    deliveryFee: typeof payload.deliveryFee === 'number' ? payload.deliveryFee : Number(payload.deliveryFee || 0),
    total: typeof payload.total === 'number' ? payload.total : Number(payload.total || 0),
  };
  return api('/api/checkouts', { method: 'POST', body: JSON.stringify(safe) });
}

export async function deactivateCart(userPhone) {
  return api(`/api/cart/${encodeURIComponent(userPhone)}/deactivate`, { method: 'POST' });
}

export async function clearAllServerCarts(userPhone) {
  return api(`/api/cart/${encodeURIComponent(userPhone)}?all=true`, { method: 'DELETE' });
}

export async function getOrders() {
  const user = getCurrentUser();
  const sessionId = localStorage.getItem("df_session_id");

  // If logged in, fetch both user orders and session (guest) orders and merge
  if (user) {
    const [byUserRes, bySessionRes] = await Promise.all([
      api(`/api/orders?userPhone=${encodeURIComponent(user.phone)}`),
      sessionId ? api(`/api/orders?sessionId=${sessionId}`) : Promise.resolve({ orders: [] }),
    ]);

    const userOrders = byUserRes.orders || [];
    const sessionOrders = bySessionRes.orders || [];

    // merge unique by _id (session orders might overlap)
    const map = new Map();
    [...userOrders, ...sessionOrders].forEach((o) => map.set(String(o._id || o.id || o.orderId), o));
    return Array.from(map.values()).sort((a, b) => new Date(b.createdAt || b.updatedAt || b.date || 0) - new Date(a.createdAt || a.updatedAt || a.date || 0));
  }

  if (!sessionId) return [];

  const res = await api(`/api/orders?sessionId=${sessionId}`);
  return res.orders || [];
}

export async function getOrder(orderId) {
  const res = await api(`/api/orders/${orderId}`);
  return res.order;
}

/* ---------------- MENU FETCH ---------------- */
import { allDishes } from "../data/dishes.js";

export async function getMenu(restaurantName, city, category, search) {
  const params = new URLSearchParams();
  if (restaurantName) params.set("restaurantName", restaurantName);
  if (city) params.set("city", city);
  if (category) params.set("category", category);
  if (search) params.set("search", search);

  try {
    const res = await api(`/api/menu?${params.toString()}`);
    const items = res.items || [];

    // If backend returns no items, fall back to local static data
    if (!items || items.length === 0) {
      // map local dishes to backend item format
      return allDishes.map((d) => ({
        itemId: d.id,
        name: d.name,
        price: d.price,
        category: d.category,
        desc: d.desc,
        img: d.img,
      }));
    }

    return items;
  } catch (e) {
    // On error, return local dishes so UI still shows menu
    return allDishes.map((d) => ({
      itemId: d.id,
      name: d.name,
      price: d.price,
      category: d.category,
      desc: d.desc,
      img: d.img,
    }));
  }
}

/* ---------------- UTILS ---------------- */
export function money(n) {
  return "₹" + Number(n || 0).toFixed(2);
}
