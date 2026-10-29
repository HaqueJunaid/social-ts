import { Request, Response } from "express";
import status from "http-status";
import { validateUserRegister } from "../utils/JoiValidations.js";
import ApiError from "../utils/ApiError.js";
import userModel from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { generateEmailVerifiactionToken } from "../utils/Token.js";
import { sendVerificationEmail } from "../utils/Mail.js";

// Controller -> User Registration
export const registerUser = async (req: Request, res: Response) => {
    try {
        const { error, value } = validateUserRegister(req.body);

        if (error) {
            console.log(error.details[0].message);
            throw new ApiError(status.BAD_REQUEST, error.details[0]?.message);
        }

        let isExistingUser = await userModel.findOne({
            $or: [
                { username: value.username },
                { email: value.email },
            ]
        })

        if (isExistingUser) {
            throw new ApiError(status.CONFLICT, "User with these credentials already exists");
        }

        let newUser = new userModel({
            username: value?.username || value?.email.split("@")[0],
            email: value?.email,
            password: value?.password
        })

        let token = await generateEmailVerifiactionToken({user_email: newUser.email, user_id: newUser._id});

        if (!token) {
            throw new ApiError(status.INTERNAL_SERVER_ERROR, "Verification token generation failed");
        }

        await sendVerificationEmail(newUser.email, token);

        newUser.emailVerificationToken = token;
        newUser.emailVerificationTokenExpires = new Date(Date.now() + 3600000); // 1 hour from now

        await newUser.save();

        res.status(status.OK).send(new ApiResponse(status.CREATED, { success: true, user: newUser },"User registered successfully and verification email sent"));

    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                errors: error.error,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            errors: [],
        });
    }
}