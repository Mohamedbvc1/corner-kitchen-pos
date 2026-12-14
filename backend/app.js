/* * * * * * * * * * * * * * * * * * * * * *
 * Today, we studied hashing and salting.  *
 * * * * * * * * * * * * * * * * * * * * * */

// If using import, remember to set up ES Modules (Add "type": "module" to package.json)

// Load the secret values from the .env file

import dns from "dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import "dotenv/config";

// Bring in nodemailer, which sends emails
import nodemailer from "nodemailer";
import express from "express";
import path from "path";
import { connectToDatabase, getDb } from "./db.js";
import { createManagerRouter } from "./routes/managerRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import authRoutes from "./routes/authRoutes.js";

// import jsonwebtoken from "jsonwebtoken"; // check import name -> We will use this next class.

// The mail truck that delivers our emails through Gmail
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.REGISTRATION_NOTIFY_EMAIL,
    pass: process.env.REGISTRATION_NOTIFY_PASSWORD,
  },
});

connectToDatabase();

const app = express();
//const PORT = 3000; // you can leave it like this for this exercise

const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.urlencoded({ extended: true }));
const managerPages = path.join(import.meta.dirname, "../frontend/manager");
app.use("/manager-assets", express.static(path.join(managerPages, "assets")));
app.use(createManagerRouter(getDb, managerPages));
app.use(menuRoutes);
app.use(orderRoutes);
app.use(authRoutes); //Plugs it in

// Assignment 2: return my name only when instructor and password are correct
app.post("/api/assignment2", (req, res) => {
  // 1. Read the two values from the JSON body
  const instructor = req.body.instructor;
  const password = req.body.password;

  // 2. Read the correct password from Render's environment
  const correctPassword = process.env.ASSIGNMENT_PASSWORD;

  // 3. Wrong or missing instructor? Reject, no name
  if (instructor !== "Will") {
    res.status(401);
    res.send("Access denied");
    return;
  }

  // 4. Wrong or missing password? Reject, no name
  if (password !== correctPassword) {
    res.status(401);
    res.send("Access denied");
    return;
  }

  // 5. Both correct: send only my full name as plain text
  res.type("text/plain");
  res.send("Mohamed Bouhadrah");
});

// this is the relative URL:
// app.use(express.static('../frontend/public'));

// The following would be using the path module and it generates an absolute path. __dirname doesn't work with ES Module
// You could override/overwrite __dirname with import.meta.dirname, but let's use it directly:
const publicFolderPath = path.join(import.meta.dirname, "../frontend/public");
app.use(express.static(publicFolderPath));

console.log("Assignment 2 route is loaded");

// I need to launch the server (Make it listen for HTTP requests on the port I specified)
app.listen(PORT, () => {
  console.log(`Server is running on localhost:${PORT}`);
});

// Since this is a simple study exercise, I'll define my routes here. Ideally, we want a "routes" folder where we will define the routes for each service and export them as a router.
app.get("/", (req, res) => {
  // the response should return my index.html;
  res.sendFile(path.join(publicFolderPath, "../index.html"));
});
app.post("/api/assignment2/abdel", (req, res) => {
    const instructor = req.body?.instructor;
    const password = req.body?.password;

    if (password && instructor === "Will" &&
        password === process.env.ASSIGNMENT_PASSWORD) {
        res.type("text/plain").send("Abdel Bouhadrah");
    } else {
        res.status(401).send("Access denied");
    }
});
