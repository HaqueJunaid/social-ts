import { Request, Response } from "express";
import status from "http-status";
import { validateChangePassword, validateUserLogin, validateUserRegister, validateResetPassword } from "../utils/JoiValidations.js";
import ApiError from "../utils/ApiError.js";
import userModel from "../models/user.model.js";
import ApiResponse from "../utils/ApiResponse.js";
import { generateEmailVerifiactionToken, passwordResetToken, signAccessToken, signJwtTokens, verifyEmailVerificationToken, verifyPasswordResetToken, verifyRefreshToken } from "../utils/Token.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../utils/Mail.js";
import { IUserDocument } from "../types/index.js";
import { setAccessCookie, setRefreshCookie } from "../utils/setCookie.js";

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

            let { accessToken, refreshToken } = signJwtTokens({ id: isExistingUser._id, tokenVersion: isExistingUser.tokenVersion });

            if (!accessToken || !refreshToken) {
                throw new ApiError(status.INTERNAL_SERVER_ERROR, "Token generation failed");
            }

            isExistingUser.refreshToken = refreshToken;
            isExistingUser.refreshTokenExpires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
            isExistingUser.profileImage = req.file?.path || isExistingUser.profileImage;

            await isExistingUser.save();

            setAccessCookie(res, accessToken);
            setRefreshCookie(res, refreshToken);

            return res.status(status.OK).json(new ApiResponse(status.OK, { accessToken }, "User with these credentials already exists, Logged in successfully!"))
        }

        // If user exists but is not verified, send verification email again and update the token and expiry in the database.
        if (isExistingUser && !isExistingUser.isVerified) {
            let token = await generateEmailVerifiactionToken({ user_email: isExistingUser.email, user_id: isExistingUser._id });

            await sendVerificationEmail(isExistingUser.email, token);

            isExistingUser.emailVerificationToken = token;
            isExistingUser.emailVerificationTokenExpires = new Date(Date.now() + 3600000); // 1 hour from now

            await isExistingUser.save();

            return res.status(status.OK).json(new ApiResponse(status.OK, { success: true }, "User already exists but not verified. Verification email sent again"));
        }

        let newUser = new userModel({
            username: value?.username || value?.email.split("@")[0],
            email: value?.email,
            password: value?.password,
            profileImage: req.file?.path || undefined,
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

        res.status(status.OK).json(new ApiResponse(status.CREATED, { success: true, user }, "User registered successfully and verification email sent"));

    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error?.message,
                error: error.error,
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

        let { user_id, user_email } = await verifyEmailVerificationToken(token as string);

        if (!user_email || !user_id) {
            throw new ApiError(status.BAD_REQUEST, "Invalid or expired token");
        }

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
            let { accessToken, refreshToken } = await signJwtTokens({ id: user._id, tokenVersion: user.tokenVersion });

            if (!accessToken || !refreshToken) {
                throw new ApiError(status.INTERNAL_SERVER_ERROR, "Token generation failed");
            }

            user.refreshToken = refreshToken;
            user.refreshTokenExpires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

            await user.save();

            setRefreshCookie(res, refreshToken);
            setAccessCookie(res, accessToken);

            return res.status(status.OK).json(new ApiResponse(status.OK, { accessToken }, "User already verified, Logged in successfully!"))
        }

        user.isVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationTokenExpires = null;

        await user.save();

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "User verified successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error?.message,
                error: error.error,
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

        const { error, value } = validateUserLogin(req.body);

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

        if (!isPassowrdMatched) {
            throw new ApiError(status.NOT_FOUND, "User not found with these credentials");
        }

        if (!user.isVerified) {
            let token = generateEmailVerifiactionToken({ user_id: user._id, user_email: user.email });

            await sendVerificationEmail(user.email, token);

            user.emailVerificationToken = token;
            user.emailVerificationTokenExpires = new Date(Date.now() + 3600000);

            await user.save();

            return res.status(status.UNAUTHORIZED).json(new ApiResponse(status.UNAUTHORIZED, { success: false }, "User is not verified. Verification email sent again, please verify your email to login"));
        }

        let { accessToken, refreshToken } = signJwtTokens({ id: user._id, tokenVersion: user.tokenVersion });

        if (!accessToken || !refreshToken) {
            throw new ApiError(status.INTERNAL_SERVER_ERROR, "Token generation failed");
        }

        user.refreshToken = refreshToken;
        user.refreshTokenExpires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

        await user.save();

        setAccessCookie(res, accessToken);
        setRefreshCookie(res, refreshToken);

        res.status(status.OK).json(new ApiResponse(status.OK, { accessToken }, "User Logged in successfully!"))

    } catch (error) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error?.message,
                error: error.error
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            errors: []
        });
    }
}

