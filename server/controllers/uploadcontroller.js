import {
  uploadListingImagesService,
  deleteListingImagesService,
} from "../services/uploadService.js";

export const uploadListingImages = async (req, res) => {
  const uploadedImages = await uploadListingImagesService(req.files);

  return res.status(201).json({
    success: true,
    message: "Images uploaded successfully",
    data: uploadedImages,
  });
};

export const deleteListingImages = async (req, res) => {
  const { listingId, publicIds } = req.body || {};

  const result = await deleteListingImagesService({
    listingId,
    publicIds,
    hostId: req.user._id,
  });

  return res.status(200).json({
    success: true,
    message: "Listing images deleted successfully",
    data: result,
  });
};
