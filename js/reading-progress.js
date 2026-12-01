(() => {
  const KEY = "vl-reading-progress";

  const load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.part !== 1) return null;
      const chapter = Number(data.chapter);
      if (!Number.isFinite(chapter) || chapter < 0) return null;
      return {
        part: 1,
        chapter,
        title: String(data.title || ""),
        scrollRatio: Math.min(1, Math.max(0, Number(data.scrollRatio) || 0)),
        updatedAt: Number(data.updatedAt) || 0,
      };
    } catch (_) {
      return null;
    }
  };

  const save = (next) => {
    if (!next || next.part !== 1) return;
    const chapter = Number(next.chapter);
    if (!Number.isFinite(chapter) || chapter < 0) return;
    const prev = load() || {};
    const data = {
      part: 1,
      chapter,
      title: String(next.title || prev.title || ""),
      scrollRatio:
        next.scrollRatio != null
          ? Math.min(1, Math.max(0, Number(next.scrollRatio) || 0))
          : Number(prev.scrollRatio) || 0,
      updatedAt: Date.now(),
    };
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (_) {
      /* ignore quota */
    }
    return data;
  };

  const shortLabel = (progress) => {
    if (!progress) return "";
    if (progress.chapter === 0) return "пролог";
    return `гл. ${progress.chapter}`;
  };

  const continueLabel = (progress) => {
    if (!progress) return "";
    return `Вы на ${shortLabel(progress)} · продолжить`;
  };

  const readerHref = (progress, base = "read/index.html") => {
    const part = (progress && progress.part) || 1;
    const ch = progress && Number.isFinite(progress.chapter) ? progress.chapter : 0;
    return `${base}?part=${part}&ch=${ch}`;
  };

  const chapterUrl = (part, chapter) => {
    const url = new URL(location.href);
    // Normalize to reader page if called from homepage helpers — callers pass absolute usually
    url.searchParams.set("part", String(part));
    url.searchParams.set("ch", String(chapter));
    return url.toString();
  };

  window.VLReading = {
    KEY,
    load,
    save,
    shortLabel,
    continueLabel,
    readerHref,
    chapterUrl,
  };
})();
