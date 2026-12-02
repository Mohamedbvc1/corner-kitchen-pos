import express from "express";
import { getDb } from "../db.js";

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

export default router;