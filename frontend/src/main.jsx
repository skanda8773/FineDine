import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SpeedInsights } from "@vercel/speed-insights/react";

import Home from "./pages/Home.jsx";
import Menu from "./pages/Menu.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import OrderHistory from "./pages/OrderHistory.jsx";
import Reserve from "./pages/Reserve.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import Navbar from "./components/Navbar.jsx";
import TrackOrder from "./pages/TrackOrder.jsx";
import Login from "./pages/Login.jsx";


import Restaurants from "./pages/Restaurants.jsx";
import RestaurantPage from "./pages/RestaurantPage.jsx";


import "./styles.css";



function Layout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
    </>
  );
}

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
  <Route path="/" element={<Layout><Home /></Layout>} />

  <Route path="/restaurants" element={<Layout><Restaurants /></Layout>} />

  <Route path="/restaurant/:id" element={<Layout><RestaurantPage /></Layout>} />

  {/* ✅ ADD THIS */}
  <Route path="/menu" element={<Layout><Menu /></Layout>} />
  <Route path="/menu/:id" element={<Layout><RestaurantPage /></Layout>} />

  <Route path="/cart" element={<Layout><Cart /></Layout>} />
  <Route path="/checkout" element={<Layout><Checkout /></Layout>} />
  <Route path="/orders" element={<Layout><OrderHistory /></Layout>} />
  <Route path="/reserve" element={<Layout><Reserve /></Layout>} />
  <Route path="/about" element={<Layout><About /></Layout>} />
  <Route path="/contact" element={<Layout><Contact /></Layout>} />
  <Route path="/login" element={<Layout><Login /></Layout>} />
  <Route path="/track" element={<Layout><TrackOrder /></Layout>} />
</Routes>
      <SpeedInsights />
    </BrowserRouter>
  );
}

createRoot(document.getElementById("root")).render(<App />);
