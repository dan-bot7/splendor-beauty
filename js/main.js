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
  gallery.triggers.forEach((trigger, index) => trigger.addEventListener("click", () => {
    gallery.previousFocus = document.activeElement;
    showLightboxImage(index);
    modal.hidden = false;
    document.body.classList.add("lightbox-open");
    $(".lightbox-close", modal)?.focus();
  }));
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

function initProducts() {
  const grid = $("#products-grid");
  if (!grid || !Array.isArray(window.SPLENDOR_PRODUCTS) || !window.SPLENDOR_PRODUCTS.length) return;
  $("#products-empty")?.remove();
  grid.hidden = false;
  const fragment = document.createDocumentFragment();
  window.SPLENDOR_PRODUCTS.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card reveal is-visible";
    const consult = whatsappUrl(`Hola Splendor Beauty 👋\n\nMe interesa este producto:\n\n${product.name}\n\n¿Podrían darme más información?`);
    card.innerHTML = `<button class="gallery-trigger" type="button" data-name="${escapeHtml(product.name)}" aria-label="Ampliar ${escapeHtml(product.name)}"><span class="product-image-wrap"><img src="${encodeURI(product.image)}" alt="${escapeHtml(product.name)}" width="800" height="1000" loading="lazy"></span></button><h3>${escapeHtml(product.name)}</h3>${product.description ? `<p>${escapeHtml(product.description)}</p>` : ""}${product.price ? `<p class="product-price">${escapeHtml(product.price)}</p>` : ""}<div class="product-actions"><a class="text-link" href="${consult}" target="_blank" rel="noopener">Consultar producto →</a></div>`;
    fragment.append(card);
  });
  grid.append(fragment);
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
if (!$("#products-grid")) initLightbox();
