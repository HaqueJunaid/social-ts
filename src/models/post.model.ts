import { IPostDocument } from "../types/index.js";
import mongoose, { Schema, model } from "mongoose";
import commentModel from "./comment.model.js";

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
        required: [true, "User id is required"]
    },
    likes: {
        type: Number,
        default: 0,
        min: 0
    }
}, { timestamps: true });

postSchema.pre("findOneAndDelete", async function () {
    const docToDelete = await this.model.findOne(this.getQuery());

    if (docToDelete) {
        const result = await commentModel.deleteMany({
            post: docToDelete._id
        });

        console.log(
            `${result.deletedCount} comments deleted successfully.`
        );
    }
});
export const postModel = model<IPostDocument>("post", postSchema);