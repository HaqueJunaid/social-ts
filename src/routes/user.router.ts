import {Router} from "express";
import { protect } from "../middlewares/auth.js";
import { getUser } from "../controllers/user.controller.js";

const userRouter = Router();

userRouter.route("/").get(protect, getUser);

export default userRouter;