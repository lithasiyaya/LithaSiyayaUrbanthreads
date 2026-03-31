const THEME_STORAGE_KEY = "lumiResaleTheme";

function getStoredTheme() {
  try {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (storedTheme === "dark" || storedTheme === "light") return storedTheme;
  } catch {
    // Ignore storage access issues and fallback to light theme.
  }
  return "light";
}

function applyTheme(theme) {
  const resolvedTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolvedTheme);
  document.documentElement.style.colorScheme = resolvedTheme;
}

function updateThemeToggleLabels(theme) {
  const nextLabel = theme === "dark" ? "Light mode" : "Dark mode";
  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    button.textContent = nextLabel;
    button.setAttribute("aria-label", `Switch to ${nextLabel.toLowerCase()}`);
  });
}

function toggleTheme() {
  document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
    button.classList.remove("theme-toggle--animating");
    void button.offsetWidth;
    button.classList.add("theme-toggle--animating");
  });

  const currentTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  updateThemeToggleLabels(nextTheme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    // Ignore storage write issues.
  }
}

applyTheme(getStoredTheme());
updateThemeToggleLabels(document.documentElement.getAttribute("data-theme"));

const sidebarToggle = document.querySelector(".sidebar-toggle");

if (sidebarToggle) {
  sidebarToggle.addEventListener("click", () => {
    const isCollapsed = document.body.classList.toggle("sidebar-collapsed");
    sidebarToggle.textContent = isCollapsed ? "Show Menu" : "Hide Menu";
    sidebarToggle.setAttribute("aria-expanded", String(!isCollapsed));
  });
}

const userButton = document.querySelector("[data-user-button]");
const userDropdown = document.querySelector("[data-user-dropdown]");

function closeUserDropdown() {
  if (!userButton || !userDropdown) return;
  userDropdown.setAttribute("data-open", "false");
  userButton.setAttribute("aria-expanded", "false");
}

function toggleUserDropdown() {
  if (!userButton || !userDropdown) return;
  const isOpen = userDropdown.getAttribute("data-open") === "true";
  userDropdown.setAttribute("data-open", String(!isOpen));
  userButton.setAttribute("aria-expanded", String(!isOpen));
}

if (userButton && userDropdown) {
  userDropdown.setAttribute("data-open", "false");
  userButton.setAttribute("aria-expanded", "false");

  userButton.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleUserDropdown();
  });

  document.addEventListener("click", () => closeUserDropdown());

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeUserDropdown();
  });

  userDropdown.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}

document.addEventListener("click", (e) => {
  const themeToggle = e.target.closest("[data-theme-toggle]");
  if (!themeToggle) return;
  toggleTheme();
});

const CART_STORAGE_KEY = "lumiResaleCart";

function readCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function cartItemCount(items) {
  return items.reduce((sum, item) => sum + Math.max(0, item.quantity || 0), 0);
}

function updateCartCountBadges() {
  const count = cartItemCount(readCart());
  document.querySelectorAll("[data-cart-count]").forEach((badge) => {
    badge.textContent = String(count);
    badge.classList.toggle("hidden", count === 0);
  });
}

function writeCart(items) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  updateCartCountBadges();
}

function normalizeImageSrc(src) {
  return (src || "").trim().replace(/^\.\//, "");
}

function lineIdFromCard(card) {
  const img = card.querySelector(".product-image")?.getAttribute("src") || "";
  const name = card.querySelector(".product-name")?.textContent?.trim() || "";
  return `${normalizeImageSrc(img)}|${name}`;
}

function parsePriceFromCard(card) {
  const text = card.querySelector(".product-price")?.textContent || "";
  const n = parseFloat(text.replace(/[^0-9.]/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

function addLineFromProductCard(card) {
  const id = lineIdFromCard(card);
  const name = card.querySelector(".product-name")?.textContent?.trim() || "Item";
  const price = parsePriceFromCard(card);
  const image = normalizeImageSrc(card.querySelector(".product-image")?.getAttribute("src") || "");
  if (!id.trim() || id === "|") return;

  const cart = readCart();
  const existing = cart.find((item) => item.id === id);
  if (existing) {
    existing.quantity = (existing.quantity || 1) + 1;
  } else {
    cart.push({ id, name, price, image, quantity: 1 });
  }
  writeCart(cart);
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function cartLineTotal(item) {
  return (item.price || 0) * (item.quantity || 1);
}

function cartGrandTotal(items) {
  return items.reduce((sum, item) => sum + cartLineTotal(item), 0);
}

document.body.addEventListener("click", (e) => {
  const btn = e.target.closest(".add-to-cart-btn");
  if (!btn) return;
  const card = btn.closest(".product-card");
  if (!card) return;
  addLineFromProductCard(card);
  btn.classList.add("add-to-cart-btn--done");
  btn.textContent = "Added";
  window.clearTimeout(btn._addToCartReset);
  btn._addToCartReset = window.setTimeout(() => {
    btn.classList.remove("add-to-cart-btn--done");
    btn.textContent = "Add to cart";
  }, 1600);
});

const cartItemsEl = document.getElementById("cart-items");
const cartEmptyEl = document.getElementById("cart-empty");
const cartSummaryEl = document.getElementById("cart-summary");
const cartTotalEl = document.getElementById("cart-total");

function renderCartPage() {
  if (!cartItemsEl) return;

  const items = readCart();

  cartItemsEl.innerHTML = "";

  if (items.length === 0) {
    cartEmptyEl?.classList.remove("hidden");
    cartSummaryEl?.classList.add("hidden");
    return;
  }

  cartEmptyEl?.classList.add("hidden");
  cartSummaryEl?.classList.remove("hidden");

  const frag = document.createDocumentFragment();

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "cart-item";

    const img = document.createElement("img");
    img.src = item.image || "";
    img.alt = "";

    const info = document.createElement("div");
    info.className = "cart-item-info";

    const title = document.createElement("h2");
    title.textContent = item.name || "Item";

    const qty = document.createElement("p");
    qty.className = "cart-item-qty";
    qty.textContent = `Qty ${item.quantity || 1}`;

    const linePrice = document.createElement("p");
    linePrice.className = "cart-item-price";
    linePrice.textContent = formatMoney(cartLineTotal(item));

    info.append(title, qty, linePrice);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "cart-remove-btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      writeCart(readCart().filter((line) => line.id !== item.id));
      renderCartPage();
    });

    li.append(img, info, removeBtn);
    frag.appendChild(li);
  }

  cartItemsEl.appendChild(frag);

  if (cartTotalEl) {
    cartTotalEl.textContent = formatMoney(cartGrandTotal(items));
  }
}

renderCartPage();
updateCartCountBadges();

window.addEventListener("storage", (e) => {
  if (e.key === CART_STORAGE_KEY) updateCartCountBadges();
});

window.LumiStore = {
  readCart,
  writeCart,
  cartItemCount,
  formatMoney,
  cartGrandTotal,
  renderCartPage,
  updateCartCountBadges,
};


