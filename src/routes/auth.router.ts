import { Router } from "express";
import { changePassword, forgotPassword, loginUser, logoutUser, refreshToken, registerUser, resetPassword, verifyUser } from "../controllers/auth.controller.js";
import { protect } from "../middlewares/auth.js";
import { upload } from "../middlewares/multer.js";

const authRouter = Router();

authRouter.route("/").post(upload.single("profileImage"), registerUser);
authRouter.route("/logout").get(protect, logoutUser);
authRouter.route("/verify-email").post(verifyUser);
authRouter.route("/login").post(loginUser);
authRouter.route("/refreshToken").post(refreshToken);
authRouter.route("/change-password").post(protect, changePassword);

authRouter.route("/forgot-password").post(forgotPassword);
authRouter.route("/reset-password").post(resetPassword);

export default authRouter;