/* =========================================================
   LUMINTU — PARTIAL LOADER
   ========================================================= */

const sections = [
  ["navbar", "partials/navbar.html"],
  ["hero", "partials/hero.html"],
  ["portfolio", "partials/portfolio.html"],
  ["about", "partials/about.html"],
  ["services", "partials/services.html"],
  ["clients", "partials/clients.html"],
  // ["location", "partials/location.html"],
  ["footer", "partials/footer.html"],
];

async function loadPartials() {
  await Promise.all(
    sections.map(async ([id, file]) => {
      const target = document.getElementById(id);
      if (!target) return;

      try {
        const response = await fetch(file);
        if (!response.ok) throw new Error(`Failed to load ${file}`);
        target.innerHTML = await response.text();
      } catch (error) {
        console.error(error);
        target.innerHTML = "";
      }
    }),
  );

  initNavigation();
  initNavbarScroll();
  initNavbarSearch();
  initYear();
  initSlider();
  initServiceLinks();
  initReveal();
  initPortfolio();
  initClients();
}

function initNavigation() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");

  if (!toggle || !links) return;

  const closeMenu = () => {
    links.classList.remove("is-open");
    toggle.classList.remove("is-active");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Buka navigasi");
  };

  const openMenu = () => {
    links.classList.add("is-open");
    toggle.classList.add("is-active");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Tutup navigasi");
  };

  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (links.classList.contains("is-open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  links.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      closeMenu();
    });
  });

  // Tutup menu saat klik di luar area navigasi
  document.addEventListener("click", (e) => {
    if (
      links.classList.contains("is-open") &&
      !links.contains(e.target) &&
      !toggle.contains(e.target)
    ) {
      closeMenu();
    }
  });
}

/* =========================================================
   NAVBAR SCROLL BEHAVIOR
   Sembunyikan navbar saat scroll ke bawah,
   munculkan kembali saat scroll ke atas (di posisi manapun).
   ========================================================= */
function initNavbarScroll() {
  const navbar = document.querySelector(".site-nav");
  if (!navbar) return;

  // Batas toleransi posisi "stay di home utama" (paling atas / hero)
  // Di zona ini navbar selalu terlihat, arah scroll diabaikan.
  const homeThreshold = 60;
  let lastScrollY = window.scrollY || window.pageYOffset;
  let ticking = false;

  const handleScroll = () => {
    const currentScrollY = window.scrollY || window.pageYOffset;
    const scrollingDown = currentScrollY > lastScrollY;

    if (currentScrollY <= homeThreshold) {
      // Selalu tampil saat masih di area home utama
      navbar.classList.remove("site-nav--hidden");
    } else if (scrollingDown) {
      // Scroll ke bawah -> sembunyikan navbar
      navbar.classList.add("site-nav--hidden");

      // Tutup menu mobile jika sedang terbuka saat scroll
      const links = navbar.querySelector(".nav-links");
      const toggle = navbar.querySelector(".nav-toggle");
      if (links && links.classList.contains("is-open")) {
        links.classList.remove("is-open");
        if (toggle) {
          toggle.classList.remove("is-active");
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Buka navigasi");
        }
      }

      // Tutup dropdown pencarian jika sedang aktif
      if (typeof closeSearch === "function") {
        closeSearch();
      }
    } else {
      // Scroll ke atas -> munculkan kembali navbar
      navbar.classList.remove("site-nav--hidden");
    }

    lastScrollY = currentScrollY;
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(handleScroll);
        ticking = true;
      }
    },
    { passive: true },
  );

  // Jalankan saat inisialisasi awal
  handleScroll();
}

/* =========================================================
   NAVBAR SEARCH BAR (BULAT & INTERAKTIF)
   ========================================================= */
let closeSearch = () => {};

