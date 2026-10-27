const assert = require("assert");
const path = require("path");

const {
  calculate,
  daysBetween,
  daysFromToday,
  countWeekendDays,
  DEMAND_MULTIPLIERS,
} = require("../utils/pricing");
const { protect, adminOnly } = require("../middleware/auth");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

console.log("=========================================");
console.log("    DYNAMICRENT BACKEND TEST SUITE       ");
console.log("=========================================\n");

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL: ${name}`);
    console.error(`    -> ${err.message}`);
    failed++;
  }
}

async function runAsyncTest(name, fn) {
  try {
    await fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL: ${name}`);
    console.error(`    -> ${err.message}`);
    failed++;
  }
}

async function runAll() {
  console.log("--- 1. Pricing Engine & Date Logic Tests ---");

  runTest("Calculates days between two valid dates correctly", () => {
    const days = daysBetween("2026-11-01", "2026-11-06");
    assert.strictEqual(days, 5);
  });

  runTest("Counts weekend days (Saturday and Sunday) accurately", () => {
    // 2026-11-06 is Friday, 2026-11-07 is Sat, 2026-11-08 is Sun, 2026-11-09 is Mon
    const weekends = countWeekendDays("2026-11-06", "2026-11-09");
    assert.strictEqual(weekends, 2);
  });

  runTest("Rejects booking if end date is on or before start date", () => {
    assert.throws(() => {
      calculate({
        basePrice: 100,
        demandTier: "medium",
        startDate: "2026-11-10",
        endDate: "2026-11-05",
      });
    }, /End date must be after start date/);
  });

  runTest("Rejects booking if start date is in the past", () => {
    assert.throws(() => {
      calculate({
        basePrice: 100,
        demandTier: "medium",
        startDate: "2020-01-01",
        endDate: "2020-01-05",
      });
    }, /Start date cannot be in the past/);
  });

  runTest("Applies demand multiplier correctly (high = 1.20)", () => {
    const now = new Date();
    const start = new Date(now.getTime() + 5 * 86400000).toISOString().split("T")[0];
    const end = new Date(now.getTime() + 7 * 86400000).toISOString().split("T")[0];

    const quote = calculate({
      basePrice: 100,
      demandTier: "high",
      startDate: start,
      endDate: end,
    });

    const subtotal = 100 * quote.days;
    const expectedDemandDelta = Math.round(subtotal * (1.2 - 1.0) * 100) / 100;
    const demandStep = quote.steps.find((s) => s.key === "demand");
    assert.ok(demandStep, "Demand step must exist in price breakdown");
    assert.strictEqual(demandStep.amount, expectedDemandDelta);
  });

  runTest("Applies early-bird discount when booking >= 14 days in advance", () => {
    const now = new Date();
    const start = new Date(now.getTime() + 20 * 86400000).toISOString().split("T")[0];
    const end = new Date(now.getTime() + 22 * 86400000).toISOString().split("T")[0];

    const quote = calculate({
      basePrice: 100,
      demandTier: "medium",
      startDate: start,
      endDate: end,
    });

    const leadStep = quote.steps.find((s) => s.key === "lead");
    assert.ok(leadStep, "Early bird lead step must be present");
    assert.ok(leadStep.amount < 0, "Early bird should be a negative adjustment (discount)");
  });

  runTest("Applies verified coupon code discount properly", () => {
    const now = new Date();
    const start = new Date(now.getTime() + 5 * 86400000).toISOString().split("T")[0];
    const end = new Date(now.getTime() + 7 * 86400000).toISOString().split("T")[0];

    const quote = calculate({
      basePrice: 100,
      demandTier: "medium",
      startDate: start,
      endDate: end,
      coupon: { code: "WELCOME10", rate: 0.1, label: "WELCOME10 (10% off)" },
    });

    const couponStep = quote.steps.find((s) => s.key === "coupon");
    assert.ok(couponStep, "Coupon step must exist in price breakdown");
    assert.ok(couponStep.amount < 0, "Coupon amount must reduce total price");
  });

  console.log("\n--- 2. Auth, Password Hashing & JWT Security Tests ---");

  await runAsyncTest("Bcrypt securely hashes password and verifies valid match", async () => {
    const plain = "StrongSecret123!";
    const hashed = await bcrypt.hash(plain, 10);
    assert.notStrictEqual(plain, hashed);

    const match = await bcrypt.compare(plain, hashed);
    assert.strictEqual(match, true);

    const wrongMatch = await bcrypt.compare("WrongPassword", hashed);
    assert.strictEqual(wrongMatch, false);
  });

  runTest("JWT signs payload and verifies authenticity with secret key", () => {
    const secret = "ce2_test_secret_key_12345";
    const payload = { id: "64b1f28e5a1b2c3d4e5f6789", role: "user" };
    const token = jwt.sign(payload, secret, { expiresIn: "1h" });

    assert.ok(typeof token === "string" && token.length > 20);

    const decoded = jwt.verify(token, secret);
    assert.strictEqual(decoded.id, payload.id);
    assert.strictEqual(decoded.role, payload.role);
  });

  console.log("\n--- 3. Middleware & Authorization Tests ---");

  runTest("protect middleware blocks unauthenticated requests (no token)", (done) => {
    const req = { headers: {} };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        assert.strictEqual(this.statusCode, 401);
        assert.strictEqual(payload.message, "Not authorized, no token");
      },
    };
    protect(req, res, () => {
      assert.fail("Next should not have been called without token");
    });
  });

  runTest("adminOnly middleware blocks regular non-admin users with 403", () => {
    const req = { user: { role: "user" } };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        assert.strictEqual(this.statusCode, 403);
        assert.strictEqual(payload.message, "Admin access only");
      },
    };
    let nextCalled = false;
    adminOnly(req, res, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, false);
  });

  runTest("adminOnly middleware permits admin users", () => {
    const req = { user: { role: "admin" } };
    const res = {};
    let nextCalled = false;
    adminOnly(req, res, () => {
      nextCalled = true;
    });
    assert.strictEqual(nextCalled, true);
  });

  console.log("\n=========================================");
  console.log(`TOTAL TESTS: ${passed + failed}`);
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log("=========================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runAll().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
