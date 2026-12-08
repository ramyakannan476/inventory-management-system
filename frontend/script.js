const configuredApiUrl = (window.INVENTORY_API_BASE_URL || '').trim().replace(/\/+$/, '');
const isGitHubPages = window.location.hostname.endsWith('github.io');
const API_URL = configuredApiUrl || (isGitHubPages ? null : '/api/inventory');

const elements = {
  addForm: document.querySelector('#add-form'),
  updateForm: document.querySelector('#update-form'),
  searchForm: document.querySelector('#search-form'),
  deleteForm: document.querySelector('#delete-form'),
  tableBody: document.querySelector('#products-table-body'),
  globalMessage: document.querySelector('#global-message'),
  productCount: document.querySelector('#product-count'),
  unitCount: document.querySelector('#unit-count'),
  dashboardStockValue: document.querySelector('#dashboard-stock-value'),
  searchResult: document.querySelector('#search-result'),
  stockValueResult: document.querySelector('#stock-value-result'),
  updateFields: document.querySelector('#update-fields'),
  updateMessage: document.querySelector('#update-message'),
  addFormMessage: document.querySelector('#add-form-message'),
  productPreviewName: document.querySelector('#product-preview-name'),
  productPreviewCategory: document.querySelector('#product-preview-category'),
  productPreviewPrice: document.querySelector('#product-preview-price'),
  productPreviewQuantity: document.querySelector('#product-preview-quantity'),
  productPreviewValue: document.querySelector('#product-preview-value')
};

function showMessage(message, isError = false) {
  elements.globalMessage.textContent = message;
  elements.globalMessage.classList.toggle('error', isError);
  elements.globalMessage.hidden = false;
  window.clearTimeout(showMessage.timeoutId);
  showMessage.timeoutId = window.setTimeout(() => {
    elements.globalMessage.hidden = true;
  }, 5000);
}

function showInlineMessage(container, message, isError = false) {
  container.replaceChildren();
  const notice = document.createElement('p');
  notice.className = `inline-notice${isError ? ' error' : ''}`;
  notice.textContent = message;
  container.append(notice);
}

async function request(path = '', options = {}) {
  if (!API_URL) {
    throw new Error('The Inventory API is not configured for GitHub Pages. Deploy the backend and set the repository Actions variable INVENTORY_API_URL to its HTTPS API URL ending in /api/inventory.');
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    });
  } catch (error) {
    if (error instanceof TypeError) {
      if (isGitHubPages) {
        throw new Error('Cannot reach the configured Inventory API. Check that the backend is online, uses HTTPS, and allows this site in its CORS_ORIGIN setting.');
      }
      throw new Error('Cannot connect to the inventory API. Start the backend with "npm start" from the backend folder, then reload this page.');
    }
    throw error;
  }

  const contentType = response.headers.get('content-type') || '';
  const responseBody = contentType.includes('application/json')
    ? await response.json()
    : { error: `The server returned an unexpected response (HTTP ${response.status}).` };
  if (!response.ok) {
    throw new Error(responseBody.error || `The request failed (HTTP ${response.status}).`);
  }
  return responseBody;
}

