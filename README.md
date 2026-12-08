# Inventory Management System

A static, responsive inventory dashboard built with HTML, CSS, and vanilla JavaScript. Product data is saved in browser `localStorage`; the website does not require the Express API or a Node.js server.

## Run locally

Open the repository-root `index.html` directly in a browser, or use VS Code Live Server to serve the repository root. Add, search, update, and delete products from the dashboard.

## Publish with GitHub Pages

1. Push the repository to GitHub on the `main` branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then click **Save**.
5. After GitHub finishes publishing, open the Pages URL. For a repository named `inventory-management-system`, the URL format is `https://<username>.github.io/inventory-management-system/`.

The site files (`index.html`, `script.js`, and `style.css`) are in the repository root. The workflow at `.github/workflows/deploy-pages.yml` checks that the root publishing files are present; GitHub Pages itself serves the `main` branch root selected in repository settings.

## Features

- Add products with Product ID, name, category, quantity, unit price, and supplier.
- Search by Product ID or Product Name; edit product details and stock quantity.
- Delete products after confirmation.
- Dashboard totals for product count, total units, and inventory value (`quantity × price`).
- Required-field, quantity, price, and duplicate Product ID validation.
- Responsive navigation, a searchable product table, and success/error notifications.

## Browser storage

Products are saved under `inventory-management-products-v1` in `localStorage`. Data remains available after refreshing or reopening the site in the same browser profile and origin. It is not shared between users or browsers, and clearing site data removes it. A local file, `localhost`, and the published GitHub Pages URL have separate storage.

The `backend/` directory is unchanged and is not required or used by the GitHub Pages website.
