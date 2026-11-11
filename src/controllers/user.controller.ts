import { Request, Response } from "express";
import ApiError from "../utils/ApiError.js";
import status from "http-status";
import userModel from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { validateBio } from "../utils/JoiValidations.js";
import { postModel } from "../models/post.model.js";
import mongoose from "mongoose";
import followModel from "../models/follow.model.js";
import cloudinary from "../config/cloudinary.js";

// Controller -> Get User
export const getUser = async (req: Request, res: Response) => {
    try {

        if (!req.user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated");
        }

        const user = await userModel.findById(req.user?.id).select("-password -refreshToken -refreshTokenExpires -emailVerificationTokenExpires -emailVerificationToken -isVerified");
        const [totalPosts, totalFollowers, totalFollowings] = await Promise.all([
            postModel.countDocuments({ owner: req.user?.id }),
            followModel.countDocuments({ following: req.user?.id }),
            followModel.countDocuments({ follower: req.user?.id }),
        ])

        if (!user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated");
        }

        res.status(status.OK).json(new ApiResponse(status.OK, { user, totalPosts, totalFollowers, totalFollowings }, "User fetched successfully"));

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

        const { error, value } = validateBio(req.body);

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

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "User bio updated successfully"));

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
        let userId = req.user?.id;
        let newProfileImagePath = req.file?.path;

        if (!newProfileImagePath) {
            throw new ApiError(status.BAD_REQUEST, "Profile image is required");
        }

        let user = await userModel.findById(userId);
        if (!user) {
            throw new ApiError(status.NOT_FOUND, "User not found");
        }

        let olderProfilePath = user.profileImage;
        if (olderProfilePath || olderProfilePath?.length) {
            let olderProfilePathArray = olderProfilePath?.split("/")
            let olderProfileImageName = olderProfilePathArray[olderProfilePathArray?.length - 1];

            await cloudinary.uploader.destroy(`uploads/${olderProfileImageName.split(".")[0]}`);
        }

        user.profileImage = newProfileImagePath;
        await user.save();

        res.status(status.OK).json(new ApiResponse(status.OK, req.file, "User profile image updated successfully"));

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

        res.status(status.OK).json(new ApiResponse(status.OK, posts, "Posts found successfully"));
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

// Controller -> Follow user
export const followUser = async (req: Request, res: Response) => {

    const session = await mongoose.startSession();

    try {

        const followerId = req.user?.id;
        const { followingId } = req.params;

        if (!followerId) {
            throw new ApiError(status.BAD_REQUEST, "User's id is required whom you wan't to follow");
        }

        if (!mongoose.isValidObjectId(followingId)) {
            throw new ApiError(status.BAD_REQUEST, "Invalid user id");
        }

        if (followerId.toString() === followingId) {
            throw new ApiError(status.BAD_REQUEST, "You cannot follow yourself");
        }

        let alreadyFollowing = false;

        await session.withTransaction(async () => {
            // Checks wheather the target exists or not
            const targetUser = await userModel.findById(followingId).session(session);
            if (!targetUser) {
                throw new ApiError(status.NOT_FOUND, "User not found");
            }

            // Check existing relationship
            const existingFollow = await followModel.findOne({
                follower: followerId,
                following: followingId
            }).session(session);

            if (existingFollow) {
                alreadyFollowing = true;
                return;
            }

            // Create new follow realtionsip
            await followModel.create(
                [{
                    follower: followerId,
                    following: followingId
                }],
                { session }
            )
        });

        await session.commitTransaction();

        if (alreadyFollowing) {
            throw new ApiError(status.CONFLICT, "You are already following this user");
        }

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "User followed sucessfully"));
    } catch (error: unknown) {
        await session.abortTransaction();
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
    } finally {
        session.endSession();
    }
}

// Contoller -> Unfollow user
export const unfollowUser = async (req: Request, res: Response) => {
    const session = await mongoose.startSession();
    try {

        const followerId = req.user?.id;
        const { followingId } = req.params;

        if (!followingId) {
            throw new ApiError(status.BAD_REQUEST, "User's id is required whom you wan't to follow");
        }

        if (mongoose.isValidObjectId(followingId)) {
            throw new ApiError(status.BAD_REQUEST, "Invalid user id");
        }

        if (followerId.toString() === followingId) {
            throw new ApiError(status.BAD_REQUEST, "You can not unfollow yourself");
        }

        let notFollowing = false;

        await session.withTransaction(async () => {
            const result = await followModel.deleteOne({
                follower: followerId,
                following: followingId
            }).session(session);

            if (result.deletedCount === 0) {
                notFollowing = true;
            }
        });

        if (notFollowing) {
            throw new ApiError(status.BAD_REQUEST, "You are not following this user")
        }

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "User unfollowd successfully"))
    } catch (error) {
        await session.abortTransaction();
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
    } finally {
        session.endSession();
    }
}