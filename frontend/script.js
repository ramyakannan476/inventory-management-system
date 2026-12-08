const state = {
  products: [],
  categories: [],
  view: "dashboard",
  searchTimer: null,
  requestNumber: 0,
  editingProductId: null
};

const elements = {
  dashboardView: document.querySelector("#dashboard-view"),
  productsView: document.querySelector("#products-view"),
  breadcrumb: document.querySelector("#breadcrumb-current"),
  totalProducts: document.querySelector("#total-products"),
  totalQuantity: document.querySelector("#total-quantity"),
  totalValue: document.querySelector("#total-value"),
  lowStockCount: document.querySelector("#low-stock-count"),
  lowStockList: document.querySelector("#low-stock-list"),
  categoryList: document.querySelector("#category-list"),
  recentBody: document.querySelector("#recent-products-body"),
  productBody: document.querySelector("#products-table-body"),
  productEmpty: document.querySelector("#products-empty"),
  emptyTitle: document.querySelector("#empty-title"),
  emptyDescription: document.querySelector("#empty-description"),
  resultCount: document.querySelector("#result-count"),
  sidebarCount: document.querySelector("#sidebar-product-count"),
  search: document.querySelector("#product-search"),
  categoryFilter: document.querySelector("#category-filter"),
  dialog: document.querySelector("#product-dialog"),
  form: document.querySelector("#product-form"),
  dialogTitle: document.querySelector("#dialog-title"),
  dialogEyebrow: document.querySelector("#dialog-eyebrow"),
  dialogDescription: document.querySelector("#dialog-description"),
  saveButton: document.querySelector("#save-product"),
  formError: document.querySelector("#form-error"),
  toastRegion: document.querySelector("#toast-region"),
  sidebar: document.querySelector("#sidebar"),
  sidebarScrim: document.querySelector("#sidebar-scrim")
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

async function api(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      }
    });
  } catch {
    throw new Error("Could not reach the server. Check that the application is running.");
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    throw new Error(payload?.error || `The request failed (${response.status}).`);
  }
  return payload;
}

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function createProductCell(product) {
  const cell = document.createElement("div");
  cell.className = "product-cell";

  const initial = document.createElement("span");
  initial.className = "product-initial";
  initial.setAttribute("aria-hidden", "true");
  initial.textContent = product.product_name.trim().charAt(0).toUpperCase() || "?";

  const copy = document.createElement("span");
  copy.className = "product-cell-copy";

  const name = document.createElement("strong");
  name.textContent = product.product_name;
  const supplier = document.createElement("span");
  supplier.textContent = product.supplier;

  copy.append(name, supplier);
  cell.append(initial, copy);
  return cell;
}

function addCell(row, content, className = "") {
  const cell = document.createElement("td");
  if (content instanceof Node) {
    cell.append(content);
  } else {
    cell.textContent = content;
  }
  if (className) {
    cell.className = className;
  }
  row.append(cell);
  return cell;
}

function renderRecentProducts(products) {
  elements.recentBody.replaceChildren();
  const recent = [...products]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 5);

  if (recent.length === 0) {
    const row = document.createElement("tr");
    const cell = addCell(row, "Add a product to see your inventory updates here.");
    cell.colSpan = 5;
    cell.className = "table-muted";
    cell.style.textAlign = "center";
    elements.recentBody.append(row);
    return;
  }

  for (const product of recent) {
    const row = document.createElement("tr");
    addCell(row, createProductCell(product));

    const category = document.createElement("span");
    category.className = "category-pill";
    category.textContent = product.category;
    addCell(row, category);
    addCell(row, numberFormatter.format(product.quantity), "table-number");
    addCell(row, formatCurrency(product.price), "table-muted");
    addCell(row, formatCurrency(product.quantity * product.price), "table-number");
    elements.recentBody.append(row);
  }
}

