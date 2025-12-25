import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getCart,
  money,
  setCart,
  getSessionId,
  createOrder,
  createCheckout,
  deactivateCart,
} from "../utils/api.js";
import { getCurrentUser, isLoggedIn } from "../utils/api.js";
import { allDishes } from "../data/dishes";

export default function Checkout() {
  const navigate = useNavigate();

  const [cart, setCartState] = useState([]);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    try {
      const data = getCart();
      setCartState(data || []);
    } catch (e) {
      console.error("Failed to load cart", e);
      setCartState([]);
    }
    // require login to proceed to checkout
    if (!isLoggedIn()) {
      localStorage.setItem("df_pending_redirect", "/checkout");
      navigate("/login");
    }
  }, []);

  /* ---------------- ENRICH CART ITEMS ---------------- */
  const enriched = cart.map((c) => {
    const dish = allDishes.find((d) => d.id === c.id);
    return {
      ...c,
      name: dish?.name || c.name,
      price: dish?.price || c.price || 0,
      img: dish?.img || c.img || "/images/placeholder.png",
    };
  });

  const subtotal = enriched.reduce(
    (sum, i) => sum + i.price * i.qty,
    0
  );

  const deliveryFee = subtotal > 199 ? 0 : 30;
  const total = subtotal + deliveryFee;

  /* ---------------- PLACE ORDER ---------------- */
  const placeOrder = async () => {
    try {
      // require all fields first (single message if any empty)
      if (!name || !mobile || !address) {
        alert("Please fill all required fields.");
        return;
      }

      // format validation
      if (!/^[A-Za-z\s]+$/.test(name)) {
        alert("Please enter a valid name (letters and spaces only).");
        return;
      }
      if (!/^\d{10}$/.test(mobile)) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
      }

      const sid = await getSessionId();

      // ✅ ONLY LOGIC ADDED (NO UI CHANGE)
      const restaurantName = localStorage.getItem("df_restaurant_name");
      const restaurantCity = localStorage.getItem("df_restaurant_city");

      // sanitize items to send only required fields
      const safeItems = enriched.map((it) => ({
        itemId: it.id || it.itemId || null,
        name: it.name || '',
        price: Number(it.price || 0),
        qty: Number(it.qty || it.quantity || 1),
      }));

      // first persist checkout info separately
      const checkoutRes = await createCheckout({
        sessionId: sid,
        userPhone: isLoggedIn() ? getCurrentUser()?.phone : undefined,
        name,
        mobile,
        address,
        subtotal,
        deliveryFee,
        total,
      }).catch((err) => {
        console.warn('createCheckout failed', err);
        return null;
      });

      const payload = {
        sessionId: sid,
        items: safeItems,
        total,
        restaurantName,
        restaurantCity,
        checkoutId: checkoutRes?.checkoutId || null,
      };

      // if logged in, attach user phone to order
      if (isLoggedIn()) {
        const user = getCurrentUser();
        if (user?.phone) payload.userPhone = user.phone;
      }

      const res = await createOrder(payload);

      try {
        // mark server-side active cart(s) as inactive so they remain in DB
        if (isLoggedIn()) {
          const user = getCurrentUser();
          if (user?.phone) {
            await deactivateCart(user.phone).catch(() => {});
          }
        }
        // clear local cart but do not delete server cart documents
        setCart([], { deleteOnEmpty: false });
      } catch (e) {
        console.error("Failed to clear cart", e);
      }

      navigate(`/track?orderId=${res.orderId}`);
    } catch (e) {
      console.error("Failed to place order", e);
      alert("Failed to place order. Please try again.");
    }
  };

  return (
    <div className="checkout-page">
      <h1>Checkout</h1>

      <div className="checkout-wrapper">
        {/* LEFT: DELIVERY DETAILS */}
        <div className="checkout-form">
          <h3>Delivery Details</h3>

          <div className="form-row">
            <label>Name</label>
            <input
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value.replace(/[^A-Za-z\s]/g, ""))}
              pattern="[A-Za-z ]+"
              required
            />
          </div>

          <div className="form-row">
            <label>Mobile</label>
            <input
              placeholder="Enter mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              maxLength={10}
              required
            />
          </div>

          <div className="form-row full">
            <label>Address</label>
            <textarea
              placeholder="Delivery address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>
        </div>

        {/* RIGHT: ORDER SUMMARY */}
        <div className="order-summary">
          <h3>Order Summary</h3>

          {enriched.map((it) => (
            <div className="summary-item" key={it.id}>
              <img src={it.img} alt={it.name} />
              <div>
                <div style={{ fontWeight: 700 }}>{it.name}</div>
                <div style={{ color: "var(--muted)", fontSize: 13 }}>
                  Qty: {it.qty}
                </div>
              </div>
              <div className="price">₹{it.price * it.qty}</div>
            </div>
          ))}

          <div style={{ marginTop: 14 }}>
            <div className="bill-row">
              <span>Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>

            <div className="bill-row">
              <span>Delivery Fee</span>
              <span>{deliveryFee === 0 ? "FREE" : money(deliveryFee)}</span>
            </div>

            <hr style={{ margin: "12px 0", opacity: 0.4 }} />

            <div className="bill-total" style={{ fontSize: 18 }}>
              <span>Total</span>
              <span>{money(total)}</span>
            </div>

            <button
              className="btn primary"
              style={{ width: "100%", marginTop: 16 }}
              onClick={placeOrder}
            >
              Place Order
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
