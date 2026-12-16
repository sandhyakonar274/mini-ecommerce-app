"use strict";

const STORAGE_KEY = "kagaz_desk_cart_v1";
const FREE_DELIVERY_THRESHOLD = 500;
const DELIVERY_FEE = 40;

const products = [
  {
    id: 101,
    name: "Linen Grid Notebook",
    price: 180,
    category: "Paper",
    imageText: "A5 • 160 Pages",
    description: "Fountain-pen friendly 100 GSM cream paper with lay-flat binding."
  },
  {
    id: 102,
    name: "Matte Gel Pen Trio",
    price: 120,
    category: "Writing",
    imageText: "0.5mm • Archival Ink",
    description: "Three quick-dry black, navy, and forest green precision pens."
  },
  {
    id: 103,
    name: "Adjustable Desk Lamp",
    price: 690,
    category: "Lighting",
    imageText: "Warm LED • USB-C",
    description: "Three brightness levels with an aluminum swivel neck for late study."
  },
  {
    id: 104,
    name: "Cork & Steel Pen Tray",
    price: 260,
    category: "Organizers",
    imageText: "Matte Tray • 22cm",
    description: "Keeps daily pens, clips, and SD cards tidy without desk scratches."
  },
  {
    id: 105,
    name: "Braided USB-C Cable",
    price: 220,
    category: "Tech",
    imageText: "1.5m • 60W PD",
    description: "Tangle-free woven nylon charging and data cable with Velcro strap."
  },
  {
    id: 106,
    name: "Foldable Laptop Riser",
    price: 540,
    category: "Tech",
    imageText: "6 Angles • Alloy",
    description: "Slim pocketable stand that lifts screens to an ergonomic eye level."
  },
  {
    id: 107,
    name: "Pastel Index Tabs Pack",
    price: 95,
    category: "Paper",
    imageText: "200 Flags • Writable",
    description: "Translucent repositionable page markers for textbooks and planners."
  },
  {
    id: 108,
    name: "Stoneware Mug & Coaster",
    price: 340,
    category: "Deskware",
    imageText: "300ml • Speckled Clay",
    description: "Kiln-fired ceramic mug paired with a matching absorbent cork coaster."
  },
  {
    id: 109,
    name: "Brass Rollerball Pen",
    price: 450,
    category: "Writing",
    imageText: "Solid Brass • Refillable",
    description: "Balanced hexagonal barrel that develops a subtle natural patina."
  },
  {
    id: 110,
    name: "Felt Desk Mat",
    price: 490,
    category: "Organizers",
    imageText: "70 × 30cm • Charcoal",
    description: "Soft wool-blend surface that dampens keyboard noise and anchors your setup."
  }
];

let activeCategory = "All";
let searchQuery = "";
let cart = loadCart();

const els = {
  productGrid: document.getElementById("product-grid"),
  categoryFilters: document.getElementById("category-filters"),
  searchInput: document.getElementById("search-input"),
  headerCartCount: document.getElementById("header-cart-count"),
  headerCartTotal: document.getElementById("header-cart-total"),
  deliveryBanner: document.getElementById("delivery-banner"),
  emptyCartMessage: document.getElementById("empty-cart-message"),
  cartTableWrapper: document.getElementById("cart-table-wrapper"),
  cartItemsBody: document.getElementById("cart-items-body"),
  itemCount: document.getElementById("item-count"),
  subtotal: document.getElementById("subtotal"),
  delivery: document.getElementById("delivery"),
  total: document.getElementById("total"),
  clearCartBtn: document.getElementById("clear-cart-btn"),
  checkoutBtn: document.getElementById("checkout-btn"),
  checkoutDialog: document.getElementById("checkout-dialog"),
  closeDialogBtn: document.getElementById("close-dialog-btn"),
  cancelCheckoutBtn: document.getElementById("cancel-checkout-btn"),
  confirmDemoBtn: document.getElementById("confirm-demo-btn"),
  dialogBody: document.getElementById("dialog-body"),
  dialogConfirmed: document.getElementById("dialog-confirmed"),
  confirmedSummary: document.getElementById("confirmed-summary"),
  checkoutItemsBody: document.getElementById("checkout-items-body"),
  checkoutSubtotal: document.getElementById("checkout-subtotal"),
  checkoutDelivery: document.getElementById("checkout-delivery"),
  checkoutTotal: document.getElementById("checkout-total")
};