function renderCategories(products) {
  elements.categoryList.replaceChildren();
  const totals = new Map();
  for (const product of products) {
    totals.set(product.category, (totals.get(product.category) || 0) + product.quantity);
  }

  const categories = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (categories.length === 0) {
    const empty = document.createElement("p");
    empty.className = "category-empty";
    empty.textContent = "Your category breakdown will appear here.";
    elements.categoryList.append(empty);
    return;
  }

  const maximum = Math.max(...categories.map(([, quantity]) => quantity), 1);
  for (const [name, quantity] of categories) {
    const row = document.createElement("div");
    row.className = "category-row";
    const label = document.createElement("span");
    label.className = "category-name";
    label.title = name;
    label.textContent = name;
    const track = document.createElement("span");
    track.className = "category-track";
    track.setAttribute("aria-label", `${name}: ${numberFormatter.format(quantity)} units`);
    const fill = document.createElement("span");
    fill.className = "category-fill";
    fill.style.width = `${Math.max((quantity / maximum) * 100, 2)}%`;
    track.append(fill);
    const count = document.createElement("span");
    count.className = "category-quantity";
    count.textContent = numberFormatter.format(quantity);
    row.append(label, track, count);
    elements.categoryList.append(row);
  }
}

function renderLowStock(products) {
  const lowStock = products
    .filter((product) => product.quantity <= 5)
    .sort((a, b) => a.quantity - b.quantity || a.product_name.localeCompare(b.product_name));
  elements.lowStockCount.textContent = `${lowStock.length} ${lowStock.length === 1 ? "item" : "items"}`;
  elements.lowStockList.replaceChildren();

  if (lowStock.length === 0) {
    const empty = document.createElement("p");
    empty.className = "low-stock-empty";
    empty.textContent = "All products are sufficiently stocked.";
    elements.lowStockList.append(empty);
    return;
  }

  for (const product of lowStock.slice(0, 4)) {
    const row = document.createElement("div");
    row.className = "low-stock-item";
    const initial = document.createElement("span");
    initial.className = "product-initial";
    initial.setAttribute("aria-hidden", "true");
    initial.textContent = product.product_name.charAt(0).toUpperCase() || "?";
    const copy = document.createElement("span");
    copy.className = "low-stock-copy";
    const name = document.createElement("strong");
    name.textContent = product.product_name;
    const id = document.createElement("span");
    id.textContent = product.product_id;
    copy.append(name, id);
    const quantity = document.createElement("span");
    quantity.className = `stock-badge${product.quantity > 0 ? " stock-ok" : ""}`;
    quantity.textContent = `${numberFormatter.format(product.quantity)} left`;
    row.append(initial, copy, quantity);
    elements.lowStockList.append(row);
  }
}

function renderSummary(summary) {
  elements.totalProducts.textContent = numberFormatter.format(summary.totalProducts);
  elements.totalQuantity.textContent = numberFormatter.format(summary.totalQuantity);
  elements.totalValue.textContent = formatCurrency(summary.totalStockValue);
  elements.sidebarCount.textContent = numberFormatter.format(summary.totalProducts);
}

function renderProducts(products) {
  elements.productBody.replaceChildren();
  elements.resultCount.textContent = `${products.length} ${products.length === 1 ? "product" : "products"}`;

  if (products.length === 0) {
    const hasFilters = Boolean(elements.search.value.trim() || elements.categoryFilter.value);
    elements.productEmpty.hidden = false;
    elements.emptyTitle.textContent = hasFilters ? "No matching products" : "No products yet";
    elements.emptyDescription.textContent = hasFilters
      ? "Try a different search term or category filter."
      : "Add your first product to start tracking inventory.";
    return;
  }

  elements.productEmpty.hidden = true;
  for (const product of products) {
    const row = document.createElement("tr");
    addCell(row, createProductCell(product));
    addCell(row, product.product_id, "id-code");

    const category = document.createElement("span");
    category.className = "category-pill";
    category.textContent = product.category;
    addCell(row, category);

    const quantity = document.createElement("span");
    quantity.className = `stock-badge${product.quantity > 5 ? " stock-ok" : ""}`;
    quantity.textContent = numberFormatter.format(product.quantity);
    addCell(row, quantity);
    addCell(row, formatCurrency(product.price), "table-muted");
    addCell(row, formatCurrency(product.quantity * product.price), "table-number");
    addCell(row, product.supplier, "table-muted");

    const actions = document.createElement("div");
    actions.className = "action-group";
    const edit = document.createElement("button");
    edit.className = "row-action";
    edit.type = "button";
    edit.setAttribute("aria-label", `Edit ${product.product_name}`);
    edit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.2-.9L19 8.3 15.7 5 4.9 15.8z"/></svg><span>Edit</span>';
    edit.addEventListener("click", () => openEditDialog(product));
    const remove = document.createElement("button");
    remove.className = "row-action delete";
    remove.type = "button";
    remove.setAttribute("aria-label", `Delete ${product.product_name}`);
    remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg><span>Delete</span>';
    remove.addEventListener("click", () => deleteProduct(product));
    actions.append(edit, remove);
    addCell(row, actions);
    elements.productBody.append(row);
  }
}

