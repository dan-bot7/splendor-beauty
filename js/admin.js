const adminView = document.body.dataset.adminView;
const one = (selector, scope = document) => scope.querySelector(selector);
const many = (selector, scope = document) => [...scope.querySelectorAll(selector)];
let products = [];
let results = [];

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

async function request(url, options = {}) {
  const response = await fetch(url, { credentials: "same-origin", headers: { "Content-Type": "application/json", ...(options.headers || {}) }, ...options });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401 && adminView !== "login") {
    location.href = `/admin?next=${encodeURIComponent(location.pathname)}`;
    throw new Error("Sesión expirada.");
  }
  if (!response.ok) throw new Error(payload.error || "No fue posible completar la solicitud.");
  return payload;
}

function setMessage(element, message, error = false) {
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("is-error", error);
}

function setBusy(button, busy, label = "Guardando…") {
  if (!button) return;
  if (busy) { button.dataset.label = button.textContent; button.textContent = label; }
  else if (button.dataset.label) button.textContent = button.dataset.label;
  button.disabled = busy;
}

async function fileToDataUrl(file) {
  if (!file) return "";
  if (file.size > 3 * 1024 * 1024) throw new Error("Cada imagen debe pesar menos de 3 MB.");
  if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) throw new Error("Usa una imagen JPG, PNG, WebP o AVIF.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("No fue posible leer la imagen."));
    reader.readAsDataURL(file);
  });
}

async function uploadFile(file, folder) {
  const dataUrl = await fileToDataUrl(file);
  const payload = await request("/api/admin/upload", { method: "POST", body: JSON.stringify({ dataUrl, folder }) });
  return payload.url;
}

function initLogin() {
  const form = one("#login-form");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = one('button[type="submit"]', form);
    const message = one("#form-message");
    setBusy(button, true, "Verificando…"); setMessage(message, "");
    try {
      const data = Object.fromEntries(new FormData(form));
      const payload = await request("/api/auth/login", { method: "POST", body: JSON.stringify(data) });
      const next = new URLSearchParams(location.search).get("next");
      location.href = next?.startsWith("/admin/") ? next : payload.redirect;
    } catch (error) { setMessage(message, error.message, true); setBusy(button, false); }
  });
}

async function initAuthenticatedShell() {
  const session = await request("/api/admin/session");
  many("[data-admin-username]").forEach((element) => element.textContent = session.username);
  many("[data-logout]").forEach((button) => button.addEventListener("click", logout));
  const menu = one("[data-admin-menu]");
  const sidebar = one(".admin-sidebar");
  if (sidebar) sidebar.id = "admin-sidebar";
  menu?.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    sidebar?.classList.toggle("is-open", open);
  });
}

