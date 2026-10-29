import { Router } from "express";
import { registerUser, verifyUser } from "../controllers/user.controller.js";

const userRouter = Router();

userRouter.route("/").post(registerUser);
userRouter.route("/verify-email").post(verifyUser);

export default userRouter;