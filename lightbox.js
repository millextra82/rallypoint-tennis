document.addEventListener("DOMContentLoaded", () => {
  const targetImages = document.querySelectorAll(
    "img.real-screenshot, img.combo-device-shot, img.club-hero-device-img"
  );

  if (!targetImages.length) return;

  // Inject self-contained lightbox styles so cached stylesheets never break layout
  if (!document.getElementById("rp-lightbox-styles")) {
    const styleEl = document.createElement("style");
    styleEl.id = "rp-lightbox-styles";
    styleEl.textContent = `
      .zoomable-media {
        position: relative !important;
        cursor: zoom-in;
      }

      .zoomable-media img,
      .zoomable-media .ipad-bezel.compact {
        transition: transform 0.22s ease;
      }

      .zoomable-media:hover img {
        transform: scale(1.015);
      }

      .zoomable-media:hover .ipad-bezel.compact {
        transform: scale(1.012);
      }

      .zoomable-media:hover .ipad-bezel.compact img {
        transform: none;
      }

      .zoom-hint-badge {
        position: absolute;
        bottom: 12px;
        right: 12px;
        z-index: 5;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: rgba(15, 23, 42, 0.78);
        color: #ffffff;
        font-size: 0.74rem;
        font-weight: 700;
        line-height: 1;
        padding: 6px 10px;
        border-radius: 999px;
        backdrop-filter: blur(6px);
        pointer-events: none;
        opacity: 0.9;
        transition: opacity 0.18s ease, background-color 0.18s ease;
      }

      .zoom-hint-badge svg {
        width: 13px;
        height: 13px;
        flex-shrink: 0;
        display: block;
      }

      .zoomable-media:hover .zoom-hint-badge {
        opacity: 1;
        background: #16a34a;
      }

      .rp-lightbox {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(15, 23, 42, 0.92);
        backdrop-filter: blur(8px);
        display: flex;
        flex-direction: column;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transition: opacity 0.2s ease, visibility 0.2s ease;
      }

      .rp-lightbox.is-open {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
      }

      .rp-lightbox-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 14px 24px;
        background: rgba(15, 23, 42, 0.96);
        border-bottom: 1px solid #334155;
        flex-shrink: 0;
      }

      .rp-lightbox-caption {
        color: #e2e8f0;
        font-size: 0.9rem;
        font-weight: 600;
        margin: 0;
      }

      .rp-lightbox-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }

      .rp-lightbox-btn {
        background: #1e293b;
        color: #f8fafc;
        border: 1px solid #475569;
        border-radius: 8px;
        padding: 7px 14px;
        font-size: 0.84rem;
        font-weight: 700;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
      }

      .rp-lightbox-btn:hover {
        background: #334155;
        border-color: #64748b;
      }

      .rp-lightbox-close {
        background: #16a34a;
        border-color: #16a34a;
        color: #ffffff;
      }

      .rp-lightbox-close:hover {
        background: #15803d;
        border-color: #15803d;
      }

      .rp-lightbox-stage {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: auto;
        padding: 24px;
      }

      .rp-lightbox-stage.is-zoomed {
        align-items: flex-start;
        justify-content: flex-start;
      }

      .rp-lightbox-img {
        max-width: min(1120px, 92vw);
        max-height: 82vh;
        width: auto;
        height: auto;
        background: #f8fafc;
        padding: 12px;
        border-radius: 16px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        cursor: zoom-in;
      }

      .rp-lightbox-img.is-zoomed {
        max-width: none;
        max-height: none;
        width: min(1450px, 165vw);
        margin: auto;
        cursor: zoom-out;
      }

      @media (max-width: 860px) {
        .rp-lightbox-toolbar {
          padding: 12px 16px;
        }

        .rp-lightbox-caption {
          font-size: 0.8rem;
        }

        .rp-lightbox-stage {
          padding: 14px;
        }

        .rp-lightbox-img {
          max-width: 95vw;
          max-height: 78vh;
          padding: 8px;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }

  // Build lightbox modal once
  const lightbox = document.createElement("div");
  lightbox.className = "rp-lightbox";
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-modal", "true");
  lightbox.setAttribute("aria-hidden", "true");
  lightbox.innerHTML = `
    <div class="rp-lightbox-toolbar">
      <p class="rp-lightbox-caption"></p>
      <div class="rp-lightbox-actions">
        <button type="button" class="rp-lightbox-btn" data-action="zoom" aria-label="Toggle zoom">
          Zoom In
        </button>
        <button type="button" class="rp-lightbox-btn rp-lightbox-close" data-action="close" aria-label="Close preview">
          ✕ Close
        </button>
      </div>
    </div>
    <div class="rp-lightbox-stage">
      <img class="rp-lightbox-img" src="" alt="" />
    </div>
  `;
  document.body.appendChild(lightbox);

  const stage = lightbox.querySelector(".rp-lightbox-stage");
  const modalImg = lightbox.querySelector(".rp-lightbox-img");
  const captionEl = lightbox.querySelector(".rp-lightbox-caption");
  const zoomBtn = lightbox.querySelector('[data-action="zoom"]');
  const closeBtn = lightbox.querySelector('[data-action="close"]');

  let isZoomed = false;

  function setZoom(zoomState) {
    isZoomed = zoomState;
    modalImg.classList.toggle("is-zoomed", isZoomed);
    stage.classList.toggle("is-zoomed", isZoomed);
    zoomBtn.textContent = isZoomed ? "Fit to Screen" : "Zoom In";
  }

  function openLightbox(img) {
    modalImg.src = img.currentSrc || img.src;
    modalImg.alt = img.alt || "App screenshot preview";
    captionEl.textContent = img.alt || "";
    setZoom(false);
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    closeBtn.focus({ preventScroll: true });
  }

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    setZoom(false);
  }

  // Attach click handlers & subtle "Enlarge" badge to each showcase wrapper
  targetImages.forEach((img) => {
    const wrapper = img.closest(".devices-duo") || img.parentElement;
    if (wrapper) {
      wrapper.classList.add("zoomable-media");
      const badge = document.createElement("span");
      badge.className = "zoom-hint-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.innerHTML = `
        <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="8.5" cy="8.5" r="5.5"></circle>
          <line x1="12.5" y1="12.5" x2="17" y2="17"></line>
          <line x1="8.5" y1="6" x2="8.5" y2="11"></line>
          <line x1="6" y1="8.5" x2="11" y2="8.5"></line>
        </svg>
        Enlarge
      `;
      wrapper.appendChild(badge);
      wrapper.addEventListener("click", () => openLightbox(img));
    } else {
      img.addEventListener("click", () => openLightbox(img));
    }
  });

  // Toolbar & image interactions
  zoomBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setZoom(!isZoomed);
  });

  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeLightbox();
  });

  modalImg.addEventListener("click", (e) => {
    e.stopPropagation();
    setZoom(!isZoomed);
  });

  // Close when clicking outside the image
  stage.addEventListener("click", (e) => {
    if (e.target === stage) {
      closeLightbox();
    }
  });

  // Keyboard support (Esc to close, Z to toggle zoom)
  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "z" || e.key === "Z") setZoom(!isZoomed);
  });
});