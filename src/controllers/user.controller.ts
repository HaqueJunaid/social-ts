import { Request, Response } from "express";
import ApiError from "../utils/ApiError.js";
import status from "http-status";
import userModel from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { validateBio } from "../utils/JoiValidations.js";
import { postModel } from "../models/post.model.js";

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

        res.status(status.OK).send(new ApiResponse(status.OK, user, "User fetched successfully"));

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

// Controller -> Update User Bio
export const updateBio = async (req: Request, res: Response) => {
    try {

        const {error, value} = validateBio(req.body);

        if (error) {
            throw new ApiError(status.BAD_REQUEST, error?.message || "Something is off with bio");
        }

        if (!req.user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated")
        }

        let user = await userModel.findById(req.user?.id);


        if (!user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated");
        }

        user.bio = value.bio;
        await user.save();

        res.status(status.OK).send(new ApiResponse(status.OK, {}, "User bio updated successfully"));

    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.error
            })
        } else {
            return res.status(500).json({
                success: false,
                message: "Internal Server Error",
                error: []
            })
        }
    }
}

// Controller -> Update ProfileImage
export const updateProfileImage = async (req: Request, res: Response) => {
    try {

        res.status(status.OK).send(new ApiResponse(status.OK, req.file, "User profile image updated successfully"));

    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.error
            });
        } else {
            return res.status(500).json({
                success: false,
                message: "Internal Server Error",
                error: [],
            });
        }
    }
}

// Controller -> Get All Posts By User
export const getAllPostsOfUser = async (req: Request, res: Response) => {
    try {
        let { userId } = req.params;
        if (!userId) {
            throw new ApiError(status.BAD_REQUEST, "User id is required");
        }

        let posts = await postModel.find({ owner: userId }).select("-owner");
        if (!posts) {
            throw new ApiError(status.BAD_REQUEST, "Invalid user id");
        }

        res.status(status.OK).send(new ApiResponse(status.OK, posts, "Posts found successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(status.OK).json({
                success: false,
                message: error.message,
                error: error.error
            });
        } else {
            return res.status(500).json({
                success: false,
                message: "Internal server error",
                error: []
            });
        }
    }
}