function formatNumber(value) {
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function appendCell(row, value) {
  const cell = document.createElement('td');
  cell.textContent = value;
  row.append(cell);
}

function renderProducts(products) {
  elements.tableBody.replaceChildren();
  if (products.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.className = 'empty-state';
    cell.colSpan = 6;
    cell.textContent = 'No Products Found';
    row.append(cell);
    elements.tableBody.append(row);
    elements.productCount.textContent = '0';
    elements.unitCount.textContent = '0';
    return;
  }

  let totalUnits = 0;
  for (const product of products) {
    totalUnits += product.quantity;
    const row = document.createElement('tr');
    appendCell(row, product.productId);
    appendCell(row, product.productName);
    appendCell(row, product.category);
    appendCell(row, formatNumber(product.quantity));
    appendCell(row, formatNumber(product.price));
    appendCell(row, product.supplier);
    elements.tableBody.append(row);
  }
  elements.productCount.textContent = formatNumber(products.length);
  elements.unitCount.textContent = formatNumber(totalUnits);
}

async function refreshProducts() {
  const { products } = await request();
  renderProducts(products);
  return products;
}

async function refreshStockValue() {
  const result = await request('/total-stock-value');
  const value = formatNumber(result.totalStockValue);
  elements.stockValueResult.textContent = value;
  elements.dashboardStockValue.textContent = value;
  return result;
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function showAddFormMessage(message, isError = false) {
  elements.addFormMessage.textContent = message;
  elements.addFormMessage.classList.toggle('error', isError);
  elements.addFormMessage.setAttribute('role', isError ? 'alert' : 'status');
  elements.addFormMessage.setAttribute('aria-live', isError ? 'assertive' : 'polite');
  elements.addFormMessage.hidden = false;
}

function updateProductPreview() {
  const values = formValues(elements.addForm);
  const productName = values.productName.trim();
  const category = values.category.trim();
  const price = Number(values.price);
  const quantity = Number(values.quantity);

  elements.productPreviewName.textContent = productName || 'Your product name';
  elements.productPreviewCategory.textContent = category || 'Category will appear here';
  elements.productPreviewPrice.textContent = formatNumber(Number.isFinite(price) ? price : 0);
  elements.productPreviewQuantity.textContent = formatNumber(Number.isFinite(quantity) ? quantity : 0);
  elements.productPreviewValue.textContent = formatNumber(
    (Number.isFinite(price) ? price : 0) * (Number.isFinite(quantity) ? quantity : 0)
  );
}

elements.addForm.querySelectorAll('input[type="text"][required]').forEach((input) => {
  input.addEventListener('input', () => {
    input.setCustomValidity(input.value.trim() ? '' : 'Please enter a value.');
  });
});
elements.addForm.addEventListener('input', updateProductPreview);

elements.addForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = event.submitter;
  const addAnother = submitButton && submitButton.value === 'add-another';
  const submitButtons = elements.addForm.querySelectorAll('button[type="submit"]');
  const values = formValues(elements.addForm);
  const product = {
    productId: values.productId.trim(),
    productName: values.productName.trim(),
    category: values.category.trim(),
    quantity: Number(values.quantity),
    price: Number(values.price),
    supplier: values.supplier.trim()
  };

  submitButtons.forEach((button) => { button.disabled = true; });
  elements.addForm.setAttribute('aria-busy', 'true');
  elements.addFormMessage.hidden = true;
  try {
    const result = await request('', {
      method: 'POST',
      body: JSON.stringify(product)
    });
    elements.addForm.reset();
    updateProductPreview();

    try {
      await Promise.all([refreshProducts(), refreshStockValue()]);
    } catch (error) {
      showAddFormMessage(`Product saved, but the inventory summary could not refresh: ${error.message}`, true);
      return;
    }

    if (addAnother) {
      showAddFormMessage(result.message);
      elements.addForm.elements.productName.focus();
    } else {
      showMessage(result.message);
      window.location.hash = '#products';
    }
  } catch (error) {
    showAddFormMessage(error.message, true);
  } finally {
    submitButtons.forEach((button) => { button.disabled = false; });
    elements.addForm.removeAttribute('aria-busy');
  }
});

document.querySelector('#refresh-products').addEventListener('click', async () => {
  try {
    await refreshProducts();
    showMessage('Product list refreshed.');
  } catch (error) {
    showMessage(error.message, true);
  }
});

elements.searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const productId = elements.searchForm.elements.productId.value.trim();
  elements.searchResult.replaceChildren();
  try {
    const { product } = await request(`/${encodeURIComponent(productId)}`);
    const card = document.createElement('div');
    card.className = 'result-card';
    const fields = [
      ['Product ID', product.productId],
      ['Product Name', product.productName],
      ['Category', product.category],
      ['Quantity', formatNumber(product.quantity)],
      ['Price', formatNumber(product.price)],
      ['Supplier', product.supplier]
    ];
    for (const [label, value] of fields) {
      const item = document.createElement('div');
      item.className = 'result-item';
      const labelElement = document.createElement('span');
      labelElement.textContent = label;
      const valueElement = document.createElement('span');
      valueElement.textContent = value;
      item.append(labelElement, valueElement);
      card.append(item);
    }
    elements.searchResult.append(card);
  } catch (error) {
    showInlineMessage(elements.searchResult, error.message, true);
  }
});