async function logout() {
  await request("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
  location.href = "/admin";
}

async function initDashboard() {
  const summary = await request("/api/admin/summary");
  const values = [summary.products, summary.published_products, summary.results, summary.published_results];
  many("#dashboard-stats strong").forEach((element, index) => element.textContent = values[index] ?? 0);
}

function initEditorToggles() {
  many("[data-toggle-form]").forEach((button) => button.addEventListener("click", () => {
    const formId = button.dataset.toggleForm;
    one(`#${formId}-wrap`)?.removeAttribute("hidden");
    one(`#${formId} input:not([type=hidden])`)?.focus();
  }));
  many("[data-cancel-form]").forEach((button) => button.addEventListener("click", () => resetEditor(button.dataset.cancelForm)));
  many('input[type="file"]').forEach((input) => input.addEventListener("change", async () => {
    const previewId = input.name === "image" ? "product-preview" : input.name === "beforeImage" ? "before-preview" : "after-preview";
    const preview = one(`#${previewId}`);
    if (!input.files[0] || !preview) return;
    preview.src = await fileToDataUrl(input.files[0]);
    preview.hidden = false;
  }));
}

function resetEditor(formId) {
  const form = one(`#${formId}`);
  form?.reset();
  if (form) many('input[type="hidden"]', form).forEach((input) => input.value = "");
  const wrap = one(`#${formId}-wrap`);
  if (wrap) wrap.hidden = true;
  ["product-preview", "before-preview", "after-preview"].forEach((id) => { const img = one(`#${id}`); if (img) { img.hidden = true; img.removeAttribute("src"); } });
}

async function loadProducts() {
  const payload = await request("/api/admin/products");
  products = payload.products;
  renderProducts();
}

function renderProducts() {
  const list = one("#products-list");
  one("#products-count").textContent = `${products.length} producto${products.length === 1 ? "" : "s"}`;
  if (!products.length) { list.innerHTML = '<p class="admin-empty">Todavía no hay productos. Crea el primero cuando tengas su fotografía.</p>'; return; }
  list.innerHTML = products.map((product) => `<article class="admin-content-item"><img src="${escapeHtml(product.imageUrl)}" alt=""><div class="admin-content-copy"><h3>${escapeHtml(product.name)}</h3><p>${escapeHtml([product.category, product.price].filter(Boolean).join(" · ") || "Sin detalles adicionales")}</p><span class="admin-status ${product.status === "PUBLISHED" ? "is-published" : ""}">${product.status === "PUBLISHED" ? "Publicado" : "Borrador"}</span></div><div class="admin-item-actions"><button data-product-action="edit" data-id="${product.id}">Editar</button><button data-product-action="publish" data-id="${product.id}" data-published="${product.status !== "PUBLISHED"}">${product.status === "PUBLISHED" ? "Despublicar" : "Publicar"}</button><button class="danger" data-product-action="delete" data-id="${product.id}">Eliminar</button></div></article>`).join("");
  many("[data-product-action]", list).forEach((button) => button.addEventListener("click", () => handleProductAction(button)));
}

async function handleProductAction(button) {
  const product = products.find((item) => item.id === button.dataset.id);
  if (!product) return;
  if (button.dataset.productAction === "edit") {
    const form = one("#product-form");
    form.elements.id.value = product.id; form.elements.currentImageUrl.value = product.imageUrl; form.elements.name.value = product.name; form.elements.description.value = product.description || ""; form.elements.price.value = product.price || ""; form.elements.category.value = product.category || "";
    const preview = one("#product-preview"); preview.src = product.imageUrl; preview.hidden = false; one("#product-form-wrap").hidden = false; form.elements.name.focus(); return;
  }
  if (button.dataset.productAction === "delete" && !confirm(`¿Eliminar “${product.name}”? Esta acción también elimina su imagen.`)) return;
  setBusy(button, true, "Procesando…");
  try {
    if (button.dataset.productAction === "delete") await request(`/api/admin/products/${product.id}`, { method: "DELETE", body: "{}" });
    else await request(`/api/admin/products/${product.id}/publish`, { method: "POST", body: JSON.stringify({ published: button.dataset.published === "true" }) });
    await loadProducts();
  } catch (error) { alert(error.message); setBusy(button, false); }
}

function initProductForm() {
  const form = one("#product-form");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault(); const button = one('button[type="submit"]', form); const message = one("#product-message"); setBusy(button, true); setMessage(message, "");
    try {
      const data = new FormData(form); const id = data.get("id"); const file = data.get("image"); let imageUrl = data.get("currentImageUrl");
      if (file?.size) imageUrl = await uploadFile(file, "products");
      if (!imageUrl) throw new Error("Selecciona una imagen.");
      const body = { name: data.get("name"), description: data.get("description"), price: data.get("price"), category: data.get("category"), imageUrl };
      await request(id ? `/api/admin/products/${id}` : "/api/admin/products", { method: id ? "PATCH" : "POST", body: JSON.stringify(body) });
      resetEditor("product-form"); await loadProducts();
    } catch (error) { setMessage(message, error.message, true); } finally { setBusy(button, false); }
  });
}

async function loadResults() {
  const payload = await request("/api/admin/results"); results = payload.results; renderResults();
}

function renderResults() {
  const list = one("#results-list"); one("#results-count").textContent = `${results.length} resultado${results.length === 1 ? "" : "s"}`;
  if (!results.length) { list.innerHTML = '<p class="admin-empty">Todavía no hay resultados administrables.</p>'; return; }
  list.innerHTML = results.map((result) => `<article class="admin-content-item"><div class="admin-result-thumbs"><img src="${escapeHtml(result.beforeUrl)}" alt="Antes"><img src="${escapeHtml(result.afterUrl)}" alt="Después"></div><div class="admin-content-copy"><h3>${escapeHtml(result.title || result.treatment || "Resultado sin título")}</h3><p>${escapeHtml(result.treatment || "Tratamiento no especificado")}</p><span class="admin-status ${result.status === "PUBLISHED" ? "is-published" : ""}">${result.status === "PUBLISHED" ? "Publicado" : "Borrador"}</span></div><div class="admin-item-actions"><button data-result-action="edit" data-id="${result.id}">Editar</button><button data-result-action="publish" data-id="${result.id}" data-published="${result.status !== "PUBLISHED"}">${result.status === "PUBLISHED" ? "Despublicar" : "Publicar"}</button><button class="danger" data-result-action="delete" data-id="${result.id}">Eliminar</button></div></article>`).join("");
  many("[data-result-action]", list).forEach((button) => button.addEventListener("click", () => handleResultAction(button)));
}

