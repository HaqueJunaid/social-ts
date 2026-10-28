import dotenv from "dotenv";
import { Ienv } from "../types/index.js";

dotenv.config();

export const config:Ienv = {
    port: process.env.PORT,
    db_name: process.env.DB_NAME,
    mongo_uri: process.env.MONGO_URI
}