let loadedUpdateProductId = null;

elements.updateForm.elements.productId.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    document.querySelector('#load-update-product').click();
  }
});

document.querySelector('#load-update-product').addEventListener('click', async () => {
  const productIdInput = elements.updateForm.elements.productId;
  const productId = productIdInput.value.trim();
  if (!productId) {
    productIdInput.reportValidity();
    return;
  }

  const loadButton = document.querySelector('#load-update-product');
  loadButton.disabled = true;
  elements.updateFields.disabled = true;
  elements.updateFields.hidden = true;
  loadedUpdateProductId = null;
  elements.updateMessage.replaceChildren();

  try {
    const { product } = await request(`/${encodeURIComponent(productId)}`);
    for (const field of ['productName', 'category', 'quantity', 'price', 'supplier']) {
      elements.updateForm.elements[field].value = product[field];
    }
    productIdInput.value = product.productId;
    productIdInput.readOnly = true;
    loadedUpdateProductId = product.productId;
    elements.updateFields.disabled = false;
    elements.updateFields.hidden = false;
    showInlineMessage(elements.updateMessage, 'Product details loaded.');
  } catch (error) {
    productIdInput.readOnly = false;
    showInlineMessage(elements.updateMessage, error.message, true);
  } finally {
    loadButton.disabled = false;
  }
});

document.querySelector('#change-update-product').addEventListener('click', () => {
  elements.updateForm.reset();
  elements.updateFields.disabled = true;
  elements.updateFields.hidden = true;
  elements.updateForm.elements.productId.readOnly = false;
  loadedUpdateProductId = null;
  elements.updateMessage.replaceChildren();
  elements.updateForm.elements.productId.focus();
});

elements.updateForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!loadedUpdateProductId) {
    showInlineMessage(elements.updateMessage, 'Load an existing product before updating.', true);
    return;
  }

  const values = formValues(elements.updateForm);
  try {
    const result = await request(`/${encodeURIComponent(loadedUpdateProductId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        productName: values.productName,
        category: values.category,
        quantity: values.quantity,
        price: values.price,
        supplier: values.supplier
      })
    });
    elements.updateForm.reset();
    elements.updateForm.elements.productId.readOnly = false;
    elements.updateFields.disabled = true;
    elements.updateFields.hidden = true;
    loadedUpdateProductId = null;
    elements.updateMessage.replaceChildren();
    showMessage(result.message);
    await refreshProducts();
    await refreshStockValue();
  } catch (error) {
    showInlineMessage(elements.updateMessage, error.message, true);
  }
});

elements.deleteForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const productId = elements.deleteForm.elements.productId.value.trim();
  if (!window.confirm(`Delete product "${productId}"? This action cannot be undone.`)) {
    return;
  }
  try {
    const result = await request(`/${encodeURIComponent(productId)}`, { method: 'DELETE' });
    elements.deleteForm.reset();
    showMessage(result.message);
    await refreshProducts();
    await refreshStockValue();
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelector('#calculate-value').addEventListener('click', async () => {
  try {
    const result = await refreshStockValue();
    showMessage(result.message);
  } catch (error) {
    showMessage(error.message, true);
  }
});

document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.nav-link').forEach((item) => item.classList.remove('active'));
    link.classList.add('active');
  });
});

async function initializeDashboard() {
  try {
    await refreshProducts();
    await refreshStockValue();
  } catch (error) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.className = 'empty-state';
    cell.colSpan = 6;
    cell.textContent = 'Unable to load products.';
    row.append(cell);
    elements.tableBody.replaceChildren(row);
    elements.productCount.textContent = '—';
    elements.unitCount.textContent = '—';
    showMessage(error.message, true);
  }
}

initializeDashboard();
