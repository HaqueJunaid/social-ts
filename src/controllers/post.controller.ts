import { Request, Response } from "express";
import ApiError from "../utils/ApiError.js";
import status from "http-status";
import ApiResponse from "../utils/ApiResponse.js";
import { validatePostCreation } from "../utils/JoiValidations.js";
import userModel from "../models/user.model.js";
import { postModel } from "../models/post.model.js";
import { likeModel } from "../models/like.model.js";
import commentModel from "../models/comment.model.js";
import cloudinary from "../config/cloudinary.js";
import mongoose from "mongoose";

// Contoller -> Get all posts
export const getAllPosts = async (req: Request, res: Response) => {
    try {
        const posts = await postModel.aggregate([
            // 1. Get post owner details
            {
                $lookup: {
                    from: "users",
                    localField: "owner",
                    foreignField: "_id",
                    as: "owner"
                }
            },

            // 2. Convert owner array into object
            {
                $unwind: "$owner"
            },

            // 3. Get all comments belonging to this post
            {
                $lookup: {
                    from: "comments",
                    localField: "_id",
                    foreignField: "post",
                    as: "comments"
                }
            },

            // 4. Separate posts and total post count
            {
                $facet: {
                    posts: [
                        {
                            $project: {
                                postImage: 1,
                                postCaption: 1,
                                createdAt: 1,
                                updatedAt: 1,
                                likes: 1,

                                owner: {
                                    username: "$owner.username",
                                    bio: "$owner.bio",
                                    profileImage: "$owner.profileImage"
                                },

                                totalComments: {
                                    $size: "$comments"
                                }
                            }
                        }
                    ],

                    totalPosts: [
                        {
                            $count: "count"
                        }
                    ]
                }
            },

            // 5. Format totalPosts
            {
                $project: {
                    posts: 1,
                    totalPosts: {
                        $ifNull: [
                            { $arrayElemAt: ["$totalPosts.count", 0] },
                            0
                        ]
                    }
                }
            }
        ]);

        res.status(status.OK).json(new ApiResponse(status.OK, posts, "All Post"));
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

        res.status(status.CREATED).json(new ApiResponse(status.CREATED, post, "Post created successfully!"));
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

// Contoller -> Delete post
export const deletePost = async (req: Request, res: Response) => {
    try {
        const { postId } = req.params;
        const ownerId = req.user?.id;
        if (!postId) {
            throw new ApiError(status.BAD_REQUEST, "Post id is required");
        }

        let result = await postModel.findOneAndDelete({ owner: ownerId, _id: postId });

        if (!result) {
            throw new ApiError(status.BAD_REQUEST, "No post found with this id");
        }

        if (result?.postImage) {
            let postImageUrl = result.postImage;
            let postImageNameArray = postImageUrl?.split("/")
            let postImageName = postImageNameArray[postImageNameArray?.length - 1];
            await cloudinary.uploader.destroy(`uploads/${postImageName.split(".")[0]}`);
        }

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "Post deleted successfully"));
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
                message: "Internal server error",
                error: []
            });
        }
    }
}

