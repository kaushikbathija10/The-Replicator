const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "kaushikbathija10@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Kaushik@710";
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, "[]");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const allowedExt = new Set([".stl", ".3mf", ".obj", ".step", ".stp", ".zip"]);
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOAD_DIR),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowedExt.has(ext));
  }
});

function readOrders() {
  return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
}
function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
}
function adminOk(req) {
  return req.headers["x-admin-password"] === ADMIN_PASSWORD;
}

app.post("/api/orders", upload.single("design"), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Please upload a supported design file." });

    const { name, phone, email, quantity, material, color, address, city, state, pincode, notes } = req.body;
    if (!name || !phone || !quantity) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "Name, phone number and quantity are required." });
    }

    const orders = readOrders();
    const order = {
      id: "3DP-" + crypto.randomInt(100000, 999999),
      createdAt: new Date().toISOString(),
      status: "New",
      customer: { name, phone, email: email || "" },
      delivery: { address, city, state, pincode },
      price: null,
      print: {
        quantity: Number(quantity),
        material: material || "Not specified",
        color: color || "Not specified",
        notes: notes || ""
      },
      file: {
        originalName: req.file.originalname,
        storedName: req.file.filename,
        size: req.file.size
      }
    };

    orders.unshift(order);
    writeOrders(orders);
    res.json({ success: true, orderId: order.id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not create the order." });
  }
});

app.get("/api/orders/:id", (req, res) => {
  const id = String(req.params.id || "").trim().toUpperCase();
  const order = readOrders().find(o => String(o.id).toUpperCase() === id);
  if (!order) return res.status(404).json({ error: "Order not found." });

  // Public tracking exposes only the minimum needed to track an order.
  res.json({
    orderId: order.id,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt || null,
    status: order.status,
    quantity: order.print?.quantity || 1,
    material: order.print?.material || "Not specified",
    price: order.price == null ? null : Number(order.price),
    cancellationReason: order.status === "Cancelled" ? (order.cancellationReason || "") : ""
  });
});

app.post("/api/auth/password", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (password === ADMIN_PASSWORD && (!email || email === ADMIN_USERNAME.toLowerCase())) {
    return res.json({ success: true, role: "admin", token: ADMIN_PASSWORD });
  }
  res.status(401).json({ error: "Incorrect password." });
});

app.get("/api/admin/orders", (req, res) => {
  if (!adminOk(req)) return res.status(401).json({ error: "Unauthorized" });
  res.json(readOrders());
});

app.patch("/api/admin/orders/:id", (req, res) => {
  if (!adminOk(req)) return res.status(401).json({ error: "Unauthorized" });
  const allowed = ["New", "Reviewing", "Printing", "Ready", "Completed", "Cancelled"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: "Invalid status." });

  const orders = readOrders();
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  order.status = req.body.status;
  order.updatedAt = new Date().toISOString();
  writeOrders(orders);
  res.json({ success: true, order });
});

app.patch("/api/admin/orders/:id/cancellation-reason", (req, res) => {
  if (!adminOk(req)) return res.status(401).json({ error: "Unauthorized" });
  const reason = String(req.body.reason || "").trim();
  const orders = readOrders();
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  if (order.status !== "Cancelled") return res.status(400).json({ error: "Only cancelled orders can have a cancellation reason." });
  order.cancellationReason = reason;
  order.updatedAt = new Date().toISOString();
  writeOrders(orders);
  res.json({ success: true, order });
});

app.patch("/api/admin/orders/:id/price", (req, res) => {
  if (!adminOk(req)) return res.status(401).json({ error: "Unauthorized" });
  const price = req.body.price;
  if (price !== null && (price === "" || isNaN(Number(price)) || Number(price) < 0)) {
    return res.status(400).json({ error: "Invalid price." });
  }
  const orders = readOrders();
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found." });
  order.price = price === null || price === "" ? null : Number(price);
  order.updatedAt = new Date().toISOString();
  writeOrders(orders);
  res.json({ success: true, order });
});

app.get("/api/admin/orders/:id/file", (req, res) => {
  if (!adminOk(req)) return res.status(401).json({ error: "Unauthorized" });
  const order = readOrders().find(o => o.id === req.params.id);
  if (!order) return res.status(404).end();
  const file = path.join(UPLOAD_DIR, order.file.storedName);
  if (!fs.existsSync(file)) return res.status(404).end();
  res.download(file, order.file.originalName);
});

app.listen(PORT, () => {
  console.log(`3D Print Order Portal running at http://localhost:${PORT}`);
});
