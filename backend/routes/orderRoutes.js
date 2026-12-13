const visibleMenuItem = {onMenu:true};
const isSoldOut = item => item.countStock === true ? !(item.stock > 0) : item.soldOut === true;
import express from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../db.js";

// The box that holds the order routes
const router = express.Router();

// Save a new order
router.post("/api/orders", async function (req, res) {

    const db = getDb();
    const {items, orderType, paymentId, cardLast4} = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({message:"Your cart is empty"});
    }
    const quantities = new Map();
    for (const item of items) {
        if (!item || typeof item.menuItemId !== "string" || !ObjectId.isValid(item.menuItemId) ||
            !Number.isInteger(item.quantity) || item.quantity < 1) {
            return res.status(400).json({message:"Invalid cart item or quantity"});
        }
        const key = item.menuItemId.toLowerCase();
        const quantity = (quantities.get(key) || 0) + item.quantity;
        if (quantity > 20) return res.status(400).json({message:"You can order up to 20 of one item."});
        quantities.set(key, quantity);
    }
    if (!db) return res.status(503).json({message:"Database is unavailable"});
    const session = db.client.startSession();
    try {
        // Stock, the order number and the order must commit together.
        const order = await session.withTransaction(async () => {
            const menu = db.collection("menuItems");
            const orders = db.collection("orders");
            const orderItems = [];
            let subtotalCents = 0;
            for (const [key, quantity] of quantities) {
                const item = await menu.findOne({_id:new ObjectId(key), ...visibleMenuItem}, {session});
                if (!item || isSoldOut(item) || (item.countStock && !(item.stock >= quantity))) {
                    throw Object.assign(new Error("An item in your cart is unavailable in that quantity."), {status:409});
                }
                if (item.countStock) {
                    await menu.updateOne({_id:item._id}, [
                        {$set:{stock:{$subtract:["$stock", quantity]}}},
                        {$set:{soldOut:{$eq:["$stock", 0]}}}
                    ], {session});
                }
                const lineCents = Math.round(item.price * 100) * quantity;
                subtotalCents += lineCents;
                orderItems.push({menuItemId:item._id, name:item.name, price:item.price, quantity, lineTotal:lineCents/100});
            }
            const counters = db.collection("counters");
            const latest = await orders.findOne({}, {session, sort:{orderNumber:-1}, projection:{orderNumber:1}});
            await counters.updateOne({_id:"orderNumber"}, {$max:{value:latest?.orderNumber ?? 1000}}, {upsert:true, session});
            const counter = await counters.findOneAndUpdate({_id:"orderNumber"}, {$inc:{value:1}}, {session, returnDocument:"after"});
            const taxCents = Math.round(subtotalCents * 0.05);
            const order = {
                orderNumber:counter.value, orderType, items:orderItems, subtotal:subtotalCents/100,
                gst:taxCents/100, total:(subtotalCents + taxCents)/100, paymentId, cardLast4,
                status:"placed", createdAt:new Date()
            };
            await orders.insertOne(order, {session});
            return order;
        });
        res.status(201).json({message:"Order placed", orderNumber:order.orderNumber, total:order.total});
    } catch (error) {
        if (error.status === 409) return res.status(409).json({message:error.message});
        console.log("Order failed:", error);
        res.status(500).json({message:"Something went wrong, please try again"});
    } finally {
        await session.endSession();
    }
});

// Get one order by its number (for the order status page)
router.get("/api/orders/:orderNumber", async function (req, res) {

    // Get the database from db.js
    const db = getDb();

    // The number comes from the address, as text, so make it a number
    const orderNumber = Number(req.params.orderNumber);

    if (isNaN(orderNumber)) {
        res.status(400);
        res.json({ message: "Order number is not valid" });
        return;
    }

    try {
        const ordersCollection = db.collection("orders");

        const order = await ordersCollection.findOne({ orderNumber: orderNumber });

        if (!order) {
            res.status(404);
            res.json({ message: "Order not found" });
            return;
        }

        res.json(order);
    }
    catch (error) {
        console.log("Get order failed:", error);
        res.status(500);
        res.json({ message: "Something went wrong, please try again" });
    }
});


// Staff: get all open orders (not picked up, not cancelled), oldest first
router.get("/api/staff/orders", async function (req, res) {

    // Get the database from db.js
    const db = getDb();

    try {
        const ordersCollection = db.collection("orders");

        // Only orders that are still in progress
        const filter = {
            status: { $in: ["placed", "preparing", "ready"] }
        };

        // Oldest order first (smallest number first)
        let search = ordersCollection.find(filter);
        search = search.sort({ orderNumber: 1 });

        const orders = await search.toArray();

        res.json(orders);
    }
    catch (error) {
        console.log("Get staff orders failed:", error);
        res.status(500);
        res.json({ message: "Something went wrong, please try again" });
    }
});


// Staff: change an order's status (for example placed -> preparing)
router.patch("/api/orders/:orderNumber/status", async function (req, res) {

    // Get the database from db.js
    const db = getDb();

    const orderNumber = Number(req.params.orderNumber);
    const newStatus = req.body.status;

    if (isNaN(orderNumber)) {
        res.status(400);
        res.json({ message: "Order number is not valid" });
        return;
    }

    try {
        const ordersCollection = db.collection("orders");

        const order = await ordersCollection.findOne({ orderNumber: orderNumber });

        if (!order) {
            res.status(404);
            res.json({ message: "Order not found" });
            return;
        }

        // The only moves allowed, one step at a time
        let allowed = false;

        if (order.status === "placed" && newStatus === "preparing") {
            allowed = true;
        }
        if (order.status === "preparing" && newStatus === "ready") {
            allowed = true;
        }
        if (order.status === "ready" && newStatus === "pickedup") {
            allowed = true;
        }

        // Cancel only before the kitchen starts
        if (order.status === "placed" && newStatus === "cancelled") {
            allowed = true;
        }

        if (allowed === false) {
            res.status(400);
            res.json({ message: "Can't change order from " + order.status + " to " + newStatus });
            return;
        }

        // Save the new status and when it changed
        await ordersCollection.updateOne(
            { orderNumber: orderNumber },
            { $set: { status: newStatus, updatedAt: new Date() } }
        );

        res.json({ message: "Status changed", orderNumber: orderNumber, status: newStatus });
    }
    catch (error) {
        console.log("Change status failed:", error);
        res.status(500);
        res.json({ message: "Something went wrong, please try again" });
    }
});

export default router;