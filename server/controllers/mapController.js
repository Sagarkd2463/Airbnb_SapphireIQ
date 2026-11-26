import { geocodeAddressService } from "../services/mapService.js";

export const geocodeAddress = async (req, res) => {
  const address = String(req.body?.address || "").trim();

  // Validate address
  if (address.length < 5 || address.length > 300) {
    return res.status(400).json({
      success: false,
      message: "Address must be between 5 and 300 characters",
    });
  }

  try {
    const result = await geocodeAddressService(address);

    return res.status(200).json({
      success: true,
      message: "Address geocoded successfully",
      data: result,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to geocode address",
    });
  }
};
