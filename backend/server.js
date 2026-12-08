const path = require('path');
const express = require('express');
const inventoryRouter = require('./routes/inventory');

const app = express();
const PORT = process.env.PORT || 3000;
const frontendPath = path.join(__dirname, '..', 'frontend');
const allowedOrigins = new Set(
  (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.use('/api', (req, res, next) => {
  const origin = req.get('Origin');
  if (!origin) {
    return next();
  }
  if (!allowedOrigins.has(origin)) {
    if (req.method === 'OPTIONS') {
      return res.status(403).json({ error: 'Origin is not allowed.' });
    }
    return next();
  }

  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  return next();
});

app.use(express.json({ limit: '20kb' }));
app.use('/api/inventory', inventoryRouter);
app.use(express.static(frontendPath));

app.get('/', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) {
    return next(error);
  }
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Request body must contain valid JSON.' });
  }
  const message = process.env.NODE_ENV === 'production'
    ? 'An unexpected server error occurred.'
    : error.message || 'An unexpected server error occurred.';
  return res.status(500).json({ error: message });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Inventory Management System running at http://localhost:${PORT}`);
  });
}

module.exports = app;
