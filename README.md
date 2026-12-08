# Inventory Management System

A static, responsive inventory dashboard built with HTML, CSS, and vanilla JavaScript. The website stores product data in the browser's `localStorage`; it does not call the Express API or require Node.js to run.

## Run locally

1. Open this repository in VS Code.
2. Open `frontend/index.html` with the VS Code **Live Server** extension, or publish the `frontend/` directory to a static web host.
3. Use the dashboard to add, search, update, and delete products.

No dependency installation, backend server, or database setup is needed for the static website.

## Publish with GitHub Pages

1. Push the repository to GitHub. The deployment workflow runs on pushes to `main` or `master`.
2. In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**.
3. Open the **Actions** tab and wait for **Deploy static inventory website to GitHub Pages** to complete successfully.
4. Open the Pages URL shown in the deployment job. For a repository named `inventory-management-system`, the URL format is `https://<username>.github.io/inventory-management-system/`.

The workflow publishes the `frontend/` directory, where `index.html` and its relative CSS and JavaScript files are located. No build step is required.

## Features

- Add products with Product ID, name, category, quantity, unit price, and supplier.
- Search by Product ID or Product Name; edit product details and stock quantity.
- Delete products after confirmation.
- Dashboard totals for product count, total units, and inventory value (`quantity × price`).
- Required-field, quantity, price, and duplicate Product ID validation.
- Responsive navigation, a searchable product table, and success/error notifications.

## Browser storage

Products are saved under `inventory-management-products-v1` in `localStorage`. Data remains available after refreshing or reopening the site in the same browser profile and origin. It is not shared between users or browsers, and clearing site data removes it. `localhost`, a local file, and the published GitHub Pages URL have separate storage.

The repository's `backend/` directory is not included in the Pages deployment and is not used by this static website.
