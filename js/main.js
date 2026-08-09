const WHATSAPP_NUMBER = "5215587968475";
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function whatsappUrl(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function initHeader() {
  const header = $(".site-header");
  const toggle = $(".menu-toggle");
  const nav = $(".site-nav");
  if (!header || !toggle || !nav) return;
  const close = () => {
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menú");
    nav.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  };
  toggle.addEventListener("click", () => {
    const opening = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(opening));
    toggle.setAttribute("aria-label", opening ? "Cerrar menú" : "Abrir menú");
    nav.classList.toggle("is-open", opening);
    document.body.classList.toggle("menu-open", opening);
  });
  $$("a", nav).forEach((link) => link.addEventListener("click", close));
  addEventListener("keydown", (event) => event.key === "Escape" && close());
  const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 8);
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });
}

function initReveal() {
  const elements = $$(".reveal");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: .08 });
  elements.forEach((element) => observer.observe(element));
}

function initFaq() {
  $$(".faq-item > button").forEach((button, index) => {
    const answer = button.nextElementSibling;
    if (!answer) return;
    const answerId = answer.id || `faq-answer-${index + 1}`;
    answer.id = answerId;
    button.setAttribute("aria-controls", answerId);
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      answer.style.maxHeight = expanded ? "0px" : `${answer.scrollHeight}px`;
    });
  });
}

const gallery = { triggers: [], index: 0, previousFocus: null };
function showLightboxImage(index) {
  const trigger = gallery.triggers[index];
  const source = $("img", trigger);
  const image = $(".lightbox-image");
  const caption = $(".lightbox-caption");
  if (!source || !image) return;
  gallery.index = index;
  image.src = source.currentSrc || source.src;
  image.alt = source.alt;
  if (caption) caption.textContent = trigger.dataset.name || source.alt;
}
function closeLightbox() {
  const modal = $(".lightbox");
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("lightbox-open");
  $(".lightbox-image")?.removeAttribute("src");
  gallery.previousFocus?.focus?.();
}
function moveLightbox(direction) {
  if (!gallery.triggers.length) return;
  showLightboxImage((gallery.index + direction + gallery.triggers.length) % gallery.triggers.length);
}
function initLightbox() {
  gallery.triggers = $$(".gallery-trigger");
  const modal = $(".lightbox");
  if (!gallery.triggers.length || !modal) return;
  gallery.triggers.forEach((trigger) => {
    if (trigger.dataset.lightboxBound) return;
    trigger.dataset.lightboxBound = "true";
    trigger.addEventListener("click", () => {
      gallery.previousFocus = document.activeElement;
      gallery.triggers = $$(".gallery-trigger");
      showLightboxImage(gallery.triggers.indexOf(trigger));
      modal.hidden = false;
      document.body.classList.add("lightbox-open");
      $(".lightbox-close", modal)?.focus();
    });
  });
  if (modal.dataset.lightboxBound) return;
  modal.dataset.lightboxBound = "true";
  $(".lightbox-close", modal)?.addEventListener("click", closeLightbox);
  $(".lightbox-prev", modal)?.addEventListener("click", () => moveLightbox(-1));
  $(".lightbox-next", modal)?.addEventListener("click", () => moveLightbox(1));
  modal.addEventListener("click", (event) => event.target === modal && closeLightbox());
  document.addEventListener("keydown", (event) => {
    if (modal.hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
    if (event.key === "Tab") {
      const controls = $$("button", modal).filter((item) => !item.disabled);
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
}

function initTreatmentLinks() {
  $$(".js-select-treatment").forEach((control) => control.addEventListener("click", () => {
    const url = new URL("reservacion.html", location.href);
    url.searchParams.set("tratamiento", control.dataset.treatment);
    location.href = `${url.pathname.split("/").pop()}${url.search}`;
  }));
}

function initBooking() {
  const form = $("#booking-form");
  const date = $("#date");
  const treatment = $("#treatment");
  if (date) date.min = new Date().toISOString().split("T")[0];
  if (treatment) {
    const value = new URLSearchParams(location.search).get("tratamiento");
    if (value && [...treatment.options].some((option) => option.value === value)) treatment.value = value;
  }
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.checkValidity()) return form.reportValidity();
    const data = new FormData(form);
    const message = [
      "Hola Splendor Beauty 👋", "",
      `Mi nombre es ${data.get("fullName").trim()}.`, "",
      "Me interesa:", data.get("treatment"), "",
      "Quiero mejorar:", data.get("goal").trim(), "",
      "Modalidad:", data.get("servicePlace"), "",
      "Día preferido:", data.get("date"), "",
      data.get("comments")?.trim() ? `Comentarios:\n${data.get("comments").trim()}\n` : "",
      "¿Podrían ayudarme con una valoración?"
    ].filter((line) => line !== "").join("\n");
    open(whatsappUrl(message), "_blank", "noopener,noreferrer");
  });
}

async function initProducts() {
  const grid = $("#products-grid");
  if (!grid) return;
  let products = [];
  try {
    const response = await fetch("/api/content/products", { headers: { Accept: "application/json" } });
    if (response.ok) products = (await response.json()).products || [];
  } catch {
    // El catálogo generado durante build permanece como respaldo si la API no está disponible.
  }
  if (!products.length && Array.isArray(window.SPLENDOR_PRODUCTS)) products = window.SPLENDOR_PRODUCTS;
  if (!products.length) return;
  $("#products-empty")?.remove();
  grid.hidden = false;
  const fragment = document.createDocumentFragment();
  products.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card reveal is-visible";
    const consult = whatsappUrl(`Hola Splendor Beauty 👋\n\nMe interesa este producto:\n\n${product.name}\n\n¿Podrían darme más información?`);
    card.innerHTML = `<button class="gallery-trigger" type="button" data-name="${escapeHtml(product.name)}" aria-label="Ampliar ${escapeHtml(product.name)}"><span class="product-image-wrap"><img src="${encodeURI(product.image)}" alt="${escapeHtml(product.name)}" width="800" height="1000" loading="lazy"></span></button><h3>${escapeHtml(product.name)}</h3>${product.description ? `<p>${escapeHtml(product.description)}</p>` : ""}${product.price ? `<p class="product-price">${escapeHtml(product.price)}</p>` : ""}<div class="product-actions"><a class="text-link" href="${consult}" target="_blank" rel="noopener">Consultar producto →</a></div>`;
    fragment.append(card);
  });
  grid.append(fragment);
  initLightbox();
}

