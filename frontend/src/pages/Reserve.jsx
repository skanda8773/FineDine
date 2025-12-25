import React, { useState, useEffect } from "react";
import { RESTAURANTS } from "../data/restaurants";
import { getCurrentUser, isLoggedIn } from "../utils/api";
import { useNavigate } from "react-router-dom";

export default function Reserve() {
  // If coming from restaurants page
  const params = new URLSearchParams(window.location.search);
  const selectedFromURL = params.get("restaurant");

  // Form states
  const [selectedRestaurant, setSelectedRestaurant] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState(1);
  const [note, setNote] = useState("");

  // Reservation data
  const [reservations, setReservations] = useState([]);
  const [editId, setEditId] = useState(null);
  const navigate = useNavigate();

  // Helper: parse YYYY-MM-DD to Date (local midnight)
  const parseDateOnly = (dateStr) => {
    if (!dateStr) return null;
    const parts = String(dateStr).split('-');
    if (parts.length < 3) return new Date(dateStr);
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    return new Date(y, m, d);
  };

  // Helper: return true if dateStr is today or in future
  const isTodayOrFuture = (dateStr) => {
    const d = parseDateOnly(dateStr);
    if (!d) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return d >= today;
  };

  // Helper: convert 24-hour time "HH:MM" to 12-hour with AM/PM
  const formatTime12 = (time24) => {
    if (!time24) return time24;
    const parts = String(time24).split(':');
    if (parts.length < 2) return time24;
    let hh = Number(parts[0]);
    const mm = parts[1];
    const ampm = hh >= 12 ? 'PM' : 'AM';
    hh = hh % 12;
    if (hh === 0) hh = 12;
    return `${hh}:${mm} ${ampm}`;
  };

  // Load reservations + auto-select restaurant
  // Extracted loader so we can re-run when auth changes
  const loadReservations = async () => {
    if (isLoggedIn()) {
      try {
        const user = getCurrentUser();
        const res = await fetch(
          `http://localhost:4000/api/reservations?userPhone=${encodeURIComponent(user.phone)}`
        );
        const data = await res.json();
        // normalize backend reservations to include `id` field for frontend
        const list = (data.reservations || [])
          .map((it) => ({
            id: it._id || it.id || String(it._id),
            restaurant: it.restaurantName || it.restaurant,
            name: it.userName || it.name,
            phone: it.phone || it.userPhone,
            date: it.date,
            time: it.time,
            guests: it.guests,
            note: it.note,
            createdAt: it.createdAt,
          }))
          .filter((r) => isTodayOrFuture(r.date));
        setReservations(list);
      } catch (e) {
        console.error('Failed to load reservations for user', e);
        setReservations([]);
      }
    } else {
      const data = JSON.parse(localStorage.getItem('df_reservations') || '[]');
      const filtered = (data || []).filter((r) => isTodayOrFuture(r.date));
      filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setReservations(filtered);
    }
  };

  useEffect(() => {
    loadReservations();

    if (selectedFromURL) {
      setSelectedRestaurant(selectedFromURL);
    }

    // reload reservations when auth state changes (login/logout)
    const onAuth = () => loadReservations();
    window.addEventListener('auth-changed', onAuth);
    return () => window.removeEventListener('auth-changed', onAuth);
  }, []);

  // Save to localStorage
  const saveReservations = (list) => {
    localStorage.setItem("df_reservations", JSON.stringify(list));
    setReservations(list);
  };

  // Create or Modify reservation
  const handleReserve = async () => {
    // Require login: if not logged in, redirect to Login and set pending redirect
    if (!isLoggedIn()) {
      localStorage.setItem('df_pending_redirect', window.location.pathname + window.location.search || '/reserve');
      // show popup informing the user that login is required
      alert('Login required to make reservations');
      navigate('/login');
      return;
    }

    // If logged in, send to backend with userPhone
    const payload = {
      restaurant: selectedRestaurant,
      restaurantName: selectedRestaurant,
      name,
      userName: name,
      phone,
      userPhone: phone,
      date,
      time,
      guests,
      note,
    };
    if (isLoggedIn()) {
      const user = getCurrentUser();
      if (user?.phone) payload.userPhone = user.phone;
    }
    if (
      !selectedRestaurant ||
      !name.trim() ||
      !phone.trim() ||
      !date ||
      !time ||
      !guests
    ) {
      alert("All fields except Notes are required!");
      return;
    }

    // ✅ Name validation (alphabets + space only)
    if (!/^[A-Za-z\s]+$/.test(name)) {
      alert("Name should contain only alphabets and spaces");
      return;
    }

    // ✅ Phone validation (exactly 10 digits)
    if (!/^\d{10}$/.test(phone)) {
      alert("Phone number must contain exactly 10 digits");
      return;
    }

    if (editId) {
      if (!isLoggedIn()) {
        // Update existing reservation locally (guest)
        const updated = reservations.map((r) =>
          r.id === editId
            ? {
                ...r,
                restaurant: selectedRestaurant,
                name,
                phone,
                date,
                time,
                guests,
                note,
              }
            : r
        );
        saveReservations(updated);
        alert('Reservation updated successfully!');
        setEditId(null);
      } else {
        // Update existing reservation on backend for logged-in user
        try {
          const user = getCurrentUser();
          const res = await fetch(
            `http://localhost:4000/api/reservations/${encodeURIComponent(editId)}?userPhone=${encodeURIComponent(
              user.phone
            )}`,
            {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            }
          );

          const text = await res.text();
          let data;
          try {
            data = JSON.parse(text);
          } catch (err) {
            console.error('Non-JSON response from PUT /api/reservations:', text);
            alert(`Server error (${res.status}): see backend logs`);
            return;
          }

          if (res.ok && data?.ok) {
            const updated = data.reservation;
            const normalized = {
              id: updated._id || updated.id || editId,
              restaurant: updated.restaurantName || updated.restaurant,
              name: updated.userName || updated.name,
              phone: updated.phone || updated.userPhone,
              date: updated.date,
              time: updated.time,
              guests: updated.guests,
              note: updated.note,
              createdAt: updated.createdAt,
            };
            // replace in UI
            setReservations((prev) => (prev || []).map((r) => (r.id === editId ? normalized : r)));
            alert('Reservation updated successfully!');
            setEditId(null);
          } else {
            alert(data?.error || 'Failed to update reservation');
          }
        } catch (e) {
          console.error(e);
          alert('Failed to update reservation');
        }
      }
    } else if (isLoggedIn()) {
      // create reservation on backend for logged-in user
      try {
        const res = await fetch("http://localhost:4000/api/reservations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const text = await res.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch (err) {
          console.error("Non-JSON response from /api/reservations:", text);
          alert(`Server error (${res.status}): see backend logs`);
          return;
        }

        if (res.ok && data?.ok) {
          alert("Reservation Confirmed!");
          // Use the created reservation returned from backend and normalize it for UI
          const created = data.reservation;
          const normalized = {
            id: created._id || created.id || Date.now(),
            restaurant: created.restaurantName || created.restaurant,
            name: created.userName || created.name,
            phone: created.phone || created.userPhone,
            date: created.date,
            time: created.time,
            guests: created.guests,
            note: created.note,
            createdAt: created.createdAt || new Date().toString(),
          };
          setReservations((prev) => [normalized, ...(prev || [])]);
        } else {
          alert(data?.error || "Failed to create reservation");
        }
      } catch (e) {
        console.error(e);
        alert("Failed to create reservation");
      }
    } else {
      // Create new reservation (guest - local)
      const newRes = {
        id: Date.now(),
        restaurant: selectedRestaurant,
        name,
        phone,
        date,
        time,
        guests,
        note,
        createdAt: new Date().toString(),
      };
      // prepend so newest reservations appear first
      saveReservations([newRes, ...(reservations || [])]);
      alert("Reservation Confirmed!");
    }

    clearForm();
  };

  // Start editing a reservation
  const handleEdit = (res) => {
    setEditId(res.id);
    setSelectedRestaurant(res.restaurant);
    setName(res.name);
    setPhone(res.phone);
    setDate(res.date);
    setTime(res.time);
    setGuests(res.guests);
    setNote(res.note);
  };

  // Cancel reservation
  const handleCancel = (id) => {
    if (!window.confirm("Cancel this reservation?")) return;
    // If logged in, request backend deletion
    if (isLoggedIn()) {
      (async () => {
        try {
          const user = getCurrentUser();
          const res = await fetch(
            `http://localhost:4000/api/reservations/${encodeURIComponent(id)}?userPhone=${encodeURIComponent(user.phone)}`,
            { method: 'DELETE' }
          );
          if (!res.ok) {
            const txt = await res.text();
            console.error('Delete failed', res.status, txt);
            alert('Failed to cancel reservation');
            return;
          }
          // remove from UI
          const updated = reservations.filter((r) => r.id !== id);
          setReservations(updated);
        } catch (e) {
          console.error('Failed to cancel reservation', e);
          alert('Failed to cancel reservation');
        }
      })();
    } else {
      const updated = reservations.filter((r) => r.id !== id);
      saveReservations(updated);
    }
  };

  // Clear form fields
  const clearForm = () => {
    setSelectedRestaurant("");
    setName("");
    setPhone("");
    setDate("");
    setTime("");
    setGuests(1);
    setNote("");
    setEditId(null);
  };

  return (
    <>
      {/* ======================
          RESERVATION FORM
      ======================= */}
      <div className="reserve-container">
        <div className="reserve-card">
          <h2 style={{ marginBottom: 10 }}>
            {editId ? "Modify Reservation" : "Reserve a Table"}
          </h2>

          {/* Restaurant Dropdown */}
          <div className="form-row">
            <label>Select Restaurant</label>

            <select
              className="res-select"
              value={selectedRestaurant}
              onChange={(e) => setSelectedRestaurant(e.target.value)}
            >
              <option value="">-- Choose Restaurant --</option>

              {RESTAURANTS.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name} ({r.city})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label>Your Name</label>
            <input
              value={name}
              onChange={(e) => {
                const value = e.target.value;
                if (/^[A-Za-z\s]*$/.test(value)) {
                  setName(value);
                }
              }}
              placeholder="Enter your name"
            />
          </div>

          <div className="form-row">
            <label>Phone Number</label>
            <input
              value={phone}
              onChange={(e) => {
                const value = e.target.value;
                if (/^\d*$/.test(value) && value.length <= 10) {
                  setPhone(value);
                }
              }}
              placeholder="Mobile number"
            />
          </div>

          <div className="form-row">
            <label>Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="form-row">
            <label>Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>

          <div className="form-row">
            <label>Guests</label>
            <input
              type="number"
              min="1"
              max="20"
              value={guests}
              onChange={(e) => setGuests(Math.max(1, e.target.value))}
            />
          </div>

          <div className="form-row full">
            <label>Special Notes</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Any extra instructions"
            />
          </div>

          <div className="btn-row">
            <button className="reserve-btn" onClick={handleReserve}>
              {editId ? "Update Reservation" : "Confirm Reservation"}
            </button>

            {editId && (
              <button className="reset-btn" onClick={clearForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ======================
          RESERVATION LIST
      ======================= */}
      <div style={{ width: "min(600px, 90%)", margin: "30px auto" }}>
        <h2>Your Reservations</h2>

        <ul className="reservation-list">
          {reservations.map((r) => (
            <li className="reservation-item" key={r.id}>
              <div>
                <h3>{r.restaurant}</h3>
                <p>
                  {r.date} at {formatTime12(r.time)}
                </p>
                <p>
                  <b>{r.guests} guests</b>
                </p>
                {r.note && <p>Note: {r.note}</p>}
              </div>

              <div className="actions">
                <button className="edit-btn" onClick={() => handleEdit(r)}>
                  Modify
                </button>
                <button
                  className="cancel-btn"
                  onClick={() => handleCancel(r.id)}
                >
                  Cancel
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
