(function () {
  "use strict";

  const header = document.querySelector(".site-header");
  const hero = document.querySelector(".hero");
  const navToggle = document.querySelector(".nav__toggle");
  const navLinks = document.querySelector(".nav__links");
  const navAnchors = document.querySelectorAll('.nav__links a[href^="#"]');
  const yearEl = document.getElementById("year");

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* Header: transparent over hero, solid on scroll */
  const sections = document.querySelectorAll("section[id]");

  function updateActiveNav() {
    const scrollPos = window.scrollY + 140;

    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute("id");

      if (scrollPos >= top && scrollPos < top + height) {
        navAnchors.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
        });
      }
    });
  }

  function onScroll() {
    if (!header) return;

    const scrolled = window.scrollY > 20;
    header.classList.toggle("is-scrolled", scrolled);

    if (hero) {
      const heroBottom = hero.offsetTop + hero.offsetHeight - varHeaderH();
      header.classList.toggle("is-over-hero", window.scrollY < heroBottom - 80);
    }

    updateActiveNav();
  }

  function varHeaderH() {
    return parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 76;
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile nav */
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("is-open");
      navToggle.classList.toggle("is-open", isOpen);
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });

    navAnchors.forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("is-open");
        navToggle.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Open menu");
      });
    });
  }

  /* Counter animation for stats */
  const counters = document.querySelectorAll("[data-count]");

  if ("IntersectionObserver" in window && counters.length) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((el) => counterObserver.observe(el));
  }

  function animateCounter(el) {
    const target = parseInt(el.dataset.count, 10);
    if (isNaN(target)) return;

    const duration = 1200;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  /* Certification lightbox */
  const CERTIFICATES = [
    {
      src: "public/images/7f7f5bf4-a628-41f8-a0bf-984495ba6f14.jpg",
      alt: "National Certified Bookkeeper membership — Pegie S. Perez, Top 1 Batch 126",
      tag: "Top 1 · Batch 126",
      tagClass: "",
      title: "National Certified Bookkeeper",
      org: "Accounting Certification & Training Institute",
      meta: "Nov 2025 — Nov 2027 · Active",
      fit: "cover",
    },
    {
      src: "public/images/a77e6f26-0060-4c03-83ff-bc9e63940b91.jpg",
      alt: "Xero Certified Associate Level 1 — Pegie Perez",
      tag: "Xero L1",
      tagClass: "xero",
      title: "Xero Advisor Certified",
      org: "Xero · Certified Associate Level 1",
      meta: "Dec 2025 — Dec 2026 · Active",
      fit: "cover",
    },
    {
      src: "public/images/c75e46f1-668a-4f3d-9e48-cbb2171d730c.jpg",
      alt: "Xero Certified Professional Level 2 — Pegie Perez",
      tag: "Xero L2",
      tagClass: "xero",
      title: "Xero Certified Professional",
      org: "Xero · Certified Professional Level 2",
      meta: "Dec 2025 — Dec 2026 · Active",
      fit: "cover",
    },
    {
      src: "public/images/quickbooks-proadvisor-cert.png",
      alt: "Intuit QuickBooks Certification Level 1 — Pegie Perez",
      tag: "QuickBooks",
      tagClass: "qb",
      title: "QuickBooks ProAdvisor Certified",
      org: "Intuit · QuickBooks Certification Level 1",
      meta: "Dec 12, 2025 · Active",
      fit: "contain",
    },
  ];

  const lightbox = document.getElementById("cert-lightbox");
  const certSection = document.getElementById("certifications");
  const certImg = document.getElementById("cert-lightbox-img");
  const certImageWrap = document.getElementById("cert-image-wrap");
  const certTag = document.getElementById("cert-lightbox-tag");
  const certTitle = document.getElementById("cert-lightbox-title");
  const certOrg = document.getElementById("cert-lightbox-org");
  const certMeta = document.getElementById("cert-lightbox-meta");
  const certDots = document.getElementById("cert-dots");
  const certPrev = document.getElementById("cert-prev");
  const certNext = document.getElementById("cert-next");
  let certIndex = 0;
  let lastFocus = null;
  let certOpening = false;

  if (lightbox && lightbox.parentElement !== document.body) {
    document.body.appendChild(lightbox);
  }

  if (lightbox && certDots) {
    CERTIFICATES.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "cert-lightbox__dot" + (i === 0 ? " is-active" : "");
      dot.setAttribute("aria-label", `Certificate ${i + 1} of ${CERTIFICATES.length}`);
      dot.addEventListener("click", () => showCert(i));
      certDots.appendChild(dot);
    });
  }

  function showCert(index) {
    if (!lightbox || !CERTIFICATES[index]) return;

    certIndex = index;
    const cert = CERTIFICATES[index];

    if (certImg) {
      certImg.src = cert.src;
      certImg.alt = cert.alt;
    }
    if (certTag) {
      certTag.textContent = cert.tag;
      certTag.className = "cert-lightbox__tag" + (cert.tagClass ? ` cert-lightbox__tag--${cert.tagClass}` : "");
    }
    if (certTitle) certTitle.textContent = cert.title;
    if (certOrg) certOrg.textContent = cert.org;
    if (certMeta) certMeta.textContent = cert.meta;
    if (certImageWrap) {
      certImageWrap.classList.toggle("cert-lightbox__image-wrap--contain", cert.fit === "contain");
    }

    if (certDots) {
      certDots.querySelectorAll(".cert-lightbox__dot").forEach((dot, i) => {
        dot.classList.toggle("is-active", i === index);
      });
    }
  }

  function openLightbox(index) {
    if (!lightbox) return;

    certOpening = true;
    lastFocus = document.activeElement;
    showCert(index);
    lightbox.hidden = false;
    lightbox.removeAttribute("hidden");
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("has-cert-lightbox");
    document.body.style.overflow = "hidden";

    const closeBtn = lightbox.querySelector(".cert-lightbox__close");
    if (closeBtn) closeBtn.focus();

    window.setTimeout(() => {
      certOpening = false;
    }, 0);
  }

  function closeLightbox() {
    if (!lightbox || certOpening) return;

    lightbox.hidden = true;
    lightbox.setAttribute("hidden", "");
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("has-cert-lightbox");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function nextCert(dir) {
    const next = (certIndex + dir + CERTIFICATES.length) % CERTIFICATES.length;
    showCert(next);
  }

  function handleCertTrigger(e) {
    const trigger = e.target.closest("#cert-open, #cert-open-btn, [data-cert-index]");
    if (!trigger || !certSection || !certSection.contains(trigger)) return;

    e.preventDefault();
    e.stopPropagation();

    const index = trigger.hasAttribute("data-cert-index")
      ? parseInt(trigger.dataset.certIndex, 10)
      : 0;

    if (Number.isNaN(index)) return;

    window.setTimeout(() => openLightbox(index), 0);
  }

  if (certSection) {
    certSection.addEventListener("click", handleCertTrigger);
  }

  if (lightbox) {
    lightbox.querySelectorAll("[data-cert-close]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        closeLightbox();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (lightbox.hasAttribute("hidden")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") nextCert(-1);
      if (e.key === "ArrowRight") nextCert(1);
    });
  }

  if (certPrev) certPrev.addEventListener("click", () => nextCert(-1));
  if (certNext) certNext.addEventListener("click", () => nextCert(1));
})();
