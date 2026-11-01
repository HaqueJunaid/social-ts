import { Router } from "express";
import { getUser, loginUser, logoutUser, registerUser, verifyUser } from "../controllers/user.controller.js";
import { protect } from "../middlewares/auth.js";
import { upload } from "../middlewares/multer.js";
import ApiError from "../utils/ApiError.js";

const userRouter = Router();

userRouter.route("/").post(upload.single("profileImage"), registerUser).get(protect, getUser);
userRouter.route("/logout").get(protect, logoutUser);
userRouter.route("/verify-email").post(verifyUser);
userRouter.route("/login").post(loginUser);

export default userRouter;