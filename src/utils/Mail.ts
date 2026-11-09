import { config } from "../config/index.js";
import { transporter } from "../config/nodemailer.js";

// Send Verificaiton Email
export const sendVerificationEmail = async (email: string, payload: string) => {
    const verficationLink = `http://localhost:${config.port}/api/auth/verify-email?token=${payload}`;
    const mailOptions = {
        from: config.smtp_user,
        to: email,
        subject: "Email Verification",
        html: `<p>Click the link below to verify your email address:</p>
               <a href="${verficationLink}">${verficationLink}</a>`
    }

    await transporter.jsonMail(mailOptions, (error, info) => {
        if (error) {
            console.error("Error sending email:", error);
        } else {
            console.log("Email sent:", info.response);
        }
    });
}

export const sendPasswordResetEmail = async (email: string, payload: string) => {
    const resetLink = `http://localhost:${config.port}/api/auth/reset-password?token=${payload}`;
    const mailOptions = {
        from: config.smtp_user,
        to: email,
        subject: "Password Reset",
        html: `<p>Click the link below to reset your password:</p>
               <a href="${resetLink}">${resetLink}</a>`
    }

    await transporter.jsonMail(mailOptions, (error, info) => {
        if (error) {
            console.error("Error sending email:", error);
        } else {
            console.log("Email sent:", info.response);
        }
    });
};
