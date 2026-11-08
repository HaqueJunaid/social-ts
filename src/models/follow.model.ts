import { Schema, model } from "mongoose";
import { IFollowDocument } from "../types/index.js";

const followSchema = new Schema<IFollowDocument>({
    follower: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    following: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
}, { timestamps: true })

followSchema.index(
    {
        follower: 1,
        follwing: 1
    },{
        unique: true
    }
)

const followModel = model<IFollowDocument>("follower", followSchema);
export default followModel;