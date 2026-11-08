import { JwtPayload } from "jsonwebtoken";
import { Document } from "mongoose";

export interface Ienv {
    port: string | nunber,
    db_name: string | undefined,
    mongo_uri: string | undefined,
    smtp_password: string | undefined,
    smtp_user: string | undefined,
    jwt_secret_base: string | undefined,
    jwt_access_secret: string
    jwt_refresh_secret: string,
    cloudinary_cloude_name: string | undefined,
    cloudinary_api_key: string | undefined,
    cloudinary_api_secret: string | undefined
}

export interface IUser {
    username?: string,
    email: string,
    profileImage?: string | undefined,
    password: string,
    bio?: string | undefined,
    emailVerificationToken: string | null,
    emailVerificationTokenExpires: Date | null,
    isVerified: boolean,
    refreshToken: string | null,
    refreshTokenExpires: Date | null,
    tokenVersion: number,
    passwordResetToken: string | null,
    passwordResetTokenExpires: Date | null,
}

export interface IPost {
    postImage?: string | null,
    postCaption: string,
    postUserTags?: string[] | mongoose.Types.ObjectId[] | null,
    owner: mongoose.Types.ObjectId | string,
    likes: number,
}

export interface IPostDocument extends IPost, Document {};

export interface ILike {
    owner: mongoose.Types.ObjectId | null,
    post: mongoose.Types.ObjectId | null
}

export interface ILikeDocument extends ILike, Document {};

export interface IComment {
    comment: string,
    owner: mongoose.Types.ObjectId | null,
    post: mongoose.Types.ObjectId | null
}

export interface ICommentDocument extends IComment, Document {};

export interface IFollow {
    follower: mongoose.Types.ObjectId,
    following: mongoose.Types.ObjectId
}

export interface IFollowDocument extends IFollow, Document {};

export interface IUserMethods {
    comparePassword: (password: string) => Promise<boolean>
}

export interface IVerificationTokenPayload {
    user_email: string,
    user_id: mongoose.Types.ObjectId | string
}

export interface IVerificationTokenPayloadDecoded extends IVerificationTokenPayload, JwtPayload { }

export interface IUserDocument extends IUser, IUserMethods, Document { }

declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}