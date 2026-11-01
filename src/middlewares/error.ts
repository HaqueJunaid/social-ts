import multer from "multer"
import ApiError from "../utils/ApiError.js"
import { NextFunction, Response, Request } from "express"

export const errorHandler = ( err: any, req: Request, res: Response, next: NextFunction) => {
    let error = err;

    if (err instanceof multer.MulterError) {
        switch (err.code) {
            case "LIMIT_FILE_SIZE":
                error = new ApiError(400, "File size exceeds 2MB limit");
                break;

            case "LIMIT_UNEXPECTED_FILE":
                error = new ApiError(400, "Unexpected file field");
                break;

            default:
                error = new ApiError(400, err.message);
        }
    } else if (err.http_code || err.name === "Error") {
        error = new ApiError(err.http_code || 400, err.message || "Cloudinary upload failed");
    } else if (typeof err.http_code === "number") {
        error = new ApiError(
            err.http_code,
            err.message || "Cloudinary upload failed"
        );
    }

    return res.status(error.statusCode || 500).json({
        status: "error",
        message: error.message || "Internal Server Error",
        error: error.error,
    });
}