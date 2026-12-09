# DynamicRent

A full-stack rental marketplace (cars, villas, gear, equipment and more) built around one promise: **you see exactly how your price is calculated before you book.**

Prices are computed live by a transparent 6-step pricing engine (demand, lead time, weekend, duration, coupons) and every step is shown to the user.

---

## Live Demo

| What | Link |
|---|---|
| **Frontend (React, Vercel)** | https://dynamicrent-react.vercel.app |
| **Backend API (Render)** | https://dynamicrent-api.onrender.com |
| **API health check** | https://dynamicrent-api.onrender.com/api/health |
| **Source code (GitHub)** | https://github.com/suhana152/Dynamic-Rent |

> **Note:** The backend runs on Render's free plan, so it sleeps after about 15 minutes without traffic. The first request after that can take **30-50 seconds**. Open the health-check link once and wait for `{"status":"ok"...}` before using the site.

---

## Repository Structure

The repository is organised into three project folders, one per continuous-evaluation stage.

```
Dynamic-Rent/
├── CE1/        Phase 1 - vanilla HTML5 + CSS3 + JavaScript frontend, connected to the backend API
├── CE2/        Phase 2 - Node.js + Express + MongoDB backend (MVC REST API)
├── FE/         Phase 3 - React frontend (CE1 converted to React)
├── postman/    Postman collection and environments (local + live)
└── README.md   This file
```

| Folder | What it is | Tech |
|---|---|---|
| **CE1** | First project. Multi-page website with a client-side pricing engine and data storage through the backend API. | HTML, CSS, JavaScript (ES6+), Fetch API |
| **CE2** | Backend project. All API endpoints, MVC structure, JWT auth, MongoDB. | Node.js, Express 5, Mongoose, JWT, bcryptjs, Multer |
| **FE** | Final React frontend. The CE1 vanilla-JS project rebuilt as a single-page app. | React 18, Vite, React Router 7, Context API, Axios, Tailwind CSS v4 |

### How the three parts connect

```
   CE1 (vanilla JS)  ──┐
                       ├──►  CE2 Express API (Render)  ──►  MongoDB Atlas
   FE  (React, Vercel) ┘
```

Both frontends talk to the same backend and the same database.

---

## Features

- **Browse and filter** 37 listings across 16 categories, with search, category, demand tier, sorting, pagination and a side-by-side comparison of 2-3 items.
- **Transparent dynamic pricing**, calculated on the server in 6 steps:
  1. Base price x number of days
  2. Demand multiplier (x0.85 to x1.45)
  3. Lead time (-10% early bird, +15% last minute)
  4. Weekend premium (+12%)
  5. Duration discount (-5% / -12%)
  6. Coupon codes, verified in the database (`WELCOME10`, `SAVE20`, `FIRSTRENT`)
- **30-day price forecast calendar** and per-user **price watch** on every listing page.
- **Authentication and roles:** JWT login, bcrypt password hashing, "Remember me", protected routes, admin-only area.
- **Bookings:** server-side price recalculation, double-booking prevention (`409 Conflict`), availability lookup, simulated card checkout (Luhn validation), cancellation.
- **Profile and rewards:** edit profile, profile photo upload, loyalty tiers (Bronze to Platinum), favourites, recently viewed.
- **Admin dashboard (`/admin`):** full CRUD for listings, view and cancel all bookings, create and toggle coupons.
- **Dark mode and multi-currency** (USD, EUR, GBP, INR, JPY).

---

## CE1 - Vanilla JavaScript Frontend

Multi-page site built with plain HTML5, CSS3 and JavaScript. No framework and no build step.

**Pages:** `index`, `browse`, `details`, `booking`, `pricing`, `about`, `contact`, `login`, `signup`, `my-bookings`, `profile`, `404`

```
CE1/
├── *.html        12 pages
├── css/          variables.css, style.css, animations.css, responsive.css
├── js/           api.js, config.js, auth.js, pricing.js, payment.js, validation.js,
│                 storage.js, fetchData.js, plus one script per page
└── data/         listings.json, categories.json, faq.json, testimonials.json, featured.json
```

**Backend connection:** `CE1/js/config.js` holds the API address. By default it points to the deployed Render backend:

```js
API_URL: "https://dynamicrent-api.onrender.com/api"
```

To test CE1 against your own local backend, change it to `http://localhost:5001/api`.

**Run CE1** (it must be served over `http://`, because `fetch()` does not work from `file://`):

