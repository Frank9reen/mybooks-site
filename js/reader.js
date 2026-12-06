(() => {
  const params = new URLSearchParams(location.search);
  const titleEl = document.getElementById("reader-title");
  const partEl = document.getElementById("reader-part");
  const navEl = document.getElementById("chapter-nav");
  const articleEl = document.getElementById("reader-article");
  const progressEl = document.querySelector(".reader-progress > span");
  const prevBtn = document.getElementById("prev-chapter");
  const nextBtn = document.getElementById("next-chapter");
  const fontDown = document.getElementById("font-down");
  const fontUp = document.getElementById("font-up");

  if (params.get("part") === "2") {
    titleEl.textContent = "Василиса и Левиафан";
    partEl.textContent = "Часть 2 · в работе";
    articleEl.innerHTML =
      "<h2>Часть 2 ещё закрыта</h2>" +
      "<p>Василиса уже наверху: люк за спиной, воздух с металлом и химией, Москва в смоге.</p>" +
      "<p>Текст дописываю. Пока можно дочитать часть 1 или открыть тизер.</p>" +
      "<p style=\"display:flex;flex-wrap:wrap;gap:0.6rem;margin-top:1.2rem\">" +
      "<a class=\"btn btn-primary\" href=\"?part=1\">К части 1</a>" +
      "<a class=\"btn btn-ghost\" href=\"../books/part-2.html\">Тизер части 2</a>" +
      "</p>";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  }

  const part = 1;
  const dataUrl = `../data/part${part}.json`;
  const doneRoot = document.getElementById("chapter-done");
  const doneKicker = document.getElementById("chapter-done-kicker");
  const doneTitle = document.getElementById("chapter-done-title");
  const doneText = document.getElementById("chapter-done-text");
  const doneNext = document.getElementById("chapter-done-next");
  const donePause = document.getElementById("chapter-done-pause");
  const doneClose = document.getElementById("chapter-done-close");
  const shareBtn = document.getElementById("share-chapter");
  const SOFT_STOP_AFTER = 2;
  const softStopKey = "vl-soft-stop-day";
  const sessionCompletesKey = "vl-session-completes";
  const savedProgress =
    typeof window.VLReading === "object" && window.VLReading.load
      ? window.VLReading.load()
      : null;
  const hasExplicitChapter = params.has("ch");

  let book = null;
  let index = hasExplicitChapter
    ? Number(params.get("ch") || 0)
    : Number(
        savedProgress && Number.isFinite(savedProgress.chapter)
          ? savedProgress.chapter
          : 0
      );
  let fontScale = Number(localStorage.getItem("reader-font") || 1);
  let endObserver = null;
  let celebrateArmed = false;
  let scrollHit50 = false;
  let scrollHit90 = false;
  let scrollRaf = 0;
  let pendingScrollRatio = null;
  let shareResetTimer = 0;
  const celebrated = new Set(
    JSON.parse(sessionStorage.getItem("vl-celebrated-ch") || "[]")
  );

  if (
    savedProgress &&
    savedProgress.chapter === index &&
    savedProgress.scrollRatio > 0.02
  ) {
    pendingScrollRatio = savedProgress.scrollRatio;
  }

  const applyFont = () => {
    const base = window.matchMedia("(max-width: 860px)").matches ? 1.14 : 1.1;
    articleEl.style.fontSize = `${base * fontScale}rem`;
    localStorage.setItem("reader-font", String(fontScale));
  };

  const escapeHtml = (str) =>
    str
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");

  // Crest icon only at metro stations — no community name labels in text.
  const FACTIONS = {
    engineers: {
      name: "Инженеры",
      place: "м. Сокол",
      crest: "../assets/crests/engineers.jpg",
      stations: /[«"]Сокол[»"]|[«"]Аэропорт[»"]|[«"]Динамо[»"]/gi,
      arrive: /общин\w*\s+[«"«]?Инженер|[«"]Сокол[»"]|[«"]Аэропорт[»"]|[«"]Динамо[»"]|Коршун/i,
    },
    free: {
      name: "Свободные",
      place: "м. Мнёвники",
      crest: "../assets/crests/free.jpg",
      stations: /[«"]Мнёвники[»"]|[«"]Мневники[»"]|[«"]Народное Ополчение[»"]/gi,
      arrive: /общин\w*\s+[«"«]?Свободн|[«"]Мнёвники[»"]|[«"]Мневники[»"]|[«"]Народное Ополчение[»"]|Вихрь/i,
    },
    medics: {
      name: "Врачи-ядерщики",
      place: "м. Щукинская",
      crest: "../assets/crests/medics.jpg",
      stations: /[«"]Щукинская[»"]|[«"]Октябрьское поле[»"]/gi,
      arrive: /общин\w*\s+[«"«]?Врач|[«"]Щукинская[»"]|[«"]Октябрьское поле[»"]|Геном/i,
    },
    thistle: {
      name: "Чертополох",
      place: "м. Владыкино",
      crest: "../assets/crests/thistle.jpg",
      stations: /[«"]Владыкино[»"]|[«"]Петровско-Разумовская[»"]|[«"]Тимирязевская[»"]/gi,
      arrive: /общин\w*\s+[«"«]?Чертополох|[«"]Владыкино[»"]|[«"]Петровско-Разумовская[»"]|Вереск/i,
    },
    circus: {
      name: "Цирк",
      place: "м. Тверская",
      crest: "../assets/crests/circus.jpg",
      stations: /[«"]Тверская[»"]|[«"]Охотный ряд[»"]|[«"]Театральная[»"]/gi,
      arrive: /общин\w*\s+[«"«]?Цирк|[«"]Тверская[»"]|[«"]Охотный ряд[»"]|[«"]Театральная[»"]|Арлекин/i,
    },
    printers: {
      name: "Печатники",
      place: "м. Савёловская",
      crest: "../assets/crests/printers.jpg",
      stations: /[«"]Савёловская[»"]|[«"]Савеловская[»"]/gi,
      arrive: /общин\w*\s+[«"«]?Печатник|[«"]Савёловская[»"]|[«"]Савеловская[»"]/i,
    },
    vodniki: {
      name: "Водники",
      place: "м. Речной вокзал",
      crest: "../assets/crests/vodniki.jpg",
      stations: /[«"]Речной вокзал[»"]|[«"]Водный стадион[»"]|[«"]Войковская[»"]/gi,
      arrive: /общин\w*\s+[«"«]?Водник|[«"]Речной вокзал[»"]|[«"]Водный стадион[»"]|[«"]Войковская[»"]/i,
    },
    boatmen: {
      name: "Лодочники",
      place: "Москва-река",
      crest: "../assets/crests/boatmen.jpg",
      stations: /Москва-?рек\w*/gi,
      arrive: /Лодочник|Помор|Жерех|Москва-?рек/i,
    },
    geologists: {
      name: "Геологи",
      place: "Метро-2",
      crest: "../assets/crests/geologists.jpg",
      stations: /[«"]?Метро-2[»"]?/gi,
      arrive: /Геолог|Метро-2|\bКрот\b/i,
    },
  };

  const SURFACE = {
    name: "Поверхность",
    place: "Москва",
    crest: null,
  };

  const CHAPTER_AT = {
    0: null,
    1: null,
    2: "engineers",
    3: "engineers",
    4: "free",
    5: "medics",
    6: "medics",
    7: "thistle",
    8: "thistle",
    9: "circus",
    10: "circus",
  };

  const whereBody = document.getElementById("reader-where-body");
  let locObserver = null;
  let currentLocId = null;

  const detectLoc = (text) => {
    for (const [id, f] of Object.entries(FACTIONS)) {
      if (f.arrive?.test(text)) return id;
    }
    return null;
  };

  const locMeta = (id) => {
    if (!id || id === "surface") return SURFACE;
    return FACTIONS[id] || SURFACE;
  };

  const renderWhere = (id) => {
    if (!whereBody) return;
    currentLocId = id || "surface";
    const f = locMeta(currentLocId);
    const crest = f.crest
      ? `<img class="reader-where-crest" src="${f.crest}" alt="" width="56" height="56" />`
      : `<div class="reader-where-crest is-empty" aria-hidden="true"></div>`;
    whereBody.innerHTML = `
      ${crest}
      <div class="reader-where-place">${escapeHtml(f.place)}</div>
      <div class="reader-where-name">${escapeHtml(f.name)}</div>
    `;
  };

  const crestImg = (f) =>
    `<img class="text-crest" src="${f.crest}" alt="" width="28" height="28" loading="lazy" title="${escapeHtml(f.place)}" />`;

  const decorateStations = (text) => {
    let out = escapeHtml(text);
    for (const f of Object.values(FACTIONS)) {
      if (!f.stations) continue;
      const re = new RegExp(f.stations.source, f.stations.flags);
      out = out.replace(re, (m) => `${crestImg(f)}<span class="text-station">${m}</span>`);
    }
    return out;
  };

  const watchLocation = () => {
    if (locObserver) {
      locObserver.disconnect();
      locObserver = null;
    }
    const nodes = [...articleEl.querySelectorAll("p[data-loc]")];
    if (!nodes.length) {
      renderWhere(CHAPTER_AT[index] || "surface");
      return;
    }
    renderWhere(nodes[0].dataset.loc || "surface");
    locObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (!visible.length) return;
        const id = visible[0].target.dataset.loc || "surface";
        if (id !== currentLocId) renderWhere(id);
      },
      { root: null, rootMargin: "-18% 0px -55% 0px", threshold: [0, 0.2, 0.6] }
    );
    nodes.forEach((n) => locObserver.observe(n));
  };

  const saveCelebrated = () => {
    sessionStorage.setItem("vl-celebrated-ch", JSON.stringify([...celebrated]));
  };

  const hideDone = () => {
    if (!doneRoot) return;
    doneRoot.hidden = true;
    document.body.classList.remove("chapter-done-open");
    if (donePause) {
      donePause.hidden = true;
      donePause.className = "btn btn-primary";
    }
    if (doneNext) {
      doneNext.hidden = false;
      doneNext.className = "btn btn-primary";
      doneNext.textContent = "Читать дальше →";
    }
    if (doneClose) {
      doneClose.hidden = false;
      doneClose.textContent = "Остаться здесь";
    }
  };

  const CHAPTER_DONE = [
    {
      kicker: "Глава прочитана",
      title: "Так держать",
      text: (next) => `Дальше — «${next}». Не отпускайте Василису.`,
    },
    {
      kicker: "Ещё одна позади",
      title: "Фонарь не гаснет",
      text: (next) => `Впереди «${next}». Шаг за шагом по тоннелю.`,
    },
    {
      kicker: "Дочитали",
      title: "Хороший темп",
      text: (next) => `Следом идёт «${next}». Можно сразу.`,
    },
    {
      kicker: "Глава закрыта",
      title: "Вы дышите ровно",
      text: (next) => `Дальше по рельсам: «${next}».`,
    },
    {
      kicker: "Отметка на карте",
      title: "Не сбились",
      text: (next) => `Следующая станция текста — «${next}».`,
    },
    {
      kicker: "Конец главы",
      title: "Пауза или дальше",
      text: (next) => `«${next}» уже ждёт. Василиса тоже.`,
    },
    {
      kicker: "Прочитано",
      title: "Тоннель длинный",
      text: (next) => `Но и эта глава сдалась. Дальше — «${next}».`,
    },
    {
      kicker: "Глава за главой",
      title: "Держитесь линии",
      text: (next) => `Сейчас на очереди «${next}».`,
    },
    {
      kicker: "Ещё кусок пути",
      title: "Можно выдохнуть",
      text: (next) => `А потом — «${next}», без лишних остановок.`,
    },
    {
      kicker: "Глава сдана",
      title: "Сигнал зелёный",
      text: (next) => `Едем дальше: «${next}».`,
    },
  ];

  const PART_DONE = [
    {
      kicker: "Часть 1 прочитана",
      title: "Дочитали до края",
      text: "Василиса уже вышла наверх — часть 2 в работе. Можно перечитать главу или открыть тизер.",
    },
    {
      kicker: "Часть 1 закрыта",
      title: "Конец тоннеля на сегодня",
      text: "Дальше люк и ночная Москва. Текст второй части ещё закрыт, тизер уже есть.",
    },
    {
      kicker: "Вы дошли",
      title: "Пока это всё",
      text: "Часть 2 дописываю. Закладка сохранена — вернуться можно с главной.",
    },
  ];

  const SOFT_STOP = [
    {
      kicker: "Хорошая пауза",
      title: "Закладка на завтра",
      text: (next) =>
        `Две главы за раз — нормальный темп. «${next}» никуда не денется.`,
    },
    {
      kicker: "Хватит на сегодня",
      title: "Тоннель подождёт",
      text: (next) =>
        `Прогресс сохранён. Завтра можно сразу открыть «${next}».`,
    },
  ];

  const todayStamp = () => new Date().toISOString().slice(0, 10);

  const sessionCompletes = () =>
    Number(sessionStorage.getItem(sessionCompletesKey) || 0) || 0;

  const bumpSessionCompletes = () => {
    const n = sessionCompletes() + 1;
    sessionStorage.setItem(sessionCompletesKey, String(n));
    return n;
  };

  const softStopAllowed = () => {
    try {
      return localStorage.getItem(softStopKey) !== todayStamp();
    } catch (_) {
      return true;
    }
  };

  const markSoftStopDay = () => {
    try {
      localStorage.setItem(softStopKey, todayStamp());
    } catch (_) {
      /* ignore */
    }
  };

  const pickDone = (list, seed) => list[Math.abs(seed) % list.length];

  const reachGoal = (name, params) => {
    if (typeof window.vlGoal === "function") window.vlGoal(name, params);
    else {
      window.vlGoalQueue = window.vlGoalQueue || [];
      window.vlGoalQueue.push([name, params]);
    }
  };

  const onceGoal = (key, name, params) => {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    reachGoal(name, params);
  };

  const chapterParams = () => ({
    part,
    chapter: index,
    title: book?.chapters?.[index]?.title || "",
  });

  const currentScrollRatio = () => {
    const doc = document.documentElement;
    const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
    if (maxScroll <= 0) return 0;
    return Math.min(1, Math.max(0, window.scrollY / maxScroll));
  };

  const persistProgress = (scrollRatio) => {
    if (!book || typeof window.VLReading?.save !== "function") return;
    window.VLReading.save({
      part,
      chapter: index,
      title: book.chapters[index]?.title || "",
      scrollRatio: scrollRatio != null ? scrollRatio : currentScrollRatio(),
    });
  };

  const restoreScroll = () => {
    if (pendingScrollRatio == null) return;
    const ratio = pendingScrollRatio;
    pendingScrollRatio = null;
    const apply = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      window.scrollTo({ top: maxScroll * ratio, behavior: "auto" });
    };
    requestAnimationFrame(() => requestAnimationFrame(apply));
  };

  const onScrollDepth = () => {
    scrollRaf = 0;
    const ratio = currentScrollRatio();
    persistProgress(ratio);
    if (!articleEl || celebrated.has(index)) return;
    const pct = ratio * 100;
    if (!scrollHit50 && pct >= 50) {
      scrollHit50 = true;
      onceGoal(`vl-ym-scroll50-${part}-${index}`, "scroll_50", chapterParams());
    }
    if (!scrollHit90 && pct >= 90) {
      scrollHit90 = true;
      onceGoal(`vl-ym-scroll90-${part}-${index}`, "scroll_90", chapterParams());
    }
  };

  const watchScrollDepth = () => {
    scrollHit50 = false;
    scrollHit90 = false;
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    scrollRaf = 0;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(onScrollDepth);
    },
    { passive: true }
  );

  const chapterShareUrl = () => {
    const url = new URL(`${location.origin}${location.pathname}`);
    url.searchParams.set("part", String(part));
    url.searchParams.set("ch", String(index));
    return url.toString();
  };

  const flashShareBtn = (text) => {
    if (!shareBtn) return;
    const prev = shareBtn.dataset.label || shareBtn.textContent;
    shareBtn.dataset.label = prev;
    shareBtn.textContent = text;
    if (shareResetTimer) window.clearTimeout(shareResetTimer);
    shareResetTimer = window.setTimeout(() => {
      shareBtn.textContent = shareBtn.dataset.label || "Скинуть главу";
    }, 1800);
  };

  const shareChapter = async () => {
    if (typeof navigator.share !== "function") return;
    const url = chapterShareUrl();
    const title = book?.chapters?.[index]?.title || "Василиса и Левиафан";
    const text = `${title} — Василиса и Левиафан`;
    try {
      await navigator.share({ title, text, url });
      reachGoal("share_chapter", chapterParams());
      flashShareBtn("Отправлено");
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  };

  const syncShareVisibility = () => {
    if (!shareBtn) return;
    const mobile = window.matchMedia("(max-width: 860px)").matches;
    const canShare = typeof navigator.share === "function";
    shareBtn.hidden = !(mobile && canShare);
  };

  const showDone = () => {
    if (!doneRoot || !book || celebrated.has(index)) return;
    celebrated.add(index);
    saveCelebrated();
    const completes = bumpSessionCompletes();
    const last = index >= book.chapters.length - 1;
    const chapter = book.chapters[index];
    const paramsDone = {
      part,
      chapter: index,
      title: chapter?.title || "",
    };
    reachGoal("chapter_complete", paramsDone);
    if (index === 0) {
      onceGoal("vl-ym-ch-complete-0", "chapter_complete_0", paramsDone);
    }
    if (index === 5) {
      onceGoal("vl-ym-ch-complete-5", "chapter_complete_5", paramsDone);
    }
    if (last && part === 1) {
      reachGoal("part1_complete", { part, chapters: book.chapters.length });
    }

    const soft =
      !last &&
      completes >= SOFT_STOP_AFTER &&
      softStopAllowed() &&
      index < book.chapters.length - 1;

    if (last) {
      const done = pickDone(PART_DONE, index + book.chapters.length);
      if (doneKicker) doneKicker.textContent = done.kicker;
      if (doneTitle) doneTitle.textContent = done.title;
      if (doneText) doneText.textContent = done.text;
      if (doneNext) {
        doneNext.hidden = false;
        doneNext.className = "btn btn-primary";
        doneNext.textContent = "Тизер части 2 →";
        doneNext.dataset.mode = "part2";
      }
      if (donePause) donePause.hidden = true;
      if (doneClose) {
        doneClose.hidden = false;
        doneClose.textContent = "Остаться здесь";
      }
    } else if (soft) {
      markSoftStopDay();
      const nextTitle = book.chapters[index + 1].title;
      const done = pickDone(SOFT_STOP, index);
      if (doneKicker) doneKicker.textContent = done.kicker;
      if (doneTitle) doneTitle.textContent = done.title;
      if (doneText) doneText.textContent = done.text(nextTitle);
      if (donePause) {
        donePause.hidden = false;
        donePause.className = "btn btn-primary";
        donePause.textContent = "Завтра продолжить";
      }
      if (doneNext) {
        doneNext.hidden = false;
        doneNext.className = "btn btn-ghost";
        doneNext.textContent = "Ещё одну главу →";
        doneNext.dataset.mode = "next";
      }
      if (doneClose) doneClose.hidden = true;
      onceGoal(
        `vl-ym-soft-stop-${todayStamp()}`,
        "soft_stop_shown",
        paramsDone
      );
    } else {
      const nextTitle = book.chapters[index + 1].title;
      const done = pickDone(CHAPTER_DONE, index);
      if (doneKicker) doneKicker.textContent = done.kicker;
      if (doneTitle) doneTitle.textContent = done.title;
      if (doneText) doneText.textContent = done.text(nextTitle);
      if (donePause) donePause.hidden = true;
      if (doneNext) {
        doneNext.hidden = false;
        doneNext.className = "btn btn-primary";
        doneNext.textContent = "Читать дальше →";
        doneNext.dataset.mode = "next";
      }
      if (doneClose) {
        doneClose.hidden = false;
        doneClose.textContent = "Остаться здесь";
      }
    }
    doneRoot.hidden = false;
    document.body.classList.add("chapter-done-open");
  };

  const watchChapterEnd = () => {
    if (endObserver) {
      endObserver.disconnect();
      endObserver = null;
    }
    celebrateArmed = false;
    const marker = articleEl.querySelector(".chapter-end-mark");
    if (!marker || celebrated.has(index)) return;

    // Arm after a short delay so short chapters don't fire immediately on load.
    window.setTimeout(() => {
      celebrateArmed = true;
    }, 1200);

    endObserver = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.6);
        if (!hit || !celebrateArmed) return;
        endObserver.disconnect();
        endObserver = null;
        showDone();
      },
      { threshold: [0.6], rootMargin: "0px 0px -8% 0px" }
    );
    endObserver.observe(marker);
  };

  const renderChapter = () => {
    if (!book) return;
    hideDone();
    index = Math.max(0, Math.min(index, book.chapters.length - 1));
    const chapter = book.chapters[index];
    let at = CHAPTER_AT[index] || "surface";
    const parts = [`<h2>${escapeHtml(chapter.title)}</h2>`];

    chapter.paragraphs.forEach((p) => {
      if (p.type === "break") {
        parts.push(`<div class="scene-break" aria-hidden="true">•••</div>`);
        return;
      }
      const hit = detectLoc(p.text);
      if (hit) at = hit;
      parts.push(`<p data-loc="${at}">${decorateStations(p.text)}</p>`);
    });

    parts.push(`<div class="chapter-end-mark" aria-hidden="true"></div>`);
    const html = parts.join("");
    articleEl.innerHTML = html;
    navEl.querySelectorAll("button").forEach((btn, i) => {
      btn.classList.toggle("active", i === index);
    });
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === book.chapters.length - 1;
    const url = new URL(location.href);
    url.searchParams.set("part", String(part));
    url.searchParams.set("ch", String(index));
    history.replaceState(null, "", url);
    if (pendingScrollRatio == null) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (progressEl) progressEl.style.width = `${((index + 1) / book.chapters.length) * 100}%`;
    persistProgress(pendingScrollRatio != null ? pendingScrollRatio : 0);
    const openKey = `vl-ym-ch-open-${part}-${index}`;
    if (!sessionStorage.getItem(openKey)) {
      sessionStorage.setItem(openKey, "1");
      reachGoal("chapter_open", {
        part,
        chapter: index,
        title: chapter.title || "",
      });
    }
    watchScrollDepth();
    watchLocation();
    watchChapterEnd();
    restoreScroll();
  };

  const buildNav = () => {
    navEl.innerHTML = book.chapters
      .map(
        (ch, i) =>
          `<button type="button" data-i="${i}">${escapeHtml(ch.title)}</button>`
      )
      .join("");
    navEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-i]");
      if (!btn) return;
      index = Number(btn.dataset.i);
      renderChapter();
    });
  };

  prevBtn.addEventListener("click", () => {
    index -= 1;
    renderChapter();
  });
  nextBtn.addEventListener("click", () => {
    onceGoal(
      `vl-ym-next-${part}-${index}`,
      "next_chapter_click",
      chapterParams()
    );
    index += 1;
    renderChapter();
  });
  fontDown.addEventListener("click", () => {
    fontScale = Math.max(0.85, fontScale - 0.08);
    applyFont();
  });
  fontUp.addEventListener("click", () => {
    fontScale = Math.min(1.4, fontScale + 0.08);
    applyFont();
  });
  if (shareBtn) {
    syncShareVisibility();
    window.matchMedia("(max-width: 860px)").addEventListener("change", syncShareVisibility);
    shareBtn.addEventListener("click", () => {
      shareChapter();
    });
  }

  window.addEventListener("pagehide", () => {
    persistProgress();
  });

  if (doneNext) {
    doneNext.addEventListener("click", () => {
      if (doneNext.dataset.mode === "part2") {
        onceGoal("vl-ym-part2-teaser", "part2_teaser_click", {
          from: "chapter_done",
        });
        location.href = "../books/part-2.html";
        return;
      }
      onceGoal(
        `vl-ym-next-${part}-${index}`,
        "next_chapter_click",
        chapterParams()
      );
      hideDone();
      if (!book || index >= book.chapters.length - 1) return;
      index += 1;
      renderChapter();
    });
  }
  if (donePause) {
    donePause.addEventListener("click", () => {
      persistProgress();
      onceGoal(
        `vl-ym-soft-tomorrow-${todayStamp()}`,
        "soft_stop_tomorrow",
        chapterParams()
      );
      hideDone();
      location.href = "../";
    });
  }
  if (doneClose) doneClose.addEventListener("click", hideDone);
  if (doneRoot) {
    doneRoot.addEventListener("click", (e) => {
      if (e.target === doneRoot) hideDone();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideDone();
  });

  fetch(dataUrl)
    .then((r) => {
      if (!r.ok) throw new Error("Не удалось загрузить текст");
      return r.json();
    })
    .then((data) => {
      book = data;
      titleEl.textContent = data.title;
      partEl.textContent = `Часть ${part} · ${data.chapters.length} глав`;
      buildNav();
      applyFont();
      if (!sessionStorage.getItem("vl-ym-reader-open")) {
        sessionStorage.setItem("vl-ym-reader-open", "1");
        reachGoal("reader_open", { part });
      }
      if (!sessionStorage.getItem("vl-ym-reader-3min-armed")) {
        sessionStorage.setItem("vl-ym-reader-3min-armed", "1");
        window.setTimeout(() => {
          onceGoal("vl-ym-reader-3min", "reader_3min", { part });
        }, 180000);
      }
      renderChapter();
    })
    .catch((err) => {
      articleEl.innerHTML = `<p>Ошибка загрузки: ${escapeHtml(err.message)}</p>`;
    });
})();
