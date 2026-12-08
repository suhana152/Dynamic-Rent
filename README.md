# DynamicRent

A full-stack rental marketplace (cars, villas, gear, and more) built around one core promise: **you see exactly how your price is calculated before you book.**

## Repository Structure

```
Dynamic-Rent/
├── CE1/          # Phase 1 & 2 vanilla HTML5, CSS3, and JavaScript frontend + API integration
├── CE2/          # Node.js + Express + Mongoose MVC REST API (Backend Project)
│   ├── config/        MongoDB connection
│   ├── models/        Mongoose schemas (User, Listing, Booking, Coupon)
│   ├── controllers/   Business logic for auth, listings, bookings, pricing, users
│   ├── routes/        Express route definitions
│   ├── middleware/    JWT protect, adminOnly, and Multer avatar upload
│   ├── utils/         Server-side dynamic pricing engine
│   ├── test/          Unit & integration test suites
│   ├── seed.js        Seeds 37 rental listings into MongoDB
│   ├── seedCoupons.js Seeds promotional coupon codes into MongoDB
│   └── server.js      Express app entry point
├── FE/           # React + Vite + React Router + Context API + Axios SPA (React Frontend)
│   ├── public/data/   Static catalog metadata (categories, featured, faq, testimonials)
│   └── src/
│       ├── components/ Reusable UI, layout, protected route, and rental components
│       ├── context/    AuthContext, PreferencesContext, ToastContext
│       ├── hooks/      Scroll reveal & counter animation hooks
│       ├── pages/      Home, Browse, Details, Booking, My Bookings, Profile, Pricing, Admin, Auth, About, Contact
│       ├── services/   Axios API client & domain service modules
│       ├── styles/     CE1 design tokens, core styles, animations, responsive rules
│       └── utils/      Pricing engine mirror, payment Luhn validator, formatting & date helpers
└── postman/      Postman collection & environments
```

## Features

- **Browse & Filter Catalog**: 37 listings across 16 categories from MongoDB with search, category, demand tier, sorting, pagination, and a 2–3 item side-by-side comparison modal.
- **Transparent Dynamic Pricing Engine**: Calculated on the server (`POST /api/pricing/quote` & `POST /api/pricing/simulate`) across 6 steps — Base × Days, Demand Multiplier (`×0.85` to `×1.45`), Lead Time (`-10%` early bird / `+15%` last minute), Weekend Premium (`+12%`), Duration Discount (`-5%` / `-12%`), and database-verified Coupons (`WELCOME10`, `SAVE20`, `FIRSTRENT`).
- **30-Day Price Forecast Calendar & Price Watch**: Visual 30-day rate calendar and per-user target price alerts on every listing details page.
- **Authentication & Role-Based Access**: JWT authentication with `bcryptjs` password hashing, persistent or session-only login ("Remember me"), protected routes (`/browse`, `/listings/:id`, `/booking`, `/pricing`, `/my-bookings`, `/profile`), and admin-only route (`/admin`).
- **Bookings & Availability**: Server-side price recalculation, double-booking overlap prevention (`409 Conflict`), availability date lookup, simulated Luhn card checkout, and booking cancellation.
- **Profile & Loyalty Rewards**: Editable profile (`PUT /api/users/me`), Multer profile photo upload (`POST /api/users/avatar`), tiered rewards (Bronze–Platinum), favorites, recently viewed, and price watches.
- **Admin Dashboard (`/admin`)**: Full CRUD for listings (`POST/PUT/DELETE /api/listings`), all-bookings overview & cancellation (`GET /api/bookings`), and promotional coupon management (`GET/POST/PATCH /api/pricing/coupons`).
- **Dark Mode & Multi-Currency**: Live theme switcher and reactive currency conversion (`USD`, `EUR`, `GBP`, `INR`, `JPY`).

## Running Locally

### 1. Backend (`CE2/`)

```bash
cd CE2
npm install
cp .env.example .env   # Configure PORT, MONGO_URI, and JWT_SECRET
node seed.js           # Optional: seeds 37 listings into MongoDB
node seedCoupons.js    # Optional: seeds WELCOME10, SAVE20, FIRSTRENT
npm run dev            # Starts Express API on http://localhost:5001
```

### 2. React Frontend (`FE/`)

```bash
cd FE
npm install
cp .env.example .env   # Set VITE_API_URL=http://localhost:5001/api
npm run dev            # Starts Vite dev server on http://localhost:5173
```

### 3. Production Build & Tests

```bash
# Backend unit tests
cd CE2 && npm test

# Backend integration tests (requires local MongoDB or MONGO_TEST_URI)
cd CE2 && npm run test:integration

# Frontend production build
cd FE && npm run build
```

## API Endpoints

Base URL: `/api`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | Public | Server health check |
| POST | `/auth/register` | Public | Register user account & receive JWT |
| POST | `/auth/login` | Public | Authenticate user & receive JWT |
| GET | `/auth/me` | Token | Fetch authenticated user profile |
| GET | `/listings` | Public | Filter (`category`, `city`, `search`, `demandTier`, `minPrice`, `maxPrice`), sort, paginate |
| GET | `/listings/:id` | Public | Fetch single listing by ObjectId or `legacyId` |
| POST | `/listings` | Admin | Create listing |
| PUT | `/listings/:id` | Admin | Update listing |
| DELETE | `/listings/:id` | Admin | Delete listing |
| POST | `/pricing/quote` | Public | Compute live price breakdown for listing + dates + coupon |
| POST | `/pricing/simulate` | Public | Compute interactive simulator quote with DB coupon verification |
| GET/POST/PATCH | `/pricing/coupons` | Admin | List, create, and toggle promotional coupons |
| GET | `/bookings/availability/:listingId` | Public | Non-PII booked date ranges for a listing |
| POST | `/bookings` | Token | Create booking (server recalculates price & checks overlaps) |
| GET | `/bookings/my` | Token | Current user's bookings |
| GET | `/bookings` | Admin | All platform bookings |
| PATCH | `/bookings/:id/cancel` | Owner/Admin | Cancel a future confirmed booking |
| PUT | `/users/me` | Token | Update name and phone |
| POST | `/users/avatar` | Token | Upload profile photo (JPG/PNG/WEBP, max 2 MB) |
