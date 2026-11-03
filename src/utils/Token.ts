import jwt, { JwtPayload, Secret, SignOptions } from "jsonwebtoken";
import { IVerificationTokenPayload, IVerificationTokenPayloadDecoded } from "../types/index.js";
import { config } from "../config/index.js";

export const generateEmailVerifiactionToken = (payload: IVerificationTokenPayload): string => {
    return jwt.sign(payload, config.jwt_secret_base as Secret, { expiresIn: "1h" });
}

export const signAccessToken = (payload: JwtPayload): string => {
    return jwt.sign(payload, config.jwt_access_secret as Secret, { expiresIn: "15m" }) as string;
}

export const signRefreshToken = (payload: JwtPayload): string => {
    return jwt.sign(payload, config.jwt_refresh_secret as Secret, { expiresIn: "7d" });
}

export const signJwtTokens = (payload: JwtPayload): { accessToken: string, refreshToken: string } => {
    let accessToken = signAccessToken(payload);
    let refreshToken = signRefreshToken(payload);

    return { accessToken, refreshToken };    
}

export const passwordResetToken = (payload: JwtPayload): string => {
    return jwt.sign(payload, config.jwt_secret_base as Secret, { expiresIn: "1h" });
}

// --------------------- verfiers ------------------------

export const verifyAccessToken = (token: string): JwtPayload => {
    return jwt.verify(token as string, config.jwt_access_secret as Secret) as JwtPayload;
}

export const verifyRefreshToken = (token: string): JwtPayload => {
    return jwt.verify(token as string, config.jwt_refresh_secret as Secret) as JwtPayload;
}

export const verifyEmailVerificationToken = (token: string): IVerificationTokenPayloadDecoded => {
    return jwt.verify(token as string, config.jwt_secret_base as Secret) as IVerificationTokenPayloadDecoded;
}

export const verifyPasswordResetToken = (token: string): IVerificationTokenPayloadDecoded => {
    return jwt.verify(token as string, config.jwt_secret_base as Secret) as IVerificationTokenPayloadDecoded;
}