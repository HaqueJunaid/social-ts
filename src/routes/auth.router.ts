import { Router } from "express";
import { changePassword, loginUser, logoutUser, refreshToken, registerUser, verifyUser } from "../controllers/auth.controller.js";
import { protect } from "../middlewares/auth.js";
import { upload } from "../middlewares/multer.js";

const authRouter = Router();

authRouter.route("/").post(upload.single("profileImage"), registerUser);
authRouter.route("/logout").get(protect, logoutUser);
authRouter.route("/verify-email").post(verifyUser);
authRouter.route("/login").post(loginUser);
authRouter.route("/refreshToken").post(refreshToken);
authRouter.route("/change-password").post(protect, changePassword);

export default authRouter;