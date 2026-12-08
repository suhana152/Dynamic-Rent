const mongoose = require("mongoose");
const Listing = require("../models/Listing");

// Helper to escape user input before passing into RegExp
const escapeRegex = (text) => String(text).replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");

const ALLOWED_LISTING_FIELDS = [
  "title",
  "category",
  "location",
  "rating",
  "reviews",
  "basePrice",
  "demandTier",
  "badge",
  "gradient",
  "shortDescription",
  "features",
  "specifications",
  "policies",
  "image",
  "available",
  "legacyId",
];

const pickListingFields = (body = {}) => {
  const picked = {};
  for (const field of ALLOWED_LISTING_FIELDS) {
    if (body[field] !== undefined) {
      picked[field] = body[field];
    }
  }
  return picked;
};

// GET /api/listings?category=&city=&search=&demandTier=&minPrice=&maxPrice=&sort=&page=&limit=
exports.getListings = async (req, res) => {
  try {
    const {
      category,
      city,
      search,
      demandTier,
      available,
      minPrice,
      maxPrice,
      sort,
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};

    if (category) filter.category = String(category).toLowerCase();
    if (demandTier) filter.demandTier = String(demandTier).toLowerCase();
    if (available === "true") filter.available = true;
    if (available === "false") filter.available = false;
    if (city) filter.location = new RegExp(escapeRegex(city), "i");
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: rx }, { location: rx }, { category: rx }];
    }

    if (minPrice || maxPrice) {
      filter.basePrice = {};
      if (minPrice) filter.basePrice.$gte = Number(minPrice);
      if (maxPrice) filter.basePrice.$lte = Number(maxPrice);
    }

    let sortBy = { createdAt: -1 };
    if (sort === "price_asc") sortBy = { basePrice: 1 };
    if (sort === "price_desc") sortBy = { basePrice: -1 };
    if (sort === "rating") sortBy = { rating: -1 };

    const pageNum = Math.max(Number(page) || 1, 1);
    const limitNum = Math.min(Math.max(Number(limit) || 12, 1), 200);

    const total = await Listing.countDocuments(filter);
    const listings = await Listing.find(filter)
      .sort(sortBy)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.json({
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      listings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/listings/:id  (supports ObjectId or legacyId like "l01")
exports.getListing = async (req, res) => {
  try {
    const isObjectId = mongoose.Types.ObjectId.isValid(req.params.id);
    const query = isObjectId
      ? Listing.findById(req.params.id)
      : Listing.findOne({ legacyId: req.params.id });

    const listing = await query.populate("owner", "name email");

    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    res.json(listing);
  } catch (error) {
    res.status(400).json({ message: "Invalid listing id" });
  }
};

// POST /api/listings  (admin only)
exports.createListing = async (req, res) => {
  try {
    const listing = await Listing.create({
      ...pickListingFields(req.body),
      owner: req.user._id,
    });
    res.status(201).json(listing);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// PUT /api/listings/:id  (admin only)
exports.updateListing = async (req, res) => {
  try {
    const filter = mongoose.Types.ObjectId.isValid(req.params.id)
      ? { _id: req.params.id }
      : { legacyId: req.params.id };
    const listing = await Listing.findOneAndUpdate(
      filter,
      pickListingFields(req.body),
      { new: true, runValidators: true }
    );

    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    res.json(listing);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE /api/listings/:id  (admin only)
exports.deleteListing = async (req, res) => {
  try {
    const filter = mongoose.Types.ObjectId.isValid(req.params.id)
      ? { _id: req.params.id }
      : { legacyId: req.params.id };
    const listing = await Listing.findOneAndDelete(filter);

    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    res.json({ message: "Listing deleted" });
  } catch (error) {
    res.status(400).json({ message: "Invalid listing id" });
  }
};