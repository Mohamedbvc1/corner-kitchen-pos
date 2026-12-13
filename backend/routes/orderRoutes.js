import express from "express";
import { ObjectId } from "mongodb";
import { getDb } from "../db.js";

// The box that holds the order routes
const router = express.Router();

// Save a new order
router.post("/api/orders", async function (req, res) {

    // Get the database from db.js
    const db = getDb();

    // The cart: a list like [ { menuItemId: "...", quantity: 2 } ]
    const cartItems = req.body.items;

    // "Eat here" or "Take out"
    const orderType = req.body.orderType;

    // An empty cart can't be ordered
    if (!cartItems || cartItems.length === 0) {
        res.status(400);
        res.json({ message: "Your cart is empty" });
        return;
    }

    try {
        const menuCollection = db.collection("menuItems");
        const ordersCollection = db.collection("orders");

        const orderItems = [];
        let subtotal = 0;

        // Check each item in the cart, one by one
        for (let i = 0; i < cartItems.length; i++) {

            const quantity = Number(cartItems[i].quantity);

            // Max 20 of any one item
            if (quantity < 1 || quantity > 20) {
                res.status(400);
                res.json({ message: "You can order up to 20 of one item. For more, please call the restaurant." });
                return;
            }

            // Get the real item and price from the database (never trust the browser's price)
            const menuItem = await menuCollection.findOne({
                _id: new ObjectId(cartItems[i].menuItemId),
                onMenu: true
            });

            if (!menuItem) {
                res.status(400);
                res.json({ message: "An item in your cart is no longer on the menu" });
                return;
            }


                        // Counted items: don't sell more than we have
            if (menuItem.countStock === true && menuItem.stock < quantity) {
                res.status(400);
                res.json({ message: "Sorry, only " + menuItem.stock + " " + menuItem.name + " left" });
                return;
            }

            const lineTotal = menuItem.price * quantity;
            subtotal = subtotal + lineTotal;

            // Keep a copy of the name and price, in case the menu changes later
            orderItems.push({
                menuItemId: menuItem._id,
                name: menuItem.name,
                price: menuItem.price,
                quantity: quantity,
                lineTotal: lineTotal
            });
        }

        // GST is 5%, rounded to cents
        subtotal = Math.round(subtotal * 100) / 100;
        const gst = Math.round(subtotal * 0.05 * 100) / 100;
        const total = Math.round((subtotal + gst) * 100) / 100;

        // Step 1: start at 1001, in case this is the very first order
        let orderNumber = 1001;

        // Step 2: ask for all orders
        let search = ordersCollection.find();

        // Step 3: put the biggest order number first (-1 means biggest to smallest)
        search = search.sort({ orderNumber: -1 });

        // Step 4: keep only the first one, the newest order
        search = search.limit(1);

        // Step 5: get the result as a list (it has 1 order, or 0 if none yet)
        const lastOrders = await search.toArray();

        // Step 6: if we found an order, take its number and add 1
        if (lastOrders.length > 0) {

            // The newest order is the first one in the list, at position 0
            const newestOrder = lastOrders[0];

            // Example: newest is 1005, so the new one is 1006
            orderNumber = newestOrder.orderNumber + 1;
        }

        // Build the order
        const newOrder = {
            orderNumber: orderNumber,
            orderType: orderType,
            items: orderItems,
            subtotal: subtotal,
            gst: gst,
            total: total,
            paymentId: req.body.paymentId,
            cardLast4: req.body.cardLast4,
            status: "placed",
            createdAt: new Date()
        };

        // Save it
        await ordersCollection.insertOne(newOrder);

                // Lower the stock for counted items (like cans)
        for (let i = 0; i < orderItems.length; i++) {

            const soldItem = orderItems[i];

            // Only items with countStock: true are changed
            await menuCollection.updateOne(
                { _id: soldItem.menuItemId, countStock: true },
                { $inc: { stock: -soldItem.quantity } }
            );
        }

        res.status(201);
        res.json({ message: "Order placed", orderNumber: orderNumber, total: total });
    }
    catch (error) {
        console.log("Order failed:", error);
        res.status(500);
        res.json({ message: "Something went wrong, please try again" });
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