function initNavbarSearch() {
  const searchContainer = document.getElementById("navSearch");
  const searchToggle = document.getElementById("navSearchToggle");
  const searchInput = document.getElementById("navSearchInput");
  const searchClear = document.getElementById("navSearchClear");
  const searchDropdown = document.getElementById("navSearchDropdown");

  if (!searchContainer || !searchToggle || !searchInput || !searchDropdown)
    return;

  const searchItems = [
    { title: "Home / Beranda", desc: "Halaman utama LUMINTU Creative Visual", url: "#home",
      tags: ["home", "beranda", "hero", "lumintu", "visual"] },
    { title: "About Us / Our Company", desc: "Tentang kami & keunggulan LUMINTU", url: "#about",
      tags: ["about", "tentang", "profil", "company", "why", "kenapa", "keunggulan", "kualitas"] },
    { title: "Services", desc: "Semua layanan event, multimedia & desain", url: "#services",
      tags: ["services", "layanan", "jasa", "service", "creative production", "exhibition", "digital agency", "documentation", "company profile", "event organizer"] },
    { title: "Portfolio", desc: "Showcase proyek & dokumentasi karya terbaik", url: "#portfolio",
      tags: ["portfolio", "portofolio", "karya", "projek", "project", "galeri"] },
    { title: "Clients", desc: "Daftar klien & kolaborasi terpercaya", url: "#clients",
      tags: ["clients", "klien", "partner", "mitra", "kolaborasi"] },
    // Location dimatikan sementara
    { title: "Contact / WhatsApp", desc: "Konsultasikan kebutuhan visual Anda (halo minlu)", url: "#contact",
      tags: ["contact", "kontak", "whatsapp", "wa", "hubungi", "pesan", "minlu", "email", "instagram"] },
  ];

  // Search bar selalu tampil; ikon kaca pembesar hanya memfokuskan kolom input.
  closeSearch = () => {
    searchInput.value = "";
    searchDropdown.classList.remove("has-results");
    searchDropdown.innerHTML = "";
    if (searchClear) searchClear.style.display = "none";
  };

  searchToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    searchInput.focus();
  });

  const renderResults = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      searchDropdown.classList.remove("has-results");
      searchDropdown.innerHTML = "";
      if (searchClear) searchClear.style.display = "none";
      return;
    }

    if (searchClear) searchClear.style.display = "block";

    const filtered = searchItems.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchDesc = item.desc.toLowerCase().includes(q);
      const matchTags = item.tags.some((t) => t.toLowerCase().includes(q));
      return matchTitle || matchDesc || matchTags;
    });

    if (filtered.length === 0) {
      searchDropdown.innerHTML = `<div class="nav-search-empty">Tidak ada hasil untuk "<strong>${query.replace(/</g, "&lt;")}</strong>"</div>`;
    } else {
      searchDropdown.innerHTML = filtered
        .map(
          (item) => `
        <a class="nav-search-item" href="${item.url}">
          <span class="nav-search-item-title">${item.title}</span>
          <span class="nav-search-item-desc">${item.desc}</span>
        </a>
      `,
        )
        .join("");
    }

    searchDropdown.classList.add("has-results");

    // Tangani klik pada hasil pencarian
    searchDropdown.querySelectorAll(".nav-search-item").forEach((itemLink) => {
      itemLink.addEventListener("click", (e) => {
        const targetHref = itemLink.getAttribute("href");
        if (targetHref && targetHref.startsWith("#")) {
          const targetEl = document.querySelector(targetHref);
          if (targetEl) {
            e.preventDefault();
            targetEl.scrollIntoView({ behavior: "smooth" });
          }
        }
        closeSearch();
      });
    });
  };

  searchInput.addEventListener("focus", () => {
    if (searchInput.value.trim()) renderResults(searchInput.value);
  });

  searchInput.addEventListener("input", (e) => {
    renderResults(e.target.value);
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSearch();
    } else if (e.key === "Enter") {
      const firstResult = searchDropdown.querySelector(".nav-search-item");
      if (firstResult) {
        firstResult.click();
      }
    }
  });

  if (searchClear) {
    searchClear.addEventListener("click", (e) => {
      e.stopPropagation();
      searchInput.value = "";
      renderResults("");
      searchInput.focus();
    });
  }

  // Tutup bila klik di luar area search
  document.addEventListener("click", (e) => {
    if (!searchContainer.contains(e.target)) {
      searchDropdown.classList.remove("has-results");
    }
  });
}

function initYear() {
  const year = document.querySelector("[data-current-year]");
  if (year) year.textContent = new Date().getFullYear();
}

