const express = require("express");
const {
  createBooking,
  getMyBookings,
  cancelBooking,
  getAllBookings,
  getListingAvailability,
} = require("../controllers/bookingController");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// Public availability lookup (returns only non-PII booked date ranges)
router.get("/availability/:listingId", getListingAvailability);

// All booking mutation and user-specific routes need a logged-in user
router.use(protect);

router.get("/", adminOnly, getAllBookings);
router.post("/", createBooking);
router.get("/my", getMyBookings);
router.patch("/:id/cancel", cancelBooking);

module.exports = router;