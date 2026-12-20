# Forno Vivo — Full-Stack Pizza Delivery & Inventory Management Platform

> **Oasis Infobyte (OIBSIP) · Web Development & Designing · Level 3 — Task 1**

A full-stack MERN pizza ordering, custom pizza crafting, and live kitchen inventory management platform built with **React.js**, **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **Socket.IO**, **Razorpay (Test Mode)**, **Nodemailer**, and **`node-cron`**.

---

## Feature Checklist Coverage

### Customer (User) Side
- **User Registration with Email Verification** — Creates a customer account (`role: "user"`), hashes the password with `bcryptjs`, generates a SHA-256 verification token, and sends a verification email via Nodemailer (or built-in Dev Mail Inbox when SMTP is unconfigured). Unverified users are blocked from logging in until verified.
- **JWT-Based Login & Authorisation** — Issues signed JWTs verified by Express middleware across all protected customer routes and authenticated Socket.IO connections.
- **Forgot Password Flow** — Dispatches a 15-minute expiring reset link (`/reset-password/:token`) to update passwords securely.
- **Pizza Varieties Dashboard** — Displays 6 artisan signature pizza varieties with live ingredient availability badges, spice filters, SVG previews, quick-add, and "Customize" handoff.
- **4-Step Custom Pizza Builder** — Interactive wizard with live layered SVG pizza visualizer and real-time stock checks:
  1. **Step 1:** Choose a Pizza Base (**5 options**: Classic Hand-Tossed, Thin & Crispy Roman, Wood-Fired Sourdough, Cheese-Burst Deep Pan, Whole Wheat Artisanal)
  2. **Step 2:** Choose a Sauce (**5 options**: San Marzano Marinara, Smoked Hickory BBQ, Creamy Garlic Alfredo, Genovese Basil Pesto, Fiery Calabrian Arrabbiata)
  3. **Step 3:** Choose a Cheese Type (**5 options**: Fresh Buffalo Mozzarella, Aged Sharp Cheddar, Quattro Formaggi Blend, Whipped Burrata Ricotta, Plant-Based Cashew Mozza)
  4. **Step 4:** Choose Vegetables (**Multi-select, 8 options**: Tri-Color Bell Peppers, Caramelized Red Onions, Charred Sweet Corn, Pickled Jalapeños, Kalamata Black Olives, Cremini Mushrooms, Organic Baby Spinach, Sun-Dried Cherry Tomatoes)
- **Order Summary Page Before Payment** — Full itemized breakdown (base, sauce, cheese, veggies), quantity adjusters, delivery address & contact validation, 5% GST, and delivery fee calculation.
- **Razorpay Test Mode Checkout** — Supports both live Razorpay Test API keys (`rzp_test_...` via official `checkout.js` + `razorpay` Node SDK) and an out-of-the-box Razorpay Test Mode Simulator with **Success / Failure** actions verified server-side via HMAC-SHA256 signatures.
- **Real-Time Order Status Tracking** — Live customer dashboard & order tracker displaying **`Order Received` → `In Kitchen` → `Sent to Delivery`** (and `Delivered`), updated instantaneously via **Socket.IO WebSockets** with automatic polling fallback.

### Admin Side
- **Separate Admin Login (`/admin/login`)** — Completely isolated from the customer registration and customer login flows. Regular users cannot access admin routes (`403 Forbidden`), and customer registration strictly assigns `role: "user"`.
- **Inventory Dashboard** — Real-time stock visibility across all **Pizza Bases, Sauces, Cheeses, and Vegetables** with health meters and low-stock indicators.
- **Automatic Stock Decrement** — Every confirmed Razorpay order atomically deducts the exact base, sauce, cheese, and vegetable quantities from MongoDB.
- **Manual Stock Management** — Inline controls to update stock counts, configurable alert thresholds, unit prices, quick `+15` / `-5` adjustments, and adding new ingredients.
- **Automated Low-Stock Email Alerts (`node-cron` + Nodemailer)** — A scheduled `node-cron` job (plus immediate post-order threshold verification and a manual "Run Stock Audit Now" button) checks every ingredient against its configurable threshold (default `< 20` units for pizza bases) and emails the admin automatically.
- **Live Order Management Panel** — Incoming confirmed orders arrive in real time via Socket.IO; updating any order's status immediately pushes the change to the customer's browser.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router v6, Axios, Socket.IO Client, Lucide Icons, Custom Responsive CSS |
| **Backend** | Node.js, Express.js, Socket.IO, JWT (`jsonwebtoken`), `bcryptjs`, `node-cron`, Nodemailer, Razorpay SDK |
| **Database** | MongoDB + Mongoose ODM (supports MongoDB Atlas, local `mongod`, and automatic zero-config embedded MongoDB via `mongodb-memory-server`) |

---

## Project Structure

