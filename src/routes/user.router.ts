import { Router } from "express";
import { getUser, loginUser, logoutUser, registerUser, verifyUser } from "../controllers/user.controller.js";
import { protect } from "../middlewares/auth.js";

const userRouter = Router();

userRouter.route("/").post(registerUser).get(protect, getUser);
userRouter.route("/logout").get(protect, logoutUser);
userRouter.route("/verify-email").post(verifyUser);
userRouter.route("/login").post(loginUser);

export default userRouter;