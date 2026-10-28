import { Document} from "mongoose";

export interface Ienv {
    port: string | nunber,
    db_name: string | undefined,
    mongo_uri: string | undefined,
}

export interface IUser {
    username?: string,
    email: string,
    profileImage?: string | undefined,
    password: string,
}

export interface IUserDocument extends IUser, Document {}