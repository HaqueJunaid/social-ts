import mongoose from "mongoose";
import { config } from "./index.js";

const connectToDb = () => {
    return mongoose.connect(`${config.mongo_uri}${config.db_name}`)
    .then((res) => console.log("Connected to db successfully"))
    .catch((err) => {
        console.log("Somethingwent wrong while connection to database: ", err);
    })
}


export default connectToDb;