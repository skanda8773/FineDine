import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { addToCart, isLoggedIn, getMenu } from "../utils/api.js";
import { useNavigate } from "react-router-dom";

export default function Menu() {
  const loc = useLocation();
  const params = new URLSearchParams(loc.search);

  const restaurantName = params.get("name") || null;
  const restaurantCity = params.get("city") || null;

  const navigate = useNavigate();

  // ✅ SAVE RESTAURANT DATA (LOGIC ONLY)
  useEffect(() => {
    if (restaurantName) {
      localStorage.setItem("df_restaurant_name", restaurantName);
    }
    if (restaurantCity) {
      localStorage.setItem("df_restaurant_city", restaurantCity);
    }
  }, [restaurantName, restaurantCity]);

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [nonVegOnly, setNonVegOnly] = useState(false);
  const [dishes, setDishes] = useState([]);

  const categories = [
    "All",
    "South Indian",
    "North Indian",
    "Starters",
    "Desserts",
    "Drinks",
    "Biryani",
  ];

  const isNonVeg = (dish) =>
    dish.name.toLowerCase().includes("chicken") ||
    dish.category === "North Indian Non-Veg";

  const isVeg = (dish) => !isNonVeg(dish);

  const handleAddToCart = async (dish) => {
    try {
      await addToCart(dish.id, dish.price);
      alert(`${dish.name} added to cart!`);
    } catch {
      alert("Failed to add to cart");
    }
  };

  

  // fetch menu items for the restaurant from backend
  useEffect(() => {
    let canceled = false;

    async function load() {
      try {
        const items = await getMenu(restaurantName, restaurantCity);
        // normalize id field for frontend (support itemId or _id)
        const normalized = (items || []).map((it) => ({
          id: it.itemId || it._id || it.id,
          name: it.name,
          price: it.price,
          category: it.category,
          desc: it.desc,
          img: it.img,
        }));
        if (!canceled) setDishes(normalized);
      } catch (e) {
        console.error("Failed to load menu", e);
      }
    }

    load();
    return () => {
      canceled = true;
    };
  }, [restaurantName, restaurantCity]);

  const filteredDishes = (dishes || []).filter((dish) => {
    if (vegOnly && !isVeg(dish)) return false;
    if (nonVegOnly && !isNonVeg(dish)) return false;
    if (category !== "all" && dish.category !== category) return false;
    if (!dish.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <main>
      <h1>{restaurantName || "Menu"}</h1>
      {restaurantCity ? (
        <p style={{ marginTop: "-10px", opacity: 0.7 }}>📍 {restaurantCity}</p>
      ) : null}

      {/* UI BELOW UNCHANGED */}
      <div className="filter-bar">
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((cat) => (
            <option key={cat}>{cat}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search dishes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <label className="switch" style={{ marginLeft: 8, alignItems: "center" }}>
          <span className="switch-label" style={{ marginRight: 8 }}>Veg Only</span>
          <input
            type="checkbox"
            checked={vegOnly}
            onChange={(e) => {
              const on = e.target.checked;
              setVegOnly(on);
              if (on) setNonVegOnly(false);
            }}
          />
          <span className="slider green"></span>
        </label>
      </div>

      <div className="menu-grid">
        {filteredDishes.map((d) => (
          <div className="menu-card" key={d.id}>
            <img src={d.img} alt={d.name} />
            <h3>{d.name}</h3>
            <p>{d.desc}</p>
            <div className="price">₹{d.price}</div>
            <button className="add-btn" onClick={() => handleAddToCart(d)}>
              Add to Cart
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