async function initHomeProducts() {
  const grid = $("#home-products-grid");
  if (!grid) return;
  let products = [];
  try {
    const response = await fetch("/api/content/products", { headers: { Accept: "application/json" } });
    if (response.ok) products = (await response.json()).products || [];
  } catch {
    return;
  }
  if (!products.length) return;
  $("#home-products-empty")?.remove();
  grid.hidden = false;
  grid.innerHTML = products.slice(0, 4).map((product) => `<article class="product-card"><button class="gallery-trigger" type="button" data-name="${escapeHtml(product.name)}" aria-label="Ampliar ${escapeHtml(product.name)}"><span class="product-image-wrap"><img src="${encodeURI(product.image)}" alt="${escapeHtml(product.name)}" width="800" height="1000" loading="lazy"></span></button><h3>${escapeHtml(product.name)}</h3>${product.price ? `<p class="product-price">${escapeHtml(product.price)}</p>` : ""}<a class="text-link" href="productos.html">Ver producto →</a></article>`).join("");
  $("#home-products-link").hidden = false;
  initLightbox();
}

async function initManagedResults() {
  const section = $("#managed-results-section");
  const grid = $("#managed-results");
  if (!section || !grid) return;
  let results = [];
  try {
    const response = await fetch("/api/content/results", { headers: { Accept: "application/json" } });
    if (response.ok) results = (await response.json()).results || [];
  } catch {
    return;
  }
  if (!results.length) return;
  grid.innerHTML = results.map((result) => `<article class="before-after-result"><div class="before-after-pair"><button class="gallery-trigger" type="button" data-name="${escapeHtml(result.title || result.treatment || "Antes")}" aria-label="Ampliar imagen Antes"><span>Antes</span><img src="${encodeURI(result.beforeUrl)}" alt="Antes: ${escapeHtml(result.title || result.treatment || "resultado estético")}" width="800" height="1000" loading="lazy"></button><button class="gallery-trigger" type="button" data-name="${escapeHtml(result.title || result.treatment || "Después")}" aria-label="Ampliar imagen Después"><span>Después</span><img src="${encodeURI(result.afterUrl)}" alt="Después: ${escapeHtml(result.title || result.treatment || "resultado estético")}" width="800" height="1000" loading="lazy"></button></div>${result.title || result.treatment ? `<h3>${escapeHtml(result.title || result.treatment)}</h3>` : ""}${result.description ? `<p>${escapeHtml(result.description)}</p>` : ""}</article>`).join("");
  section.hidden = false;
  initLightbox();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[char]));
}

$("#current-year") && $$("#current-year").forEach((item) => item.textContent = new Date().getFullYear());
initHeader();
initReveal();
initFaq();
initTreatmentLinks();
initBooking();
initProducts();
initHomeProducts();
initManagedResults();
if (!$("#products-grid")) initLightbox();