/* =========================================================
   PORTFOLIO — DYNAMIC LOADER + FILTER + DETAIL MODAL
   Data diambil dari: data/portfolio.json

   CARA TAMBAH PROJECT BARU:
   1. Simpan foto cover ke: assets/images/nama-foto.jpg
   2. Buka file: data/portfolio.json
   3. Tambahkan entry baru:
      {
        "id": "proj_X",
        "title": "Nama Project",
        "category": "Event Documentation",
        "size": "large",
        "cover": "assets/images/cover.jpg",
        "description": "Deskripsi project...",
        "images": [
          "assets/images/foto-1.jpg",
          "assets/images/foto-2.jpg"
        ]
      }
   4. Simpan file. Refresh browser. Selesai!
   ========================================================= */

let portfolioData = [];
let portfolioCurrentFilter = "all";
let pmodalCurrentIndex = 0;
let pmodalImages = [];

async function initPortfolio() {
  const grid = document.getElementById("portfolio-grid");
  if (!grid) return;

  try {
    const res = await fetch("data/portfolio.json?v=" + Date.now());
    if (!res.ok) throw new Error("Gagal memuat data/portfolio.json");
    portfolioData = await res.json();

    if (!Array.isArray(portfolioData) || portfolioData.length === 0) {
      grid.innerHTML = `<p style="color:#888;grid-column:1/-1">Belum ada project. Tambahkan di data/portfolio.json.</p>`;
      return;
    }

    renderPortfolioGrid("all");
    initPortfolioFilters();
    initPortfolioModal();
  } catch (err) {
    console.error("Portfolio loader error:", err);
    grid.innerHTML = `<p style="color:#888;grid-column:1/-1">Gagal memuat portfolio. Periksa file data/portfolio.json.</p>`;
  }
}

function renderPortfolioGrid(filter) {
  const grid = document.getElementById("portfolio-grid");
  if (!grid) return;

  const filtered =
    filter === "all"
      ? portfolioData
      : portfolioData.filter((p) => p.category === filter);

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="color:#888;width:100%;padding:40px 0;text-align:center;">Belum ada project di kategori ini.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((item, i) => {
      const cover = item.cover || item.image || "";
      const imgTag = cover.trim() !== ""
        ? `<img src="${cover}" alt="${item.title}" loading="lazy">`
        : `<div class="project-placeholder-img"></div>`;

      return `
      <article class="project project--clickable" data-reveal style="--d:${(i % 3) * 90}ms"
               data-portfolio-id="${item.id}" tabindex="0" role="button"
               aria-label="Lihat detail: ${item.title}">
        ${imgTag}
        <div class="project-overlay">
          <span class="project-category">${item.category || ""}</span>
          <h3>${item.title}</h3>
        </div>
      </article>`;
    })
    .join("");

  grid.querySelectorAll(".project--clickable").forEach((card) => {
    const openModal = () => {
      const item = portfolioData.find((p) => p.id === card.dataset.portfolioId);
      if (item) openPortfolioModal(item);
    };
    card.addEventListener("click", openModal);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal();
      }
    });
  });

  observeReveal(grid);
}

function setPortfolioFilter(filter) {
  const container = document.getElementById("portfolio-filters");
  if (!container) return;
  container.querySelectorAll(".pf-tab").forEach((b) =>
    b.classList.toggle("pf-tab--active", b.dataset.filter === filter));
  portfolioCurrentFilter = filter;
  renderPortfolioGrid(filter);
}

function initPortfolioFilters() {
  const container = document.getElementById("portfolio-filters");
  if (!container) return;

  container.querySelectorAll(".pf-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      container
        .querySelectorAll(".pf-tab")
        .forEach((b) => b.classList.remove("pf-tab--active"));
      btn.classList.add("pf-tab--active");
      portfolioCurrentFilter = btn.dataset.filter;
      renderPortfolioGrid(portfolioCurrentFilter);
    });
  });
}

function initPortfolioModal() {
  const backdrop = document.getElementById("portfolioModal");
  const closeBtn = document.getElementById("portfolioModalClose");
  const prevBtn = document.getElementById("pmodalPrev");
  const nextBtn = document.getElementById("pmodalNext");
  if (!backdrop) return;

  closeBtn && closeBtn.addEventListener("click", closePortfolioModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closePortfolioModal();
  });

  document.addEventListener("keydown", (e) => {
    if (!backdrop.hidden) {
      if (e.key === "Escape") closePortfolioModal();
      if (e.key === "ArrowLeft") navigateModal(-1);
      if (e.key === "ArrowRight") navigateModal(1);
    }
  });

  prevBtn && prevBtn.addEventListener("click", () => navigateModal(-1));
  nextBtn && nextBtn.addEventListener("click", () => navigateModal(1));
}