function formatINR(amount) {
  return amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  });
}

function findProductById(id) {
  const numericId = Number(id);
  return products.find((product) => product.id === numericId);
}

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const sanitized = {};
    for (const [id, qty] of Object.entries(parsed)) {
      const product = findProductById(id);
      const count = Number(qty);
      if (product && Number.isInteger(count) && count > 0) {
        sanitized[product.id] = count;
      }
    }
    return sanitized;
  } catch {
    return {};
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage quota / private mode failures gracefully.
  }
}

function addToCart(id) {
  const product = findProductById(id);
  if (!product) return;

  cart[product.id] = (cart[product.id] || 0) + 1;
  saveCart();
  renderAll();
}

function changeQuantity(id, delta) {
  const product = findProductById(id);
  if (!product) return;

  const nextQty = (cart[product.id] || 0) + delta;
  if (nextQty <= 0) {
    delete cart[product.id];
  } else {
    cart[product.id] = nextQty;
  }
  saveCart();
  renderAll();
}

function removeItem(id) {
  const key = String(Number(id));
  if (!(key in cart)) return;

  delete cart[key];
  saveCart();
  renderAll();
}

function clearCart() {
  cart = {};
  saveCart();
  renderAll();
}

function calculateTotals() {
  const entries = Object.entries(cart);

  const summary = entries.reduce(
    (acc, [id, qty]) => {
      const product = findProductById(id);
      if (!product) return acc;
      acc.itemCount += qty;
      acc.subtotal += product.price * qty;
      return acc;
    },
    { itemCount: 0, subtotal: 0 }
  );

  const delivery =
    summary.subtotal > 0 && summary.subtotal < FREE_DELIVERY_THRESHOLD
      ? DELIVERY_FEE
      : 0;

  return {
    itemCount: summary.itemCount,
    subtotal: summary.subtotal,
    delivery,
    total: summary.subtotal + delivery
  };
}

function renderCategoryFilters() {
  const categories = ["All", ...new Set(products.map((product) => product.category))];
  els.categoryFilters.replaceChildren();

  categories.forEach((category) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-chip";
    if (category === activeCategory) {
      btn.classList.add("is-active");
    }
    btn.textContent = category;
    btn.dataset.category = category;
    btn.setAttribute("aria-pressed", String(category === activeCategory));
    els.categoryFilters.appendChild(btn);
  });
}

function getFilteredProducts() {
  const term = searchQuery.trim().toLowerCase();
  return products.filter((product) => {
    const matchesCategory =
      activeCategory === "All" || product.category === activeCategory;
    const matchesSearch =
      !term ||
      product.name.toLowerCase().includes(term) ||
      product.category.toLowerCase().includes(term) ||
      product.description.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  });
}

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";

  const visual = document.createElement("div");
  visual.className = "product-visual";

  const category = document.createElement("span");
  category.className = "product-category";
  category.textContent = product.category;

  const imageText = document.createElement("span");
  imageText.className = "product-image-text";
  imageText.textContent = product.imageText;

  visual.append(category, imageText);

  const body = document.createElement("div");
  body.className = "product-body";

  const title = document.createElement("h3");
  title.className = "product-title";
  title.textContent = product.name;

  const desc = document.createElement("p");
  desc.className = "product-desc";
  desc.textContent = product.description;

  const footer = document.createElement("div");
  footer.className = "product-footer";

  const price = document.createElement("span");
  price.className = "product-price";
  price.textContent = formatINR(product.price);

  const qtyInCart = cart[product.id] || 0;
  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "btn btn-primary";
  addBtn.dataset.action = "add";
  addBtn.dataset.id = String(product.id);
  addBtn.textContent = qtyInCart > 0 ? `Add (${qtyInCart})` : "Add to cart";

  footer.append(price, addBtn);
  body.append(title, desc, footer);
  card.append(visual, body);
  return card;
}

