import Joi from "joi";
import { IUserSchema } from "../types/index.js";
import ApiError from "./ApiError.js";
import status from "http-status";

// Schemas
const userRegisterSchema = Joi.object({
    username: Joi.string().alphanum().min(6),
    email: Joi.string().email().required(),
    password: Joi.string().alphanum().min(6).required()
})

// Validator
export const validateUserRegister = (body: IUserSchema) => {
    const { error, value } = userRegisterSchema.validate(body);

    return {error, value};
}