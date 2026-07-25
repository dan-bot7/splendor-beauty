const WHATSAPP_NUMBER = "5215587968475";
const FOLIO_STORAGE_KEY = "splendorBeautyFolios";

const form = document.querySelector("#booking-form");
const siteHeader = document.querySelector(".site-header");
const currentYear = document.querySelector("#current-year");
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const dateInput = document.querySelector("#date");
const timeSelect = document.querySelector("#time");
const servicePlaceSelect = document.querySelector("#servicePlace");
const addressRow = document.querySelector("#address-row");
const addressInput = document.querySelector("#address");
const treatmentFieldset = document.querySelector(".treatment-fieldset");
const galleryTriggers = Array.from(document.querySelectorAll(".gallery-trigger"));
const lightbox = document.querySelector("#gallery-lightbox");
const lightboxImage = document.querySelector(".lightbox-image");
const lightboxClose = document.querySelector(".lightbox-close");
const lightboxPrev = document.querySelector(".lightbox-prev");
const lightboxNext = document.querySelector(".lightbox-next");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let currentGalleryIndex = 0;
let previousGalleryFocus = null;

function pad(value) {
  return String(value).padStart(2, "0");
}

function getStoredFolios() {
  try {
    return JSON.parse(localStorage.getItem(FOLIO_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveStoredFolios(folios) {
  try {
    localStorage.setItem(FOLIO_STORAGE_KEY, JSON.stringify(folios.slice(-300)));
  } catch {
    // El folio sigue siendo único por fecha precisa y UUID aunque no se pueda guardar localmente.
  }
}

function createFolioCandidate() {
  const now = new Date();
  const datePart = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
    String(now.getMilliseconds()).padStart(3, "0")
  ].join("");
  const idPart = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()
    : `${Math.random().toString(36).slice(2, 8)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

  return `SB-${datePart}-${idPart}`;
}

function createUniqueFolio() {
  const storedFolios = getStoredFolios();
  let folio = createFolioCandidate();

  while (storedFolios.includes(folio)) {
    folio = createFolioCandidate();
  }

  saveStoredFolios([...storedFolios, folio]);
  return folio;
}

function setMinDate() {
  if (!dateInput) return;
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  dateInput.min = today;
}

function formatTimeLabel(hour, minute) {
  const period = hour < 12 ? "a. m." : "p. m.";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${pad(minute)} ${period}`;
}

function populateTimeOptions() {
  if (!timeSelect || timeSelect.tagName !== "SELECT" || timeSelect.dataset.populated) return;

  for (let hour = 9; hour <= 21; hour += 1) {
    for (const minute of [0, 30]) {
      if (hour === 21 && minute === 30) continue;

      const label = formatTimeLabel(hour, minute);
      const option = document.createElement("option");
      option.value = label;
      option.textContent = label;
      timeSelect.append(option);
    }
  }

  timeSelect.dataset.populated = "true";
}

function updateAddressField() {
  if (!servicePlaceSelect || !addressRow || !addressInput) return;

  const needsAddress = servicePlaceSelect.value === "A domicilio";
  addressRow.hidden = !needsAddress;
  addressInput.required = needsAddress;

  if (!needsAddress) {
    addressInput.value = "";
  }
}

function initHeaderScroll() {
  if (!siteHeader) return;

  let ticking = false;
  const updateHeader = () => {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 10);
    ticking = false;
  };

  updateHeader();
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateHeader);
  }, { passive: true });
}

function getSelectedTreatments() {
  return Array.from(document.querySelectorAll('input[name="treatments"]:checked'))
    .map((input) => input.value);
}

function getBookingUrl(treatment) {
  const url = new URL("reservacion.html", window.location.href);
  if (treatment) {
    url.searchParams.set("tratamiento", treatment);
  }
  return url.pathname.split("/").pop() + url.search;
}

function selectTreatment(treatment) {
  const checkbox = Array.from(document.querySelectorAll('input[name="treatments"]'))
    .find((input) => input.value === treatment);

  if (checkbox) {
    checkbox.checked = true;
    document.querySelector("#reservacion, .booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => document.querySelector("#fullName")?.focus(), 450);
    return;
  }

  window.location.href = getBookingUrl(treatment);
}

function applyTreatmentFromUrl() {
  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  const selectedTreatment = params.get("tratamiento");
  if (!selectedTreatment) return;

  const checkbox = Array.from(document.querySelectorAll('input[name="treatments"]'))
    .find((input) => input.value === selectedTreatment);

  if (checkbox) {
    checkbox.checked = true;
  }
}

function buildWhatsAppMessage(data) {
  const treatments = data.treatments.map((item) => `- ${item}`).join("\n");
  const serviceLines = [`Servicio: ${data.servicePlace}`];

  if (data.servicePlace === "A domicilio") {
    serviceLines.push(`Dirección: ${data.address}`);
  }

  return [
    "Hola, Splendor Beauty. Quiero agendar una valoración.",
    "",
    `Folio: ${data.folio}`,
    `Nombre completo: ${data.fullName}`,
    `Edad: ${data.age}`,
    `Sexo: ${data.gender}`,
    `Teléfono: ${data.phone}`,
    ...serviceLines,
    `Día deseado: ${data.date}`,
    `Horario preferido: ${data.time || "Por confirmar"}`,
    "",
    "Tratamiento(s):",
    treatments,
    "",
    `Comentario: ${data.comments || "Sin comentarios"}`,
    "",
    "Entiendo que se requiere valoración previa y que los resultados pueden variar según cada persona."
  ].join("\n");
}

function handleBookingSubmit(event) {
  event.preventDefault();
  updateAddressField();

  const treatments = getSelectedTreatments();
  if (!treatments.length) {
    treatmentFieldset?.classList.add("has-error");
    alert("Selecciona al menos un tratamiento para enviar tu solicitud.");
    return;
  }

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const formData = new FormData(form);
  const data = {
    folio: createUniqueFolio(),
    fullName: formData.get("fullName").trim(),
    age: formData.get("age"),
    gender: formData.get("gender"),
    phone: formData.get("phone").trim(),
    servicePlace: formData.get("servicePlace"),
    address: formData.get("address")?.trim() || "",
    date: formData.get("date"),
    time: formData.get("time"),
    comments: formData.get("comments").trim(),
    treatments
  };

  const message = encodeURIComponent(buildWhatsAppMessage(data));
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
  showSubmitFeedback();
  window.open(url, "_blank", "noopener");
}

function showSubmitFeedback() {
  const submitButton = form?.querySelector('button[type="submit"]');
  if (!form || !submitButton) return;

  const originalText = submitButton.dataset.originalText || submitButton.textContent;
  submitButton.dataset.originalText = originalText;
  form.classList.add("is-sending");
  submitButton.textContent = "Abriendo WhatsApp...";

  window.setTimeout(() => {
    form.classList.remove("is-sending");
    submitButton.textContent = originalText;
  }, 1300);
}

function initFaq() {
  document.querySelectorAll(".faq-item button").forEach((button) => {
    button.addEventListener("click", () => {
      const item = button.closest(".faq-item");
      const answer = item.querySelector(".faq-answer");
      const expanded = button.getAttribute("aria-expanded") === "true";

      button.setAttribute("aria-expanded", String(!expanded));
      answer.style.maxHeight = expanded ? null : `${answer.scrollHeight}px`;
    });
  });
}

function initMenu() {
  if (!menuToggle || !siteNav) return;

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    siteNav.classList.toggle("is-open", !isOpen);
    document.body.classList.toggle("menu-open", !isOpen);
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      siteNav.classList.remove("is-open");
      document.body.classList.remove("menu-open");
    });
  });
}

