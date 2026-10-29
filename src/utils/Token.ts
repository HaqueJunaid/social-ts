import jwt, { JwtPayload, Secret } from "jsonwebtoken";
import { IVerificationTokenPayload, IVerificationTokenPayloadDecoded } from "../types/index.js";
import { config } from "../config/index.js";

export const signAccessToken = async (payload: JwtPayload): Promise<string> => {
    return jwt.sign(payload, config.jwt_secret_base as Secret, { expiresIn: "15m" });
}

export const signRefreshToken = async (payload: JwtPayload): Promise<string> => {
    return jwt.sign(payload, config.jwt_secret_base as Secret, { expiresIn: "7d" });
}

export const signJwtTokens = async (payload: JwtPayload): Promise<{ accessToken: string, refreshToken: string }> => {
    let accessToken = await signAccessToken(payload);
    let refreshToken = await signRefreshToken(payload);

    return { accessToken, refreshToken };    
}

export const generateEmailVerifiactionToken = async (payload: IVerificationTokenPayload): Promise<string> => {
    return jwt.sign(payload, config.jwt_secret_base as Secret, { expiresIn: "1h" });
}

export const verifyEmailVerificationToken = async (token: string): Promise<IVerificationTokenPayloadDecoded> => {
    return await jwt.verify(token as string, config.jwt_secret_base as Secret) as IVerificationTokenPayloadDecoded;
}