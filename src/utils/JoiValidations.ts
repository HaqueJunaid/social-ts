import Joi from "joi";
import { IUser } from "../types/index.js";

// Schemas
const userRegisterSchema: Joi.ObjectSchema<IUser> = Joi.object({
    username: Joi.string().alphanum().min(6),
    email: Joi.string().email().required(),
    password: Joi.string().alphanum().min(6).required(),
    profileImage: Joi.string().uri().optional()
})

const userLoginSchema: Joi.ObjectSchema<IUser> = Joi.object({
    username: Joi.string().alphanum().min(6),
    email: Joi.string().email().required(),
    password: Joi.string().alphanum().min(6).required()
})

const bioSchema: Joi.ObjectSchema<string> = Joi.object({
    bio: Joi.string().min(6).trim().optional()
});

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