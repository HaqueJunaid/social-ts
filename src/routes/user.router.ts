import {Router} from "express";
import { protect } from "../middlewares/auth.js";
import { getUser, updateBio, updateProfileImage } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.js";

const userRouter = Router();

userRouter.route("/").get(protect, getUser);
userRouter.route("/updateBio").put(protect, updateBio);
userRouter.route("/updateProfileImage").put(protect, upload.single("newProfileImage"), updateProfileImage);

export default userRouter;