import React from "react";

export default function About() {
  return (
    <>
      <section className="about-hero">
        <h1>About Fine Dine</h1>
        <p>
          A modern dining experience where great food meets seamless ordering
          and fast delivery.
        </p>
      </section>

      <div className="about-container">

        {/* LEFT TEXT */}
        <div className="about-text">
          <h2>Who We Are</h2>
          <p>
            Fine Dine is a sleek, simple experience for restaurant reservations
            and online food ordering. We focus on fast delivery, clear
            communication, and complete customer delight.
          </p>

          <h2>Our Food</h2>
          <p>
            Fresh ingredients, bold flavors, and consistent quality — every dish
            is made with care by expert chefs.
          </p>

          <h2>Our Team</h2>
          <p>
            A passionate team of chefs and servers who believe in great taste,
            hygiene, and attention to every detail.
          </p>

          <h2>Our Promise</h2>
          <p>
            On-time delivery, smooth reservations, and a delightful dining
            experience — every time.
          </p>
        </div>

        {/* RIGHT IMAGE */}
        <div className="about-image">
          <img src="/images/whoweare.png" alt="About Us" />
        </div>

      </div>
    </>
  );
}
