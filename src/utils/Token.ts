import jwt from "jsonwebtoken";
import { IVerificationTokenPayload } from "../types/index.js";
import { config } from "../config/index.js";

export const generateEmailVerifiactionToken = async (payload: IVerificationTokenPayload): Promise<string> => {
    return jwt.sign(payload, config.jwt_secret_base as string, { expiresIn: "1h" });
}