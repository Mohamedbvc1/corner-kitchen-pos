import express from "express";
import { getDb } from "../db.js";
import { ObjectId } from "mongodb";


// A router is a small "mini app" that holds a group of routes
const router = express.Router();

// Send all menu items that are switched on
router.get("/api/menu", async function (req, res) {

    // Get the database from db.js
    const db = getDb();

    // Open the menuItems collection
    const menuCollection = db.collection("menuItems");

    // Find only the items that are on the menu
    const items = await menuCollection.find({ onMenu: true }).toArray();

    // Send them back as JSON
    res.json(items);
});

// Manager: get ALL menu items, shown and hidden
router.get("/api/menu/all", async function (req, res) {

    try {
        // Get the database from db.js
        const db = getDb();

        // Open the menuItems collection
        const menuCollection = db.collection("menuItems");

        // Empty braces {} mean "give me everything"
        const items = await menuCollection.find({}).toArray();

        // Send them back as JSON
        res.json(items);

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Could not load menu items." });
    }
});

// Manager: add a new menu item
router.post("/api/menu", async function (req, res) {

    try {
        // 1. Read what the manager typed
        const name = req.body.name;
        const category = req.body.category;
        const price = Number(req.body.price);

        // 2. Check nothing is missing
        if (!name || !category || !price) {
            return res.status(400).json({ message: "Name, category and price are required." });
        }

        // 3. Build the new item (shown on the menu by default)
        const newItem = {
        name: name,
        category: category,
        price: price,
        onMenu: true,
        countStock: req.body.countStock === true,
        stock: 0
        };
        // 4. Save it in the menuItems collection
        const db = getDb();
        const menuCollection = db.collection("menuItems");
        const result = await menuCollection.insertOne(newItem);

        // 5. Send back the new id
        res.status(201).json({ message: "Item added.", id: result.insertedId });

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Could not add the item." });
    }
});


// Manager: edit a menu item (name, category, price, onMenu)
router.put("/api/menu/:id", async function (req, res) {

    try {
        // 1. Which item? The id comes from the address
        const id = req.params.id;

        // 2. The new values the manager sent
               // 2. Start with an empty list of changes
        const changes = {};

        // Only add the fields the manager actually sent
        if (req.body.name !== undefined) {
            changes.name = req.body.name;
        }

        if (req.body.category !== undefined) {
            changes.category = req.body.category;
        }

        if (req.body.price !== undefined) {
            changes.price = Number(req.body.price);
        }

        if (req.body.onMenu !== undefined) {
            changes.onMenu = req.body.onMenu;
        }
        
        // 3. Update that one item
        const db = getDb();
        const menuCollection = db.collection("menuItems");
        const result = await menuCollection.updateOne(
            { _id: new ObjectId(id) },
            { $set: changes }
        );

        // 4. Nothing found with that id
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: "Item not found." });
        }

        res.json({ message: "Item updated." });

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Could not update the item." });
    }
});

export default router;