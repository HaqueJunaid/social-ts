import cookieParser from "cookie-parser";
import express, { Request, Response, Application } from "express";
import {status} from "http-status";
import authRouter from "./routes/auth.router.js";
import userRouter from "./routes/user.router.js";
import { errorHandler } from "./middlewares/error.js";
import postRouter from "./routes/post.router.js";

// Express instance
const app: Application = express();

// Util middlewares
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());


// Route -> Health
app.get("/api/health", (req:Request, res:Response) => {
    res.status(status.OK).json({message: "Server is up and running"});
})

// Routes -> All
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/post", postRouter);

app.use(errorHandler);

app.use((req: Request, res: Response) => {
    res.status(status.NOT_FOUND).json({message: "Route not found"});
});

export default app;