// Contoller -> Update Post
export const updatePost = async (req: Request, res: Response) => {
    try {
        let { postId } = req.params;
        let userId = req.user?.id;
        let { caption } = req.body;

        if (!postId) {
            throw new ApiError(status.BAD_REQUEST, "Post id is required");
        }
        if (!caption || caption === "") {
            throw new ApiError(status.BAD_REQUEST, "Caption is required");
        }

        let post = await postModel.findOne({ _id: postId, owner: userId });
        if (!post) {
            throw new ApiError(status.NOT_FOUND, "Post not found");
        }

        if (req.file) {
            if (post.postImage) {
                let postImageUrl = post.postImage;
                let postImageNameArray = postImageUrl?.split("/")
                let postImageName = postImageNameArray[postImageNameArray?.length - 1];
                
                await cloudinary.uploader.destroy(`uploads/${postImageName.split(".")[0]}`);
                post.postImage = req.file?.path;
            } else {
                post.postImage = req.file?.path;
            }   
        }

        post.postCaption = caption;
        await post.save();

        res.status(status.OK).json(new ApiResponse(status.OK, postId, "Post updated successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                errors: error.error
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

        res.status(status.OK).json(new ApiResponse(status.OK, posts, "Posts found successfully"));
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

// Controller -> Get Specific Post With Coments and Owner
export const getPostWithComentAndOwner = async (req: Request<{ postId: string }>, res: Response) => {
    try {
        let { postId } = req.params;
        if (!postId) {
            throw new ApiError(status.BAD_REQUEST, "Post id is required");
        }

        const post = await postModel.aggregate([
            {
                $match: {
                    _id: new mongoose.Types.ObjectId(postId)
                }
            },
            // Get post owner
            {
                $lookup: {
                    from: "users",
                    localField: "owner",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $project: {
                                username: 1,
                                profileImage: 1,
                                bio: 1
                            }
                        }
                    ],
                    as: "owner"
                }
            },
            {
                $unwind: "$owner"
            },
            // Get comments
            {
                $lookup: {
                    from: "comments",
                    localField: "_id",
                    foreignField: "post",
                    pipeline: [
                        {
                            $project: {
                                comment: 1,
                                owner: 1,
                                createdAt: 1
                            }
                        }
                    ],
                    as: "comments"
                }
            },
            // Calculate total comments
            {
                $addFields: {
                    totalComments: {
                        $size: "$comments"
                    }
                }
            },
            // Final response projection
            {
                $project: {
                    postImage: 1,
                    postCaption: 1,
                    owner: 1,
                    likes: 1,
                    comments: 1,
                    totalComments: 1,
                    createdAt: 1
                }
            }
        ]);

        res.status(status.OK).json(new ApiResponse(status.OK, post, "Success"));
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

            return res.status(status.OK).json(new ApiResponse(status.OK, { isAlreadyLiked, liked }, "Post deliked successfully"));
        }

        let like = await likeModel.create({
            post: post._id,
            owner: req.user?.id
        })

        post.likes += 1;
        await post.save();

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "Liked successfully"));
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
        const { postId } = req.params
        const { comment } = req.body;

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

        await newComment.save();

        if (!newComment) {
            throw new ApiError(status.INTERNAL_SERVER_ERROR, "Something went wrong while commenting! Please try again");
        }

        return res.status(status.OK).json(new ApiResponse(status.OK, {}, "Commented on post successfully"))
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

// Contoller -> Edit/Update comment
export const editComment = async (req: Request, res: Response) => {
    try {
        const { commentId } = req.params;
        const { content } = req.body;
        const userId = req.user?.id;

        if (!commentId) {
            throw new ApiError(status.BAD_REQUEST, "Comment id is required");
        }

        console.log(content)
        if (!content || content === "") {
            throw new ApiError(status.BAD_REQUEST, "Comment is required and can't be empty");
        }

        const isCommentExistsWithId = await commentModel.findById(commentId);
        if (!isCommentExistsWithId) {
            throw new ApiError(status.NOT_FOUND, "Comment with this id dosen't exits");
        }

        const isCreatedBy = isCommentExistsWithId.owner == userId;
        if (!isCreatedBy) {
            throw new ApiError(status.UNAUTHORIZED, "Comment dosen't belongs to you");
        }

        const result = await commentModel.findOne({ _id: commentId, owner: userId });
        if (!result) {
            console.log(result);
            throw new ApiError(status.INTERNAL_SERVER_ERROR, "Something went wrong while deleting the comment");
        }

        result.comment = content;
        await result.save();

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "Comment updated successfully."))
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                message: error.message,
                success: false,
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

// Controller -> Delete Comment
export const deleteComment = async (req: Request, res: Response) => {
    try {
        const { commentId } = req.params;
        const userId = req.user?.id;

        if (!commentId) {
            throw new ApiError(status.BAD_REQUEST, "Comment id is required");
        }

        const isCommentExistsWithId = await commentModel.findById(commentId);
        if (!isCommentExistsWithId) {
            throw new ApiError(status.NOT_FOUND, "Comment with this id dosen't exits");
        }

        console.log({ isCommentExistsWithId, userId, commentId });

        const isCreatedBy = isCommentExistsWithId.owner == userId;
        if (!isCreatedBy) {
            throw new ApiError(status.UNAUTHORIZED, "Comment dosen't belongs to you");
        }

        const result = await commentModel.findOneAndDelete({ _id: commentId, owner: userId });
        if (!result) {
            console.log(result);
            throw new ApiError(status.INTERNAL_SERVER_ERROR, "Something went wrong whiledeleting the comment");
        }

        res.status(status.OK).json(new ApiResponse(status.OK, result, "Comment deleted successfully."))
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                message: error.message,
                success: false,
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

// Contoller -> Get all comments of the post
export const getAllCommentOfPost = async (req: Request, res: Response) => {
    try {
        const { postId } = req.params;
        if (!postId) {
            throw new ApiError(status.BAD_REQUEST, "Post id is required");
        }

        const comments = await commentModel.find({ post: postId }).select("-post").populate("owner", "username profileImage")
        if (!comments) {
            throw new ApiError(status.NOT_FOUND, "Unable to fetch comments");
        }

        res.status(status.OK).json(new ApiResponse(status.OK, comments, "Comments fetched successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                message: error.message,
                success: false,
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