import {
  createListingService,
  getListingsService,
  getListingByIdService,
  updateListingService,
  deleteListingService,
  getMyListingsService,
} from "../services/listingService.js";

// Create listing
export const createListing = async (req, res) => {
  const listing = await createListingService(req.body, req.user._id);

  res.status(201).json({
    success: true,
    message: "Listing created successfully",
    data: listing,
  });
};

// Get all listings
export const getListings = async (req, res) => {
  const result = await getListingsService(req.query);

  res.status(200).json({
    success: true,
    data: result.listings,
    pagination: result.pagination,
  });
};

// Get listing by ID
export const getListingById = async (req, res) => {
  const listing = await getListingByIdService(req.params.id);

  if (!listing) {
    return res.status(404).json({
      success: false,
      message: "Listing not found",
    });
  }

  res.status(200).json({
    success: true,
    data: listing,
  });
};

// Update listing
export const updateListing = async (req, res) => {
  const result = await updateListingService(
    req.params.id,
    req.user._id,
    req.body,
  );

  if (result.status === "not_found") {
    return res.status(404).json({
      success: false,
      message: "Listing not found",
    });
  }

  if (result.status === "forbidden") {
    return res.status(403).json({
      success: false,
      message: "You cannot edit this listing",
    });
  }

  res.status(200).json({
    success: true,
    message: "Listing updated successfully",
    data: result.listing,
  });
};

// Delete (deactivate) listing
export const deleteListing = async (req, res) => {
  const result = await deleteListingService(req.params.id, req.user._id);

  if (result.status === "not_found") {
    return res.status(404).json({
      success: false,
      message: "Listing not found",
    });
  }

  if (result.status === "forbidden") {
    return res.status(403).json({
      success: false,
      message: "You cannot delete this listing",
    });
  }

  if (result.status === "has_bookings") {
    return res.status(409).json({
      success: false,
      message: "This listing has upcoming bookings. Deactivate it instead.",
    });
  }

  res.status(200).json({
    success: true,
    message: "Listing deactivated successfully",
  });
};

// Get logged-in host's listings
export const getMyListings = async (req, res) => {
  const listings = await getMyListingsService(req.user._id);

  res.status(200).json({
    success: true,
    results: listings.length,
    data: listings,
  });
};
