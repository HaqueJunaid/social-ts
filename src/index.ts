import cookieParser from "cookie-parser";
import express, { Request, Response, Application } from "express";
import {status} from "http-status";
import userRouter from "./routes/user.router.js";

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
app.use("/api/user", userRouter);

export default app;