```bash
cd CE1
python3 -m http.server 8000     # or: npx serve .
# open http://localhost:8000
```

On macOS you can also double-click `start-server.command`, and on Windows `start-server.bat`.

---

## CE2 - Backend (Node.js + Express + MongoDB)

REST API following the **MVC** pattern.

```
CE2/
├── config/        db.js (MongoDB connection)
├── models/        User, Listing, Booking, Coupon (Mongoose schemas)
├── controllers/   authController, listingController, bookingController,
│                  pricingController, userController
├── routes/        authRoutes, listingRoutes, bookingRoutes, pricingRoutes, userRoutes
├── middleware/    auth.js (JWT protect + adminOnly), upload.js (Multer)
├── utils/         pricing.js (server-side pricing engine)
├── test/          api.test.js (unit), integration.test.js (integration)
├── uploads/       uploaded profile photos
├── seed.js        loads 37 listings into MongoDB
├── seedCoupons.js loads the 3 coupon codes
└── server.js      app entry point
```

### Environment variables

Copy `CE2/.env.example` to `CE2/.env` and fill in:

```env
PORT=5001
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/dynamicrent?retryWrites=true&w=majority
JWT_SECRET=<a long random string>
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> The database name `dynamicrent` must appear right after `.net/`, otherwise data goes into a database called `test`.
> Never commit `.env`. It is already in `.gitignore`.

### Run the backend

```bash
cd CE2
npm install
node seed.js           # first time only: loads 37 listings
node seedCoupons.js    # first time only: loads the coupon codes
npm run dev            # http://localhost:5001
```

> `seed.js` deletes all existing listings before loading the 37 defaults. Do not run it again if you have added your own listings.

### API endpoints

Base URL: `/api` (live: `https://dynamicrent-api.onrender.com/api`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Server health check |
| POST | `/auth/register` | Public | Create account and receive JWT |
| POST | `/auth/login` | Public | Log in and receive JWT |
| GET | `/auth/me` | Token | Current user profile |
| GET | `/listings` | Public | List with filters (`category`, `city`, `search`, `demandTier`, `minPrice`, `maxPrice`), sorting and pagination |
| GET | `/listings/:id` | Public | One listing, by ObjectId or `legacyId` |
| POST | `/listings` | Admin | Create listing |
| PUT | `/listings/:id` | Admin | Update listing |
| DELETE | `/listings/:id` | Admin | Delete listing |
| POST | `/pricing/quote` | Public | Price breakdown for listing + dates + coupon |
| POST | `/pricing/simulate` | Public | Pricing simulator |
| GET | `/pricing/coupons` | Admin | List coupons |
| POST | `/pricing/coupons` | Admin | Create coupon |
| PATCH | `/pricing/coupons/:id` | Admin | Enable or disable coupon |
| GET | `/bookings/availability/:listingId` | Public | Booked date ranges (no personal data) |
| POST | `/bookings` | Token | Create booking (price recalculated, overlaps rejected) |
| GET | `/bookings/my` | Token | Current user's bookings |
| GET | `/bookings` | Admin | All bookings |
| PATCH | `/bookings/:id/cancel` | Owner / Admin | Cancel a future booking |
| PUT | `/users/me` | Token | Update name and phone |
| POST | `/users/avatar` | Token | Upload profile photo (JPG/PNG/WEBP, max 2 MB) |

### Tests

```bash
cd CE2
npm test                  # 12 unit tests: pricing, dates, JWT, bcrypt, middleware
npm run test:integration  # 11 integration tests (needs a local MongoDB or MONGO_TEST_URI)
```

All 23 tests pass. In addition, all API routes were checked end to end against a running server (registration, login, listings CRUD, pricing, coupons, bookings, profile, avatar upload, error handling): **37 of 37 checks passed.**

### Postman

The `postman/` folder contains the full collection (`DynamicRent_API.postman_collection.json`) and two environments:

- `DynamicRent_Local.postman_environment.json` - `http://localhost:5001/api`
- `DynamicRent_Live.postman_environment.json` - `https://dynamicrent-api.onrender.com/api`

---

## FE - React Frontend

Single-page app built with React 18 and Vite.

