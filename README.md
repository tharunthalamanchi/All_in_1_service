# QuickFix

**QuickFix** is a full-stack hyperlocal marketplace uniting **on-demand home services** (plumbers, electricians, carpenters, AC technicians, and more) with **fast food delivery** on a single platform. It supports four role-based portals—**Customer**, **Service Worker**, **Delivery Partner**, and **Admin**—backed by JWT access/refresh authentication, OTP-verified job and delivery completion, server-side pricing/coupon validation, and real-time location tracking via Socket.IO.

---

## Features

- **Role-Based Portals & Authentication**:
  - Separate registration & login flows for **Customers**, **Delivery Partners** (vehicle & license metadata), **Workers** (Aadhaar/PAN KYC & Terms acceptance), and **Admins**.
  - Short-lived JWT access tokens (`15m`) paired with database-backed refresh tokens (`7d`) and automatic Axios 401 token refresh.
- **Home Services Marketplace**:
  - Filter professionals by trade (`Plumber`, `Electrician`, `Carpenter`, `AC Technician`, etc.).
  - Enforces booking fairness caps on the backend: max 1 booking per worker per customer per day, max 3 jobs/day per worker, and max 15 jobs/month per worker.
  - 4-digit OTP completion verification before marking a booking `Completed` and crediting worker earnings.
- **Food Delivery & Coupons**:
  - Browse restaurants, filter pure-veg kitchens, build a persistent cart, and apply coupon codes (`percent` or `flat` with minimum order & expiry checks).
  - Authoritative server-side price, discount, delivery fee, and 5% tax calculation on checkout.
- **Real-Time Live Tracking**:
  - Delivery partners broadcast coordinates over Socket.IO rooms (`join_tracking_room` / `update_location`) while persisting location updates to MongoDB.
- **Admin Operations Dashboard**:
  - Live revenue, booking/order counts, 30-day growth chart, registration velocity meters, payment ledger, worker daily/monthly utilization caps, and KYC verification controls.

---

## Screenshots

> Add captured UI screenshots under `docs/screenshots/` and update the links below.

| View | Preview |
| --- | --- |
| Home & Service Discovery | `![Home Page](docs/screenshots/home.png)` |
| Worker Profile & Booking Form | `![Service Booking](docs/screenshots/booking.png)` |
| Restaurant Menu & Cart Checkout | `![Food Checkout](docs/screenshots/checkout.png)` |
| Live Order Tracking & OTP | `![Live Tracking](docs/screenshots/tracking.png)` |
| Worker / Delivery / Admin Dashboards | `![Dashboards](docs/screenshots/dashboards.png)` |

---

## Tech Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS 3, Redux Toolkit, React Router DOM 7, Framer Motion, Axios, Lucide Icons, Socket.IO Client
- **Backend**: Node.js, Express 5, Mongoose 9, Socket.IO 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `dotenv`
- **Database**: MongoDB (Atlas / local `mongod`, with optional `mongodb-memory-server` fallback)
- **Testing & Quality**: Jest, Supertest, ESLint

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite Client (localhost:5173)"]
    UI["Pages & Dashboards"]
    Redux["Redux Store + Axios Interceptor"]
    SockClient["Socket.IO Client"]
  end

  subgraph Server["Express 5 API Server (localhost:5000)"]
    Routes["REST Routes (/api/auth, /api/workers, /api/orders, /api/delivery, /api/admin, /api/payment)"]
    AuthMW["JWT Protect & Role Middleware"]
    Controllers["Controllers & Pricing/Coupon Utils"]
    SockServer["Socket.IO Tracking Rooms"]
  end

  DB[("MongoDB")]

  UI --> Redux
  Redux -- "HTTP /api (Vite Proxy)" --> Routes
  Routes --> AuthMW --> Controllers --> DB
  UI --> SockClient
  SockClient <-- "WebSocket (join_tracking_room / location_updated)" --> SockServer
```

---

## Setup Steps

### Prerequisites

- Node.js `>= 18` and npm
- A MongoDB connection string (MongoDB Atlas or local MongoDB)

### 1. Install Dependencies

From the repository root:

```bash
npm run install:all
```

Or install each workspace individually:

```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables

Copy the example environment files and fill in your values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 3. Run the Application

Start both the backend (`:5000`) and frontend (`:5173`) concurrently from the root directory:

```bash
npm run dev
```

Or start them separately in two terminals:

```bash
# Terminal 1 (Server)
cd server && npm run dev

# Terminal 2 (Client)
cd client && npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Environment Variables

### Server (`server/.env`)

- `PORT`
- `NODE_ENV`
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `CLIENT_URL`
- `ALLOW_MEMORY_DB_FALLBACK`
- `SEED_ON_START`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `TWILIO_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE`
- `EMAIL_USER`
- `EMAIL_PASS`
- `GOOGLE_MAPS_KEY`

### Client (`client/.env`)

- `VITE_SOCKET_URL`

---

## Demo Login Accounts

In development (`NODE_ENV` not set to `production`), QuickFix automatically seeds missing demo accounts, sample workers, restaurants, menu items, and coupons on startup:

| Role | Email | Password |
| --- | --- | --- |
| Customer | `customer@quickfix.com` | `QuickFix@123` |
| Admin | `admin@quickfix.com` | `QuickFix@123` |
| Delivery Partner | `driver@quickfix.com` | `QuickFix@123` |
| Worker (Plumber) | `raj.plumber@quickfix.com` | `QuickFix@123` |

**Demo Coupons**: `QUICK50` (flat discount on orders ≥ ₹200) and `SAVE20` (20% off food orders ≥ ₹300).

---

## Testing & Verification

Run the backend Jest + Supertest suite (uses an isolated in-memory MongoDB instance):

```bash
npm test
# or: cd server && npm test
```

Run frontend linting and production build:

```bash
npm run lint
npm run build
```

---

## Design Decisions

- **Server-Authoritative Totals & Coupons**: Checkout computes item prices from MongoDB `FoodItem` records and applies coupon rules through a shared pricing helper rather than trusting client-supplied totals.
- **OTP Completion Gate**: Both home service jobs and food deliveries require a generated 4-digit OTP before transitioning to `Completed`/`Delivered`, preventing premature payouts and status tampering.
- **Atomic Order Claiming**: `deliveryController.acceptOrder` uses MongoDB `findOneAndUpdate` with unassigned filters so two delivery partners cannot claim the same order concurrently.
- **Access + Refresh Token Flow**: Access tokens expire in 15 minutes while refresh tokens are persisted on the user record and rotated/cleared on logout, paired with a single-flight Axios 401 refresh interceptor on the client.

---

## Known Limitations / Next Steps

- **Payments & Notifications**: Razorpay order verification, Twilio SMS OTP, and Nodemailer emails are currently structured with integration hooks/placeholders and need live provider credentials for production checkout and messaging.
- **Map Rendering**: Live tracking displays real-time coordinates over a placeholder canvas; integrating Leaflet or Google Maps SDK with `GOOGLE_MAPS_KEY` would render turn-by-turn routes.
- **Cloud Media Storage**: Worker KYC photos and avatars currently store base64 data URLs/URLs directly in MongoDB; moving uploads to Cloudinary/S3 with signed URLs is recommended for scale.
- **Role Route Guards**: Adding dedicated React Router wrapper guards for every protected route and E2E Playwright tests would strengthen client-side navigation enforcement.
