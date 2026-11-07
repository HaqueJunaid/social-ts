import { Request, Response } from "express";
import ApiError from "../utils/ApiError.js";
import status from "http-status";
import ApiResponse from "../utils/ApiResponse.js";
import { validatePostCreation } from "../utils/JoiValidations.js";
import userModel from "../models/user.model.js";
import { postModel } from "../models/post.model.js";
import { likeModel } from "../models/like.model.js";
import commentModel from "../models/comment.model.js";

// Contoller -> Get all posts
export const getAllPosts = async (req: Request, res: Response) => {
    try {
        // let posts = await postModel.find().populate("owner", "email bio profileImage");

        const posts = await postModel.aggregate([
            {
                $lookup: {
                    from: "users",
                    localField: "owner",
                    foreignField: "_id",
                    as: "owner"
                }
            },
            {
                $unwind: "$owner"
            },
            {
                $setWindowFields: {
                    output: {
                        totalPosts: {
                            $count: {}
                        }
                    }
                }
            },
            {
                $project: {
                    postImage: 1,
                    postCaption: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    likes: 1,
                    totalPosts: 1,

                    owner: {
                        username: "$owner.username",
                        bio: "$owner.bio",
                        profileImage: "$owner.profileImage"
                    }
                }
            }
        ]);

        res.status(status.OK).send(new ApiResponse(status.OK, { posts }, "All Post"));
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
export const createPost = async (req: Request, res: Response) => {
    try {
        let { error, value } = validatePostCreation(req.body);
        if (error) {
            throw new ApiError(status.BAD_REQUEST, error.details[0]?.message);
        }

        let postImage = req.file?.path;

        let userId = req.user?.id;

        let user = await userModel.findById(userId);
        if (!user) {
            throw new ApiError(status.UNAUTHORIZED, "Invalid or expired access token");
        }

        let post = new postModel({
            postCaption: value.postCaption,
            owner: userId,
            postImage: postImage && postImage
        });

        await post.save();

        res.status(status.CREATED).send(new ApiResponse(status.CREATED, { post }, "Post created successfully!"));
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

        res.status(status.OK).send(new ApiResponse(status.OK, { posts }, "Posts found successfully"));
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

// Controller -> Get Self Post
export const getAllPostsOfLoggedInUser = async (req: Request, res: Response) => {
    try {
        let userId = req.user?.id;

        let posts = await postModel.find({ owner: userId });

        if (!posts) {
            throw new ApiError(status.UNAUTHORIZED, "Invalid user id!");
        }

        res.status(status.OK).send(new ApiResponse(status.OK, { posts }, "Posts found successfully"));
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

// Controller -> Like Post
export const likePost = async (req: Request, res: Response) => {
    try {

        let { postId } = req.params;
        if (!postId) {
            throw new ApiError(status.BAD_REQUEST, "Post id is required");
        }

        let post = await postModel.findById(postId);

        if (!post) {
            throw new ApiError(status.NOT_FOUND, "Post not found");
        }

        let isAlreadyLiked = await likeModel.findOne({ post: post._id, owner: req.user?.id });

        if (isAlreadyLiked) {
            post.likes -= 1;
            await post.save();

            let liked = await likeModel.findOne({ post: isAlreadyLiked.post, owner: isAlreadyLiked.owner });

            await likeModel.findOneAndDelete({ post: isAlreadyLiked.post, owner: isAlreadyLiked.owner });

            return res.status(status.OK).send(new ApiResponse(status.OK, { isAlreadyLiked, liked }, "Post deliked successfully"));
        }

        let like = await likeModel.create({
            post: post._id,
            owner: req.user?.id
        })

        post.likes += 1;
        await post.save();

        res.status(status.OK).send(new ApiResponse(status.OK, { post, like }, "Liked successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(status.OK).json({
                success: false,
                message: error.statusCode,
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

// Controller -> Comment on Post
export const commentOnPost = async (req: Request, res: Response) => {
    try {
        const {postId} = req.params
        const {comment} = req.body;

        if (!postId) {
            throw new ApiError(status.BAD_REQUEST, "Post id is required");
        }

        if (!comment) {
            throw new ApiError(status.BAD_REQUEST, "Comment can not be empty");
        }

        let post = await postModel.findById(postId);
        if (!post) {
            throw new ApiError(status.NOT_FOUND, "Post with this id not found");
        }

        let newComment = new commentModel({
            comment,
            owner: req.user?.id,
            post: post._id
        })

        console.log(newComment)

        await newComment.save();

        if (!newComment) {
            throw new ApiError(status.INTERNAL_SERVER_ERROR, "Something went wrong while commenting! Please try again");
        }

        return res.status(status.OK).send(new ApiResponse(status.OK, {newComment}, "Commented on post successfully"))
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: true,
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