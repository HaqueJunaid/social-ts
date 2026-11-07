import { Schema, model } from "mongoose";
import { ICommentDocument } from "../types/index.js";

const commentSchema = new Schema<ICommentDocument>({
    comment: {
        type: String,
        trim: true,
        required: [true, "Comment is required"]
    },
    owner: {
        type: Schema.Types.ObjectId,
        ref: "user",
        required: [true, "User is required"]
    },
    post: {
        type: Schema.Types.ObjectId,
        ref: "post",
        required: [true, "Post id is required"]
    }
}, {timestamps: true})

const commentModel = model<ICommentDocument>("comment", commentSchema);
export default commentModel;