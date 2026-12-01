(() => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  const progress =
    typeof window.VLReading === "object" && window.VLReading.load
      ? window.VLReading.load()
      : null;
  const hasProgress =
    progress &&
    (progress.chapter > 0 || (progress.scrollRatio || 0) > 0.08);

  if (hasProgress) {
    const href = window.VLReading.readerHref(progress, "read/index.html");
    const label = window.VLReading.continueLabel(progress);
    const heroCta = document.getElementById("hero-read-cta");
    const heroStart = document.getElementById("hero-read-start");
    const bookCta = document.getElementById("book-read-cta");
    if (heroCta) {
      heroCta.href = href;
      heroCta.textContent = label;
    }
    if (heroStart) heroStart.hidden = false;
    if (bookCta) {
      bookCta.href = href;
      bookCta.textContent = label;
    }
  }
})();
