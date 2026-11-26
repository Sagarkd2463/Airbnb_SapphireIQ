import multer from "multer";

const maxMb = Number(process.env.UPLOAD_MAX_MB) || 5;
const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);

const storage = multer.memoryStorage();

export const imageUpload = multer({
  storage,
  limits: { fileSize: maxMb * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!allowed.has(file.mimetype))
      return cb(new Error("Only JPEG, PNG and WebP images are allowed"));
    cb(null, true);
  },
});
