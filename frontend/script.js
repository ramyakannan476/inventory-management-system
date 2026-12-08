const STORAGE_KEY = "inventory-management-products-v1";
const MAX_QUANTITY = 1_000_000_000;
const MAX_PRICE = 1_000_000_000;

const state = {
  products: [],
  editingProductId: null,
  storageReady: true
};

const elements = {
  form: document.querySelector("#product-form"),
  formTitle: document.querySelector("#form-title"),
  formDescription: document.querySelector("#form-description"),
  formError: document.querySelector("#form-error"),
  saveButton: document.querySelector("#save-product"),
  clearButton: document.querySelector("#clear-form"),
  cancelEditButton: document.querySelector("#cancel-edit"),
  search: document.querySelector("#product-search"),
  productsBody: document.querySelector("#products-table-body"),
  productsEmpty: document.querySelector("#products-empty"),
  emptyTitle: document.querySelector("#empty-title"),
  emptyDescription: document.querySelector("#empty-description"),
  resultCount: document.querySelector("#result-count"),
  totalProducts: document.querySelector("#total-products"),
  totalQuantity: document.querySelector("#total-quantity"),
  totalValue: document.querySelector("#total-value"),
  summaryProductCount: document.querySelector("#summary-product-count"),
  summaryQuantity: document.querySelector("#summary-quantity"),
  summaryStockValue: document.querySelector("#summary-stock-value"),
  sidebarProductCount: document.querySelector("#sidebar-product-count"),
  toastRegion: document.querySelector("#toast-region"),
  sidebar: document.querySelector("#sidebar"),
  sidebarScrim: document.querySelector("#sidebar-scrim"),
  mobileMenuButton: document.querySelector("#mobile-menu-button")
};

const currencyFormatter = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2
});
const numberFormatter = new Intl.NumberFormat();
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric"
});

function isValidProduct(product) {
  return product !== null
    && typeof product === "object"
    && typeof product.product_id === "string"
    && Boolean(product.product_id.trim())
    && typeof product.product_name === "string"
    && Boolean(product.product_name.trim())
    && typeof product.category === "string"
    && Boolean(product.category.trim())
    && typeof product.supplier === "string"
    && Boolean(product.supplier.trim())
    && Number.isSafeInteger(product.quantity)
    && product.quantity >= 0
    && Number.isFinite(product.price)
    && product.price >= 0;
}

function readProducts() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    return [];
  }

  let products;
  try {
    products = JSON.parse(saved);
  } catch {
    throw new Error("Saved inventory data is unreadable. It has been left unchanged.");
  }

  if (!Array.isArray(products) || !products.every(isValidProduct)) {
    throw new Error("Saved inventory data is invalid. It has been left unchanged.");
  }
  return products;
}

function saveProducts(products) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch (error) {
    if (error instanceof DOMException && error.name === "QuotaExceededError") {
      throw new Error("Browser storage is full. Remove some data or free storage space, then try again.");
    }
    throw new Error("Could not save inventory data. Check that browser storage is enabled.");
  }

  state.products = products;
  renderInventory();
}

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function renderSummary() {
  const totalQuantity = state.products.reduce((sum, product) => sum + product.quantity, 0);
  const totalValue = state.products.reduce((sum, product) => sum + product.quantity * product.price, 0);
  const productCount = state.products.length;

  elements.totalProducts.textContent = numberFormatter.format(productCount);
  elements.totalQuantity.textContent = numberFormatter.format(totalQuantity);
  elements.totalValue.textContent = formatCurrency(totalValue);
  elements.summaryProductCount.textContent = numberFormatter.format(productCount);
  elements.summaryQuantity.textContent = numberFormatter.format(totalQuantity);
  elements.summaryStockValue.textContent = formatCurrency(totalValue);
  elements.sidebarProductCount.textContent = numberFormatter.format(productCount);
}

function appendCell(row, value, className = "") {
  const cell = document.createElement("td");
  cell.textContent = value;
  if (className) {
    cell.className = className;
  }
  row.append(cell);
  return cell;
}

