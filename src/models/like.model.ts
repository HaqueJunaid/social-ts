import { Schema, model } from "mongoose";
import { ILikeDocument } from "../types/index.js";

let likeSchema = new Schema<ILikeDocument>({
    owner: {
        type: Schema.Types.ObjectId,
        ref: "Users",
        default: null
    },
    post: {
        type: Schema.Types.ObjectId,
        ref: "Users",
        default: null
    }
}, {timestamps: true});

export const likeModel = model<ILikeDocument>("like", likeSchema);