function initRevealAnimations() {
  const items = document.querySelectorAll(".reveal");

  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  items.forEach((item) => {
    const parent = item.parentElement;
    if (parent?.matches(".benefits-grid, .cards-grid, .faq-list")) {
      const siblings = Array.from(parent.querySelectorAll(".reveal"));
      const siblingIndex = siblings.indexOf(item);
      item.style.setProperty("--reveal-delay", `${Math.min(siblingIndex, 6) * 70}ms`);
    }

    observer.observe(item);
  });
}

function initTiltCards() {
  const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotionQuery.matches;
  if (!canTilt) return;

  document.querySelectorAll(".preview-card, .benefit-card, .service-card, .package-card").forEach((card) => {
    card.classList.add("tilt-card");

    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      const rotateX = (-y * 4).toFixed(2);
      const rotateY = (x * 4).toFixed(2);

      card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

function initFormValidation() {
  if (!form) return;

  form.addEventListener("invalid", (event) => {
    event.target.closest(".form-row")?.classList.add("has-error");
  }, true);

  form.addEventListener("input", (event) => {
    if (event.target.checkValidity?.()) {
      event.target.closest(".form-row")?.classList.remove("has-error");
    }
  });

  form.addEventListener("change", (event) => {
    if (event.target.checkValidity?.()) {
      event.target.closest(".form-row")?.classList.remove("has-error");
    }

    if (event.target.name === "treatments" && getSelectedTreatments().length) {
      treatmentFieldset?.classList.remove("has-error");
    }
  });
}

function initTreatmentButtons() {
  document.querySelectorAll(".js-select-treatment").forEach((button) => {
    button.addEventListener("click", () => {
      selectTreatment(button.dataset.treatment);
    });
  });
}

function showGalleryImage(index) {
  const trigger = galleryTriggers[index];
  const image = trigger?.querySelector("img");
  if (!image || !lightboxImage) return;

  currentGalleryIndex = index;
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
}

function openLightbox(index) {
  if (!lightbox || !lightboxImage) return;

  previousGalleryFocus = document.activeElement;
  showGalleryImage(index);
  lightbox.hidden = false;
  document.body.classList.add("lightbox-open");
  lightboxClose?.focus();
}

function closeLightbox() {
  if (!lightbox || !lightboxImage) return;

  lightbox.hidden = true;
  lightboxImage.removeAttribute("src");
  lightboxImage.alt = "";
  document.body.classList.remove("lightbox-open");

  if (previousGalleryFocus instanceof HTMLElement) {
    previousGalleryFocus.focus();
  }
}

function moveLightbox(direction) {
  if (!galleryTriggers.length) return;
  const nextIndex = (currentGalleryIndex + direction + galleryTriggers.length) % galleryTriggers.length;
  showGalleryImage(nextIndex);
}

function initLightbox() {
  if (!galleryTriggers.length || !lightbox) return;

  galleryTriggers.forEach((trigger, index) => {
    trigger.addEventListener("click", () => openLightbox(index));
  });

  lightboxClose?.addEventListener("click", closeLightbox);
  lightboxPrev?.addEventListener("click", () => moveLightbox(-1));
  lightboxNext?.addEventListener("click", () => moveLightbox(1));

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;

    if (event.key === "Escape") {
      closeLightbox();
    }

    if (event.key === "ArrowLeft") {
      moveLightbox(-1);
    }

    if (event.key === "ArrowRight") {
      moveLightbox(1);
    }
  });
}

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

setMinDate();
populateTimeOptions();
updateAddressField();
applyTreatmentFromUrl();
initHeaderScroll();
initMenu();
initFaq();
initRevealAnimations();
initTreatmentButtons();
initTiltCards();
initFormValidation();
initLightbox();

form?.addEventListener("submit", handleBookingSubmit);
servicePlaceSelect?.addEventListener("change", updateAddressField);
