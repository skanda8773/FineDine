import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { RESTAURANTS } from "../data/restaurants";

export default function RestaurantPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const restaurant = RESTAURANTS.find((r) => r.id === id);

  useEffect(() => {
    if (restaurant) {
      navigate(
        `/menu?name=${encodeURIComponent(
          restaurant.name
        )}&city=${encodeURIComponent(restaurant.city)}`,
        { replace: true }
      );
    }
  }, [restaurant, navigate]);

  return null;
}