function openPortfolioModal(item) {
  const backdrop = document.getElementById("portfolioModal");
  const mainImg = document.getElementById("pmodalMainImg");
  const thumbsEl = document.getElementById("pmodalThumbs");
  const catEl = document.getElementById("pmodalCategory");
  const titleEl = document.getElementById("pmodalTitle");
  const descEl = document.getElementById("pmodalDesc");
  const counterEl = document.getElementById("pmodalCounter");
  const metaEl = document.getElementById("pmodalMeta");
  const prevBtn = document.getElementById("pmodalPrev");
  const nextBtn = document.getElementById("pmodalNext");
  if (!backdrop) return;

  catEl.textContent = item.category || "";
  titleEl.textContent = item.title || "";
  descEl.textContent = item.description || "";

  // Bangun daftar gambar
  pmodalImages = [];
  if (Array.isArray(item.images) && item.images.length > 0) {
    pmodalImages = item.images.filter(Boolean);
  }
  if (pmodalImages.length === 0 && item.cover) pmodalImages = [item.cover];
  if (pmodalImages.length === 0 && item.image) pmodalImages = [item.image];

  pmodalCurrentIndex = 0;

  // Thumbnail strip
  thumbsEl.innerHTML = pmodalImages
    .map(
      (src, i) => `
    <button class="pmodal-thumb ${i === 0 ? "pmodal-thumb--active" : ""}"
            data-idx="${i}" aria-label="Foto ${i + 1}">
      <img src="${src}" alt="Thumbnail ${i + 1}" loading="lazy">
    </button>
  `,
    )
    .join("");

  thumbsEl.querySelectorAll(".pmodal-thumb").forEach((btn) => {
    btn.addEventListener("click", () => {
      pmodalCurrentIndex = parseInt(btn.dataset.idx);
      updateModalImage();
    });
  });

  const showNav = pmodalImages.length > 1;
  if (prevBtn) prevBtn.style.display = showNav ? "" : "none";
  if (nextBtn) nextBtn.style.display = showNav ? "" : "none";
  if (thumbsEl) thumbsEl.style.display = showNav ? "" : "none";

  metaEl.innerHTML = `<span>${pmodalImages.length} foto${item.category ? " &nbsp;·&nbsp; " + item.category : ""}</span>`;

  updateModalImage();

  backdrop.hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() =>
    backdrop.classList.add("pmodal-backdrop--visible"),
  );
}

function closePortfolioModal() {
  const backdrop = document.getElementById("portfolioModal");
  if (!backdrop) return;
  backdrop.classList.remove("pmodal-backdrop--visible");
  setTimeout(() => {
    backdrop.hidden = true;
    document.body.style.overflow = "";
  }, 280);
}

function navigateModal(dir) {
  if (pmodalImages.length <= 1) return;
  pmodalCurrentIndex =
    (pmodalCurrentIndex + dir + pmodalImages.length) % pmodalImages.length;
  updateModalImage();
}

function updateModalImage() {
  const mainImg = document.getElementById("pmodalMainImg");
  const counterEl = document.getElementById("pmodalCounter");
  const thumbsEl = document.getElementById("pmodalThumbs");

  if (!mainImg) return;

  const src = pmodalImages[pmodalCurrentIndex];
  if (src) {
    mainImg.classList.add("pmodal-img--loading");
    const tmp = new Image();
    tmp.onload = () => {
      mainImg.src = src;
      mainImg.alt = `Foto ${pmodalCurrentIndex + 1}`;
      mainImg.classList.remove("pmodal-img--loading");
    };
    tmp.src = src;
  }

  counterEl.textContent = `${pmodalCurrentIndex + 1} / ${pmodalImages.length}`;

  thumbsEl &&
    thumbsEl.querySelectorAll(".pmodal-thumb").forEach((btn, i) => {
      btn.classList.toggle("pmodal-thumb--active", i === pmodalCurrentIndex);
    });
}

