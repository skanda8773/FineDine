import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import LocationSelector from "./LocationSelector";
import { getCart, getCurrentUser, logout, isLoggedIn } from "../utils/api";

export default function Navbar() {
  const [cartCount, setCartCount] = useState(0);
  const [user, setUser] = useState(null);

  const updateCount = () => {
    try {
      const cart = getCart(); // ✅ sync function
      const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
      setCartCount(totalQty);
    } catch (e) {
      console.error("Failed to load cart count", e);
      setCartCount(0);
    }
  };

  useEffect(() => {
    // initial load
    updateCount();
    setUser(getCurrentUser());

    // listen for cart updates
    window.addEventListener("cart-updated", updateCount);
    window.addEventListener("auth-changed", () => setUser(getCurrentUser()));

    return () => {
      window.removeEventListener("cart-updated", updateCount);
    };
  }, []);

  // Format phone to show only local number (last 10 digits), stripping +91 or other prefixes
  const formatLocalPhone = (p) => {
    if (!p) return "";
    const digits = p.toString().replace(/\D/g, "");
    return digits.length > 10 ? digits.slice(-10) : digits;
  };

  return (
    <header className="nav">
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <img
          src="/images/logo.png"
          alt="Fine Dine Logo"
          className="nav-logo"
        />
        <div>
          <div style={{ fontWeight: 800, fontSize: 18 }}>FINE DINE</div>
          <div style={{ fontSize: 12, opacity: 0.8 }}>
            Quality & Taste
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ display: "flex", gap: 20, alignItems: "center" }}>
        <Link to="/">Home</Link>
        <Link to="/restaurants">Restaurants</Link>
        <Link to="/reserve">Reserve</Link>
        <Link to="/orders">Orders</Link>
        <Link to="/about">About</Link>
        <Link to="/contact">Contact</Link>
      </nav>

      {/* Location + Cart */}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <LocationSelector />

        <Link to="/cart" className="cart-btn">
          <img
            src="/images/cart.png"
            alt="cart"
            className="cart-icon"
          />
          <span>Cart</span>

          {cartCount > 0 && (
            <span className="cart-badge">{cartCount}</span>
          )}
        </Link>
        {/* Login / Logout (styled) */}
        {user ? (
          (() => {
            const phone = formatLocalPhone(user.phone);
            return (
              <button
                className="btn primary"
                style={{ display: "flex", alignItems: "center", gap: 8 }}
                onClick={() => { logout(); setUser(null); }}
              >
                <img src="/images/loginbutton.png" alt="user" style={{ width: 18, height: 18, objectFit: 'cover', borderRadius: '50%' }} />
                <span style={{ fontWeight: 700 }}>{phone}</span>
                <span style={{ opacity: 0.85 }}>{"Logout"}</span>
              </button>
            );
          })()
        ) : (
          <Link to="/login" className="btn primary" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <img src="/images/loginbutton.png" alt="login" style={{ width: 18, height: 18, objectFit: 'cover', borderRadius: '50%' }} />
            Login
          </Link>
        )}
      </div>
    </header>
  );
}