async function handleResultAction(button) {
  const result = results.find((item) => item.id === button.dataset.id); if (!result) return;
  if (button.dataset.resultAction === "edit") {
    const form = one("#result-form"); form.elements.id.value = result.id; form.elements.currentBeforeUrl.value = result.beforeUrl; form.elements.currentAfterUrl.value = result.afterUrl; form.elements.treatment.value = result.treatment || ""; form.elements.title.value = result.title || ""; form.elements.description.value = result.description || "";
    const before = one("#before-preview"); const after = one("#after-preview"); before.src = result.beforeUrl; before.hidden = false; after.src = result.afterUrl; after.hidden = false; one("#result-form-wrap").hidden = false; form.elements.treatment.focus(); return;
  }
  if (button.dataset.resultAction === "delete" && !confirm("¿Eliminar este resultado y sus dos imágenes?")) return;
  setBusy(button, true, "Procesando…");
  try {
    if (button.dataset.resultAction === "delete") await request(`/api/admin/results/${result.id}`, { method: "DELETE", body: "{}" });
    else await request(`/api/admin/results/${result.id}/publish`, { method: "POST", body: JSON.stringify({ published: button.dataset.published === "true" }) });
    await loadResults();
  } catch (error) { alert(error.message); setBusy(button, false); }
}

function initResultForm() {
  const form = one("#result-form"); form?.addEventListener("submit", async (event) => {
    event.preventDefault(); const button = one('button[type="submit"]', form); const message = one("#result-message"); setBusy(button, true); setMessage(message, "");
    try {
      const data = new FormData(form); const id = data.get("id"); let beforeUrl = data.get("currentBeforeUrl"); let afterUrl = data.get("currentAfterUrl");
      if (data.get("beforeImage")?.size) beforeUrl = await uploadFile(data.get("beforeImage"), "results");
      if (data.get("afterImage")?.size) afterUrl = await uploadFile(data.get("afterImage"), "results");
      if (!beforeUrl || !afterUrl) throw new Error("Selecciona las imágenes Antes y Después.");
      await request(id ? `/api/admin/results/${id}` : "/api/admin/results", { method: id ? "PATCH" : "POST", body: JSON.stringify({ beforeUrl, afterUrl, treatment: data.get("treatment"), title: data.get("title"), description: data.get("description") }) });
      resetEditor("result-form"); await loadResults();
    } catch (error) { setMessage(message, error.message, true); } finally { setBusy(button, false); }
  });
}

function initPasswordForm() {
  const form = one("#password-form"); form?.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = Object.fromEntries(new FormData(form)); const message = one("#password-message"); const button = one('button[type="submit"]', form);
    if (data.newPassword !== data.confirmPassword) return setMessage(message, "Las contraseñas nuevas no coinciden.", true);
    setBusy(button, true); setMessage(message, "");
    try { const payload = await request("/api/admin/change-password", { method: "POST", body: JSON.stringify({ currentPassword: data.currentPassword, newPassword: data.newPassword }) }); setMessage(message, payload.message); setTimeout(() => location.href = "/admin", 1500); }
    catch (error) { setMessage(message, error.message, true); setBusy(button, false); }
  });
}

(async function init() {
  try {
    if (adminView === "login") return initLogin();
    await initAuthenticatedShell(); initEditorToggles();
    if (adminView === "dashboard") await initDashboard();
    if (adminView === "productos") { initProductForm(); await loadProducts(); }
    if (adminView === "resultados") { initResultForm(); await loadResults(); }
    if (adminView === "configuracion") initPasswordForm();
  } catch (error) {
    const main = one(".admin-main"); if (main) main.innerHTML = `<p class="admin-empty">${escapeHtml(error.message)}</p>`;
  }
})();
