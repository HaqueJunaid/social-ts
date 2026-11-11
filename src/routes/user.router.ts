import {Router} from "express";
import { protect } from "../middlewares/auth.js";
import { followUser, getAllPostsOfUser, getUser, unfollowUser, updateBio, updateProfileImage } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.js";
import { getAllPostsOfLoggedInUser } from "../controllers/post.controller.js";

const userRouter = Router();

userRouter.route("/").get(protect, getUser);
userRouter.route("/posts").get(protect, getAllPostsOfLoggedInUser);
userRouter.route("/updateBio").patch(protect, updateBio);
userRouter.route("/updateProfileImage").patch(protect, upload.single("newProfileImage"), updateProfileImage);
userRouter.route("/:userId").get(getAllPostsOfUser);
userRouter.route("/follow/:followingId").post(protect, followUser).delete(protect, unfollowUser);

export default userRouter;