import { MongoClient } from "mongodb";

// This will hold our database after we connect
let db;

// Connect once, when the server starts
export async function connectToDatabase() {
    try {
        const client = new MongoClient(process.env.MONGODB_URI);
        await client.connect();
        db = client.db("cornerKitchen");
        console.log("Connected to MongoDB");
    }
    catch (error) {
        console.log("MongoDB connection failed:", error);
    }
}

// Any file can call this to get the database
export function getDb() {
    return db;
}