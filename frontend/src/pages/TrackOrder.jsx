import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getOrder } from "../utils/api";

const STEPS = [
  "Order Placed",
  "Restaurant Accepted",
  "Preparing",
  "On the Way",
  "Delivered",
];

export default function TrackOrder() {
  const loc = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(loc.search);
  const orderId = params.get("orderId");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);

  /* ------------------------------------
     LOAD ORDER (UNCHANGED UI)
  ------------------------------------ */
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        // guard against placeholder or invalid ids like "<orderId>"
        if (!orderId || orderId.includes('<') || orderId.includes('>') || orderId.length < 6) {
          setOrder(null);
          setLoading(false);
          return;
        }
        const o = await getOrder(orderId);
        if (mounted) setOrder(o || null);
      } catch (e) {
        console.error("Failed to load order", e);
        if (mounted) setOrder(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [orderId]);

  /* ------------------------------------
     TRACKING LOGIC (UI NOT CHANGED)
  ------------------------------------ */
  useEffect(() => {
    if (!order || !orderId) return;

    const deliveredKey = `df_delivered_${orderId}`;

    // ✅ If already delivered earlier → go to Orders
    if (localStorage.getItem(deliveredKey) === "true") {
      navigate("/orders", { replace: true });
      return;
    }

    const t = setInterval(() => {
      setStep((s) => {
        if (s >= STEPS.length - 1) {
          clearInterval(t);

          // ✅ Mark delivered ONCE
          localStorage.setItem(deliveredKey, "true");

          // ✅ Redirect to order history
          setTimeout(() => navigate("/orders"), 1500);
          return s;
        }
        return s + 1;
      });
    }, 3000);

    return () => clearInterval(t);
  }, [order, orderId, navigate]);

  /* ------------------------------------
     UI (UNCHANGED)
  ------------------------------------ */
  if (loading)
    return (
      <div className="track-container">
        <div className="track-card">Loading...</div>
      </div>
    );

  if (!order) {
    return (
      <div className="track-container">
        <div className="track-card">
          <h2>No order found</h2>
          <p>Please place an order first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="track-container">
      <div className="track-card">
        <h2 className="status-heading">Order Tracking</h2>

        {/* Order Header */}
        <div style={{ textAlign: "center", marginBottom: 12 }}>
          <div style={{ fontWeight: 700 }}>
            {order.orderId || order.id || `ID-${order._id.slice(-6)}`}
          </div>
          <div style={{ color: "var(--muted)" }}>{order.date || ""}</div>
          <div style={{ marginTop: 6 }}>
            {order.items?.length || 0} items · ₹{order.total}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="progress-bar" aria-hidden>
          <div
            className="progress-fill"
            style={{
              width: `${(step / (STEPS.length - 1)) * 100}%`,
            }}
          />
        </div>

        {/* Step List */}
        <ul className="status-list">
          {STEPS.map((s, i) => (
            <li key={s} className={i <= step ? "active-status" : ""}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>{s}</div>
                <div
                  style={{
                    fontSize: 12,
                    color: i <= step ? "#fff" : "var(--muted)",
                  }}
                >
                  {i < step ? "Done" : i === step ? "In progress" : "Pending"}
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Delivery Boy */}
        <div style={{ textAlign: "center", marginTop: 18 }}>
          <img
            src="/images/delivery-boy.png"
            alt="delivery"
            style={{ width: 140 }}
          />
        </div>
      </div>
    </div>
  );
}
