import { Response, Request, NextFunction } from "express";
import status from "http-status";
import { verifyAccessToken } from "../utils/Token.js";

export const protect = async (req: Request, res: Response, next: NextFunction) => {
    let token: string | undefined;

    if (req.cookies?.accessToken) {
        token = req.cookies.accessToken;
    } else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        return res.status(status.UNAUTHORIZED).json({
            success: false,
            message: "Access token is missing",
            errors: []
        });
    }

    try {
        const decoded = verifyAccessToken(token);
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