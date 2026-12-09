/* Animasi pop up dari bawah ke atas saat scroll untuk halaman event/, yearbook/, agency/ */
document.addEventListener("DOMContentLoaded", () => {
  const groups = [
    [".ts-hero h1, .ts-hero p, .ts-hero .ts-btn, .ts-hero-img", 100],
    [".ts-sec h2, .ts-cta h2, .ts-cta .ts-btn, .ts-foot", 0],
    [".ts-card", 0],
  ];

  groups.forEach(([selector, step]) => {
    document.querySelectorAll(selector).forEach((el, i) => {
      if (!el.hasAttribute("data-reveal")) {
        el.setAttribute("data-reveal", "");
        if (step > 0) el.style.setProperty("--d", `${(i % 4) * step}ms`);
      }
    });
  });

  const targets = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-revealed"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05, rootMargin: "0px 0px -3% 0px" },
  );

  targets.forEach((el) => observer.observe(el));
});
