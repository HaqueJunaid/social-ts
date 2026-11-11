import { Router } from "express";
import { commentOnPost, createPost, getAllPosts, likePost, deleteComment, getAllCommentOfPost, editComment, deletePost, getPostWithComentAndOwner, updatePost } from "../controllers/post.controller.js";
import { protect } from "../middlewares/auth.js";
import { upload } from "../middlewares/multer.js";

const postRouter = Router();

postRouter.route("/").get(getAllPosts).post(protect, upload.single("postImage"), createPost);
postRouter.route("/:postId").delete(protect, deletePost).get(getPostWithComentAndOwner).patch(protect, upload.single("newPostImage"), updatePost);
postRouter.route("/like/:postId").post(protect, likePost);
postRouter.route("/comment/:postId").post(protect, commentOnPost).get(getAllCommentOfPost);
postRouter.route("/comment/:commentId").delete(protect, deleteComment).patch(protect, editComment);

export default postRouter;