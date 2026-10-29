import mongoose from "mongoose";
import { Document} from "mongoose";

export interface Ienv {
    port: string | nunber,
    db_name: string | undefined,
    mongo_uri: string | undefined,
    smtp_password: string | undefined,
    smtp_user: string | undefined,
    jwt_secret_base: string | undefined
}

export interface IUser {
    username?: string,
    email: string,
    profileImage?: string | undefined,
    password: string,
    emailVerificationToken: string | null,
    emailVerificationTokenExpires: Date | null,
    isVerified: boolean
}

export interface IVerificationTokenPayload {
    user_email: string,
    user_id: mongoose.Object.Type
}

export interface IUserDocument extends IUser, Document {}