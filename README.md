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

## Deploy the frontend to GitHub Pages

The frontend is a static site and can be deployed to GitHub Pages. The workflow in `.github/workflows/pages.yml` publishes the contents of `frontend/` when changes are pushed to `main` (or when manually run from the Actions tab). In the repository settings, set **Pages > Build and deployment > Source** to **GitHub Actions**.

The HTML loads `style.css`, `config.js`, and `script.js` using relative paths, so they work under the project URL `https://ramyakannan476.github.io/ims/`. The deployment workflow writes the frontend API configuration from the `INVENTORY_API_URL` Actions repository variable. Set that variable to the backend's full HTTPS API URL, including `/api/inventory` (for example, `https://your-backend.example.com/api/inventory`). Until it is set, the UI loads but reports that its API is not configured. Do not use a `localhost` URL for the deployed site.

## Deploy the Express and SQLite backend

GitHub Pages cannot run Node.js or SQLite. Deploy `backend/` separately to a Node.js host that supports a persistent disk/volume, then configure:

- Build command: `npm install`
- Start command: `npm start`
- `CORS_ORIGIN`: `https://ramyakannan476.github.io`
- `DATABASE_PATH`: an absolute path on the host's persistent disk, such as `/var/data/inventory.db`
- `PORT`: use the port supplied by the host (the app defaults to `3000` locally)

The backend uses the existing SQLite schema and creates the database at `DATABASE_PATH` if needed. If migrating existing inventory, securely copy the existing `backend/inventory.db` to that persistent location before starting the service; do not commit database files. Once the backend is online, set the repository Actions variable `INVENTORY_API_URL` to `https://<backend-host>/api/inventory`, then push or manually rerun the Pages workflow.

SQLite is suitable for a single backend instance with persistent storage. Do not run multiple app instances against a local SQLite file; for that scale, migrate to a managed database.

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
