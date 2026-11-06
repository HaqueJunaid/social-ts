import {IPost, IPostDocument} from "../types/index.js";
import {Schema, model} from "mongoose";

const postSchema = new Schema<IPostDocument>({
    postImage: {
        type: String,
        trim: true,
        default: null
    },
    postCaption: {
        type: String,
        default: "No Caption",
        trim: true,
    },
    owner: {
        type: Schema.Types.ObjectId,
        ref: "user",
        required: [true, "Post owner is required"]
    },
    likes: {
        type: Number,
        default: 0,
        min: 0
    }
}, {timestamps: true});

export const postModel = model<IPostDocument>("post", postSchema);