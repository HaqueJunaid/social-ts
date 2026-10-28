import { createServer } from "http";
import app from "./index.js";
import { config } from "./config/index.js";
import connectToDb from "./config/db.js";

const server = createServer(app);


const startServer = async () => {
    try {
        await connectToDb();
        server.listen(config.port, () => {
            console.log(`Server is running at: http://localhost:${config.port}`);
        })
    } catch (error) {
        console.log("Startup Error", error);
        process.exit(1);
    }
}

startServer();