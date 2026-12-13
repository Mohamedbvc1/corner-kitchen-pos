import express from "express";
import { getDb } from "../db.js";
import { ObjectId } from "mongodb";

// A router holds a group of routes
const router = express.Router();

// Manager: get only the items we count stock for
router.get("/api/inventory", async function (req, res) {

    try {
        // Get the database from db.js
        const db = getDb();

        // Open the menuItems collection
        const menuCollection = db.collection("menuItems");

        // Find only the items with countStock switched on
        const items = await menuCollection.find({ countStock: true }).toArray();

        // Send them back as JSON
        res.json(items);

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Could not load inventory." });
    }
});

// Manager: restock one item (add cans to its stock)
router.put("/api/inventory/:id", async function (req, res) {

    try {
        // 1. Which item? The id comes from the address
        const id = req.params.id;

        // 2. How many cans arrived
        const amount = Number(req.body.amount);

        // 3. Must be a whole number above zero
        if (!Number.isInteger(amount) || amount <= 0) {
            return res.status(400).json({ message: "Enter a whole number above zero." });
        }

        // 4. Add the amount to the stock ($inc means "increase by")
        const db = getDb();
        const menuCollection = db.collection("menuItems");
        const result = await menuCollection.updateOne(
            { _id: new ObjectId(id) },
            { $inc: { stock: amount } }
        );

        // 5. Nothing found with that id
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: "Item not found." });
        }

        res.json({ message: "Stock updated." });

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Could not update stock." });
    }
});

export default router;