import React, { useState } from "react";

export default function Contact() {
  const [name, setName] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();

    const email = e.target.email.value;
    const message = e.target.message.value;

    // show immediate confirmation to user and send in background
    try {
      alert("Thanks — we will get back to you shortly.");
      e.target.reset();
      setName("");
    } catch (err) {
      console.warn('Failed to reset contact form', err);
    }

    // send request without blocking UI
    (async () => {
      try {
        await fetch("http://localhost:4000/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, message }),
        });
      } catch (err) {
        console.warn('Failed to send contact message', err);
      }
    })();
  };

  return (
    <>
      <section className="page-header">
        <h1>Contact Us</h1>
        <p>We’d love to hear from you.</p>
      </section>

      <div className="contact-center">
        <div className="contact-card">
          <form className="contact-form" onSubmit={onSubmit}>
            <div className="form-block">
              <label>Your Name</label>
              <input
                type="text"
                value={name}
                required
                onChange={(e) => {
                  const v = e.target.value;
                  if (/^[A-Za-z\s]*$/.test(v)) setName(v);
                }}
              />
            </div>

            <div className="form-block">
              <label>Email</label>
              <input name="email" type="email" required />
            </div>

            <div className="form-block">
              <label>Message</label>
              <textarea name="message" rows="4" required />
            </div>

            <button type="submit" className="btn primary send-btn">
              Send
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
