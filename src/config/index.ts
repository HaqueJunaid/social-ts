import dotenv from "dotenv";
import { Ienv } from "../types/index.js";

dotenv.config();

export const config:Ienv = {
    port: process.env.PORT,
    db_name: process.env.DB_NAME,
    mongo_uri: process.env.MONGO_URI,
    smtp_password: process.env.SMTP_PASS,
    smtp_user: process.env.SMTP_USER,
    jwt_secret_base: process.env.JWT_SECRET_BASE,
    jwt_access_secret: process.env.JWT_ACCESS_SECRET || "something access secret",
    jwt_refresh_secret: process.env.JWT_REFRESH_SECRET || "something refresh secret",
}