function renderCatalog() {
  const filtered = getFilteredProducts();
  els.productGrid.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-catalog";
    empty.textContent = "No products match your filter. Try another category or clear your search.";
    els.productGrid.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((product) => {
    fragment.appendChild(createProductCard(product));
  });
  els.productGrid.appendChild(fragment);
}

function createCartRow(product, qty) {
  const tr = document.createElement("tr");

  const itemCell = document.createElement("td");
  const nameSpan = document.createElement("span");
  nameSpan.className = "cart-item-name";
  nameSpan.textContent = product.name;
  const unitSpan = document.createElement("span");
  unitSpan.className = "cart-item-unit";
  unitSpan.textContent = `${formatINR(product.price)} each`;
  itemCell.append(nameSpan, unitSpan);

  const qtyCell = document.createElement("td");
  const qtyControl = document.createElement("div");
  qtyControl.className = "qty-control";

  const decBtn = document.createElement("button");
  decBtn.type = "button";
  decBtn.className = "qty-btn";
  decBtn.dataset.action = "decrement";
  decBtn.dataset.id = String(product.id);
  decBtn.setAttribute("aria-label", `Decrease quantity of ${product.name}`);
  decBtn.textContent = "−";

  const qtyVal = document.createElement("span");
  qtyVal.className = "qty-value";
  qtyVal.textContent = String(qty);

  const incBtn = document.createElement("button");
  incBtn.type = "button";
  incBtn.className = "qty-btn";
  incBtn.dataset.action = "increment";
  incBtn.dataset.id = String(product.id);
  incBtn.setAttribute("aria-label", `Increase quantity of ${product.name}`);
  incBtn.textContent = "+";

  qtyControl.append(decBtn, qtyVal, incBtn);
  qtyCell.appendChild(qtyControl);

  const lineCell = document.createElement("td");
  lineCell.className = "num";
  lineCell.textContent = formatINR(product.price * qty);

  const removeCell = document.createElement("td");
  removeCell.className = "num";
  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "remove-btn";
  removeBtn.dataset.action = "remove";
  removeBtn.dataset.id = String(product.id);
  removeBtn.setAttribute("aria-label", `Remove ${product.name} from cart`);
  removeBtn.textContent = "✕";
  removeCell.appendChild(removeBtn);

  tr.append(itemCell, qtyCell, lineCell, removeCell);
  return tr;
}

function renderCart() {
  const totals = calculateTotals();
  const entries = Object.entries(cart);
  const isEmpty = entries.length === 0;

  els.emptyCartMessage.hidden = !isEmpty;
  els.cartTableWrapper.hidden = isEmpty;
  els.clearCartBtn.hidden = isEmpty;
  els.checkoutBtn.disabled = isEmpty;

  if (isEmpty) {
    els.deliveryBanner.hidden = true;
    els.cartItemsBody.replaceChildren();
  } else {
    els.deliveryBanner.hidden = false;
    if (totals.subtotal < FREE_DELIVERY_THRESHOLD) {
      const remaining = FREE_DELIVERY_THRESHOLD - totals.subtotal;
      els.deliveryBanner.classList.add("is-pending");
      els.deliveryBanner.textContent = `Add ${formatINR(remaining)} more to unlock free delivery.`;
    } else {
      els.deliveryBanner.classList.remove("is-pending");
      els.deliveryBanner.textContent = "Free delivery unlocked for your order.";
    }

    const fragment = document.createDocumentFragment();
    entries.forEach(([id, qty]) => {
      const product = findProductById(id);
      if (product) {
        fragment.appendChild(createCartRow(product, qty));
      }
    });
    els.cartItemsBody.replaceChildren(fragment);
  }

  els.itemCount.textContent = String(totals.itemCount);
  els.subtotal.textContent = formatINR(totals.subtotal);
  els.delivery.textContent =
    totals.subtotal > 0 && totals.delivery === 0
      ? "Free"
      : formatINR(totals.delivery);
  els.total.textContent = formatINR(totals.total);

  els.headerCartCount.textContent = String(totals.itemCount);
  els.headerCartTotal.textContent = formatINR(totals.total);
}