function renderProductRows() {
  const query = elements.search.value.trim().toLowerCase();
  const products = state.products.filter((product) => (
    product.product_id.toLowerCase().includes(query)
    || product.product_name.toLowerCase().includes(query)
  ));

  elements.productsBody.replaceChildren();
  elements.resultCount.textContent = `${products.length} ${products.length === 1 ? "product" : "products"}`;

  if (products.length === 0) {
    const hasSearch = Boolean(query);
    elements.productsEmpty.hidden = false;
    elements.emptyTitle.textContent = hasSearch ? "No matching products" : "No products yet";
    elements.emptyDescription.textContent = hasSearch
      ? "Try another Product ID or product name."
      : "Add a product to start building your inventory records.";
    return;
  }

  elements.productsEmpty.hidden = true;
  for (const product of products) {
    const row = document.createElement("tr");
    appendCell(row, product.product_id, "id-code");
    appendCell(row, product.product_name, "product-name-cell");
    appendCell(row, product.category, "table-muted");
    const quantity = appendCell(row, numberFormatter.format(product.quantity), "table-number");
    if (product.quantity <= 5) {
      quantity.classList.add("low-quantity");
    }
    appendCell(row, formatCurrency(product.price), "table-muted");
    appendCell(row, formatCurrency(product.quantity * product.price), "table-number");
    appendCell(row, product.supplier, "table-muted");

    const actions = document.createElement("div");
    actions.className = "action-group";
    const edit = document.createElement("button");
    edit.className = "row-action";
    edit.type = "button";
    edit.setAttribute("aria-label", `Edit ${product.product_name}`);
    edit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.2-.9L19 8.3 15.7 5 4.9 15.8z"/></svg><span>Edit</span>';
    edit.addEventListener("click", () => beginEdit(product));

    const remove = document.createElement("button");
    remove.className = "row-action delete";
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete ${product.product_name}`);
    remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg><span>Delete</span>';
    remove.addEventListener("click", () => deleteProduct(product));

    actions.append(edit, remove);
    const actionCell = document.createElement("td");
    actionCell.append(actions);
    row.append(actionCell);
    elements.productsBody.append(row);
  }
}

function renderInventory() {
  renderSummary();
  renderProductRows();
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast${type === "error" ? " toast-error" : ""}`;
  const mark = document.createElement("span");
  mark.className = "toast-mark";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = type === "error" ? "!" : "✓";
  const text = document.createElement("span");
  text.className = "toast-message";
  text.textContent = message;
  toast.append(mark, text);
  elements.toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

function setFormError(message) {
  elements.formError.textContent = message;
  elements.formError.hidden = !message;
}

function resetForm() {
  elements.form.reset();
  elements.form.elements.product_id.disabled = false;
  state.editingProductId = null;
  elements.formTitle.textContent = "Add New Product";
  elements.formDescription.textContent = "Enter product details to add an item to your inventory.";
  elements.saveButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h12l3 3v13H4V4z"/><path d="M8 4v6h8V4m-8 16v-6h8v6"/></svg>Save Product';
  elements.cancelEditButton.hidden = true;
  setFormError("");
}

function beginEdit(product) {
  state.editingProductId = product.product_id;
  elements.form.elements.product_id.value = product.product_id;
  elements.form.elements.product_id.disabled = true;
  elements.form.elements.product_name.value = product.product_name;
  elements.form.elements.category.value = product.category;
  elements.form.elements.supplier.value = product.supplier;
  elements.form.elements.quantity.value = product.quantity;
  elements.form.elements.price.value = product.price;
  elements.formTitle.textContent = "Update Product";
  elements.formDescription.textContent = "Edit product details or adjust the available stock quantity.";
  elements.saveButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7 10 17l-5-5"/></svg>Update Product';
  elements.cancelEditButton.hidden = false;
  setFormError("");
  document.querySelector("#product-form-section").scrollIntoView({ behavior: "smooth", block: "start" });
  elements.form.elements.product_name.focus({ preventScroll: true });
}

function readFormProduct() {
  const formData = new FormData(elements.form);
  if (!String(formData.get("quantity") || "").trim()) {
    throw new Error("Quantity is required.");
  }
  if (!String(formData.get("price") || "").trim()) {
    throw new Error("Unit Price is required.");
  }

  const product = {
    product_id: state.editingProductId || String(formData.get("product_id")).trim(),
    product_name: String(formData.get("product_name")).trim(),
    category: String(formData.get("category")).trim(),
    quantity: Number(formData.get("quantity")),
    price: Number(formData.get("price")),
    supplier: String(formData.get("supplier")).trim()
  };

  const requiredFields = [
    ["product_id", "Product ID"],
    ["product_name", "Product Name"],
    ["category", "Category"],
    ["supplier", "Supplier"]
  ];
  for (const [field, label] of requiredFields) {
    if (!product[field]) {
      throw new Error(`${label} is required.`);
    }
  }
  if (product.product_id.length > 50 || product.product_name.length > 120
    || product.category.length > 80 || product.supplier.length > 120) {
    throw new Error("One or more text fields exceed the allowed length.");
  }
  if (!Number.isSafeInteger(product.quantity) || product.quantity < 0 || product.quantity > MAX_QUANTITY) {
    throw new Error(`Quantity must be a whole number between 0 and ${numberFormatter.format(MAX_QUANTITY)}.`);
  }
  if (
    !Number.isFinite(product.price)
    || product.price < 0
    || product.price > MAX_PRICE
    || Math.abs(product.price * 100 - Math.round(product.price * 100)) > 1e-7
  ) {
    throw new Error("Price must be valid and have no more than two decimal places.");
  }
  return product;
}

function saveProduct(event) {
  event.preventDefault();
  if (!state.storageReady) {
    showToast("Browser storage is unavailable. Inventory changes are disabled.", "error");
    return;
  }

  try {
    const product = readFormProduct();
    const isEditing = state.editingProductId !== null;
    const duplicate = state.products.some((item) => (
      item.product_id.toLowerCase() === product.product_id.toLowerCase()
      && item.product_id.toLowerCase() !== String(state.editingProductId || "").toLowerCase()
    ));
    if (duplicate) {
      throw new Error("A product with this Product ID already exists.");
    }

    const updatedProducts = isEditing
      ? state.products.map((item) => item.product_id === state.editingProductId ? product : item)
      : [...state.products, product];
    saveProducts(updatedProducts);
    resetForm();
    showToast(isEditing ? "Product updated successfully." : "Product added successfully.");
  } catch (error) {
    setFormError(error.message);
    showToast(error.message, "error");
  }
}

function deleteProduct(product) {
  const confirmed = window.confirm(`Delete "${product.product_name}" (${product.product_id})? This action cannot be undone.`);
  if (!confirmed) {
    return;
  }

  try {
    saveProducts(state.products.filter((item) => item.product_id !== product.product_id));
    if (state.editingProductId === product.product_id) {
      resetForm();
    }
    showToast(`${product.product_name} was deleted.`);
  } catch (error) {
    showToast(error.message, "error");
  }
}

function setStorageUnavailable(error) {
  state.storageReady = false;
  elements.saveButton.disabled = true;
  elements.clearButton.disabled = true;
  elements.search.disabled = true;
  showToast(`${error.message} Editing is disabled to protect your data.`, "error");
}

function closeMobileMenu() {
  elements.sidebar.classList.remove("is-open");
  elements.sidebarScrim.classList.remove("is-visible");
  elements.mobileMenuButton.setAttribute("aria-expanded", "false");
}

elements.form.addEventListener("submit", saveProduct);
elements.clearButton.addEventListener("click", () => {
  resetForm();
  elements.form.elements.product_id.focus();
});
elements.cancelEditButton.addEventListener("click", resetForm);
elements.search.addEventListener("input", renderProductRows);

document.querySelectorAll("[data-nav-target]").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll("[data-nav-target]").forEach((item) => {
      item.classList.toggle("is-active", item === link);
    });
    closeMobileMenu();
  });
});

elements.mobileMenuButton.addEventListener("click", () => {
  const isOpen = elements.sidebar.classList.toggle("is-open");
  elements.sidebarScrim.classList.toggle("is-visible", isOpen);
  elements.mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
});
elements.sidebarScrim.addEventListener("click", closeMobileMenu);
window.addEventListener("resize", () => {
  if (window.innerWidth > 760) {
    closeMobileMenu();
  }
});
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) {
    return;
  }
  try {
    state.products = readProducts();
    renderInventory();
    showToast("Inventory updated in another browser tab.");
  } catch (error) {
    showToast(error.message, "error");
  }
});

document.querySelector("#today-label").textContent = dateFormatter.format(new Date());
document.querySelector("#current-year").textContent = String(new Date().getFullYear());

try {
  state.products = readProducts();
  renderInventory();
} catch (error) {
  renderInventory();
  setStorageUnavailable(error);
}
