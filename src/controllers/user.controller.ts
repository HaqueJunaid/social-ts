import { Request, Response } from "express";
import ApiError from "../utils/ApiError.js";
import status from "http-status";
import userModel from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";

// Controller -> Get User
export const getUser = async (req: Request, res: Response) => {
    try {

        if (!req.user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated");
        }

        const user = await userModel.findById(req.user?.id).select("-password -refreshToken -refreshTokenExpires -emailVerificationTokenExpires -emailVerificationToken -isVerified");

        if (!user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated");
        }

        res.status(status.OK).send(new ApiResponse(status.OK, { user }, "User fetched successfully"));

    } catch (error) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error?.message,
                errors: error.error
            });
        } else {
            return res.status(500).json({
                success: false,
                message: "Internal Server Error",
                errors: []
            });
        }
    }
}