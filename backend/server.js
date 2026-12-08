require("dotenv").config({
  path: require("node:path").resolve(__dirname, "..", ".env")
});

const path = require("node:path");
const express = require("express");
const db = require("./database");

const app = express();
const port = Number(process.env.PORT || 3000);
const frontendPath = path.resolve(__dirname, "..", "frontend");
const MAX_QUANTITY = 1_000_000_000;
const MAX_PRICE = 1_000_000_000;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));
app.use(express.static(frontendPath));

function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

function validateProduct(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Provide product details as a JSON object." };
  }

  const textFields = [
    ["product_id", "Product ID", 50],
    ["product_name", "Product name", 120],
    ["category", "Category", 80],
    ["supplier", "Supplier", 120]
  ];
  const product = {};

  for (const [field, label, maxLength] of textFields) {
    const value = body[field];
    if (typeof value !== "string" || !value.trim()) {
      return { error: `${label} is required.` };
    }

    product[field] = value.trim();
    if (product[field].length > maxLength) {
      return { error: `${label} must be ${maxLength} characters or fewer.` };
    }
  }

  if (!Number.isInteger(body.quantity) || body.quantity < 0 || body.quantity > MAX_QUANTITY) {
    return { error: `Quantity must be a whole number between 0 and ${MAX_QUANTITY}.` };
  }

  if (
    typeof body.price !== "number" ||
    !Number.isFinite(body.price) ||
    body.price < 0 ||
    body.price > MAX_PRICE ||
    Math.abs(body.price * 100 - Math.round(body.price * 100)) > 1e-7
  ) {
    return { error: `Price must be a number between 0 and ${MAX_PRICE}, with at most two decimal places.` };
  }

  product.quantity = body.quantity;
  product.price = body.price;
  return { product };
}

function getSummary() {
  return db.prepare(`
    SELECT
      COUNT(*) AS totalProducts,
      COALESCE(SUM(quantity), 0) AS totalQuantity,
      COALESCE(ROUND(SUM(quantity * price), 2), 0) AS totalStockValue,
      COALESCE(SUM(CASE WHEN quantity <= 5 THEN 1 ELSE 0 END), 0) AS lowStockProducts
    FROM products
  `).get();
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/products", (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";

  if (search.length > 120 || category.length > 80) {
    return sendError(res, 400, "Search and category filters exceed their allowed length.");
  }

  let query = "SELECT * FROM products";
  const conditions = [];
  const parameters = [];

  if (search) {
    conditions.push("(instr(lower(product_id), lower(?)) > 0 OR instr(lower(product_name), lower(?)) > 0)");
    parameters.push(search, search);
  }
  if (category) {
    conditions.push("category = ? COLLATE NOCASE");
    parameters.push(category);
  }
  if (conditions.length) {
    query += ` WHERE ${conditions.join(" AND ")}`;
  }
  query += " ORDER BY product_name COLLATE NOCASE, product_id COLLATE NOCASE";

  res.json(db.prepare(query).all(...parameters));
});

app.get("/api/products/:productId", (req, res) => {
  const product = db.prepare("SELECT * FROM products WHERE product_id = ?").get(req.params.productId);
  if (!product) {
    return sendError(res, 404, "Product not found.");
  }
  res.json(product);
});

app.post("/api/products", (req, res) => {
  const result = validateProduct(req.body);
  if (result.error) {
    return sendError(res, 400, result.error);
  }

  const existing = db.prepare("SELECT 1 FROM products WHERE product_id = ?").get(result.product.product_id);
  if (existing) {
    return sendError(res, 409, "A product with this Product ID already exists.");
  }

  db.prepare(`
    INSERT INTO products (product_id, product_name, category, quantity, price, supplier)
    VALUES (@product_id, @product_name, @category, @quantity, @price, @supplier)
  `).run(result.product);

  const product = db.prepare("SELECT * FROM products WHERE product_id = ?").get(result.product.product_id);
  res.status(201).json(product);
});

app.put("/api/products/:productId", (req, res) => {
  const result = validateProduct({
    ...req.body,
    product_id: req.params.productId
  });
  if (result.error) {
    return sendError(res, 400, result.error);
  }

  const update = db.prepare(`
    UPDATE products
    SET product_name = @product_name,
        category = @category,
        quantity = @quantity,
        price = @price,
        supplier = @supplier,
        updated_at = datetime('now')
    WHERE product_id = @product_id
  `).run(result.product);

  if (update.changes === 0) {
    return sendError(res, 404, "Product not found.");
  }

  res.json(db.prepare("SELECT * FROM products WHERE product_id = ?").get(req.params.productId));
});

app.delete("/api/products/:productId", (req, res) => {
  const result = db.prepare("DELETE FROM products WHERE product_id = ?").run(req.params.productId);
  if (result.changes === 0) {
    return sendError(res, 404, "Product not found.");
  }
  res.status(204).end();
});

app.get("/api/summary", (req, res) => {
  res.json(getSummary());
});

app.get("/api/stock-value", (req, res) => {
  res.json({ totalStockValue: getSummary().totalStockValue });
});

app.use("/api", (req, res) => {
  sendError(res, 404, "API endpoint not found.");
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return sendError(res, 400, "Request body must contain valid JSON.");
  }

  console.error("Request failed:", error);
  return sendError(res, 500, "An unexpected server error occurred.");
});

const server = app.listen(port, () => {
  console.log(`Inventory Management System is running at http://localhost:${port}`);
  console.log(`SQLite database: ${db.name}`);
});

let isShuttingDown = false;
function shutdown() {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  server.close((error) => {
    if (error) {
      console.error("Could not close the HTTP server cleanly:", error);
      process.exitCode = 1;
    }
    db.close();
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
