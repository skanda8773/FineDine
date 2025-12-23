import React, { useEffect, useState } from "react";
import { RESTAURANTS } from "../data/restaurants";
import { Link } from "react-router-dom";

export default function Restaurants() {
  const [location, setLocation] = useState(
    localStorage.getItem("selected_location") || ""
  );

  useEffect(() => {
    const handler = () =>
      setLocation(localStorage.getItem("selected_location") || "");
    window.addEventListener("location-changed", handler);
    return () => window.removeEventListener("location-changed", handler);
  }, []);

  const list = location
    ? RESTAURANTS.filter((r) => r.city === location)
    : [];

  return (
    <div className="restaurants-page">
      <h2>
        Restaurants {location ? `in ${location}` : "(Choose a location)"}
      </h2>

      {location === "" && <p>Please select a location from the navbar.</p>}
      {location !== "" && list.length === 0 && (
        <p>No restaurants available.</p>
      )}

      <div className="restaurants-grid">
        {list.map((r) => (
          <article className="restaurant-card" key={r.id}>
            <div className="restaurant-media">
              <img src={r.image} alt={r.name} />
            </div>

            <div className="restaurant-body">
              <h3>{r.name}</h3>
              <div>⭐ {r.rating} · {r.eta}</div>
              <div>📍 {r.city}</div>

              <div className="rest-actions">
                {/* ✅ CORRECT VIEW MENU */}
                <Link
                  className="btn ghost"
                  to={`/menu?name=${encodeURIComponent(r.name)}&city=${encodeURIComponent(
                    r.city
                  )}`}
                >
                  View Menu
                </Link>

                <Link
                  className="btn ghost"
                  to={`/reserve?restaurant=${encodeURIComponent(r.name)}`}
                >
                  Reserve
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