/* =========================================================
   CLIENTS — DYNAMIC LOADER
   Data diambil dari: data/clients.json

   CARA TAMBAH CLIENT BARU:
   1. Simpan logo ke: assets/images/client-namabrand.png
   2. Buka file: data/clients.json
   3. Tambahkan entry baru:
      {
        "id": "client_X",
        "name": "Nama Brand",
        "logo": "assets/images/client-namabrand.png"
      }
   4. Simpan file. Refresh browser. Selesai!
   ========================================================= */
async function initClients() {
  const grid = document.getElementById("clients-grid");
  if (!grid) return;

  try {
    const res = await fetch("data/clients.json?v=" + Date.now());
    if (!res.ok) throw new Error("Gagal memuat data/clients.json");
    const items = await res.json();

    if (!Array.isArray(items) || items.length === 0) {
      grid.innerHTML = `<p style="color:#888;grid-column:1/-1;text-align:center">Belum ada client. Tambahkan di data/clients.json.</p>`;
      return;
    }

    grid.innerHTML = items
      .map((item, i) => {
        const hasLogo = item.logo && item.logo.trim() !== "";
        const inner = hasLogo
          ? `<img src="${item.logo}" alt="Logo ${item.name}" loading="lazy" class="client-logo-img">`
          : `<span class="client-name">${item.name}</span>`;
        return `<div class="client-logo" data-reveal style="--d:${(i % 6) * 60}ms" title="${item.name}">${inner}</div>`;
      })
      .join("");
    observeReveal(grid);
  } catch (err) {
    console.error("Clients loader error:", err);
    grid.innerHTML = `<p style="color:#888;grid-column:1/-1;text-align:center">Gagal memuat clients. Periksa file data/clients.json.</p>`;
  }
}

/* =========================================================
   SLIDER — Our Company / Why Lumintu Creative
   ========================================================= */
function initSlider() {
  const root = document.querySelector(".company");
  if (!root) return;
  const track = root.querySelector(".slides-track");
  const slides = root.querySelectorAll(".slide");
  const dots = root.querySelectorAll(".slide-dot");
  const prev = root.querySelector(".slide-arrow--prev");
  const next = root.querySelector(".slide-arrow--next");
  if (!track || slides.length < 2) return;

  let index = 0;
  let timer = null;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const go = (i) => {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, n) => {
      d.classList.toggle("is-active", n === index);
      d.setAttribute("aria-selected", n === index ? "true" : "false");
    });
    slides.forEach((s, n) => s.setAttribute("aria-hidden", n === index ? "false" : "true"));
  };
  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => {
    if (reduce) return;
    stop();
    timer = setInterval(() => go(index + 1), 7000);
  };

  prev && prev.addEventListener("click", () => { go(index - 1); start(); });
  next && next.addEventListener("click", () => { go(index + 1); start(); });
  dots.forEach((d, n) => d.addEventListener("click", () => { go(n); start(); }));
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", start);

  // Swipe di layar sentuh
  let startX = null;
  root.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; stop(); }, { passive: true });
  root.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
    startX = null;
    start();
  });

  go(0);
  start();
}

/* Klik kartu layanan -> buka portfolio dengan kategori yang sama */
function initServiceLinks() {
  document.querySelectorAll("[data-filter-link]").forEach((card) => {
    card.addEventListener("click", (e) => {
      e.preventDefault();
      setPortfolioFilter(card.dataset.filterLink);
      const target = document.getElementById("portfolio");
      if (target) target.scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* =========================================================
   ANIMASI POP UP (bawah -> atas) untuk semua section
   Elemen dengan atribut data-reveal akan naik saat masuk layar.
   ========================================================= */
let revealObserver = null;

function observeReveal(root = document) {
  const targets = root.querySelectorAll("[data-reveal]:not(.is-revealed)");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-revealed"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -3% 0px" },
    );
  }
  targets.forEach((el) => revealObserver.observe(el));
}

function initReveal() {
  // Tambahkan animasi otomatis ke blok besar yang belum diberi atribut
  document.querySelectorAll(
    "#location .section-heading, #location .location-card, #location .location-map-card"
  ).forEach((el, i) => {
    el.setAttribute("data-reveal", "");
    el.style.setProperty("--d", `${(i % 2) * 120}ms`);
  });
  observeReveal();
}

document.addEventListener("DOMContentLoaded", loadPartials);
