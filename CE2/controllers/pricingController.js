const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const Coupon = require("../models/Coupon");
const { calculate } = require("../utils/pricing");

// POST /api/pricing/quote
exports.getQuote = async (req, res) => {
  try {
    const { listingId, startDate, endDate, couponCode } = req.body;

    if (!listingId || !startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "listingId, startDate and endDate are required" });
    }

    const isObjectId = mongoose.Types.ObjectId.isValid(listingId);
    const listing = await (isObjectId
      ? Listing.findById(listingId)
      : Listing.findOne({ legacyId: listingId }));
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    // Coupon is checked against the database
    let coupon = null;
    let couponValid = null; // null = none entered
    if (couponCode && couponCode.trim()) {
      const found = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        active: true,
        expiresAt: { $gt: new Date() },
      });
      if (found) {
        coupon = {
          code: found.code,
          rate: found.discountPercent / 100,
          label: `${found.code} (${found.discountPercent}% off)`,
        };
        couponValid = true;
      } else {
        couponValid = false;
      }
    }

    const result = calculate({
      basePrice: listing.basePrice,
      demandTier: listing.demandTier,
      startDate,
      endDate,
      coupon,
    });

    res.json({
      listing: {
        _id: listing._id,
        title: listing.title,
        basePrice: listing.basePrice,
        demandTier: listing.demandTier,
      },
      ...result,
      couponValid,
      couponApplied: coupon,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// POST /api/pricing/simulate (public simulator backed by the server pricing engine & DB coupons)
exports.simulateQuote = async (req, res) => {
  try {
    const { basePrice, demandTier = "medium", startDate, endDate, couponCode } = req.body || {};
    const price = Number(basePrice);
    if (!Number.isFinite(price) || price < 1 || !startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Valid basePrice, startDate and endDate are required" });
    }

    let coupon = null;
    let couponValid = null;
    if (couponCode && couponCode.trim()) {
      const found = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        active: true,
        expiresAt: { $gt: new Date() },
      });
      if (found) {
        coupon = {
          code: found.code,
          rate: found.discountPercent / 100,
          label: `${found.code} (${found.discountPercent}% off)`,
        };
        couponValid = true;
      } else {
        couponValid = false;
      }
    }

    const result = calculate({
      basePrice: price,
      demandTier,
      startDate,
      endDate,
      coupon,
    });

    res.json({
      ...result,
      couponValid,
      couponApplied: coupon,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// GET /api/pricing/coupons (admin only)
exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/pricing/coupons (admin only)
exports.createCoupon = async (req, res) => {
  try {
    const { code, discountPercent, expiresAt } = req.body || {};
    if (!code || !discountPercent || !expiresAt) {
      return res
        .status(400)
        .json({ message: "code, discountPercent and expiresAt are required" });
    }
    const coupon = await Coupon.create({
      code: String(code).trim().toUpperCase(),
      discountPercent: Number(discountPercent),
      expiresAt: new Date(expiresAt),
      active: true,
    });
    res.status(201).json(coupon);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// PATCH /api/pricing/coupons/:id (admin only)
exports.toggleCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }
    coupon.active = req.body?.active !== undefined ? Boolean(req.body.active) : !coupon.active;
    await coupon.save();
    res.json(coupon);
  } catch (error) {
    res.status(400).json({ message: "Invalid coupon id" });
  }
};