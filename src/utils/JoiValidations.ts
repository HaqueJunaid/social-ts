import Joi from "joi";
import { IUser } from "../types/index.js";

// Schemas
const userRegisterSchema = Joi.object({
    username: Joi.string().alphanum().min(6),
    email: Joi.string().email().required(),
    password: Joi.string().alphanum().min(6).required(),
    profileImage: Joi.string().uri().optional()
})

const userLoginSchema = Joi.object({
    username: Joi.string().alphanum().min(6),
    email: Joi.string().email().required(),
    password: Joi.string().alphanum().min(6).required()
})

const bioSchema = Joi.object({
    bio: Joi.string().min(6).trim().optional()
});

const changePasswordSchema = Joi.object({
    oldPassword: Joi.string().alphanum().min(6).required(),
    newPassword: Joi.string().alphanum().min(6).required(),
    confirmPassword: Joi.string().alphanum().min(6).required().valid(Joi.ref('newPassword')).messages({
        'any.only': 'Confirm password must match new password'
    })
});

const resetPasswordSchema = Joi.object({
    newPassword: Joi.string().alphanum().min(6).required(),
    confirmPassword: Joi.string().alphanum().min(6).required().valid(Joi.ref('newPassword')).messages({
        'any.only': 'Confirm password must match new password'
    })
});

const postCreationSchema = Joi.object({
    postImage: Joi.string().trim().optional(),
    postCaption: Joi.string().trim().required()
})

// Validator
export const validateUserRegister = (body: IUser) => {
    const { error, value } = userRegisterSchema.validate(body);
    return {error, value};
}

export const validateUserLogin = (body: IUser) => {
    const { error, value } = userLoginSchema.validate(body);
    return {error, value};
}

export const validateBio = (body: {bio: string}) => {
    const { error, value } = bioSchema.validate(body);
    return {error, value};
}

export const validateChangePassword = (body: { oldPassword: string; newPassword: string; confirmPassword: string }) => {
    const { error, value } = changePasswordSchema.validate(body);
    console.log({error, value})
    return { error, value };
}

export const validateResetPassword = (body: { newPassword: string; confirmPassword: string }) => {
    const { error, value } = resetPasswordSchema.validate(body);
    return { error, value };
}

export const validatePostCreation = (body: { postCaption: string, postImage: string}) => {
    const { error, value } = postCreationSchema.validate(body);
    return { error, value };
}