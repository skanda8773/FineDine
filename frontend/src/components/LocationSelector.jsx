import React, { useEffect, useState } from "react";
import { LOCATIONS } from "../data/restaurants";

export default function LocationSelector() {
  const [loc, setLoc] = useState(localStorage.getItem("selected_location") || "");

  useEffect(() => {
    localStorage.setItem("selected_location", loc);
    window.dispatchEvent(new Event("location-changed"));
  }, [loc]);

  return (
    <select
      value={loc}
      onChange={(e) => setLoc(e.target.value)}
      style={{
        padding: "6px 10px",
        borderRadius: 6,
        border: "none",
        fontWeight: "600"
      }}
    >
      <option value="">Select Location</option>
      {LOCATIONS.map((city) => (
        <option key={city} value={city}>
          {city}
        </option>
      ))}
    </select>
  );
}
