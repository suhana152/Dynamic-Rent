const assert = require("assert");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const User = require("../models/User");
const Listing = require("../models/Listing");
const Booking = require("../models/Booking");
const Coupon = require("../models/Coupon");

const MONGO_TEST_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27018/dynamicrent_test";

function buildApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.get("/api/health", (req, res) =>
    res.json({ status: "ok", message: "DynamicRent server is running" })
  );
  app.use("/api/auth", require("../routes/authRoutes"));
  app.use("/api/listings", require("../routes/listingRoutes"));
  app.use("/api/pricing", require("../routes/pricingRoutes"));
  app.use("/api/bookings", require("../routes/bookingRoutes"));
  app.use("/api/users", require("../routes/userRoutes"));
  app.use((req, res) => res.status(404).json({ message: "Route not found" }));
  return app;
}

async function req(baseUrl, method, urlPath, body, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function run() {
  await mongoose.connect(MONGO_TEST_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all([
    User.deleteMany({}),
    Listing.deleteMany({}),
    Booking.deleteMany({}),
    Coupon.deleteMany({}),
  ]);

  const app = buildApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  FAIL: ${name}\n    -> ${err.message}`);
      failed++;
    }
  }

  try {
    // Seed test listings & coupons
    const [l1, l2] = await Listing.insertMany([
      {
        legacyId: "t01",
        title: "Test Villa Santorini",
        category: "villas",
        location: "Santorini, Greece",
        basePrice: 200,
        demandTier: "high",
        rating: 4.9,
        reviews: 45,
        available: true,
      },
      {
        legacyId: "t02",
        title: "Test City Car",
        category: "cars",
        location: "Lisbon, Portugal",
        basePrice: 40,
        demandTier: "low",
        rating: 4.5,
        reviews: 18,
        available: true,
      },
    ]);

    await Coupon.create({
      code: "WELCOME10",
      discountPercent: 10,
      expiresAt: new Date("2030-12-31"),
      active: true,
    });

    const hashedAdminPw = await bcrypt.hash("AdminPass123!", 10);
    await User.create({
      name: "Admin User",
      email: "admin@dynamicrent.test",
      password: hashedAdminPw,
      role: "admin",
    });

    let userToken = "";
    let adminToken = "";
    let bookingId = "";
    let createdListingId = "";

    await test("GET /api/health returns ok", async () => {
      const r = await req(baseUrl, "GET", "/api/health");
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.data.status, "ok");
    });

    await test("POST /api/auth/register creates user & returns JWT", async () => {
      const r = await req(baseUrl, "POST", "/api/auth/register", {
        name: "Test Renter",
        email: "renter@dynamicrent.test",
        phone: "+1 555 111 2222",
        password: "Password123!",
      });
      assert.strictEqual(r.status, 201);
      assert.ok(r.data.token);
      assert.strictEqual(r.data.role, "user");
      userToken = r.data.token;
    });

    await test("POST /api/auth/login authenticates admin", async () => {
      const r = await req(baseUrl, "POST", "/api/auth/login", {
        email: "admin@dynamicrent.test",
        password: "AdminPass123!",
      });
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.data.role, "admin");
      adminToken = r.data.token;
    });

    await test("GET /api/listings filters by demandTier and search (location/title)", async () => {
      const r1 = await req(baseUrl, "GET", "/api/listings?demandTier=high");
      assert.strictEqual(r1.status, 200);
      assert.strictEqual(r1.data.total, 1);
      assert.strictEqual(r1.data.listings[0].legacyId, "t01");

      const r2 = await req(baseUrl, "GET", "/api/listings?search=Lisbon");
      assert.strictEqual(r2.status, 200);
      assert.strictEqual(r2.data.total, 1);
      assert.strictEqual(r2.data.listings[0].legacyId, "t02");
    });

    await test("GET /api/listings/:id resolves both legacyId and ObjectId", async () => {
      const r1 = await req(baseUrl, "GET", "/api/listings/t01");
      assert.strictEqual(r1.status, 200);
      assert.strictEqual(r1.data.title, "Test Villa Santorini");

      const r2 = await req(baseUrl, "GET", `/api/listings/${l2._id}`);
      assert.strictEqual(r2.status, 200);
      assert.strictEqual(r2.data.legacyId, "t02");
    });

    await test("POST /api/pricing/quote validates coupon & returns breakdown", async () => {
      const start = new Date(Date.now() + 15 * 86400000).toISOString().split("T")[0];
      const end = new Date(Date.now() + 18 * 86400000).toISOString().split("T")[0];
      const r = await req(baseUrl, "POST", "/api/pricing/quote", {
        listingId: l1._id,
        startDate: start,
        endDate: end,
        couponCode: "WELCOME10",
      });
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.data.couponValid, true);
      assert.ok(r.data.finalTotal > 0);
      assert.ok(Array.isArray(r.data.steps));
    });

    await test("POST /api/bookings creates booking & rejects overlapping dates with 409", async () => {
      const start = new Date(Date.now() + 20 * 86400000).toISOString().split("T")[0];
      const end = new Date(Date.now() + 23 * 86400000).toISOString().split("T")[0];

      const r1 = await req(
        baseUrl,
        "POST",
        "/api/bookings",
        {
          listingId: l1._id,
          startDate: start,
          endDate: end,
          quantity: 1,
          couponCode: "WELCOME10",
          payment: { brand: "Visa", last4: "4242", transactionId: "TXN_TEST_1" },
        },
        userToken
      );
      assert.strictEqual(r1.status, 201);
      bookingId = r1.data._id;

      const rOverlap = await req(
        baseUrl,
        "POST",
        "/api/bookings",
        {
          listingId: l1._id,
          startDate: start,
          endDate: end,
        },
        userToken
      );
      assert.strictEqual(rOverlap.status, 409);
    });

    await test("GET /api/bookings/availability/:listingId returns booked ranges without PII", async () => {
      const r = await req(baseUrl, "GET", `/api/bookings/availability/${l1._id}`);
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.data.bookedRanges.length, 1);
      assert.strictEqual(r.data.bookedRanges[0].user, undefined);
    });

    await test("PUT /api/users/me updates user profile in MongoDB", async () => {
      const r = await req(
        baseUrl,
        "PUT",
        "/api/users/me",
        { name: "Updated Renter", phone: "+1 555 999 0000" },
        userToken
      );
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.data.name, "Updated Renter");
    });

    await test("Admin listing CRUD blocks non-admins (403) and allows admin", async () => {
      const rForbidden = await req(
        baseUrl,
        "POST",
        "/api/listings",
        { title: "Blocked", category: "cars", location: "NYC", basePrice: 50 },
        userToken
      );
      assert.strictEqual(rForbidden.status, 403);

      const rCreate = await req(
        baseUrl,
        "POST",
        "/api/listings",
        { title: "Admin Drone", category: "drones", location: "Tokyo", basePrice: 75 },
        adminToken
      );
      assert.strictEqual(rCreate.status, 201);
      createdListingId = rCreate.data._id;

      const rUpdate = await req(
        baseUrl,
        "PUT",
        `/api/listings/${createdListingId}`,
        { basePrice: 85 },
        adminToken
      );
      assert.strictEqual(rUpdate.status, 200);
      assert.strictEqual(rUpdate.data.basePrice, 85);

      const rDelete = await req(
        baseUrl,
        "DELETE",
        `/api/listings/${createdListingId}`,
        undefined,
        adminToken
      );
      assert.strictEqual(rDelete.status, 200);
    });

    await test("PATCH /api/bookings/:id/cancel cancels booking", async () => {
      const r = await req(
        baseUrl,
        "PATCH",
        `/api/bookings/${bookingId}/cancel`,
        undefined,
        userToken
      );
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.data.status, "cancelled");
    });
  } finally {
    server.close();
    await mongoose.disconnect();
  }

  console.log(`\nIntegration Tests: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("Integration test fatal error:", err);
  process.exit(1);
});
