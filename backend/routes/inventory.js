const express = require('express');
const db = require('../database');

const router = express.Router();

const selectProducts = db.prepare(`
  SELECT
    product_id AS productId,
    product_name AS productName,
    category,
    quantity,
    price,
    supplier
  FROM products
`);

const selectProductById = db.prepare(`
  SELECT
    product_id AS productId,
    product_name AS productName,
    category,
    quantity,
    price,
    supplier
  FROM products
  WHERE product_id = ?
`);

function requiredText(value, fieldName, maxLength) {
  if (typeof value !== 'string' || value.trim() === '') {
    return `${fieldName} is required.`;
  }
  if (value.trim().length > maxLength) {
    return `${fieldName} must be ${maxLength} characters or fewer.`;
  }
  return null;
}

function validQuantity(value) {
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && value.trim() === '')) {
    return false;
  }
  return Number.isSafeInteger(Number(value)) && Number(value) >= 0;
}

function validPrice(value) {
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && value.trim() === '')) {
    return false;
  }
  return Number.isFinite(Number(value)) && Number(value) >= 0;
}

router.get('/', (req, res) => {
  const products = selectProducts.all();
  res.json({
    products,
    message: products.length === 0 ? 'No Products Found' : 'Products retrieved successfully.'
  });
});

router.post('/', (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object containing product details.' });
  }

  const { productId, productName, category, quantity, price, supplier } = req.body;
  const validationErrors = [
    requiredText(productId, 'Product ID', 80),
    requiredText(productName, 'Product Name', 120),
    requiredText(category, 'Category', 80),
    requiredText(supplier, 'Supplier', 120),
    validQuantity(quantity) ? null : 'Quantity must be a non-negative whole number.',
    validPrice(price) ? null : 'Price must be a non-negative number.'
  ].filter(Boolean);

  if (validationErrors.length > 0) {
    return res.status(400).json({ error: validationErrors.join(' ') });
  }

  try {
    const result = db.prepare(`
      INSERT INTO products (product_id, product_name, category, quantity, price, supplier)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      productId.trim(),
      productName.trim(),
      category.trim(),
      Number(quantity),
      Number(price),
      supplier.trim()
    );
    const product = selectProductById.get(productId.trim());
    return res.status(201).json({ message: 'Product Added Successfully', product, changes: result.changes });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY' || error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Product ID already exists.' });
    }
    return next(error);
  }
});

router.get('/total-stock-value', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (count === 0) {
    return res.json({ totalStockValue: 0, message: 'No Products Found' });
  }
  const totalStockValue = db.prepare(
    'SELECT SUM(quantity * price) AS totalStockValue FROM products'
  ).get().totalStockValue;
  return res.json({ totalStockValue, message: 'Total Stock Value calculated successfully.' });
});

router.get('/:productId', (req, res) => {
  const product = selectProductById.get(req.params.productId);
  if (!product) {
    return res.status(404).json({ error: 'Product Not Found' });
  }
  return res.json({ product });
});

router.put('/:productId', (req, res, next) => {
  const productId = req.params.productId.trim();
  const existingProduct = selectProductById.get(productId);
  if (!existingProduct) {
    return res.status(404).json({ error: 'Product Not Found' });
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object containing product details.' });
  }

  const { productName, category, quantity, price, supplier } = req.body;
  const validationErrors = [
    requiredText(productName, 'Product Name', 120),
    requiredText(category, 'Category', 80),
    requiredText(supplier, 'Supplier', 120),
    validQuantity(quantity) ? null : 'Quantity must be a non-negative whole number.',
    validPrice(price) ? null : 'Price must be a non-negative number.'
  ].filter(Boolean);

  if (validationErrors.length > 0) {
    return res.status(400).json({ error: validationErrors.join(' ') });
  }

  try {
    const result = db.prepare(`
      UPDATE products
      SET product_name = ?, category = ?, quantity = ?, price = ?, supplier = ?
      WHERE product_id = ?
    `).run(
      productName.trim(),
      category.trim(),
      Number(quantity),
      Number(price),
      supplier.trim(),
      productId
    );
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product Not Found' });
    }
    const product = selectProductById.get(productId);
    return res.json({ message: 'Product Updated Successfully', product });
  } catch (error) {
    return next(error);
  }
});

router.delete('/:productId', (req, res, next) => {
  try {
    const result = db.prepare('DELETE FROM products WHERE product_id = ?').run(req.params.productId);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product Not Found' });
    }
    return res.json({ message: 'Product Deleted Successfully' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
