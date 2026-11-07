import {Model, Schema, model} from "mongoose";
import { IUserDocument } from "../types/index.js";
import bcrypt from "bcrypt";

const userSchema = new Schema<IUserDocument, Model<IUserDocument>>({
    username: {
        type: String,
        default: "anonymous",
        trim: true,
        unique: true,
        minlength:6,
        lowercase: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        unique: true,
        required: [true, "Email address is required"],
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please fill a valid email address']
    },
    profileImage: {
        type: String,
        default: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQz3XbgqPWjpcGeuSXJJq-pOo7acTbDktc7FYvWsLVSUeu3FVFMOxUdOvcj&s=10",
    },
    password: {
        type: String,
        required: [true, "Password is required"],
        trim: true,
    },
    bio: {
        type: String,
        default: null,
        trim: true,
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    emailVerificationToken: {
        type: String,
        default: null
    },
    emailVerificationTokenExpires: {
        type: Date,
        default: null
    },
    passwordResetToken: {
        type: String,
        default: null
    },
    passwordResetTokenExpires: {
        type: Date,
        default: null
    },
    refreshToken: {
        type: String,
        default: null
    },
    refreshTokenExpires: {
        type: Date,
        default: null
    },
    tokenVersion: {
        type: Number,
        default: 0
    }
}, {timestamps: true});

// password hashing
userSchema.pre<IUserDocument>("save", async function() {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
})

userSchema.methods.comparePassword = async function (password: string) {
    return await bcrypt.compare(password, this.password);
}

const userModel = model<IUserDocument>("user", userSchema);
export default userModel;