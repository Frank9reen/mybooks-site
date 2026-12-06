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
      heroCta.dataset.continue = "1";
    }
    if (heroStart) heroStart.hidden = false;
    if (bookCta) {
      bookCta.href = href;
      bookCta.textContent = label;
      bookCta.dataset.continue = "1";
    }
  }

  const fireGoal = (name, params) => {
    if (typeof window.vlGoal === "function") window.vlGoal(name, params);
    else {
      window.vlGoalQueue = window.vlGoalQueue || [];
      window.vlGoalQueue.push([name, params]);
    }
  };

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    if (a.dataset.continue === "1") {
      fireGoal("continue_click", {
        chapter: progress?.chapter,
        title: progress?.title || "",
        href: a.getAttribute("href") || "",
      });
    }
    const href = a.getAttribute("href") || "";
    if (
      a.id === "hero-part2-cta" ||
      a.id === "book-part2-cta" ||
      /part-2\.html/.test(href)
    ) {
      fireGoal("part2_teaser_click", {
        from: a.id || "link",
        href,
      });
    }
  });
})();
