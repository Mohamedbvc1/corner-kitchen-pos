/* * * * * * * * * * * * * * * * * * * * * *
 * CRUD practice: server talks to MongoDB  *
 * Create, Read, Update, Delete            *
 * * * * * * * * * * * * * * * * * * * * * */

// Same DNS fix as in app.js
import dns from "dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

// Load MONGODB_URI from the .env file
import "dotenv/config";

import { MongoClient } from "mongodb";

// Make the client using the same secret as the project
const client = new MongoClient(process.env.MONGODB_URI);


/* ---------- C: CREATE ---------- */
async function createItem(collection) {

    const newItem = {
        name: "Cheese Pizza",
        price: 12.99,
        onMenu: true
    };

    const result = await collection.insertOne(newItem);

    console.log("CREATE: new id is", result.insertedId);
}


/* ---------- R: READ ---------- */
async function readItems(collection) {

    // Empty braces {} mean "give me everything"
    const items = await collection.find({}).toArray();

    console.log("READ: all items:");
    console.log(items);
}


/* ---------- U: UPDATE ---------- */
async function updateItem(collection) {

    // 1. Which item? The one named Cheese Pizza
    const filter = { name: "Cheese Pizza" };

    // 2. What to change? $set changes only these fields
    const changes = { $set: { price: 14.50 } };

    const result = await collection.updateOne(filter, changes);

    console.log("UPDATE: items changed:", result.modifiedCount);
}


/* ---------- D: DELETE ---------- */
async function deleteItem(collection) {

    const filter = { name: "Cheese Pizza" };

    const result = await collection.deleteOne(filter);

    console.log("DELETE: items removed:", result.deletedCount);
}


/* ---------- Run them in order ---------- */
async function main() {
    try {
        await client.connect();
        console.log("Connected to MongoDB");

        // A separate database just for practice
        const db = client.db("practice");
        const collection = db.collection("menuItems");

        await createItem(collection);
        await readItems(collection);

        await updateItem(collection);
        await readItems(collection);

        await deleteItem(collection);
        await readItems(collection);
    }
    catch (error) {
        console.log("Something failed:", error);
    }
    finally {
        // Always close the connection at the end
        await client.close();
        console.log("Connection closed");
    }
}

main();