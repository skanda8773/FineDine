import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { allDishes } from "../data/dishes";
import OfferBanner from "../components/OfferBanner";

export default function Home() {
  const [gridImages, setGridImages] = useState([]);

  useEffect(() => {
    let index = 0;

    function updateGrid() {
      const fourImages = [
        allDishes[index % allDishes.length].img,
        allDishes[(index + 1) % allDishes.length].img,
        allDishes[(index + 2) % allDishes.length].img,
        allDishes[(index + 3) % allDishes.length].img,
      ];
      setGridImages(fourImages);
      index = (index + 4) % allDishes.length;
    }

    updateGrid();
    const timer = setInterval(updateGrid, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* ⭐ Offer Slider */}
      <div style={{ padding: "20px 0" }}>
        <OfferBanner />
      </div>

      {/* ⭐ HERO SECTION — Redesigned */}
      <section
        className="hero-section"
        style={{
          margin: "20px 0 40px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "30px",
          padding: "30px 20px",
          background: "linear-gradient(135deg, #ffe9d6, #fff)",
          borderRadius: "22px",
          boxShadow: "0 10px 40px rgba(0,0,0,0.08)"
        }}
      >
        {/* Text */}
        <div style={{ flex: 1, minWidth: 300 }}>
          <h1 style={{ fontSize: "42px", fontWeight: 800, marginBottom: 12 }}>
            Delicious Food,  
            <br /> Fast Delivery.
          </h1>

          <p style={{ fontSize: "16px", opacity: 0.75, marginBottom: 20 }}>
            Reserve tables, explore top dishes, and order from the best restaurants nearby.
          </p>

          <div style={{ display: "flex", gap: "14px", marginTop: "15px" }}>
            <Link className="btn primary" to="/restaurants">
              Explore Restaurants
            </Link>
            <Link className="btn ghost-solid" to="/reserve">
              Book a Table
            </Link>
          </div>
        </div>

        {/* Image Grid */}
        <div className="hero-art-grid">
          {gridImages.map((img, i) => (
            <img key={i} src={img} className="grid-img fade" />
          ))}
        </div>
      </section>

      {/* ⭐ EXPLORE CATEGORIES */}
      <h2 className="section-title">Explore Categories</h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
          gap: "20px",
          marginBottom: "30px"
        }}
      >
        {[
          "South Indian",
          "North Indian",
          "Starter",
          "Biryani",
          "Desserts",
          "Beverages"
        ].map((cat) => (
          <Link
            key={cat}
            to={`/menu?category=${cat}`}
            style={{
              background: "#fff",
              padding: "18px",
              borderRadius: "16px",
              boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
              textAlign: "center",
              fontWeight: 600,
              textDecoration: "none",
              color: "#444",
              transition: "0.2s"
            }}
          >
            {cat}
          </Link>
        ))}
      </div>

      {/* WHY CHOOSE US */}
      <h2 className="section-title">Why choose us</h2>
      <div className="features">
        <div className="feature-card">
          <img src="/images/fast_delivery.svg" />
          <div>
            <h4>Fast Delivery</h4>
            <p>Hot food delivered quickly.</p>
          </div>
        </div>

        <div className="feature-card">
          <img src="/images/reserve.svg" />
          <div>
            <h4>Easy Reservations</h4>
            <p>Book tables instantly.</p>
          </div>
        </div>

        <div className="feature-card">
          <img src="/images/quality_food.svg" />
          <div>
            <h4>Trusted Quality</h4>
            <p>Fresh ingredients, top chefs.</p>
          </div>
        </div>
      </div>

      {/* ⭐ FEATURED DISHES */}
      <h2 className="section-title">Featured Dishes</h2>
      <div className="dishes-grid">
        {allDishes.slice(0, 6).map((dish) => (
          <div className="dish" key={dish.id}>
            <img src={dish.img} />
            <div className="body">
              <h4>{dish.name}</h4>
              <div className="price">₹{dish.price}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
