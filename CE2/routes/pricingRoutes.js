const express = require("express");
const {
  getQuote,
  simulateQuote,
  getCoupons,
  createCoupon,
  toggleCoupon,
} = require("../controllers/pricingController");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.post("/quote", getQuote);
router.post("/simulate", simulateQuote);
router.get("/coupons", protect, adminOnly, getCoupons);
router.post("/coupons", protect, adminOnly, createCoupon);
router.patch("/coupons/:id", protect, adminOnly, toggleCoupon);

module.exports = router;