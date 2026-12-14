import express from "express";
import crypto from "node:crypto";
import path from "node:path";
import { ObjectId } from "mongodb";

const roles = ["admin", "manager", "staff"];
const timeZone = "America/Edmonton";
const dayKey = (date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
const cents = (value) => Math.round(Number(value || 0) * 100);
const stock = (item) =>
  Math.max(0, Number.isInteger(item.stock) ? item.stock : 0);
const id = (value) =>
  /^[a-f0-9]{24}$/i.test(String(value)) ? new ObjectId(String(value)) : null;
function publicItem(item) {
  return {
    _id: String(item._id),
    name: String(item.name || ""),
    category: String(item.category || ""),
    price: Number(item.price || 0),
    onMenu:
      typeof item.onMenu === "boolean" ? item.onMenu : item.available === true,
    countStock: item.countStock === true,
    stock: stock(item),
  };
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name || user.username || "Staff",
    email: user.email || "",
    role: user.role,
    // Older accounts have no active field, so treat them as on
    active: user.active !== false,
  };
}

function fail(res, status, message) {
  return res.status(status).json({ message });
}
// Match the password format used by the existing sign-in route.
function passwordMatches(password, user) {
  if (typeof user.salt !== "string" || typeof user.hashedPassword !== "string")
    return false;
  const actual = crypto.pbkdf2Sync(password, user.salt, 10, 64, "sha512");
  const expected = Buffer.from(user.hashedPassword, "hex");
  return (
    actual.length === expected.length &&
    crypto.timingSafeEqual(actual, expected)
  );
}
function menuValues(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const price = body.price;
  if (!name || name.length > 100 || !category || category.length > 60)
    return null;
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    price > 10000 ||
    Math.abs(price * 100 - Math.round(price * 100)) > 0.00001
  )
    return null;
  if (typeof body.onMenu !== "boolean" || typeof body.countStock !== "boolean")
    return null;
  // Both the current API field and the original design field.
  return {
    name,
    category,
    price: cents(price) / 100,
    onMenu: body.onMenu,
    available: body.onMenu,
    countStock: body.countStock,
  };
}
const sessions = new Map();
const cookieName = "manager_session";
const maxAge = 3600000;
const allowed = new Set(
  (process.env.MANAGER_ALLOWED_USERS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);
const tokenFrom = (req) =>
  (req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);

export function isTrustedStaff(user) {
  return roles.includes(user.role);
}
export function startLoginSession(req, res, user) {
  for (const [token, session] of sessions)
    if (session.expires <= Date.now()) sessions.delete(token);
  sessions.delete(tokenFrom(req));
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { userId: user._id, expires: Date.now() + maxAge });
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: "strict",
    maxAge,
    path: "/",
    secure: req.secure || process.env.NODE_ENV === "production",
  });
}

