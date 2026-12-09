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
  initNavSpy();
  initYear();
  initSlider();
  initServiceLinks();
  initReveal();
  initPortfolio();
  initClients();
}

function initNavigation() {
  const nav = document.querySelector(".site-nav");
  if (!nav) return;
  const toggle = nav.querySelector(".nb-toggle");
  const closeBtn = nav.querySelector(".nb-close");
  const backdrop = nav.querySelector(".nb-backdrop");
  const mobile = window.matchMedia("(max-width: 960px)");

  const closeSubs = () =>
    nav.querySelectorAll(".nb-has-sub.is-open").forEach((li) => {
      li.classList.remove("is-open");
      const b = li.querySelector(":scope > .nb-sub-toggle");
      if (b) b.setAttribute("aria-expanded", "false");
    });

  const setOpen = (open) => {
    nav.classList.toggle("is-menu-open", open);
    document.body.classList.toggle("nb-lock", open && mobile.matches);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
    }
    if (!open) closeSubs();
  };

  toggle && toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-menu-open")));
  closeBtn && closeBtn.addEventListener("click", () => { setOpen(false); toggle && toggle.focus(); });
  backdrop && backdrop.addEventListener("click", () => setOpen(false));

  // Submenu: klik membuka/menutup (wajib di HP, tambahan di desktop selain hover)
  nav.querySelectorAll(".nb-sub-toggle").forEach((btn) => {
    const li = btn.parentElement;
    li.addEventListener("mouseleave", () => li.classList.remove("is-dismissed"));
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !li.classList.contains("is-open");
      li.parentElement.querySelectorAll(":scope > .nb-has-sub.is-open").forEach((s) => {
        if (s !== li) s.classList.remove("is-open");
      });
      li.classList.remove("is-dismissed");
      li.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });

  // Klik link: tutup drawer & dropdown
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      setOpen(false);
      nav.querySelectorAll(".nb-has-sub").forEach((li) => li.classList.add("is-dismissed"));
      a.blur();
    }),
  );

  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target)) closeSubs();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { setOpen(false); closeSubs(); }
  });
  mobile.addEventListener("change", () => setOpen(false));
}

/* Menu aktif mengikuti posisi scroll */
function initNavSpy() {
  const links = [...document.querySelectorAll(".nb-link[data-spy]")];
  const group = document.querySelector("[data-spy-group] > .nb-link");
  if (!links.length) return;
  const order = ["home", "portfolio", "about", "services", "clients", "contact"];
  const update = () => {
    const y = window.scrollY + 140;
    let current = "home";
    order.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= y) current = id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = "contact";
    const key = current === "clients" ? "services" : current;
    links.forEach((l) => l.classList.toggle("is-active", l.dataset.spy === key));
    group && group.classList.toggle("is-active", key === "services");
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}

/* =========================================================
   NAVBAR SCROLL: sembunyi saat scroll turun, muncul saat scroll naik
   ========================================================= */
function initNavbarScroll() {
  const navbar = document.querySelector(".site-nav");
  if (!navbar) return;

  const homeThreshold = 60;
  let lastScrollY = window.scrollY || 0;
  let ticking = false;

  const handleScroll = () => {
    const y = window.scrollY || 0;
    const down = y > lastScrollY;
    if (y <= homeThreshold || !down) {
      navbar.classList.remove("site-nav--hidden");
    } else if (!navbar.classList.contains("is-menu-open")) {
      navbar.classList.add("site-nav--hidden");
      navbar.querySelectorAll(".nb-has-sub.is-open").forEach((li) => {
        li.classList.remove("is-open");
        const b = li.querySelector(":scope > .nb-sub-toggle");
        if (b) b.setAttribute("aria-expanded", "false");
      });
    }
    lastScrollY = y;
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) { requestAnimationFrame(handleScroll); ticking = true; }
    },
    { passive: true },
  );
  handleScroll();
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
      <article class="project project--clickable" data-reveal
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
        return `<div class="client-logo" data-reveal title="${item.name}">${inner}</div>`;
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
    dots.forEach((d, n) => {
      d.classList.toggle("is-active", n === index);
      d.setAttribute("aria-selected", n === index ? "true" : "false");
    });
    slides.forEach((s, n) => {
      s.classList.toggle("is-active", n === index);
      s.setAttribute("aria-hidden", n === index ? "false" : "true");
    });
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
  ).forEach((el) => {
    el.setAttribute("data-reveal", "");
  });
  observeReveal();
}

document.addEventListener("DOMContentLoaded", loadPartials);
