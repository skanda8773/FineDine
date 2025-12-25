const mongoose = require('mongoose');

const Session = mongoose.models.Session || mongoose.model(
  'Session',
  new mongoose.Schema(
    {
      sessionId: String,
    },
    { timestamps: true }
  )
);

const Order = mongoose.models.Order || mongoose.model(
  'Order',
  new mongoose.Schema(
    {
      sessionId: String,
      userPhone: String,
      restaurantName: String,
      restaurantCity: String,
      orderId: String,
      itemId: [String],
      dishName: [String],
      qty: [Number],
      price: [Number],
      total: Number,
      status: { type: String, default: 'Delivered' },
    },
    { timestamps: true }
  )
);

const Reservation = mongoose.models.Reservation || mongoose.model(
  'Reservation',
  new mongoose.Schema(
    {
      restaurantName: String,
      userName: String,
      phone: String,
      userPhone: String,
      date: String,
      time: String,
      guests: Number,
      note: String,
    },
    { timestamps: true }
  )
);

const Contact = mongoose.models.Contact || mongoose.model(
  'Contact',
  new mongoose.Schema(
    {
      name: String,
      email: String,
      message: String,
    },
    { timestamps: true }
  )
);

const User = mongoose.models.User || mongoose.model(
  'User',
  new mongoose.Schema(
    {
      phone: { type: String, unique: true },
      name: String,
       },
    { timestamps: true }
  )
);

const Otp = mongoose.models.Otp || mongoose.model(
  'Otp',
  new mongoose.Schema(
    {
      phone: String,
      code: String,
      expiresAt: Date,
    },
    { timestamps: true }
  )
);

const MenuItem = mongoose.models.MenuItem || mongoose.model(
  'MenuItem',
  new mongoose.Schema(
    {
      itemId: String,
      name: String,
      price: Number,
      category: String,
      desc: String,
      img: String,
      restaurantName: String,
      restaurantCity: String,
    },
    { timestamps: true }
  )
);

const Restaurant = mongoose.models.Restaurant || mongoose.model(
  'Restaurant',
  new mongoose.Schema(
    {
      restId: String,
      name: String,
      city: String,
      rating: Number,
      eta: String,
      image: String,
      offers: [String],
      menu: [String],
    },
    { timestamps: true }
  )
);

const Checkout = mongoose.models.Checkout || mongoose.model(
  'Checkout',
  new mongoose.Schema(
    {
      sessionId: String,
      userPhone: String,
      name: String,
      mobile: String,
      address: String,
      subtotal: Number,
      deliveryFee: Number,
      total: Number,
      restaurantName: String,
      userName: String,
    },
    { timestamps: true }
  )
);

const Cart = mongoose.models.Cart || mongoose.model(
  'Cart',
  new mongoose.Schema(
    {
      userPhone: { type: String, index: true },
      userName: String,
      offers: [String],
      couponCode: String,
      items: [
        {
          itemId: String,
          name: String,
          price: Number,
          qty: { type: Number, default: 1 },
          restaurantName: String,
          restaurantCity: String,
          img: String,
        },
      ],
      subtotal: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

module.exports = {
  Session,
  Order,
  Reservation,
  Contact,
  User,
  Otp,
  MenuItem,
  Restaurant,
  Checkout,
  Cart,
};
