import { Response, Request, NextFunction } from "express";
import status from "http-status";
import { verifyAccessToken } from "../utils/Token.js";
import userModel from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";

export const protect = async (req: Request, res: Response, next: NextFunction) => {
    let token: string | undefined;

    if (req.cookies?.accessToken) {
        token = req.cookies.accessToken;
    } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        throw new ApiError(status.UNAUTHORIZED, "Access token is missing");
    }

    try {
        const decoded = verifyAccessToken(token);

        let user = await userModel.findById(decoded.id);

        if (!user) {
            throw new ApiError(status.UNAUTHORIZED, "User not found");
        }

        if (user.tokenVersion !== decoded.tokenVersion) {
            throw new ApiError(status.UNAUTHORIZED, "Token has been invalidated");
        };

        req.user = decoded;
        next();
    } catch (error) {
        return res.status(status.UNAUTHORIZED).json({
            success: false,
            message: "Invalid or expired access token",
            errors: []
        });
    }
}