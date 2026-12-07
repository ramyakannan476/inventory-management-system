const path = require('path');
const express = require('express');
const inventoryRouter = require('./routes/inventory');

const app = express();
const PORT = process.env.PORT || 3000;
const frontendPath = path.join(__dirname, '..', 'frontend');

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