function updateCategoryOptions(products) {
  const selected = elements.categoryFilter.value;
  state.categories = [...new Set(products.map((product) => product.category))]
    .sort((a, b) => a.localeCompare(b));
  elements.categoryFilter.replaceChildren(new Option("All categories", ""));
  for (const category of state.categories) {
    elements.categoryFilter.add(new Option(category, category));
  }
  if (state.categories.includes(selected)) {
    elements.categoryFilter.value = selected;
  }
}

async function loadInventory() {
  const [products, summary] = await Promise.all([
    api("/api/products"),
    api("/api/summary")
  ]);
  state.products = products;
  renderSummary(summary);
  renderCategories(products);
  renderLowStock(products);
  renderRecentProducts(products);
  updateCategoryOptions(products);
  await loadFilteredProducts();
}

async function loadFilteredProducts() {
  const requestNumber = ++state.requestNumber;
  const parameters = new URLSearchParams();
  const search = elements.search.value.trim();
  const category = elements.categoryFilter.value;
  if (search) parameters.set("search", search);
  if (category) parameters.set("category", category);

  try {
    const suffix = parameters.size ? `?${parameters.toString()}` : "";
    const products = await api(`/api/products${suffix}`);
    if (requestNumber === state.requestNumber) {
      renderProducts(products);
    }
  } catch (error) {
    if (requestNumber === state.requestNumber) {
      showToast(error.message, "error");
    }
  }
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

function setView(view) {
  state.view = view === "products" ? "products" : "dashboard";
  const isProducts = state.view === "products";
  elements.dashboardView.classList.toggle("is-visible", !isProducts);
  elements.dashboardView.hidden = isProducts;
  elements.productsView.classList.toggle("is-visible", isProducts);
  elements.productsView.hidden = !isProducts;
  elements.breadcrumb.textContent = isProducts ? "Products" : "Overview";
  document.querySelectorAll(".side-nav [data-view-link]").forEach((link) => {
    const active = link.dataset.viewLink === state.view;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  closeMobileMenu();
  if (isProducts) {
    elements.search.focus({ preventScroll: true });
  }
}

function openAddDialog() {
  state.editingProductId = null;
  elements.form.reset();
  elements.form.elements.product_id.disabled = false;
  elements.dialogTitle.textContent = "Add a product";
  elements.dialogEyebrow.textContent = "INVENTORY DETAILS";
  elements.dialogDescription.textContent = "Enter the product details to add it to your inventory.";
  elements.saveButton.textContent = "Add product";
  elements.formError.hidden = true;
  elements.formError.textContent = "";
  elements.dialog.showModal();
  elements.form.elements.product_id.focus();
}

function openEditDialog(product) {
  state.editingProductId = product.product_id;
  elements.form.elements.product_id.value = product.product_id;
  elements.form.elements.product_id.disabled = true;
  elements.form.elements.product_name.value = product.product_name;
  elements.form.elements.category.value = product.category;
  elements.form.elements.supplier.value = product.supplier;
  elements.form.elements.quantity.value = product.quantity;
  elements.form.elements.price.value = product.price;
  elements.dialogTitle.textContent = "Edit product";
  elements.dialogEyebrow.textContent = "UPDATE INVENTORY";
  elements.dialogDescription.textContent = "Update product details, pricing, or available stock.";
  elements.saveButton.textContent = "Save changes";
  elements.formError.hidden = true;
  elements.formError.textContent = "";
  elements.dialog.showModal();
  elements.form.elements.product_name.focus();
}

async function handleProductSubmit(event) {
  event.preventDefault();
  if (!elements.form.reportValidity()) {
    return;
  }

  const formData = new FormData(elements.form);
  const product = {
    product_id: state.editingProductId || String(formData.get("product_id")).trim(),
    product_name: String(formData.get("product_name")).trim(),
    category: String(formData.get("category")).trim(),
    quantity: Number(formData.get("quantity")),
    price: Number(formData.get("price")),
    supplier: String(formData.get("supplier")).trim()
  };
  const isEditing = Boolean(state.editingProductId);
  const endpoint = isEditing
    ? `/api/products/${encodeURIComponent(state.editingProductId)}`
    : "/api/products";
  elements.saveButton.disabled = true;
  elements.saveButton.textContent = isEditing ? "Saving..." : "Adding...";
  elements.formError.hidden = true;

  try {
    await api(endpoint, {
      method: isEditing ? "PUT" : "POST",
      body: JSON.stringify(product)
    });
    elements.dialog.close();
    await loadInventory();
    showToast(isEditing ? "Product updated successfully." : "Product added successfully.");
  } catch (error) {
    elements.formError.textContent = error.message;
    elements.formError.hidden = false;
  } finally {
    elements.saveButton.disabled = false;
    elements.saveButton.textContent = isEditing ? "Save changes" : "Add product";
  }
}

async function deleteProduct(product) {
  const confirmed = window.confirm(`Delete "${product.product_name}" (${product.product_id})? This action cannot be undone.`);
  if (!confirmed) {
    return;
  }

  try {
    await api(`/api/products/${encodeURIComponent(product.product_id)}`, { method: "DELETE" });
    await loadInventory();
    showToast(`${product.product_name} was deleted.`);
  } catch (error) {
    showToast(error.message, "error");
  }
}

function openMobileMenu() {
  elements.sidebar.classList.add("is-open");
  elements.sidebarScrim.classList.add("is-visible");
  document.querySelector("#mobile-menu-button").setAttribute("aria-expanded", "true");
}

function closeMobileMenu() {
  elements.sidebar.classList.remove("is-open");
  elements.sidebarScrim.classList.remove("is-visible");
  document.querySelector("#mobile-menu-button").setAttribute("aria-expanded", "false");
}

document.querySelectorAll("[data-view-link]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    setView(link.dataset.viewLink);
  });
});

document.querySelectorAll("[data-add-product]").forEach((button) => {
  button.addEventListener("click", openAddDialog);
});

elements.form.addEventListener("submit", handleProductSubmit);
document.querySelector("#dialog-close").addEventListener("click", () => elements.dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => elements.dialog.close());
elements.dialog.addEventListener("click", (event) => {
  if (event.target === elements.dialog) {
    elements.dialog.close();
  }
});
elements.search.addEventListener("input", () => {
  window.clearTimeout(state.searchTimer);
  state.searchTimer = window.setTimeout(loadFilteredProducts, 220);
});
elements.categoryFilter.addEventListener("change", loadFilteredProducts);
document.querySelector("#mobile-menu-button").addEventListener("click", openMobileMenu);
elements.sidebarScrim.addEventListener("click", closeMobileMenu);
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    setView("products");
    elements.search.focus();
  }
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 760) {
    closeMobileMenu();
  }
});
document.querySelector("#today-label").textContent = dateFormatter.format(new Date());

loadInventory().catch((error) => {
  showToast(error.message, "error");
});
