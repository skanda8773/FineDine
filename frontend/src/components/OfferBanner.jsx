import React, { useEffect, useState } from "react";
import "./OfferBanner.css";

export default function OfferBanner() {
  const offers = [
    "🔥 Flat 50% OFF on Your First Order!",
    "🍕 Buy 1 Get 1 Free on Selected Pizzas!",
    "💸 Extra 15% OFF using UPI Payments!",
    "🚚 Free Delivery on Orders Above ₹199!",
    "🥗 Healthy Combo Meals Starting at ₹149!"
  ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex(prev => (prev + 1) % offers.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="offer-banner">
      <span>{offers[index]}</span>
    </div>
  );
}
