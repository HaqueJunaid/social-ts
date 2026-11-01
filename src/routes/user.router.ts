import {Router} from "express";
import { protect } from "../middlewares/auth.js";
import { getUser, updateBio } from "../controllers/user.controller.js";

const userRouter = Router();

userRouter.route("/").get(protect, getUser);
userRouter.route("/updateBio").put(protect, updateBio);

export default userRouter;