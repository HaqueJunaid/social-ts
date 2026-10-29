import nodemailer from "nodemailer";
import { config } from "./index.js";

export const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    auth: {
        user: config.smtp_user,
        pass: config.smtp_password
    }
})