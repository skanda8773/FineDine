
DineFlow Backend (Node.js + Express + MongoDB)

Setup:
1. Install dependencies: npm install
2. Create a .env file (see .env.example). If you want real SMS OTPs, fill TWILIO_* variables.
3. Start MongoDB locally and set MONGO_URI accordingly.
4. Start server: npm run dev  (requires nodemon) or npm start

Features:
- /api/auth/send-otp  POST { mobile }
- /api/auth/verify-otp POST { mobile, otp } -> returns userId
- /api/cart GET?sessionId=...  -> returns { cart }
- /api/cart PUT { sessionId, cart } -> updates
- /api/cart/add POST { sessionId, id, price }
- /api/cart/remove POST { sessionId, id }
- /api/orders POST { sessionId, userId, items, total }

Notes:
- This is a scaffold meant to integrate with the provided frontend.
- For production use, replace simple userId token with JWT and secure endpoints.