```text
WebDev-L3-PizzaDeliveryApp/
├── Makefile                    # Convenience Make targets (install, env, dev, build, seed, clean)
├── package.json                # Root convenience scripts
├── server/
│   ├── .env.example            # Environment variable template
│   ├── package.json
│   └── src/
│       ├── index.js            # Express + HTTP + Socket.IO server entry
│       ├── config/
│       │   ├── db.js           # MongoDB connection (MONGO_URI / local / embedded fallback)
│       │   ├── seed.js         # Seeds Admin, Demo Customer, 23 Inventory Items & 6 Pizzas
│       │   └── seedCli.js
│       ├── models/             # User, InventoryItem, Pizza, Order, StockAlert, DevEmail
│       ├── middleware/         # auth.js (JWT protect, requireAdmin, requireUser)
│       ├── services/           # emailService, paymentService, stockMonitorService
│       ├── jobs/               # inventoryCron.js (node-cron low-stock scheduler)
│       └── routes/             # authRoutes, menuRoutes, orderRoutes, adminRoutes
└── client/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── context/            # AuthContext, CartContext
        ├── services/           # api.js, socket.js
        ├── components/         # Navbar, ProtectedRoute, PizzaVisualPreview,
        │                       # RazorpayModal, OrderTrackerStepper, DevMailboxDrawer
        └── pages/              # LandingPage, RegisterPage, VerifyEmailPage, LoginPage,
                                # ForgotPasswordPage, ResetPasswordPage, UserDashboard,
                                # CustomPizzaBuilder, OrderSummaryPage, UserOrdersPage,
                                # AdminLoginPage, AdminDashboard
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js v18+ (tested on Node v24)
- Optional: MongoDB Atlas URI or local MongoDB (if `MONGO_URI` is left blank in `server/.env`, the server automatically runs an embedded MongoDB instance stored in `server/data/mongodb` so you can start testing immediately!)

### 1. Install Dependencies
```bash
npm install --prefix server
npm install --prefix client
```

### 2. Configure Environment Variables
Review `server/.env` (created from `server/.env.example`):
- **MongoDB:** Set `MONGO_URI` to your MongoDB Atlas or local connection string, or leave blank for embedded MongoDB.
- **SMTP Email:** Set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` (e.g., Gmail App Password or Mailtrap) for real email delivery, or leave blank to use the built-in **Dev Mail Inbox** drawer in the bottom-right corner of the UI.
- **Razorpay Test Mode:** Add your `RAZORPAY_KEY_ID` (`rzp_test_...`) and `RAZORPAY_KEY_SECRET` to use the live Razorpay Checkout popup, or leave blank to use the built-in Razorpay Test Mode Simulator modal.

### 3. Start Backend & Frontend
Open two terminals inside `WebDev-L3-PizzaDeliveryApp/`:

**Terminal 1 — Backend API + Socket.IO + Cron (`http://localhost:5000`):**
```bash
npm run dev --prefix server
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
npm run dev --prefix client
```

### Or Use the Makefile
```bash
make help        # List all available Make targets
make install     # Install server & client dependencies
make env         # Copy server/.env.example to server/.env if missing
make dev-server  # Start backend API + Socket.IO server (port 5000)
make dev-client  # Start React + Vite frontend dev server (port 5173)
make build       # Build frontend production bundle
make start       # Start backend server (serves built client/dist if present)
make seed        # Seed database manually
```

---

## Seeded Test Accounts

| Role | Portal URL | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | `http://localhost:5173/admin/login` | `admin@fornovivo.com` | `Admin@123` |
| **Customer (Pre-verified)** | `http://localhost:5173/login` | `customer@fornovivo.com` | `User@123` |

> You can also register brand-new customer accounts at `/register` and verify them via the verification email link!

---

## Key API Endpoints

### Auth (`/api/auth`)
- `POST /register` — Register customer (`role: 'user'`) + send verification email
- `GET /verify-email/:token` — Verify email address
- `POST /resend-verification` — Resend verification link
- `POST /login` — Customer JWT login (blocks unverified & admin accounts)
- `POST /admin/login` — Dedicated Admin JWT login
- `POST /forgot-password` — Dispatch password reset link
- `POST /reset-password/:token` — Reset password
- `GET /me` — Get current authenticated user profile

### Menu & Orders (`/api/menu`, `/api/orders`)
- `GET /api/menu` — Signature pizzas + grouped live inventory (`bases`, `sauces`, `cheeses`, `veggies`)
- `POST /api/orders/checkout` — Validate stock, compute total, create Razorpay order
- `POST /api/orders/verify-payment` — Verify HMAC-SHA256 signature, confirm order, deduct stock, trigger alerts & Socket.IO push
- `GET /api/orders/my` — Authenticated user's confirmed orders

### Admin (`/api/admin` — JWT + `role: 'admin'`)
- `GET /stats` — Revenue, order counts, low-stock count, `node-cron` status
- `GET /inventory` / `POST /inventory` / `PATCH /inventory/:id` — View, create, and manually update stock/thresholds
- `GET /orders` / `PATCH /orders/:id/status` — View all orders and push real-time status updates (`Order Received` → `In Kitchen` → `Sent to Delivery` → `Delivered`)
- `GET /alerts` / `POST /alerts/run-check` — View low-stock alert log and manually trigger stock audit

---

## Suggested Demo Video Walkthrough (OIBSIP Step 4)

1. Start with the required **2-second static title card** showing your Full Name, Track (`Web Development & Designing`), and Task (`Level 3 Task 1: Pizza Delivery Full-Stack Application`).
2. **Registration & Email Verification:** Register a new user at `/register`, open the verification link (via SMTP or the bottom-right *Dev Mail Inbox*), verify, and log in.
3. **Forgot Password:** Briefly demonstrate `/forgot-password` → clicking the reset link → setting a new password.
4. **Menu & 4-Step Custom Pizza Builder:** Browse signature pizzas on `/dashboard`, then open `/builder` and pick a Base (1 of 5), Sauce (1 of 5), Cheese, and multiple Vegetables while showing the live SVG preview.
5. **Order Summary & Razorpay Test Mode:** Review `/checkout`, enter delivery details, click **Pay via Razorpay**, click **Success**, and confirm the order.
6. **Admin Portal & Real-Time Sync:** Open `/admin/login` in a second browser window (or incognito tab), log in as Admin, show stock automatically decremented in **Inventory**, lower a pizza base below 20 (or trigger **Run Stock Audit Now**) to display the automated low-stock email alert, and change the order status from `Order Received` → `In Kitchen` → `Sent to Delivery` while showing the Customer tab updating in real time!