function renderAll() {
  renderCategoryFilters();
  renderCatalog();
  renderCart();
}

function openCheckoutPreview() {
  const entries = Object.entries(cart);
  if (entries.length === 0) return;

  const totals = calculateTotals();
  const fragment = document.createDocumentFragment();

  entries.forEach(([id, qty]) => {
    const product = findProductById(id);
    if (!product) return;

    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    nameTd.textContent = product.name;

    const qtyTd = document.createElement("td");
    qtyTd.className = "num";
    qtyTd.textContent = String(qty);

    const unitTd = document.createElement("td");
    unitTd.className = "num";
    unitTd.textContent = formatINR(product.price);

    const lineTd = document.createElement("td");
    lineTd.className = "num";
    lineTd.textContent = formatINR(product.price * qty);

    tr.append(nameTd, qtyTd, unitTd, lineTd);
    fragment.appendChild(tr);
  });

  els.checkoutItemsBody.replaceChildren(fragment);
  els.checkoutSubtotal.textContent = formatINR(totals.subtotal);
  els.checkoutDelivery.textContent =
    totals.delivery === 0 ? "Free" : formatINR(totals.delivery);
  els.checkoutTotal.textContent = formatINR(totals.total);

  els.dialogBody.hidden = false;
  els.dialogConfirmed.hidden = true;
  els.confirmDemoBtn.hidden = false;
  els.cancelCheckoutBtn.textContent = "Back to Cart";

  els.checkoutDialog.showModal();
}

function confirmDemoOrder() {
  const totals = calculateTotals();
  const ref = `DEMO-${Math.floor(100000 + Math.random() * 900000)}`;

  els.confirmedSummary.textContent = `Reference ${ref}: ${totals.itemCount} item(s) totaling ${formatINR(
    totals.total
  )}. Your cart has been cleared. No payment was processed.`;

  els.dialogBody.hidden = true;
  els.dialogConfirmed.hidden = false;
  els.confirmDemoBtn.hidden = true;
  els.cancelCheckoutBtn.textContent = "Close";

  clearCart();
}

// Event Listeners
els.categoryFilters.addEventListener("click", (event) => {
  const chip = event.target.closest("button[data-category]");
  if (!chip) return;
  activeCategory = chip.dataset.category;
  renderCategoryFilters();
  renderCatalog();
});

els.searchInput.addEventListener("input", (event) => {
  searchQuery = event.target.value;
  renderCatalog();
});

els.productGrid.addEventListener("click", (event) => {
  const btn = event.target.closest('button[data-action="add"]');
  if (!btn) return;
  addToCart(btn.dataset.id);
});

els.cartItemsBody.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;

  const { action, id } = btn.dataset;
  if (action === "increment") {
    changeQuantity(id, 1);
  } else if (action === "decrement") {
    changeQuantity(id, -1);
  } else if (action === "remove") {
    removeItem(id);
  }
});

els.clearCartBtn.addEventListener("click", clearCart);
els.checkoutBtn.addEventListener("click", openCheckoutPreview);
els.closeDialogBtn.addEventListener("click", () => els.checkoutDialog.close());
els.cancelCheckoutBtn.addEventListener("click", () => els.checkoutDialog.close());
els.confirmDemoBtn.addEventListener("click", confirmDemoOrder);

// Light-dismiss when clicking on the dialog backdrop
els.checkoutDialog.addEventListener("click", (event) => {
  if (event.target === els.checkoutDialog) {
    els.checkoutDialog.close();
  }
});

renderAll();