export function createManagerRouter(getDb, pages) {
  const router = express.Router();
  const collection = (name) => getDb().collection(name);
  async function requireStaff(req, res, next) {
    const token = tokenFrom(req),
      session = sessions.get(token);
    if (!session || session.expires <= Date.now()) {
      sessions.delete(token);
      if (req.path.startsWith("/manager"))
        return res.redirect("/manager/sign-in");
      return fail(res, 401, "Please sign in.");
    }
    const user = await collection("users").findOne({ _id: session.userId });
    if (!user || !isTrustedStaff(user))
      return fail(res, 403, "Staff access only.");
    req.managerUser = user;
    res.set("Cache-Control", "no-store");
    next();
  }
  // No cross-origin writes and no public CORS configuration.
  router.use(
    ["/api/manager", "/api/reports/sales", "/api/inventory"],
    (req, res, next) => {
      if (["POST", "PUT", "DELETE", "PATCH"].includes(req.method)) {
        if (!req.is("application/json"))
          return fail(res, 415, "JSON required.");
        const origin = req.get("Origin");
        if (origin) {
          try {
            if (new URL(origin).host !== req.get("Host"))
              return fail(res, 403, "Invalid origin.");
          } catch {
            return fail(res, 403, "Invalid origin.");
          }
        }
      }
      next();
    },
  );
  router.get("/manager/sign-in", (req, res) =>
    res.sendFile(path.join(pages, "sign-in.html")),
  );
  router.post("/api/manager/login", async (req, res) => {
    const { username, password } = req.body || {};
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      username.length > 150 ||
      password.length > 300
    )
      return fail(res, 400, "Enter valid credentials.");

    const user = await collection("users").findOne({
      $or: [{ username: username.trim() }, { email: username.trim() }],
    });
    if (!user || !isTrustedStaff(user) || !passwordMatches(password, user))
      return fail(res, 403, "Invalid staff credentials.");

    // Stop an account that is switched off
    if (user.active === false) {
      return fail(res, 403, "This account is switched off.");
    }

    startLoginSession(req, res, user);
    res.json({ message: "Signed in." });
  });
  router.post("/api/manager/logout", (req, res) => {
    sessions.delete(tokenFrom(req));
    res.clearCookie(cookieName, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
    });
    res.json({ message: "Signed out." });
  });

  router.get("/api/manager/me", requireStaff, (req, res) =>
    res.json(publicUser(req.managerUser)),
  );
  const screens = {
    "/manager": "manager.html",
    "/manager/menu-items": "menu-items.html",
    "/manager/inventory": "inventory.html",
    "/manager/staff": "staff.html",
    "/manager/sales-report": "sales-report.html",
  };
  for (const [url, file] of Object.entries(screens))
    router.get(url, requireStaff, (req, res) =>
      res.sendFile(path.join(pages, file)),
    );

  router.get("/api/manager/menu/all", requireStaff, async (req, res) =>
    res.json(
      (await collection("menuItems").find().sort({ name: 1 }).toArray()).map(
        publicItem,
      ),
    ),
  );
  router.post("/api/manager/menu", requireStaff, async (req, res) => {
    const values = menuValues(req.body || {});
    if (!values)
      return fail(res, 400, "Enter a name, category and valid price above $0.");
    const result = await collection("menuItems").insertOne({
      ...values,
      stock: 0,
      soldOut: values.countStock,
    });
    res.status(201).json({ id: String(result.insertedId) });
  });
  router.put("/api/manager/menu/:id", requireStaff, async (req, res) => {
    const itemId = id(req.params.id);
    if (!itemId) return fail(res, 400, "Invalid item.");
    const items = collection("menuItems");
    if (!(await items.findOne({ _id: itemId })))
      return fail(res, 404, "Item not found.");
    if (
      Object.keys(req.body || {}).length === 1 &&
      typeof req.body.onMenu === "boolean"
    ) {
      await items.updateOne(
        { _id: itemId },
        { $set: { onMenu: req.body.onMenu, available: req.body.onMenu } },
      );
    } else {
      const values = menuValues(req.body || {});
      if (!values) return fail(res, 400, "Enter valid menu item details.");
      // Preserve stock count during edit and recalculate sold-out state.
      await items.updateOne({ _id: itemId }, [
        {
          $set: {
            soldOut: {
              $cond: [
                { $literal: values.countStock },
                { $lte: [{ $ifNull: ["$stock", 0] }, 0] },
                {
                  $and: [
                    { $ne: ["$countStock", true] },
                    { $eq: ["$soldOut", true] },
                  ],
                },
              ],
            },
          },
        },
        {
          $set: {
            ...Object.fromEntries(
              Object.entries(values).map(([k, v]) => [k, { $literal: v }]),
            ),
            stock: { $ifNull: ["$stock", 0] },
          },
        },
      ]);
    }
    res.json({ message: "Item updated." });
  });
  router.get("/api/inventory", requireStaff, async (req, res) =>
    res.json(
      (
        await collection("menuItems")
          .find({ countStock: true })
          .sort({ name: 1 })
          .toArray()
      ).map(publicItem),
    ),
  );
  router.put("/api/inventory/:id/restock", requireStaff, async (req, res) => {
    const itemId = id(req.params.id),
      quantity = req.body?.quantity;
    if (
      !itemId ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 100000
    )
      return fail(res, 400, "Enter a whole number above 0.");
    const result = await collection("menuItems").updateOne(
      { _id: itemId, countStock: true },
      [
        {
          $set: {
            stock: { $add: [{ $ifNull: ["$stock", 0] }, quantity] },
            soldOut: false,
          },
        },
      ],
    );
    if (!result.matchedCount)
      return fail(res, 404, "Stock-counted item not found.");
    res.json({ message: "Stock updated." });
  });

  router.get("/api/manager/staff", requireStaff, async (req, res) => {
    const staff = await collection("users")
      .find(
        { role: { $in: roles } },
        { projection: { name: 1, username: 1, email: 1, role: 1, active: 1 } },
      )
      .sort({ username: 1 })
      .toArray();
    res.json(staff.map(publicUser));
  });

  // Create a new staff account (admin or manager only)
  router.post("/api/manager/staff", requireStaff, async (req, res) => {
    // Only admins and managers can add staff
    if (
      req.managerUser.role !== "admin" &&
      req.managerUser.role !== "manager"
    ) {
      return fail(res, 403, "Only an admin or manager can add staff.");
    }

    // Read the form values
    const name = String(req.body.name || "").trim();
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim();
    const password = String(req.body.password || "");
    const role = String(req.body.role || "");

    // Check that nothing is missing
    if (!name || !username || !email || !password) {
      return fail(res, 400, "Fill in every field.");
    }

    // Check the role is one we allow
    if (!roles.includes(role)) {
      return fail(res, 400, "Pick a valid role.");
    }

    // Stop two accounts having the same username or email
    const existing = await collection("users").findOne({
      $or: [{ username: username }, { email: email }],
    });
    if (existing) {
      return fail(res, 400, "That username or email is already used.");
    }

    // Hash the password the same way the sign-in checks it
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.pbkdf2Sync(password, salt, 10, 64, "sha512");
    const hashedPassword = hash.toString("hex");

    // Save the new staff member
    await collection("users").insertOne({
      name: name,
      username: username,
      email: email,
      role: role,
      salt: salt,
      hashedPassword: hashedPassword,
    });

    res.status(201);
    res.json({ message: "Staff account created." });
  });

  // Turn a staff account on or off
  router.put(
    "/api/manager/staff/:id/active",
    requireStaff,
    async function (req, res) {
      // Only an admin or manager can do this
      if (
        req.managerUser.role !== "admin" &&
        req.managerUser.role !== "manager"
      ) {
        return fail(res, 403, "Only an admin or manager can change this.");
      }

      // true means on, false means off
      const active = req.body.active === true;

      // Don't let someone switch themselves off
      if (String(req.managerUser._id) === req.params.id) {
        return fail(res, 400, "You can't turn off your own account.");
      }

      // Save the change
      const result = await collection("users").updateOne(
        { _id: new ObjectId(req.params.id) },
        { $set: { active: active } },
      );

      if (result.matchedCount === 0) {
        return fail(res, 404, "Staff account not found.");
      }

      res.json({ message: "Staff account updated." });
    },
  );

    // Reset orders: copy them to a backup, then clear them (admin or manager only)
  router.post(
    "/api/manager/orders/reset",
    requireStaff,
    async function (req, res) {
      // Only an admin or manager can do this
      if (
        req.managerUser.role !== "admin" &&
        req.managerUser.role !== "manager"
      ) {
        return fail(res, 403, "Only an admin or manager can reset orders.");
      }

      // Read every order
      const allOrders = await collection("orders").find().toArray();

      // Copy them into the backup collection, for statistics later
      if (allOrders.length > 0) {
        await collection("ordersBackup").insertMany(allOrders);
      }

      // Clear the live orders
      await collection("orders").deleteMany({});

      // Start the numbering again, so the next order is 1001
      await collection("counters").updateOne(
        { _id: "orderNumber" },
        { $set: { value: 1000 } },
      );

      res.json({ message: "Cleared " + allOrders.length + " orders." });
    },
  );
  
  router.get("/api/reports/sales", requireStaff, async (req, res) => {
    const now = new Date(),
      today = dayKey(now);
    const start = new Date(now.getTime() - 36 * 3600000),
      end = new Date(now.getTime() + 36 * 3600000);
    const paidOrders = await collection("orders")
      .find({
        createdAt: { $gte: start, $lt: end },
        paymentId: { $type: "string", $ne: "" },
      })
      .sort({ createdAt: 1 })
      .toArray();
    const orders = [];
    let subtotal = 0,
      gst = 0,
      total = 0;
    for (const order of paidOrders) {
      if (dayKey(order.createdAt) !== today) continue;
      subtotal += cents(order.subtotal);
      gst += cents(order.gst);
      total += cents(order.total);
      orders.push({
        orderNumber: order.orderNumber,
        paidAt: order.createdAt,
        customer: order.orderType || "Guest",
        itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
        subtotal: order.subtotal,
        gst: order.gst,
        total: order.total,
      });
    }
    res.json({
      dateLabel: now.toLocaleDateString("en-CA", {
        timeZone,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      orders,
      subtotal: subtotal / 100,
      gst: gst / 100,
      total: total / 100,
    });
  });
  return router;
}
