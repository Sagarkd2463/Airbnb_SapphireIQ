import cloudinary from "../config/cloudinary.js";
import Listing from "../models/Listing.js";
import { validateId } from "../utils/helper.js";

const CLOUDINARY_FOLDER = "rentease/listings";

export const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET,
  );
};

const uploadBuffer = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: CLOUDINARY_FOLDER,
        resource_type: "image",
        transformation: [
          {
            width: 2000,
            height: 1500,
            crop: "limit",
          },
          {
            quality: "auto",
            fetch_format: "auto",
          },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      },
    );

    stream.end(buffer);
  });
};

const listingContainsImage = (listing, publicId) => {
  return listing.images.some((image) => {
    // Supports the existing schema where images are URLs.
    if (typeof image === "string") {
      return image.includes(`/${publicId}.`) || image.includes(`/${publicId}/`);
    }

    // Also supports a future schema using image objects.
    if (image && typeof image === "object") {
      return image.publicId === publicId;
    }

    return false;
  });
};

export const uploadListingImagesService = async (files) => {
  if (!isCloudinaryConfigured()) {
    throw Error("Image storage is not configured");
  }

  if (!Array.isArray(files) || files.length === 0) {
    throw Error("Select at least one image");
  }

  if (files.length > 10) {
    throw Error("You can upload a maximum of 10 images");
  }

  // Validate uploaded buffers.
  for (const file of files) {
    if (!file.buffer || !Buffer.isBuffer(file.buffer)) {
      throw Error("Invalid image file");
    }
  }

  const uploaded = [];

  try {
    // Upload images in parallel.
    const results = await Promise.all(
      files.map((file) => uploadBuffer(file.buffer)),
    );

    uploaded.push(...results);

    return uploaded.map((image) => ({
      url: image.secure_url,
      publicId: image.public_id,
    }));
  } catch (error) {
    // Remove successfully uploaded images if another
    // upload in the same request fails.
    await Promise.allSettled(
      uploaded.map((image) =>
        cloudinary.uploader.destroy(image.public_id, {
          resource_type: "image",
        }),
      ),
    );

    throw error;
  }
};

export const deleteListingImagesService = async ({
  listingId,
  publicIds,
  hostId,
}) => {
  if (!isCloudinaryConfigured()) {
    throw Error("Image storage is not configured");
  }

  if (!validateId(listingId)) {
    throw Error("Invalid listing ID");
  }

  if (
    !Array.isArray(publicIds) ||
    publicIds.length < 1 ||
    publicIds.length > 10 ||
    publicIds.some(
      (id) =>
        typeof id !== "string" ||
        !id.startsWith(`${CLOUDINARY_FOLDER}/`) ||
        id.length > 255,
    )
  ) {
    throw Error("Provide 1–10 valid listing image public IDs");
  }

  if (new Set(publicIds).size !== publicIds.length) {
    throw Error("Duplicate image public IDs are not allowed");
  }

  const listing = await Listing.findOne({
    _id: listingId,
    host: hostId,
  });

  if (!listing) {
    throw Error("Listing not found or not owned by you");
  }

  // Verify that every requested image belongs to
  // this listing before deleting anything.
  const allImagesBelongToListing = publicIds.every((publicId) =>
    listingContainsImage(listing, publicId),
  );

  if (!allImagesBelongToListing) {
    throw Error("One or more images are not attached to this listing");
  }

  // Delete images from Cloudinary.
  const results = await Promise.all(
    publicIds.map((publicId) =>
      cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
      }),
    ),
  );

  // Do not remove database references if Cloudinary
  // reports a deletion failure.
  const failedIndex = results.findIndex(
    (result) => result.result !== "ok" && result.result !== "not found",
  );

  if (failedIndex !== -1) {
    throw Error("One or more images could not be deleted from storage");
  }

  // Remove deleted image references from Listing.
  listing.images = listing.images.filter((image) => {
    const imagePublicId =
      typeof image === "string"
        ? publicIds.find((id) => image.includes(`/${id}.`))
        : image?.publicId;

    return !imagePublicId || !publicIds.includes(imagePublicId);
  });

  await listing.save();

  return results.map((result, index) => ({
    publicId: publicIds[index],
    result: result.result,
  }));
};
