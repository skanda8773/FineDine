import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { isLoggedIn, getCurrentUser, clearCartRestaurant, clearAllServerCarts } from "../utils/api.js";
import {
  money,
  getCart,
  setCart,
  addToCart,
  removeFromCart,
  getCartRestaurant, // ✅ added
} from "../utils/api.js";
import { allDishes } from "../data/dishes";
import { COUPONS } from "../data/coupons";

// Default fallback coupons
const DEFAULT_COUPONS = [
  { code: "FD20", label: "20% OFF | Fine Dine Special", discount: 20 },
  { code: "SAVE40", label: "₹40 OFF | On orders above ₹199", discountFlat: 40 },
  { code: "WELCOME10", label: "10% OFF | New Users", discount: 10 },
  { code: "FREEDL", label: "Free Delivery | Min ₹199", freeship: true },
];

// --- FIND BEST COUPON BASED ON SUBTOTAL ---
function findBestCoupon(subtotal) {
  const all = [...DEFAULT_COUPONS];
  let best = null;
  let bestSavings = 0;

  all.forEach((c) => {
    let save = 0;
    if (c.discount) save = Math.round((subtotal * c.discount) / 100);
    if (c.discountFlat && subtotal > 199) save = c.discountFlat;
    if (c.freeship && subtotal > 199) save = 30;

    if (save > bestSavings) {
      best = c;
      bestSavings = save;
    }
  });

  return best;
}

export default function Cart() {
  const [cart, setCartState] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const loc = useLocation();
  const params = new URLSearchParams(loc.search);
  const restaurantName = params.get("name") || null;

  // ✅ CART RESTAURANT INFO (NEW)
  const cartRestaurant = getCartRestaurant();

  /* ---------------- LOAD CART ---------------- */
  useEffect(() => {
    let mounted = true;

    const load = () => {
      try {
        const cartData = getCart();
        if (mounted) setCartState(cartData || []);
      } catch {
        if (mounted) setCartState([]);
      }
    };

    load();
    window.addEventListener("cart-updated", load);
    return () => {
      mounted = false;
      window.removeEventListener("cart-updated", load);
    };
  }, []);

  /* ---------------- ENRICH CART ITEMS ---------------- */
  const enrichedCart = cart.map((c) => {
    const dish = allDishes.find((d) => d.id === c.id);
    return {
      ...c,
      name: dish?.name || c.name,
      price: dish?.price || c.price,
      img: dish?.img || c.img,
    };
  });

  /* ---------------- BILL CALCULATION ---------------- */
  const subtotal = enrichedCart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  const bestCoupon = findBestCoupon(subtotal);

  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discount)
      discountAmount = Math.round((subtotal * appliedCoupon.discount) / 100);
    if (appliedCoupon.discountFlat && subtotal > 199)
      discountAmount = appliedCoupon.discountFlat;
    if (appliedCoupon.freeship && subtotal > 199)
      discountAmount = 30;
  }

  const deliveryFee =
    subtotal > 199 || (appliedCoupon?.freeship && subtotal > 199)
      ? 0
      : 30;

  const total = subtotal - discountAmount + deliveryFee;

  return (
    <div className="cart-page">
      <h1>Your Cart</h1>

      {/* ✅ RESTAURANT DISPLAY (TEXT ONLY – NO UI CHANGE) */}
      {cartRestaurant && (
        <p style={{ marginBottom: 10, opacity: 0.7 }}>
          Items from <b>{cartRestaurant.name}</b>
          {cartRestaurant.city ? `, ${cartRestaurant.city}` : ""}
        </p>
      )}

      {enrichedCart.length === 0 ? (
        <div>Your cart is empty.</div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div />
            <button
              className="btn ghost-solid"
              style={{ padding: '8px 14px' }}
              onClick={async () => {
                if (!window.confirm('Clear cart? This will remove all saved cart records from the server.')) return;
                try {
                  if (isLoggedIn()) {
                    const user = getCurrentUser();
                    if (user?.phone) {
                      // delete all cart documents for this user on server
                      await clearAllServerCarts(user.phone);
                    }
                  }

                  // always clear local state and stored restaurant
                  setCart([]);
                  clearCartRestaurant();
                  alert('Cart cleared');
                } catch (e) {
                  console.error('Failed to clear cart', e);
                  alert('Failed to clear cart');
                }
              }}
            >
              Clear Cart
            </button>
          </div>

          {/* ---------------- CART ITEMS ---------------- */}
          <ul className="cart-list">
            {enrichedCart.map((item) => (
              <li key={item.id} className="cart-item">
                <img
                  src={item.img}
                  alt={item.name}
                  className="cart-img"
                />

                <div className="cart-info">
                  <div className="cart-name">{item.name}</div>
                  <div className="cart-price">₹{item.price}</div>
                </div>

                <div className="qty-box">
                  <button
                    className="qty-btn"
                    onClick={() => {
                      if (item.qty <= 1) {
                        removeFromCart(item.id);
                      } else {
                        const updated = cart.map((c) =>
                          c.id === item.id
                            ? { ...c, qty: c.qty - 1 }
                            : c
                        );
                        setCart(updated);
                      }
                    }}
                  >
                    -
                  </button>

                  <span className="qty-display">{item.qty}</span>

                  <button
                    className="qty-btn"
                    onClick={() => addToCart(item.id, item.price)}
                  >
                    +
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* ---------------- COUPONS ---------------- */}
          <div className="coupon-box">
            <h3>Available Coupons</h3>

            {bestCoupon && (
              <div className="best-coupon-banner">
                🔥 Best Deal: {bestCoupon.label}
              </div>
            )}

            <div className="coupon-card-list">
              {DEFAULT_COUPONS.map((c) => (
                <div
                  key={c.code}
                  className={`coupon-card ${
                    appliedCoupon?.code === c.code ? "active" : ""
                  }`}
                >
                  <div className="coupon-left">
                    <div className="coupon-code">{c.code}</div>
                    <div className="coupon-label">{c.label}</div>
                  </div>

                  <button
                    className="coupon-apply"
                    onClick={() => setAppliedCoupon(c)}
                  >
                    {appliedCoupon?.code === c.code
                      ? "Applied"
                      : "Apply"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* ---------------- BILL ---------------- */}
          <div className="bill-box">
            <h3>Bill Details</h3>

            <div className="bill-row">
              <span>Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>

            {appliedCoupon && (
              <div className="bill-row discount">
                <span>Discount ({appliedCoupon.code})</span>
                <span>-{money(discountAmount)}</span>
              </div>
            )}

            <div className="bill-row">
              <span>Delivery Fee</span>
              <span>
                {deliveryFee === 0 ? "FREE" : money(deliveryFee)}
              </span>
            </div>

            <hr className="bill-divider" />

            <div className="bill-total">
              <span>Total</span>
              <span>{money(total)}</span>
            </div>
          </div>

          <button
            className="proceed-btn"
            onClick={() => {
              if (isLoggedIn()) {
                window.location.href = "/checkout";
              } else {
                localStorage.setItem("df_pending_redirect", "/checkout");
                window.location.href = "/login";
              }
            }}
          >
            Proceed to Checkout
          </button>
        </>
      )}
    </div>
  );
}
