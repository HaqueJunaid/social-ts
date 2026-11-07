import { Router } from "express";
import { commentOnPost, createPost, getAllPosts, getAllPostsOfUser, likePost } from "../controllers/post.controller.js";
import { protect } from "../middlewares/auth.js";
import { upload } from "../middlewares/multer.js";

const postRouter = Router();

postRouter.route("/").get(getAllPosts).post(protect, upload.single("postImage"), createPost);
postRouter.route("/:userId").get(getAllPostsOfUser);
postRouter.route("/like/:postId").post(protect, likePost);
postRouter.route("/comment/:postId").post(protect, commentOnPost);

export default postRouter;