```
FE/
├── public/data/   catalog metadata (categories, featured, faq, testimonials)
├── src/
│   ├── components/  common, layout, rentals (reusable UI, protected route, cards)
│   ├── context/     AuthContext, PreferencesContext, ToastContext
│   ├── hooks/       scroll-reveal and counter animation hooks
│   ├── pages/       Home, Browse, Details, Booking, MyBookings, Profile,
│   │                Pricing, AdminDashboard, Login, Signup, About, Contact, NotFound
│   ├── services/    axios client + api, auth, listing, booking, pricing, user services
│   ├── styles/      design tokens, base styles, animations, responsive rules
│   └── utils/       pricing mirror, Luhn payment validator, formatting, dates
├── vercel.json    rewrites so page refreshes work on Vercel
└── vite.config.js dev server + proxy to the backend
```

### Environment variables

Copy `FE/.env.example` to `FE/.env`:

```env
# Local development
VITE_API_URL=http://localhost:5001/api

# Production (Vercel)
# VITE_API_URL=https://dynamicrent-api.onrender.com/api
```

> Vite reads this value at **build time**. After changing it on Vercel, redeploy.

### Run the frontend

```bash
cd FE
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
```

### Routes

| Route | Access |
|---|---|
| `/`, `/about`, `/contact`, `/login`, `/signup` | Public |
| `/browse`, `/listings/:id`, `/booking`, `/pricing`, `/my-bookings`, `/profile` | Logged-in users |
| `/admin` | Admin only |

---

## Run the Whole Project Locally

Use two terminals.

```bash
# Terminal 1 - backend
cd CE2
npm install
cp .env.example .env     # then fill in MONGO_URI and JWT_SECRET
node seed.js && node seedCoupons.js
npm run dev

# Terminal 2 - frontend
cd FE
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173 and sign up.

### Make a user an admin

New accounts are regular users. To unlock `/admin`:

1. Sign up on the site.
2. In MongoDB Atlas, go to **Browse Collections -> dynamicrent -> users**.
3. Edit your user and change `role` from `"user"` to `"admin"`.
4. Log out and log in again.

---

## Deployment

| Part | Platform | Settings |
|---|---|---|
| Database | **MongoDB Atlas** | Network Access allows `0.0.0.0/0`; a database user with read/write access |
| Backend | **Render** (Web Service) | Root Directory `CE2`, Build `npm install`, Start `npm start`, Health Check `/api/health` |
| Frontend | **Vercel** | Root Directory `FE`, Framework Vite, Build `npm run build`, Output `dist` |

**Render environment variables:** `MONGO_URI`, `JWT_SECRET`, `NODE_VERSION=22` (do not set `PORT`; Render sets it).

**Vercel environment variable:** `VITE_API_URL=https://dynamicrent-api.onrender.com/api`

Deploy order: Atlas, then Render, then Vercel (Vercel needs the Render URL).

### Known limitations of the free tiers

- **Render sleeps after about 15 minutes of inactivity.** The first request afterwards takes 30-50 seconds.
- **Uploaded profile photos are not permanent on Render.** Its free disk is wiped on each restart or redeploy. All other data lives in MongoDB Atlas and is safe.

---

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| `querySrv EBADRESP ... mongodb.net` | The local network's DNS cannot resolve `mongodb+srv://` addresses. `CE2/config/db.js` already switches Node to public DNS (`8.8.8.8`, `1.1.1.1`) to avoid this. |
| `bad auth : authentication failed` | The password in `MONGO_URI` is wrong or outdated. Update it in `.env` (local) or in Render's Environment settings. |
| "Cannot reach the server" in the browser | Backend not running or still waking up. Start `npm run dev` in `CE2`, or wait about 50 seconds on Render. On Vercel, check `VITE_API_URL` and redeploy. |
| Browse shows 0 rentals | The database is empty. Run `node seed.js` and `node seedCoupons.js` in `CE2`. |
| 404 when refreshing a page on Vercel | `FE/vercel.json` is missing or not deployed. |
| Render: `Root directory "backend" does not exist` | Set Root Directory to `CE2` in Render Settings. |

---

## Tech Stack

**Frontend:** React 18, Vite 5, React Router 7, Context API, Axios, Tailwind CSS v4, lucide-react (FE); HTML5, CSS3, vanilla JavaScript (CE1)
**Backend:** Node.js 22, Express 5, Mongoose 9, JSON Web Tokens, bcryptjs, Multer, CORS, dotenv
**Database:** MongoDB Atlas
**Hosting:** Render (API), Vercel (frontend)
**Tools:** Postman, nodemon, Git and GitHub

---

## Authors

Built by the DynamicRent team as part of the Backend/Frontend Engineering continuous evaluation.
