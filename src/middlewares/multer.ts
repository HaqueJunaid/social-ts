import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import ApiError from "../utils/ApiError.js";

const fileFilter: multer.Options["fileFilter"] = ( req, file, cb ) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
  ];

  if (!allowedMimeTypes.includes(file.mimetype)) {
    return cb(
      new ApiError(400, "Only JPG, JPEG and PNG images are allowed")
    );
  }

  cb(null, true);
};

const storage: multer.StorageEngine = new CloudinaryStorage({
  cloudinary,
  params: {
    // @ts-ignore
    folder: "uploads",
    allowed_formats: ["jpg", "png", "jpeg"],
  },
});

export const upload = multer({
  storage, limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter,
});