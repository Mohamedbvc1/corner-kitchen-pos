import express from "express";
import { isTrustedStaff, startLoginSession } from "./managerRoutes.js";
import crypto from "crypto";
import { getDb } from "../db.js";

// The box that holds the sign-in routes
const router = express.Router();


/* * * * * * * * * * * * * * * * * *
 * Register a new user             *
 * * * * * * * * * * * * * * * * * */

router.post("/register", async function (req, res) {

    // Get the database from db.js
    const db = getDb();

    // 1. Take the values from the form
    const username = req.body.username;
    const email = req.body.email;
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;
    const role = "client";

    // 2. If the two passwords are not the same, stop here
    if (password !== confirmPassword) {
        res.send("Passwords do not match");
        return;
    }

    // 2b. The password must be strong:
    // at least 8 characters, one capital, one number, one special character
    const longEnough = password.length >= 8;
    const hasCapital = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);

    if (longEnough === false || hasCapital === false || hasNumber === false || hasSpecial === false) {
        res.status(400);
        res.send("Password must be at least 8 characters, with one capital letter, one number and one special character");
        return;
    }

    try {
        // 3. Get the "users" collection from our database
        const usersCollection = db.collection("users");

        // 4. Check if this username is already taken
        const existingUser = await usersCollection.findOne({ username: username });

        if (existingUser) {
            res.status(409);
            res.json({ message: "User name is already used" });
            return;
        }

        // 5. Make a new salt and hash the password with it
        const newSalt = generateSalt(16);
        const hashedPassword = hashPassword(password, newSalt);

        // 6. Build the new user
        const newUser = {
            username: username,
            email: email,
            hashedPassword: hashedPassword,
            salt: newSalt,
            role: role
        };

        // 7. Save the new user in MongoDB
        await usersCollection.insertOne(newUser);

        // 8. Reply to the browser
        //res.json({ message: "User Created" });
        res.redirect("/menu.html");
    }
    catch (error) {
        console.log("Register failed:", error);
        res.status(500);
        res.json({ message: "Something went wrong, please try again" });
    }
});


/* * * * * * * * * * * * * * * * * *
 * Log in                          *
 * * * * * * * * * * * * * * * * * */

/*
the form sends the letter to /login. 
The guard, checkCredentials, opens it, 
finds the user, and checks 
the password hash. If it’s wrong, he writes back 401 himself and stops. 
If it’s right, he calls next(), and the manager writes back “Welcome Will”.*/

// The guard (checkCredentials) runs first, then the manager
router.post("/login", checkCredentials, function (req, res) {

    // The guard already put the checked user on the letter
    const role = req.user.role;

    console.log("Role is:", role);

    startLoginSession(req, res, req.user);
    if (isTrustedStaff(req.user)) {
        return res.redirect("/staff-orders.html");
    }

    // Admins go to the admin door
    if (role === "admin") {
        res.redirect("/admin");
        return;
    }

    // Everyone else goes to the user door
    res.redirect("/user");
});

// The user page
router.get("/user", function (req, res) {
    res.send("<h1>Welcome to the user page</h1>");
});

// The admin page
router.get("/admin", function (req, res) {
    res.send("<h1>Welcome to the admin page</h1>");
});


/* * * * * * * * * * * * * * * * * *
 * The guard: checks the password  *
 * * * * * * * * * * * * * * * * * */

async function checkCredentials(req, res, next) {

    // Get the database from db.js
    const db = getDb();

    // 1. Take the username and password from the letter (req.body)
    const username = req.body.username;
    const password = req.body.password;

    try {
        // 2. Find the user in MongoDB
        const user = await db.collection("users").findOne({ username: username });

        // 3. Nobody with that name?
        if (!user) {
            res.status(401);
            res.json({ message: "Wrong username or password" });
            return;
        }

        // 4. Hash the typed password with the saved salt and compare
        const newHashedPassword = hashPassword(password, user.salt);

        if (newHashedPassword !== user.hashedPassword) {
            res.status(401);
            res.json({ message: "Wrong username or password" });
            return;
        }

        // 5. Is this account switched off?
        if (user.active === false) {
        res.status(403);
        res.json({ message: "This account is switched off" });
        return;
        }

        // 6. All good: hand the user to the manager
        req.user = user;
        next();
    }
    catch (error) {
        console.log("Login check failed:", error);
        res.status(500);
        res.json({ message: "Something went wrong, please try again" });
    }
}


/* * * * * * * * * * * * * * * * * *
 * Helper functions                *
 * * * * * * * * * * * * * * * * * */

function hashPassword(password, salt) {
    return crypto.pbkdf2Sync(password, salt, 10, 64, "sha512").toString("hex");
}

function generateSalt(length) {
    return crypto.randomBytes(length).toString("hex");
}

export default router;