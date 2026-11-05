import { Router } from "express";
import { createPost, getAllPosts, getAllPostsByUser, likePost } from "../controllers/post.controller.js";
import { protect } from "../middlewares/auth.js";

const postRouter = Router();

postRouter.route("/").get(getAllPosts).post(protect, createPost);
postRouter.route("/:userId").get(getAllPostsByUser);
postRouter.route("/like/:postId").post(protect, likePost);

export default postRouter;