// Controller -> User Logout
export const logoutUser = async (req: Request, res: Response) => {
    try {
        if (!req.user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated");
        }

        await userModel.findOneAndUpdate(
            { _id: req.user.id },
            {
                $inc: { tokenVersion: 1 },
                $set: { refreshToken: null, refreshTokenExpires: null }
            }
        );

        res.clearCookie("accessToken");
        res.clearCookie("refreshToken");

        return res.status(status.OK).json(
            new ApiResponse(status.OK, {}, "User logged out successfully!")
        );

    } catch (error) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.error
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            errors: []
        });
    }
};

// Controller -> User Refresh Token
export const refreshToken = async (req: Request, res: Response) => {
    try {
        let refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            throw new ApiError(status.UNAUTHORIZED, "Refresh token is required");
        }

        let decoded = verifyRefreshToken(refreshToken);

        let user = await userModel.findById(decoded.id);

        if (!user) {
            throw new ApiError(status.UNAUTHORIZED, "Invalid refresh token");
        }

        if (user.refreshToken !== refreshToken || user.refreshTokenExpires !== null && user.refreshTokenExpires < new Date()) {
            throw new ApiError(status.UNAUTHORIZED, "Refresh token expired or invalid");
        }

        user.tokenVersion += 1;

        await user.save();

        let accessToken = signAccessToken({ id: user._id, tokenVersion: user.tokenVersion });
        setAccessCookie(res, accessToken);

        res.status(status.CREATED).json(new ApiResponse(status.CREATED, { accessToken }, "Access token refreshed successfully"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                sucess: false,
                message: error.message,
                error: error.error
            })
        }
        else {
            return res.status(500).json({
                sucess: false,
                message: "Internal Server Error",
                error: []
            })
        }
    }
}

// Controller -> Change Password
export const changePassword = async (req: Request, res: Response) => { 
    try {

        let {error, value} = validateChangePassword(req.body);

        if (error) {
            throw new ApiError(status.BAD_REQUEST, error.details[0]?.message);
        }

        if (!req.user) {
            throw new ApiError(status.UNAUTHORIZED, "User is not authenticated");
        }

        let user = await userModel.findById(req.user?.id);

        if (!user) {
            throw new ApiError(status.NOT_FOUND, "User not found"); 
        }

        const isOldPasswordMatched = await user.comparePassword(value.oldPassword);

        if (!isOldPasswordMatched) {
            throw new ApiError(status.BAD_REQUEST, "Old password is incorrect");
        }

        user.password = value.newPassword;
        await user.save();

        res.status(status.OK).json(new ApiResponse(status.OK, {}, "Password changed successfully!"));

    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.error
            });
        } else {
            return res.status(500).json({
                success: false,
                message: "Internal Server Error",
                errors: []
            });
        }
    }
}

// Controller -> Forgot Password: Send's a password reset link to the user's email.
export const forgotPassword = async (req: Request, res: Response) => {
    try {
        const { email } = req.body;

        if (!email) {
            throw new ApiError(status.BAD_REQUEST, "Email is required");
        }

        let user = await userModel.findOne({email});

        if (!user) {
            throw new ApiError(status.NOT_FOUND, "User not found with this email");
        }

        let token = passwordResetToken({ user_id: user._id });

        await sendPasswordResetEmail(user.email, token);

        user.passwordResetToken = token;
        user.passwordResetTokenExpires = new Date(Date.now() + 1000 * 60 * 15);

        await user.save();

        return res.status(status.OK).json(new ApiResponse(status.OK, {token, user}, "A reset password link is sent to your email"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.error
            })
        } else {
            return res.status(500).json({
                success: false,
                message: "Internal server error",
                error: [],
            })
        }
    }
}

// Conroller -> Reset Password: Resets the user's password using the token sent to their email.
export const resetPassword = async (req: Request, res: Response) => {
    try {
        let { token } = req.query;

        let {error, value} = validateResetPassword(req.body);

        if (error) {
            throw new ApiError(status.BAD_REQUEST, error.details[0]?.message || "Something is off with the password");
        }

        if (!token) {
            throw new ApiError(status.BAD_REQUEST, "Token is required");
        }

        let { user_id } = await verifyPasswordResetToken(token as string);

        if (!user_id) {
            throw new ApiError(status.BAD_REQUEST, "Invalid or expired token");
        }

        let user = await userModel.findOne({
            _id: user_id,
            passwordResetToken: token as string,
            passwordResetTokenExpires: { $gte: new Date(Date.now()) }
        });

        if (!user) {
            throw new ApiError(status.NOT_FOUND, "Invalid or expired token");
        }

        user.password = value.newPassword;
        user.passwordResetToken = null;
        user.passwordResetTokenExpires = null;

        await user.save();
        
        res.status(status.OK).json(new ApiResponse(status.OK, {user}, "Password reset successfully!"));
    } catch (error: unknown) {
        if (error instanceof ApiError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
                error: error.error
            });
        } else {
            return res.status(500).json({
                success: false,
                message: "Internal server error",
                error: []
            });
        }
    }
}