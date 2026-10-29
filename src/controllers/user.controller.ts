import { Request, Response } from "express";
import status from "http-status";
import { validateUserLogin, validateUserRegister } from "../utils/JoiValidations.js";
import ApiError from "../utils/ApiError.js";
import userModel from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { generateEmailVerifiactionToken, verifyEmailVerificationToken } from "../utils/Token.js";
import { sendVerificationEmail } from "../utils/Mail.js";
import { IUserDocument } from "../types/index.js";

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

        // If user exists and is verified, throw conflict error. If user exists but is not verified, send verification email again.
        if (isExistingUser && isExistingUser.isVerified) {
            throw new ApiError(status.CONFLICT, "User with these credentials already exists");
        }

        // If user exists but is not verified, send verification email again and update the token and expiry in the database.
        if (isExistingUser && !isExistingUser.isVerified) {
            let token = await generateEmailVerifiactionToken({ user_email: isExistingUser.email, user_id: isExistingUser._id });

            await sendVerificationEmail(isExistingUser.email, token);

            isExistingUser.emailVerificationToken = token;
            isExistingUser.emailVerificationTokenExpires = new Date(Date.now() + 3600000); // 1 hour from now

            await isExistingUser.save();

            return res.status(status.OK).send(new ApiResponse(status.OK, { success: true }, "User already exists but not verified. Verification email sent again"));
        }

        let newUser = new userModel({
            username: value?.username || value?.email.split("@")[0],
            email: value?.email,
            password: value?.password
        })

        let token = await generateEmailVerifiactionToken({ user_email: newUser.email, user_id: newUser._id });

        if (!token) {
            throw new ApiError(status.INTERNAL_SERVER_ERROR, "Verification token generation failed");
        }

        await sendVerificationEmail(newUser.email, token);

        newUser.emailVerificationToken = token;
        newUser.emailVerificationTokenExpires = new Date(Date.now() + 3600000); // 1 hour from now

        await newUser.save();

        let user = await userModel.findById(newUser._id).select("-password -emailVerificationToken -emailVerificationTokenExpires");

        res.status(status.OK).send(new ApiResponse(status.CREATED, { success: true, user }, "User registered successfully and verification email sent"));

    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error?.message,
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

// Controller -> User Verification
export const verifyUser = async (req: Request, res: Response) => {
    try {
        let { token } = req.query

        let {user_id, user_email} = await verifyEmailVerificationToken(token as string);

        if (!user_email || !user_id) {
            throw new ApiError(status.BAD_REQUEST, "Invalid or expired token");
        }

        console.log({user_id, user_email});

        const user = await userModel.findOne({
            _id: user_id,
            email: user_email,
            emailVerificationToken: token as string,
            emailVerificationTokenExpires: { $gte: new Date(Date.now()) }
        });

        if (!user) {
            throw new ApiError(status.NOT_FOUND, "User not found");
        }

        if (user.isVerified) {
            throw new ApiError(status.BAD_REQUEST, "User already verified");
        }

        user.isVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationTokenExpires = null;

        await user.save();

        res.status(status.OK).send(new ApiResponse(status.OK, {}, "User verified successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error?.message,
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

// Controller -> User Login
export const loginUser = async (req: Request, res: Response) => {
    try {

        const {error, value} = validateUserLogin(req.body);

        if (error) {
            console.log(error.details[0].message);
            throw new ApiError(status.BAD_REQUEST, error.details[0]?.message);
        }

        const user = await userModel.findOne<IUserDocument>({
            email: value.email
        })


        if (!user) {
            throw new ApiError(status.NOT_FOUND, "User not found with these credentials");
        }

        const isPassowrdMatched = await user.comparePassword(value.password);

        if (!isPassowrdMatched)  {
            throw new ApiError(status.NOT_FOUND, "User not found with these credentials");
        }

        if (!user.isVerified) {
            let token = await generateEmailVerifiactionToken({user_id: user._id, user_email: user.email});

            await sendVerificationEmail(user.email, token);

            user.emailVerificationToken = token;
            user.emailVerificationTokenExpires = new Date(Date.now() + 3600000);

            await user.save();

            return res.status(status.UNAUTHORIZED).send(new ApiResponse(status.UNAUTHORIZED, {success: false}, "User is not verified. Verification email sent again, please verify your email to login"));
        }

        res.status(status.OK).send(new ApiResponse(status.OK, user, "User Logged in successfully!"))

    } catch (error) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error?.message,
                errors: error.error
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            errors: []
        });
    }
}