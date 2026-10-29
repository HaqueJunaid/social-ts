import jwt, { Secret } from "jsonwebtoken";
import { IVerificationTokenPayload, IVerificationTokenPayloadDecoded } from "../types/index.js";
import { config } from "../config/index.js";

export const generateEmailVerifiactionToken = async (payload: IVerificationTokenPayload): Promise<string> => {
    return jwt.sign(payload, config.jwt_secret_base as Secret, { expiresIn: "1h" });
}

export const verifyEmailVerificationToken = async (token: string): Promise<IVerificationTokenPayloadDecoded> => {
    return await jwt.verify(token as string, config.jwt_secret_base as Secret) as IVerificationTokenPayloadDecoded;
}