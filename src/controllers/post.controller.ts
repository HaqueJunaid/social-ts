import {Request, Response} from "express";
import ApiError from "../utils/ApiError.js";
import status from "http-status";
import ApiResponse from "../utils/ApiResponse.js";
import { validatePostCreation } from "../utils/JoiValidations.js";
import userModel from "../models/user.model.js";
import { postModel } from "../models/post.model.js";

// Contoller -> Get all posts
export const getAllPosts = async (req: Request, res: Response) => {
    try {
        let posts = await postModel.find().populate("owner", "email bio profileImage");

        res.status(status.OK).send(new ApiResponse(status.OK, {posts}, "All Post"));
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
                message: "Internal server error",
                error: []
            })
        }
    }
}

// Controller -> Create post
export const createPost  = async (req: Request, res: Response) => {
    try {
        let { error, value } = validatePostCreation(req.body);
        if (error) {
            throw new ApiError(status.BAD_REQUEST, error.details[0]?.message);
        }

        let userId = req.user?.id;

        let user = await userModel.findById(userId);
        if (!user) {
            throw new ApiError(status.UNAUTHORIZED, "Invalid or expired access token");
        }

        let post = new postModel({
            postCaption: value.postCaption,
            owner: userId,
            postImage: value.postImage && value.postImage 
        });

        await post.save();

        res.status(status.CREATED).send(new ApiResponse(status.CREATED, {post}, "Post created successfully!"));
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
                message: "Internal server error",
                error: []
            })
        }
    }
}

// Controller -> Get All Posts By User
export const getAllPostsByUser = async (req: Request, res: Response) => {
    try {
        let {userId} = req.params;
        if (!userId) {
            throw new ApiError(status.BAD_REQUEST, "User id is required");
        }

        let posts = await postModel.find({owner: userId}).select("-owner");
        if (!posts) {
            throw new ApiError(status.BAD_REQUEST, "Invalid user id");
        }

        res.status(status.OK).send(new ApiResponse(status.OK, {posts}, "Posts found successfully"));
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

// Controller -> Get self post
export const getAllPostsOfLoggedInUser = async (req: Request, res: Response) => {
    try {
        let userId = req.user?.id;

        let posts = await postModel.find({owner: userId});

        if (!posts) {
            throw new ApiError(status.UNAUTHORIZED, "Invalid user id!");
        } 

        res.status(status.OK).send(new ApiResponse(status.OK, {posts}, "Posts found successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: true,
                message: error.message,
                error: error.error
            });
        } else {
            return res.status(500).json({
                success: true,
                message: "Internal server error",
                error: []
            });
        }
    }
}