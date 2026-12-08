# Inventory Management System

A responsive inventory dashboard built with HTML, CSS, and vanilla JavaScript, backed by an Express REST API and a persistent SQLite database.

## Requirements

- Node.js 20 or newer
- npm (included with Node.js)

## Run in VS Code

1. Open this project folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Install dependencies:

   ```sh
   npm install
   ```

4. The included `.env` uses port `3000` and stores the database at `backend/data/inventory.db`. Adjust either value if needed.
5. Start the server:

   ```sh
   npm run dev
   ```

   For a normal production-style start, use `npm start`.

6. Open [http://localhost:3000](http://localhost:3000) in your browser. The Express server serves the frontend and API from the same origin.
7. Press **Ctrl+C** in the terminal to stop the server. Your inventory remains in the SQLite database after restart.

## Features

- Dashboard with product count, total units, inventory value, category breakdown, and low-stock watch.
- Create, search, update, and delete products. Product IDs are unique without regard to letter case.
- Product search matches Product ID or Product Name; category filtering can be combined with search.
- Quantity and price validation on both the browser and server.
- Confirmation before a product is permanently deleted.
- Responsive navigation, accessible form labels, and success/error notifications.

## REST API

All endpoints return JSON except a successful delete, which returns `204 No Content`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check server availability |
| `GET` | `/api/products` | List all products |
| `GET` | `/api/products?search=keyboard` | Search Product ID or Product Name |
| `GET` | `/api/products?category=Electronics` | Filter by category |
| `GET` | `/api/products/:productId` | Get one product |
| `POST` | `/api/products` | Add a product |
| `PUT` | `/api/products/:productId` | Update product details and quantity |
| `DELETE` | `/api/products/:productId` | Delete a product |
| `GET` | `/api/summary` | Get product count, quantity, stock value, and low-stock count |
| `GET` | `/api/stock-value` | Get total stock value |

Example request body for adding or updating a product:

```json
{
  "product_id": "PRD-1001",
  "product_name": "Wireless Keyboard",
  "category": "Electronics",
  "quantity": 24,
  "price": 49.99,
  "supplier": "Northstar Supply"
}
```

The database table is created automatically at startup. Set `DATABASE_PATH` in `.env` to change its location. The `.env` file and SQLite database are excluded from Git.
