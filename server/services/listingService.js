import Listing from "../models/Listing.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";

// Escape special regex characters in user-provided search text.
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Create a listing
export const createListingService = async (data, hostId) => {
  return await Listing.create({
    ...data,
    host: hostId,
  });
};

// Get all active listings with filters and pagination
export const getListingsService = async (query) => {
  const {
    location,
    minPrice,
    maxPrice,
    guests,
    propertyType,
    amenities,
    page = 1,
    limit = 12,
  } = query;

  const filter = { isActive: true };

  if (location) {
    const searchRegex = {
      $regex: escapeRegex(location),
      $options: "i",
    };

    filter.$or = [
      { "location.city": searchRegex },
      { "location.country": searchRegex },
      { "location.address": searchRegex },
    ];
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerNight = {};

    if (minPrice !== undefined) {
      filter.pricePerNight.$gte = Number(minPrice);
    }

    if (maxPrice !== undefined) {
      filter.pricePerNight.$lte = Number(maxPrice);
    }
  }

  if (guests !== undefined) {
    filter.maxGuests = { $gte: Number(guests) };
  }

  if (propertyType) {
    filter.propertyType = propertyType;
  }

  if (amenities) {
    const values = String(amenities)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    if (values.length) {
      filter.amenities = { $all: values };
    }
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(40, Math.max(1, Number(limit) || 12));

  const [listings, total] = await Promise.all([
    Listing.find(filter)
      .populate("host", "name profileImage")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),

    Listing.countDocuments(filter),
  ]);

  return {
    listings,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit),
    },
  };
};

// Get a single listing by ID
export const getListingByIdService = async (listingId) => {
  const listing = await Listing.findOne({
    _id: listingId,
    isActive: true,
  }).populate("host", "name profileImage");

  if (!listing) {
    return null;
  }

  const [rating] = await Review.aggregate([
    {
      $match: {
        listing: listing._id,
      },
    },
    {
      $group: {
        _id: "$listing",
        averageRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  return {
    ...listing.toObject(),
    averageRating: rating?.averageRating || 0,
    totalReviews: rating?.totalReviews || 0,
  };
};

// Update a listing
export const updateListingService = async (listingId, hostId, updateData) => {
  const listing = await Listing.findById(listingId);

  if (!listing) {
    return { status: "not_found" };
  }

  if (!listing.host.equals(hostId)) {
    return { status: "forbidden" };
  }

  const allowedFields = [
    "title",
    "description",
    "propertyType",
    "location",
    "pricePerNight",
    "maxGuests",
    "bedrooms",
    "bathrooms",
    "amenities",
    "images",
    "isActive",
  ];

  allowedFields.forEach((field) => {
    if (updateData[field] !== undefined) {
      listing[field] = updateData[field];
    }
  });

  await listing.save();

  return {
    status: "success",
    listing,
  };
};

// Deactivate a listing
export const deleteListingService = async (listingId, hostId) => {
  const listing = await Listing.findById(listingId);

  if (!listing) {
    return { status: "not_found" };
  }

  if (!listing.host.equals(hostId)) {
    return { status: "forbidden" };
  }

  const activeBooking = await Booking.exists({
    listing: listing._id,
    status: "confirmed",
    checkOut: { $gt: new Date() },
  });

  if (activeBooking) {
    return { status: "has_bookings" };
  }

  listing.isActive = false;
  await listing.save();

  return { status: "success" };
};

// Get listings belonging to the logged-in host
export const getMyListingsService = async (hostId) => {
  return await Listing.find({
    host: hostId,
  }).sort({ createdAt: -1 });
};
