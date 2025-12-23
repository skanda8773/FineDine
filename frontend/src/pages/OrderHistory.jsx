import React, { useEffect, useState } from "react";
import { getOrders } from "../utils/api";
import { allDishes } from "../data/dishes";

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    getOrders().then(setOrders).catch(() => setOrders([]));
  }, []);

  return (
    <>
      <section className="page-header">
        <h1>Your Orders</h1>
        <p>View your previous order history.</p>
      </section>

      <div className="order-list">
        {orders.map((order) => (
          <div className="order-card" key={order._id}>
            <div className="order-header">
              <h3>
                {order.restaurantName}
                {order.restaurantCity
                  ? ` • ${order.restaurantCity}`
                  : ""}
              </h3>
              <span className="status delivered">Delivered</span>
            </div>

            <p>
              <b>Order ID:</b> {order.id || `ID-${(order._id || '').slice(-6)}`}
            </p>

            <div className="order-items">
              {Array.isArray(order.items) && order.items.map((i, idx) => {
                const itemId = i.itemId || i.id || null;
                const dish = itemId ? allDishes.find((d) => d.id === itemId) : null;
                const img = i.img || dish?.img || "/images/placeholder.png";
                const name = i.name || dish?.name || "Item";
                const qty = Number(i.qty || i.quantity || 1);
                const price = Number(i.price || 0);
                return (
                  <div key={itemId || idx} className="order-item">
                    <img src={img} alt={name} />
                    <div className="item-info">
                      <h4>{name}</h4>
                      <p>Qty: {qty}</p>
                    </div>
                    <div className="price">₹{qty * price}</div>
                  </div>
                );
              })}
            </div>

            <div className="order-total">
              <span>Total:</span>
              <b>₹{order.total}</b>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
