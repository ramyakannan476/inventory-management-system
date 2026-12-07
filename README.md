# Inventory Management System

A web-based inventory application built with HTML, CSS, JavaScript, Node.js, Express, and SQLite.

## Technologies

- HTML5, CSS3, and browser JavaScript
- Node.js and Express.js REST API
- SQLite database using `better-sqlite3`

## Requirements

- Node.js and npm
- Visual Studio Code (optional)

## Run the application

1. Open a terminal in the project root.

2. Install the workspace dependencies:

   ```powershell
   npm install
   ```

3. Start the server:

   ```powershell
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000) in a browser.

The SQLite database is created automatically as `backend/inventory.db` when the server starts. Database files are local data and are intentionally excluded from Git.

## Inventory operations

- Add a product with a unique Product ID
- Display all products
- Search for a product by ID
- Load and update a product's name, category, quantity, price, and supplier by ID
- Delete a product by ID
- Calculate total stock value as quantity multiplied by price

## Project structure

```text
frontend/
  index.html
  style.css
  script.js
backend/
  server.js
  database.js
  package.json
  package-lock.json
  routes/
    inventory.js
package.json
package-lock.json
README.md
.gitignore
```
